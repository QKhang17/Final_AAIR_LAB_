package vn.edu.aair.auth;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import vn.edu.aair.exception.AuthException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.aair.dto.ApiResponse;
import vn.edu.aair.accounts.UserResponse;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final LoginRateLimiter loginRateLimiter;
    private final JwtService jwtService;
    private final AccessCookie accessCookie;

    public AuthController(
            AuthService authService,
            LoginRateLimiter loginRateLimiter,
            JwtService jwtService,
            AccessCookie accessCookie
    ) {
        this.authService = authService;
        this.loginRateLimiter = loginRateLimiter;
        this.jwtService = jwtService;
        this.accessCookie = accessCookie;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest
    ) {
        String address = httpRequest.getRemoteAddr();
        if (!loginRateLimiter.isAllowed(address, request.username())) {
            throw new AuthException("RATE_LIMITED", HttpStatus.TOO_MANY_REQUESTS,
                    "Too many login attempts. Please try again later.");
        }
        LoginResponse session;
        try {
            session = authService.login(request);
        } catch (AuthException error) {
            loginRateLimiter.recordFailure(address, request.username());
            throw error;
        }
        loginRateLimiter.reset(request.username());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, accessCookie.issue(session.accessToken(), session.expiresIn()))
                .body(ApiResponse.success("Signed in successfully", session));
    }

    @GetMapping("/csrf")
    public CsrfToken csrf(CsrfToken token) {
        return token;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> currentUser(Authentication authentication) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Account details retrieved successfully",
                        authService.getCurrentUser(authentication.getName())
                )
        );
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization,
            @CookieValue(value = AccessCookie.NAME, required = false) String cookieToken
    ) {
        String token = cookieToken;
        if (authorization != null && authorization.startsWith("Bearer ")) {
            token = authorization.substring("Bearer ".length());
        }
        if (token != null && !token.isBlank()) jwtService.revoke(token);
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, accessCookie.clear()).build();
    }
}
