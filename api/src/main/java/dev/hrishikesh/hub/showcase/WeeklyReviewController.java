package dev.hrishikesh.hub.showcase;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Unified Owner Weekly Review endpoint aggregating reading time, habit goal completion,
 * published/updated Vault notes, Study Hub reviews, and Journal logs for a rolling window.
 */
@RestController
public class WeeklyReviewController {

    private final JdbcClient jdbc;
    private final ZoneId zoneId;

    public WeeklyReviewController(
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

    public record ReadingSessionItem(
        long id,
        long bookId,
        String bookSlug,
        String bookTitle,
        String sessionDate,
        int pagesRead,
        int minutes,
        String note,
        int currentPage,
        int totalPages
    ) {}

    public record ReadingSummary(
        int totalMinutes,
        int totalPages,
        int sessionCount,
        int booksTouched,
        List<ReadingSessionItem> sessions
    ) {}

    public record HabitGoalItem(
        long id,
        String slug,
        String name,
        String category,
        String trackingType,
        String unitLabel,
        int loggedAmount,
        int targetAmount,
        int completionPct,
        int activeDaysInWindow,
        int currentStreak,
        boolean isPrivate
    ) {}

    public record HabitSummary(
        int averageGoalCompletionPct,
        int goalsMetCount,
        int totalTracks,
        int totalLoggedMinutes,
        int totalCheckIns,
        int activeDays,
        List<HabitGoalItem> tracks
    ) {}

    public record VaultNoteSummaryItem(
        long id,
        String slug,
        String title,
        String topic,
        boolean published,
        Instant publishedAt,
        Instant updatedAt,
        List<String> tags
    ) {}

    public record VaultSummary(
        int publishedInWindowCount,
        int updatedInWindowCount,
        int draftCount,
        List<VaultNoteSummaryItem> publishedNotes,
        List<VaultNoteSummaryItem> recentlyUpdatedNotes
    ) {}

    public record StudyReviewItem(
        long id,
        String topic,
        String kind,
        String title,
        String status,
        String nextReviewDate,
        Instant lastReviewedAt
    ) {}

    public record JournalSummaryItem(
        long id,
        String entryDate,
        String title,
        String mood,
        String category,
        String highlights
    ) {}

    public record StudyAndJournalSummary(
        int studyReviewedCount,
        int studyDueCount,
        List<StudyReviewItem> studyReviewed,
        List<JournalSummaryItem> journalEntries
    ) {}

    public record WeeklyReviewResponse(
        String startDate,
        String endDate,
        int days,
        String timezone,
        ReadingSummary reading,
        HabitSummary habits,
        VaultSummary vault,
        StudyAndJournalSummary studyAndJournal
    ) {}

    private record ReadingRow(
        long id,
        long bookId,
        String bookSlug,
        String bookTitle,
        LocalDate sessionDate,
        int pagesRead,
        int minutes,
        String note,
        int currentPage,
        int totalPages
    ) {}

    private record HabitTrackRow(
        long id,
        String slug,
        String name,
        String category,
        String trackingType,
        String unitLabel,
        boolean isPrivate,
        int weeklyTargetMins
    ) {}

    private record HabitSessionRow(
        long habitId,
        LocalDate sessionDate,
        int minutes,
        String status
    ) {}

    private record VaultNoteRow(
        long id,
        String slug,
        String title,
        String topic,
        Timestamp publishedAt,
        Timestamp updatedAt,
        String tags
    ) {}

    private record StudyRow(
        long id,
        String topic,
        String kind,
        String title,
        String status,
        LocalDate nextReviewDate,
        Timestamp lastReviewedAt
    ) {}

    private record JournalRow(
        long id,
        LocalDate entryDate,
        String title,
        String mood,
        String category,
        String highlights
    ) {}

    @GetMapping("/api/owner/weekly-review")
    @Transactional(readOnly = true)
    public WeeklyReviewResponse weeklyReview(
        @RequestParam(name = "days", defaultValue = "7") int rawDays
    ) {
        int days = Math.max(1, Math.min(30, rawDays));
        LocalDate endDate = LocalDate.now(zoneId);
        LocalDate startDate = endDate.minusDays(days - 1L);
        Instant now = Instant.now();
        Timestamp windowStart = Timestamp.from(startDate.atStartOfDay(zoneId).toInstant());
        Timestamp windowEndExclusive = Timestamp.from(endDate.plusDays(1).atStartOfDay(zoneId).toInstant());

        ReadingSummary reading = loadReadingSummary(startDate, endDate);
        HabitSummary habits = loadHabitSummary(startDate, endDate, days);
        VaultSummary vault = loadVaultSummary(windowStart, windowEndExclusive, now);
        StudyAndJournalSummary studyAndJournal = loadStudyAndJournal(startDate, endDate, windowStart, windowEndExclusive);

        return new WeeklyReviewResponse(
            startDate.toString(),
            endDate.toString(),
            days,
            zoneId.getId(),
            reading,
            habits,
            vault,
            studyAndJournal
        );
    }

    private ReadingSummary loadReadingSummary(LocalDate startDate, LocalDate endDate) {
        List<ReadingRow> rows = jdbc.sql("""
            SELECT s.id, b.id AS book_id, b.slug AS book_slug, b.title AS book_title,
                   s.session_date, s.pages_read, s.minutes, s.note,
                   b.current_page, b.total_pages
            FROM book_session s
            JOIN book_item b ON b.id = s.book_id
            WHERE s.session_date >= :startDate AND s.session_date <= :endDate
            ORDER BY s.session_date DESC, s.id DESC
            """)
            .param("startDate", startDate)
            .param("endDate", endDate)
            .query(ReadingRow.class)
            .list();

        int totalMins = 0;
        int totalPages = 0;
        Set<Long> booksTouched = new HashSet<>();
        List<ReadingSessionItem> items = new ArrayList<>(rows.size());
        for (ReadingRow r : rows) {
            totalMins += r.minutes();
            totalPages += r.pagesRead();
            booksTouched.add(r.bookId());
            items.add(new ReadingSessionItem(
                r.id(),
                r.bookId(),
                r.bookSlug(),
                r.bookTitle(),
                r.sessionDate().toString(),
                r.pagesRead(),
                r.minutes(),
                r.note() != null ? r.note() : "",
                r.currentPage(),
                r.totalPages()
            ));
        }
        return new ReadingSummary(totalMins, totalPages, rows.size(), booksTouched.size(), items);
    }

    private HabitSummary loadHabitSummary(LocalDate startDate, LocalDate endDate, int days) {
        List<HabitTrackRow> tracks = jdbc.sql("""
            SELECT id, slug, name, category, tracking_type, unit_label, is_private, weekly_target_mins
            FROM habit_track
            ORDER BY id ASC
            """)
            .query(HabitTrackRow.class)
            .list();

        List<HabitSessionRow> allSessions = jdbc.sql("""
            SELECT habit_id, session_date, minutes, status
            FROM habit_session
            WHERE session_date <= :endDate
            """)
            .param("endDate", endDate)
            .query(HabitSessionRow.class)
            .list();

        Map<Long, List<HabitSessionRow>> byHabit = new HashMap<>();
        Set<LocalDate> overallActiveDays = new HashSet<>();
        int totalLoggedMinutes = 0;
        int totalCheckIns = 0;

        for (HabitSessionRow s : allSessions) {
            byHabit.computeIfAbsent(s.habitId(), k -> new ArrayList<>()).add(s);
            if ("done".equals(s.status())
                && !s.sessionDate().isBefore(startDate)
                && !s.sessionDate().isAfter(endDate)) {
                overallActiveDays.add(s.sessionDate());
                totalCheckIns += 1;
            }
        }

        List<HabitGoalItem> items = new ArrayList<>(tracks.size());
        int sumPct = 0;
        int goalsMet = 0;

        for (HabitTrackRow t : tracks) {
            List<HabitSessionRow> rows = byHabit.getOrDefault(t.id(), List.of());
            Set<LocalDate> allDoneDates = new HashSet<>();
            Set<LocalDate> windowDoneDates = new HashSet<>();
            int windowAmountSum = 0;

            for (HabitSessionRow s : rows) {
                if (!"done".equals(s.status())) continue;
                allDoneDates.add(s.sessionDate());
                if (!s.sessionDate().isBefore(startDate) && !s.sessionDate().isAfter(endDate)) {
                    windowDoneDates.add(s.sessionDate());
                    windowAmountSum += s.minutes();
                }
            }

            String type = t.trackingType() != null ? t.trackingType() : "duration";
            if ("duration".equals(type)) {
                totalLoggedMinutes += windowAmountSum;
            }

            int loggedAmount;
            int targetAmount;
            if ("check".equals(type) || "quit".equals(type)) {
                loggedAmount = windowDoneDates.size();
                int weeklyDays = Math.min(7, Math.max(1, t.weeklyTargetMins()));
                targetAmount = Math.max(1, (int) Math.round(weeklyDays * (days / 7.0)));
            } else {
                loggedAmount = windowAmountSum;
                targetAmount = Math.max(1, (int) Math.round(t.weeklyTargetMins() * (days / 7.0)));
            }

            int completionPct = Math.min(100, (int) Math.round((loggedAmount * 100.0) / targetAmount));
            sumPct += completionPct;
            if (completionPct >= 100) goalsMet += 1;

            int currentStreak = computeCurrentStreak(allDoneDates, endDate);

            items.add(new HabitGoalItem(
                t.id(),
                t.slug(),
                t.name(),
                t.category(),
                type,
                t.unitLabel() != null ? t.unitLabel() : "mins",
                loggedAmount,
                targetAmount,
                completionPct,
                windowDoneDates.size(),
                currentStreak,
                t.isPrivate()
            ));
        }

        int avgPct = tracks.isEmpty() ? 0 : (int) Math.round(sumPct / (double) tracks.size());
        return new HabitSummary(
            avgPct,
            goalsMet,
            tracks.size(),
            totalLoggedMinutes,
            totalCheckIns,
            overallActiveDays.size(),
            items
        );
    }

    private int computeCurrentStreak(Set<LocalDate> doneDates, LocalDate today) {
        if (doneDates.isEmpty()) return 0;
        LocalDate cursor = doneDates.contains(today) ? today : today.minusDays(1);
        int streak = 0;
        while (doneDates.contains(cursor)) {
            streak += 1;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    private VaultSummary loadVaultSummary(Timestamp windowStart, Timestamp windowEndExclusive, Instant now) {
        List<VaultNoteRow> publishedRows = jdbc.sql("""
            SELECT id, slug, title, topic, published_at, updated_at, tags
            FROM vault_note
            WHERE published_at IS NOT NULL
              AND published_at >= :windowStart
              AND published_at < :windowEnd
              AND published_at <= CURRENT_TIMESTAMP
            ORDER BY published_at DESC, id DESC
            """)
            .param("windowStart", windowStart)
            .param("windowEnd", windowEndExclusive)
            .query(VaultNoteRow.class)
            .list();

        List<VaultNoteRow> updatedRows = jdbc.sql("""
            SELECT id, slug, title, topic, published_at, updated_at, tags
            FROM vault_note
            WHERE updated_at >= :windowStart
              AND updated_at < :windowEnd
            ORDER BY updated_at DESC, id DESC
            LIMIT 20
            """)
            .param("windowStart", windowStart)
            .param("windowEnd", windowEndExclusive)
            .query(VaultNoteRow.class)
            .list();

        int draftCount = jdbc.sql("""
            SELECT COUNT(*)::int
            FROM vault_note
            WHERE published_at IS NULL OR published_at > CURRENT_TIMESTAMP
            """)
            .query(Integer.class)
            .single();

        List<VaultNoteSummaryItem> publishedNotes = publishedRows.stream()
            .map(r -> toVaultSummary(r, now))
            .toList();
        List<VaultNoteSummaryItem> updatedNotes = updatedRows.stream()
            .map(r -> toVaultSummary(r, now))
            .toList();

        return new VaultSummary(
            publishedNotes.size(),
            updatedNotes.size(),
            draftCount,
            publishedNotes,
            updatedNotes
        );
    }

    private VaultNoteSummaryItem toVaultSummary(VaultNoteRow r, Instant now) {
        Instant pub = r.publishedAt() != null ? r.publishedAt().toInstant() : null;
        Instant upd = r.updatedAt() != null ? r.updatedAt().toInstant() : now;
        boolean isPublished = pub != null && !pub.isAfter(now);
        return new VaultNoteSummaryItem(
            r.id(),
            r.slug(),
            r.title(),
            r.topic(),
            isPublished,
            pub,
            upd,
            parseTags(r.tags())
        );
    }

    private StudyAndJournalSummary loadStudyAndJournal(
        LocalDate startDate,
        LocalDate endDate,
        Timestamp windowStart,
        Timestamp windowEndExclusive
    ) {
        List<StudyRow> reviewed = jdbc.sql("""
            SELECT id, topic, kind, title, status, next_review_date, last_reviewed_at
            FROM study_note
            WHERE last_reviewed_at IS NOT NULL
              AND last_reviewed_at >= :windowStart
              AND last_reviewed_at < :windowEnd
            ORDER BY last_reviewed_at DESC, id DESC
            LIMIT 25
            """)
            .param("windowStart", windowStart)
            .param("windowEnd", windowEndExclusive)
            .query(StudyRow.class)
            .list();

        int dueCount = jdbc.sql("""
            SELECT COUNT(*)::int
            FROM study_note
            WHERE next_review_date IS NULL OR next_review_date <= :today
            """)
            .param("today", endDate)
            .query(Integer.class)
            .single();

        List<JournalRow> journals = jdbc.sql("""
            SELECT id, entry_date, title, mood, category, highlights
            FROM journal_entry
            WHERE entry_date >= :startDate AND entry_date <= :endDate
            ORDER BY entry_date DESC, id DESC
            """)
            .param("startDate", startDate)
            .param("endDate", endDate)
            .query(JournalRow.class)
            .list();

        return new StudyAndJournalSummary(
            reviewed.size(),
            dueCount,
            reviewed.stream()
                .map(s -> new StudyReviewItem(
                    s.id(),
                    s.topic(),
                    s.kind(),
                    s.title(),
                    s.status(),
                    s.nextReviewDate() != null ? s.nextReviewDate().toString() : null,
                    s.lastReviewedAt() != null ? s.lastReviewedAt().toInstant() : null
                ))
                .toList(),
            journals.stream()
                .map(j -> new JournalSummaryItem(
                    j.id(),
                    j.entryDate().toString(),
                    j.title(),
                    j.mood(),
                    j.category(),
                    j.highlights() != null ? j.highlights() : ""
                ))
                .toList()
        );
    }

    private static List<String> parseTags(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toList();
    }
}
