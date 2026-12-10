package com.codewave.orderservice.entity;

import lombok.Getter;

@Getter
public enum OrderStatus {
    PENDING("PENDING"),
    CONFIRMED("CONFIRMED"),
    SHIPPED("SHIPPED"),
    DELIVERED("DELIVERED"),
    CANCELLED("CANCELLED");

    // Getters to retrieve the values
    private final String status;

    // Constructor to assign values
    OrderStatus(String status) {
        this.status = status;
    }

}
