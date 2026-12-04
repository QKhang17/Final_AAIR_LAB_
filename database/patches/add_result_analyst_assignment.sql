BEGIN;

ALTER TABLE annotation_sessions
    ADD COLUMN IF NOT EXISTS analyst_id BIGINT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'annotation_sessions_analyst_id_fkey'
    ) THEN
        ALTER TABLE annotation_sessions
            ADD CONSTRAINT annotation_sessions_analyst_id_fkey
            FOREIGN KEY (analyst_id) REFERENCES users(id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_sessions_analyst_id
    ON annotation_sessions(analyst_id);

COMMENT ON COLUMN annotation_sessions.analyst_id IS
    'Result Analyst assigned to compare AI runs for this session';

COMMIT;
