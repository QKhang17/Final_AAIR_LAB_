package vn.edu.aair.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Reads the account fields that decide whether a signed-in session is still accepted. */
@Component
public class AccountSecurity {
    /**
     * @param sessionVersion     increases with every password change; tokens issued for an older version are rejected
     * @param mustChangePassword true while the account still uses a password that was sent by email
     */
    public record State(int sessionVersion, boolean mustChangePassword) {}

    private final JdbcTemplate db;

    public AccountSecurity(JdbcTemplate db) {
        this.db = db;
    }

    public State state(long userId) {
        return db.queryForObject("SELECT session_version,must_change_password FROM users WHERE id=?",
                (row, index) -> new State(row.getInt("session_version"), row.getBoolean("must_change_password")), userId);
    }
}
