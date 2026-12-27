package dev.hrishikesh.hub.showcase;

import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import dev.hrishikesh.hub.observability.RequestCorrelationFilter;
import java.lang.management.ManagementFactory;
import java.net.URI;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import javax.sql.DataSource;
import org.slf4j.MDC;
import org.springframework.boot.SpringBootVersion;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/**
 * Sanitized public production telemetry & interactive live backend engineering labs
 * (e.g., server-backed Token Bucket rate limiter for recruiter demos).
 */
@RestController
public class TelemetryAndLabsController {
    private static final int MAX_DEMO_BUCKETS = 1000;

    private final JdbcClient jdbc;
    private final DataSource dataSource;
    private final ConcurrentHashMap<String, DemoBucket> demoBuckets = new ConcurrentHashMap<>();

    public TelemetryAndLabsController(JdbcClient jdbc, DataSource dataSource) {
        this.jdbc = jdbc;
        this.dataSource = dataSource;
    }

    public record RuntimeStats(
        String javaVersion,
        String springBootVersion,
        long uptimeSeconds,
        long heapUsedMb,
        long heapMaxMb,
        int availableProcessors
    ) {}

    public record DatabaseStats(
        String status,
        String engine,
        double pingMs,
        int flywayMigrations,
        String latestMigration,
        int hikariActive,
        int hikariIdle,
        int hikariMax
    ) {}

    public record InventoryStats(
        int publishedProjects,
        int publishedNotes,
        int totalBooks,
        int completedBooks,
        int bookChapters,
        int publicHabits
    ) {}

    public record SecurityStats(
        String authMode,
        boolean csrfEnabled,
        String ownerRbacGate,
        String errorFormat
    ) {}

    public record TelemetryResponse(
        String status,
        String timestamp,
        String requestId,
        RuntimeStats runtime,
        DatabaseStats database,
        InventoryStats inventory,
        SecurityStats security
    ) {}

    public record RateLimitLabRequest(
        String bucketKey,
        Integer capacity,
        Double refillPerSecond
    ) {}

    public record RateLimitLabResponse(
        boolean allowed,
        String bucketKey,
        int capacity,
        double refillPerSecond,
        double remainingTokens,
        long retryAfterMs,
        long totalAllowed,
        long totalRejected,
        String requestId,
        String serverTimestamp
    ) {}

    private static final class DemoBucket {
        int capacity;
        double refillPerSecond;
        double tokens;
        long lastRefillNanos;
        long totalAllowed;
        long totalRejected;

        DemoBucket(int capacity, double refillPerSecond, long nowNanos) {
            this.capacity = capacity;
            this.refillPerSecond = refillPerSecond;
            this.tokens = capacity;
            this.lastRefillNanos = nowNanos;
        }

        synchronized DemoOutcome hit(int reqCapacity, double reqRefill, long nowNanos) {
            if (this.capacity != reqCapacity || Math.abs(this.refillPerSecond - reqRefill) > 0.001) {
                this.capacity = reqCapacity;
                this.refillPerSecond = reqRefill;
                this.tokens = Math.min(this.tokens, reqCapacity);
            }
            double elapsedSec = Math.max(0.0, (nowNanos - lastRefillNanos) / 1_000_000_000.0);
            if (elapsedSec > 0.0) {
                tokens = Math.min(capacity, tokens + elapsedSec * refillPerSecond);
                lastRefillNanos = nowNanos;
            }
            if (tokens >= 1.0) {
                tokens -= 1.0;
                totalAllowed++;
                return new DemoOutcome(true, round2(tokens), 0L, totalAllowed, totalRejected);
            }
            totalRejected++;
            long retryMs = Math.max(100L, (long) Math.ceil(((1.0 - tokens) / refillPerSecond) * 1000.0));
            return new DemoOutcome(false, round2(tokens), retryMs, totalAllowed, totalRejected);
        }

        synchronized void reset(int reqCapacity, double reqRefill, long nowNanos) {
            this.capacity = reqCapacity;
            this.refillPerSecond = reqRefill;
            this.tokens = reqCapacity;
            this.lastRefillNanos = nowNanos;
            this.totalAllowed = 0;
            this.totalRejected = 0;
        }
    }

