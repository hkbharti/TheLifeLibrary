package dev.hrishikesh.hub;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicReference;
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
                     "--hub.hard-reset-password=test-reset-secret",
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
            // V22 & V23 completed self-help books & structured overview sections are seeded and returned
            assertTrue(pubBooks.body().contains("Eat That Frog!"));
            assertTrue(pubBooks.body().contains("The Miracle Morning"));
            assertTrue(pubBooks.body().contains("The Millionaire Fastlane"));
            assertTrue(pubBooks.body().contains("Atomic Habits"));
            assertTrue(pubBooks.body().contains("Surrounded by Idiots"));
            assertTrue(pubBooks.body().contains("The Courage to Be Disliked"));
            assertTrue(pubBooks.body().contains("Power of Ignored Skills"));
            assertTrue(pubBooks.body().contains("importantQuotes"));
            assertTrue(pubBooks.body().contains("lifeImplementation"));
            assertTrue(pubBooks.body().contains("keyVocabulary"));
            assertTrue(pubBooks.body().contains("Life S.A.V.E.R.S."));
            assertTrue(pubBooks.body().contains("C.E.N.T.S. Commandments"));
            assertTrue(pubBooks.body().contains("Plateau of Latent Potential"));
            assertTrue(pubBooks.body().contains("DISA / DISC Four-Color Model"));
            assertTrue(pubBooks.body().contains("Separation of Tasks"));
            assertTrue(pubBooks.body().contains("Second-Order Thinking"));

            var ownerBooks = request(client, "GET", root + "/api/owner/books", "owner-sub", null);
            assertEquals(200, ownerBooks.statusCode());
            assertTrue(ownerBooks.body().contains("LSM-Trees vs B-Trees"));
            assertTrue(ownerBooks.body().contains("Ch. 21 — Single Handle Every Task"));
            assertTrue(ownerBooks.body().contains("Ch. 20 — The Downside of Creating Good Habits"));
            // Verify strict sequential chapter ordering (Ch. 1 -> Ch. 2 -> ... -> Ch. N)
            int ch1Idx = ownerBooks.body().indexOf("Ch. 1 — Set the Table");
            int ch2Idx = ownerBooks.body().indexOf("Ch. 2 — Plan Every Day in Advance");
            int ch21Idx = ownerBooks.body().indexOf("Ch. 21 — Single Handle Every Task");
            assertTrue(ch1Idx > 0 && ch2Idx > ch1Idx && ch21Idx > ch2Idx,
                "Expected Eat That Frog chapters in strict sequential order");
            int night1Idx = ownerBooks.body().indexOf("Night 1 — Deny Trauma");
            int night5Idx = ownerBooks.body().indexOf("Night 5 — To Live in Earnest");
            assertTrue(night1Idx > 0 && night5Idx > night1Idx,
                "Expected The Courage to Be Disliked chapters in strict sequential order");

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

            // Deleting the completing session atomically rolls back currentPage, reopens status, and clears completedAt
            long completingSessionId = Long.parseLong(
                loggedRead.body().replaceFirst(".*\"sessions\":\\[\\{\"id\":(\\d+).*", "$1")
            );
            var afterDeleteSession = request(client, "DELETE",
                root + "/api/owner/books/" + bookDbId + "/sessions/" + completingSessionId, "owner-sub", null);
            assertEquals(200, afterDeleteSession.statusCode());
            assertTrue(afterDeleteSession.body().contains("\"currentPage\":50"));
            assertTrue(afterDeleteSession.body().contains("\"status\":\"Reading\""));
            assertTrue(afterDeleteSession.body().contains("\"completedAt\":null"));

            // Simultaneous concurrent reading session saves serialize cleanly with zero lost updates
            var pool = Executors.newFixedThreadPool(2);
            try {
                var gate = new CountDownLatch(1);
                Future<HttpResponse<String>> f1 = pool.submit(() -> {
                    gate.await();
                    return request(client, "POST", root + "/api/owner/books/" + bookDbId + "/sessions", "owner-sub",
                        "{\"sessionDate\":\"2026-12-14\",\"pagesRead\":30,\"minutes\":20,\"note\":\"Concurrent A\"}");
                });
                Future<HttpResponse<String>> f2 = pool.submit(() -> {
                    gate.await();
                    return request(client, "POST", root + "/api/owner/books/" + bookDbId + "/sessions", "owner-sub",
                        "{\"sessionDate\":\"2026-12-14\",\"pagesRead\":40,\"minutes\":25,\"note\":\"Concurrent B\"}");
                });
                gate.countDown();
                assertEquals(201, f1.get().statusCode());
                assertEquals(201, f2.get().statusCode());
            } finally {
                pool.shutdownNow();
            }
            var afterConcurrent = request(client, "GET", root + "/api/owner/books", "owner-sub", null);
            assertEquals(200, afterConcurrent.statusCode());
            assertTrue(afterConcurrent.body().contains("\"currentPage\":120"),
                "Expected 50 + 30 + 40 = 120 pages after concurrent saves");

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

            // 6. Future-dated sessions & skipped days do not inflate weekly sum or current streak
            var futureHabit = request(client, "POST", root + "/api/owner/habits", "owner-sub", """
                { "name": "Time Window Check", "category": "DSA", "weeklyTargetMins": 120, "icon": "code-2" }
                """);
            assertEquals(201, futureHabit.statusCode());
            long windowHabitId = Long.parseLong(futureHabit.body().replaceFirst(".*\"dbId\":(\\d+).*", "$1"));

            // Log 3 days ago (skipped day gap -> streak must be 0, but inside 7-day window -> weeklyActualMins = 40)
            var skippedDay = request(client, "POST", root + "/api/owner/habits/" + windowHabitId + "/sessions", "owner-sub",
                "{\"minutes\":40,\"note\":\"3 days ago\",\"sessionDate\":\"" + today.minusDays(3) + "\"}");
            assertEquals(201, skippedDay.statusCode());
            assertTrue(skippedDay.body().contains("\"streak\":0"));
            assertTrue(skippedDay.body().contains("\"weeklyActualMins\":40"));

            // Log a future-dated session (+2 days) -> must NOT count toward weeklyActualMins or streak
            var futureLog = request(client, "POST", root + "/api/owner/habits/" + windowHabitId + "/sessions", "owner-sub",
                "{\"minutes\":90,\"note\":\"Future plan\",\"sessionDate\":\"" + today.plusDays(2) + "\"}");
            assertEquals(201, futureLog.statusCode());
            assertTrue(futureLog.body().contains("\"streak\":0"));
            assertTrue(futureLog.body().contains("\"weeklyActualMins\":40"));

            assertEquals(204, request(client, "DELETE", root + "/api/owner/habits/" + windowHabitId, "owner-sub", null).statusCode());

            // 7. Password-protected Hard Reset All clears every session, streak, and heatmap entry
            int anonHardResetStatus = request(client, "POST", root + "/api/owner/habits/hard-reset", null, "{\"password\":\"test-reset-secret\"}").statusCode();
            assertTrue(anonHardResetStatus == 401 || anonHardResetStatus == 403, "Expected 401/403 for anonymous POST, got " + anonHardResetStatus);
            assertEquals(403, request(client, "POST", root + "/api/owner/habits/hard-reset", "visitor-sub", "{\"password\":\"test-reset-secret\"}").statusCode());
            assertEquals(403, request(client, "POST", root + "/api/owner/habits/hard-reset", "owner-sub", "{\"password\":\"wrong-pass\"}").statusCode());

            var hardReset = request(client, "POST", root + "/api/owner/habits/hard-reset", "owner-sub",
                "{\"password\":\"test-reset-secret\",\"deleteTracks\":false}");
            assertEquals(200, hardReset.statusCode());
            assertTrue(hardReset.body().contains("\"deletedTracks\":0"));

            var afterHardReset = request(client, "GET", root + "/api/owner/habits", "owner-sub", null);
            assertEquals(200, afterHardReset.statusCode());
            assertFalse(afterHardReset.body().contains("\"loggedToday\":true"));
            assertTrue(afterHardReset.body().contains("\"streak\":0"));
        }
    }

    @Test
    void habitMetricsDeriveAtReadTimeAcrossMidnightRollover() throws Exception {
        var currentInstant = new AtomicReference<>(Instant.parse("2026-12-15T18:20:00Z")); // 23:50 IST on Dec 15
        Clock mutableClock = new Clock() {
            @Override public ZoneId getZone() { return ZoneId.of("Asia/Kolkata"); }
            @Override public Clock withZone(ZoneId zone) { return this; }
            @Override public Instant instant() { return currentInstant.get(); }
        };

        try (var pg = EmbeddedPostgres.start();
             var app = SpringApplication.run(
                 new Class<?>[]{HubApplication.class, FakeJwtConfig.class},
                 new String[]{
                     "--server.port=0",
                     "--hub.owner=owner-sub",
                     "--hub.timezone=Asia/Kolkata",
                     "--spring.datasource.url=" + pg.getJdbcUrl("postgres", "postgres"),
                     "--spring.datasource.username=postgres",
                     "--spring.datasource.password="
                 })) {
            // Verify timezone-aware read derivation using a dedicated HabitController instance with mutableClock
            var jdbc = app.getBean(org.springframework.jdbc.core.simple.JdbcClient.class);
            var controller = new dev.hrishikesh.hub.showcase.HabitController(
                jdbc,
                new org.springframework.beans.factory.ObjectProvider<>() {
                    @Override public Clock getObject(Object... args) { return mutableClock; }
                    @Override public Clock getIfAvailable() { return mutableClock; }
                    @Override public Clock getIfUnique() { return mutableClock; }
                    @Override public Clock getObject() { return mutableClock; }
                },
                "Asia/Kolkata"
            );

            var created = controller.create(new dev.hrishikesh.hub.showcase.HabitController.HabitRequest(
                null, "Midnight Rollover Test", "DSA", "duration", "mins", false, 180, "#6366F1", "code-2"
            ));
            controller.logSession(created.dbId(),
                new dev.hrishikesh.hub.showcase.HabitController.SessionRequest(45, "Late night session", null, "", "done"));

            // At 23:50 IST Dec 15: streak = 1, loggedToday = true, weekly = 45
            var dec15 = controller.listOwner().stream().filter(h -> h.dbId() == created.dbId()).findFirst().orElseThrow();
            assertEquals(1, dec15.streak());
            assertTrue(dec15.loggedToday());
            assertEquals(45, dec15.weeklyActualMins());

            // Advance past midnight to 00:10 IST Dec 16: still streak = 1 (yesterday counts), loggedToday = false
            currentInstant.set(Instant.parse("2026-12-15T18:40:00Z"));
            var dec16 = controller.listOwner().stream().filter(h -> h.dbId() == created.dbId()).findFirst().orElseThrow();
            assertEquals(1, dec16.streak());
            assertFalse(dec16.loggedToday());
            assertEquals(45, dec16.weeklyActualMins());

            // Advance 2 more days to Dec 18 without writing: streak derives as 0 on read!
            currentInstant.set(Instant.parse("2026-12-18T06:00:00Z"));
            var dec18 = controller.listOwner().stream().filter(h -> h.dbId() == created.dbId()).findFirst().orElseThrow();
            assertEquals(0, dec18.streak());
            assertFalse(dec18.loggedToday());
            assertEquals(45, dec18.weeklyActualMins());

            // Advance 8 days to Dec 24: Dec 15 session rolls out of the 7-day window -> weeklyActualMins = 0!
            currentInstant.set(Instant.parse("2026-12-24T06:00:00Z"));
            var dec24 = controller.listOwner().stream().filter(h -> h.dbId() == created.dbId()).findFirst().orElseThrow();
            assertEquals(0, dec24.weeklyActualMins());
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
