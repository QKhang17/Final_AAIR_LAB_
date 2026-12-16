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
