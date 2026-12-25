package dev.hrishikesh.hub.showcase;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SearchController {
    private static final Set<String> VALID_TYPES = Set.of("all", "project", "note", "book", "habit", "study", "journal");
    private static final Set<String> VALID_STATUS = Set.of("all", "published", "draft");

    private final JdbcClient jdbc;
    private final ZoneId zoneId;

    public SearchController(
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

    public record SearchHit(
        String type,
        String id,
        String title,
        String subtitle,
        String snippet,
        String href,
        boolean published,
        int score,
        String matchReason,
        String date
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
        Timestamp recordTs,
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
        Timestamp recordTs,
        double ftRank
    ) {}

    private record BookHitRow(
        String slug,
        String title,
        String author,
        String category,
        String publicTakeaway,
        String matchedChapter,
        Timestamp recordTs,
        double ftRank
    ) {}

    private record HabitHitRow(
        String slug,
        String name,
        String category,
        int streak,
        String lastSession,
        Timestamp recordTs,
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
        Timestamp recordTs,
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
        @RequestParam(name = "tag", defaultValue = "") String tag,
        @RequestParam(name = "from", defaultValue = "") String from,
        @RequestParam(name = "to", defaultValue = "") String to
    ) {
        return runSearch(q, type, topic, tag, "published", from, to, false);
    }

    @GetMapping("/api/owner/search")
    public SearchResponse searchOwner(
        @RequestParam(name = "q", defaultValue = "") String q,
        @RequestParam(name = "type", defaultValue = "all") String type,
        @RequestParam(name = "topic", defaultValue = "") String topic,
        @RequestParam(name = "tag", defaultValue = "") String tag,
        @RequestParam(name = "status", defaultValue = "all") String status,
        @RequestParam(name = "from", defaultValue = "") String from,
        @RequestParam(name = "to", defaultValue = "") String to
    ) {
        return runSearch(q, type, topic, tag, status, from, to, true);
    }

    private SearchResponse runSearch(
        String rawQuery,
        String rawType,
        String rawTopic,
        String rawTag,
        String rawStatus,
        String rawFrom,
        String rawTo,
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

        LocalDate fromDate = parseDate(rawFrom);
        LocalDate toDate = parseDate(rawTo);
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            LocalDate tmp = fromDate;
            fromDate = toDate;
            toDate = tmp;
        }
        Timestamp fromTs = fromDate != null ? Timestamp.from(fromDate.atStartOfDay(zoneId).toInstant()) : null;
        Timestamp toTsExclusive = toDate != null ? Timestamp.from(toDate.plusDays(1).atStartOfDay(zoneId).toInstant()) : null;

        boolean hasFilters = !topicFilter.isEmpty()
            || !tagFilter.isEmpty()
            || fromDate != null
            || toDate != null
            || (!"all".equals(type))
            || (isOwner && !"all".equals(status));

        if (query.isEmpty() && !hasFilters) {
            return new SearchResponse("", scope, 0, List.of());
        }

        boolean hasTextQuery = !query.isEmpty();
        String like = hasTextQuery ? "%" + escapeLike(query.toLowerCase(Locale.ROOT)) + "%" : "%";
        String qLower = query.toLowerCase(Locale.ROOT);
        List<SearchHit> hits = new ArrayList<>();

        if ("all".equals(type) || "project".equals(type)) {
            String pubClause = "published".equals(status)
                ? "published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP"
                : "draft".equals(status)
                    ? "(published_at IS NULL OR published_at > CURRENT_TIMESTAMP)"
                    : "TRUE";
            String dateClause = buildTsDateClause("COALESCE(published_at, updated_at)", fromTs, toTsExclusive);
            String textClause = hasTextQuery
                ? """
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
                  """
                : "";
            String rankExpr = hasTextQuery
                ? """
                  COALESCE(ts_rank(
                      to_tsvector('english',
                          COALESCE(title,'') || ' ' || COALESCE(tagline,'') || ' ' ||
                          COALESCE(category,'') || ' ' || COALESCE(collection_name,'') || ' ' ||
                          COALESCE(summary,'') || ' ' || COALESCE(architecture,'') || ' ' ||
                          COALESCE(tech_stack,'')),
                      websearch_to_tsquery('english', :rawQ)
                  ), 0)::double precision AS ft_rank
                  """
                : "0::double precision AS ft_rank";

            String sql = """
                SELECT slug, title, category, collection_name, tagline, summary, tech_stack,
                       (published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP) AS published,
                       COALESCE(published_at, updated_at) AS record_ts,
                       """ + rankExpr + "\n" + """
                FROM project_item
                WHERE\s""" + pubClause + "\n" + dateClause + "\n" + textClause + """
                ORDER BY COALESCE(published_at, updated_at) DESC, id DESC
                LIMIT 25
                """;
            var stmt = jdbc.sql(sql);
            if (hasTextQuery) stmt = stmt.param("q", like).param("rawQ", query);
            if (fromTs != null) stmt = stmt.param("fromTs", fromTs);
            if (toTsExclusive != null) stmt = stmt.param("toTs", toTsExclusive);

            for (ProjectHitRow r : stmt.query(ProjectHitRow.class).list()) {
                if (!topicFilter.isEmpty()
                    && !containsIgnoreCase(r.category(), topicFilter)
                    && !containsIgnoreCase(r.collectionName(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.techStack(), tagFilter)) {
                    continue;
                }
                ScoredMatch m = hasTextQuery
                    ? scoreMatch(qLower, r.title(), r.summary(), r.techStack(), r.ftRank())
                    : new ScoredMatch(60, "filter-match");
                hits.add(new SearchHit(
                    "project",
                    r.slug(),
                    r.title(),
                    r.collectionName() + " • " + r.category(),
                    truncate(r.tagline().isBlank() ? r.summary() : r.tagline(), 160),
                    "/projects/" + r.slug(),
                    r.published(),
                    m.score(),
                    m.reason(),
                    formatDate(r.recordTs())
                ));
            }
        }

        if ("all".equals(type) || "note".equals(type)) {
            String pubClause = "published".equals(status)
                ? "published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP"
                : "draft".equals(status)
                    ? "(published_at IS NULL OR published_at > CURRENT_TIMESTAMP)"
                    : "TRUE";
            String dateClause = buildTsDateClause("COALESCE(published_at, updated_at)", fromTs, toTsExclusive);
            String codeExpr = isOwner ? " || ' ' || COALESCE(code,'')" : "";
            String codeLike = isOwner ? " OR LOWER(COALESCE(code, '')) LIKE :q ESCAPE '\\'" : "";
            String textClause = hasTextQuery
                ? """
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
                  """
                : "";
            String rankExpr = hasTextQuery
                ? """
                  COALESCE(ts_rank(
                      to_tsvector('english',
                          COALESCE(title,'') || ' ' || COALESCE(topic,'') || ' ' ||
                          COALESCE(tags,'') || ' ' || COALESCE(body,'')""" + codeExpr + """
                      ),
                      websearch_to_tsquery('english', :rawQ)
                  ), 0)::double precision AS ft_rank
                  """
                : "0::double precision AS ft_rank";

            String sql = """
                SELECT slug, title, topic, difficulty, body, tags,
                       (published_at IS NOT NULL AND published_at <= CURRENT_TIMESTAMP) AS published,
                       COALESCE(published_at, updated_at) AS record_ts,
                       """ + rankExpr + "\n" + """
                FROM vault_note
                WHERE\s""" + pubClause + "\n" + dateClause + "\n" + textClause + """
                ORDER BY COALESCE(published_at, updated_at) DESC, id DESC
                LIMIT 25
                """;
            var stmt = jdbc.sql(sql);
            if (hasTextQuery) stmt = stmt.param("q", like).param("rawQ", query);
            if (fromTs != null) stmt = stmt.param("fromTs", fromTs);
            if (toTsExclusive != null) stmt = stmt.param("toTs", toTsExclusive);

            for (NoteHitRow r : stmt.query(NoteHitRow.class).list()) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.topic(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.tags(), tagFilter)) {
                    continue;
                }
                ScoredMatch m = hasTextQuery
                    ? scoreMatch(qLower, r.title(), r.body(), r.tags(), r.ftRank())
                    : new ScoredMatch(60, "filter-match");
                hits.add(new SearchHit(
                    "note",
                    r.slug(),
                    r.title(),
                    r.topic() + " • " + r.difficulty(),
                    truncate(r.body(), 160),
                    "/vault/" + r.slug(),
                    r.published(),
                    m.score(),
                    m.reason(),
                    formatDate(r.recordTs())
                ));
            }
        }

        if (("all".equals(type) || "book".equals(type)) && !"draft".equals(status)) {
            String dateClause = buildTsDateClause("COALESCE(b.completed_at::timestamptz, b.updated_at)", fromTs, toTsExclusive);
            String chapterSub = (isOwner && hasTextQuery)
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
            String chapterExists = (isOwner && hasTextQuery)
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
            String textClause = hasTextQuery
                ? """
                  AND (
                    LOWER(b.title) LIKE :q ESCAPE '\\'
                    OR LOWER(b.author) LIKE :q ESCAPE '\\'
                    OR LOWER(b.category) LIKE :q ESCAPE '\\'
                    OR LOWER(b.public_takeaway) LIKE :q ESCAPE '\\'
                    OR to_tsvector('english',
                        COALESCE(b.title,'') || ' ' || COALESCE(b.author,'') || ' ' ||
                        COALESCE(b.category,'') || ' ' || COALESCE(b.public_takeaway,'') || ' ' ||
                        COALESCE(b.quote,'')) @@ websearch_to_tsquery('english', :rawQ)
                    """ + chapterExists + """
                  )
                  """
                : "";
            String rankExpr = hasTextQuery
                ? """
                  COALESCE(ts_rank(
                      to_tsvector('english',
                          COALESCE(b.title,'') || ' ' || COALESCE(b.author,'') || ' ' ||
                          COALESCE(b.category,'') || ' ' || COALESCE(b.public_takeaway,'') || ' ' ||
                          COALESCE(b.quote,'')),
                      websearch_to_tsquery('english', :rawQ)
                  ), 0)::double precision AS ft_rank
                  """
                : "0::double precision AS ft_rank";

            String sql = """
                SELECT b.slug, b.title, b.author, b.category, b.public_takeaway,
                       """ + chapterSub + """
                       ,
                       COALESCE(b.completed_at::timestamptz, b.updated_at) AS record_ts,
                       """ + rankExpr + "\n" + """
                FROM book_item b
                WHERE TRUE
                """ + dateClause + "\n" + textClause + """
                ORDER BY b.updated_at DESC, b.id DESC
                LIMIT 25
                """;
            var stmt = jdbc.sql(sql);
            if (hasTextQuery) stmt = stmt.param("q", like).param("rawQ", query);
            if (fromTs != null) stmt = stmt.param("fromTs", fromTs);
            if (toTsExclusive != null) stmt = stmt.param("toTs", toTsExclusive);

            for (BookHitRow r : stmt.query(BookHitRow.class).list()) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.category(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.category(), tagFilter)) {
                    continue;
                }
                String snippetSrc = (isOwner && !r.matchedChapter().isBlank()) ? r.matchedChapter() : r.publicTakeaway();
                ScoredMatch m = hasTextQuery
                    ? scoreMatch(qLower, r.title(), snippetSrc, r.category(), r.ftRank())
                    : new ScoredMatch(60, "filter-match");
                hits.add(new SearchHit(
                    "book",
                    r.slug(),
                    r.title(),
                    r.author() + " • " + r.category(),
                    truncate(snippetSrc, 160),
                    "/books",
                    true,
                    m.score(),
                    m.reason(),
                    formatDate(r.recordTs())
                ));
            }
        }

        if (("all".equals(type) || "habit".equals(type)) && !"draft".equals(status)) {
            String lastSessExpr = isOwner ? "last_session" : "'' AS last_session";
            String lastSessLike = isOwner ? " OR LOWER(last_session) LIKE :q ESCAPE '\\'" : "";
            String privacyClause = isOwner ? "TRUE" : "is_private = false";
            String dateClause = buildTsDateClause("updated_at", fromTs, toTsExclusive);
            String textClause = hasTextQuery
                ? """
                  AND (
                    LOWER(name) LIKE :q ESCAPE '\\'
                    OR LOWER(category) LIKE :q ESCAPE '\\'""" + lastSessLike + "\n" + """
                    OR to_tsvector('english', COALESCE(name,'') || ' ' || COALESCE(category,''))
                       @@ websearch_to_tsquery('english', :rawQ)
                  )
                  """
                : "";
            String rankExpr = hasTextQuery
                ? """
                  COALESCE(ts_rank(
                      to_tsvector('english', COALESCE(name,'') || ' ' || COALESCE(category,'')),
                      websearch_to_tsquery('english', :rawQ)
                  ), 0)::double precision AS ft_rank
                  """
                : "0::double precision AS ft_rank";

            String sql = """
                SELECT slug, name, category, streak,\s""" + lastSessExpr + """
                       , updated_at AS record_ts,
                       """ + rankExpr + "\n" + """
                FROM habit_track
                WHERE\s""" + privacyClause + "\n" + dateClause + "\n" + textClause + """
                ORDER BY updated_at DESC, id DESC
                LIMIT 25
                """;
            var stmt = jdbc.sql(sql);
            if (hasTextQuery) stmt = stmt.param("q", like).param("rawQ", query);
            if (fromTs != null) stmt = stmt.param("fromTs", fromTs);
            if (toTsExclusive != null) stmt = stmt.param("toTs", toTsExclusive);

            for (HabitHitRow r : stmt.query(HabitHitRow.class).list()) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.category(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.category(), tagFilter)) {
                    continue;
                }
                String snippetSrc = isOwner && !r.lastSession().isBlank()
                    ? "Last session: " + r.lastSession()
                    : r.category() + " track • " + r.streak() + "-day streak";
                ScoredMatch m = hasTextQuery
                    ? scoreMatch(qLower, r.name(), snippetSrc, r.category(), r.ftRank())
                    : new ScoredMatch(60, "filter-match");
                hits.add(new SearchHit(
                    "habit",
                    r.slug(),
                    r.name(),
                    r.category() + " • " + r.streak() + "d streak",
                    truncate(snippetSrc, 160),
                    "/habits",
                    true,
                    m.score(),
                    m.reason(),
                    formatDate(r.recordTs())
                ));
            }
        }

        if (isOwner && ("all".equals(type) || "study".equals(type)) && !"draft".equals(status)) {
            String dateClause = buildTsDateClause("updated_at", fromTs, toTsExclusive);
            String textClause = hasTextQuery
                ? """
                  AND (
                    LOWER(topic) LIKE :q ESCAPE '\\'
                    OR LOWER(title) LIKE :q ESCAPE '\\'
                    OR LOWER(summary) LIKE :q ESCAPE '\\'
                    OR LOWER(content) LIKE :q ESCAPE '\\'
                    OR LOWER(tags) LIKE :q ESCAPE '\\'
                    OR to_tsvector('english',
                        COALESCE(topic,'') || ' ' || COALESCE(title,'') || ' ' ||
                        COALESCE(summary,'') || ' ' || COALESCE(content,'') || ' ' || COALESCE(tags,''))
                       @@ websearch_to_tsquery('english', :rawQ)
                  )
                  """
                : "";
            String rankExpr = hasTextQuery
                ? """
                  COALESCE(ts_rank(
                      to_tsvector('english',
                          COALESCE(topic,'') || ' ' || COALESCE(title,'') || ' ' ||
                          COALESCE(summary,'') || ' ' || COALESCE(content,'') || ' ' || COALESCE(tags,'')),
                      websearch_to_tsquery('english', :rawQ)
                  ), 0)::double precision AS ft_rank
                  """
                : "0::double precision AS ft_rank";

            String topicClause = !topicFilter.isEmpty() ? "AND LOWER(topic) LIKE :topicLike ESCAPE '\\'\n" : "";
            String tagClause = !tagFilter.isEmpty() ? "AND LOWER(tags) LIKE :tagLike ESCAPE '\\'\n" : "";
            String sql = """
                SELECT id, topic, kind, title, summary, content, tags, updated_at AS record_ts,
                       """ + rankExpr + "\n" + """
                FROM study_note
                WHERE TRUE
                """ + dateClause + "\n" + topicClause + tagClause + textClause + """
                ORDER BY updated_at DESC, id DESC
                LIMIT 30
                """;
            var stmt = jdbc.sql(sql);
            if (hasTextQuery) stmt = stmt.param("q", like).param("rawQ", query);
            if (!topicFilter.isEmpty()) stmt = stmt.param("topicLike", "%" + escapeLike(topicFilter.toLowerCase()) + "%");
            if (!tagFilter.isEmpty()) stmt = stmt.param("tagLike", "%" + escapeLike(tagFilter.toLowerCase()) + "%");
            if (fromTs != null) stmt = stmt.param("fromTs", fromTs);
            if (toTsExclusive != null) stmt = stmt.param("toTs", toTsExclusive);

            for (StudyHitRow r : stmt.query(StudyHitRow.class).list()) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.topic(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.tags(), tagFilter)) {
                    continue;
                }
                String kindLabel = "interview".equals(r.kind()) ? "Interview Q&A" : ("cheatsheet".equals(r.kind()) ? "Cheat Sheet" : "Key Points");
                ScoredMatch m = hasTextQuery
                    ? scoreMatch(qLower, r.title(), r.summary() + " " + r.content(), r.tags(), r.ftRank())
                    : new ScoredMatch(60, "filter-match");
                hits.add(new SearchHit(
                    "study",
                    String.valueOf(r.id()),
                    r.title(),
                    r.topic() + " • " + kindLabel,
                    truncate(r.summary().isBlank() ? r.content() : r.summary(), 160),
                    "/study",
                    true,
                    m.score(),
                    m.reason(),
                    formatDate(r.recordTs())
                ));
            }
        }

        if (isOwner && ("all".equals(type) || "journal".equals(type)) && !"draft".equals(status)) {
            StringBuilder dateClause = new StringBuilder();
            if (fromDate != null) dateClause.append(" AND entry_date >= :fromDate ");
            if (toDate != null) dateClause.append(" AND entry_date <= :toDate ");

            String textClause = hasTextQuery
                ? """
                  AND (
                    LOWER(title) LIKE :q ESCAPE '\\'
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
                  )
                  """
                : "";
            String rankExpr = hasTextQuery
                ? """
                  COALESCE(ts_rank(
                      to_tsvector('english',
                          COALESCE(title,'') || ' ' || COALESCE(category,'') || ' ' ||
                          COALESCE(highlights,'') || ' ' || COALESCE(body,'') || ' ' ||
                          COALESCE(next_focus,'') || ' ' || COALESCE(tags,'')),
                      websearch_to_tsquery('english', :rawQ)
                  ), 0)::double precision AS ft_rank
                  """
                : "0::double precision AS ft_rank";

            String sql = """
                SELECT id, entry_date::text AS entry_date, title, category, mood, highlights, body, tags,
                       """ + rankExpr + "\n" + """
                FROM journal_entry
                WHERE TRUE
                """ + dateClause + "\n" + textClause + """
                ORDER BY entry_date DESC, id DESC
                LIMIT 25
                """;
            var stmt = jdbc.sql(sql);
            if (hasTextQuery) stmt = stmt.param("q", like).param("rawQ", query);
            if (fromDate != null) stmt = stmt.param("fromDate", fromDate);
            if (toDate != null) stmt = stmt.param("toDate", toDate);

            for (JournalHitRow r : stmt.query(JournalHitRow.class).list()) {
                if (!topicFilter.isEmpty() && !containsIgnoreCase(r.category(), topicFilter)) {
                    continue;
                }
                if (!tagFilter.isEmpty() && !containsIgnoreCase(r.tags(), tagFilter)) {
                    continue;
                }
                ScoredMatch m = hasTextQuery
                    ? scoreMatch(qLower, r.title(), r.highlights() + " " + r.body(), r.tags(), r.ftRank())
                    : new ScoredMatch(60, "filter-match");
                hits.add(new SearchHit(
                    "journal",
                    String.valueOf(r.id()),
                    r.title(),
                    r.entryDate() + " • " + r.category() + " (" + r.mood() + ")",
                    truncate(r.highlights().isBlank() ? r.body() : r.highlights(), 160),
                    "/journal",
                    true,
                    m.score(),
                    m.reason(),
                    r.entryDate()
                ));
            }
        }

        hits.sort(
            Comparator.comparingInt(SearchHit::score).reversed()
                .thenComparing(h -> h.date() != null ? h.date() : "", Comparator.reverseOrder())
                .thenComparing(SearchHit::title)
        );
        return new SearchResponse(query, scope, hits.size(), hits);
    }

    private String buildTsDateClause(String columnExpr, Timestamp fromTs, Timestamp toTsExclusive) {
        StringBuilder sb = new StringBuilder();
        if (fromTs != null) {
            sb.append(" AND ").append(columnExpr).append(" >= :fromTs ");
        }
        if (toTsExclusive != null) {
            sb.append(" AND ").append(columnExpr).append(" < :toTs ");
        }
        return sb.toString();
    }

    private String formatDate(Timestamp ts) {
        if (ts == null) return "";
        return ts.toInstant().atZone(zoneId).toLocalDate().toString();
    }

    private static LocalDate parseDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException ex) {
            return null;
        }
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
