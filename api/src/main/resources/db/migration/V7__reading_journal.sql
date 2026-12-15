ALTER TABLE book_item
    ADD COLUMN IF NOT EXISTS completed_at date;

UPDATE book_item
SET completed_at = CURRENT_DATE
WHERE status = 'Completed' AND completed_at IS NULL;

ALTER TABLE book_chapter
    ADD COLUMN IF NOT EXISTS linked_note_slug text,
    ADD COLUMN IF NOT EXISTS linked_project_slug text;

CREATE TABLE IF NOT EXISTS book_session (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    book_id bigint NOT NULL REFERENCES book_item(id) ON DELETE CASCADE,
    session_date date NOT NULL DEFAULT CURRENT_DATE,
    pages_read integer NOT NULL CHECK (pages_read > 0),
    minutes integer NOT NULL DEFAULT 30 CHECK (minutes > 0),
    note text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS book_session_book_date_idx
    ON book_session (book_id, session_date DESC, id DESC);
