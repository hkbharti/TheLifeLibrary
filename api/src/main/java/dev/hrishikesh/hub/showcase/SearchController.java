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
    private static final Set<String> VALID_TYPES = Set.of("all", "project", "note", "book", "habit", "study", "journal");
    private static final Set<String> VALID_STATUS = Set.of("all", "published", "draft");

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
        int score,
        String matchReason
    ) {}

    public record SearchResponse(
        String query,
        String scope,
        int total,
        List<SearchHit> hits
    ) {}

    private record ProjectHitRow(
        String slug,
        String title,
        String category,
        String collectionName,
        String tagline,
        String summary,
        String techStack,
        boolean published,
        double ftRank
    ) {}

    private record NoteHitRow(
        String slug,
        String title,
        String topic,
        String difficulty,
        String body,
        String tags,
        boolean published,
        double ftRank
    ) {}

    private record BookHitRow(
        String slug,
        String title,
        String author,
        String category,
        String publicTakeaway,
        String matchedChapter,
        double ftRank
    ) {}

    private record HabitHitRow(
        String slug,
        String name,
        String category,
        int streak,
        String lastSession,
        double ftRank
    ) {}

    private record StudyHitRow(
        long id,
        String topic,
        String kind,
        String title,
        String summary,
        String content,
        String tags,
        double ftRank
    ) {}

    private record JournalHitRow(
        long id,
        String entryDate,
        String title,
        String category,
        String mood,
        String highlights,
        String body,
        String tags,
        double ftRank
    ) {}

    @GetMapping("/api/public/search")
    public SearchResponse searchPublic(
        @RequestParam(name = "q", defaultValue = "") String q,
        @RequestParam(name = "type", defaultValue = "all") String type,
        @RequestParam(name = "topic", defaultValue = "") String topic,
        @RequestParam(name = "tag", defaultValue = "") String tag
    ) {
        return runSearch(q, type, topic, tag, "published", false);
    }

    @GetMapping("/api/owner/search")
    public SearchResponse searchOwner(
        @RequestParam(name = "q", defaultValue = "") String q,
        @RequestParam(name = "type", defaultValue = "all") String type,
        @RequestParam(name = "topic", defaultValue = "") String topic,
        @RequestParam(name = "tag", defaultValue = "") String tag,
        @RequestParam(name = "status", defaultValue = "all") String status
    ) {
        return runSearch(q, type, topic, tag, status, true);
    }

    private SearchResponse runSearch(
        String rawQuery,
        String rawType,
        String rawTopic,
        String rawTag,
        String rawStatus,
        boolean isOwner
    ) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        String scope = isOwner ? "owner" : "public";
        String type = rawType == null ? "all" : rawType.trim().toLowerCase(Locale.ROOT);
        if (!VALID_TYPES.contains(type)) type = "all";
        String topicFilter = rawTopic == null ? "" : rawTopic.trim().toLowerCase(Locale.ROOT);
        String tagFilter = rawTag == null ? "" : rawTag.trim().toLowerCase(Locale.ROOT);
        String status = rawStatus == null ? "all" : rawStatus.trim().toLowerCase(Locale.ROOT);
        if (!VALID_STATUS.contains(status)) status = "all";
        if (!isOwner) status = "published";

        if (query.isEmpty() && topicFilter.isEmpty() && tagFilter.isEmpty()) {
            return new SearchResponse("", scope, 0, List.of());
        }

        String effectiveQuery = query.isEmpty() ? (!tagFilter.isEmpty() ? tagFilter : topicFilter) : query;
        String like = "%" + escapeLike(effectiveQuery.toLowerCase(Locale.ROOT)) + "%";
        String qLower = effectiveQuery.toLowerCase(Locale.ROOT);
        List<SearchHit> hits = new ArrayList<>();

        if ("all".equals(type) || "project".equals(type)) {
            String pubClause = "published".equals(status)
                ? "published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP"
                : "draft".equals(status)
                    ? "(published_at IS NULL OR published_at > CURRENT_TIMESTAMP)"
                    : "TRUE";

            String sql = """
                SELECT slug, title, category, collection_name, tagline, summary, tech_stack,
                       (published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP) AS published,
                       COALESCE(ts_rank(
                           to_tsvector('english',
                               COALESCE(title,'') || ' ' || COALESCE(tagline,'') || ' ' ||
                               COALESCE(category,'') || ' ' || COALESCE(collection_name,'') || ' ' ||
                               COALESCE(summary,'') || ' ' || COALESCE(architecture,'') || ' ' ||
                               COALESCE(tech_stack,'')),
                           websearch_to_tsquery('english', :rawQ)
                       ), 0)::double precision AS ft_rank
                FROM project_item
                WHERE\s""" + pubClause + "\n" + """
                  AND (
                    LOWER(title) LIKE :q ESCAPE '\\'
                    OR LOWER(tagline) LIKE :q ESCAPE '\\'
                    OR LOWER(category) LIKE :q ESCAPE '\\'
                    OR LOWER(collection_name) LIKE :q ESCAPE '\\'
                    OR LOWER(summary) LIKE :q ESCAPE '\\'
                    OR LOWER(architecture) LIKE :q ESCAPE '\\'
                    OR LOWER(tech_stack) LIKE :q ESCAPE '\\'
                    OR to_tsvector('english',
                        COALESCE(title,'') || ' ' || COALESCE(tagline,'') || ' ' ||
                        COALESCE(category,'') || ' ' || COALESCE(collection_name,'') || ' ' ||
                        COALESCE(summary,'') || ' ' || COALESCE(architecture,'') || ' ' ||
                        COALESCE(tech_stack,'')) @@ websearch_to_tsquery('english', :rawQ)
                  )
                LIMIT 20
                """;
            List<ProjectHitRow> rows = jdbc.sql(sql)
                .param("q", like)
                .param("rawQ", effectiveQuery)
                .query(ProjectHitRow.class)
                .list();
            for (ProjectHitRow r : rows) {
                if (!topicFilter.isEmpty()
                    && !containsIgnoreCase(r.category(), topicFilter)
                    && !containsIgnoreCase(r.collectionName(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.techStack(), tagFilter)) {
                    continue;
                }
                ScoredMatch m = scoreMatch(qLower, r.title(), r.summary(), r.techStack(), r.ftRank());
                hits.add(new SearchHit(
                    "project",
                    r.slug(),
                    r.title(),
                    r.collectionName() + " • " + r.category(),
                    truncate(r.tagline().isBlank() ? r.summary() : r.tagline(), 160),
                    "/projects/" + r.slug(),
                    r.published(),
                    m.score(),
                    m.reason()
                ));
            }
        }

        if ("all".equals(type) || "note".equals(type)) {
            String pubClause = "published".equals(status)
                ? "published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP"
                : "draft".equals(status)
                    ? "(published_at IS NULL OR published_at > CURRENT_TIMESTAMP)"
                    : "TRUE";

            String codeExpr = isOwner ? " || ' ' || COALESCE(code,'')" : "";
            String codeLike = isOwner ? " OR LOWER(COALESCE(code, '')) LIKE :q ESCAPE '\\'" : "";
            String sql = """
                SELECT slug, title, topic, difficulty, body, tags,
                       (published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP) AS published,
                       COALESCE(ts_rank(
                           to_tsvector('english',
                               COALESCE(title,'') || ' ' || COALESCE(topic,'') || ' ' ||
                               COALESCE(tags,'') || ' ' || COALESCE(body,'')""" + codeExpr + """
                           ),
                           websearch_to_tsquery('english', :rawQ)
                       ), 0)::double precision AS ft_rank
                FROM vault_note
                WHERE\s""" + pubClause + "\n" + """
                  AND (
                    LOWER(title) LIKE :q ESCAPE '\\'
                    OR LOWER(topic) LIKE :q ESCAPE '\\'
                    OR LOWER(tags) LIKE :q ESCAPE '\\'
                    OR LOWER(body) LIKE :q ESCAPE '\\'""" + codeLike + "\n" + """
                    OR to_tsvector('english',
                        COALESCE(title,'') || ' ' || COALESCE(topic,'') || ' ' ||
                        COALESCE(tags,'') || ' ' || COALESCE(body,'')""" + codeExpr + """
                    ) @@ websearch_to_tsquery('english', :rawQ)
                  )
                LIMIT 20
                """;
            List<NoteHitRow> rows = jdbc.sql(sql)
                .param("q", like)
                .param("rawQ", effectiveQuery)
                .query(NoteHitRow.class)
                .list();
            for (NoteHitRow r : rows) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.topic(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.tags(), tagFilter)) {
                    continue;
                }
                ScoredMatch m = scoreMatch(qLower, r.title(), r.body(), r.tags(), r.ftRank());
                hits.add(new SearchHit(
                    "note",
                    r.slug(),
                    r.title(),
                    r.topic() + " • " + r.difficulty(),
                    truncate(r.body(), 160),
                    "/vault/" + r.slug(),
                    r.published(),
                    m.score(),
                    m.reason()
                ));
            }
        }

        if (("all".equals(type) || "book".equals(type)) && !"draft".equals(status)) {
            String chapterSub = isOwner
                ? """
                  COALESCE((
                    SELECT c.title || ': ' || c.summary
                    FROM book_chapter c
                    WHERE c.book_id = b.id
                      AND (LOWER(c.title) LIKE :q ESCAPE '\\' OR LOWER(c.summary) LIKE :q ESCAPE '\\'
                           OR to_tsvector('english', COALESCE(c.title,'') || ' ' || COALESCE(c.summary,''))
                              @@ websearch_to_tsquery('english', :rawQ))
                    ORDER BY c.id ASC
                    LIMIT 1
                  ), '') AS matched_chapter
                  """
                : "'' AS matched_chapter";
            String chapterExists = isOwner
                ? """
                  OR EXISTS (
                    SELECT 1 FROM book_chapter c
                    WHERE c.book_id = b.id
                      AND (LOWER(c.title) LIKE :q ESCAPE '\\' OR LOWER(c.summary) LIKE :q ESCAPE '\\'
                           OR to_tsvector('english', COALESCE(c.title,'') || ' ' || COALESCE(c.summary,''))
                              @@ websearch_to_tsquery('english', :rawQ))
                  )
                  """
                : "";

            String sql = """
                SELECT b.slug, b.title, b.author, b.category, b.public_takeaway,
                       """ + chapterSub + """
                       ,
                       COALESCE(ts_rank(
                           to_tsvector('english',
                               COALESCE(b.title,'') || ' ' || COALESCE(b.author,'') || ' ' ||
                               COALESCE(b.category,'') || ' ' || COALESCE(b.public_takeaway,'') || ' ' ||
                               COALESCE(b.quote,'')),
                           websearch_to_tsquery('english', :rawQ)
                       ), 0)::double precision AS ft_rank
                FROM book_item b
                WHERE LOWER(b.title) LIKE :q ESCAPE '\\'
                   OR LOWER(b.author) LIKE :q ESCAPE '\\'
                   OR LOWER(b.category) LIKE :q ESCAPE '\\'
                   OR LOWER(b.public_takeaway) LIKE :q ESCAPE '\\'
                   OR to_tsvector('english',
                       COALESCE(b.title,'') || ' ' || COALESCE(b.author,'') || ' ' ||
                       COALESCE(b.category,'') || ' ' || COALESCE(b.public_takeaway,'') || ' ' ||
                       COALESCE(b.quote,'')) @@ websearch_to_tsquery('english', :rawQ)
                   """ + chapterExists + """
                LIMIT 20
                """;
            List<BookHitRow> rows = jdbc.sql(sql)
                .param("q", like)
                .param("rawQ", effectiveQuery)
                .query(BookHitRow.class)
                .list();
            for (BookHitRow r : rows) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.category(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.category(), tagFilter)) {
                    continue;
                }
                String snippetSrc = (isOwner && !r.matchedChapter().isBlank()) ? r.matchedChapter() : r.publicTakeaway();
                ScoredMatch m = scoreMatch(qLower, r.title(), snippetSrc, r.category(), r.ftRank());
                hits.add(new SearchHit(
                    "book",
                    r.slug(),
                    r.title(),
                    r.author() + " • " + r.category(),
                    truncate(snippetSrc, 160),
                    "/books",
                    true,
                    m.score(),
                    m.reason()
                ));
            }
        }

        if (("all".equals(type) || "habit".equals(type)) && !"draft".equals(status)) {
            String lastSessExpr = isOwner ? "last_session" : "'' AS last_session";
            String lastSessLike = isOwner ? " OR LOWER(last_session) LIKE :q ESCAPE '\\'" : "";
            String privacyClause = isOwner ? "TRUE" : "is_private = false";
            String sql = """
                SELECT slug, name, category, streak,\s""" + lastSessExpr + """
                       ,
                       COALESCE(ts_rank(
                           to_tsvector('english', COALESCE(name,'') || ' ' || COALESCE(category,'')),
                           websearch_to_tsquery('english', :rawQ)
                       ), 0)::double precision AS ft_rank
                FROM habit_track
                WHERE\s""" + privacyClause + "\n" + """
                  AND (
                    LOWER(name) LIKE :q ESCAPE '\\'
                    OR LOWER(category) LIKE :q ESCAPE '\\'""" + lastSessLike + "\n" + """
                    OR to_tsvector('english', COALESCE(name,'') || ' ' || COALESCE(category,''))
                       @@ websearch_to_tsquery('english', :rawQ)
                  )
                LIMIT 20
                """;
            List<HabitHitRow> rows = jdbc.sql(sql)
                .param("q", like)
                .param("rawQ", effectiveQuery)
                .query(HabitHitRow.class)
                .list();
            for (HabitHitRow r : rows) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.category(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.category(), tagFilter)) {
                    continue;
                }
                String snippetSrc = isOwner && !r.lastSession().isBlank()
                    ? "Last session: " + r.lastSession()
                    : r.category() + " track • " + r.streak() + "-day streak";
                ScoredMatch m = scoreMatch(qLower, r.name(), snippetSrc, r.category(), r.ftRank());
                hits.add(new SearchHit(
                    "habit",
                    r.slug(),
                    r.name(),
                    r.category() + " • " + r.streak() + "d streak",
                    truncate(snippetSrc, 160),
                    "/habits",
                    true,
                    m.score(),
                    m.reason()
                ));
            }
        }

        if (isOwner && ("all".equals(type) || "study".equals(type)) && !"draft".equals(status)) {
            String sql = """
                SELECT id, topic, kind, title, summary, content, tags,
                       COALESCE(ts_rank(
                           to_tsvector('english',
                               COALESCE(topic,'') || ' ' || COALESCE(title,'') || ' ' ||
                               COALESCE(summary,'') || ' ' || COALESCE(content,'') || ' ' || COALESCE(tags,'')),
                           websearch_to_tsquery('english', :rawQ)
                       ), 0)::double precision AS ft_rank
                FROM study_note
                WHERE LOWER(topic) LIKE :q ESCAPE '\\'
                   OR LOWER(title) LIKE :q ESCAPE '\\'
                   OR LOWER(summary) LIKE :q ESCAPE '\\'
                   OR LOWER(content) LIKE :q ESCAPE '\\'
                   OR LOWER(tags) LIKE :q ESCAPE '\\'
                   OR to_tsvector('english',
                       COALESCE(topic,'') || ' ' || COALESCE(title,'') || ' ' ||
                       COALESCE(summary,'') || ' ' || COALESCE(content,'') || ' ' || COALESCE(tags,''))
                      @@ websearch_to_tsquery('english', :rawQ)
                LIMIT 20
                """;
            List<StudyHitRow> rows = jdbc.sql(sql)
                .param("q", like)
                .param("rawQ", effectiveQuery)
                .query(StudyHitRow.class)
                .list();
            for (StudyHitRow r : rows) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.topic(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.tags(), tagFilter)) {
                    continue;
                }
                String kindLabel = "interview".equals(r.kind()) ? "Interview Q&A" : ("cheatsheet".equals(r.kind()) ? "Cheat Sheet" : "Key Points");
                ScoredMatch m = scoreMatch(qLower, r.title(), r.summary() + " " + r.content(), r.tags(), r.ftRank());
                hits.add(new SearchHit(
                    "study",
                    String.valueOf(r.id()),
                    r.title(),
                    r.topic() + " • " + kindLabel,
                    truncate(r.summary().isBlank() ? r.content() : r.summary(), 160),
                    "/study",
                    true,
                    m.score(),
                    m.reason()
                ));
            }
        }

        if (isOwner && ("all".equals(type) || "journal".equals(type)) && !"draft".equals(status)) {
            String sql = """
                SELECT id, entry_date::text AS entry_date, title, category, mood, highlights, body, tags,
                       COALESCE(ts_rank(
                           to_tsvector('english',
                               COALESCE(title,'') || ' ' || COALESCE(category,'') || ' ' ||
                               COALESCE(highlights,'') || ' ' || COALESCE(body,'') || ' ' ||
                               COALESCE(next_focus,'') || ' ' || COALESCE(tags,'')),
                           websearch_to_tsquery('english', :rawQ)
                       ), 0)::double precision AS ft_rank
                FROM journal_entry
                WHERE LOWER(title) LIKE :q ESCAPE '\\'
                   OR LOWER(category) LIKE :q ESCAPE '\\'
                   OR LOWER(highlights) LIKE :q ESCAPE '\\'
                   OR LOWER(body) LIKE :q ESCAPE '\\'
                   OR LOWER(next_focus) LIKE :q ESCAPE '\\'
                   OR LOWER(tags) LIKE :q ESCAPE '\\'
                   OR to_tsvector('english',
                       COALESCE(title,'') || ' ' || COALESCE(category,'') || ' ' ||
                       COALESCE(highlights,'') || ' ' || COALESCE(body,'') || ' ' ||
                       COALESCE(next_focus,'') || ' ' || COALESCE(tags,''))
                      @@ websearch_to_tsquery('english', :rawQ)
                LIMIT 20
                """;
            List<JournalHitRow> rows = jdbc.sql(sql)
                .param("q", like)
                .param("rawQ", effectiveQuery)
                .query(JournalHitRow.class)
                .list();
            for (JournalHitRow r : rows) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.category(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.tags(), tagFilter)) {
                    continue;
                }
                ScoredMatch m = scoreMatch(qLower, r.title(), r.highlights() + " " + r.body(), r.tags(), r.ftRank());
                hits.add(new SearchHit(
                    "journal",
                    String.valueOf(r.id()),
                    r.title(),
                    r.entryDate() + " • " + r.category() + " (" + r.mood() + ")",
                    truncate(r.highlights().isBlank() ? r.body() : r.highlights(), 160),
                    "/journal",
                    true,
                    m.score(),
                    m.reason()
                ));
            }
        }

        hits.sort(Comparator.comparingInt(SearchHit::score).reversed().thenComparing(SearchHit::title));
        return new SearchResponse(query, scope, hits.size(), hits);
    }

    private record ScoredMatch(int score, String reason) {}

    private static ScoredMatch scoreMatch(String qLower, String title, String body, String tags, double ftRank) {
        String t = title == null ? "" : title.toLowerCase(Locale.ROOT);
        String b = body == null ? "" : body.toLowerCase(Locale.ROOT);
        String g = tags == null ? "" : tags.toLowerCase(Locale.ROOT);
        int ftBonus = (int) Math.min(25, Math.round(ftRank * 100));

        if (t.equals(qLower)) return new ScoredMatch(100, "exact-title");
        if (t.startsWith(qLower)) return new ScoredMatch(92 + Math.min(8, ftBonus), "title-prefix");
        if (t.contains(qLower)) return new ScoredMatch(82 + Math.min(12, ftBonus), "title-match");
        if (g.contains(qLower)) return new ScoredMatch(74 + Math.min(15, ftBonus), "tag-match");
        if (b.contains(qLower)) return new ScoredMatch(65 + Math.min(20, ftBonus), "body-match");
        return new ScoredMatch(55 + ftBonus, "full-text");
    }

    private static boolean containsIgnoreCase(String value, String needleLower) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needleLower);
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
