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
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class ProjectController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_PREVIEWS = List.of("architecture", "cpu-visualizer", "showcase");

    private static final String BASE_SELECT = """
        SELECT id, slug, title, tagline, category, collection_name, status_label, timeframe, metric_badge,
               summary, problem, architecture, outcomes, tech_stack, preview_type,
               preview_snippet, screenshot_url, repo_url, demo_url, featured, sort_order,
               published_at, updated_at, (published_at <= CURRENT_TIMESTAMP) IS TRUE AS published
        FROM project_item
        """;

    private final JdbcClient jdbc;

    public ProjectController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record RelatedNoteDto(String slug, String title, String topic, String difficulty) {}

    public record ProjectRow(
        long id,
        String slug,
        String title,
        String tagline,
        String category,
        String collectionName,
        String statusLabel,
        String timeframe,
        String metricBadge,
        String summary,
        String problem,
        String architecture,
        String outcomes,
        String techStack,
        String previewType,
        String previewSnippet,
        String screenshotUrl,
        String repoUrl,
        String demoUrl,
        boolean featured,
        int sortOrder,
        Timestamp publishedAt,
        Timestamp updatedAt,
        boolean published
    ) {
        ProjectResponse toResponse(List<RelatedNoteDto> relatedNotes) {
            Instant pub = publishedAt != null ? publishedAt.toInstant() : null;
            Instant upd = updatedAt != null ? updatedAt.toInstant() : Instant.now();
            return new ProjectResponse(
                id,
                slug,
                title,
                tagline,
                category,
                collectionName,
                statusLabel,
                timeframe,
                metricBadge,
                summary,
                problem,
                architecture,
                splitLines(outcomes),
                splitLines(techStack),
                previewType,
                previewSnippet,
                screenshotUrl,
                repoUrl,
                demoUrl,
                featured,
                sortOrder,
                published,
                pub,
                upd,
                relatedNotes
            );
        }
    }

    public record ProjectResponse(
        long id,
        String slug,
        String title,
        String tagline,
        String category,
        String collectionName,
        String statusLabel,
        String timeframe,
        String metricBadge,
        String summary,
        String problem,
        String architecture,
        List<String> outcomes,
        List<String> techStack,
        String previewType,
        String previewSnippet,
        String screenshotUrl,
        String repoUrl,
        String demoUrl,
        boolean featured,
        int sortOrder,
        boolean published,
        Instant publishedAt,
        Instant updatedAt,
        List<RelatedNoteDto> relatedNotes
    ) {}

    public record ProjectRequest(
        String slug,
        String title,
        String tagline,
        String category,
        String collectionName,
        String statusLabel,
        String timeframe,
        String metricBadge,
        String summary,
        String problem,
        String architecture,
        List<String> outcomes,
        List<String> techStack,
        String previewType,
        String previewSnippet,
        String screenshotUrl,
        String repoUrl,
        String demoUrl,
        Boolean featured,
        Integer sortOrder,
        Boolean published
    ) {}

    @GetMapping("/api/public/projects")
    public List<ProjectResponse> listPublic() {
        return jdbc.sql(BASE_SELECT + " WHERE published_at <= CURRENT_TIMESTAMP ORDER BY featured DESC, sort_order ASC, id DESC")
            .query(ProjectRow.class)
            .list()
            .stream()
            .map(r -> r.toResponse(List.of()))
            .toList();
    }

    @GetMapping("/api/public/projects/{slug}")
    public ProjectResponse detailPublic(@PathVariable String slug) {
        ProjectRow row = jdbc.sql(BASE_SELECT + " WHERE published_at <= CURRENT_TIMESTAMP AND slug = :slug")
            .param("slug", slug)
            .query(ProjectRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return row.toResponse(loadRelatedPublishedNotes(row));
    }

    @GetMapping("/api/owner/projects")
    public List<ProjectResponse> listOwner() {
        return jdbc.sql(BASE_SELECT + " ORDER BY featured DESC, sort_order ASC, id DESC")
            .query(ProjectRow.class)
            .list()
            .stream()
            .map(r -> r.toResponse(List.of()))
            .toList();
    }

    @GetMapping("/api/owner/projects/{slug}")
    public ProjectResponse detailOwner(@PathVariable String slug) {
        ProjectRow row = jdbc.sql(BASE_SELECT + " WHERE slug = :slug")
            .param("slug", slug)
            .query(ProjectRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return row.toResponse(loadRelatedPublishedNotes(row));
    }

    @PostMapping("/api/owner/projects")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse create(@RequestBody ProjectRequest req) {
        ValidatedProject v = validate(req);
        try {
            ProjectRow row = jdbc.sql("""
                INSERT INTO project_item (
                    slug, title, tagline, category, collection_name, status_label, timeframe, metric_badge,
                    summary, problem, architecture, outcomes, tech_stack, preview_type,
                    preview_snippet, screenshot_url, repo_url, demo_url, featured, sort_order, published_at, updated_at
                ) VALUES (
                    :slug, :title, :tagline, :category, :collectionName, :statusLabel, :timeframe, :metricBadge,
                    :summary, :problem, :architecture, :outcomes, :techStack, :previewType,
                    :previewSnippet, :screenshotUrl, :repoUrl, :demoUrl, :featured, :sortOrder,
                    CASE WHEN :published THEN CURRENT_TIMESTAMP ELSE NULL END,
                    CURRENT_TIMESTAMP
                )
                RETURNING id, slug, title, tagline, category, collection_name, status_label, timeframe, metric_badge,
                          summary, problem, architecture, outcomes, tech_stack, preview_type,
                          preview_snippet, screenshot_url, repo_url, demo_url, featured, sort_order,
                          published_at, updated_at, (published_at <= CURRENT_TIMESTAMP) IS TRUE AS published
                """)
                .param("slug", v.slug)
                .param("title", v.title)
                .param("tagline", v.tagline)
                .param("category", v.category)
                .param("collectionName", v.collectionName)
                .param("statusLabel", v.statusLabel)
                .param("timeframe", v.timeframe)
                .param("metricBadge", v.metricBadge)
                .param("summary", v.summary)
                .param("problem", v.problem)
                .param("architecture", v.architecture)
                .param("outcomes", v.outcomes)
                .param("techStack", v.techStack)
                .param("previewType", v.previewType)
                .param("previewSnippet", v.previewSnippet)
                .param("screenshotUrl", v.screenshotUrl)
                .param("repoUrl", v.repoUrl)
                .param("demoUrl", v.demoUrl)
                .param("featured", v.featured)
                .param("sortOrder", v.sortOrder)
                .param("published", v.published)
                .query(ProjectRow.class)
                .single();
            return row.toResponse(List.of());
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A project with this slug already exists");
        }
    }

    @PutMapping("/api/owner/projects/{id}")
    public ProjectResponse update(@PathVariable long id, @RequestBody ProjectRequest req) {
        ValidatedProject v = validate(req);
        try {
            ProjectRow row = jdbc.sql("""
                UPDATE project_item SET
                    slug = :slug,
                    title = :title,
                    tagline = :tagline,
                    category = :category,
                    collection_name = :collectionName,
                    status_label = :statusLabel,
                    timeframe = :timeframe,
                    metric_badge = :metricBadge,
                    summary = :summary,
                    problem = :problem,
                    architecture = :architecture,
                    outcomes = :outcomes,
                    tech_stack = :techStack,
                    preview_type = :previewType,
                    preview_snippet = :previewSnippet,
                    screenshot_url = :screenshotUrl,
                    repo_url = :repoUrl,
                    demo_url = :demoUrl,
                    featured = :featured,
                    sort_order = :sortOrder,
                    published_at = CASE
                        WHEN :published THEN COALESCE(published_at, CURRENT_TIMESTAMP)
                        ELSE NULL
                    END,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                RETURNING id, slug, title, tagline, category, collection_name, status_label, timeframe, metric_badge,
                          summary, problem, architecture, outcomes, tech_stack, preview_type,
                          preview_snippet, screenshot_url, repo_url, demo_url, featured, sort_order,
                          published_at, updated_at, (published_at <= CURRENT_TIMESTAMP) IS TRUE AS published
                """)
                .param("id", id)
                .param("slug", v.slug)
                .param("title", v.title)
                .param("tagline", v.tagline)
                .param("category", v.category)
                .param("collectionName", v.collectionName)
                .param("statusLabel", v.statusLabel)
                .param("timeframe", v.timeframe)
                .param("metricBadge", v.metricBadge)
                .param("summary", v.summary)
                .param("problem", v.problem)
                .param("architecture", v.architecture)
                .param("outcomes", v.outcomes)
                .param("techStack", v.techStack)
                .param("previewType", v.previewType)
                .param("previewSnippet", v.previewSnippet)
                .param("screenshotUrl", v.screenshotUrl)
                .param("repoUrl", v.repoUrl)
                .param("demoUrl", v.demoUrl)
                .param("featured", v.featured)
                .param("sortOrder", v.sortOrder)
                .param("published", v.published)
                .query(ProjectRow.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            return row.toResponse(loadRelatedPublishedNotes(row));
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A project with this slug already exists");
        }
    }

    @DeleteMapping("/api/owner/projects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        int deleted = jdbc.sql("DELETE FROM project_item WHERE id = :id")
            .param("id", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private List<RelatedNoteDto> loadRelatedPublishedNotes(ProjectRow project) {
        List<RelatedNoteDto> allPublished = jdbc.sql("""
            SELECT slug, title, topic, difficulty
            FROM vault_note
            WHERE published_at <= CURRENT_TIMESTAMP
            ORDER BY published_at DESC, id DESC
            LIMIT 30
            """).query(RelatedNoteDto.class).list();
        if (allPublished.isEmpty()) return List.of();

        String haystack = (project.title() + " " + project.category() + " " + project.techStack() + " " + project.summary())
            .toLowerCase(Locale.ROOT);
        List<RelatedNoteDto> matched = allPublished.stream()
            .filter(n -> {
                String topicLower = n.topic() == null ? "" : n.topic().toLowerCase(Locale.ROOT);
                String titleLower = n.title() == null ? "" : n.title().toLowerCase(Locale.ROOT);
                for (String token : topicLower.split("[^a-z0-9]+")) {
                    if (token.length() >= 3 && haystack.contains(token)) return true;
                }
                for (String token : titleLower.split("[^a-z0-9]+")) {
                    if (token.length() >= 4 && haystack.contains(token)) return true;
                }
                return false;
            })
            .limit(4)
            .toList();
        return matched.isEmpty() ? allPublished.stream().limit(3).toList() : matched;
    }

    private record ValidatedProject(
        String slug,
        String title,
        String tagline,
        String category,
        String collectionName,
        String statusLabel,
        String timeframe,
        String metricBadge,
        String summary,
        String problem,
        String architecture,
        String outcomes,
        String techStack,
        String previewType,
        String previewSnippet,
        String screenshotUrl,
        String repoUrl,
        String demoUrl,
        boolean featured,
        int sortOrder,
        boolean published
    ) {}

    private static ValidatedProject validate(ProjectRequest req) {
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String title = trim(req.title());
        String summary = trim(req.summary());
        if (title.isEmpty() || summary.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title and summary are required");
        }

        String rawSlug = trim(req.slug());
        String slug = rawSlug.isEmpty() ? slugify(title) : rawSlug.toLowerCase(Locale.ROOT);
        if (!SLUG_PATTERN.matcher(slug).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid slug format");
        }

        String previewType = trim(req.previewType());
        if (previewType.isEmpty()) previewType = "showcase";
        if (!ALLOWED_PREVIEWS.contains(previewType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid previewType");
        }

        String repoUrl = validateSafeUrl(req.repoUrl());
        String demoUrl = validateSafeUrl(req.demoUrl());
        String screenshotUrl = validateSafeUrl(req.screenshotUrl());
        String previewSnippet = trimOrNull(req.previewSnippet());

        return new ValidatedProject(
            slug,
            title,
            trim(req.tagline()),
            defaultIfEmpty(trim(req.category()), "ENGINEERING PROJECT"),
            defaultIfEmpty(trim(req.collectionName()), "Core Systems"),
            defaultIfEmpty(trim(req.statusLabel()), "ACTIVE"),
            trim(req.timeframe()),
            trim(req.metricBadge()),
            summary,
            trim(req.problem()),
            trim(req.architecture()),
            joinLines(req.outcomes()),
            joinLines(req.techStack()),
            previewType,
            previewSnippet,
            screenshotUrl,
            repoUrl,
            demoUrl,
            Boolean.TRUE.equals(req.featured()),
            req.sortOrder() != null ? req.sortOrder() : 100,
            req.published() == null || Boolean.TRUE.equals(req.published())
        );
    }

    private static String validateSafeUrl(String raw) {
        String s = trim(raw);
        if (s.isEmpty()) return null;
        if (s.startsWith("https://") || s.startsWith("http://") || s.startsWith("/")) {
            return s;
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "URLs must start with http://, https://, or /");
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

    private static String defaultIfEmpty(String s, String fallback) {
        return s.isEmpty() ? fallback : s;
    }

    private static List<String> splitLines(String text) {
        if (text == null || text.isBlank()) return List.of();
        return Arrays.stream(text.split("\\R"))
            .map(String::trim)
            .filter(line -> !line.isEmpty())
            .toList();
    }

    private static String joinLines(List<String> lines) {
        if (lines == null || lines.isEmpty()) return "";
        return lines.stream()
            .map(s -> s == null ? "" : s.trim())
            .filter(s -> !s.isEmpty())
            .reduce((a, b) -> a + "\n" + b)
            .orElse("");
    }
}
