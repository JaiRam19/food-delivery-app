//package com.codewave.orderservice.exception;
//
//import com.codewave.orderservice.util.CustomErrorResponse;
//import com.fasterxml.jackson.databind.ObjectMapper;
//import feign.Response;
//import feign.codec.ErrorDecoder;
//import lombok.extern.slf4j.Slf4j;
//import org.springframework.http.HttpStatus;
//import org.springframework.stereotype.Component;
//
//import java.io.IOException;
//import java.io.InputStream;
//import java.nio.charset.StandardCharsets;
//
//@Component
//@Slf4j
//public class CustomFeignErrorDecoder implements ErrorDecoder {
//
//    private final ErrorDecoder defaultErrorDecoder = new Default();
//
//    @Override
//    public Exception decode(String methodKey, Response response) {
//
//        log.error("Feign error: Method={}, Status={}", methodKey, response.status());
//        HttpStatus statusCode = HttpStatus.resolve(response.status());
//
//        if (statusCode == null) {
//            return defaultErrorDecoder.decode(methodKey, response);
//        }
//
//        //ObjectMapper mapper = new ObjectMapper();
//        //CustomErrorResponse errorDetails = mapper.readValue(response.body().asInputStream(), CustomErrorResponse.class);
//
//        CustomErrorResponse errorResponse = new CustomErrorResponse();
//        errorResponse.setErrorMessage(extractErrorMessage(response));
//        errorResponse.setStatus(HttpStatus.valueOf(response.status()));
//        return new APIException(errorResponse);
//    }
//
//    // Helper method to extract error message from response body
//    private String extractErrorMessage(Response response) {
//        if (response.body() == null) {
//            return null;
//        }
//
//        try (InputStream inputStream = response.body().asInputStream()) {
//            byte[] bodyData = inputStream.readAllBytes();
//            return new String(bodyData, StandardCharsets.UTF_8);
//        } catch (IOException e) {
//            log.warn("Failed to read error response body", e);
//            return null;
//        }
//    }
//}
