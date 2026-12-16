package dev.hrishikesh.hub.showcase;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class NoteController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_DIFFICULTIES = List.of("Easy", "Medium", "Hard");

    private static final String BASE_SELECT = """
        SELECT id, slug, title, topic, body, code, python_code,
               difficulty, time_complexity, space_complexity, edge_cases, tags,
               published_at, updated_at, version
        FROM vault_note
        """;

    private static final String PUBLISHED = BASE_SELECT + " WHERE published_at <= CURRENT_TIMESTAMP";

    private final JdbcClient jdbc;

    public NoteController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record BacklinkRow(String slug, String title, String topic, boolean published) {}

    public record Backlink(String slug, String title, String topic, boolean published) {}

    public record NoteRevisionRow(
        long id,
        long noteId,
        String title,
        String topic,
        String body,
        String code,
        String pythonCode,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String edgeCases,
        String tags,
        Timestamp savedAt
    ) {
        NoteRevision toResponse() {
            return new NoteRevision(
                id,
                noteId,
                title,
                topic,
                body,
                code,
                pythonCode,
                difficulty,
                timeComplexity,
                spaceComplexity,
                edgeCases,
                parseTags(tags),
                savedAt != null ? savedAt.toInstant() : Instant.now()
            );
        }
    }

    public record NoteRevision(
        long id,
        long noteId,
        String title,
        String topic,
        String body,
        String code,
        String pythonCode,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String edgeCases,
        List<String> tags,
        Instant savedAt
    ) {}

    public record NoteRow(
        long id,
        String slug,
        String title,
        String topic,
        String body,
        String code,
        String pythonCode,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String edgeCases,
        String tags,
        Timestamp publishedAt,
        Timestamp updatedAt,
        int version
    ) {
        Note toResponse(List<Backlink> backlinks) {
            Instant pub = publishedAt != null ? publishedAt.toInstant() : null;
            Instant upd = updatedAt != null ? updatedAt.toInstant() : Instant.now();
            boolean isPublished = pub != null && !pub.isAfter(Instant.now());
            return new Note(
                id,
                slug,
                title,
                topic,
                body,
                code,
                pythonCode,
                difficulty,
                timeComplexity,
                spaceComplexity,
                edgeCases,
                parseTags(tags),
                backlinks,
                isPublished,
                pub,
                upd,
                version
            );
        }
    }

    public record Note(
        long id,
        String slug,
        String title,
        String topic,
        String body,
        String code,
        String pythonCode,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String edgeCases,
        List<String> tags,
        List<Backlink> backlinks,
        boolean published,
        Instant publishedAt,
        Instant updatedAt,
        int version
    ) {}

    public record NoteRequest(
        String slug,
        String title,
        String topic,
        String body,
        String code,
        String pythonCode,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String edgeCases,
        List<String> tags,
        Boolean published,
        Integer expectedVersion
    ) {}

    @GetMapping("/api/public/notes")
    public List<Note> list() {
        return jdbc.sql(PUBLISHED + " ORDER BY published_at DESC, id DESC")
            .query(NoteRow.class)
            .list()
            .stream()
            .map(r -> r.toResponse(List.of()))
            .toList();
    }

    @GetMapping("/api/public/notes/{slug}")
    public Note detail(@PathVariable String slug) {
        NoteRow row = jdbc.sql(PUBLISHED + " AND slug = :slug")
            .param("slug", slug)
            .query(NoteRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return row.toResponse(loadBacklinks(row.slug(), false));
    }

    @GetMapping("/api/owner/notes")
    public List<Note> listOwner() {
        return jdbc.sql(BASE_SELECT + " ORDER BY updated_at DESC, id DESC")
            .query(NoteRow.class)
            .list()
            .stream()
            .map(r -> r.toResponse(List.of()))
            .toList();
    }

    @GetMapping("/api/owner/notes/{slug}")
    public Note detailOwner(@PathVariable String slug) {
        NoteRow row = jdbc.sql(BASE_SELECT + " WHERE slug = :slug")
            .param("slug", slug)
            .query(NoteRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return row.toResponse(loadBacklinks(row.slug(), true));
    }

    @PostMapping("/api/owner/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public Note create(@RequestBody NoteRequest req) {
        ValidatedNote v = validate(req);
        try {
            NoteRow row = jdbc.sql("""
                INSERT INTO vault_note (
                    slug, title, topic, body, code, python_code,
                    difficulty, time_complexity, space_complexity, edge_cases, tags,
                    published_at, updated_at
                ) VALUES (
                    :slug, :title, :topic, :body, :code, :pythonCode,
                    :difficulty, :timeComplexity, :spaceComplexity, :edgeCases, :tags,
                    CASE WHEN :published THEN CURRENT_TIMESTAMP ELSE NULL END,
                    CURRENT_TIMESTAMP
                )
                RETURNING id, slug, title, topic, body, code, python_code,
                          difficulty, time_complexity, space_complexity, edge_cases, tags,
                          published_at, updated_at, version
                """)
                .param("slug", v.slug)
                .param("title", v.title)
                .param("topic", v.topic)
                .param("body", v.body)
                .param("code", v.code)
                .param("pythonCode", v.pythonCode)
                .param("difficulty", v.difficulty)
                .param("timeComplexity", v.timeComplexity)
                .param("spaceComplexity", v.spaceComplexity)
                .param("edgeCases", v.edgeCases)
                .param("tags", v.tagsCsv)
                .param("published", v.published)
                .query(NoteRow.class)
                .single();
            return row.toResponse(List.of());
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A note with this slug already exists");
        }
    }

    @PutMapping("/api/owner/notes/{id}")
    @Transactional
    public Note update(@PathVariable long id, @RequestBody NoteRequest req) {
        ValidatedNote v = validate(req);
        NoteRow existing = jdbc.sql(BASE_SELECT + " WHERE id = :id FOR UPDATE")
            .param("id", id)
            .query(NoteRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        if (req.expectedVersion() != null && existing.version() != req.expectedVersion()) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "This note was updated in another tab or session. Reload the latest version before saving."
            );
        }

        try {
            NoteRow row = jdbc.sql("""
                UPDATE vault_note SET
                    slug = :slug,
                    title = :title,
                    topic = :topic,
                    body = :body,
                    code = :code,
                    python_code = :pythonCode,
                    difficulty = :difficulty,
                    time_complexity = :timeComplexity,
                    space_complexity = :spaceComplexity,
                    edge_cases = :edgeCases,
                    tags = :tags,
                    published_at = CASE
                        WHEN :published THEN COALESCE(published_at, CURRENT_TIMESTAMP)
                        ELSE NULL
                    END,
                    updated_at = CURRENT_TIMESTAMP,
                    version = version + 1
                WHERE id = :id AND version = :currentVersion
                RETURNING id, slug, title, topic, body, code, python_code,
                          difficulty, time_complexity, space_complexity, edge_cases, tags,
                          published_at, updated_at, version
                """)
                .param("id", id)
                .param("currentVersion", existing.version())
                .param("slug", v.slug)
                .param("title", v.title)
                .param("topic", v.topic)
                .param("body", v.body)
                .param("code", v.code)
                .param("pythonCode", v.pythonCode)
                .param("difficulty", v.difficulty)
                .param("timeComplexity", v.timeComplexity)
                .param("spaceComplexity", v.spaceComplexity)
                .param("edgeCases", v.edgeCases)
                .param("tags", v.tagsCsv)
                .param("published", v.published)
                .query(NoteRow.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This note was updated concurrently. Reload the latest version before saving."
                ));

            // Snapshot pre-update state only after the note UPDATE succeeds inside the same transaction.
            snapshotRevision(existing);
            return row.toResponse(loadBacklinks(row.slug(), true));
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A note with this slug already exists");
        }
    }

    @GetMapping("/api/owner/notes/{id}/revisions")
    public List<NoteRevision> listRevisions(@PathVariable long id) {
        jdbc.sql("SELECT id FROM vault_note WHERE id = :id")
            .param("id", id)
            .query(Long.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        return jdbc.sql("""
            SELECT id, note_id, title, topic, body, code, python_code,
                   difficulty, time_complexity, space_complexity, edge_cases, tags, saved_at
            FROM vault_note_revision
            WHERE note_id = :noteId
            ORDER BY saved_at DESC, id DESC
            LIMIT 25
            """)
            .param("noteId", id)
            .query(NoteRevisionRow.class)
            .list()
            .stream()
            .map(NoteRevisionRow::toResponse)
            .toList();
    }

    @PostMapping("/api/owner/notes/{id}/revisions/{revId}/restore")
    @Transactional
    public Note restoreRevision(@PathVariable long id, @PathVariable long revId) {
        NoteRow existing = jdbc.sql(BASE_SELECT + " WHERE id = :id FOR UPDATE")
            .param("id", id)
            .query(NoteRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        NoteRevisionRow rev = jdbc.sql("""
            SELECT id, note_id, title, topic, body, code, python_code,
                   difficulty, time_complexity, space_complexity, edge_cases, tags, saved_at
            FROM vault_note_revision
            WHERE id = :revId AND note_id = :noteId
            """)
            .param("revId", revId)
            .param("noteId", id)
            .query(NoteRevisionRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        NoteRow restored = jdbc.sql("""
            UPDATE vault_note SET
                title = :title,
                topic = :topic,
                body = :body,
                code = :code,
                python_code = :pythonCode,
                difficulty = :difficulty,
                time_complexity = :timeComplexity,
                space_complexity = :spaceComplexity,
                edge_cases = :edgeCases,
                tags = :tags,
                updated_at = CURRENT_TIMESTAMP,
                version = version + 1
            WHERE id = :id AND version = :currentVersion
            RETURNING id, slug, title, topic, body, code, python_code,
                      difficulty, time_complexity, space_complexity, edge_cases, tags,
                      published_at, updated_at, version
            """)
            .param("id", id)
            .param("currentVersion", existing.version())
            .param("title", rev.title())
            .param("topic", rev.topic())
            .param("body", rev.body())
            .param("code", rev.code())
            .param("pythonCode", rev.pythonCode())
            .param("difficulty", rev.difficulty())
            .param("timeComplexity", rev.timeComplexity())
            .param("spaceComplexity", rev.spaceComplexity())
            .param("edgeCases", rev.edgeCases())
            .param("tags", rev.tags())
            .query(NoteRow.class)
            .single();

        snapshotRevision(existing);
        return restored.toResponse(loadBacklinks(restored.slug(), true));
    }

    @DeleteMapping("/api/owner/notes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        int deleted = jdbc.sql("DELETE FROM vault_note WHERE id = :id")
            .param("id", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private void snapshotRevision(NoteRow existing) {
        jdbc.sql("""
            INSERT INTO vault_note_revision (
                note_id, title, topic, body, code, python_code,
                difficulty, time_complexity, space_complexity, edge_cases, tags
            ) VALUES (
                :noteId, :title, :topic, :body, :code, :pythonCode,
                :difficulty, :timeComplexity, :spaceComplexity, :edgeCases, :tags
            )
            """)
            .param("noteId", existing.id())
            .param("title", existing.title())
            .param("topic", existing.topic())
            .param("body", existing.body())
            .param("code", existing.code())
            .param("pythonCode", existing.pythonCode())
            .param("difficulty", existing.difficulty())
            .param("timeComplexity", existing.timeComplexity())
            .param("spaceComplexity", existing.spaceComplexity())
            .param("edgeCases", existing.edgeCases())
            .param("tags", existing.tags())
            .update();
    }

    private List<Backlink> loadBacklinks(String targetSlug, boolean includeDrafts) {
        String wikiPattern = "%[[" + targetSlug + "]]%";
        String urlPattern = "%/vault/" + targetSlug + "%";
        String sql = includeDrafts
            ? """
              SELECT slug, title, topic, (published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP) AS published
              FROM vault_note
              WHERE slug <> :slug AND (body ILIKE :wiki OR body ILIKE :url)
              ORDER BY updated_at DESC
              LIMIT 15
              """
            : """
              SELECT slug, title, topic, TRUE AS published
              FROM vault_note
              WHERE slug <> :slug
                AND published_at <= CURRENT_TIMESTAMP
                AND (body ILIKE :wiki OR body ILIKE :url)
              ORDER BY published_at DESC
              LIMIT 15
              """;
        return jdbc.sql(sql)
            .param("slug", targetSlug)
            .param("wiki", wikiPattern)
            .param("url", urlPattern)
            .query(BacklinkRow.class)
            .list()
            .stream()
            .map(r -> new Backlink(r.slug(), r.title(), r.topic(), r.published()))
            .toList();
    }

    private static List<String> parseTags(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .distinct()
            .toList();
    }

    private record ValidatedNote(
        String slug,
        String title,
        String topic,
        String body,
        String code,
        String pythonCode,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String edgeCases,
        String tagsCsv,
        boolean published
    ) {}

    private static ValidatedNote validate(NoteRequest req) {
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String title = trim(req.title());
        String topic = trim(req.topic());
        String body = trim(req.body());
        if (title.isEmpty() || topic.isEmpty() || body.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title, topic, and body are required");
        }

        String rawSlug = trim(req.slug());
        String slug = rawSlug.isEmpty() ? slugify(title) : rawSlug.toLowerCase(Locale.ROOT);
        if (!SLUG_PATTERN.matcher(slug).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid slug format");
        }

        String difficulty = trim(req.difficulty());
        if (difficulty.isEmpty()) difficulty = "Medium";
        if (!ALLOWED_DIFFICULTIES.contains(difficulty)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid difficulty");
        }

        String tagsCsv = req.tags() == null
            ? ""
            : req.tags().stream()
                .map(t -> trim(t).toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\-+#._ ]", ""))
                .filter(t -> !t.isEmpty())
                .distinct()
                .limit(12)
                .reduce((a, b) -> a + "," + b)
                .orElse("");

        return new ValidatedNote(
            slug,
            title,
            topic,
            body,
            trimOrNull(req.code()),
            trimOrNull(req.pythonCode()),
            difficulty,
            trim(req.timeComplexity()),
            trim(req.spaceComplexity()),
            trim(req.edgeCases()),
            tagsCsv,
            Boolean.TRUE.equals(req.published())
        );
    }

    private static String slugify(String input) {
        String s = input.toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("^-+|-+$", "");
        return s.length() > 64 ? s.substring(0, 64).replaceAll("-+$", "") : s;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }

    private static String trimOrNull(String s) {
        String t = trim(s);
        return t.isEmpty() ? null : t;
    }
}
