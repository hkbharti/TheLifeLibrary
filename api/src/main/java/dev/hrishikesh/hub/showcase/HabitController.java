package dev.hrishikesh.hub.showcase;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class HabitController {
    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static final List<String> ALLOWED_ICONS = List.of("code-2", "book-open", "dumbbell", "server");

    private final JdbcClient jdbc;

    public HabitController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public record HabitRow(
        long id,
        String slug,
        String name,
        String category,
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
        int streak,
        int longestStreak,
        int weeklyTargetMins,
        int weeklyActualMins,
        String accentColor,
        String icon,
        String lastSession
    ) {}

    public record HabitSessionDto(long id, String sessionDate, int minutes, String note) {}

    private record HabitSessionRow(long id, LocalDate sessionDate, int minutes, String note) {}

    private record HabitDateRow(long habitId, LocalDate sessionDate) {}

    public record HabitRequest(
        String slug,
        String name,
        String category,
        Integer weeklyTargetMins,
        String accentColor,
        String icon
    ) {}

    public record SessionRequest(Integer minutes, String note, String sessionDate) {}

    public record HeatmapDayDto(String date, int dsa, int reading, int hobbies) {}

    private record DailyCategoryRow(LocalDate sessionDate, String category, int totalMins) {}

    @GetMapping("/api/public/habits/heatmap")
    public List<HeatmapDayDto> heatmap() {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(363);

        List<DailyCategoryRow> rows = jdbc.sql("""
            SELECT s.session_date, h.category, SUM(s.minutes)::int AS total_mins
            FROM habit_session s
            JOIN habit_track h ON h.id = s.habit_id
            WHERE s.session_date >= :start AND s.session_date <= :end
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
            } else if ("hobbies".equals(cat) || "fitness".equals(cat)) {
                buckets[2] += r.totalMins();
            } else {
                buckets[0] += r.totalMins();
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
                    slug, name, category, streak, weekly_target_mins,
                    weekly_actual_mins, accent_color, icon, last_session, updated_at
                ) VALUES (
                    :slug, :name, :category, 0, :weeklyTargetMins,
                    0, :accentColor, :icon, '', CURRENT_TIMESTAMP
                )
                RETURNING id, slug, name, category, streak, weekly_target_mins,
                          weekly_actual_mins, accent_color, icon, last_session
                """)
                .param("slug", v.slug)
                .param("name", v.name)
                .param("category", v.category)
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
                    weekly_target_mins = :weeklyTargetMins,
                    accent_color = :accentColor,
                    icon = :icon,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = :id
                RETURNING id, slug, name, category, streak, weekly_target_mins,
                          weekly_actual_mins, accent_color, icon, last_session
                """)
                .param("id", id)
                .param("slug", v.slug)
                .param("name", v.name)
                .param("category", v.category)
                .param("weeklyTargetMins", v.weeklyTargetMins)
                .param("accentColor", v.accentColor)
                .param("icon", v.icon)
                .query(HabitRow.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
            return toResponse(row, true);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A habit with this slug already exists");
        }
    }

    @PostMapping("/api/owner/habits/{id}/sessions")
    @ResponseStatus(HttpStatus.CREATED)
    public HabitResponse logSession(@PathVariable long id, @RequestBody SessionRequest req) {
        int mins = req != null && req.minutes() != null ? req.minutes() : 30;
        if (mins <= 0 || mins > 600) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Minutes must be between 1 and 600");
        }
        String note = req != null ? trim(req.note()) : "";
        LocalDate date = LocalDate.now();
        if (req != null && !trim(req.sessionDate()).isEmpty()) {
            try {
                date = LocalDate.parse(trim(req.sessionDate()));
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sessionDate");
            }
        }

        HabitRow existing = jdbc.sql("""
            SELECT id, slug, name, category, streak, weekly_target_mins,
                   weekly_actual_mins, accent_color, icon, last_session
            FROM habit_track WHERE id = :id
            """)
            .param("id", id)
            .query(HabitRow.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        jdbc.sql("""
            INSERT INTO habit_session (habit_id, session_date, minutes, note)
            VALUES (:habitId, :sessionDate, :minutes, :note)
            """)
            .param("habitId", existing.id())
            .param("sessionDate", date)
            .param("minutes", mins)
            .param("note", note)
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
            SELECT id, session_date, minutes, note
            FROM habit_session
            WHERE habit_id = :habitId
            ORDER BY session_date DESC, id DESC
            LIMIT 30
            """)
            .param("habitId", id)
            .query(HabitSessionRow.class)
            .list()
            .stream()
            .map(r -> new HabitSessionDto(r.id(), r.sessionDate().toString(), r.minutes(), r.note()))
            .toList();
    }

    @PutMapping("/api/owner/habits/{id}/sessions/{sessionId}")
    public HabitResponse updateSession(
        @PathVariable long id,
        @PathVariable long sessionId,
        @RequestBody SessionRequest req
    ) {
        int mins = req != null && req.minutes() != null ? req.minutes() : 30;
        if (mins <= 0 || mins > 600) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Minutes must be between 1 and 600");
        }
        LocalDate date = LocalDate.now();
        if (req != null && !trim(req.sessionDate()).isEmpty()) {
            try {
                date = LocalDate.parse(trim(req.sessionDate()));
            } catch (Exception ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid sessionDate");
            }
        }
        String note = req != null ? trim(req.note()) : "";

        int updatedRows = jdbc.sql("""
            UPDATE habit_session
            SET session_date = :sessionDate, minutes = :minutes, note = :note
            WHERE id = :sessionId AND habit_id = :habitId
            """)
            .param("sessionDate", date)
            .param("minutes", mins)
            .param("note", note)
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

    private HabitRow recomputeHabitMetrics(long habitId, String fallbackLastSession) {
        LocalDate today = LocalDate.now();
        int computedStreak = computeTrueStreak(habitId, today);
        int weeklyMins = jdbc.sql("""
            SELECT COALESCE(SUM(minutes), 0)::int
            FROM habit_session
            WHERE habit_id = :habitId AND session_date >= :weekStart
            """)
            .param("habitId", habitId)
            .param("weekStart", today.minusDays(6))
            .query(Integer.class)
            .single();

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
            RETURNING id, slug, name, category, streak, weekly_target_mins,
                      weekly_actual_mins, accent_color, icon, last_session
            """)
            .param("id", habitId)
            .param("weeklyMins", weeklyMins)
            .param("streak", computedStreak)
            .param("lastSession", latestNote)
            .query(HabitRow.class)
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
        List<LocalDate> dates = jdbc.sql("""
            SELECT DISTINCT session_date
            FROM habit_session
            WHERE habit_id = :habitId AND session_date <= :today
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
        List<HabitRow> rows = jdbc.sql("""
            SELECT id, slug, name, category, streak, weekly_target_mins,
                   weekly_actual_mins, accent_color, icon, last_session
            FROM habit_track
            ORDER BY id ASC
            """)
            .query(HabitRow.class)
            .list();

        List<HabitDateRow> allDates = jdbc.sql("""
            SELECT DISTINCT habit_id, session_date
            FROM habit_session
            ORDER BY habit_id ASC, session_date ASC
            """)
            .query(HabitDateRow.class)
            .list();

        Map<Long, List<LocalDate>> datesByHabit = new HashMap<>();
        for (HabitDateRow d : allDates) {
            datesByHabit.computeIfAbsent(d.habitId(), k -> new ArrayList<>()).add(d.sessionDate());
        }

        return rows.stream()
            .map(r -> {
                int longest = Math.max(r.streak(), computeLongestStreak(datesByHabit.get(r.id())));
                return toResponse(r, longest, includePrivateJournal);
            })
            .toList();
    }

    private HabitResponse toResponse(HabitRow r, boolean includePrivateJournal) {
        List<LocalDate> dates = jdbc.sql("""
            SELECT DISTINCT session_date
            FROM habit_session
            WHERE habit_id = :habitId
            ORDER BY session_date ASC
            """)
            .param("habitId", r.id())
            .query(LocalDate.class)
            .list();
        int longest = Math.max(r.streak(), computeLongestStreak(dates));
        return toResponse(r, longest, includePrivateJournal);
    }

    private HabitResponse toResponse(HabitRow r, int longestStreak, boolean includePrivateJournal) {
        return new HabitResponse(
            r.id(),
            r.slug(),
            r.name(),
            r.category(),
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
        int target = req.weeklyTargetMins() != null && req.weeklyTargetMins() > 0 ? req.weeklyTargetMins() : 180;
        String color = trim(req.accentColor());
        if (!color.matches("^#[0-9a-fA-F]{6}$")) color = "#6366F1";
        String icon = trim(req.icon());
        if (!ALLOWED_ICONS.contains(icon)) icon = "code-2";

        return new ValidatedHabit(slug, name, category, target, color, icon);
    }

    private static String slugify(String input) {
        String s = input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        return s.length() > 64 ? s.substring(0, 64).replaceAll("-+$", "") : s;
    }

    private static String trim(String s) {
        return s == null ? "" : s.trim();
    }
}
