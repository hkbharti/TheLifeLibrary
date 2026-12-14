package dev.hrishikesh.hub.showcase;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class NoteController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_DIFFICULTIES = List.of("Easy", "Medium", "Hard");

    private static final String BASE_SELECT = """
        SELECT id, slug, title, topic, body, code, python_code,
               difficulty, time_complexity, space_complexity, edge_cases,
               published_at, updated_at
        FROM vault_note
        """;

    private static final String PUBLISHED = BASE_SELECT + " WHERE published_at <= CURRENT_TIMESTAMP";

    private final JdbcClient jdbc;

    public NoteController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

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
        Timestamp publishedAt,
        Timestamp updatedAt
    ) {
        Note toResponse() {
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
                isPublished,
                pub,
                upd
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
        boolean published,
        Instant publishedAt,
        Instant updatedAt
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
        Boolean published
    ) {}

    @GetMapping("/api/public/notes")
    public List<Note> list() {
        return jdbc.sql(PUBLISHED + " ORDER BY published_at DESC, id DESC")
            .query(NoteRow.class)
            .list()
            .stream()
            .map(NoteRow::toResponse)
            .toList();
    }

    @GetMapping("/api/public/notes/{slug}")
    public Note detail(@PathVariable String slug) {
        return jdbc.sql(PUBLISHED + " AND slug = :slug")
            .param("slug", slug)
            .query(NoteRow.class)
            .optional()
            .map(NoteRow::toResponse)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/api/owner/notes")
    public List<Note> listOwner() {
        return jdbc.sql(BASE_SELECT + " ORDER BY updated_at DESC, id DESC")
            .query(NoteRow.class)
            .list()
            .stream()
            .map(NoteRow::toResponse)
            .toList();
    }

    @GetMapping("/api/owner/notes/{slug}")
    public Note detailOwner(@PathVariable String slug) {
        return jdbc.sql(BASE_SELECT + " WHERE slug = :slug")
            .param("slug", slug)
            .query(NoteRow.class)
            .optional()
            .map(NoteRow::toResponse)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping("/api/owner/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public Note create(@RequestBody NoteRequest req) {
        ValidatedNote v = validate(req);
        try {
            NoteRow row = jdbc.sql("""
                INSERT INTO vault_note (
                    slug, title, topic, body, code, python_code,
                    difficulty, time_complexity, space_complexity, edge_cases,
                    published_at, updated_at
                ) VALUES (
                    :slug, :title, :topic, :body, :code, :pythonCode,
                    :difficulty, :timeComplexity, :spaceComplexity, :edgeCases,
                    CASE WHEN :published THEN CURRENT_TIMESTAMP ELSE NULL END,
                    CURRENT_TIMESTAMP
                )
                RETURNING id, slug, title, topic, body, code, python_code,
                          difficulty, time_complexity, space_complexity, edge_cases,
                          published_at, updated_at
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
                .param("published", v.published)
                .query(NoteRow.class)
                .single();
            return row.toResponse();
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A note with this slug already exists");
        }
    }

    @PutMapping("/api/owner/notes/{id}")
    public Note update(@PathVariable long id, @RequestBody NoteRequest req) {
        ValidatedNote v = validate(req);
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
                    published_at = CASE
                        WHEN :published THEN COALESCE(published_at, CURRENT_TIMESTAMP)
                        ELSE NULL
                    END,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                RETURNING id, slug, title, topic, body, code, python_code,
                          difficulty, time_complexity, space_complexity, edge_cases,
                          published_at, updated_at
                """)
                .param("id", id)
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
                .param("published", v.published)
                .query(NoteRow.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            return row.toResponse();
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A note with this slug already exists");
        }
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
