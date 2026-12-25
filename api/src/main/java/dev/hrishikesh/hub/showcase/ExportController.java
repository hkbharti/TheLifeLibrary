package dev.hrishikesh.hub.showcase;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Owner-only personal data export endpoints:
 * - GET /api/owner/export: complete PostgreSQL JSON backup across all 10 tables.
 * - GET /api/owner/export/workspace: portable ZIP archive containing Markdown notes
 *   (Vault, Study Hub, Journal, Projects) and RFC-4180 CSVs (Books, Reading Sessions,
 *   Habits, Habit Sessions).
 * Protected by OwnerSecurity under /api/owner/** (401 anonymous, 403 non-owner, 200 owner).
 */
@RestController
public class ExportController {

    private final JdbcClient jdbc;
    private final ZoneId zoneId;

    public ExportController(
        JdbcClient jdbc,
        @Value("${hub.timezone:Asia/Kolkata}") String timezone
    ) {
        this.jdbc = jdbc;
        ZoneId resolved;
        try {
            resolved = ZoneId.of(timezone);
        } catch (Exception ex) {
            resolved = ZoneId.of("Asia/Kolkata");
        }
        this.zoneId = resolved;
    }

    @GetMapping("/api/owner/export")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> exportAll() {
        List<Map<String, Object>> projects = queryTable(
            "SELECT * FROM project_item ORDER BY sort_order ASC, id ASC"
        );
        List<Map<String, Object>> vaultNotes = queryTable(
            "SELECT * FROM vault_note ORDER BY id ASC"
        );
        List<Map<String, Object>> vaultNoteRevisions = queryTable(
            "SELECT * FROM vault_note_revision ORDER BY note_id ASC, id ASC"
        );
        List<Map<String, Object>> studyNotes = queryTable(
            "SELECT * FROM study_note ORDER BY topic ASC, sort_order ASC, id ASC"
        );
        List<Map<String, Object>> books = queryTable(
            "SELECT * FROM book_item ORDER BY id ASC"
        );
        List<Map<String, Object>> bookChapters = queryTable(
            "SELECT * FROM book_chapter ORDER BY book_id ASC, id ASC"
        );
        List<Map<String, Object>> bookSessions = queryTable(
            "SELECT * FROM book_session ORDER BY book_id ASC, session_date DESC, id DESC"
        );
        List<Map<String, Object>> habits = queryTable(
            "SELECT * FROM habit_track ORDER BY id ASC"
        );
        List<Map<String, Object>> habitSessions = queryTable(
            "SELECT * FROM habit_session ORDER BY habit_id ASC, session_date DESC, id DESC"
        );
        List<Map<String, Object>> journalEntries = queryTable(
            "SELECT * FROM journal_entry ORDER BY entry_date DESC, id DESC"
        );

        Map<String, Integer> counts = new LinkedHashMap<>();
        counts.put("projects", projects.size());
        counts.put("vaultNotes", vaultNotes.size());
        counts.put("vaultNoteRevisions", vaultNoteRevisions.size());
        counts.put("studyNotes", studyNotes.size());
        counts.put("books", books.size());
        counts.put("bookChapters", bookChapters.size());
        counts.put("bookSessions", bookSessions.size());
        counts.put("habits", habits.size());
        counts.put("habitSessions", habitSessions.size());
        counts.put("journalEntries", journalEntries.size());

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("projects", projects);
        data.put("vaultNotes", vaultNotes);
        data.put("vaultNoteRevisions", vaultNoteRevisions);
        data.put("studyNotes", studyNotes);
        data.put("books", books);
        data.put("bookChapters", bookChapters);
        data.put("bookSessions", bookSessions);
        data.put("habits", habits);
        data.put("habitSessions", habitSessions);
        data.put("journalEntries", journalEntries);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("schemaVersion", "1.0");
        payload.put("exportedAt", Instant.now().toString());
        payload.put("timezone", zoneId.getId());
        payload.put("counts", counts);
        payload.put("data", data);

        String filename = "thelifelibrary-backup-" + LocalDate.now(zoneId) + ".json";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        headers.setCacheControl(CacheControl.noStore());

        return ResponseEntity.ok().headers(headers).body(payload);
    }

