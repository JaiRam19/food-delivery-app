package com.codewave.analyticsService.config;

import feign.RequestInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.function.Supplier;

/**
 * Forwards the caller's "Authorization: Bearer ..." header on every Feign call,
 * so downstream services (behind the gateway / Keycloak) accept the request.
 */
@Configuration
public class FeignAuthForwardingConfig {

    @Bean
    public RequestInterceptor authForwardingInterceptor() {
        return template -> {
            RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
            if (attrs instanceof ServletRequestAttributes servletAttrs) {
                HttpServletRequest request = servletAttrs.getRequest();
                String auth = request.getHeader(HttpHeaders.AUTHORIZATION);
                if (auth != null && !template.headers().containsKey(HttpHeaders.AUTHORIZATION)) {
                    template.header(HttpHeaders.AUTHORIZATION, auth);
                }
            }
        };
    }

    /**
     * RequestContextHolder is thread-bound, so CompletableFuture.supplyAsync loses it.
     * Capture the attributes on the request thread and re-bind them inside the async task.
     */
    public static <T> Supplier<T> withRequestContext(RequestAttributes attrs, Supplier<T> task) {
        return () -> {
            RequestAttributes previous = RequestContextHolder.getRequestAttributes();
            RequestContextHolder.setRequestAttributes(attrs);
            try {
                return task.get();
            } finally {
                RequestContextHolder.setRequestAttributes(previous);
            }
        };
    }
}
