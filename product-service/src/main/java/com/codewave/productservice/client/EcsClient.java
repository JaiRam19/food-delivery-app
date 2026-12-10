package com.codewave.productservice.client;

import com.codewave.productservice.dto.ecs.EcsMemberDetailsPayload;
import com.codewave.productservice.dto.ecs.MemberPersonalInfo;
import com.codewave.productservice.exception.APIException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class EcsClient {

    private final RestClient restClient;


    public MemberPersonalInfo callEcsServiceForPersonalInfo(EcsMemberDetailsPayload payload)
    {
        String url = "http://localhost:8082/mesecs/member/details/personal-info";
        return restClient.post()
                .uri(url)
                .body(payload)
                .contentType(MediaType.APPLICATION_JSON)
                .retrieve()
                .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
                    throw new APIException("Incorrect Payload", HttpStatus.BAD_REQUEST);
                })
                .onStatus(HttpStatusCode::is5xxServerError, (req, res) -> {
                    throw new APIException("Server Error", HttpStatus.INTERNAL_SERVER_ERROR);
                })
                .onStatus(HttpStatusCode::isError, (req, res) -> {
                    throw new APIException(new String(res.getBody().readAllBytes(), StandardCharsets.UTF_8), HttpStatus.INTERNAL_SERVER_ERROR);
                })
                .body(MemberPersonalInfo.class);
    }
}
