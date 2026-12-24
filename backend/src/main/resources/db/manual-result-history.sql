-- Apply before starting the backend in non-default profiles.
-- Remove the previous generic audit mirror trigger if it was installed.
DROP TRIGGER IF EXISTS audit_history_enqueue ON audit_logs;

CREATE TABLE IF NOT EXISTS manual_result_drafts (
    task_id BIGINT PRIMARY KEY REFERENCES annotation_tasks(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id),
    revision BIGINT NOT NULL,
    labels JSONB NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS manual_result_history_outbox (
    audit_id BIGINT PRIMARY KEY,
    task_id BIGINT NOT NULL,
    payload JSONB NOT NULL
);
