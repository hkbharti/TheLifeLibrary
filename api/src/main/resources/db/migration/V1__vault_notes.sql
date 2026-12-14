CREATE TABLE vault_note (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title text NOT NULL,
    topic text NOT NULL,
    body text NOT NULL,
    code text,
    published_at timestamptz
);

CREATE INDEX vault_note_publication ON vault_note (published_at DESC, id DESC)
    WHERE published_at IS NOT NULL;
