package com.codewave.orderservice.controller;


import com.codewave.orderservice.dto.UserOrdersHistory;
import com.codewave.orderservice.service.UserOrdersService;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@AllArgsConstructor
@RequestMapping("/api/orders/users")
@RestController
public class UserOrdersController {

    private UserOrdersService service;

    @GetMapping("/{userId}/history")
    public ResponseEntity<UserOrdersHistory> getOrderHistoryForAUser(@PathVariable("userId") Long userId){
        UserOrdersHistory userHistory = service.getUserHistory(userId);
        return ResponseEntity.ok(userHistory);
    }
}
