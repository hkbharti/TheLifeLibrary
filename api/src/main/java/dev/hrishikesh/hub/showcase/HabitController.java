package dev.hrishikesh.hub.showcase;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class HabitController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_ICONS = List.of(
        "code-2", "book-open", "dumbbell", "server",
        "shield", "heart", "flame", "brain", "moon", "sparkles"
    );
    private static final List<String> ALLOWED_TRACKING_TYPES = List.of("duration", "check", "quit", "count");

    private final JdbcClient jdbc;
    private final Clock clock;
    private final String hardResetPassword;

    public HabitController(
        JdbcClient jdbc,
        ObjectProvider<Clock> clockProvider,
        String timezone
    ) {
        this(jdbc, clockProvider, timezone, "");
    }

    @Autowired
    public HabitController(
        JdbcClient jdbc,
        ObjectProvider<Clock> clockProvider,
        @Value("${hub.timezone:Asia/Kolkata}") String timezone,
        @Value("${hub.hard-reset-password:}") String hardResetPassword
    ) {
        this.jdbc = jdbc;
        ZoneId zone;
        try {
            zone = ZoneId.of(timezone);
        } catch (Exception ex) {
            zone = ZoneId.of("UTC");
        }
        Clock provided = clockProvider.getIfAvailable();
        this.clock = provided != null ? provided.withZone(zone) : Clock.system(zone);
        this.hardResetPassword = hardResetPassword == null ? "" : hardResetPassword.trim();
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    public record HabitRow(
        long id,
        String slug,
        String name,
        String category,
        String trackingType,
        String unitLabel,
        boolean isPrivate,
        int streak,
        int weeklyTargetMins,
        int weeklyActualMins,
        String accentColor,
        String icon,
        String lastSession
    ) {}

    public record HabitResponse(
        long dbId,
        String id,
        String name,
        String category,
        String trackingType,
        String unitLabel,
        boolean isPrivate,
        boolean loggedToday,
        int streak,
        int longestStreak,
        int weeklyTargetMins,
        int weeklyActualMins,
        String accentColor,
        String icon,
        String lastSession
    ) {}

    public record HabitSessionDto(long id, String sessionDate, int minutes, String note, String mood, String status) {}

    private record HabitSessionRow(long id, LocalDate sessionDate, int minutes, String note, String mood, String status) {}

    private record HabitDailyAggregateRow(
        long habitId,
        LocalDate sessionDate,
        int doneMinutes,
        boolean hasDone,
        boolean hasSlip
    ) {}

    public record HabitRequest(
        String slug,
        String name,
        String category,
        String trackingType,
        String unitLabel,
        Boolean isPrivate,
        Integer weeklyTargetMins,
        String accentColor,
        String icon
    ) {}

    public record SessionRequest(Integer minutes, String note, String sessionDate, String mood, String status) {}

    public record ResetHabitRequest(String mode, String cutoffDate) {}

    public record HardResetRequest(String password, Boolean deleteTracks) {}

    public record HardResetResponse(int deletedSessions, int resetTracks, int deletedTracks) {}

    public record HeatmapDayDto(String date, int dsa, int reading, int hobbies) {}

    private record DailyCategoryRow(LocalDate sessionDate, String category, int totalMins) {}

    @GetMapping("/api/public/habits/heatmap")
    public List<HeatmapDayDto> publicHeatmap() {
        return loadHeatmap(false);
    }

    @GetMapping("/api/owner/habits/heatmap")
    public List<HeatmapDayDto> ownerHeatmap() {
        return loadHeatmap(true);
    }

    private List<HeatmapDayDto> loadHeatmap(boolean includePrivate) {
        LocalDate today = today();
        LocalDate start = today.minusDays(363);

        String privacyClause = includePrivate ? "" : "AND h.is_private = false\n";
        List<DailyCategoryRow> rows = jdbc.sql("""
            SELECT s.session_date,
                   h.category,
                   SUM(CASE WHEN h.tracking_type = 'duration' THEN s.minutes ELSE 20 END)::int AS total_mins
            FROM habit_session s
            JOIN habit_track h ON h.id = s.habit_id
            WHERE s.session_date >= :start
              AND s.session_date <= :end
              AND s.status = 'done'
            """ + privacyClause + """
            GROUP BY s.session_date, h.category
            """)
            .param("start", start)
            .param("end", today)
            .query(DailyCategoryRow.class)
            .list();

        Map<LocalDate, int[]> byDay = new HashMap<>();
        for (DailyCategoryRow r : rows) {
            int[] buckets = byDay.computeIfAbsent(r.sessionDate(), d -> new int[3]);
            String cat = r.category() == null ? "" : r.category().trim().toLowerCase(Locale.ROOT);
            if ("reading".equals(cat)) {
                buckets[1] += r.totalMins();
            } else if ("dsa".equals(cat) || "backend & java".equals(cat) || "system design".equals(cat) || "career".equals(cat)) {
                buckets[0] += r.totalMins();
            } else {
                buckets[2] += r.totalMins();
            }
        }

        List<HeatmapDayDto> out = new ArrayList<>(364);
        for (int i = 0; i < 364; i++) {
            LocalDate d = start.plusDays(i);
            int[] b = byDay.getOrDefault(d, new int[3]);
            out.add(new HeatmapDayDto(d.toString(), b[0], b[1], b[2]));
        }
        return out;
    }

    @GetMapping("/api/public/habits")
    public List<HabitResponse> listPublic() {
        return loadHabits(false);
    }

    @GetMapping("/api/owner/habits")
    public List<HabitResponse> listOwner() {
        return loadHabits(true);
    }

    @PostMapping("/api/owner/habits")
    @ResponseStatus(HttpStatus.CREATED)
    public HabitResponse create(@RequestBody HabitRequest req) {
        ValidatedHabit v = validate(req);
        try {
            HabitRow row = jdbc.sql("""
                INSERT INTO habit_track (
                    slug, name, category, tracking_type, unit_label, is_private,
                    streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session, updated_at
                ) VALUES (
                    :slug, :name, :category, :trackingType, :unitLabel, :isPrivate,
                    0, :weeklyTargetMins, 0, :accentColor, :icon, '', CURRENT_TIMESTAMP
                )
                RETURNING id, slug, name, category, tracking_type, unit_label, is_private,
                          streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
                """)
                .param("slug", v.slug)
                .param("name", v.name)
                .param("category", v.category)
                .param("trackingType", v.trackingType)
                .param("unitLabel", v.unitLabel)
                .param("isPrivate", v.isPrivate)
                .param("weeklyTargetMins", v.weeklyTargetMins)
                .param("accentColor", v.accentColor)
                .param("icon", v.icon)
                .query(HabitRow.class)
                .single();
            return toResponse(row, true);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A habit with this slug already exists");
        }
    }

    @PutMapping("/api/owner/habits/{id}")
    public HabitResponse update(@PathVariable long id, @RequestBody HabitRequest req) {
        ValidatedHabit v = validate(req);
        try {
            HabitRow row = jdbc.sql("""
                UPDATE habit_track SET
                    slug = :slug,
                    name = :name,
                    category = :category,
                    tracking_type = :trackingType,
                    unit_label = :unitLabel,
                    is_private = :isPrivate,
                    weekly_target_mins = :weeklyTargetMins,
                    accent_color = :accentColor,
                    icon = :icon,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                RETURNING id, slug, name, category, tracking_type, unit_label, is_private,
                          streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
                """)
                .param("id", id)
                .param("slug", v.slug)
                .param("name", v.name)
                .param("category", v.category)
                .param("trackingType", v.trackingType)
                .param("unitLabel", v.unitLabel)
                .param("isPrivate", v.isPrivate)
                .param("weeklyTargetMins", v.weeklyTargetMins)
                .param("accentColor", v.accentColor)
                .param("icon", v.icon)
                .query(HabitRow.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            return toResponse(recomputeHabitMetrics(row.id(), row.lastSession()), true);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A habit with this slug already exists");
        }
    }

    @PostMapping("/api/owner/habits/{id}/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public HabitResponse logSession(@PathVariable long id, @RequestBody SessionRequest req) {
        HabitRow existing = jdbc.sql("""
            SELECT id, slug, name, category, tracking_type, unit_label, is_private,
                   streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
            FROM habit_track WHERE id = :id
            """)
            .param("id", id)
            .query(HabitRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        String status = normalizeStatus(req != null ? req.status() : null);
        int amount = validateSessionAmount(existing.trackingType(), status, req != null ? req.minutes() : null);
        String note = req != null ? trim(req.note()) : "";
        String mood = req != null ? trim(req.mood()) : "";
        if (mood.length() > 32) mood = mood.substring(0, 32);
        LocalDate date = parseDateOrToday(req != null ? req.sessionDate() : null);

        jdbc.sql("""
            INSERT INTO habit_session (habit_id, session_date, minutes, note, mood, status)
            VALUES (:habitId, :sessionDate, :minutes, :note, :mood, :status)
            """)
            .param("habitId", existing.id())
            .param("sessionDate", date)
            .param("minutes", amount)
            .param("note", note)
            .param("mood", mood)
            .param("status", status)
            .update();

        return toResponse(recomputeHabitMetrics(existing.id(), note.isEmpty() ? existing.lastSession() : note), true);
    }

    @GetMapping("/api/owner/habits/{id}/sessions")
    public List<HabitSessionDto> listSessions(@PathVariable long id) {
        jdbc.sql("SELECT id FROM habit_track WHERE id = :id")
            .param("id", id)
            .query(Long.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        return jdbc.sql("""
            SELECT id, session_date, minutes, note, mood, status
            FROM habit_session
            WHERE habit_id = :habitId
            ORDER BY session_date DESC, id DESC
            LIMIT 40
            """)
            .param("habitId", id)
            .query(HabitSessionRow.class)
            .list()
            .stream()
            .map(r -> new HabitSessionDto(r.id(), r.sessionDate().toString(), r.minutes(), r.note(), r.mood(), r.status()))
            .toList();
    }

    @PutMapping("/api/owner/habits/{id}/sessions/{sessionId}")
    public HabitResponse updateSession(
        @PathVariable long id,
        @PathVariable long sessionId,
        @RequestBody SessionRequest req
    ) {
        HabitRow existing = jdbc.sql("""
            SELECT id, slug, name, category, tracking_type, unit_label, is_private,
                   streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
            FROM habit_track WHERE id = :id
            """)
            .param("id", id)
            .query(HabitRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        String status = normalizeStatus(req != null ? req.status() : null);
        int amount = validateSessionAmount(existing.trackingType(), status, req != null ? req.minutes() : null);
        LocalDate date = parseDateOrToday(req != null ? req.sessionDate() : null);
        String note = req != null ? trim(req.note()) : "";
        String mood = req != null ? trim(req.mood()) : "";
        if (mood.length() > 32) mood = mood.substring(0, 32);

        int updatedRows = jdbc.sql("""
            UPDATE habit_session
            SET session_date = :sessionDate, minutes = :minutes, note = :note, mood = :mood, status = :status
            WHERE id = :sessionId AND habit_id = :habitId
            """)
            .param("sessionDate", date)
            .param("minutes", amount)
            .param("note", note)
            .param("mood", mood)
            .param("status", status)
            .param("sessionId", sessionId)
            .param("habitId", id)
            .update();
        if (updatedRows == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return toResponse(recomputeHabitMetrics(id, null), true);
    }

    @DeleteMapping("/api/owner/habits/{id}/sessions/{sessionId}")
    public HabitResponse deleteSession(@PathVariable long id, @PathVariable long sessionId) {
        int deleted = jdbc.sql("DELETE FROM habit_session WHERE id = :sessionId AND habit_id = :habitId")
            .param("sessionId", sessionId)
            .param("habitId", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return toResponse(recomputeHabitMetrics(id, null), true);
    }

    @PostMapping("/api/owner/habits/{id}/reset")
    public HabitResponse resetHabit(@PathVariable long id, @RequestBody(required = false) ResetHabitRequest req) {
        jdbc.sql("SELECT id FROM habit_track WHERE id = :id")
            .param("id", id)
            .query(Long.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        String mode = req != null ? trim(req.mode()).toLowerCase(Locale.ROOT) : "all";
        if ("from_date".equals(mode)) {
            LocalDate cutoff = parseDateOrToday(req.cutoffDate());
            jdbc.sql("DELETE FROM habit_session WHERE habit_id = :habitId AND session_date >= :cutoff")
                .param("habitId", id)
                .param("cutoff", cutoff)
                .update();
        } else if ("until_date".equals(mode)) {
            LocalDate cutoff = parseDateOrToday(req.cutoffDate());
            jdbc.sql("DELETE FROM habit_session WHERE habit_id = :habitId AND session_date <= :cutoff")
                .param("habitId", id)
                .param("cutoff", cutoff)
                .update();
        } else {
            jdbc.sql("DELETE FROM habit_session WHERE habit_id = :habitId")
                .param("habitId", id)
                .update();
        }

        return toResponse(recomputeHabitMetrics(id, ""), true);
    }

    private HabitRow recomputeHabitMetrics(long habitId, String fallbackLastSession) {
        LocalDate today = today();
        LocalDate weekStart = today.minusDays(6);
        String trackingType = jdbc.sql("SELECT tracking_type FROM habit_track WHERE id = :id")
            .param("id", habitId)
            .query(String.class)
            .single();

        int computedStreak = computeTrueStreak(habitId, today);
        int weeklyActual = computeWeeklyActual(habitId, trackingType, weekStart, today);

        String latestNote = jdbc.sql("""
            SELECT note FROM habit_session
            WHERE habit_id = :habitId AND note <> ''
            ORDER BY session_date DESC, id DESC
            LIMIT 1
            """)
            .param("habitId", habitId)
            .query(String.class)
            .optional()
            .orElse(fallbackLastSession != null ? fallbackLastSession : "");

        return jdbc.sql("""
            UPDATE habit_track SET
                weekly_actual_mins = :weeklyMins,
                streak = :streak,
                last_session = :lastSession,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
            RETURNING id, slug, name, category, tracking_type, unit_label, is_private,
                      streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
            """)
            .param("id", habitId)
            .param("weeklyMins", weeklyActual)
            .param("streak", computedStreak)
            .param("lastSession", latestNote)
            .query(HabitRow.class)
            .single();
    }

    private int computeWeeklyActual(long habitId, String trackingType, LocalDate weekStart, LocalDate today) {
        if ("check".equals(trackingType) || "quit".equals(trackingType)) {
            return jdbc.sql("""
                SELECT COUNT(DISTINCT session_date)::int
                FROM habit_session
                WHERE habit_id = :habitId
                  AND session_date >= :weekStart
                  AND session_date <= :today
                  AND status = 'done'
                  AND session_date NOT IN (
                      SELECT session_date FROM habit_session
                      WHERE habit_id = :habitId AND status = 'slip'
                  )
                """)
                .param("habitId", habitId)
                .param("weekStart", weekStart)
                .param("today", today)
                .query(Integer.class)
                .single();
        }
        return jdbc.sql("""
            SELECT COALESCE(SUM(minutes), 0)::int
            FROM habit_session
            WHERE habit_id = :habitId
              AND session_date >= :weekStart
              AND session_date <= :today
              AND status = 'done'
            """)
            .param("habitId", habitId)
            .param("weekStart", weekStart)
            .param("today", today)
            .query(Integer.class)
            .single();
    }

    private int computeLongestStreak(List<LocalDate> ascendingDates) {
        if (ascendingDates == null || ascendingDates.isEmpty()) return 0;
        int best = 1;
        int cur = 1;
        for (int i = 1; i < ascendingDates.size(); i++) {
            if (ascendingDates.get(i).equals(ascendingDates.get(i - 1).plusDays(1))) {
                cur++;
                if (cur > best) best = cur;
            } else if (!ascendingDates.get(i).equals(ascendingDates.get(i - 1))) {
                cur = 1;
            }
        }
        return best;
    }

    private int computeTrueStreak(long habitId, LocalDate today) {
        boolean slippedToday = Boolean.TRUE.equals(jdbc.sql("""
            SELECT EXISTS(
                SELECT 1 FROM habit_session
                WHERE habit_id = :habitId AND session_date = :today AND status = 'slip'
            )
            """)
            .param("habitId", habitId)
            .param("today", today)
            .query(Boolean.class)
            .single());
        if (slippedToday) return 0;

        List<LocalDate> dates = jdbc.sql("""
            SELECT DISTINCT session_date
            FROM habit_session
            WHERE habit_id = :habitId
              AND session_date <= :today
              AND status = 'done'
              AND session_date NOT IN (
                  SELECT session_date FROM habit_session
                  WHERE habit_id = :habitId AND status = 'slip'
              )
            ORDER BY session_date DESC
            """)
            .param("habitId", habitId)
            .param("today", today)
            .query(LocalDate.class)
            .list();
        if (dates.isEmpty()) return 0;

        Set<LocalDate> set = new HashSet<>(dates);
        LocalDate cursor = set.contains(today) ? today : (set.contains(today.minusDays(1)) ? today.minusDays(1) : null);
        if (cursor == null) return 0;

        int streak = 0;
        while (set.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    @PostMapping("/api/owner/habits/hard-reset")
    @Transactional
    public HardResetResponse hardResetAll(@RequestBody(required = false) HardResetRequest req) {
        if (hardResetPassword.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Hard reset password is not configured on the server. Set HUB_HARD_RESET_PASSWORD."
            );
        }
        String supplied = req == null || req.password() == null ? "" : req.password().trim();
        boolean matches = !supplied.isEmpty() && MessageDigest.isEqual(
            supplied.getBytes(StandardCharsets.UTF_8),
            hardResetPassword.getBytes(StandardCharsets.UTF_8)
        );
        if (!matches) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Incorrect hard reset password.");
        }

        int deletedSessions = jdbc.sql("DELETE FROM habit_session").update();
        if (req != null && Boolean.TRUE.equals(req.deleteTracks())) {
            int deletedTracks = jdbc.sql("DELETE FROM habit_track").update();
            return new HardResetResponse(deletedSessions, 0, deletedTracks);
        }

        int resetTracks = jdbc.sql("""
            UPDATE habit_track
            SET streak = 0,
                weekly_actual_mins = 0,
                last_session = '',
                updated_at = CURRENT_TIMESTAMP
            """).update();
        return new HardResetResponse(deletedSessions, resetTracks, 0);
    }

    @DeleteMapping("/api/owner/habits/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        int deleted = jdbc.sql("DELETE FROM habit_track WHERE id = :id")
            .param("id", id)
            .update();
        if (deleted == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
    }

    private List<HabitResponse> loadHabits(boolean includePrivateJournal) {
        String sql = includePrivateJournal
            ? """
              SELECT id, slug, name, category, tracking_type, unit_label, is_private,
                     streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
              FROM habit_track
              ORDER BY id ASC
              """
            : """
              SELECT id, slug, name, category, tracking_type, unit_label, is_private,
                     streak, weekly_target_mins, weekly_actual_mins, accent_color, icon, last_session
              FROM habit_track
              WHERE is_private = false
              ORDER BY id ASC
              """;
        List<HabitRow> rows = jdbc.sql(sql).query(HabitRow.class).list();
        if (rows.isEmpty()) {
            return List.of();
        }

        // Single grouped query across all habit sessions eliminates the 1 + 2N per-habit queries.
        List<HabitDailyAggregateRow> dailyRows = jdbc.sql("""
            SELECT habit_id,
                   session_date,
                   COALESCE(SUM(CASE WHEN status = 'done' THEN minutes ELSE 0 END), 0)::int AS done_minutes,
                   BOOL_OR(status = 'done') AS has_done,
                   BOOL_OR(status = 'slip') AS has_slip
            FROM habit_session
            GROUP BY habit_id, session_date
            ORDER BY habit_id ASC, session_date ASC
            """)
            .query(HabitDailyAggregateRow.class)
            .list();

        Map<Long, List<HabitDailyAggregateRow>> byHabit = new HashMap<>();
        for (HabitDailyAggregateRow d : dailyRows) {
            byHabit.computeIfAbsent(d.habitId(), k -> new ArrayList<>()).add(d);
        }

        LocalDate today = today();
        LocalDate weekStart = today.minusDays(6);

        return rows.stream()
            .map(r -> {
                List<HabitDailyAggregateRow> habitDays = byHabit.get(r.id());
                boolean hasSessions = habitDays != null && !habitDays.isEmpty();

                List<LocalDate> cleanDatesUpToToday = new ArrayList<>();
                boolean slippedToday = false;
                int weeklyDoneMinutes = 0;
                int weeklyCleanDays = 0;

                if (hasSessions) {
                    for (HabitDailyAggregateRow day : habitDays) {
                        LocalDate date = day.sessionDate();
                        if (date.equals(today) && day.hasSlip()) {
                            slippedToday = true;
                        }
                        if (!date.isAfter(today)) {
                            boolean cleanDone = day.hasDone() && !day.hasSlip();
                            if (cleanDone) {
                                cleanDatesUpToToday.add(date);
                                if (!date.isBefore(weekStart)) {
                                    weeklyCleanDays++;
                                }
                            }
                            if (!date.isBefore(weekStart)) {
                                weeklyDoneMinutes += day.doneMinutes();
                            }
                        }
                    }
                }

                int liveStreak = hasSessions
                    ? computeStreakFromDates(cleanDatesUpToToday, slippedToday, today)
                    : r.streak();
                boolean isDayBased = "check".equals(r.trackingType()) || "quit".equals(r.trackingType());
                int liveWeekly = hasSessions
                    ? (isDayBased ? weeklyCleanDays : weeklyDoneMinutes)
                    : r.weeklyActualMins();
                int longest = Math.max(liveStreak, computeLongestStreak(cleanDatesUpToToday));
                boolean loggedToday = !slippedToday && cleanDatesUpToToday.contains(today);

                HabitRow fresh = new HabitRow(
                    r.id(), r.slug(), r.name(), r.category(), r.trackingType(), r.unitLabel(),
                    r.isPrivate(), liveStreak, r.weeklyTargetMins(), liveWeekly,
                    r.accentColor(), r.icon(), r.lastSession()
                );
                return toResponse(fresh, longest, loggedToday, includePrivateJournal);
            })
            .toList();
    }

    private static int computeStreakFromDates(List<LocalDate> cleanDatesUpToToday, boolean slippedToday, LocalDate today) {
        if (slippedToday || cleanDatesUpToToday.isEmpty()) return 0;
        Set<LocalDate> set = new HashSet<>(cleanDatesUpToToday);
        LocalDate cursor = set.contains(today) ? today : (set.contains(today.minusDays(1)) ? today.minusDays(1) : null);
        if (cursor == null) return 0;
        int streak = 0;
        while (set.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    private HabitResponse toResponse(HabitRow r, boolean includePrivateJournal) {
        LocalDate today = today();
        LocalDate weekStart = today.minusDays(6);
        List<LocalDate> dates = jdbc.sql("""
            SELECT DISTINCT session_date
            FROM habit_session
            WHERE habit_id = :habitId
              AND session_date <= :today
              AND status = 'done'
              AND session_date NOT IN (
                  SELECT session_date FROM habit_session
                  WHERE habit_id = :habitId AND status = 'slip'
              )
            ORDER BY session_date ASC
            """)
            .param("habitId", r.id())
            .param("today", today)
            .query(LocalDate.class)
            .list();
        boolean hasSessions = Boolean.TRUE.equals(
            jdbc.sql("SELECT EXISTS(SELECT 1 FROM habit_session WHERE habit_id = :habitId)")
                .param("habitId", r.id())
                .query(Boolean.class)
                .single()
        );
        int liveStreak = hasSessions ? computeTrueStreak(r.id(), today) : r.streak();
        int liveWeekly = hasSessions ? computeWeeklyActual(r.id(), r.trackingType(), weekStart, today) : r.weeklyActualMins();
        int longest = Math.max(liveStreak, computeLongestStreak(dates));
        boolean loggedToday = dates.contains(today);
        HabitRow fresh = new HabitRow(
            r.id(), r.slug(), r.name(), r.category(), r.trackingType(), r.unitLabel(),
            r.isPrivate(), liveStreak, r.weeklyTargetMins(), liveWeekly,
            r.accentColor(), r.icon(), r.lastSession()
        );
        return toResponse(fresh, longest, loggedToday, includePrivateJournal);
    }

    private HabitResponse toResponse(HabitRow r, int longestStreak, boolean loggedToday, boolean includePrivateJournal) {
        return new HabitResponse(
            r.id(),
            r.slug(),
            r.name(),
            r.category(),
            r.trackingType(),
            r.unitLabel(),
            r.isPrivate(),
            loggedToday,
            r.streak(),
            longestStreak,
            r.weeklyTargetMins(),
            r.weeklyActualMins(),
            r.accentColor(),
            r.icon(),
            includePrivateJournal ? r.lastSession() : ""
        );
    }

    private record ValidatedHabit(
        String slug,
        String name,
        String category,
        String trackingType,
        String unitLabel,
        boolean isPrivate,
        int weeklyTargetMins,
        String accentColor,
        String icon
    ) {}

    private static ValidatedHabit validate(HabitRequest req) {
        if (req == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String name = trim(req.name());
        if (name.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Habit name is required");
        }
        String rawSlug = trim(req.slug());
        String slug = rawSlug.isEmpty() ? slugify(name) : rawSlug.toLowerCase(Locale.ROOT);
        if (!SLUG_PATTERN.matcher(slug).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid habit slug");
        }
        String category = trim(req.category()).isEmpty() ? "DSA" : trim(req.category());
        if (category.length() > 40) category = category.substring(0, 40);

        String trackingType = trim(req.trackingType()).toLowerCase(Locale.ROOT);
        if (!ALLOWED_TRACKING_TYPES.contains(trackingType)) {
            trackingType = "duration";
        }

        String defaultUnit = switch (trackingType) {
            case "check", "quit" -> "days";
            case "count" -> "reps";
            default -> "mins";
        };
        String unitLabel = trim(req.unitLabel()).isEmpty() ? defaultUnit : trim(req.unitLabel());
        if (unitLabel.length() > 20) unitLabel = unitLabel.substring(0, 20);

        boolean isPrivate = Boolean.TRUE.equals(req.isPrivate());

        int defaultTarget = ("check".equals(trackingType) || "quit".equals(trackingType)) ? 7 : ("count".equals(trackingType) ? 50 : 180);
        int target = req.weeklyTargetMins() != null && req.weeklyTargetMins() > 0 ? req.weeklyTargetMins() : defaultTarget;
        if (("check".equals(trackingType) || "quit".equals(trackingType)) && target > 7) {
            target = 7;
        }

        String color = trim(req.accentColor());
        if (!color.matches("^#[0-9a-fA-F]{6}$")) color = "#6366F1";
        String icon = trim(req.icon());
        if (!ALLOWED_ICONS.contains(icon)) icon = "code-2";

        return new ValidatedHabit(slug, name, category, trackingType, unitLabel, isPrivate, target, color, icon);
    }

    private static String normalizeStatus(String raw) {
        String s = trim(raw).toLowerCase(Locale.ROOT);
        return "slip".equals(s) ? "slip" : "done";
    }

    private static int validateSessionAmount(String trackingType, String status, Integer rawMinutes) {
        if ("slip".equals(status)) {
            return 0;
        }
        if ("check".equals(trackingType) || "quit".equals(trackingType)) {
            int val = rawMinutes != null ? rawMinutes : 1;
            return Math.max(1, Math.min(val, 600));
        }
        if ("count".equals(trackingType)) {
            int val = rawMinutes != null ? rawMinutes : 1;
            if (val <= 0 || val > 10000) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Count must be between 1 and 10000");
            }
            return val;
        }
        int mins = rawMinutes != null ? rawMinutes : 30;
        if (mins <= 0 || mins > 1440) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Minutes must be between 1 and 1440");
        }
        return mins;
    }

    private LocalDate parseDateOrToday(String rawDate) {
        String trimmed = trim(rawDate);
        if (trimmed.isEmpty()) return today();
        try {
            return LocalDate.parse(trimmed);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sessionDate");
        }
    }

    private static String slugify(String input) {
        String s = input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        return s.length() > 64 ? s.substring(0, 64).replaceAll("-+$", "") : s;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }
}
