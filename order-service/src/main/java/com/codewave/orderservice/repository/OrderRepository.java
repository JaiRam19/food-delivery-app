package com.codewave.orderservice.repository;


import com.codewave.orderservice.entity.Order;
import com.codewave.orderservice.entity.OrderStatus;
import com.codewave.orderservice.repository.projections.OrderHistoryProjection;
import jakarta.transaction.Transactional;
import org.jetbrains.annotations.NotNull;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("SELECT o.id FROM Order o WHERE o.userId = :userId")
    List<Long> findAllOrderIdsByUserId(@Param("userId") Long userId);

    boolean existsById(@NotNull Long orderId);

    @Query(value = "SELECT o FROM Order o WHERE FUNCTION('DATE', o.createdAt) BETWEEN :fromDate AND :endDate AND o.userId = :userId")
    List<Order> findByCreatedAtDateBetweenForSpecificUser(@Param("userId") Long userId, @Param("fromDate") LocalDate fromDate, @Param("endDate") LocalDate endDate);
    //List<Order> findByCreatedAtDateBetween(@Param("userId") Long userId, @Param("fromDate") LocalDate fromDate, @Param("endDate") LocalDate endDate);

    @Query(value = """
            SELECT  o.id                AS orderId,
                    o.total_amount      AS totalAmount,
                    o.created_at        AS orderDate,
                    o.status            AS status
            FROM orders o WHERE o.user_id = :userId
            """, nativeQuery = true)
    List<OrderHistoryProjection> getUserOrdersHistory(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE Order o SET o.status = :status WHERE o.id = :orderId")
    void updateOrderStatus(@Param("status") OrderStatus status, @Param("orderId") Long orderId);
}
