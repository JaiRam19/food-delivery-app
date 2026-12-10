package com.codewave.productservice.kafka.ecs_communication_consumer;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class EcsEvents {
    private String system;
    private String eventType;
    private UUID eventId;
    private String memberId;
    private String agreementId;
    private String contractId;
    private String timeStamp;
}
