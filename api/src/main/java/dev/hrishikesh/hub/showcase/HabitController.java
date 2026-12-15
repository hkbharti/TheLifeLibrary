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
        int weeklyTargetMins,
        int weeklyActualMins,
        String accentColor,
        String icon,
        String lastSession
    ) {}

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

        int computedStreak = computeTrueStreak(existing.id(), LocalDate.now());
        int weeklyMins = jdbc.sql("""
            SELECT COALESCE(SUM(minutes), 0)::int
            FROM habit_session
            WHERE habit_id = :habitId AND session_date >= :weekStart
            """)
            .param("habitId", existing.id())
            .param("weekStart", LocalDate.now().minusDays(6))
            .query(Integer.class)
            .single();

        String updatedNote = note.isEmpty() ? existing.lastSession() : note;
        HabitRow updated = jdbc.sql("""
            UPDATE habit_track SET
                weekly_actual_mins = :weeklyMins,
                streak = :streak,
                last_session = :lastSession,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = :id
            RETURNING id, slug, name, category, streak, weekly_target_mins,
                      weekly_actual_mins, accent_color, icon, last_session
            """)
            .param("id", existing.id())
            .param("weeklyMins", weeklyMins)
            .param("streak", computedStreak)
            .param("lastSession", updatedNote)
            .query(HabitRow.class)
            .single();

        return toResponse(updated, true);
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
        return jdbc.sql("""
            SELECT id, slug, name, category, streak, weekly_target_mins,
                   weekly_actual_mins, accent_color, icon, last_session
            FROM habit_track
            ORDER BY id ASC
            """)
            .query(HabitRow.class)
            .list()
            .stream()
            .map(r -> toResponse(r, includePrivateJournal))
            .toList();
    }

    private HabitResponse toResponse(HabitRow r, boolean includePrivateJournal) {
        return new HabitResponse(
            r.id(),
            r.slug(),
            r.name(),
            r.category(),
            r.streak(),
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
