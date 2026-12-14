-- Durable queue for AI extraction requests. Existing result tables remain the
-- source of extracted values; this table stores only job state and metadata.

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
    ON ai_extraction_jobs(status,next_attempt_at,created_at);
CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_extraction_jobs_active_task
    ON ai_extraction_jobs(task_id) WHERE status IN ('PENDING','RUNNING');
