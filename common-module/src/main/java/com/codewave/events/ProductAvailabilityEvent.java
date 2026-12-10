package com.codewave.events;

import lombok.*;

import java.util.UUID;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class ProductAvailabilityEvent {
    private String eventType;
    private Long orderId;
    private UUID transactionId;
    private String stockStatus;
    private Double totalOrderAmount;
}
