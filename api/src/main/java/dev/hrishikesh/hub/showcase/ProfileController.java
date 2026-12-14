package dev.hrishikesh.hub.showcase;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
@RestController
@RequestMapping("/api/public/profile")
public class ProfileController {
    @GetMapping
    public Profile profile() {
        return new Profile("Hrishikesh Bharti", "Software engineer", List.of("Java", "Spring Boot", "PostgreSQL"));
    }
    public record Profile(String name, String role, List<String> skills) {}
}
