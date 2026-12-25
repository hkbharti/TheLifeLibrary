-- =========================================================================
-- PostgreSQL GIN Full-Text Search Indexes
-- Expressions match SearchController to_tsvector('english', ...) clauses
-- verbatim so PostgreSQL can use Bitmap Index Scans as the library grows.
-- =========================================================================

CREATE INDEX IF NOT EXISTS project_item_fts_gin_idx ON project_item USING GIN (
    to_tsvector('english',
        COALESCE(title,'') || ' ' || COALESCE(tagline,'') || ' ' ||
        COALESCE(category,'') || ' ' || COALESCE(collection_name,'') || ' ' ||
        COALESCE(summary,'') || ' ' || COALESCE(architecture,'') || ' ' ||
        COALESCE(tech_stack,''))
);

CREATE INDEX IF NOT EXISTS vault_note_public_fts_gin_idx ON vault_note USING GIN (
    to_tsvector('english',
        COALESCE(title,'') || ' ' || COALESCE(topic,'') || ' ' ||
        COALESCE(tags,'') || ' ' || COALESCE(body,''))
);

CREATE INDEX IF NOT EXISTS vault_note_owner_fts_gin_idx ON vault_note USING GIN (
    to_tsvector('english',
        COALESCE(title,'') || ' ' || COALESCE(topic,'') || ' ' ||
        COALESCE(tags,'') || ' ' || COALESCE(body,'') || ' ' || COALESCE(code,''))
);

CREATE INDEX IF NOT EXISTS study_note_fts_gin_idx ON study_note USING GIN (
    to_tsvector('english',
        COALESCE(topic,'') || ' ' || COALESCE(title,'') || ' ' ||
        COALESCE(summary,'') || ' ' || COALESCE(content,'') || ' ' || COALESCE(tags,''))
);

CREATE INDEX IF NOT EXISTS journal_entry_fts_gin_idx ON journal_entry USING GIN (
    to_tsvector('english',
        COALESCE(title,'') || ' ' || COALESCE(category,'') || ' ' ||
        COALESCE(highlights,'') || ' ' || COALESCE(body,'') || ' ' ||
        COALESCE(next_focus,'') || ' ' || COALESCE(tags,''))
);

CREATE INDEX IF NOT EXISTS book_item_fts_gin_idx ON book_item USING GIN (
    to_tsvector('english',
        COALESCE(title,'') || ' ' || COALESCE(author,'') || ' ' ||
        COALESCE(category,'') || ' ' || COALESCE(public_takeaway,'') || ' ' ||
        COALESCE(quote,''))
);

CREATE INDEX IF NOT EXISTS habit_track_fts_gin_idx ON habit_track USING GIN (
    to_tsvector('english',
        COALESCE(name,'') || ' ' || COALESCE(category,''))
);