    private record DemoOutcome(
        boolean allowed,
        double remainingTokens,
        long retryAfterMs,
        long totalAllowed,
        long totalRejected
    ) {}

    @GetMapping("/api/public/telemetry")
    public TelemetryResponse telemetry() {
        long startNanos = System.nanoTime();
        String rawPgVersion = jdbc.sql("SELECT version()").query(String.class).single();
        double pingMs = round2((System.nanoTime() - startNanos) / 1_000_000.0);
        String engine = simplifyPgVersion(rawPgVersion);

        int flywayCount = jdbc.sql("SELECT COUNT(*)::int FROM flyway_schema_history WHERE success = true")
            .query(Integer.class)
            .single();
        String latestMigration = jdbc.sql(
            "SELECT version FROM flyway_schema_history WHERE success = true ORDER BY installed_rank DESC LIMIT 1"
        ).query(String.class).optional().orElse("unknown");

        int publishedProjects = jdbc.sql("SELECT COUNT(*)::int FROM project_item WHERE published_at <= CURRENT_TIMESTAMP")
            .query(Integer.class).single();
        int publishedNotes = jdbc.sql("SELECT COUNT(*)::int FROM vault_note WHERE published_at <= CURRENT_TIMESTAMP")
            .query(Integer.class).single();
        int totalBooks = jdbc.sql("SELECT COUNT(*)::int FROM book_item")
            .query(Integer.class).single();
        int completedBooks = jdbc.sql("SELECT COUNT(*)::int FROM book_item WHERE status = 'Completed'")
            .query(Integer.class).single();
        int bookChapters = jdbc.sql("SELECT COUNT(*)::int FROM book_chapter")
            .query(Integer.class).single();
        int publicHabits = jdbc.sql("SELECT COUNT(*)::int FROM habit_track WHERE is_private = false")
            .query(Integer.class).single();

        int hikariActive = 0;
        int hikariIdle = 0;
        int hikariMax = 10;
        if (dataSource instanceof HikariDataSource hikari) {
            hikariMax = hikari.getMaximumPoolSize();
            HikariPoolMXBean mxBean = hikari.getHikariPoolMXBean();
            if (mxBean != null) {
                hikariActive = mxBean.getActiveConnections();
                hikariIdle = mxBean.getIdleConnections();
            }
        }

        Runtime rt = Runtime.getRuntime();
        long heapUsedMb = (rt.totalMemory() - rt.freeMemory()) / (1024 * 1024);
        long heapMaxMb = rt.maxMemory() / (1024 * 1024);
        long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000L;

        return new TelemetryResponse(
            "UP",
            Instant.now().toString(),
            currentRequestId(),
            new RuntimeStats(
                System.getProperty("java.version", "21"),
                SpringBootVersion.getVersion() != null ? SpringBootVersion.getVersion() : "4.x",
                uptimeSeconds,
                heapUsedMb,
                heapMaxMb,
                rt.availableProcessors()
            ),
            new DatabaseStats(
                "CONNECTED",
                engine,
                pingMs,
                flywayCount,
                "V" + latestMigration,
                hikariActive,
                hikariIdle,
                hikariMax
            ),
            new InventoryStats(
                publishedProjects,
                publishedNotes,
                totalBooks,
                completedBooks,
                bookChapters,
                publicHabits
            ),
            new SecurityStats(
                "Auth0 OIDC + First-Party HUBSESSION Proxy",
                true,
                "/api/owner/** (401/403 strict RBAC)",
                "RFC 7807 ProblemDetail"
            )
        );
    }

