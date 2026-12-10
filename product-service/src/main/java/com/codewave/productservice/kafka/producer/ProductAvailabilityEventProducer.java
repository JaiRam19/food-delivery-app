package com.codewave.productservice.kafka.producer;

import com.codewave.events.ProductAvailabilityEvent;
import com.codewave.productservice.exception.APIException;
import com.codewave.util.EventTypes;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;

import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductAvailabilityEventProducer {

    private final KafkaTemplate<String, ProductAvailabilityEvent> kafkaTemplate;

    private static final String TOPIC = "product-events";

    public void produceProductAvailabilityEvent(ProductAvailabilityEvent event){
        log.info("ProductAvailabilityEventProducer::produceProductAvailabilityEvent - method execution started");
       try{
           //produce the event into the topic
           CompletableFuture<SendResult<String, ProductAvailabilityEvent>> eventFuture = kafkaTemplate.send(TOPIC, String.valueOf(event.getOrderId()), event);

           //when the produce complete check the result and exception
           eventFuture.whenComplete((result, ex) -> {
               if(ex == null){
                   log.info("product service producing ProductAvailabilityEvent with transaction Id: {}", event.getTransactionId());
                   log.info("{} produced successfully!, in the partition {} of topic {}", EventTypes.STOCK_AVAILABLE_EVENT, result.getProducerRecord().partition(), result.getProducerRecord().topic());
               }else{
                   log.warn("Failed to publish the event {}", EventTypes.STOCK_AVAILABLE_EVENT);
               }
           });
       }catch (Exception e){
           log.warn("{} event publish failed", EventTypes.STOCK_AVAILABLE_EVENT);
           throw new APIException("Exception occurred while publishing event: "+EventTypes.STOCK_AVAILABLE_EVENT, HttpStatus.INTERNAL_SERVER_ERROR);
       }

        log.info("ProductAvailabilityEventProducer::produceProductAvailabilityEvent - method execution ended");
    }
}
