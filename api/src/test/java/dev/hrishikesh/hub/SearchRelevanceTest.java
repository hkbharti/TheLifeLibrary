package dev.hrishikesh.hub;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Verifies search type/tag/date filtering and runs a reproducible 15-query relevance benchmark
 * against live PostgreSQL FTS (tsvector + websearch_to_tsquery) to empirically evaluate
 * lexical retrieval vs. conceptual/paraphrase queries before adopting pgvector semantic search.
 */
class SearchRelevanceTest {
    private static final Pattern TITLE_PATTERN = Pattern.compile("\"title\":\"([^\"]+)\"");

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

    private record EvalQuery(String bucket, String query, String expectedTitleSubstring) {}

    @Test
    void searchFiltersAndRelevanceBenchmarkMeasureLexicalVsParaphraseQuality() throws Exception {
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

            // 1. Verify Type + Tag + Date Range filtering on Owner & Public Search
            String today = LocalDate.now().toString();
            var filteredByTag = request(client, root + "/api/owner/search?type=study&tag=kafka", "owner-sub");
            assertEquals(200, filteredByTag.statusCode());
            assertTrue(filteredByTag.body().contains("Transactional Outbox Pattern"));
            assertFalse(filteredByTag.body().contains("\"type\":\"project\""));

            // Date range in the past (2020) should exclude today's seeded entries
            var pastOnly = request(client, root + "/api/owner/search?type=journal&from=2020-01-01&to=2020-12-31", "owner-sub");
            assertEquals(200, pastOnly.statusCode());
            assertTrue(pastOnly.body().contains("\"total\":0"), "Expected 0 hits in 2020 date window: " + pastOnly.body());

            // Date range covering today should include today's seeded journal entry
            var todayWindow = request(
                client,
                root + "/api/owner/search?type=journal&from=" + LocalDate.now().minusDays(2) + "&to=" + LocalDate.now().plusDays(1),
                "owner-sub"
            );
            assertEquals(200, todayWindow.statusCode());
            assertTrue(todayWindow.body().contains("Daily Engineering & Life Journal"));
            assertTrue(todayWindow.body().contains("\"date\":\"" + today + "\""));

            // Public search respects tag + date filters without exposing private entries
            var publicTagged = request(client, root + "/api/public/search?type=project&tag=java", null);
            assertEquals(200, publicTagged.statusCode());
            assertTrue(publicTagged.body().contains("TheLifeLibrary"));
            assertFalse(publicTagged.body().contains("\"type\":\"study\""));
            assertFalse(publicTagged.body().contains("\"type\":\"journal\""));

            // 2. Representative 15-query relevance benchmark (10 lexical/technical + 5 conceptual/paraphrase)
            List<EvalQuery> queries = List.of(
                // Bucket A: Direct technical / phrase / stemmed queries
                new EvalQuery("lexical", "cpu scheduling round robin", "CPU Scheduling"),
                new EvalQuery("lexical", "lsm tree b-tree storage", "Designing Data-Intensive Applications"),
                new EvalQuery("lexical", "rate limiter token bucket", "Distributed Rate Limiter"),
                new EvalQuery("lexical", "mvcc isolation anomalies", "MVCC"),
                new EvalQuery("lexical", "idempotency retry post", "Idempotency"),
                new EvalQuery("lexical", "virtual threads carrier pinning", "Virtual Threads"),
                new EvalQuery("lexical", "transactional outbox kafka", "Transactional Outbox"),
                new EvalQuery("lexical", "zero downtime flyway migration", "zero-downtime releases"),
                new EvalQuery("lexical", "hashmap concurrenthashmap treeification", "HashMap vs ConcurrentHashMap"),
                new EvalQuery("lexical", "non-root multistage docker", "Production Dockerfiles"),
                // Bucket B: Conceptual / paraphrase / synonym queries (semantic gap probe)
                new EvalQuery("semantic", "prevent duplicate payment charges on flaky mobile network", "Idempotency"),
                new EvalQuery("semantic", "avoid dropping live traffic during schema upgrade", "zero-downtime"),
                new EvalQuery("semantic", "memory pause latency tuning in java runtime", "JVM Memory"),
                new EvalQuery("semantic", "keep database and message broker consistent without two phase commit", "Transactional Outbox"),
                new EvalQuery("semantic", "stop struggling downstream microservice from crashing callers", "Resilience")
            );

            int lexHitAt3 = 0;
            double lexMrr = 0.0;
            int lexTotal = 0;
            int lexZero = 0;

            int semHitAt3 = 0;
            double semMrr = 0.0;
            int semTotal = 0;
            int semZero = 0;

            StringBuilder report = new StringBuilder("\n=== SEARCH RELEVANCE BENCHMARK (PostgreSQL FTS) ===\n");
            for (EvalQuery eq : queries) {
                String encoded = URLEncoder.encode(eq.query(), StandardCharsets.UTF_8);
                var res = request(client, root + "/api/owner/search?q=" + encoded, "owner-sub");
                assertEquals(200, res.statusCode());

                List<String> titles = extractTitles(res.body());
                int rank = -1;
                String needle = eq.expectedTitleSubstring().toLowerCase();
                for (int i = 0; i < titles.size(); i++) {
                    if (titles.get(i).toLowerCase().contains(needle)) {
                        rank = i + 1;
                        break;
                    }
                }
                boolean hit3 = rank > 0 && rank <= 3;
                double rr = rank > 0 ? 1.0 / rank : 0.0;

                if ("lexical".equals(eq.bucket())) {
                    lexTotal++;
                    if (hit3) lexHitAt3++;
                    lexMrr += rr;
                    if (titles.isEmpty()) lexZero++;
                } else {
                    semTotal++;
                    if (hit3) semHitAt3++;
                    semMrr += rr;
                    if (titles.isEmpty()) semZero++;
                }

                report.append(String.format(
                    "[%-8s] rank=%-2d hits=%-2d | q=\"%s\" -> top1=\"%s\"%n",
                    eq.bucket(),
                    rank,
                    titles.size(),
                    eq.query(),
                    titles.isEmpty() ? "(none)" : titles.get(0)
                ));
            }

            report.append(String.format(
                "SUMMARY Lexical : Hit@3=%d/%d (%.0f%%), MRR=%.3f, Zero-Result=%d/%d%n",
                lexHitAt3, lexTotal, (lexHitAt3 * 100.0) / lexTotal, lexMrr / lexTotal, lexZero, lexTotal
            ));
            report.append(String.format(
                "SUMMARY Semantic: Hit@3=%d/%d (%.0f%%), MRR=%.3f, Zero-Result=%d/%d%n",
                semHitAt3, semTotal, (semHitAt3 * 100.0) / semTotal, semMrr / semTotal, semZero, semTotal
            ));
            System.out.println(report);

            // Assert strong baseline quality on lexical/technical queries (current PostgreSQL FTS must stay >= 90% Hit@3)
            assertTrue(lexHitAt3 >= 9, "Expected >= 9/10 Hit@3 on technical lexical queries, got " + lexHitAt3 + report);

            // 3. Verify Gzip HTTP response compression on JSON payloads > 1KB
            var gzipReq = HttpRequest.newBuilder(URI.create(root + "/api/owner/study"))
                .header("Authorization", "Bearer owner-sub")
                .header("Accept-Encoding", "gzip")
                .GET()
                .build();
            var gzipRes = client.send(gzipReq, HttpResponse.BodyHandlers.ofByteArray());
            assertEquals(200, gzipRes.statusCode());
            assertEquals("gzip", gzipRes.headers().firstValue("Content-Encoding").orElse(""),
                "Expected Content-Encoding: gzip when server.compression.enabled=true");
        }
    }

    private static List<String> extractTitles(String json) {
        List<String> out = new ArrayList<>();
        Matcher m = TITLE_PATTERN.matcher(json);
        while (m.find()) {
            out.add(m.group(1));
        }
        return out;
    }

    private HttpResponse<String> request(HttpClient client, String url, String bearer) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create(url)).GET();
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }
}