    @GetMapping("/api/owner/export/workspace")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> exportPortableWorkspaceZip() {
        List<Map<String, Object>> projects = queryTable(
            "SELECT * FROM project_item ORDER BY sort_order ASC, id ASC"
        );
        List<Map<String, Object>> vaultNotes = queryTable(
            "SELECT * FROM vault_note ORDER BY id ASC"
        );
        List<Map<String, Object>> studyNotes = queryTable(
            "SELECT * FROM study_note ORDER BY topic ASC, sort_order ASC, id ASC"
        );
        List<Map<String, Object>> journalEntries = queryTable(
            "SELECT * FROM journal_entry ORDER BY entry_date DESC, id DESC"
        );
        List<Map<String, Object>> books = queryTable(
            "SELECT * FROM book_item ORDER BY id ASC"
        );
        List<Map<String, Object>> bookChapters = queryTable("""
            SELECT b.slug AS book_slug, b.title AS book_title,
                   c.id AS chapter_id, c.title AS chapter_title, c.summary,
                   c.linked_note_slug, c.linked_project_slug
            FROM book_chapter c
            JOIN book_item b ON b.id = c.book_id
            ORDER BY b.id ASC, c.id ASC
            """);
        List<Map<String, Object>> readingSessions = queryTable("""
            SELECT s.id AS session_id, b.slug AS book_slug, b.title AS book_title,
                   s.session_date, s.pages_read, s.minutes, s.note
            FROM book_session s
            JOIN book_item b ON b.id = s.book_id
            ORDER BY s.session_date DESC, s.id DESC
            """);
        List<Map<String, Object>> habits = queryTable(
            "SELECT * FROM habit_track ORDER BY id ASC"
        );
        List<Map<String, Object>> habitSessions = queryTable("""
            SELECT s.id AS session_id, h.slug AS habit_slug, h.name AS habit_name,
                   h.category, h.tracking_type, s.session_date, s.minutes AS amount,
                   h.unit_label, s.status, s.mood, s.note
            FROM habit_session s
            JOIN habit_track h ON h.id = s.habit_id
            ORDER BY s.session_date DESC, s.id DESC
            """);

        LocalDate today = LocalDate.now(zoneId);
        ByteArrayOutputStream baos = new ByteArrayOutputStream(32_768);
        Set<String> usedPaths = new HashSet<>();

        try (ZipOutputStream zip = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {
            String readme = """
                TheLifeLibrary Portable Workspace Export
                ========================================
                Exported At : %s
                Local Date  : %s (%s)

                Contents:
                - vault/*.md               (%d Vault notes with YAML frontmatter & code blocks)
                - study/<topic>/*.md       (%d Study Hub concepts, cheat sheets & interview Q&As)
                - journal/*.md             (%d Private daily journal reflections)
                - projects.md              (%d Portfolio projects catalog)
                - csv/books.csv            (%d Books)
                - csv/book-chapters.csv    (%d Chapter takeaways)
                - csv/reading-sessions.csv (%d Dated reading sessions)
                - csv/habits.csv           (%d Habit tracks)
                - csv/habit-sessions.csv   (%d Dated habit check-ins / sessions)

                All Markdown files use standard YAML frontmatter compatible with Obsidian,
                VS Code, and static site generators. All CSV files follow RFC-4180 UTF-8.
                """.formatted(
                Instant.now().toString(),
                today,
                zoneId.getId(),
                vaultNotes.size(),
                studyNotes.size(),
                journalEntries.size(),
                projects.size(),
                books.size(),
                bookChapters.size(),
                readingSessions.size(),
                habits.size(),
                habitSessions.size()
            );
            addZipText(zip, usedPaths, "README.txt", readme);

            // 1. Vault Notes as Markdown with YAML frontmatter
            for (Map<String, Object> n : vaultNotes) {
                String slug = safeSlug(str(n.get("slug")), "note-" + str(n.get("id")));
                addZipText(zip, usedPaths, "vault/" + slug + ".md", buildVaultMarkdown(n));
            }

            // 2. Study Hub Notes organized by topic folder
            for (Map<String, Object> s : studyNotes) {
                String topicDir = safeSlug(str(s.get("topic")), "general");
                String titleSlug = safeSlug(str(s.get("title")), "study");
                String path = "study/" + topicDir + "/" + str(s.get("id")) + "-" + titleSlug + ".md";
                addZipText(zip, usedPaths, path, buildStudyMarkdown(s));
            }

            // 3. Journal Entries as dated Markdown files
            for (Map<String, Object> j : journalEntries) {
                String dateStr = str(j.get("entry_date"));
                if (dateStr.isEmpty()) dateStr = today.toString();
                String titleSlug = safeSlug(str(j.get("title")), "entry");
                String path = "journal/" + dateStr + "-" + str(j.get("id")) + "-" + titleSlug + ".md";
                addZipText(zip, usedPaths, path, buildJournalMarkdown(j));
            }

            // 4. Projects catalog Markdown
            addZipText(zip, usedPaths, "projects.md", buildProjectsMarkdown(projects));

            // 5. CSV Exports (Books, Chapters, Reading Sessions, Habits, Habit Sessions)
            addZipText(zip, usedPaths, "csv/books.csv", buildCsv(
                List.of("id", "slug", "title", "author", "category", "status",
                        "current_page", "total_pages", "rating", "completed_at",
                        "public_takeaway", "quote"),
                books
            ));
            addZipText(zip, usedPaths, "csv/book-chapters.csv", buildCsv(
                List.of("book_slug", "book_title", "chapter_id", "chapter_title",
                        "summary", "linked_note_slug", "linked_project_slug"),
                bookChapters
            ));
            addZipText(zip, usedPaths, "csv/reading-sessions.csv", buildCsv(
                List.of("session_id", "book_slug", "book_title", "session_date",
                        "pages_read", "minutes", "note"),
                readingSessions
            ));
            addZipText(zip, usedPaths, "csv/habits.csv", buildCsv(
                List.of("id", "slug", "name", "category", "tracking_type", "unit_label",
                        "is_private", "weekly_target_mins", "accent_color", "icon", "last_session"),
                habits
            ));
            addZipText(zip, usedPaths, "csv/habit-sessions.csv", buildCsv(
                List.of("session_id", "habit_slug", "habit_name", "category", "tracking_type",
                        "session_date", "amount", "unit_label", "status", "mood", "note"),
                habitSessions
            ));
        } catch (IOException ex) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to assemble workspace export");
        }

        String filename = "thelifelibrary-workspace-" + today + ".zip";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/zip"));
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        headers.setCacheControl(CacheControl.noStore());

        return ResponseEntity.ok().headers(headers).body(baos.toByteArray());
    }

