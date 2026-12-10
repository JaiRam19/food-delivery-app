package com.codewave.productservice.kafka.ecs_communication_consumer;

import com.codewave.productservice.client.EcsClient;
import com.codewave.productservice.dto.ecs.EcsMemberDetailsPayload;
import com.codewave.productservice.dto.ecs.MemberPersonalInfo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class DemographicEventsConsumer {

    private final EcsClient ecsClient;

    @KafkaListener(
            groupId = "product-service-group",
            topics = "demographic-events"
    )
    public void consumeNameChangeEvent(@Payload EcsEvents event){
        log.info("----------------------------------------------");
        log.info("Received EcsEvents!!");
        log.info("----------------------------------------------");
        log.info("System      : {}", event.getSystem());
        log.info("Event Id    : {}", event.getEventId());
        log.info("Event Type  : {}", event.getEventType());
        log.info("Group Number: {}", event.getContractId());
        log.info("Agreement   : {}", event.getAgreementId());
        log.info("Member Id   : {}", event.getMemberId());
        log.info("Timestamp   : {}", event.getTimeStamp());
        log.info("----------------------------------------------");

        EcsMemberDetailsPayload request = new EcsMemberDetailsPayload();
        request.setGroupNumber(event.getContractId());
        request.setMemberId(event.getMemberId());

        MemberPersonalInfo updatedNames = ecsClient.callEcsServiceForPersonalInfo(request);
        log.info("---------------------------------------------");
        log.info("Updated Member Details!!");
        log.info("-------------------------------------------");
        log.info("Suffix     : {}", updatedNames.getSuffix());
        log.info("First Name : {}", updatedNames.getFirstName());
        log.info("Last Name  : {}", updatedNames.getLastName());
        log.info("Middle Name: {}", updatedNames.getMiddle());
        log.info("Prefix     : {}", updatedNames.getPrefix());
        log.info("-------------------------------------------");
    }
}
