package com.codewave.orderservice.interceptors;

import com.codewave.orderservice.util.AuthService;
import feign.RequestInterceptor;
import feign.RequestTemplate;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Component
@AllArgsConstructor
@Slf4j
public class FeignClientInterCeptor implements RequestInterceptor {

    private final AuthService authService;
    @Override
    public void apply(RequestTemplate requestTemplate) {
        log.info("Adding auth header to the request Template via interceptor");
        requestTemplate.header("Authorization", authService.getAuthToken());
    }
}
