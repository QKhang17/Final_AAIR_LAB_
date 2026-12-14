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
    public boolean tryAcquire(String clientIp, String username) {
        String account = key("account", "", username);
        String address = key("address", clientIp, "");
        db.update("DELETE FROM auth_login_attempt_windows WHERE window_started_at <= CURRENT_TIMESTAMP - INTERVAL '15 minutes'");
        List<String> keys = List.of(account, address).stream().sorted().toList();
        for (String windowKey : keys) {
            db.update("INSERT INTO auth_login_attempt_windows(window_key) VALUES (?) ON CONFLICT (window_key) DO NOTHING", windowKey);
        }
        var rows = db.queryForList("""
                SELECT window_key,attempt_count FROM auth_login_attempt_windows
                WHERE window_key IN (?,?) ORDER BY window_key FOR UPDATE
                """, keys.get(0), keys.get(1));
        var attempts = new java.util.HashMap<String,Integer>();
        rows.forEach(row -> attempts.put(String.valueOf(row.get("window_key")), ((Number) row.get("attempt_count")).intValue()));
        if (attempts.getOrDefault(account, 0) >= MAX_ATTEMPTS_PER_ACCOUNT
                || attempts.getOrDefault(address, 0) >= MAX_ATTEMPTS_PER_IP) return false;
        db.update("UPDATE auth_login_attempt_windows SET attempt_count=attempt_count+1 WHERE window_key IN (?,?)", account, address);
        return true;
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
