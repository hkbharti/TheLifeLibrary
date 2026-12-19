package dev.hrishikesh.hub.showcase;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/owner/journal")
public class JournalController {
    private final JdbcClient jdbc;
    private final ZoneId zone;

    public JournalController(
        JdbcClient jdbc,
        @Value("${hub.timezone:Asia/Kolkata}") String timezone
    ) {
        this.jdbc = jdbc;
        ZoneId resolved;
        try {
            resolved = ZoneId.of(timezone);
        } catch (Exception ex) {
            resolved = ZoneId.of("UTC");
        }
        this.zone = resolved;
    }

    public record JournalRow(
        long id,
        LocalDate entryDate,
        String title,
        String mood,
        String category,
        String highlights,
        String body,
        String nextFocus,
        String tags,
        Timestamp createdAt,
        Timestamp updatedAt
    ) {
        JournalEntry toResponse() {
            return new JournalEntry(
                id,
                entryDate.toString(),
                title,
                mood,
                category,
                highlights,
                body,
                nextFocus,
                parseTags(tags),
                createdAt != null ? createdAt.toInstant() : Instant.now(),
                updatedAt != null ? updatedAt.toInstant() : Instant.now()
            );
        }
    }

    public record JournalEntry(
        long id,
        String entryDate,
        String title,
        String mood,
        String category,
        String highlights,
        String body,
        String nextFocus,
        List<String> tags,
        Instant createdAt,
        Instant updatedAt
    ) {}

    public record JournalRequest(
        String entryDate,
        String title,
        String mood,
        String category,
        String highlights,
        String body,
        String nextFocus,
        List<String> tags
    ) {}

    @GetMapping
    public List<JournalEntry> list() {
        return jdbc.sql("""
            SELECT id, entry_date, title, mood, category, highlights, body, next_focus, tags, created_at, updated_at
            FROM journal_entry
            ORDER BY entry_date DESC, id DESC
            LIMIT 200
            """)
            .query(JournalRow.class)
            .list()
            .stream()
            .map(JournalRow::toResponse)
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JournalEntry create(@RequestBody JournalRequest req) {
        ValidatedJournal v = validate(req);
        JournalRow row = jdbc.sql("""
            INSERT INTO journal_entry (entry_date, title, mood, category, highlights, body, next_focus, tags, updated_at)
            VALUES (:entryDate, :title, :mood, :category, :highlights, :body, :nextFocus, :tags, CURRENT_TIMESTAMP)
            RETURNING id, entry_date, title, mood, category, highlights, body, next_focus, tags, created_at, updated_at
            """)
            .param("entryDate", v.entryDate)
            .param("title", v.title)
            .param("mood", v.mood)
            .param("category", v.category)
            .param("highlights", v.highlights)
            .param("body", v.body)
            .param("nextFocus", v.nextFocus)
            .param("tags", v.tagsCsv)
            .query(JournalRow.class)
            .single();
        return row.toResponse();
    }

    @PutMapping("/{id}")
    public JournalEntry update(@PathVariable long id, @RequestBody JournalRequest req) {
        ValidatedJournal v = validate(req);
        JournalRow row = jdbc.sql("""
            UPDATE journal_entry SET
                entry_date = :entryDate,
                title = :title,
                mood = :mood,
                category = :category,
                highlights = :highlights,
                body = :body,
                next_focus = :nextFocus,
                tags = :tags,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
            RETURNING id, entry_date, title, mood, category, highlights, body, next_focus, tags, created_at, updated_at
            """)
            .param("id", id)
            .param("entryDate", v.entryDate)
            .param("title", v.title)
            .param("mood", v.mood)
            .param("category", v.category)
            .param("highlights", v.highlights)
            .param("body", v.body)
            .param("nextFocus", v.nextFocus)
            .param("tags", v.tagsCsv)
            .query(JournalRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return row.toResponse();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        int deleted = jdbc.sql("DELETE FROM journal_entry WHERE id = :id")
            .param("id", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private record ValidatedJournal(
        LocalDate entryDate,
        String title,
        String mood,
        String category,
        String highlights,
        String body,
        String nextFocus,
        String tagsCsv
    ) {}

    private ValidatedJournal validate(JournalRequest req) {
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String body = trim(req.body());
        if (body.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Journal entry body is required");
        }
        LocalDate date = LocalDate.now(zone);
        if (!trim(req.entryDate()).isEmpty()) {
            try {
                date = LocalDate.parse(trim(req.entryDate()));
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid entryDate");
            }
        }
        String title = trim(req.title());
        if (title.isEmpty()) {
            title = "Journal — " + date;
        }
        String mood = trim(req.mood());
        if (mood.isEmpty()) mood = "Steady";
        if (mood.length() > 32) mood = mood.substring(0, 32);

        String category = trim(req.category());
        if (category.isEmpty()) category = "Daily Log";
        if (category.length() > 40) category = category.substring(0, 40);

        String tagsCsv = normalizeTags(req.tags());
        return new ValidatedJournal(date, title, mood, category, trim(req.highlights()), body, trim(req.nextFocus()), tagsCsv);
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
            .map(JournalController::trim)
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
