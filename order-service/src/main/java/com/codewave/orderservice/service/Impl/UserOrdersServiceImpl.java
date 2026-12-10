package com.codewave.orderservice.service.Impl;

import com.codewave.dto.userDto.UserDto;
import com.codewave.orderservice.client.UserClient;
import com.codewave.orderservice.dto.OrdersHistoryDto;
import com.codewave.orderservice.dto.UserOrdersHistory;
import com.codewave.orderservice.repository.OrderRepository;
import com.codewave.orderservice.repository.projections.OrderHistoryProjection;
import com.codewave.orderservice.service.UserOrdersService;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Slf4j
@AllArgsConstructor
public class UserOrdersServiceImpl implements UserOrdersService {

    private final OrderRepository repository;
    private final UserClient userClient;


    @Override
    public UserOrdersHistory getUserHistory(Long userId) {
        //get order details for the user
        List<OrderHistoryProjection> orderHistoryProjections = repository.getUserOrdersHistory(userId);

        //convert to dto
        List<OrdersHistoryDto> historyDto = orderHistoryProjections.stream()
                .map(history -> new OrdersHistoryDto(
                        history.getOrderId(),
                        history.getTotalAmount(),
                        history.getOrderDate(),
                        history.getStatus())).
                toList();


        //make a rest template call to get user details
        //UserDto userDetails = userClient.getUserDetails(userId);// --> calling user service by using Rest template
        UserDto userDetails = userClient.getUserDetailsThroughFeignClient(userId); // --> calling user service by using Feign client

        //create User order history object to send to client
        return UserOrdersHistory.builder()
                .userId(userId)
                .name(userDetails.getFirstName())
                .email(userDetails.getEmail())
                .phone(userDetails.getPhoneNumber())
                .orders(historyDto)
                .build();
    }

}
