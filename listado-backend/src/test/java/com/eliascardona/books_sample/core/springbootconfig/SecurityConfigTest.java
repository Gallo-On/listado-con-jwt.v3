package com.eliascardona.books_sample.core.springbootconfig;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

class SecurityConfigTest {

    @Test
    void mapsKeycloakRealmAdminRoleToSpringAuthority() {
        Jwt jwt = new Jwt(
                "test-token",
                Instant.now(),
                Instant.now().plusSeconds(60),
                Map.of("alg", "RS256"),
                Map.of(
                        "sub", "admin-user",
                        "realm_access", Map.of("roles", List.of("admin"))));

        var authentication = new SecurityConfig()
                .keycloakJwtAuthenticationConverter()
                .convert(jwt);

        assertTrue(authentication.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_ADMIN")));
    }

    @Test
    void doesNotGrantAdminAuthorityWhenRealmRoleIsMissing() {
        Jwt jwt = new Jwt(
                "test-token",
                Instant.now(),
                Instant.now().plusSeconds(60),
                Map.of("alg", "RS256"),
                Map.of("sub", "regular-user"));

        var authentication = new SecurityConfig()
                .keycloakJwtAuthenticationConverter()
                .convert(jwt);

        assertFalse(authentication.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_ADMIN")));
    }
}
