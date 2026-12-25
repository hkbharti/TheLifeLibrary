package dev.hrishikesh.hub.showcase;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@RestController
public class BookController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_STATUS = List.of("Reading", "Completed", "Queued");
    private static final TypeReference<List<BookQuoteDto>> QUOTES_TYPE = new TypeReference<>() {};
    private static final TypeReference<List<BookActionStepDto>> ACTIONS_TYPE = new TypeReference<>() {};
    private static final TypeReference<List<BookVocabDto>> VOCAB_TYPE = new TypeReference<>() {};

    private final JdbcClient jdbc;
    private final ObjectMapper mapper;

    public BookController(JdbcClient jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public record BookQuoteDto(
        String quote,
        String context
    ) {}

    public record BookActionStepDto(
        String step,
        String title,
        String action,
        String cadence
    ) {}

    public record BookVocabDto(
        String term,
        String meaning,
        String example
    ) {}

    public record BookRow(
        long id,
        String slug,
        String title,
        String author,
        String category,
        String status,
        int currentPage,
        int totalPages,
        int rating,
        String accentColor,
        String publicTakeaway,
        String quote,
        LocalDate completedAt,
        String importantQuotes,
        String lifeImplementation,
        String keyVocabulary
    ) {}

    public record ChapterRow(
        long id,
        long bookId,
        String title,
        String summary,
        String linkedNoteSlug,
        String linkedProjectSlug
    ) {}

    public record SessionRow(
        long id,
        long bookId,
        LocalDate sessionDate,
        int pagesRead,
        int minutes,
        String note
    ) {}

    public record BookChapterDto(
        long id,
        String title,
        String summary,
        String linkedNoteSlug,
        String linkedProjectSlug
    ) {}

    public record BookSessionDto(
        long id,
        String sessionDate,
        int pagesRead,
        int minutes,
        String note
    ) {}

    public record BookResponse(
        long dbId,
        String id,
        String title,
        String author,
        String category,
        String status,
        int currentPage,
        int totalPages,
        int rating,
        String accentColor,
        String publicTakeaway,
        String quote,
        String completedAt,
        int chapterCount,
        List<BookChapterDto> chapters,
        List<BookSessionDto> sessions,
        List<String> linkedDsaIds,
        List<BookQuoteDto> importantQuotes,
        List<BookActionStepDto> lifeImplementation,
        List<BookVocabDto> keyVocabulary
    ) {}

    public record BookRequest(
        String slug,
        String title,
        String author,
        String category,
        String status,
        Integer currentPage,
        Integer totalPages,
        Integer rating,
        String accentColor,
        String publicTakeaway,
        String quote
    ) {}

    public record ChapterRequest(
        String title,
        String summary,
        String linkedNoteSlug,
        String linkedProjectSlug
    ) {}

    public record ReadingSessionRequest(
        String sessionDate,
        Integer pagesRead,
        Integer minutes,
        String note
    ) {}

    @GetMapping("/api/public/books")
    public List<BookResponse> listPublic() {
        return loadBooks(false);
    }

    @GetMapping("/api/owner/books")
    public List<BookResponse> listOwner() {
        return loadBooks(true);
    }

    @PostMapping("/api/owner/books")
    @ResponseStatus(HttpStatus.CREATED)
    public BookResponse create(@RequestBody BookRequest req) {
        ValidatedBook v = validate(req);
        LocalDate completedAt = "Completed".equals(v.status) ? LocalDate.now() : null;
        try {
            BookRow row = jdbc.sql("""
                INSERT INTO book_item (
                    slug, title, author, category, status,
                    current_page, total_pages, rating, accent_color,
                    public_takeaway, quote, completed_at, updated_at
                ) VALUES (
                    :slug, :title, :author, :category, :status,
                    :currentPage, :totalPages, :rating, :accentColor,
                    :publicTakeaway, :quote, :completedAt, CURRENT_TIMESTAMP
                )
                RETURNING id, slug, title, author, category, status,
                          current_page, total_pages, rating, accent_color,
                          public_takeaway, quote, completed_at,
                          important_quotes, life_implementation, key_vocabulary
                """)
                .param("slug", v.slug)
                .param("title", v.title)
                .param("author", v.author)
                .param("category", v.category)
                .param("status", v.status)
                .param("currentPage", v.currentPage)
                .param("totalPages", v.totalPages)
                .param("rating", v.rating)
                .param("accentColor", v.accentColor)
                .param("publicTakeaway", v.publicTakeaway)
                .param("quote", v.quote)
                .param("completedAt", completedAt)
                .query(BookRow.class)
                .single();
            return toResponse(row, List.of(), List.of(), true);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A book with this slug already exists");
        }
    }

    @PutMapping("/api/owner/books/{id}")
    public BookResponse update(@PathVariable long id, @RequestBody BookRequest req) {
        ValidatedBook v = validate(req);
        try {
            BookRow row = jdbc.sql("""
                UPDATE book_item SET
                    slug = :slug,
                    title = :title,
                    author = :author,
                    category = :category,
                    status = :status,
                    current_page = :currentPage,
                    total_pages = :totalPages,
                    rating = :rating,
                    accent_color = :accentColor,
                    public_takeaway = :publicTakeaway,
                    quote = :quote,
                    completed_at = CASE
                        WHEN :status = 'Completed' THEN COALESCE(completed_at, CURRENT_DATE)
                        ELSE NULL
                    END,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                RETURNING id, slug, title, author, category, status,
                          current_page, total_pages, rating, accent_color,
                          public_takeaway, quote, completed_at,
                          important_quotes, life_implementation, key_vocabulary
                """)
                .param("id", id)
                .param("slug", v.slug)
                .param("title", v.title)
                .param("author", v.author)
                .param("category", v.category)
                .param("status", v.status)
                .param("currentPage", v.currentPage)
                .param("totalPages", v.totalPages)
                .param("rating", v.rating)
                .param("accentColor", v.accentColor)
                .param("publicTakeaway", v.publicTakeaway)
                .param("quote", v.quote)
                .query(BookRow.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            return toResponse(row, loadChapters(row.id()), loadSessions(row.id()), true);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A book with this slug already exists");
        }
    }

    @PostMapping("/api/owner/books/{id}/chapters")
    @ResponseStatus(HttpStatus.CREATED)
    public BookChapterDto addChapter(@PathVariable long id, @RequestBody ChapterRequest req) {
        if (req == null || trim(req.title()).isEmpty() || trim(req.summary()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chapter title and summary are required");
        }
        Long exists = jdbc.sql("SELECT id FROM book_item WHERE id = :id")
            .param("id", id)
            .query(Long.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        ChapterRow ch = jdbc.sql("""
            INSERT INTO book_chapter (book_id, chapter_order, title, summary, linked_note_slug, linked_project_slug)
            VALUES (
                :bookId,
                COALESCE((SELECT MAX(chapter_order) FROM book_chapter WHERE book_id = :bookId), 0) + 1,
                :title, :summary, :linkedNoteSlug, :linkedProjectSlug
            )
            RETURNING id, book_id, title, summary, linked_note_slug, linked_project_slug
            """)
            .param("bookId", exists)
            .param("title", trim(req.title()))
            .param("summary", trim(req.summary()))
            .param("linkedNoteSlug", cleanSlugOrNull(req.linkedNoteSlug()))
            .param("linkedProjectSlug", cleanSlugOrNull(req.linkedProjectSlug()))
            .query(ChapterRow.class)
            .single();
        return new BookChapterDto(ch.id(), ch.title(), ch.summary(), ch.linkedNoteSlug(), ch.linkedProjectSlug());
    }

    @PutMapping("/api/owner/books/{bookId}/chapters/{chapterId}")
    public BookChapterDto updateChapter(
        @PathVariable long bookId,
        @PathVariable long chapterId,
        @RequestBody ChapterRequest req
    ) {
        if (req == null || trim(req.title()).isEmpty() || trim(req.summary()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chapter title and summary are required");
        }
        ChapterRow ch = jdbc.sql("""
            UPDATE book_chapter
            SET title = :title,
                summary = :summary,
                linked_note_slug = :linkedNoteSlug,
                linked_project_slug = :linkedProjectSlug
            WHERE id = :chapterId AND book_id = :bookId
            RETURNING id, book_id, title, summary, linked_note_slug, linked_project_slug
            """)
            .param("chapterId", chapterId)
            .param("bookId", bookId)
            .param("title", trim(req.title()))
            .param("summary", trim(req.summary()))
            .param("linkedNoteSlug", cleanSlugOrNull(req.linkedNoteSlug()))
            .param("linkedProjectSlug", cleanSlugOrNull(req.linkedProjectSlug()))
            .query(ChapterRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return new BookChapterDto(ch.id(), ch.title(), ch.summary(), ch.linkedNoteSlug(), ch.linkedProjectSlug());
    }

    @DeleteMapping("/api/owner/books/{bookId}/chapters/{chapterId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteChapter(@PathVariable long bookId, @PathVariable long chapterId) {
        int deleted = jdbc.sql("DELETE FROM book_chapter WHERE id = :chapterId AND book_id = :bookId")
            .param("chapterId", chapterId)
            .param("bookId", bookId)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    @PostMapping("/api/owner/books/{id}/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public BookResponse logReadingSession(@PathVariable long id, @RequestBody ReadingSessionRequest req) {
        if (req == null || req.pagesRead() == null || req.pagesRead() <= 0 || req.pagesRead() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "pagesRead must be between 1 and 2000");
        }
        int mins = req.minutes() != null && req.minutes() > 0 && req.minutes() <= 600 ? req.minutes() : 30;
        LocalDate date = LocalDate.now();
        if (!trim(req.sessionDate()).isEmpty()) {
            try {
                date = LocalDate.parse(trim(req.sessionDate()));
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sessionDate");
            }
        }

        // Lock the book row so concurrent reading sessions serialize atomically without lost updates.
        BookRow existing = jdbc.sql("""
            SELECT id, slug, title, author, category, status,
                   current_page, total_pages, rating, accent_color,
                   public_takeaway, quote, completed_at,
                   important_quotes, life_implementation, key_vocabulary
            FROM book_item WHERE id = :id
            FOR UPDATE
            """)
            .param("id", id)
            .query(BookRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        jdbc.sql("""
            INSERT INTO book_session (book_id, session_date, pages_read, minutes, note)
            VALUES (:bookId, :sessionDate, :pagesRead, :minutes, :note)
            """)
            .param("bookId", existing.id())
            .param("sessionDate", date)
            .param("pagesRead", req.pagesRead())
            .param("minutes", mins)
            .param("note", trim(req.note()))
            .update();

        int nextPages = Math.min(existing.totalPages(), existing.currentPage() + req.pagesRead());
        String nextStatus = nextPages >= existing.totalPages() ? "Completed" : "Reading";
        LocalDate nextCompleted = "Completed".equals(nextStatus)
            ? (existing.completedAt() != null ? existing.completedAt() : date)
            : null;

        BookRow updated = jdbc.sql("""
            UPDATE book_item SET
                current_page = :currentPage,
                status = :status,
                completed_at = :completedAt,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
            RETURNING id, slug, title, author, category, status,
                      current_page, total_pages, rating, accent_color,
                      public_takeaway, quote, completed_at,
                      important_quotes, life_implementation, key_vocabulary
            """)
            .param("id", existing.id())
            .param("currentPage", nextPages)
            .param("status", nextStatus)
            .param("completedAt", nextCompleted)
            .query(BookRow.class)
            .single();

        return toResponse(updated, loadChapters(updated.id()), loadSessions(updated.id()), true);
    }

    @DeleteMapping("/api/owner/books/{bookId}/sessions/{sessionId}")
    @Transactional
    public BookResponse deleteReadingSession(@PathVariable long bookId, @PathVariable long sessionId) {
        BookRow existing = jdbc.sql("""
            SELECT id, slug, title, author, category, status,
                   current_page, total_pages, rating, accent_color,
                   public_takeaway, quote, completed_at,
                   important_quotes, life_implementation, key_vocabulary
            FROM book_item WHERE id = :id
            FOR UPDATE
            """)
            .param("id", bookId)
            .query(BookRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        Integer deletedPages = jdbc.sql("""
            DELETE FROM book_session
            WHERE id = :sessionId AND book_id = :bookId
            RETURNING pages_read
            """)
            .param("sessionId", sessionId)
            .param("bookId", bookId)
            .query(Integer.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        int nextPages = Math.max(0, existing.currentPage() - deletedPages);
        String nextStatus;
        LocalDate nextCompleted;
        if (nextPages >= existing.totalPages()) {
            nextStatus = "Completed";
            nextCompleted = existing.completedAt();
        } else {
            nextStatus = "Completed".equals(existing.status()) ? "Reading" : existing.status();
            nextCompleted = null;
        }

        BookRow updated = jdbc.sql("""
            UPDATE book_item SET
                current_page = :currentPage,
                status = :status,
                completed_at = :completedAt,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
            RETURNING id, slug, title, author, category, status,
                      current_page, total_pages, rating, accent_color,
                      public_takeaway, quote, completed_at,
                      important_quotes, life_implementation, key_vocabulary
            """)
            .param("id", existing.id())
            .param("currentPage", nextPages)
            .param("status", nextStatus)
            .param("completedAt", nextCompleted)
            .query(BookRow.class)
            .single();

        return toResponse(updated, loadChapters(updated.id()), loadSessions(updated.id()), true);
    }

    @DeleteMapping("/api/owner/books/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        int deleted = jdbc.sql("DELETE FROM book_item WHERE id = :id")
            .param("id", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private List<BookResponse> loadBooks(boolean includePrivate) {
        List<BookRow> rows = jdbc.sql("""
            SELECT id, slug, title, author, category, status,
                   current_page, total_pages, rating, accent_color,
                   public_takeaway, quote, completed_at,
                   important_quotes, life_implementation, key_vocabulary
            FROM book_item
            ORDER BY id ASC
            """).query(BookRow.class).list();

        List<ChapterRow> allChapters = jdbc.sql(
            "SELECT id, book_id, title, summary, linked_note_slug, linked_project_slug FROM book_chapter ORDER BY chapter_order ASC, id ASC"
        ).query(ChapterRow.class).list();

        List<SessionRow> allSessions = includePrivate
            ? jdbc.sql("SELECT id, book_id, session_date, pages_read, minutes, note FROM book_session ORDER BY session_date DESC, id DESC")
                .query(SessionRow.class).list()
            : List.of();

        return rows.stream().map(row -> {
            List<BookChapterDto> chs = allChapters.stream()
                .filter(c -> c.bookId() == row.id())
                .map(c -> new BookChapterDto(c.id(), c.title(), c.summary(), c.linkedNoteSlug(), c.linkedProjectSlug()))
                .toList();
            List<BookSessionDto> sess = allSessions.stream()
                .filter(s -> s.bookId() == row.id())
                .map(s -> new BookSessionDto(s.id(), s.sessionDate().toString(), s.pagesRead(), s.minutes(), s.note()))
                .toList();
            return toResponse(row, chs, sess, includePrivate);
        }).toList();
    }

    private List<BookChapterDto> loadChapters(long bookId) {
        return jdbc.sql("""
            SELECT id, book_id, title, summary, linked_note_slug, linked_project_slug
            FROM book_chapter WHERE book_id = :bookId ORDER BY chapter_order ASC, id ASC
            """)
            .param("bookId", bookId)
            .query(ChapterRow.class)
            .list()
            .stream()
            .map(c -> new BookChapterDto(c.id(), c.title(), c.summary(), c.linkedNoteSlug(), c.linkedProjectSlug()))
            .toList();
    }

    private List<BookSessionDto> loadSessions(long bookId) {
        return jdbc.sql("""
            SELECT id, book_id, session_date, pages_read, minutes, note
            FROM book_session WHERE book_id = :bookId
            ORDER BY session_date DESC, id DESC
            LIMIT 30
            """)
            .param("bookId", bookId)
            .query(SessionRow.class)
            .list()
            .stream()
            .map(s -> new BookSessionDto(s.id(), s.sessionDate().toString(), s.pagesRead(), s.minutes(), s.note()))
            .toList();
    }

    private BookResponse toResponse(
        BookRow r,
        List<BookChapterDto> chapters,
        List<BookSessionDto> sessions,
        boolean includePrivate
    ) {
        return new BookResponse(
            r.id(),
            r.slug(),
            r.title(),
            r.author(),
            r.category(),
            r.status(),
            r.currentPage(),
            r.totalPages(),
            r.rating(),
            r.accentColor(),
            r.publicTakeaway(),
            r.quote(),
            r.completedAt() != null ? r.completedAt().toString() : null,
            chapters.size(),
            includePrivate ? chapters : List.of(),
            includePrivate ? sessions : List.of(),
            List.of(),
            parseJsonList(r.importantQuotes(), QUOTES_TYPE),
            parseJsonList(r.lifeImplementation(), ACTIONS_TYPE),
            parseJsonList(r.keyVocabulary(), VOCAB_TYPE)
        );
    }

    private <T> List<T> parseJsonList(String raw, TypeReference<List<T>> typeRef) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        try {
            List<T> parsed = mapper.readValue(raw, typeRef);
            return parsed != null ? parsed : List.of();
        } catch (Exception ex) {
            return List.of();
        }
    }

    private record ValidatedBook(
        String slug,
        String title,
        String author,
        String category,
        String status,
        int currentPage,
        int totalPages,
        int rating,
        String accentColor,
        String publicTakeaway,
        String quote
    ) {}

    private static ValidatedBook validate(BookRequest req) {
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String title = trim(req.title());
        String author = trim(req.author());
        if (title.isEmpty() || author.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title and author are required");
        }
        String rawSlug = trim(req.slug());
        String slug = rawSlug.isEmpty() ? slugify(title) : rawSlug.toLowerCase(Locale.ROOT);
        if (!SLUG_PATTERN.matcher(slug).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid book slug");
        }
        int totalPages = req.totalPages() != null && req.totalPages() > 0 ? req.totalPages() : 300;
        int currentPage = req.currentPage() != null ? Math.max(0, Math.min(totalPages, req.currentPage())) : 0;
        String status = trim(req.status());
        if (status.isEmpty()) status = currentPage >= totalPages ? "Completed" : "Reading";
        if (!ALLOWED_STATUS.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status");
        }
        if (currentPage >= totalPages) status = "Completed";
        int rating = req.rating() != null ? Math.max(1, Math.min(5, req.rating())) : 5;
        String color = trim(req.accentColor());
        if (!color.matches("^#[0-9a-fA-F]{6}$")) color = "#6366F1";

        return new ValidatedBook(
            slug,
            title,
            author,
            trim(req.category()).isEmpty() ? "Engineering" : trim(req.category()),
            status,
            currentPage,
            totalPages,
            rating,
            color,
            trim(req.publicTakeaway()),
            trim(req.quote())
        );
    }

    private static String cleanSlugOrNull(String raw) {
        String s = trim(raw).toLowerCase(Locale.ROOT);
        if (s.isEmpty()) return null;
        return SLUG_PATTERN.matcher(s).matches() ? s : null;
    }

    private static String slugify(String input) {
        String s = input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        return s.length() > 64 ? s.substring(0, 64).replaceAll("-+$", "") : s;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }
}
