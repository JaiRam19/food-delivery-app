package com.codewave.events;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;


@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class OrderCreatedEvent {
    private UUID transactionId;
    private String eventType;
    private Long orderId;
    private Long userId; // can be helpful to the product service if it wants to apply discount based on the
                        // user profile/subscription so that it can fetch those details using userId
    private List<OrderItems> orderedItems;
    private LocalDateTime orderDateTime;
}
