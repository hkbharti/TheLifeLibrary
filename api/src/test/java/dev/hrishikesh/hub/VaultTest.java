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
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

class VaultTest {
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
    void publicReadsAndOwnerCrudRespectPublicationAndAuthorization() throws Exception {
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
            String pubBase = root + "/api/public/notes";
            String ownerBase = root + "/api/owner/notes";

            // 1. Publication time filtering on public reads
            app.getBean(JdbcClient.class).sql("""
                INSERT INTO vault_note(slug,title,topic,body,published_at) VALUES
                ('draft','Draft','SQL','private',NULL),
                ('future','Future','SQL','scheduled',now()+interval '1 day'),
                ('public','Public','SQL','published',now())
                """).update();
            var list = request(client, "GET", pubBase, null, null);
            assertEquals(200, list.statusCode());
            assertTrue(list.body().contains("published"));
            assertFalse(list.body().contains("private"));
            assertFalse(list.body().contains("scheduled"));
            assertEquals(200, request(client, "GET", pubBase + "/public", null, null).statusCode());
            for (String slug : new String[]{"draft", "future", "missing"}) {
                assertEquals(404, request(client, "GET", pubBase + "/" + slug, null, null).statusCode());
            }

            // 2. Anonymous & visitor denied on owner endpoints
            assertEquals(401, request(client, "GET", ownerBase, null, null).statusCode());
            assertEquals(403, request(client, "GET", ownerBase, "visitor-sub", null).statusCode());

            String draftJson = """
                {
                  "slug": "dijkstra-priority-queue",
                  "title": "Dijkstra Shortest Path",
                  "topic": "Graphs",
                  "body": "Use a min-heap keyed by cumulative distance.",
                  "code": "PriorityQueue<int[]> pq = new PriorityQueue<>();",
                  "pythonCode": "import heapq",
                  "difficulty": "Medium",
                  "timeComplexity": "O(E log V)",
                  "spaceComplexity": "O(V + E)",
                  "edgeCases": "Non-negative edge weights only.",
                  "tags": ["graphs", "heap"],
                  "published": false
                }
                """;
            assertEquals(403, request(client, "POST", ownerBase, "visitor-sub", draftJson).statusCode());

            // 3. Owner creates draft -> private from public, visible to owner
            var created = request(client, "POST", ownerBase, "owner-sub", draftJson);
            assertEquals(201, created.statusCode());
            assertTrue(created.body().contains("\"published\":false"));
            assertEquals(404, request(client, "GET", pubBase + "/dijkstra-priority-queue", null, null).statusCode());
            assertEquals(200, request(client, "GET", ownerBase + "/dijkstra-priority-queue", "owner-sub", null).statusCode());

            long id = Long.parseLong(created.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));

            // 4. Owner publishes note with backlink to [[public]] -> appears publicly & creates revision snapshot
            String pubJson = draftJson
                .replace("\"published\": false", "\"published\": true")
                .replace("Use a min-heap keyed by cumulative distance.", "Use a min-heap. Related: [[public]].");
            var published = request(client, "PUT", ownerBase + "/" + id, "owner-sub", pubJson);
            assertEquals(200, published.statusCode());
            assertTrue(published.body().contains("\"published\":true"));
            assertTrue(published.body().contains("\"graphs\""));
            assertEquals(200, request(client, "GET", pubBase + "/dijkstra-priority-queue", null, null).statusCode());

            // Verify backlink appears on public note detail
            var publicDetail = request(client, "GET", pubBase + "/public", null, null);
            assertEquals(200, publicDetail.statusCode());
            assertTrue(publicDetail.body().contains("dijkstra-priority-queue"));

            // Verify revision history captured previous body & can be restored
            var revs = request(client, "GET", ownerBase + "/" + id + "/revisions", "owner-sub", null);
            assertEquals(200, revs.statusCode());
            assertTrue(revs.body().contains("Use a min-heap keyed by cumulative distance."));
            long revId = Long.parseLong(revs.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));
            var restored = request(client, "POST", ownerBase + "/" + id + "/revisions/" + revId + "/restore", "owner-sub", "{}");
            assertEquals(200, restored.statusCode());
            assertTrue(restored.body().contains("Use a min-heap keyed by cumulative distance."));
            assertTrue(restored.body().contains("\"version\":3"));

            // Stale expectedVersion (simulating second open tab) returns 409 Conflict and records NO extra revision
            var revsBeforeConflict = request(client, "GET", ownerBase + "/" + id + "/revisions", "owner-sub", null).body();
            String staleUpdate = draftJson.replace("\"published\": false", "\"published\": false, \"expectedVersion\": 1");
            assertEquals(409, request(client, "PUT", ownerBase + "/" + id, "owner-sub", staleUpdate).statusCode());

            // Rejected update (duplicate slug "public") rolls back transaction and records NO extra revision
            String dupSlugUpdate = draftJson.replace("\"slug\": \"dijkstra-priority-queue\"", "\"slug\": \"public\"");
            assertEquals(409, request(client, "PUT", ownerBase + "/" + id, "owner-sub", dupSlugUpdate).statusCode());
            var revsAfterConflicts = request(client, "GET", ownerBase + "/" + id + "/revisions", "owner-sub", null).body();
            assertEquals(revsBeforeConflict, revsAfterConflicts, "Failed/conflicting updates must not leave extra revisions");

            // 5. Owner withdraws note -> disappears publicly
            var withdrawn = request(client, "PUT", ownerBase + "/" + id, "owner-sub", draftJson);
            assertEquals(200, withdrawn.statusCode());
            assertEquals(404, request(client, "GET", pubBase + "/dijkstra-priority-queue", null, null).statusCode());

            // 6. Owner deletes note -> 404 everywhere
            assertEquals(204, request(client, "DELETE", ownerBase + "/" + id, "owner-sub", null).statusCode());
            assertEquals(404, request(client, "GET", ownerBase + "/dijkstra-priority-queue", "owner-sub", null).statusCode());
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
