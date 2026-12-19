package dev.hrishikesh.hub.showcase;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Owner-only full personal data backup endpoint.
 * Protected by OwnerSecurity under /api/owner/** (401 anonymous, 403 non-owner, 200 owner).
 */
@RestController
public class ExportController {

    private final JdbcClient jdbc;
    private final ZoneId zoneId;

    public ExportController(
        JdbcClient jdbc,
        @Value("${hub.timezone:Asia/Kolkata}") String timezone
    ) {
        this.jdbc = jdbc;
        ZoneId resolved;
        try {
            resolved = ZoneId.of(timezone);
        } catch (Exception ex) {
            resolved = ZoneId.of("Asia/Kolkata");
        }
        this.zoneId = resolved;
    }

    @GetMapping("/api/owner/export")
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> exportAll() {
        List<Map<String, Object>> projects = queryTable(
            "SELECT * FROM project_item ORDER BY sort_order ASC, id ASC"
        );
        List<Map<String, Object>> vaultNotes = queryTable(
            "SELECT * FROM vault_note ORDER BY id ASC"
        );
        List<Map<String, Object>> vaultNoteRevisions = queryTable(
            "SELECT * FROM vault_note_revision ORDER BY note_id ASC, id ASC"
        );
        List<Map<String, Object>> studyNotes = queryTable(
            "SELECT * FROM study_note ORDER BY topic ASC, sort_order ASC, id ASC"
        );
        List<Map<String, Object>> books = queryTable(
            "SELECT * FROM book_item ORDER BY id ASC"
        );
        List<Map<String, Object>> bookChapters = queryTable(
            "SELECT * FROM book_chapter ORDER BY book_id ASC, id ASC"
        );
        List<Map<String, Object>> bookSessions = queryTable(
            "SELECT * FROM book_session ORDER BY book_id ASC, session_date DESC, id DESC"
        );
        List<Map<String, Object>> habits = queryTable(
            "SELECT * FROM habit_track ORDER BY id ASC"
        );
        List<Map<String, Object>> habitSessions = queryTable(
            "SELECT * FROM habit_session ORDER BY habit_id ASC, session_date DESC, id DESC"
        );
        List<Map<String, Object>> journalEntries = queryTable(
            "SELECT * FROM journal_entry ORDER BY entry_date DESC, id DESC"
        );

        Map<String, Integer> counts = new LinkedHashMap<>();
        counts.put("projects", projects.size());
        counts.put("vaultNotes", vaultNotes.size());
        counts.put("vaultNoteRevisions", vaultNoteRevisions.size());
        counts.put("studyNotes", studyNotes.size());
        counts.put("books", books.size());
        counts.put("bookChapters", bookChapters.size());
        counts.put("bookSessions", bookSessions.size());
        counts.put("habits", habits.size());
        counts.put("habitSessions", habitSessions.size());
        counts.put("journalEntries", journalEntries.size());

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("projects", projects);
        data.put("vaultNotes", vaultNotes);
        data.put("vaultNoteRevisions", vaultNoteRevisions);
        data.put("studyNotes", studyNotes);
        data.put("books", books);
        data.put("bookChapters", bookChapters);
        data.put("bookSessions", bookSessions);
        data.put("habits", habits);
        data.put("habitSessions", habitSessions);
        data.put("journalEntries", journalEntries);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("schemaVersion", "1.0");
        payload.put("exportedAt", Instant.now().toString());
        payload.put("timezone", zoneId.getId());
        payload.put("counts", counts);
        payload.put("data", data);

        String filename = "thelifelibrary-backup-" + LocalDate.now(zoneId) + ".json";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        headers.setCacheControl(CacheControl.noStore());

        return ResponseEntity.ok().headers(headers).body(payload);
    }

    private List<Map<String, Object>> queryTable(String sql) {
        List<Map<String, Object>> raw = jdbc.sql(sql).query().listOfRows();
        List<Map<String, Object>> normalized = new ArrayList<>(raw.size());
        for (Map<String, Object> row : raw) {
            Map<String, Object> clean = new LinkedHashMap<>(row.size());
            for (Map.Entry<String, Object> entry : row.entrySet()) {
                clean.put(entry.getKey(), normalizeValue(entry.getValue()));
            }
            normalized.add(clean);
        }
        return normalized;
    }

    private Object normalizeValue(Object value) {
        if (value == null) return null;
        if (value instanceof Timestamp ts) return ts.toInstant().toString();
        if (value instanceof Date d) return d.toLocalDate().toString();
        if (value instanceof OffsetDateTime odt) return odt.toInstant().toString();
        if (value instanceof Instant inst) return inst.toString();
        if (value instanceof LocalDate ld) return ld.toString();
        return value;
    }
}