    @PostMapping("/api/public/labs/rate-limit")
    public ResponseEntity<?> rateLimitLab(@RequestBody(required = false) RateLimitLabRequest req) {
        String key = normalizeBucketKey(req != null ? req.bucketKey() : null);
        int capacity = clampInt(req != null ? req.capacity() : null, 1, 20, 5);
        double refill = clampDouble(req != null ? req.refillPerSecond() : null, 0.1, 5.0, 0.5);

        if (demoBuckets.size() > MAX_DEMO_BUCKETS) {
            demoBuckets.clear();
        }
        long now = System.nanoTime();
        DemoBucket bucket = demoBuckets.computeIfAbsent(key, k -> new DemoBucket(capacity, refill, now));
        DemoOutcome outcome = bucket.hit(capacity, refill, now);
        String reqId = currentRequestId();

        HttpHeaders headers = new HttpHeaders();
        headers.set("X-RateLimit-Limit", String.valueOf(capacity));
        headers.set("X-RateLimit-Remaining", String.valueOf((int) Math.floor(outcome.remainingTokens())));
        headers.set("X-RateLimit-Policy", capacity + ";refill=" + refill + "/s");

        if (!outcome.allowed()) {
            long retrySec = Math.max(1L, (long) Math.ceil(outcome.retryAfterMs() / 1000.0));
            headers.set("Retry-After", String.valueOf(retrySec));

            ProblemDetail pd = ProblemDetail.forStatusAndDetail(
                HttpStatus.TOO_MANY_REQUESTS,
                "Token bucket exhausted (" + capacity + " capacity, " + refill + " tokens/sec). Retry in "
                    + outcome.retryAfterMs() + " ms."
            );
            pd.setType(URI.create("https://thelifelibrary.dev/errors/rate-limit-exceeded"));
            pd.setInstance(URI.create("/api/public/labs/rate-limit"));
            pd.setProperty("allowed", false);
            pd.setProperty("bucketKey", key);
            pd.setProperty("capacity", capacity);
            pd.setProperty("refillPerSecond", refill);
            pd.setProperty("remainingTokens", outcome.remainingTokens());
            pd.setProperty("retryAfterMs", outcome.retryAfterMs());
            pd.setProperty("totalAllowed", outcome.totalAllowed());
            pd.setProperty("totalRejected", outcome.totalRejected());
            pd.setProperty("requestId", reqId);
            pd.setProperty("serverTimestamp", Instant.now().toString());

            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .headers(headers)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(pd);
        }

        return ResponseEntity.ok()
            .headers(headers)
            .body(new RateLimitLabResponse(
                true,
                key,
                capacity,
                refill,
                outcome.remainingTokens(),
                0L,
                outcome.totalAllowed(),
                outcome.totalRejected(),
                reqId,
                Instant.now().toString()
            ));
    }

    @PostMapping("/api/public/labs/rate-limit/reset")
    public Map<String, Object> resetRateLimitLab(@RequestBody(required = false) RateLimitLabRequest req) {
        String key = normalizeBucketKey(req != null ? req.bucketKey() : null);
        int capacity = clampInt(req != null ? req.capacity() : null, 1, 20, 5);
        double refill = clampDouble(req != null ? req.refillPerSecond() : null, 0.1, 5.0, 0.5);
        long now = System.nanoTime();
        DemoBucket bucket = demoBuckets.computeIfAbsent(key, k -> new DemoBucket(capacity, refill, now));
        bucket.reset(capacity, refill, now);
        return Map.of(
            "reset", true,
            "bucketKey", key,
            "capacity", capacity,
            "refillPerSecond", refill,
            "remainingTokens", capacity,
            "requestId", currentRequestId()
        );
    }

    private static String normalizeBucketKey(String raw) {
        if (raw == null || raw.isBlank()) return "default-demo";
        String cleaned = raw.trim().replaceAll("[^a-zA-Z0-9._-]", "");
        if (cleaned.isEmpty()) return "default-demo";
        return cleaned.length() > 48 ? cleaned.substring(0, 48) : cleaned;
    }

    private static int clampInt(Integer val, int min, int max, int fallback) {
        if (val == null) return fallback;
        return Math.max(min, Math.min(max, val));
    }

    private static double clampDouble(Double val, double min, double max, double fallback) {
        if (val == null || Double.isNaN(val) || Double.isInfinite(val)) return fallback;
        return Math.max(min, Math.min(max, val));
    }

    private static double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private static String simplifyPgVersion(String raw) {
        if (raw == null || raw.isBlank()) return "PostgreSQL";
        String[] parts = raw.trim().split("\\s+");
        return parts.length >= 2 ? parts[0] + " " + parts[1] : raw.trim();
    }

    private static String currentRequestId() {
        String id = MDC.get(RequestCorrelationFilter.MDC_KEY);
        return id != null ? id : "";
    }
}
