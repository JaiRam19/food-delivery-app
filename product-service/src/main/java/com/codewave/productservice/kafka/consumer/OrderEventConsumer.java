package com.codewave.productservice.kafka.consumer;

import com.codewave.events.OrderCreatedEvent;
import com.codewave.productservice.service.Impl.ProductAnalyzer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderEventConsumer {

    private final ProductAnalyzer analyzer;

    @KafkaListener(
            groupId = "product-service-group",
            topics = "order-events"
    )
    public void consumeOrderEvent(@Payload OrderCreatedEvent event){
        log.info("OrderEventConsumer::consumeOrderEvent method execution started");
        log.info("product service consuming OrderCreatedEvent with transaction Id: {}", event.getTransactionId());
        //we have user ordered items, so we need to check if the stock is available for the products/items in product database
        //if the stock is available then we need to calculate total amount and produce ProductAvailabilityEvent
        //so, for example if a user orders 10 items we need to get the available quantity and their prices to
        //  1. to validate the stock availability
        //  2. to calculate the total price
        //for that we need to hit the database for 10 times if we fetch a product details one by one
        //instead of that we can give all the productId get stock and their prices at once and validate stock and calculate
        //total price in that way we can reduce the DB calls
        analyzer.analyzeStockAndPrice(event);
        log.info("OrderEventConsumer::consumeOrderEvent method execution ended");
    }
}
