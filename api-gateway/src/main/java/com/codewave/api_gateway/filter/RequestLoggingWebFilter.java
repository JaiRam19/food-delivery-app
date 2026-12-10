package com.codewave.api_gateway.filter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/**
 * One access-log line per request entering the gateway: "HTTP GET /api/users/me -> 200 in 35 ms".
 * Runs before Spring Security (-100), so 401/403 are logged too. The traceId/spanId in the line comes from
 * spring.reactor.context-propagation=auto, and is the same traceId the downstream services log.
 */

@Component
public class RequestLoggingWebFilter implements WebFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(RequestLoggingWebFilter.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String path = exchange.getRequest().getURI().getRawPath();
        if (path.startsWith("/actuator")) return chain.filter(exchange);
        long start = System.nanoTime();
        return chain.filter(exchange).doOnEach(signal -> {
            if (!signal.isOnComplete() && !signal.isOnError()) return;
            long ms = (System.nanoTime() - start) / 1_000_000;
            String query = exchange.getRequest().getURI().getRawQuery();
            HttpStatusCode code = exchange.getResponse().getStatusCode();
            int status = signal.isOnError() ? 500 : code == null ? 200 : code.value();
            String line = "HTTP {} {}{} -> {} in {} ms";
            Object[] args = {exchange.getRequest().getMethod(), path, query == null ? "" : "?" + query, status, ms};
            if (status >= 500) log.error(line, args);
            else if (status >= 400) log.warn(line, args);
            else log.info(line, args);
        });
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }
}
