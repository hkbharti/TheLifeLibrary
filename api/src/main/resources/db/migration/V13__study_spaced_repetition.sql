ALTER TABLE study_note
    ADD COLUMN IF NOT EXISTS next_review_date date,
    ADD COLUMN IF NOT EXISTS review_interval_days integer NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS last_reviewed_at timestamptz;
