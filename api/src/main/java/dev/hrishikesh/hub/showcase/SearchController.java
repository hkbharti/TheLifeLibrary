package dev.hrishikesh.hub.showcase;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SearchController {
    private static final Set<String> VALID_TYPES = Set.of("all", "project", "note", "book", "habit");

    private final JdbcClient jdbc;

    public SearchController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record SearchHit(
        String type,
        String id,
        String title,
        String subtitle,
        String snippet,
        String href,
        boolean published,
        int score
    ) {}

    public record SearchResponse(
        String query,
        String scope,
        int total,
        List<SearchHit> hits
    ) {}

    private record ProjectHitRow(String slug, String title, String category, String tagline, String summary, boolean published) {}
    private record NoteHitRow(String slug, String title, String topic, String difficulty, String body, boolean published) {}
    private record BookHitRow(String slug, String title, String author, String category, String publicTakeaway, String matchedChapter) {}
    private record HabitHitRow(String slug, String name, String category, int streak, String lastSession) {}

    @GetMapping("/api/public/search")
    public SearchResponse searchPublic(
        @RequestParam(name = "q", defaultValue = "") String q,
        @RequestParam(name = "type", defaultValue = "all") String type
    ) {
        return runSearch(q, type, false);
    }

    @GetMapping("/api/owner/search")
    public SearchResponse searchOwner(
        @RequestParam(name = "q", defaultValue = "") String q,
        @RequestParam(name = "type", defaultValue = "all") String type
    ) {
        return runSearch(q, type, true);
    }

    private SearchResponse runSearch(String rawQuery, String rawType, boolean isOwner) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        String scope = isOwner ? "owner" : "public";
        String type = rawType == null ? "all" : rawType.trim().toLowerCase(Locale.ROOT);
        if (!VALID_TYPES.contains(type)) type = "all";

        if (query.isEmpty()) {
            return new SearchResponse("", scope, 0, List.of());
        }

        String like = "%" + escapeLike(query.toLowerCase(Locale.ROOT)) + "%";
        String qLower = query.toLowerCase(Locale.ROOT);
        List<SearchHit> hits = new ArrayList<>();

        if ("all".equals(type) || "project".equals(type)) {
            String sql = isOwner
                ? """
                  SELECT slug, title, category, tagline, summary, (published_at IS NOT NULL) AS published
                  FROM project_item
                  WHERE LOWER(title) LIKE :q ESCAPE '\\'
                     OR LOWER(tagline) LIKE :q ESCAPE '\\'
                     OR LOWER(category) LIKE :q ESCAPE '\\'
                     OR LOWER(summary) LIKE :q ESCAPE '\\'
                     OR LOWER(architecture) LIKE :q ESCAPE '\\'
                     OR LOWER(tech_stack) LIKE :q ESCAPE '\\'
                  LIMIT 20
                  """
                : """
                  SELECT slug, title, category, tagline, summary, (published_at IS NOT NULL) AS published
                  FROM project_item
                  WHERE published_at IS NOT NULL
                    AND (LOWER(title) LIKE :q ESCAPE '\\'
                     OR LOWER(tagline) LIKE :q ESCAPE '\\'
                     OR LOWER(category) LIKE :q ESCAPE '\\'
                     OR LOWER(summary) LIKE :q ESCAPE '\\'
                     OR LOWER(architecture) LIKE :q ESCAPE '\\'
                     OR LOWER(tech_stack) LIKE :q ESCAPE '\\')
                  LIMIT 20
                  """;
            List<ProjectHitRow> rows = jdbc.sql(sql).param("q", like).query(ProjectHitRow.class).list();
            for (ProjectHitRow r : rows) {
                int score = score(qLower, r.title(), r.summary());
                hits.add(new SearchHit(
                    "project",
                    r.slug(),
                    r.title(),
                    r.category(),
                    truncate(r.tagline().isBlank() ? r.summary() : r.tagline(), 160),
                    "/projects/" + r.slug(),
                    r.published(),
                    score
                ));
            }
        }

        if ("all".equals(type) || "note".equals(type)) {
            String sql = isOwner
                ? """
                  SELECT slug, title, topic, difficulty, body, (published_at IS NOT NULL) AS published
                  FROM vault_note
                  WHERE LOWER(title) LIKE :q ESCAPE '\\'
                     OR LOWER(topic) LIKE :q ESCAPE '\\'
                     OR LOWER(body) LIKE :q ESCAPE '\\'
                     OR LOWER(COALESCE(code, '')) LIKE :q ESCAPE '\\'
                  LIMIT 20
                  """
                : """
                  SELECT slug, title, topic, difficulty, body, (published_at IS NOT NULL) AS published
                  FROM vault_note
                  WHERE published_at IS NOT NULL
                    AND (LOWER(title) LIKE :q ESCAPE '\\'
                     OR LOWER(topic) LIKE :q ESCAPE '\\'
                     OR LOWER(body) LIKE :q ESCAPE '\\')
                  LIMIT 20
                  """;
            List<NoteHitRow> rows = jdbc.sql(sql).param("q", like).query(NoteHitRow.class).list();
            for (NoteHitRow r : rows) {
                int score = score(qLower, r.title(), r.body());
                hits.add(new SearchHit(
                    "note",
                    r.slug(),
                    r.title(),
                    r.topic() + " • " + r.difficulty(),
                    truncate(r.body(), 160),
                    "/vault/" + r.slug(),
                    r.published(),
                    score
                ));
            }
        }

        if ("all".equals(type) || "book".equals(type)) {
            String sql = isOwner
                ? """
                  SELECT b.slug, b.title, b.author, b.category, b.public_takeaway,
                         COALESCE((
                           SELECT c.title || ': ' || c.summary
                           FROM book_chapter c
                           WHERE c.book_id = b.id
                             AND (LOWER(c.title) LIKE :q ESCAPE '\\' OR LOWER(c.summary) LIKE :q ESCAPE '\\')
                           ORDER BY c.id ASC
                           LIMIT 1
                         ), '') AS matched_chapter
                  FROM book_item b
                  WHERE LOWER(b.title) LIKE :q ESCAPE '\\'
                     OR LOWER(b.author) LIKE :q ESCAPE '\\'
                     OR LOWER(b.category) LIKE :q ESCAPE '\\'
                     OR LOWER(b.public_takeaway) LIKE :q ESCAPE '\\'
                     OR EXISTS (
                       SELECT 1 FROM book_chapter c
                       WHERE c.book_id = b.id
                         AND (LOWER(c.title) LIKE :q ESCAPE '\\' OR LOWER(c.summary) LIKE :q ESCAPE '\\')
                     )
                  LIMIT 20
                  """
                : """
                  SELECT b.slug, b.title, b.author, b.category, b.public_takeaway, '' AS matched_chapter
                  FROM book_item b
                  WHERE LOWER(b.title) LIKE :q ESCAPE '\\'
                     OR LOWER(b.author) LIKE :q ESCAPE '\\'
                     OR LOWER(b.category) LIKE :q ESCAPE '\\'
                     OR LOWER(b.public_takeaway) LIKE :q ESCAPE '\\'
                  LIMIT 20
                  """;
            List<BookHitRow> rows = jdbc.sql(sql).param("q", like).query(BookHitRow.class).list();
            for (BookHitRow r : rows) {
                String snippetSrc = (isOwner && !r.matchedChapter().isBlank()) ? r.matchedChapter() : r.publicTakeaway();
                int score = score(qLower, r.title(), snippetSrc);
                hits.add(new SearchHit(
                    "book",
                    r.slug(),
                    r.title(),
                    r.author() + " • " + r.category(),
                    truncate(snippetSrc, 160),
                    "/books",
                    true,
                    score
                ));
            }
        }

        if ("all".equals(type) || "habit".equals(type)) {
            String sql = isOwner
                ? """
                  SELECT slug, name, category, streak, last_session
                  FROM habit_track
                  WHERE LOWER(name) LIKE :q ESCAPE '\\'
                     OR LOWER(category) LIKE :q ESCAPE '\\'
                     OR LOWER(last_session) LIKE :q ESCAPE '\\'
                  LIMIT 20
                  """
                : """
                  SELECT slug, name, category, streak, '' AS last_session
                  FROM habit_track
                  WHERE LOWER(name) LIKE :q ESCAPE '\\'
                     OR LOWER(category) LIKE :q ESCAPE '\\'
                  LIMIT 20
                  """;
            List<HabitHitRow> rows = jdbc.sql(sql).param("q", like).query(HabitHitRow.class).list();
            for (HabitHitRow r : rows) {
                String snippetSrc = isOwner && !r.lastSession().isBlank()
                    ? "Last session: " + r.lastSession()
                    : r.category() + " track • " + r.streak() + "-day streak";
                int score = score(qLower, r.name(), snippetSrc);
                hits.add(new SearchHit(
                    "habit",
                    r.slug(),
                    r.name(),
                    r.category() + " • " + r.streak() + "d streak",
                    truncate(snippetSrc, 160),
                    "/habits",
                    true,
                    score
                ));
            }
        }

        hits.sort(Comparator.comparingInt(SearchHit::score).reversed().thenComparing(SearchHit::title));
        return new SearchResponse(query, scope, hits.size(), hits);
    }

    private static int score(String qLower, String title, String body) {
        String t = title == null ? "" : title.toLowerCase(Locale.ROOT);
        String b = body == null ? "" : body.toLowerCase(Locale.ROOT);
        if (t.equals(qLower)) return 100;
        if (t.startsWith(qLower)) return 90;
        if (t.contains(qLower)) return 80;
        if (b.contains(qLower)) return 65;
        return 50;
    }

    private static String escapeLike(String input) {
        return input.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private static String truncate(String text, int max) {
        if (text == null) return "";
        String cleaned = text.replaceAll("\\s+", " ").trim();
        if (cleaned.length() <= max) return cleaned;
        return cleaned.substring(0, max - 3) + "...";
    }
}
