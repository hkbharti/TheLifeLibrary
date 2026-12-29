package dev.hrishikesh.hub;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;

import static org.junit.jupiter.api.Assertions.*;

class ObservabilityAndLabsTest {

    @Test
    void telemetryCorrelationHeadersRfc7807AndRateLimitLabWorkEndToEnd() throws Exception {
        try (var pg = EmbeddedPostgres.start();
             var app = SpringApplication.run(
                 new Class<?>[]{HubApplication.class},
                 new String[]{
                     "--server.port=0",
                     "--hub.owner=owner-sub",
                     "--spring.datasource.url=" + pg.getJdbcUrl("postgres", "postgres"),
                     "--spring.datasource.username=postgres",
                     "--spring.datasource.password="
                 })) {
            var client = HttpClient.newHttpClient();
            String root = "http://127.0.0.1:" + app.getEnvironment().getProperty("local.server.port");

            // 1. Telemetry returns live runtime, PostgreSQL ping, Flyway V23+, and standard headers
            var telemetryReq = HttpRequest.newBuilder(URI.create(root + "/api/public/telemetry"))
                .header("X-Request-Id", "trace-demo-001")
                .GET()
                .build();
            var telemetry = client.send(telemetryReq, HttpResponse.BodyHandlers.ofString());
            assertEquals(200, telemetry.statusCode());
            assertEquals("trace-demo-001", telemetry.headers().firstValue("X-Request-Id").orElse(""));
            assertTrue(telemetry.headers().firstValue("X-RateLimit-Limit").isPresent());
            assertTrue(telemetry.headers().firstValue("X-RateLimit-Remaining").isPresent());
            assertTrue(telemetry.body().contains("\"status\":\"UP\""));
            assertTrue(telemetry.body().contains("\"engine\":\"PostgreSQL"));
            assertTrue(telemetry.body().contains("\"latestMigration\":\"V26\""));
            assertTrue(telemetry.body().contains("\"errorFormat\":\"RFC 7807 ProblemDetail\""));

            // 2. Unknown project returns standardized RFC 7807 ProblemDetail + generated X-Request-Id
            var notFound = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/public/projects/does-not-exist-xyz")).GET().build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(404, notFound.statusCode());
            assertTrue(notFound.headers().firstValue("X-Request-Id").orElse("").startsWith("req-"));
            assertTrue(notFound.headers().firstValue("Content-Type").orElse("").contains("application/problem+json"));
            assertTrue(notFound.body().contains("\"status\":404"));
            assertTrue(notFound.body().contains("\"requestId\":\"req-"));

            // 3. Interactive Rate Limiter Lab enforces live Token Bucket (capacity 3 -> 3x 200 OK, 4th -> 429)
            String body = "{\"bucketKey\":\"junit-bucket\",\"capacity\":3,\"refillPerSecond\":0.1}";
            for (int i = 0; i < 3; i++) {
                var okRes = client.send(
                    HttpRequest.newBuilder(URI.create(root + "/api/public/labs/rate-limit"))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(body))
                        .build(),
                    HttpResponse.BodyHandlers.ofString()
                );
                assertEquals(200, okRes.statusCode(), "Expected 200 on token " + (i + 1));
                assertTrue(okRes.body().contains("\"allowed\":true"));
            }

            var rejected = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/public/labs/rate-limit"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(429, rejected.statusCode());
            assertTrue(rejected.headers().firstValue("Retry-After").isPresent());
            assertTrue(rejected.headers().firstValue("Content-Type").orElse("").contains("application/problem+json"));
            assertTrue(rejected.body().contains("\"allowed\":false"));

            // 4. Resetting the demo bucket restores full capacity
            var reset = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/public/labs/rate-limit/reset"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(200, reset.statusCode());
            assertTrue(reset.body().contains("\"reset\":true"));

            var afterReset = client.send(
                HttpRequest.newBuilder(URI.create(root + "/api/public/labs/rate-limit"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(200, afterReset.statusCode());
        }
    }
}
