package vn.edu.aair.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Seeds missing local test accounts for all workflow roles and unifies all local
 * account passwords when {@code AAIR_LOCAL_TEST_PASSWORD} is explicitly set in
 * the {@code default} profile. Never embeds credentials in source files and is
 * inactive in {@code qa}/{@code prod}.
 */
@Component
@Profile("local-seed & !qa & !prod")
public class LocalTestAccountInitializer implements ApplicationRunner {
    private static final Logger LOG = LoggerFactory.getLogger(LocalTestAccountInitializer.class);

    private record SeedAccount(String username, String email, String role) {}

    private static final List<SeedAccount> ACCOUNTS = List.of(
            new SeedAccount("local_admin", "local_admin@aair.local", "ADMIN"),
            new SeedAccount("local_manager", "local_manager@aair.local", "MANAGER"),
            new SeedAccount("local_manual_labeler", "local_manual_labeler@aair.local", "MANUAL_LABELER"),
            new SeedAccount("local_manual_labeler_2", "local_manual_labeler_2@aair.local", "MANUAL_LABELER"),
            new SeedAccount("local_ai_labeler", "local_ai_labeler@aair.local", "AI_LABELER"),
            new SeedAccount("local_reviewer", "local_reviewer@aair.local", "REVIEWER"),
            new SeedAccount("local_result_analyst", "local_result_analyst@aair.local", "RESULT_ANALYST"),
            new SeedAccount("local_terminology", "local_terminology@aair.local", "TERMINOLOGY"),
            new SeedAccount("local_user", "local_user@aair.local", "USER")
    );

    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final String seedPassword;

    public LocalTestAccountInitializer(
            JdbcTemplate db,
            PasswordEncoder passwords,
            @Value("${AAIR_LOCAL_TEST_PASSWORD:}") String seedPassword) {
        this.db = db;
        this.passwords = passwords;
        this.seedPassword = seedPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (seedPassword == null || seedPassword.isBlank()) {
            return;
        }
        int byteLength = seedPassword.getBytes(StandardCharsets.UTF_8).length;
        if (byteLength > 72) {
            LOG.warn("Skipping local test account seeding: AAIR_LOCAL_TEST_PASSWORD must be at most 72 bytes.");
            return;
        }
        String encoded = passwords.encode(seedPassword);
        for (SeedAccount account : ACCOUNTS) {
            try {
                Long existing = db.queryForObject(
                        "SELECT COUNT(*) FROM users WHERE lower(username)=lower(?) OR lower(email)=lower(?)",
                        Long.class, account.username(), account.email());
                if (existing != null && existing > 0) {
                    continue;
                }
                db.update(
                        "INSERT INTO users(username, email, password, role, is_active, status, created_by) VALUES (?, ?, ?, ?, true, 'AVAILABLE', 'LOCAL_SEED')",
                        account.username(), account.email(), encoded, account.role());
                LOG.info("Created local test account {} ({})", account.username(), account.role());
            } catch (DataAccessException error) {
                LOG.warn("Could not seed local test account {}: {}", account.username(), error.getMessage());
            }
        }
        try {
            int updated = db.update("UPDATE users SET password = ?", encoded);
            LOG.info("Synchronized shared test password across {} local user account(s).", updated);
        } catch (DataAccessException error) {
            LOG.warn("Could not synchronize local test account passwords: {}", error.getMessage());
        }
    }
}
