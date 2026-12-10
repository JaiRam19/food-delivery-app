package com.codewave.productservice.repository;

import com.codewave.productservice.entity.Product;
import com.codewave.productservice.projections.ProductStockAndPriceProjection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    boolean existsByProductName(String productName);
    List<Product> findByProductCategory(String category);

    @Query("SELECT p.productCategory FROM Product p WHERE p.productId = :productId")
    Optional<String> findProductCategoryByProductId(@Param("productId") Long productId);

    @Query(value = """
                    SELECT  p.product_id AS productId,
                            p.price AS price,
                            p.stock AS stock
                    FROM products p
                    WHERE p.product_id IN :productIds
            """, nativeQuery = true)
    List<ProductStockAndPriceProjection> getStockAndPricesForProductIds(@Param("productIds") List<Long> productIds);

    @Modifying
    @Query("UPDATE Product p SET p.stock = :stock WHERE p.productId = :productId")
    void updateStock(@Param("productId") Long productId, @Param("stock") Long stock);
}

