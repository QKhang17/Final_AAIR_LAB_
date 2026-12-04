package vn.edu.aair.auth;

import org.junit.jupiter.api.Test;
import vn.edu.aair.accounts.User;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthenticationProtectionTest {

    @Test
    void limitsAttemptsForAnAccountAndAcrossAccountsAtTheSameAddress() {
        var limiter = new LoginRateLimiter();
        for (int attempt = 0; attempt < 10; attempt++) {
            assertTrue(limiter.tryAcquire("192.0.2.10", "Reviewer"));
        }
        assertFalse(limiter.tryAcquire("192.0.2.10", "reviewer"));
        for (int attempt = 0; attempt < 50; attempt++) {
            assertTrue(limiter.tryAcquire("192.0.2.10", "different" + attempt));
        }
        assertFalse(limiter.tryAcquire("192.0.2.10", "another"));
        assertTrue(limiter.tryAcquire("192.0.2.11", "reviewer"));
    }

    @Test
    void loggingOutInvalidatesOnlyTheTokenUsedForLogout() {
        var service = new JwtService("x".repeat(32), 60_000, new JwtRevocationService());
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
