package com.codewave.orderservice.service;


import com.codewave.orderservice.dto.UserOrdersHistory;

public interface UserOrdersService {
    UserOrdersHistory getUserHistory(Long userId);

}
