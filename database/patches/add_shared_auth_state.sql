-- Persist login throttling and JWT revocation state across backend instances.
-- Run once on the aair_db database.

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
