package com.codewave.orderservice.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
@AllArgsConstructor
public class OrdersHistoryDto {
    private Long orderId;
    private Double totalAmount;
    private LocalDate orderDate;
    private String status;
}
