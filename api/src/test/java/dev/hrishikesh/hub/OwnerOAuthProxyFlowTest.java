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
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import static org.junit.jupiter.api.Assertions.*;

class OwnerOAuthProxyFlowTest {
    @TestConfiguration
    static class MockOidcConfig {
        @Bean
        ClientRegistrationRepository clientRegistrationRepository() {
            ClientRegistration reg = ClientRegistration.withRegistrationId("hub")
                .clientId("test-client")
                .clientSecret("test-secret")
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri("{baseUrl}/login/oauth2/code/{registrationId}")
                .scope("openid", "profile", "email")
                .authorizationUri("https://idp.example.test/authorize")
                .tokenUri("https://idp.example.test/oauth/token")
                .jwkSetUri("https://idp.example.test/.well-known/jwks.json")
                .userInfoUri("https://idp.example.test/userinfo")
                .userNameAttributeName("sub")
                .build();
            return new InMemoryClientRegistrationRepository(reg);
        }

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
    void firstPartyProxyPreservesWebOriginAndEnforcesOwnerVsVisitorAndDraftPublishWithdraw() throws Exception {
        try (var pg = EmbeddedPostgres.start();
             var app = SpringApplication.run(
                 new Class<?>[]{HubApplication.class, MockOidcConfig.class},
                 new String[]{
                     "--server.port=0",
                     "--hub.owner=owner-sub",
                     "--hub.web-url=https://thelifelibrary-web.onrender.com",
                     "--spring.datasource.url=" + pg.getJdbcUrl("postgres", "postgres"),
                     "--spring.datasource.username=postgres",
                     "--spring.datasource.password="
                 })) {
            var client = HttpClient.newBuilder().followRedirects(HttpClient.Redirect.NEVER).build();
            String root = "http://127.0.0.1:" + app.getEnvironment().getProperty("local.server.port");

            // 1. Proxied /oauth2/authorization/hub with X-Hub-Proxy: 1 redirects to IdP with first-party web redirect_uri and sets HUBSESSION
            var authStart = client.send(
                HttpRequest.newBuilder(URI.create(root + "/oauth2/authorization/hub"))
                    .header("X-Hub-Proxy", "1")
                    .GET()
                    .build(),
                HttpResponse.BodyHandlers.ofString()
            );
            assertEquals(302, authStart.statusCode());
            String location = authStart.headers().firstValue("Location").orElse("");
            assertTrue(location.startsWith("https://idp.example.test/authorize?"), "Expected redirect to IdP: " + location);
            assertTrue(
                location.contains("redirect_uri=https://thelifelibrary-web.onrender.com/login/oauth2/code/hub")
                    || location.contains("redirect_uri=https%3A%2F%2Fthelifelibrary-web.onrender.com%2Flogin%2Foauth2%2Fcode%2Fhub"),
                "Expected first-party web callback URI in OAuth2 redirect: " + location
            );
            assertTrue(
                location.contains("prompt=login"),
                "Expected prompt=login to prevent silent SSO auto-login after logout: " + location
            );
            String setCookie = authStart.headers().firstValue("Set-Cookie").orElse("");
            assertTrue(setCookie.contains("HUBSESSION="), "Expected HUBSESSION cookie on OAuth2 start");

            // 2. Visitor cannot access /api/owner/notes (403); anonymous gets 401
            assertEquals(401, req(client, "GET", root + "/api/owner/notes", null, null).statusCode());
            assertEquals(403, req(client, "GET", root + "/api/owner/notes", "visitor-sub", null).statusCode());

            // 3. Owner runs full draft -> publish -> withdraw -> delete lifecycle
            String draft = """
                {
                  "slug": "e2e-flow-note",
                  "title": "E2E Flow Note",
                  "topic": "System Design",
                  "body": "Initial private draft.",
                  "difficulty": "Medium",
                  "timeComplexity": "O(1)",
                  "spaceComplexity": "O(1)",
                  "published": false
                }
                """;
            var created = req(client, "POST", root + "/api/owner/notes", "owner-sub", draft);
            assertEquals(201, created.statusCode());
            long noteId = Long.parseLong(created.body().replaceFirst(".*\"id\":(\\d+).*", "$1"));
            assertEquals(404, req(client, "GET", root + "/api/public/notes/e2e-flow-note", null, null).statusCode());

            // Publish
            String publish = draft.replace("\"published\": false", "\"published\": true, \"expectedVersion\": 1");
            var published = req(client, "PUT", root + "/api/owner/notes/" + noteId, "owner-sub", publish);
            assertEquals(200, published.statusCode());
            assertEquals(200, req(client, "GET", root + "/api/public/notes/e2e-flow-note", null, null).statusCode());

            // Withdraw
            String withdraw = draft.replace("\"published\": false", "\"published\": false, \"expectedVersion\": 2");
            var withdrawn = req(client, "PUT", root + "/api/owner/notes/" + noteId, "owner-sub", withdraw);
            assertEquals(200, withdrawn.statusCode());
            assertEquals(404, req(client, "GET", root + "/api/public/notes/e2e-flow-note", null, null).statusCode());

            // Clean up
            assertEquals(204, req(client, "DELETE", root + "/api/owner/notes/" + noteId, "owner-sub", null).statusCode());
        }
    }

    private HttpResponse<String> req(HttpClient client, String method, String url, String bearer, String body) throws Exception {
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
