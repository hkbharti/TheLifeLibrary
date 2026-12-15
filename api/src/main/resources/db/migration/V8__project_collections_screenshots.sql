ALTER TABLE project_item
    ADD COLUMN IF NOT EXISTS collection_name text NOT NULL DEFAULT 'Core Systems',
    ADD COLUMN IF NOT EXISTS screenshot_url text;

UPDATE project_item
SET collection_name = 'Systems & Simulators'
WHERE slug = 'cpu-scheduling-visualizer';
