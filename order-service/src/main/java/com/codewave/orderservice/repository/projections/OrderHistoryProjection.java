package com.codewave.orderservice.repository.projections;

import java.time.LocalDate;

public interface OrderHistoryProjection {
    Long getOrderId();
    Double getTotalAmount();
    LocalDate getOrderDate();
    String getStatus();
}
