package dev.hrishikesh.hub.showcase;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/public/notes")
public class NoteController {
    private static final String PUBLISHED = """
        SELECT slug, title, topic, body, code FROM vault_note
        WHERE published_at <= CURRENT_TIMESTAMP
        """;
    private final JdbcClient jdbc;

    public NoteController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record Note(String slug, String title, String topic, String body, String code) {}

    @GetMapping
    public List<Note> list() {
        return jdbc.sql(PUBLISHED + " ORDER BY published_at DESC, id DESC")
            .query(Note.class).list();
    }

    @GetMapping("/{slug}")
    public Note detail(@PathVariable String slug) {
        return jdbc.sql(PUBLISHED + " AND slug = :slug").param("slug", slug)
            .query(Note.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
}
