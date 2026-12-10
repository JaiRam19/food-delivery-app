package com.codewave.orderservice.kafka.producer;

import com.codewave.events.OrderCreatedEvent;
import com.codewave.events.OrderEvent;
import com.codewave.orderservice.exception.APIException;
import com.codewave.util.EventTypes;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Service
@RequiredArgsConstructor
public class OrderEventProducer {

    private final KafkaTemplate<String, OrderCreatedEvent> kafkaTemplate;
    private static final String TOPIC = "order-events";

    public void publishOrderCreatedEvent(OrderEvent order){

//        try{
//            // Send message with order ID as key (for partitioning)
//            CompletableFuture<SendResult<String, Object>> future = kafkaTemplate
//                    .send(TOPIC, String.valueOf(order.getOrderId()), order);
//
//            // Handle success/failure asynchronously
//            future.whenComplete((result, ex) -> {
//                if(ex == null){
//                    log.info("order event published successfully: {}, to partition: {}",
//                            order.getEventType(),
//                            result.getProducerRecord().partition());
//                }else{
//                    log.warn("Failed to publish order event: {}", order.getEventType());
//                }
//            });
//
//        }catch (Exception e){
//            throw new APIException("Exception occurred while publishing order event: "+order.getEventType());
//        }
    }

    public void publishOrderCreatedEventV2(OrderCreatedEvent event){
        log.info("OrderCreatedEventProducer::publishOrderCreatedEventV2 - method execution started");
        try{
            CompletableFuture<SendResult<String, OrderCreatedEvent>> future = kafkaTemplate.send(TOPIC, String.valueOf(event.getOrderId()), event);
            future.whenComplete((result, ex) -> {
                if(ex == null){
                    log.info("Order service produced OrderCreatedEvent with transaction id: {}", event.getTransactionId());
                    log.info("{} published successfully!, to the partition: {}",
                            EventTypes.ORDER_EVENT,
                            result.getProducerRecord().partition());
                }else{
                    log.error("Failed to publish event: {}", EventTypes.ORDER_EVENT);
                }
            });
        }catch (Exception e){
            throw new APIException(e.getMessage());
        }
        log.info("OrderCreatedEventProducer::publishOrderCreatedEventV2 - method execution ended");
    }
}
