package vn.edu.aair.auth;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import vn.edu.aair.accounts.User;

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

        String first = service.generateToken(user);
        String second = service.generateToken(user);
        assertTrue(service.isTokenValid(first, user));
        service.revoke(first);
        assertFalse(service.isTokenValid(first, user));
        assertTrue(service.isTokenValid(second, user));
    }
}
