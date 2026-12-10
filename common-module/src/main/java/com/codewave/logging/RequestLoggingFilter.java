package com.codewave.logging;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * One access-log line per HTTP request: "HTTP GET /api/users/me -> 200 in 12 ms".
 * <p>
 * Runs just inside the tracing (observation) filter, so the line carries the request's traceId/spanId,
 * and before Spring Security, so rejected requests (401/403) are logged too.
 * In Splunk: {@code index=food_delivery log.logger="com.codewave.logging.RequestLoggingFilter"}.
 */
public class RequestLoggingFilter extends OncePerRequestFilter implements Ordered {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long start = System.nanoTime();
        try {
            chain.doFilter(request, response);
        } finally {
            long ms = (System.nanoTime() - start) / 1_000_000;
            String query = request.getQueryString() == null ? "" : "?" + request.getQueryString();
            int status = response.getStatus();
            String line = "HTTP {} {}{} -> {} in {} ms";
            if (status >= 500) log.error(line, request.getMethod(), request.getRequestURI(), query, status, ms);
            else if (status >= 400) log.warn(line, request.getMethod(), request.getRequestURI(), query, status, ms);
            else log.info(line, request.getMethod(), request.getRequestURI(), query, status, ms);
        }
    }

    /** Health checks and Prometheus scrapes would flood the logs. */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/actuator");
    }

    /** After the observation filter (HIGHEST_PRECEDENCE + 1), before Spring Security (-100). */
    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }
}
