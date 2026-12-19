package dev.hrishikesh.hub.showcase;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/owner/study")
public class StudyNoteController {
    private static final List<String> ALLOWED_KINDS = List.of("concept", "interview", "cheatsheet");
    private static final List<String> ALLOWED_DIFFICULTIES = List.of("Core", "Intermediate", "Senior");
    private static final List<String> ALLOWED_STATUSES = List.of("To Revise", "Reviewing", "Mastered");

    private final JdbcClient jdbc;

    public StudyNoteController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record StudyRow(
        long id,
        String topic,
        String kind,
        String title,
        String summary,
        String content,
        String difficulty,
        String status,
        String tags,
        int sortOrder,
        Timestamp createdAt,
        Timestamp updatedAt
    ) {
        StudyNote toResponse() {
            return new StudyNote(
                id,
                topic,
                kind,
                title,
                summary,
                content,
                difficulty,
                status,
                parseTags(tags),
                sortOrder,
                createdAt != null ? createdAt.toInstant() : Instant.now(),
                updatedAt != null ? updatedAt.toInstant() : Instant.now()
            );
        }
    }

    public record StudyNote(
        long id,
        String topic,
        String kind,
        String title,
        String summary,
        String content,
        String difficulty,
        String status,
        List<String> tags,
        int sortOrder,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record StudyNoteRequest(
        String topic,
        String kind,
        String title,
        String summary,
        String content,
        String difficulty,
        String status,
        List<String> tags,
        Integer sortOrder
    ) {}

    @GetMapping
    public List<StudyNote> list(
        @RequestParam(required = false) String topic,
        @RequestParam(required = false) String kind
    ) {
        String topicFilter = trim(topic);
        String kindFilter = trim(kind).toLowerCase(Locale.ROOT);
        if (!ALLOWED_KINDS.contains(kindFilter)) {
            kindFilter = "";
        }

        return jdbc.sql("""
            SELECT id, topic, kind, title, summary, content, difficulty, status, tags, sort_order, created_at, updated_at
            FROM study_note
            WHERE (:topic = '' OR LOWER(topic) = LOWER(:topic))
              AND (:kind = '' OR kind = :kind)
            ORDER BY topic ASC, sort_order ASC, id DESC
            """)
            .param("topic", topicFilter)
            .param("kind", kindFilter)
            .query(StudyRow.class)
            .list()
            .stream()
            .map(StudyRow::toResponse)
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StudyNote create(@RequestBody StudyNoteRequest req) {
        ValidatedStudy v = validate(req);
        StudyRow row = jdbc.sql("""
            INSERT INTO study_note (topic, kind, title, summary, content, difficulty, status, tags, sort_order, updated_at)
            VALUES (:topic, :kind, :title, :summary, :content, :difficulty, :status, :tags, :sortOrder, CURRENT_TIMESTAMP)
            RETURNING id, topic, kind, title, summary, content, difficulty, status, tags, sort_order, created_at, updated_at
            """)
            .param("topic", v.topic)
            .param("kind", v.kind)
            .param("title", v.title)
            .param("summary", v.summary)
            .param("content", v.content)
            .param("difficulty", v.difficulty)
            .param("status", v.status)
            .param("tags", v.tagsCsv)
            .param("sortOrder", v.sortOrder)
            .query(StudyRow.class)
            .single();
        return row.toResponse();
    }

    @PutMapping("/{id}")
    public StudyNote update(@PathVariable long id, @RequestBody StudyNoteRequest req) {
        ValidatedStudy v = validate(req);
        StudyRow row = jdbc.sql("""
            UPDATE study_note SET
                topic = :topic,
                kind = :kind,
                title = :title,
                summary = :summary,
                content = :content,
                difficulty = :difficulty,
                status = :status,
                tags = :tags,
                sort_order = :sortOrder,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
            RETURNING id, topic, kind, title, summary, content, difficulty, status, tags, sort_order, created_at, updated_at
            """)
            .param("id", id)
            .param("topic", v.topic)
            .param("kind", v.kind)
            .param("title", v.title)
            .param("summary", v.summary)
            .param("content", v.content)
            .param("difficulty", v.difficulty)
            .param("status", v.status)
            .param("tags", v.tagsCsv)
            .param("sortOrder", v.sortOrder)
            .query(StudyRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return row.toResponse();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        int deleted = jdbc.sql("DELETE FROM study_note WHERE id = :id")
            .param("id", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private record ValidatedStudy(
        String topic,
        String kind,
        String title,
        String summary,
        String content,
        String difficulty,
        String status,
        String tagsCsv,
        int sortOrder
    ) {}

    private static ValidatedStudy validate(StudyNoteRequest req) {
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String topic = trim(req.topic());
        String title = trim(req.title());
        String content = trim(req.content());
        if (topic.isEmpty() || title.isEmpty() || content.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Topic, title, and content are required");
        }
        if (topic.length() > 60) topic = topic.substring(0, 60);

        String kind = trim(req.kind()).toLowerCase(Locale.ROOT);
        if (!ALLOWED_KINDS.contains(kind)) kind = "concept";

        String difficulty = trim(req.difficulty());
        if (!ALLOWED_DIFFICULTIES.contains(difficulty)) difficulty = "Core";

        String status = trim(req.status());
        if (!ALLOWED_STATUSES.contains(status)) status = "To Revise";

        int sortOrder = req.sortOrder() != null ? Math.max(0, Math.min(req.sortOrder(), 9999)) : 100;
        return new ValidatedStudy(topic, kind, title, trim(req.summary()), content, difficulty, status, normalizeTags(req.tags()), sortOrder);
    }

    private static List<String> parseTags(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return Arrays.stream(csv.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .distinct()
            .toList();
    }

    private static String normalizeTags(List<String> tags) {
        if (tags == null || tags.isEmpty()) return "";
        return tags.stream()
            .map(StudyNoteController::trim)
            .map(s -> s.replace(",", ""))
            .filter(s -> !s.isEmpty())
            .distinct()
            .limit(12)
            .reduce((a, b) -> a + "," + b)
            .orElse("");
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }
}
