package vn.edu.aair.auth;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Revokes JWT IDs until their natural expiry. Use a shared store for multi-node deployments.
 */
@Component
public class JwtRevocationService {
    private final JdbcTemplate db;

    public JwtRevocationService(JdbcTemplate db) {
        this.db = db;
    }

    @Transactional
    public void revoke(String tokenId, Instant expiresAt) {
        if (tokenId == null || tokenId.isBlank() || expiresAt == null || !expiresAt.isAfter(Instant.now())) return;
        db.update("DELETE FROM jwt_revocations WHERE expires_at<=CURRENT_TIMESTAMP");
        db.update("""
                INSERT INTO jwt_revocations(token_fingerprint,expires_at) VALUES (?,?)
                ON CONFLICT (token_fingerprint) DO UPDATE SET expires_at=EXCLUDED.expires_at
                """, tokenId, OffsetDateTime.ofInstant(expiresAt, ZoneOffset.UTC));
    }

    @Transactional(readOnly = true)
    public boolean isRevoked(String tokenId) {
        if (tokenId == null || tokenId.isBlank()) return false;
        return Boolean.TRUE.equals(db.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM jwt_revocations WHERE token_fingerprint=? AND expires_at>CURRENT_TIMESTAMP)",
                Boolean.class, tokenId));
    }

    @Scheduled(fixedDelayString = "${app.auth.revocation-cleanup-delay-ms:3600000}")
    @Transactional
    public void purgeExpired() {
        db.update("DELETE FROM jwt_revocations WHERE expires_at<=CURRENT_TIMESTAMP");
    }
}
