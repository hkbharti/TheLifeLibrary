package dev.hrishikesh.hub.showcase;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class BookController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_STATUS = List.of("Reading", "Completed", "Queued");

    private final JdbcClient jdbc;

    public BookController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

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
        String quote
    ) {}

    public record ChapterRow(long id, long bookId, String title, String summary) {}

    public record BookChapterDto(long id, String title, String summary) {}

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
        int chapterCount,
        List<BookChapterDto> chapters,
        List<String> linkedDsaIds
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

    public record ChapterRequest(String title, String summary) {}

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
        try {
            BookRow row = jdbc.sql("""
                INSERT INTO book_item (
                    slug, title, author, category, status,
                    current_page, total_pages, rating, accent_color,
                    public_takeaway, quote, updated_at
                ) VALUES (
                    :slug, :title, :author, :category, :status,
                    :currentPage, :totalPages, :rating, :accentColor,
                    :publicTakeaway, :quote, CURRENT_TIMESTAMP
                )
                RETURNING id, slug, title, author, category, status,
                          current_page, total_pages, rating, accent_color,
                          public_takeaway, quote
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
                .query(BookRow.class)
                .single();
            return toResponse(row, List.of(), true);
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
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                RETURNING id, slug, title, author, category, status,
                          current_page, total_pages, rating, accent_color,
                          public_takeaway, quote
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
            List<BookChapterDto> chapters = loadChapters(row.id());
            return toResponse(row, chapters, true);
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
            INSERT INTO book_chapter (book_id, title, summary)
            VALUES (:bookId, :title, :summary)
            RETURNING id, book_id, title, summary
            """)
            .param("bookId", exists)
            .param("title", trim(req.title()))
            .param("summary", trim(req.summary()))
            .query(ChapterRow.class)
            .single();
        return new BookChapterDto(ch.id(), ch.title(), ch.summary());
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
            SET title = :title, summary = :summary
            WHERE id = :chapterId AND book_id = :bookId
            RETURNING id, book_id, title, summary
            """)
            .param("chapterId", chapterId)
            .param("bookId", bookId)
            .param("title", trim(req.title()))
            .param("summary", trim(req.summary()))
            .query(ChapterRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return new BookChapterDto(ch.id(), ch.title(), ch.summary());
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

    private List<BookResponse> loadBooks(boolean includeChapters) {
        List<BookRow> rows = jdbc.sql("""
            SELECT id, slug, title, author, category, status,
                   current_page, total_pages, rating, accent_color,
                   public_takeaway, quote
            FROM book_item
            ORDER BY id ASC
            """).query(BookRow.class).list();

        List<ChapterRow> allChapters = jdbc.sql(
            "SELECT id, book_id, title, summary FROM book_chapter ORDER BY id ASC"
        ).query(ChapterRow.class).list();

        return rows.stream().map(row -> {
            List<BookChapterDto> chs = allChapters.stream()
                .filter(c -> c.bookId() == row.id())
                .map(c -> new BookChapterDto(c.id(), c.title(), c.summary()))
                .toList();
            return toResponse(row, chs, includeChapters);
        }).toList();
    }

    private List<BookChapterDto> loadChapters(long bookId) {
        return jdbc.sql("SELECT id, book_id, title, summary FROM book_chapter WHERE book_id = :bookId ORDER BY id ASC")
            .param("bookId", bookId)
            .query(ChapterRow.class)
            .list()
            .stream()
            .map(c -> new BookChapterDto(c.id(), c.title(), c.summary()))
            .toList();
    }

    private BookResponse toResponse(BookRow r, List<BookChapterDto> chapters, boolean includeChapters) {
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
            chapters.size(),
            includeChapters ? chapters : List.of(),
            List.of()
        );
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

    private static String slugify(String input) {
        String s = input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        return s.length() > 64 ? s.substring(0, 64).replaceAll("-+$", "") : s;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }
}
