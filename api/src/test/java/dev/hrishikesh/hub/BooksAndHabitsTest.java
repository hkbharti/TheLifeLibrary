package dev.hrishikesh.hub;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

class BooksAndHabitsTest {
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
    void booksAndHabitsSupportOwnerCrudAndHidePrivateDetailsFromPublic() throws Exception {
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

            // 1. Seeded public books hide chapter notes; owner sees them
            var pubBooks = request(client, "GET", root + "/api/public/books", null, null);
            assertEquals(200, pubBooks.statusCode());
            assertTrue(pubBooks.body().contains("Designing Data-Intensive Applications"));
            assertFalse(pubBooks.body().contains("LSM-Trees vs B-Trees"));

            var ownerBooks = request(client, "GET", root + "/api/owner/books", "owner-sub", null);
            assertEquals(200, ownerBooks.statusCode());
            assertTrue(ownerBooks.body().contains("LSM-Trees vs B-Trees"));

            // 2. Visitor cannot create books or habits
            String newBookJson = """
                {
                  "title": "System Design Interview",
                  "author": "Alex Xu",
                  "category": "System Design",
                  "status": "Reading",
                  "currentPage": 50,
                  "totalPages": 320,
                  "rating": 5,
                  "accentColor": "#10B981",
                  "publicTakeaway": "Clear back-of-the-envelope capacity estimates.",
                  "quote": ""
                }
                """;
            assertEquals(403, request(client, "POST", root + "/api/owner/books", "visitor-sub", newBookJson).statusCode());

            // 3. Owner creates a new book, adds a chapter, deletes it
            var createdBook = request(client, "POST", root + "/api/owner/books", "owner-sub", newBookJson);
            assertEquals(201, createdBook.statusCode());
            long bookDbId = Long.parseLong(createdBook.body().replaceFirst(".*\"dbId\":(\\d+).*", "$1"));

            var addedChapter = request(client, "POST", root + "/api/owner/books/" + bookDbId + "/chapters", "owner-sub",
                "{\"title\":\"Ch. 4 — Rate Limiter\",\"summary\":\"Token bucket and sliding window logs.\"}");
            assertEquals(201, addedChapter.statusCode());
            long chapterId = Long.parseLong(addedChapter.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));

            var updatedChapter = request(client, "PUT", root + "/api/owner/books/" + bookDbId + "/chapters/" + chapterId, "owner-sub",
                "{\"title\":\"Ch. 4 — Distributed Rate Limiter\",\"summary\":\"Token bucket + Redis Lua atomic counters.\",\"linkedNoteSlug\":\"merge-intervals\",\"linkedProjectSlug\":\"thelifelibrary\"}");
            assertEquals(200, updatedChapter.statusCode());
            assertTrue(updatedChapter.body().contains("Distributed Rate Limiter"));
            assertTrue(updatedChapter.body().contains("\"linkedNoteSlug\":\"merge-intervals\""));
            assertTrue(updatedChapter.body().contains("\"linkedProjectSlug\":\"thelifelibrary\""));

            // Log a dated reading session that finishes the book and sets completedAt
            var loggedRead = request(client, "POST", root + "/api/owner/books/" + bookDbId + "/sessions", "owner-sub",
                "{\"sessionDate\":\"2026-12-14\",\"pagesRead\":270,\"minutes\":90,\"note\":\"Finished final chapters\"}");
            assertEquals(201, loggedRead.statusCode());
            assertTrue(loggedRead.body().contains("\"status\":\"Completed\""));
            assertTrue(loggedRead.body().contains("\"completedAt\":\"2026-12-14\""));
            assertTrue(loggedRead.body().contains("Finished final chapters"));

            assertEquals(204, request(client, "DELETE", root + "/api/owner/books/" + bookDbId + "/chapters/" + chapterId, "owner-sub", null).statusCode());
            assertEquals(204, request(client, "DELETE", root + "/api/owner/books/" + bookDbId, "owner-sub", null).statusCode());

            // 4. Seeded public habits hide lastSession journal; owner creates habit & logs session
            var pubHabits = request(client, "GET", root + "/api/public/habits", null, null);
            assertEquals(200, pubHabits.statusCode());
            assertFalse(pubHabits.body().contains("5km evening tempo run"));

            String newHabitJson = """
                {
                  "name": "Morning Chess Tactics",
                  "category": "Hobbies",
                  "weeklyTargetMins": 150,
                  "accentColor": "#F59E0B",
                  "icon": "dumbbell"
                }
                """;
            var createdHabit = request(client, "POST", root + "/api/owner/habits", "owner-sub", newHabitJson);
            assertEquals(201, createdHabit.statusCode());
            long habitDbId = Long.parseLong(createdHabit.body().replaceFirst(".*\"dbId\":(\\d+).*", "$1"));

            var logged = request(client, "POST", root + "/api/owner/habits/" + habitDbId + "/sessions", "owner-sub",
                "{\"minutes\":45,\"note\":\"Solved 20 endgame puzzles\"}");
            assertEquals(201, logged.statusCode());
            assertTrue(logged.body().contains("\"weeklyActualMins\":45"));
            assertTrue(logged.body().contains("\"streak\":1"));

            // Logging a second session on the same day sums minutes without inflating streak
            var loggedAgainToday = request(client, "POST", root + "/api/owner/habits/" + habitDbId + "/sessions", "owner-sub",
                "{\"minutes\":30,\"note\":\"Evening blitz games\"}");
            assertEquals(201, loggedAgainToday.statusCode());
            assertTrue(loggedAgainToday.body().contains("\"weeklyActualMins\":75"));
            assertTrue(loggedAgainToday.body().contains("\"streak\":1"));

