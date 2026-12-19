package dev.hrishikesh.hub;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.client.RestClient;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SearchTest {
    static final EmbeddedPostgres PG = start();

    static EmbeddedPostgres start() {
        try {
            return EmbeddedPostgres.start();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    @AfterAll
    static void stop() throws IOException {
        PG.close();
    }

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url", () -> PG.getJdbcUrl("postgres", "postgres"));
        r.add("spring.datasource.username", () -> "postgres");
        r.add("spring.datasource.password", () -> "postgres");
        r.add("hub.owner", () -> "owner-sub");
    }

    @TestConfiguration
    static class StubJwt {
        @Bean
        JwtDecoder decoder() {
            return token -> Jwt.withTokenValue(token)
                .header("alg", "none")
                .subject(token)
                .expiresAt(Instant.now().plusSeconds(60))
                .build();
        }
    }

    @LocalServerPort
    int port;

    @Test
    void searchRespectsRbacAndFindsPublishedAndPrivateContent() {
        RestClient client = RestClient.create("http://localhost:" + port);

        // Anonymous cannot call /api/owner/search
        var unauth = client.get().uri("/api/owner/search?q=java")
            .exchange((req, res) -> res.getStatusCode());
        assertThat(unauth).isEqualTo(HttpStatus.UNAUTHORIZED);

        // Create a private draft note with a unique secret keyword
        var noteCreated = client.post().uri("/api/owner/notes")
            .header("Authorization", "Bearer owner-sub")
            .body(Map.of(
                "slug", "secret-raft-consensus",
                "title", "Raft Leader Election Notes",
                "topic", "Distributed Systems",
                "body", "UniqueSecretKeywordXYZ for testing RBAC isolation in search.",
                "published", false
            ))
            .exchange((req, res) -> res.getStatusCode());
        assertThat(noteCreated).isEqualTo(HttpStatus.CREATED);

        // Public search must NOT leak the private draft note
        Map<String, Object> publicSecret = client.get().uri("/api/public/search?q=UniqueSecretKeywordXYZ")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertThat(publicSecret).isNotNull();
        assertThat((Integer) publicSecret.get("total")).isEqualTo(0);

        // Owner search MUST find the private draft note
        Map<String, Object> ownerSecret = client.get().uri("/api/owner/search?q=UniqueSecretKeywordXYZ")
            .header("Authorization", "Bearer owner-sub")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertThat(ownerSecret).isNotNull();
        assertThat((Integer) ownerSecret.get("total")).isGreaterThanOrEqualTo(1);

        // Public search finds seeded published projects/books/habits for "java"
        Map<String, Object> publicJava = client.get().uri("/api/public/search?q=java")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertThat(publicJava).isNotNull();
        assertThat((Integer) publicJava.get("total")).isGreaterThanOrEqualTo(1);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> hits = (List<Map<String, Object>>) publicJava.get("hits");
        assertThat(hits).isNotEmpty();

        // Benchmark: Real multi-word natural queries using PostgreSQL ts_rank + keyword blending
        Map<String, String> benchmarkQueries = Map.of(
            "cpu scheduling round robin", "cpu-scheduling-visualizer",
            "lsm tree storage", "ddia",
            "immutability thread safe", "effective-java",
            "virtual memory scheduling", "ostep",
            "bi-encoder embeddings", "nlp-transformers",
            "spring boot keycloak", "thelifelibrary"
        );
        int top3Hits = 0;
        for (var entry : benchmarkQueries.entrySet()) {
            Map<String, Object> res = client.get()
                .uri("/api/public/search?q={q}", entry.getKey())
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
            assertThat(res).isNotNull();
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> resHits = (List<Map<String, Object>>) res.get("hits");
            boolean inTop3 = resHits.stream()
                .limit(3)
                .anyMatch(h -> entry.getValue().equals(h.get("id"))
                    || String.valueOf(h.get("id")).contains(entry.getValue()));
            if (inTop3) top3Hits++;
        }
        assertThat(top3Hits).as("Top-3 precision across real engineering queries").isGreaterThanOrEqualTo(5);

        // Study Hub & Journal search: strictly Owner-only (never leaked in /api/public/search)
        Map<String, Object> publicStudy = client.get().uri("/api/public/search?q=Distributed+Rate+Limiter&type=study")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertThat(publicStudy).isNotNull();
        assertThat((Integer) publicStudy.get("total")).isEqualTo(0);

        Map<String, Object> ownerStudy = client.get().uri("/api/owner/search?q=Distributed+Rate+Limiter&type=study")
            .header("Authorization", "Bearer owner-sub")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertThat(ownerStudy).isNotNull();
        assertThat((Integer) ownerStudy.get("total")).isGreaterThanOrEqualTo(1);

        Map<String, Object> ownerJournal = client.get().uri("/api/owner/search?q=Kickoff&type=journal")
            .header("Authorization", "Bearer owner-sub")
            .retrieve()
            .body(new ParameterizedTypeReference<>() {});
        assertThat(ownerJournal).isNotNull();
        assertThat((Integer) ownerJournal.get("total")).isGreaterThanOrEqualTo(1);
    }
}
