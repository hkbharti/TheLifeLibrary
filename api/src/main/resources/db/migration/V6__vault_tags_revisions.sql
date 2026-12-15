ALTER TABLE vault_note
    ADD COLUMN IF NOT EXISTS tags text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS vault_note_revision (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    note_id bigint NOT NULL REFERENCES vault_note(id) ON DELETE CASCADE,
    title text NOT NULL,
    topic text NOT NULL,
    body text NOT NULL,
    code text,
    python_code text,
    difficulty text NOT NULL DEFAULT 'Medium',
    time_complexity text NOT NULL DEFAULT '',
    space_complexity text NOT NULL DEFAULT '',
    edge_cases text NOT NULL DEFAULT '',
    tags text NOT NULL DEFAULT '',
    saved_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vault_note_revision_note_idx
    ON vault_note_revision (note_id, saved_at DESC, id DESC);
