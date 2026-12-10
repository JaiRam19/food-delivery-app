package com.codewave.productservice.projections;

public interface ProductStockAndPriceProjection {
    Long getProductId();
    Double getPrice();
    Long getStock();
}
