package dev.hrishikesh.hub;

import com.sun.net.httpserver.HttpServer;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

class GitHubTest {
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
    void snapshotCachesResultAndServesStaleCacheOnUpstreamFailure() throws Exception {
        AtomicInteger userCalls = new AtomicInteger();
        AtomicBoolean failUpstream = new AtomicBoolean(false);

        HttpServer fakeGitHub = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        fakeGitHub.createContext("/users/hkbharti", exchange -> {
            String path = exchange.getRequestURI().getPath();
            if (failUpstream.get()) {
                exchange.sendResponseHeaders(503, -1);
                exchange.close();
                return;
            }
            String json;
            if (path.endsWith("/repos")) {
                json = """
                    [
                      {"name":"TheLifeLibrary","language":"Java","stargazers_count":5,"html_url":"https://github.com/hkbharti/TheLifeLibrary","updated_at":"2026-12-14T10:00:00Z"},
                      {"name":"cpu-visualizer","language":"Java","stargazers_count":3,"html_url":"https://github.com/hkbharti/cpu-visualizer","updated_at":"2026-12-10T10:00:00Z"}
                    ]
                    """;
            } else {
                userCalls.incrementAndGet();
                json = """
                    {"public_repos":12,"followers":7,"html_url":"https://github.com/hkbharti"}
                    """;
            }
            byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        fakeGitHub.start();

        try (var pg = EmbeddedPostgres.start();
             var app = SpringApplication.run(
                 new Class<?>[]{HubApplication.class, FakeJwtConfig.class},
                 new String[]{
                     "--server.port=0",
                     "--hub.owner=owner-sub",
                     "--hub.github.username=hkbharti",
                     "--hub.github.api-base=http://127.0.0.1:" + fakeGitHub.getAddress().getPort(),
                     "--spring.datasource.url=" + pg.getJdbcUrl("postgres", "postgres"),
                     "--spring.datasource.username=postgres",
                     "--spring.datasource.password="
                 })) {
            var client = HttpClient.newHttpClient();
            String root = "http://127.0.0.1:" + app.getEnvironment().getProperty("local.server.port");

            // 1. First public GET fetches live snapshot
            var first = client.send(HttpRequest.newBuilder(URI.create(root + "/api/public/github")).GET().build(),
                HttpResponse.BodyHandlers.ofString());
            assertEquals(200, first.statusCode());
            assertTrue(first.body().contains("\"publicRepos\":12"));
            assertTrue(first.body().contains("\"totalStars\":8"));
            assertTrue(first.body().contains("\"status\":\"LIVE\""));
            assertEquals(1, userCalls.get());

            // 2. Second public GET hits cache without calling upstream
            var second = client.send(HttpRequest.newBuilder(URI.create(root + "/api/public/github")).GET().build(),
                HttpResponse.BodyHandlers.ofString());
            assertEquals(200, second.statusCode());
            assertTrue(second.body().contains("\"status\":\"CACHED\""));
            assertEquals(1, userCalls.get());

            // 3. Anonymous & visitor cannot force refresh
            var anonRefresh = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/owner/github/refresh")).POST(HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.ofString());
            assertTrue(anonRefresh.statusCode() == 401 || anonRefresh.statusCode() == 403);

            var visitorRefresh = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/owner/github/refresh"))
                    .header("Authorization", "Bearer visitor-sub")
                    .POST(HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.ofString());
            assertEquals(403, visitorRefresh.statusCode());

            // 4. Owner refresh falls back to stale cache when upstream fails
            failUpstream.set(true);
            var stale = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/owner/github/refresh"))
                    .header("Authorization", "Bearer owner-sub")
                    .POST(HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.ofString());
            assertEquals(200, stale.statusCode());
            assertTrue(stale.body().contains("\"status\":\"STALE_CACHE\""));
            assertTrue(stale.body().contains("\"publicRepos\":12"));
        } finally {
            fakeGitHub.stop(0);
        }
    }
}
