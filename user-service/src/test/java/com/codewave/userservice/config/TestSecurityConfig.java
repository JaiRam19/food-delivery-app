package com.codewave.userservice.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@TestConfiguration
public class TestSecurityConfig {

    @Bean
    @Primary
    public JwtDecoder jwtDecoder() {
        return token -> {
            Map<String, Object> claims = new HashMap<>();
            claims.put("sub", "test-user-123");
            claims.put("preferred_username", "testuser");
            claims.put("email", "test@example.com");
            claims.put("realm_access", Map.of("roles", List.of("ROLE_USER", "ROLE_ADMIN", "READ_PRIVILEGE", "WRITE_PRIVILEGE")));
            claims.put("scope", "openid profile email");

            Map<String, Object> headers = new HashMap<>();
            headers.put("alg", "none");
            headers.put("typ", "JWT");

            return new Jwt(
                    token,
                    Instant.now(),
                    Instant.now().plusSeconds(3600),
                    headers,
                    claims
            );
        };
    }
}