    private static String buildVaultMarkdown(Map<String, Object> n) {
        StringBuilder sb = new StringBuilder();
        sb.append("---\n");
        sb.append("title: ").append(yamlQuote(str(n.get("title")))).append('\n');
        sb.append("slug: ").append(str(n.get("slug"))).append('\n');
        sb.append("topic: ").append(yamlQuote(str(n.get("topic")))).append('\n');
        sb.append("difficulty: ").append(strOr(n.get("difficulty"), "Medium")).append('\n');
        List<String> tags = splitCsv(str(n.get("tags")));
        if (!tags.isEmpty()) {
            sb.append("tags: [");
            for (int i = 0; i < tags.size(); i++) {
                if (i > 0) sb.append(", ");
                sb.append(yamlQuote(tags.get(i)));
            }
            sb.append("]\n");
        }
        appendIfNonEmpty(sb, "time_complexity", str(n.get("time_complexity")));
        appendIfNonEmpty(sb, "space_complexity", str(n.get("space_complexity")));
        appendIfNonEmpty(sb, "published_at", str(n.get("published_at")));
        appendIfNonEmpty(sb, "updated_at", str(n.get("updated_at")));
        if (n.get("version") != null) {
            sb.append("version: ").append(n.get("version")).append('\n');
        }
        sb.append("---\n\n");
        sb.append("# ").append(str(n.get("title"))).append("\n\n");
        sb.append(str(n.get("body"))).append('\n');

        String edgeCases = str(n.get("edge_cases"));
        if (!edgeCases.isEmpty()) {
            sb.append("\n## Edge Cases & Production Notes\n\n").append(edgeCases).append('\n');
        }
        String code = str(n.get("code"));
        if (!code.isEmpty()) {
            sb.append("\n## Primary Implementation\n\n```java\n").append(code).append("\n```\n");
        }
        String pyCode = str(n.get("python_code"));
        if (!pyCode.isEmpty()) {
            sb.append("\n## Python 3 Implementation\n\n```python\n").append(pyCode).append("\n```\n");
        }
        return sb.toString();
    }