            // Logging a session for yesterday produces a true 2-day consecutive streak
            LocalDate today = LocalDate.now();
            LocalDate yesterday = today.minusDays(1);
            var loggedYesterday = request(client, "POST", root + "/api/owner/habits/" + habitDbId + "/sessions", "owner-sub",
                "{\"minutes\":25,\"note\":\"Yesterday study\",\"sessionDate\":\"" + yesterday + "\"}");
            assertEquals(201, loggedYesterday.statusCode());
            assertTrue(loggedYesterday.body().contains("\"weeklyActualMins\":100"));
            assertTrue(loggedYesterday.body().contains("\"streak\":2"));

            // Public heatmap reflects real PostgreSQL session minutes by day
            var heatmap = request(client, "GET", root + "/api/public/habits/heatmap", null, null);
            assertEquals(200, heatmap.statusCode());
            assertTrue(heatmap.body().contains("\"date\":\"" + today + "\",\"dsa\":0,\"reading\":0,\"hobbies\":75"));
            assertTrue(heatmap.body().contains("\"date\":\"" + yesterday + "\",\"dsa\":0,\"reading\":0,\"hobbies\":25"));

            // Owner can list, edit (backdate/correct), and delete habit sessions
            var sessions = request(client, "GET", root + "/api/owner/habits/" + habitDbId + "/sessions", "owner-sub", null);
            assertEquals(200, sessions.statusCode());
            assertTrue(sessions.body().contains("Yesterday study"));
            long firstSessionId = Long.parseLong(sessions.body().replaceFirst(".*?\"id\":(\\d+).*", "$1"));
            var editedSession = request(client, "PUT", root + "/api/owner/habits/" + habitDbId + "/sessions/" + firstSessionId, "owner-sub",
                "{\"minutes\":60,\"note\":\"Corrected duration\",\"sessionDate\":\"" + today + "\"}");
            assertEquals(200, editedSession.statusCode());
            assertTrue(editedSession.body().contains("\"longestStreak\":2"));

            var deletedSession = request(client, "DELETE", root + "/api/owner/habits/" + habitDbId + "/sessions/" + firstSessionId, "owner-sub", null);
            assertEquals(200, deletedSession.statusCode());

            assertEquals(204, request(client, "DELETE", root + "/api/owner/habits/" + habitDbId, "owner-sub", null).statusCode());

            // 5. Flexible quit + private habit ("Stop Smoking"): hidden from public, supports clean days + slips
            String quitHabitJson = """
                {
                  "name": "Stop Smoking",
                  "category": "Health & Quit",
                  "trackingType": "quit",
                  "unitLabel": "days",
                  "isPrivate": true,
                  "weeklyTargetMins": 7,
                  "accentColor": "#10B981",
                  "icon": "shield"
                }
                """;
            var createdQuit = request(client, "POST", root + "/api/owner/habits", "owner-sub", quitHabitJson);
            assertEquals(201, createdQuit.statusCode());
            assertTrue(createdQuit.body().contains("\"trackingType\":\"quit\""));
            assertTrue(createdQuit.body().contains("\"isPrivate\":true"));
            long quitId = Long.parseLong(createdQuit.body().replaceFirst(".*\"dbId\":(\\d+).*", "$1"));

            // Must NOT leak into public habits list
            var pubAfterQuit = request(client, "GET", root + "/api/public/habits", null, null);
            assertEquals(200, pubAfterQuit.statusCode());
            assertFalse(pubAfterQuit.body().contains("Stop Smoking"));

            // Log clean yesterday + clean today
            var cleanYesterday = request(client, "POST", root + "/api/owner/habits/" + quitId + "/sessions", "owner-sub",
                "{\"sessionDate\":\"" + yesterday + "\",\"note\":\"Zero cravings\",\"mood\":\"Strong\",\"status\":\"done\"}");
            assertEquals(201, cleanYesterday.statusCode());
            var cleanToday = request(client, "POST", root + "/api/owner/habits/" + quitId + "/sessions", "owner-sub",
                "{\"sessionDate\":\"" + today + "\",\"note\":\"Stayed smoke-free\",\"mood\":\"Strong\",\"status\":\"done\"}");
            assertEquals(201, cleanToday.statusCode());
            assertTrue(cleanToday.body().contains("\"streak\":2"));
            assertTrue(cleanToday.body().contains("\"loggedToday\":true"));

            // Log a slip today -> current streak resets to 0 cleanly
            var slipToday = request(client, "POST", root + "/api/owner/habits/" + quitId + "/sessions", "owner-sub",
                "{\"sessionDate\":\"" + today + "\",\"minutes\":0,\"note\":\"Stress trigger after meeting\",\"mood\":\"Tough\",\"status\":\"slip\"}");
            assertEquals(201, slipToday.statusCode());
            assertTrue(slipToday.body().contains("\"loggedToday\":false"));
            assertTrue(slipToday.body().contains("\"streak\":0"));

            // Reset habit completely -> streak and weekly actual reset to 0
            var resetAll = request(client, "POST", root + "/api/owner/habits/" + quitId + "/reset", "owner-sub",
                "{\"mode\":\"all\"}");
            assertEquals(200, resetAll.statusCode());
            assertTrue(resetAll.body().contains("\"streak\":0"));
            assertTrue(resetAll.body().contains("\"longestStreak\":0"));

            assertEquals(204, request(client, "DELETE", root + "/api/owner/habits/" + quitId, "owner-sub", null).statusCode());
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
