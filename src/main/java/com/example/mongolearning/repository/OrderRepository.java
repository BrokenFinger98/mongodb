package com.example.mongolearning.repository;

import com.example.mongolearning.document.Order;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Order repository
 *
 * Demonstrates:
 * - Query methods with multiple conditions
 * - Date range queries
 * - Enum field queries
 */
@Repository
public interface OrderRepository extends MongoRepository<Order, String> {

    // Find orders by customer ID
    List<Order> findByCustomerId(String customerId);

    // Find orders by status
    List<Order> findByStatus(Order.OrderStatus status);

    // Find orders by customer and status
    List<Order> findByCustomerIdAndStatus(String customerId, Order.OrderStatus status);

    // Find orders within date range
    List<Order> findByOrderDateBetween(LocalDateTime startDate, LocalDateTime endDate);

    // Custom query - find recent orders for customer
    @Query(value = "{ 'customer_id': ?0 }", sort = "{ 'order_date': -1 }")
    List<Order> findRecentOrdersByCustomer(String customerId);
}
