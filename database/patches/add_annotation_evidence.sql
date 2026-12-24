-- Apply before starting the backend outside the default development profile.
ALTER TABLE annotations ADD COLUMN IF NOT EXISTS source_label TEXT;
ALTER TABLE annotations ADD COLUMN IF NOT EXISTS reviewed BOOLEAN NOT NULL DEFAULT FALSE;
