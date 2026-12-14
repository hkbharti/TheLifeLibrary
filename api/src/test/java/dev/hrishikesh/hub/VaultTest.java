package dev.hrishikesh.hub;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.jdbc.core.simple.JdbcClient;

import static org.junit.jupiter.api.Assertions.*;

class VaultTest {
    @Test
    void publicReadsRespectPublicationTime() throws Exception {
        try (var pg = EmbeddedPostgres.start();
             var app = SpringApplication.run(HubApplication.class,
                 "--server.port=0", "--spring.datasource.url=" + pg.getJdbcUrl("postgres", "postgres"),
                 "--spring.datasource.username=postgres", "--spring.datasource.password=")) {
            var client = HttpClient.newHttpClient();
            String base = "http://localhost:" + app.getEnvironment().getProperty("local.server.port") + "/api/public/notes";
            app.getBean(JdbcClient.class).sql("""
                INSERT INTO vault_note(slug,title,topic,body,published_at) VALUES
                ('draft','Draft','SQL','private',NULL),
                ('future','Future','SQL','scheduled',now()+interval '1 day'),
                ('public','Public','SQL','published',now())
                """).update();
            var list = get(client, base);
            assertEquals(200, list.statusCode());
            assertTrue(list.body().contains("published"));
            assertFalse(list.body().contains("private"));
            assertFalse(list.body().contains("scheduled"));
            assertEquals(200, get(client, base + "/public").statusCode());
            for (String slug : new String[]{"draft", "future", "missing"}) {
                assertEquals(404, get(client, base + "/" + slug).statusCode());
            }
        }
    }

    private HttpResponse<String> get(HttpClient client, String url) throws Exception {
        return client.send(HttpRequest.newBuilder(URI.create(url)).build(), HttpResponse.BodyHandlers.ofString());
    }
}
