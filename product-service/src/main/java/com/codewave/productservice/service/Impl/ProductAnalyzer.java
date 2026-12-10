package com.codewave.productservice.service.Impl;

import com.codewave.events.OrderCreatedEvent;
import com.codewave.events.OrderItems;
import com.codewave.events.ProductAvailabilityEvent;
import com.codewave.productservice.exception.APIException;
import com.codewave.productservice.kafka.producer.ProductAvailabilityEventProducer;
import com.codewave.productservice.projections.ProductStockAndPriceProjection;
import com.codewave.productservice.repository.ProductRepository;
import com.codewave.util.EventTypes;
import com.codewave.util.InventoryStatus;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductAnalyzer {

    private final ProductRepository repository;
    private final ProductAvailabilityEventProducer productAvailabilityEventProducer;

    @Transactional
    public void analyzeStockAndPrice(OrderCreatedEvent order){
        log.info("ProductAnalyzer::analyzeStockAndPrice - method execution started");
        //extract product ids from ordered products
        List<Long> productIds = order.getOrderedItems().stream().map(OrderItems::getProductId).toList();

        List<ProductStockAndPriceProjection> availableProducts;

        try{
            //get only productId, stock and prices for extracted product ids from database
            availableProducts = repository.getStockAndPricesForProductIds(productIds);
            log.info("Stock and prices are fetched successfully form database");
        }catch (Exception ex){
            log.warn("Failed to fetch stock and prices for ordered products");
            throw new APIException("Exception occurred while getting products stock and prices", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        //we need to check user ordered product quantities against database quantities to know whether we have available stock or not
        //so for that store productId and Stock into a Map for lookup
        Map<Long, Long> orderedProducts = order.getOrderedItems().stream().collect(Collectors.toMap(OrderItems::getProductId, OrderItems::getQuantity));

        //checking ordered stock against inventory
        boolean stockAvailable = checkStockAgainstInventory(availableProducts, orderedProducts);

        //if the all products stock is available then calculate the total price
        double totalAmount = 0;
        if(stockAvailable){
            log.info("Stock is available for ordered products");
            totalAmount = calculateTotalAmount(availableProducts, orderedProducts);
            try{
                //update the stock in inventory
                updateInventory(orderedProducts, availableProducts);
                log.info("inventory is updated with new stock");

                produceStockAvailabilityEvent(order.getTransactionId(), totalAmount, InventoryStatus.AVAILABLE, order.getOrderId());
            }catch (Exception e){
                log.warn("Failed to update the inventory for ordered products");
                throw new APIException("Exception occurred while updating the stock in inventory", HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }else{
            log.error("Stock is Not available for the ordered products at the moment");
            produceStockAvailabilityEvent(order.getTransactionId(), totalAmount, InventoryStatus.NOT_AVAILABLE, order.getOrderId());
        }
        log.info("ProductAnalyzer::analyzeStockAndPrice - method execution ended");
    }

    private void updateInventory(Map<Long, Long> orderedProducts,  List<ProductStockAndPriceProjection> availableProducts) {
        availableProducts
                .forEach(availableProduct -> {
                    Long availableQuantity = availableProduct.getStock();
                    Long remainingStock = availableQuantity - orderedProducts.get(availableProduct.getProductId());
                    repository.updateStock(availableProduct.getProductId(), remainingStock);
                });
    }

    private void produceStockAvailabilityEvent(UUID transactionId, double totalAmount, InventoryStatus status, Long orderId) {
        log.info("ProductAnalyzer::produceStockAvailabilityEvent - method execution started");
        ProductAvailabilityEvent stockAvailabilityEvent = ProductAvailabilityEvent.builder()
                .eventType(String.valueOf(EventTypes.STOCK_AVAILABLE_EVENT))
                .stockStatus(String.valueOf(status))
                .totalOrderAmount(totalAmount)
                .transactionId(transactionId)
                .orderId(orderId)
                .build();
        log.info("ProductAnalyzer::produceStockAvailabilityEvent - method execution ended");
        productAvailabilityEventProducer.produceProductAvailabilityEvent(stockAvailabilityEvent);
    }

    private double calculateTotalAmount(List<ProductStockAndPriceProjection> availableProducts, Map<Long, Long> orderedProducts) {
        return availableProducts.stream()
                .mapToDouble(inventory ->
                        orderedProducts.get(inventory.getProductId()) * inventory.getPrice())
                .sum();
    }

    private boolean checkStockAgainstInventory(List<ProductStockAndPriceProjection> availableProducts, Map<Long, Long> orderedProducts) {
        return availableProducts.stream()
                .allMatch(inventory ->
                        orderedProducts.get(inventory.getProductId()) <= inventory.getStock());
    }
}
