-- Consolidated idempotent patch for existing AAIR PostgreSQL databases.
-- Safe to run multiple times in pgAdmin 4 Query Tool on aair_db.

BEGIN;

-- 1. PDF storage columns on documents
ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_data BYTEA;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_size BIGINT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS content_type VARCHAR(100);
ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_key VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_documents_storage_key
    ON documents(storage_key) WHERE storage_key IS NOT NULL;

-- 2. Optional source page for custom reviewer values
ALTER TABLE review_field_decisions
    ADD COLUMN IF NOT EXISTS final_source_page INTEGER;
ALTER TABLE review_field_decisions
    DROP CONSTRAINT IF EXISTS review_field_decisions_final_source_page_check;
ALTER TABLE review_field_decisions
    ADD CONSTRAINT review_field_decisions_final_source_page_check
    CHECK (final_source_page IS NULL OR final_source_page > 0);

-- 3. Durable AI extraction job queue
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
);
CREATE INDEX IF NOT EXISTS idx_ai_extraction_jobs_pending
    ON ai_extraction_jobs(status, next_attempt_at, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_extraction_jobs_active_task
    ON ai_extraction_jobs(task_id) WHERE status IN ('PENDING','RUNNING');

-- 4. Shared login throttling and JWT revocation state
CREATE TABLE IF NOT EXISTS auth_login_attempt_windows (
    window_key VARCHAR(64) PRIMARY KEY,
    window_started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0)
);
CREATE INDEX IF NOT EXISTS idx_auth_login_attempt_windows_started
    ON auth_login_attempt_windows(window_started_at);

CREATE TABLE IF NOT EXISTS jwt_revocations (
    token_fingerprint VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jwt_revocations_expires
    ON jwt_revocations(expires_at);


-- One Gemini result per document in a MANUAL session. Apply after the base schema.
CREATE TABLE IF NOT EXISTS manual_session_ai_jobs (
    id UUID PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES annotation_sessions(id) ON DELETE CASCADE,
    document_id BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING','RUNNING','COMPLETED','FAILED')),
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
    next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    result_model VARCHAR(120),
    result_labels JSONB,
    error_message VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (session_id, document_id)
);
CREATE INDEX IF NOT EXISTS idx_manual_session_ai_pending
    ON manual_session_ai_jobs(status, next_attempt_at, created_at);

COMMIT;
