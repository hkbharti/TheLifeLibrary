package dev.hrishikesh.hub.observability;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lightweight, lock-free-map + synchronized Token Bucket rate limiter protecting /api/public/**
 * (excluding interactive /api/public/labs/** endpoints which manage their own configurable demo buckets).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class PublicRateLimitFilter extends OncePerRequestFilter {
    private static final int CAPACITY = 120;
    private static final double REFILL_PER_SECOND = 2.0; // 120 requests/minute steady state
    private static final int MAX_TRACKED_CLIENTS = 2048;

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();

    private static final class Bucket {
        double tokens;
        long lastRefillNanos;

        Bucket(double initialTokens, long nowNanos) {
            this.tokens = initialTokens;
            this.lastRefillNanos = nowNanos;
        }

        synchronized ConsumeResult tryConsume(long nowNanos) {
            double elapsedSec = Math.max(0.0, (nowNanos - lastRefillNanos) / 1_000_000_000.0);
            if (elapsedSec > 0.0) {
                tokens = Math.min(CAPACITY, tokens + elapsedSec * REFILL_PER_SECOND);
                lastRefillNanos = nowNanos;
            }
            if (tokens >= 1.0) {
                tokens -= 1.0;
                return new ConsumeResult(true, (int) Math.floor(tokens), 0);
            }
            long retryAfterSec = Math.max(1L, (long) Math.ceil((1.0 - tokens) / REFILL_PER_SECOND));
            return new ConsumeResult(false, 0, retryAfterSec);
        }
    }

    private record ConsumeResult(boolean allowed, int remaining, long retryAfterSeconds) {}

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path == null || !path.startsWith("/api/public/") || path.startsWith("/api/public/labs/");
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        if (buckets.size() > MAX_TRACKED_CLIENTS) {
            buckets.clear();
        }
        String clientKey = extractClientIp(request);
        long now = System.nanoTime();
        Bucket bucket = buckets.computeIfAbsent(clientKey, k -> new Bucket(CAPACITY, now));
        ConsumeResult result = bucket.tryConsume(now);

        response.setHeader("X-RateLimit-Limit", String.valueOf(CAPACITY));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(result.remaining()));
        response.setHeader("X-RateLimit-Policy", CAPACITY + ";w=60");

        if (!result.allowed()) {
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(result.retryAfterSeconds()));
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            String reqId = MDC.get(RequestCorrelationFilter.MDC_KEY);
            String body = """
                {"type":"https://thelifelibrary.dev/errors/rate-limit-exceeded","title":"Too Many Requests","status":429,"detail":"Public API rate limit exceeded. Please retry shortly.","instance":"%s","requestId":"%s","retryAfterSeconds":%d,"timestamp":"%s"}
                """.formatted(
                escapeJson(request.getRequestURI()),
                escapeJson(reqId != null ? reqId : ""),
                result.retryAfterSeconds(),
                Instant.now().toString()
            );
            response.getWriter().write(body);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private static String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            String first = (comma >= 0 ? forwarded.substring(0, comma) : forwarded).trim();
            if (!first.isEmpty()) return first;
        }
        String remote = request.getRemoteAddr();
        return remote != null ? remote : "unknown";
    }

    private static String escapeJson(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
