CREATE INDEX IF NOT EXISTS habit_session_habit_date_idx
    ON habit_session (habit_id, session_date DESC);

CREATE INDEX IF NOT EXISTS habit_session_date_idx
    ON habit_session (session_date);
