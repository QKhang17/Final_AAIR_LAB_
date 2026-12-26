package vn.edu.aair.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Ensures older local development databases receive additive schema patches
 * (document storage columns, AI extraction queue, shared auth tables, and
 * review source page) before scheduled workers or requests touch them.
 * Inactive in {@code qa} and {@code prod} profiles.
 */
@Component
@Profile("default")
public class LocalSchemaCompatibilityInitializer {
    private static final Logger LOG = LoggerFactory.getLogger(LocalSchemaCompatibilityInitializer.class);

    private final JdbcTemplate db;

    public LocalSchemaCompatibilityInitializer(JdbcTemplate db) {
        this.db = db;
    }

    @PostConstruct
    void ensureCompatibleSchema() {
        try {
            Boolean oldTrigger = db.queryForObject(
                    "SELECT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='audit_history_enqueue' AND NOT tgisinternal)",
                    Boolean.class);
            if (Boolean.TRUE.equals(oldTrigger)) db.execute("DROP TRIGGER IF EXISTS audit_history_enqueue ON audit_logs");
        } catch (DataAccessException error) {
            LOG.warn("Could not remove the legacy audit trigger: {}", error.getMessage());
        }
        ensureTable("manual_result_drafts", """
                CREATE TABLE IF NOT EXISTS manual_result_drafts (
                    task_id BIGINT PRIMARY KEY REFERENCES annotation_tasks(id) ON DELETE CASCADE,
                    user_id BIGINT NOT NULL REFERENCES users(id), revision BIGINT NOT NULL,
                    labels JSONB NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """);
        ensureTable("manual_result_history_outbox", """
                CREATE TABLE IF NOT EXISTS manual_result_history_outbox (
                    audit_id BIGINT PRIMARY KEY, task_id BIGINT NOT NULL, payload JSONB NOT NULL
                )
                """);
        ensureColumn("documents", "file_data",
                "ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_data BYTEA");
        ensureColumn("annotations", "source_label", "ALTER TABLE annotations ADD COLUMN IF NOT EXISTS source_label TEXT");
        ensureColumn("annotations", "reviewed", "ALTER TABLE annotations ADD COLUMN IF NOT EXISTS reviewed BOOLEAN NOT NULL DEFAULT FALSE");
        ensureColumn("documents", "file_size",
                "ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_size BIGINT");
        ensureColumn("documents", "content_type",
                "ALTER TABLE documents ADD COLUMN IF NOT EXISTS content_type VARCHAR(100)");
        ensureColumn("documents", "storage_key",
                "ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_key VARCHAR(255)",
                "CREATE INDEX IF NOT EXISTS idx_documents_storage_key ON documents(storage_key) WHERE storage_key IS NOT NULL");

        ensureColumn("users", "must_change_password",
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE");
        ensureColumn("users", "session_version",
                "ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0");

        ensureColumn("review_field_decisions", "final_source_page",
                "ALTER TABLE review_field_decisions ADD COLUMN IF NOT EXISTS final_source_page INTEGER",
                "ALTER TABLE review_field_decisions DROP CONSTRAINT IF EXISTS review_field_decisions_final_source_page_check",
                "ALTER TABLE review_field_decisions ADD CONSTRAINT review_field_decisions_final_source_page_check CHECK (final_source_page IS NULL OR final_source_page > 0)");

        ensureTable("ai_extraction_jobs",
                """
                CREATE TABLE IF NOT EXISTS ai_extraction_jobs (
                    id UUID PRIMARY KEY,
                    task_id BIGINT NOT NULL REFERENCES annotation_tasks(id) ON DELETE CASCADE,
                    requested_by BIGINT NOT NULL REFERENCES users(id),
                    requested_username VARCHAR(100) NOT NULL,
                    provider VARCHAR(30) NOT NULL,
                    prompt_override TEXT,
                    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
                    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
                    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    started_at TIMESTAMPTZ,
                    finished_at TIMESTAMPTZ,
                    result_run_id UUID,
                    result_model VARCHAR(120),
                    saved_results INTEGER,
                    error_message VARCHAR(500),
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    CONSTRAINT ai_extraction_jobs_status_check CHECK (status IN ('PENDING','RUNNING','COMPLETED','FAILED'))
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_ai_extraction_jobs_pending ON ai_extraction_jobs(status,next_attempt_at,created_at)",
                "CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_extraction_jobs_active_task ON ai_extraction_jobs(task_id) WHERE status IN ('PENDING','RUNNING')");

        ensureTable("manual_session_ai_jobs",
                """
                CREATE TABLE IF NOT EXISTS manual_session_ai_jobs (
                    id UUID PRIMARY KEY,
                    session_id BIGINT NOT NULL REFERENCES annotation_sessions(id) ON DELETE CASCADE,
                    document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','RUNNING','COMPLETED','FAILED')),
                    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
                    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    started_at TIMESTAMPTZ, finished_at TIMESTAMPTZ, result_model VARCHAR(120),
                    result_labels JSONB, error_message VARCHAR(500),
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE (session_id, document_id)
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_manual_session_ai_pending ON manual_session_ai_jobs(status,next_attempt_at,created_at)");

        ensureTable("auth_login_attempt_windows",
                """
                CREATE TABLE IF NOT EXISTS auth_login_attempt_windows (
                    window_key VARCHAR(64) PRIMARY KEY,
                    window_started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0)
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_auth_login_attempt_windows_started ON auth_login_attempt_windows(window_started_at)");

        ensureTable("jwt_revocations",
                """
                CREATE TABLE IF NOT EXISTS jwt_revocations (
                    token_fingerprint VARCHAR(64) PRIMARY KEY,
                    expires_at TIMESTAMPTZ NOT NULL
                )
                """,
                "CREATE INDEX IF NOT EXISTS idx_jwt_revocations_expires ON jwt_revocations(expires_at)");
    }

    private void ensureColumn(String table, String column, String... ddlStatements) {
        try {
            Boolean exists = db.queryForObject(
                    "SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name=? AND column_name=?)",
                    Boolean.class, table, column);
            if (Boolean.TRUE.equals(exists)) {
                return;
            }
            applyStatements(table + "." + column, List.of(ddlStatements));
        } catch (DataAccessException error) {
            LOG.warn("Could not verify or apply schema patch for {}.{}: {}", table, column, error.getMessage());
        }
    }

    private void ensureTable(String table, String... ddlStatements) {
        try {
            Boolean exists = db.queryForObject(
                    "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=?)",
                    Boolean.class, table);
            if (Boolean.TRUE.equals(exists)) {
                return;
            }
            applyStatements(table, List.of(ddlStatements));
        } catch (DataAccessException error) {
            LOG.warn("Could not verify or apply schema patch for table {}: {}", table, error.getMessage());
        }
    }

    private void applyStatements(String target, List<String> statements) {
        for (String sql : statements) {
            db.execute(sql);
        }
        LOG.info("Applied local schema compatibility patch for {}", target);
    }
}
