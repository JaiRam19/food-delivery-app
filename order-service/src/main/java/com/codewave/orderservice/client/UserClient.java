package com.codewave.orderservice.client;

import com.codewave.dto.userDto.UserDto;
import com.codewave.orderservice.exception.APIException;
import com.codewave.orderservice.util.AuthService;
import feign.FeignException;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

@Service
@RequiredArgsConstructor
@Setter
@Getter
@Slf4j
public class UserClient {

    private final RestTemplate restTemplate;
    private final AuthService authService;
    private final com.codewave.orderservice.service.UserClient userFeignClient;

    @Value("${user.service.url}")
    private String userServiceUrl;

    private static final String USER_SERVICE_CIRCUIT_BREAKER = "orderServiceCircuitBreaker";
    private static final String USER_SERVICE_RETRY = "orderServiceRetry";

    public Boolean isValidUser(Long userId){
        String url = userServiceUrl+"/validate/{userId}";

        //create header to pass auth header to the user service as it is authenticating users
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(authService.getAuthHeader());
        log.info("Auth header: {}", authService.getAuthHeader());

        //create entity to set headers
        HttpEntity<HttpHeaders> httpEntity = new HttpEntity<>(headers);

        try{
            return restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    httpEntity,
                    Boolean.class,
                    userId).getBody();
        }catch (Exception e){
            throw new APIException(e.getMessage());
        }
    }

    @Retry(name = USER_SERVICE_RETRY, fallbackMethod = "fallBackMethod")
    public UserDto getUserDetails(Long userId){
        //create get user url
        String url = userServiceUrl+"/{userId}";

        //create headers to pass auth token (jwt token)
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(authService.getAuthHeader());

        //create entity to set header
        HttpEntity<HttpHeaders> entity = new HttpEntity<>(headers);

        try{
           return restTemplate.exchange(url, HttpMethod.GET, entity, UserDto.class, userId).getBody();
        } catch (HttpClientErrorException.NotFound e){
            throw new APIException("User not found with user Id: "+userId);
        }catch (Exception e){
            throw new APIException("Exception occurred while calling user service", HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    @CircuitBreaker(name = USER_SERVICE_CIRCUIT_BREAKER, fallbackMethod = "fallBackMethod")
    public UserDto getUserDetailsThroughFeignClient(Long userId){
        try{
            return userFeignClient.getUserById(userId).getBody();
        } catch (FeignException.NotFound e) {
            throw new APIException("User with ID " + userId + " not found", HttpStatus.NOT_FOUND);
        }catch (FeignException.ServiceUnavailable e){
            throw new APIException("User service is unavailable", HttpStatus.SERVICE_UNAVAILABLE);
        }catch (FeignException e){
            throw new APIException(e.getMessage(), HttpStatus.SERVICE_UNAVAILABLE);
        }

    }

    public UserDto fallBackMethod(Long userId, Throwable throwable){
        log.error("Error while calling user service {}", throwable.getMessage());
        UserDto defaultUser = new UserDto();
        defaultUser.setUserId(userId);
        defaultUser.setFirstName("Jaya Ram");
        defaultUser.setLastName("Shankar");
        defaultUser.setEmail("jayaram@gamil.com");
        defaultUser.setPhoneNumber("78965412365");
        return defaultUser;
    }
}
