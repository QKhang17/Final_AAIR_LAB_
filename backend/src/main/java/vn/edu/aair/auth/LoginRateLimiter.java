package vn.edu.aair.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;

/** Bounds login attempts per address and account, including concurrent attempts. */
@Component
public class LoginRateLimiter {
    private static final int MAX_ATTEMPTS_PER_ACCOUNT = 10;
    private static final int MAX_ATTEMPTS_PER_IP = 60;
    private final JdbcTemplate db;

    public LoginRateLimiter(JdbcTemplate db) {
        this.db = db;
    }

    @Transactional
    public boolean isAllowed(String clientIp, String username) {
        String account = key("account", "", username);
        String address = key("address", clientIp, "");
        var rows = db.queryForList("""
                SELECT window_key,attempt_count FROM auth_login_attempt_windows
                WHERE window_key IN (?,?) AND window_started_at > CURRENT_TIMESTAMP - INTERVAL '15 minutes'
                """, account, address);
        var attempts = new java.util.HashMap<String,Integer>();
        rows.forEach(row -> attempts.put(String.valueOf(row.get("window_key")), ((Number) row.get("attempt_count")).intValue()));
        return attempts.getOrDefault(account, 0) < MAX_ATTEMPTS_PER_ACCOUNT
                && attempts.getOrDefault(address, 0) < MAX_ATTEMPTS_PER_IP;
    }

    @Transactional
    public void recordFailure(String clientIp, String username) {
        // Stable lock order prevents concurrent failures from deadlocking.
        for (String windowKey : List.of(key("account", "", username), key("address", clientIp, "")).stream().sorted().toList()) {
            db.update("""
                    INSERT INTO auth_login_attempt_windows(window_key,attempt_count) VALUES (?,1)
                    ON CONFLICT (window_key) DO UPDATE SET
                      attempt_count=CASE WHEN auth_login_attempt_windows.window_started_at <= CURRENT_TIMESTAMP - INTERVAL '15 minutes'
                        THEN 1 ELSE LEAST(auth_login_attempt_windows.attempt_count+1, 1000000) END,
                      window_started_at=CASE WHEN auth_login_attempt_windows.window_started_at <= CURRENT_TIMESTAMP - INTERVAL '15 minutes'
                        THEN CURRENT_TIMESTAMP ELSE auth_login_attempt_windows.window_started_at END
                    """, windowKey);
        }
        db.update("""
                DELETE FROM auth_login_attempt_windows WHERE window_key IN (
                    SELECT window_key FROM auth_login_attempt_windows
                    WHERE window_started_at <= CURRENT_TIMESTAMP - INTERVAL '15 minutes'
                    FOR UPDATE SKIP LOCKED LIMIT 100)
                """);
    }

    @Transactional
    public void reset(String username) {
        db.update("DELETE FROM auth_login_attempt_windows WHERE window_key=?", key("account", "", username));
    }

    private String key(String scope, String clientIp, String username) {
        String ip = clientIp == null || clientIp.isBlank() ? "unknown" : clientIp.trim();
        String user = username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((scope + "\u0000" + ip + "\u0000" + user).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 is unavailable", error);
        }
    }
}
