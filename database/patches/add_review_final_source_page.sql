-- Add an optional source page for a reviewer's custom final value.
-- Run once on the aair_db database.

ALTER TABLE review_field_decisions
    ADD COLUMN IF NOT EXISTS final_source_page INTEGER;

ALTER TABLE review_field_decisions
    DROP CONSTRAINT IF EXISTS review_field_decisions_final_source_page_check;

ALTER TABLE review_field_decisions
    ADD CONSTRAINT review_field_decisions_final_source_page_check
    CHECK (final_source_page IS NULL OR final_source_page > 0);
