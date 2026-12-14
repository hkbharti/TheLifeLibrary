package dev.hrishikesh.hub.showcase;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@RestController
public class GitHubController {
    private static final long CACHE_TTL_SECONDS = 3600L;

    private final ObjectMapper mapper;
    private final HttpClient http;
    private final String username;
    private final String token;
    private final String apiBase;
    private final AtomicReference<CachedSnapshot> cache = new AtomicReference<>();

    public GitHubController(
        ObjectMapper mapper,
        @Value("${hub.github.username:hkbharti}") String username,
        @Value("${hub.github.token:}") String token,
        @Value("${hub.github.api-base:https://api.github.com}") String apiBase
    ) {
        this.mapper = mapper;
        this.username = username;
        this.token = token == null ? "" : token.trim();
        this.apiBase = apiBase.replaceAll("/+$", "");
        this.http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    }

    public record RepoSummary(String name, String language, int stars, String htmlUrl, String updatedAt) {}

    public record GitHubSnapshot(
        String username,
        String profileUrl,
        int publicRepos,
        int followers,
        int totalStars,
        List<String> topLanguages,
        List<RepoSummary> recentRepos,
        Instant fetchedAt,
        long ttlSeconds,
        String status
    ) {}

    private record CachedSnapshot(GitHubSnapshot snapshot, Instant expiresAt) {}

    @GetMapping("/api/public/github")
    public GitHubSnapshot publicSnapshot() {
        CachedSnapshot existing = cache.get();
        Instant now = Instant.now();
        if (existing != null && existing.expiresAt().isAfter(now)) {
            return withStatus(existing.snapshot(), "CACHED", Duration.between(now, existing.expiresAt()).getSeconds());
        }
        return refreshInternal(existing);
    }

    @PostMapping("/api/owner/github/refresh")
    public GitHubSnapshot forceRefresh() {
        return refreshInternal(cache.get());
    }

    private GitHubSnapshot refreshInternal(CachedSnapshot previous) {
        try {
            Map<String, Object> user = getJsonMap(apiBase + "/users/" + username);
            List<Map<String, Object>> repos = getJsonList(apiBase + "/users/" + username + "/repos?sort=updated&per_page=100");

            int publicRepos = intVal(user.get("public_repos"));
            int followers = intVal(user.get("followers"));
            String profileUrl = strVal(user.get("html_url"), "https://github.com/" + username);

            int totalStars = 0;
            Map<String, Integer> langCounts = new LinkedHashMap<>();
            for (Map<String, Object> r : repos) {
                totalStars += intVal(r.get("stargazers_count"));
                String lang = strVal(r.get("language"), "");
                if (!lang.isEmpty()) {
                    langCounts.merge(lang, 1, Integer::sum);
                }
            }

            List<String> topLanguages = langCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue(Comparator.reverseOrder()))
                .limit(4)
                .map(Map.Entry::getKey)
                .toList();

            List<RepoSummary> recentRepos = repos.stream()
                .limit(3)
                .map(r -> new RepoSummary(
                    strVal(r.get("name"), ""),
                    strVal(r.get("language"), "Other"),
                    intVal(r.get("stargazers_count")),
                    strVal(r.get("html_url"), profileUrl),
                    strVal(r.get("updated_at"), "")
                ))
                .toList();

            Instant now = Instant.now();
            GitHubSnapshot fresh = new GitHubSnapshot(
                username,
                profileUrl,
                publicRepos,
                followers,
                totalStars,
                topLanguages,
                recentRepos,
                now,
                CACHE_TTL_SECONDS,
                "LIVE"
            );
            cache.set(new CachedSnapshot(fresh, now.plusSeconds(CACHE_TTL_SECONDS)));
            return fresh;
        } catch (Exception ex) {
            if (previous != null) {
                return withStatus(previous.snapshot(), "STALE_CACHE", 0L);
            }
            return new GitHubSnapshot(
                username,
                "https://github.com/" + username,
                0,
                0,
                0,
                List.of(),
                List.of(),
                null,
                0L,
                "UNAVAILABLE"
            );
        }
    }

    private GitHubSnapshot withStatus(GitHubSnapshot s, String status, long ttlSeconds) {
        return new GitHubSnapshot(
            s.username(),
            s.profileUrl(),
            s.publicRepos(),
            s.followers(),
            s.totalStars(),
            s.topLanguages(),
            s.recentRepos(),
            s.fetchedAt(),
            Math.max(0L, ttlSeconds),
            status
        );
    }

    private Map<String, Object> getJsonMap(String url) throws Exception {
        String body = sendGet(url);
        return mapper.readValue(body, new TypeReference<Map<String, Object>>() {});
    }

    private List<Map<String, Object>> getJsonList(String url) throws Exception {
        String body = sendGet(url);
        return mapper.readValue(body, new TypeReference<List<Map<String, Object>>>() {});
    }

    private String sendGet(String url) throws Exception {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create(url))
            .timeout(Duration.ofSeconds(6))
            .header("Accept", "application/vnd.github+json")
            .header("User-Agent", "TheLifeLibrary-Hub/0.1");
        if (!token.isEmpty()) {
            req.header("Authorization", "Bearer " + token);
        }
        HttpResponse<String> res = http.send(req.GET().build(), HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("GitHub API returned " + res.statusCode());
        }
        return res.body();
    }

    private static int intVal(Object o) {
        return o instanceof Number n ? n.intValue() : 0;
    }

    private static String strVal(Object o, String fallback) {
        return o instanceof String s && !s.isBlank() ? s : fallback;
    }
}
