package com.codewave.orderservice.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class UserOrdersHistory {
    private Long userId;
    private String name;
    private String email;
    private String phone;
    private List<OrdersHistoryDto> orders;
}
