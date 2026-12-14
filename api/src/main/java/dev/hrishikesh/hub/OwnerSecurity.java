package dev.hrishikesh.hub;

import java.time.Instant;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Configuration
@RestController
public class OwnerSecurity {
    @Value("${hub.owner:}")
    private String owner;

    @Value("${hub.web-url:http://127.0.0.1:3000}")
    private String webUrl;

    private boolean allowed(Object principal) {
        if (owner.isBlank()) return false;
        if (principal instanceof OidcUser user) {
            return owner.equals(user.getSubject()) && user.getIdToken().getExpiresAt().isAfter(Instant.now());
        }
        return principal instanceof Jwt jwt && owner.equals(jwt.getSubject())
            && jwt.getExpiresAt() != null && jwt.getExpiresAt().isAfter(Instant.now());
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http, ObjectProvider<ClientRegistrationRepository> clients,
                                 ObjectProvider<JwtDecoder> decoders) throws Exception {
        String baseUrl = webUrl.replaceAll("/+$", "");
        String login = baseUrl + "/login";
        http.authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/public/**", "/actuator/health", "/error").permitAll()
            .requestMatchers("/api/owner/**").access((authentication, request) ->
                new AuthorizationDecision(allowed(authentication.get().getPrincipal())))
            .anyRequest().denyAll())
            .exceptionHandling(errors -> errors.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .logout(logout -> logout.logoutSuccessUrl(login + "?signedOut=1").deleteCookies("HUBSESSION"));
        if (clients.getIfAvailable() != null) {
            http.oauth2Login(oauth -> oauth.failureUrl(login + "?failed=1")
                .successHandler((request, response, authentication) -> {
                    if (!allowed(authentication.getPrincipal())) {
                        request.getSession().invalidate();
                        response.sendRedirect(login + "?denied=1");
                        return;
                    }
                    response.sendRedirect(baseUrl + "/");
                }));
        }
        if (decoders.getIfAvailable() != null) {
            http.oauth2ResourceServer(resource -> resource.jwt(jwt -> jwt.decoder(decoders.getObject())));
        }
        return http.build();
    }

    @GetMapping("/api/owner/session")
    public Map<String, String> session(CsrfToken csrf) {
        return Map.of("csrf", csrf.getToken());
    }
}
