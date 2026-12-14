package dev.hrishikesh.hub;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Map;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

class ProjectTest {
    @TestConfiguration
    static class FakeJwtConfig {
        @Bean
        JwtDecoder jwtDecoder() {
            return token -> Jwt.withTokenValue(token)
                .header("alg", "none")
                .subject(token)
                .issuedAt(Instant.now().minusSeconds(60))
                .expiresAt(Instant.now().plusSeconds(3600))
                .claims(c -> c.putAll(Map.of("scope", "openid")))
                .build();
        }
    }

    @Test
    void seededProjectsAndOwnerCrudRespectAuthorizationAndPublication() throws Exception {
        try (var pg = EmbeddedPostgres.start();
             var app = SpringApplication.run(
                 new Class<?>[]{HubApplication.class, FakeJwtConfig.class},
                 new String[]{
                     "--server.port=0",
                     "--hub.owner=owner-sub",
                     "--spring.datasource.url=" + pg.getJdbcUrl("postgres", "postgres"),
                     "--spring.datasource.username=postgres",
                     "--spring.datasource.password="
                 })) {
            var client = HttpClient.newHttpClient();
            String root = "http://127.0.0.1:" + app.getEnvironment().getProperty("local.server.port");

            // 1. Seeded public projects exist
            var publicList = request(client, "GET", root + "/api/public/projects", null, null);
            assertEquals(200, publicList.statusCode());
            assertTrue(publicList.body().contains("personal-knowledge-hub"));
            assertTrue(publicList.body().contains("cpu-scheduling-visualizer"));

            // 2. Anonymous & visitor cannot access owner endpoints
            assertEquals(401, request(client, "GET", root + "/api/owner/projects", null, null).statusCode());
            assertEquals(403, request(client, "GET", root + "/api/owner/projects", "visitor-sub", null).statusCode());

            String draftJson = """
                {
                  "slug": "distributed-rate-limiter",
                  "title": "Distributed Rate Limiter",
                  "tagline": "Token bucket over Redis Lua scripts",
                  "category": "SYSTEMS",
                  "statusLabel": "DRAFT",
                  "timeframe": "2026",
                  "metricBadge": "50k req/s",
                  "summary": "Atomic Redis Lua token bucket gateway filter.",
                  "problem": "Prevent noisy neighbor bursts across Spring instances.",
                  "architecture": "Spring Cloud Gateway + Redis 7 Lua scripts.",
                  "outcomes": ["Sub-2ms p99 check", "Zero race conditions"],
                  "techStack": ["Java 21", "Spring Boot", "Redis"],
                  "previewType": "showcase",
                  "previewSnippet": "Client -> Gateway -> Redis Lua -> Service",
                  "repoUrl": "https://github.com/hkbharti/rate-limiter",
                  "demoUrl": "",
                  "featured": false,
                  "sortOrder": 30,
                  "published": false
                }
                """;
            assertEquals(403, request(client, "POST", root + "/api/owner/projects", "visitor-sub", draftJson).statusCode());

            // 3. Owner creates a draft — hidden from public, visible to owner
            var created = request(client, "POST", root + "/api/owner/projects", "owner-sub", draftJson);
            assertEquals(201, created.statusCode());
            assertTrue(created.body().contains("\"published\":false"));
            assertEquals(404, request(client, "GET", root + "/api/public/projects/distributed-rate-limiter", null, null).statusCode());
            assertFalse(request(client, "GET", root + "/api/public/projects", null, null).body().contains("distributed-rate-limiter"));
            assertEquals(200, request(client, "GET", root + "/api/owner/projects/distributed-rate-limiter", "owner-sub", null).statusCode());

            // Extract ID for update & delete
            long id = Long.parseLong(created.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));

            // 4. Reject unsafe URL scheme
            String unsafeJson = draftJson.replace("https://github.com/hkbharti/rate-limiter", "javascript:alert(1)");
            assertEquals(400, request(client, "PUT", root + "/api/owner/projects/" + id, "owner-sub", unsafeJson).statusCode());

            // 5. Publish project — now visible publicly
            String publishedJson = draftJson.replace("\"published\": false", "\"published\": true");
            var updated = request(client, "PUT", root + "/api/owner/projects/" + id, "owner-sub", publishedJson);
            assertEquals(200, updated.statusCode());
            assertTrue(updated.body().contains("\"published\":true"));
            assertEquals(200, request(client, "GET", root + "/api/public/projects/distributed-rate-limiter", null, null).statusCode());
            assertTrue(request(client, "GET", root + "/api/public/projects", null, null).body().contains("distributed-rate-limiter"));

            // 6. Delete project — disappears from both public and owner
            assertEquals(204, request(client, "DELETE", root + "/api/owner/projects/" + id, "owner-sub", null).statusCode());
            assertEquals(404, request(client, "GET", root + "/api/public/projects/distributed-rate-limiter", null, null).statusCode());
            assertEquals(404, request(client, "GET", root + "/api/owner/projects/distributed-rate-limiter", "owner-sub", null).statusCode());
        }
    }

    private HttpResponse<String> request(HttpClient client, String method, String url, String bearer, String body) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create(url));
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        if (body != null) {
            builder.header("Content-Type", "application/json");
            builder.method(method, HttpRequest.BodyPublishers.ofString(body));
        } else {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
}
