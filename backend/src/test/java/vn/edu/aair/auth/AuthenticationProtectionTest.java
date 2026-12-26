package vn.edu.aair.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.jdbc.core.JdbcTemplate;

import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import vn.edu.aair.accounts.User;
import vn.edu.aair.accounts.UserRepository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuthenticationProtectionTest {

    @Test
    void limitsAttemptsForAnAccountAndAcrossAccountsAtTheSameAddress() {
        var db = mock(JdbcTemplate.class);
        var attempts = new HashMap<String, Integer>();
        when(db.queryForList(startsWith("SELECT window_key"), anyString(), anyString())).thenAnswer(call -> {
            String first = call.getArgument(1);
            String second = call.getArgument(2);
            return List.of(Map.of("window_key", first, "attempt_count", attempts.getOrDefault(first, 0)),
                    Map.of("window_key", second, "attempt_count", attempts.getOrDefault(second, 0)));
        });
        when(db.update(startsWith("INSERT INTO auth_login_attempt_windows"), anyString())).thenAnswer(call -> {
            attempts.merge(call.getArgument(1), 1, Integer::sum);
            return 1;
        });
        when(db.update(startsWith("DELETE FROM auth_login_attempt_windows WHERE window_key"), anyString())).thenAnswer(call -> {
            attempts.remove(call.getArgument(1));
            return 1;
        });

        var limiter = new LoginRateLimiter(db);
        for (int attempt = 0; attempt < 10; attempt++) {
            assertTrue(limiter.isAllowed("192.0.2.10", "Reviewer"));
            limiter.recordFailure("192.0.2.10", "Reviewer");
        }
        assertFalse(limiter.isAllowed("192.0.2.10", "reviewer"));
        for (int attempt = 0; attempt < 50; attempt++) {
            assertTrue(limiter.isAllowed("192.0.2.10", "different" + attempt));
            limiter.recordFailure("192.0.2.10", "different" + attempt);
        }
        assertFalse(limiter.isAllowed("192.0.2.10", "another"));
        assertFalse(limiter.isAllowed("192.0.2.11", "reviewer"));
        limiter.reset("Reviewer");
        assertTrue(limiter.isAllowed("192.0.2.11", "reviewer"));
        assertFalse(limiter.isAllowed("192.0.2.10", "new-account"));
        for (int attempt = 0; attempt < 100; attempt++) assertTrue(limiter.isAllowed("192.0.2.12", "valid"));
    }

    @Test
    void loggingOutInvalidatesOnlyTheTokenUsedForLogout() {
        var db = mock(JdbcTemplate.class);
        var revoked = new HashSet<String>();
        when(db.update(startsWith("INSERT INTO jwt_revocations"), anyString(), any(OffsetDateTime.class))).thenAnswer(call -> {
            revoked.add(call.getArgument(1));
            return 1;
        });
        when(db.queryForObject(startsWith("SELECT EXISTS"), eq(Boolean.class), anyString()))
                .thenAnswer(call -> revoked.contains((String) call.getArgument(2)));
        var service = new JwtService("x".repeat(32), 60_000, new JwtRevocationService(db));
        var user = new User();
        user.setUsername("reviewer");
        user.setRole("REVIEWER");
        user.setIsActive(true);

        String first = service.generateToken(user, 0);
        String second = service.generateToken(user, 0);
        assertTrue(service.isTokenValid(first, user, 0));
        service.revoke(first);
        assertFalse(service.isTokenValid(first, user, 0));
        assertTrue(service.isTokenValid(second, user, 0));
    }

    @Test
    void aPasswordChangeInvalidatesEveryOlderToken() {
        var db = mock(JdbcTemplate.class);
        when(db.queryForObject(startsWith("SELECT EXISTS"), eq(Boolean.class), anyString())).thenReturn(false);
        String secret = "x".repeat(32);
        var service = new JwtService(secret, 60_000, new JwtRevocationService(db));
        var user = new User();
        user.setUsername("reviewer");
        user.setRole("REVIEWER");
        user.setIsActive(true);

        String before = service.generateToken(user, 0);
        String after = service.generateToken(user, 1);
        assertFalse(service.isTokenValid(before, user, 1));
        assertTrue(service.isTokenValid(after, user, 1));

        // Tokens from before the upgrade carry no version and stay valid until the first password change.
        String legacy = Jwts.builder().id("legacy").subject("reviewer").claim("role", "REVIEWER")
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
        assertTrue(service.isTokenValid(legacy, user, 0));
        assertFalse(service.isTokenValid(legacy, user, 1));
    }

    @Test
    void aTemporaryPasswordOnlyAllowsChangingIt() throws Exception {
        var jwt = mock(JwtService.class);
        var users = mock(UserRepository.class);
        var security = mock(AccountSecurity.class);
        var user = new User();
        user.setId(7L);
        user.setUsername("reviewer");
        user.setRole("REVIEWER");
        when(jwt.extractUsername("token")).thenReturn("reviewer");
        when(users.findByUsernameIgnoreCase("reviewer")).thenReturn(Optional.of(user));
        when(security.state(7L)).thenReturn(new AccountSecurity.State(1, true));
        when(jwt.isTokenValid("token", user, 1)).thenReturn(true);
        var filter = new JwtAuthenticationFilter(jwt, users, security, new ObjectMapper().findAndRegisterModules());

        try {
            for (var expected : Map.of("/api/tasks", 403, "/api/profile", 403, "/api/profile/password", 200, "/api/auth/me", 200).entrySet()) {
                SecurityContextHolder.clearContext();
                var request = new MockHttpServletRequest("GET", expected.getKey());
                request.setServletPath(expected.getKey());
                request.setCookies(new Cookie(AccessCookie.NAME, "token"));
                var response = new MockHttpServletResponse();
                var chain = new MockFilterChain();
                filter.doFilter(request, response, chain);
                assertEquals(expected.getValue(), response.getStatus(), expected.getKey());
                assertEquals(expected.getValue() == 200, chain.getRequest() != null, expected.getKey());
                if (expected.getValue() == 403) assertTrue(response.getContentAsString().contains("PASSWORD_CHANGE_REQUIRED"));
            }
        } finally {
            SecurityContextHolder.clearContext();
        }
    }
}