    private static String buildStudyMarkdown(Map<String, Object> s) {
        StringBuilder sb = new StringBuilder();
        sb.append("---\n");
        sb.append("title: ").append(yamlQuote(str(s.get("title")))).append('\n');
        sb.append("topic: ").append(yamlQuote(str(s.get("topic")))).append('\n');
        sb.append("kind: ").append(strOr(s.get("kind"), "concept")).append('\n');
        sb.append("difficulty: ").append(strOr(s.get("difficulty"), "Core")).append('\n');
        sb.append("status: ").append(yamlQuote(strOr(s.get("status"), "To Revise"))).append('\n');
        appendIfNonEmpty(sb, "next_review_date", str(s.get("next_review_date")));
        if (s.get("review_count") != null) {
            sb.append("review_count: ").append(s.get("review_count")).append('\n');
        }
        List<String> tags = splitCsv(str(s.get("tags")));
        if (!tags.isEmpty()) {
            sb.append("tags: [");
            for (int i = 0; i < tags.size(); i++) {
                if (i > 0) sb.append(", ");
                sb.append(yamlQuote(tags.get(i)));
            }
            sb.append("]\n");
        }
        sb.append("---\n\n");
        sb.append("# ").append(str(s.get("title"))).append("\n\n");
        String summary = str(s.get("summary"));
        if (!summary.isEmpty()) {
            sb.append("> ").append(summary).append("\n\n");
        }
        sb.append(str(s.get("content"))).append('\n');
        return sb.toString();
    }

    private static String buildJournalMarkdown(Map<String, Object> j) {
        StringBuilder sb = new StringBuilder();
        sb.append("---\n");
        sb.append("date: ").append(str(j.get("entry_date"))).append('\n');
        sb.append("title: ").append(yamlQuote(str(j.get("title")))).append('\n');
        sb.append("mood: ").append(yamlQuote(str(j.get("mood")))).append('\n');
        sb.append("category: ").append(yamlQuote(str(j.get("category")))).append('\n');
        List<String> tags = splitCsv(str(j.get("tags")));
        if (!tags.isEmpty()) {
            sb.append("tags: [");
            for (int i = 0; i < tags.size(); i++) {
                if (i > 0) sb.append(", ");
                sb.append(yamlQuote(tags.get(i)));
            }
            sb.append("]\n");
        }
        sb.append("---\n\n");
        sb.append("# ").append(str(j.get("title"))).append("\n\n");
        String highlights = str(j.get("highlights"));
        if (!highlights.isEmpty()) {
            sb.append("**Highlight / Win:** ").append(highlights).append("\n\n");
        }
        sb.append(str(j.get("body"))).append('\n');
        String nextFocus = str(j.get("next_focus"));
        if (!nextFocus.isEmpty()) {
            sb.append("\n**Next Focus:** ").append(nextFocus).append('\n');
        }
        return sb.toString();
    }

