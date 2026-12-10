package com.codewave.orderservice.kafka.consumer;

import com.codewave.events.ProductAvailabilityEvent;
import com.codewave.orderservice.entity.OrderStatus;
import com.codewave.orderservice.exception.APIException;
import com.codewave.orderservice.repository.OrderRepository;
import com.codewave.util.EventTypes;
import com.codewave.util.InventoryStatus;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductAvailabilityEventConsumer {

    private final OrderRepository repository;

    @Transactional
    @KafkaListener(
            groupId = "order-service-group",
            topics = "product-events"
    )
    public void consumeProductAvailabilityEvent(@Payload ProductAvailabilityEvent event){
        log.info("ProductAvailabilityEventConsumer::consumeProductAvailabilityEvent - method execution started");
        log.info("Order service consuming ProductAvailabilityEvent with transaction id: {}", event.getTransactionId());
        if(event.getEventType().equalsIgnoreCase(String.valueOf(EventTypes.STOCK_AVAILABLE_EVENT))){
           try{
               if(event.getStockStatus().equalsIgnoreCase(String.valueOf(InventoryStatus.AVAILABLE))){
                   repository.updateOrderStatus(OrderStatus.CONFIRMED, event.getOrderId());
                   log.info("order status updated with {}", OrderStatus.CONFIRMED);
               }else {
                   repository.updateOrderStatus(OrderStatus.CANCELLED, event.getOrderId());
                   log.warn("order status updated with {}", OrderStatus.CANCELLED);
               }
           }catch (Exception e){
               log.warn("Failed order status update");
               throw new APIException(e.getMessage());
           }
        }
        log.info("ProductAvailabilityEventConsumer::consumeProductAvailabilityEvent - method execution ended");
    }
}
