package vn.edu.aair.auth;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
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
    public static final String ACCESS_COOKIE = "AAIR_ACCESS";

    private final AuthService authService;
    private final LoginRateLimiter loginRateLimiter;
    private final JwtService jwtService;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public AuthController(
            AuthService authService,
            LoginRateLimiter loginRateLimiter,
            JwtService jwtService,
            @org.springframework.beans.factory.annotation.Value("${app.auth.cookie-secure:false}") boolean cookieSecure,
            @org.springframework.beans.factory.annotation.Value("${app.auth.cookie-same-site:Lax}") String cookieSameSite
    ) {
        this.authService = authService;
        this.loginRateLimiter = loginRateLimiter;
        this.jwtService = jwtService;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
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
        ResponseCookie cookie = ResponseCookie.from(ACCESS_COOKIE, session.accessToken())
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/")
                .maxAge(session.expiresIn())
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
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
            @CookieValue(value = ACCESS_COOKIE, required = false) String accessCookie
    ) {
        String token = accessCookie;
        if (authorization != null && authorization.startsWith("Bearer ")) {
            token = authorization.substring("Bearer ".length());
        }
        if (token != null && !token.isBlank()) jwtService.revoke(token);
        ResponseCookie cleared = ResponseCookie.from(ACCESS_COOKIE, "")
                .httpOnly(true).secure(cookieSecure).sameSite(cookieSameSite)
                .path("/").maxAge(0).build();
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cleared.toString()).build();
    }
}
