package dev.hrishikesh.hub;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

class JournalAndStudyTest {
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
    void journalAndStudyHubAreOwnerOnlyWithSeededTopicsAndFullCrud() throws Exception {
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

            // 1. Strict Owner-Only RBAC: anonymous -> 401, visitor -> 403
            assertEquals(401, request(client, "GET", root + "/api/owner/journal", null, null).statusCode());
            assertEquals(403, request(client, "GET", root + "/api/owner/journal", "visitor-sub", null).statusCode());
            assertEquals(401, request(client, "GET", root + "/api/owner/study", null, null).statusCode());
            assertEquals(403, request(client, "GET", root + "/api/owner/study", "visitor-sub", null).statusCode());

            // 2. Owner sees all 6 seeded Study Hub topics
            var seededStudy = request(client, "GET", root + "/api/owner/study", "owner-sub", null);
            assertEquals(200, seededStudy.statusCode());
            assertTrue(seededStudy.body().contains("System Design"));
            assertTrue(seededStudy.body().contains("REST API"));
            assertTrue(seededStudy.body().contains("SQL & Databases"));
            assertTrue(seededStudy.body().contains("Java & Spring Boot"));
            assertTrue(seededStudy.body().contains("Microservices & Kafka"));
            assertTrue(seededStudy.body().contains("Docker & CI/CD"));
            assertTrue(seededStudy.body().contains("Design a Distributed Rate Limiter"));
            assertTrue(seededStudy.body().contains("Transactional Outbox Pattern"));
            assertTrue(seededStudy.body().contains("Expand-and-Contract"));

            // 3. Owner creates, updates, and deletes a custom topic study note
            String newStudyJson = """
                {
                  "topic": "Java Concurrency",
                  "kind": "interview",
                  "title": "Virtual Threads vs Platform Threads in Java 21",
                  "summary": "Why virtual threads scale blocking I/O without thread-pool starvation.",
                  "content": "Virtual threads are mounted onto carrier platform threads and unmount on blocking I/O.",
                  "difficulty": "Intermediate",
                  "status": "To Revise",
                  "tags": ["java21", "loom", "concurrency"]
                }
                """;
            var createdStudy = request(client, "POST", root + "/api/owner/study", "owner-sub", newStudyJson);
            assertEquals(201, createdStudy.statusCode());
            long studyId = Long.parseLong(createdStudy.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));

            var updatedStudy = request(client, "PUT", root + "/api/owner/study/" + studyId, "owner-sub",
                newStudyJson.replace("To Revise", "Mastered"));
            assertEquals(200, updatedStudy.statusCode());
            assertTrue(updatedStudy.body().contains("\"status\":\"Mastered\""));

            // Spaced-repetition review ratings update interval, status, reviewCount, and nextReviewDate
            var reviewGood = request(client, "POST", root + "/api/owner/study/" + studyId + "/review", "owner-sub", "{\"rating\":\"good\"}");
            assertEquals(200, reviewGood.statusCode());
            assertTrue(reviewGood.body().contains("\"reviewCount\":1"));
            assertTrue(reviewGood.body().contains("\"reviewIntervalDays\":3"));
            var reviewEasy = request(client, "POST", root + "/api/owner/study/" + studyId + "/review", "owner-sub", "{\"rating\":\"easy\"}");
            assertEquals(200, reviewEasy.statusCode());
            assertTrue(reviewEasy.body().contains("\"reviewCount\":2"));
            assertTrue(reviewEasy.body().contains("\"status\":\"Mastered\""));
            assertTrue(reviewEasy.body().contains("\"reviewIntervalDays\":9"));

            assertEquals(204, request(client, "DELETE", root + "/api/owner/study/" + studyId, "owner-sub", null).statusCode());

            // 4. Owner lists seeded journal, creates, updates, and deletes a daily journal entry
            var seededJournal = request(client, "GET", root + "/api/owner/journal", "owner-sub", null);
            assertEquals(200, seededJournal.statusCode());
            assertTrue(seededJournal.body().contains("Daily Engineering & Life Journal"));

            String newJournalJson = """
                {
                  "entryDate": "2026-12-19",
                  "title": "Studied Distributed Caching & Rate Limiting",
                  "mood": "Deep Focus",
                  "category": "Learning",
                  "highlights": "Mastered Redis Lua atomicity and SQL composite index rules",
                  "body": "Practiced back-of-the-envelope QPS calculations and reviewed MVCC isolation levels.",
                  "nextFocus": "Mock System Design interview on URL shortener",
                  "tags": ["system-design", "sql"]
                }
                """;
            var createdJournal = request(client, "POST", root + "/api/owner/journal", "owner-sub", newJournalJson);
            assertEquals(201, createdJournal.statusCode());
            long journalId = Long.parseLong(createdJournal.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));

            var updatedJournal = request(client, "PUT", root + "/api/owner/journal/" + journalId, "owner-sub",
                newJournalJson.replace("Deep Focus", "Energized"));
            assertEquals(200, updatedJournal.statusCode());
            assertTrue(updatedJournal.body().contains("\"mood\":\"Energized\""));
            assertEquals(204, request(client, "DELETE", root + "/api/owner/journal/" + journalId, "owner-sub", null).statusCode());

            // 5. Full Owner-only JSON backup export
            assertEquals(401, request(client, "GET", root + "/api/owner/export", null, null).statusCode());
            assertEquals(403, request(client, "GET", root + "/api/owner/export", "visitor-sub", null).statusCode());

            var exportRes = request(client, "GET", root + "/api/owner/export", "owner-sub", null);
            assertEquals(200, exportRes.statusCode());
            String disposition = exportRes.headers().firstValue("Content-Disposition").orElse("");
            assertTrue(disposition.contains("attachment") && disposition.contains("thelifelibrary-backup-"),
                "Expected attachment filename header, got: " + disposition);
            assertTrue(exportRes.headers().firstValue("Cache-Control").orElse("").contains("no-store"));
            assertTrue(exportRes.body().contains("\"schemaVersion\":\"1.0\""));
            assertTrue(exportRes.body().contains("\"projects\":["));
            assertTrue(exportRes.body().contains("\"vaultNotes\":["));
            assertTrue(exportRes.body().contains("\"studyNotes\":["));
            assertTrue(exportRes.body().contains("\"books\":["));
            assertTrue(exportRes.body().contains("\"habits\":["));
            assertTrue(exportRes.body().contains("\"journalEntries\":["));

            // 6. Owner Weekly Review aggregates reading, habits, vault notes, and study/journal
            assertEquals(401, request(client, "GET", root + "/api/owner/weekly-review", null, null).statusCode());
            assertEquals(403, request(client, "GET", root + "/api/owner/weekly-review", "visitor-sub", null).statusCode());

            var reviewRes = request(client, "GET", root + "/api/owner/weekly-review?days=7", "owner-sub", null);
            assertEquals(200, reviewRes.statusCode());
            assertTrue(reviewRes.body().contains("\"reading\":{"));
            assertTrue(reviewRes.body().contains("\"habits\":{"));
            assertTrue(reviewRes.body().contains("\"averageGoalCompletionPct\":"));
            assertTrue(reviewRes.body().contains("\"vault\":{"));
            assertTrue(reviewRes.body().contains("\"publishedInWindowCount\":"));
            assertTrue(reviewRes.body().contains("\"studyAndJournal\":{"));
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