    private static String buildProjectsMarkdown(List<Map<String, Object>> projects) {
        StringBuilder sb = new StringBuilder("# Projects Catalog\n\n");
        for (Map<String, Object> p : projects) {
            sb.append("## ").append(str(p.get("title"))).append('\n');
            sb.append("- **Slug:** `").append(str(p.get("slug"))).append("`\n");
            sb.append("- **Category:** ").append(str(p.get("category")))
                .append(" · **Status:** ").append(str(p.get("status_label")))
                .append(" · **Timeframe:** ").append(str(p.get("timeframe"))).append('\n');
            String repo = str(p.get("repo_url"));
            if (!repo.isEmpty()) sb.append("- **Repo:** ").append(repo).append('\n');
            String demo = str(p.get("demo_url"));
            if (!demo.isEmpty()) sb.append("- **Demo:** ").append(demo).append('\n');
            String stack = str(p.get("tech_stack")).replace('\n', ',');
            if (!stack.isEmpty()) sb.append("- **Tech Stack:** ").append(stack).append('\n');
            sb.append('\n').append(str(p.get("summary"))).append("\n\n");
            String arch = str(p.get("architecture"));
            if (!arch.isEmpty()) {
                sb.append("### Architecture\n").append(arch).append("\n\n");
            }
            sb.append("---\n\n");
        }
        return sb.toString();
    }

    private static String buildCsv(List<String> columns, List<Map<String, Object>> rows) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < columns.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(csvCell(columns.get(i)));
        }
        sb.append("\r\n");
        for (Map<String, Object> row : rows) {
            for (int i = 0; i < columns.size(); i++) {
                if (i > 0) sb.append(',');
                sb.append(csvCell(str(row.get(columns.get(i)))));
            }
            sb.append("\r\n");
        }
        return sb.toString();
    }

    private static String csvCell(String raw) {
        String value = raw == null ? "" : raw;
        boolean needsQuotes = value.contains(",") || value.contains("\"") || value.contains("\n") || value.contains("\r");
        if (!needsQuotes) return value;
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private static void addZipText(ZipOutputStream zip, Set<String> usedPaths, String path, String content) throws IOException {
        String unique = path;
        int counter = 2;
        while (!usedPaths.add(unique)) {
            int dot = path.lastIndexOf('.');
            unique = dot > 0
                ? path.substring(0, dot) + "-" + counter + path.substring(dot)
                : path + "-" + counter;
            counter++;
        }
        zip.putNextEntry(new ZipEntry(unique));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private static String safeSlug(String raw, String fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        String cleaned = raw.toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("^-+|-+$", "");
        if (cleaned.isEmpty()) return fallback;
        return cleaned.length() > 60 ? cleaned.substring(0, 60) : cleaned;
    }

    private static String yamlQuote(String raw) {
        String cleaned = raw == null ? "" : raw.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ");
        return "\"" + cleaned + "\"";
    }

    private static void appendIfNonEmpty(StringBuilder sb, String key, String value) {
        if (value != null && !value.isEmpty()) {
            sb.append(key).append(": ").append(yamlQuote(value)).append('\n');
        }
    }

    private static List<String> splitCsv(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toList();
    }

    private static String str(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    private static String strOr(Object value, String fallback) {
        String s = str(value);
        return s.isEmpty() ? fallback : s;
    }

    private List<Map<String, Object>> queryTable(String sql) {
        List<Map<String, Object>> raw = jdbc.sql(sql).query().listOfRows();
        List<Map<String, Object>> normalized = new ArrayList<>(raw.size());
        for (Map<String, Object> row : raw) {
            Map<String, Object> clean = new LinkedHashMap<>(row.size());
            for (Map.Entry<String, Object> entry : row.entrySet()) {
                clean.put(entry.getKey(), normalizeValue(entry.getValue()));
            }
            normalized.add(clean);
        }
        return normalized;
    }

    private Object normalizeValue(Object value) {
        if (value == null) return null;
        if (value instanceof Timestamp ts) return ts.toInstant().toString();
        if (value instanceof Date d) return d.toLocalDate().toString();
        if (value instanceof OffsetDateTime odt) return odt.toInstant().toString();
        if (value instanceof Instant inst) return inst.toString();
        if (value instanceof LocalDate ld) return ld.toString();
        return value;
    }
}
