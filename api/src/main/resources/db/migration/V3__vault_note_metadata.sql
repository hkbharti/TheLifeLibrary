ALTER TABLE vault_note
    ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'Medium',
    ADD COLUMN IF NOT EXISTS time_complexity text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS space_complexity text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS edge_cases text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS python_code text,
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
