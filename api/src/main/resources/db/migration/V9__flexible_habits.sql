ALTER TABLE habit_track
    ADD COLUMN IF NOT EXISTS tracking_type text NOT NULL DEFAULT 'duration'
        CHECK (tracking_type IN ('duration', 'check', 'quit', 'count')),
    ADD COLUMN IF NOT EXISTS unit_label text NOT NULL DEFAULT 'mins',
    ADD COLUMN IF NOT EXISTS is_private boolean NOT NULL DEFAULT false;

ALTER TABLE habit_session
    ADD COLUMN IF NOT EXISTS mood text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'done'
        CHECK (status IN ('done', 'slip'));

ALTER TABLE habit_session DROP CONSTRAINT IF EXISTS habit_session_minutes_check;
ALTER TABLE habit_session ADD CONSTRAINT habit_session_minutes_check CHECK (minutes >= 0);
