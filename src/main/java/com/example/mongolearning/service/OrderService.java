package com.example.mongolearning.service;

import com.example.mongolearning.document.Order;
import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.OrderRepository;
import com.example.mongolearning.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Order service
 *
 * Demonstrates:
 * - Multi-document transactions with @Transactional
 * - Complex business logic (order creation with stock updates)
 * - Status management
 * - Order item calculations
 * - Date range queries
 */
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * Create a new order with automatic stock deduction
     *
     * This method demonstrates MongoDB multi-document transactions
     * - Creates order document
     * - Updates stock for each product
     * - Rolls back if any operation fails
     *
     * @Transactional ensures atomicity across multiple collections
     */
    @Transactional
    public Order createOrder(String customerId, List<OrderItemRequest> itemRequests) {
        // Validate customer exists
        if (customerId == null || customerId.isEmpty()) {
            throw new IllegalArgumentException("Customer ID is required");
        }

        // Build order items and calculate total
        List<Order.OrderItem> orderItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (OrderItemRequest request : itemRequests) {
            // Find product and validate stock
            Product product = productRepository.findById(request.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Product not found: " + request.getProductId()));

            if (!product.getActive()) {
                throw new IllegalArgumentException(
                        "Product is not active: " + product.getName());
            }

            if (product.getStockQuantity() < request.getQuantity()) {
                throw new IllegalArgumentException(
                        "Insufficient stock for product: " + product.getName() +
                        " (Available: " + product.getStockQuantity() +
                        ", Requested: " + request.getQuantity() + ")");
            }

            // Calculate subtotal
            BigDecimal subtotal = product.getPrice()
                    .multiply(BigDecimal.valueOf(request.getQuantity()));

            // Build order item
            Order.OrderItem orderItem = Order.OrderItem.builder()
                    .productId(product.getId())
                    .productName(product.getName())
                    .quantity(request.getQuantity())
                    .price(product.getPrice())
                    .subtotal(subtotal)
                    .build();

            orderItems.add(orderItem);
            totalAmount = totalAmount.add(subtotal);

            // Deduct stock using atomic operation
            Query query = new Query(Criteria.where("_id").is(product.getId()));
            Update update = new Update()
                    .inc("stock_quantity", -request.getQuantity())
                    .set("updated_at", LocalDateTime.now());

            var result = mongoTemplate.updateFirst(query, update, Product.class);

            if (result.getModifiedCount() == 0) {
                throw new IllegalStateException(
                        "Failed to update stock for product: " + product.getName());
            }
        }

        // Create order
        Order order = Order.builder()
                .customerId(customerId)
                .items(orderItems)
                .totalAmount(totalAmount)
                .status(Order.OrderStatus.PENDING)
                .orderDate(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        return orderRepository.save(order);
    }

    /**
     * Find order by ID
     */
    public Optional<Order> findById(String orderId) {
        return orderRepository.findById(orderId);
    }

    /**
     * Find all orders for a customer
     */
    public List<Order> findByCustomerId(String customerId) {
        return orderRepository.findByCustomerId(customerId);
    }

    /**
     * Find orders by status
     */
    public List<Order> findByStatus(Order.OrderStatus status) {
        return orderRepository.findByStatus(status);
    }

    /**
     * Find orders within date range
     */
    public List<Order> findByDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.findByOrderDateBetween(startDate, endDate);
    }

    /**
     * Get recent orders for customer
     */
    public List<Order> getRecentOrdersByCustomer(String customerId) {
        return orderRepository.findRecentOrdersByCustomer(customerId);
    }

    /**
     * Update order status
     *
     * Demonstrates status workflow management
     */
    public boolean updateOrderStatus(String orderId, Order.OrderStatus newStatus) {
        Optional<Order> orderOpt = orderRepository.findById(orderId);

        if (orderOpt.isEmpty()) {
            throw new IllegalArgumentException("Order not found: " + orderId);
        }

        Order order = orderOpt.get();

        // Validate status transition
        if (!isValidStatusTransition(order.getStatus(), newStatus)) {
            throw new IllegalArgumentException(
                    "Invalid status transition from " + order.getStatus() + " to " + newStatus);
        }

        Query query = new Query(Criteria.where("_id").is(orderId));
        Update update = new Update()
                .set("status", newStatus)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Order.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Cancel order and restore stock
     *
     * This method demonstrates compensating transaction
     * - Updates order status to CANCELLED
     * - Restores product stock quantities
     */
    @Transactional
    public boolean cancelOrder(String orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        // Only allow cancellation for PENDING or CONFIRMED orders
        if (order.getStatus() != Order.OrderStatus.PENDING &&
            order.getStatus() != Order.OrderStatus.CONFIRMED) {
            throw new IllegalStateException(
                    "Cannot cancel order with status: " + order.getStatus());
        }

        // Restore stock for each item
        for (Order.OrderItem item : order.getItems()) {
            Query query = new Query(Criteria.where("_id").is(item.getProductId()));
            Update update = new Update()
                    .inc("stock_quantity", item.getQuantity())
                    .set("updated_at", LocalDateTime.now());

            mongoTemplate.updateFirst(query, update, Product.class);
        }

        // Update order status
        Query query = new Query(Criteria.where("_id").is(orderId));
        Update update = new Update()
                .set("status", Order.OrderStatus.CANCELLED)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Order.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Validate status transition
     *
     * Business rule for allowed status transitions
     */
    private boolean isValidStatusTransition(Order.OrderStatus currentStatus,
                                           Order.OrderStatus newStatus) {
        // Allow same status (idempotent)
        if (currentStatus == newStatus) {
            return true;
        }

        return switch (currentStatus) {
            case PENDING -> newStatus == Order.OrderStatus.CONFIRMED ||
                          newStatus == Order.OrderStatus.CANCELLED;
            case CONFIRMED -> newStatus == Order.OrderStatus.PROCESSING ||
                            newStatus == Order.OrderStatus.CANCELLED;
            case PROCESSING -> newStatus == Order.OrderStatus.SHIPPED;
            case SHIPPED -> newStatus == Order.OrderStatus.DELIVERED;
            case DELIVERED, CANCELLED -> false; // Terminal states
        };
    }

    /**
     * Get order count by customer
     */
    public long getOrderCountByCustomer(String customerId) {
        Query query = new Query(Criteria.where("customer_id").is(customerId));
        return mongoTemplate.count(query, Order.class);
    }

    /**
     * Get total order amount by customer
     */
    public BigDecimal getTotalOrderAmountByCustomer(String customerId) {
        List<Order> orders = orderRepository.findByCustomerId(customerId);
        return orders.stream()
                .filter(order -> order.getStatus() != Order.OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Request DTO for creating order items
     */
    public static class OrderItemRequest {
        private String productId;
        private Integer quantity;

        public OrderItemRequest() {
        }

        public OrderItemRequest(String productId, Integer quantity) {
            this.productId = productId;
            this.quantity = quantity;
        }

        public String getProductId() {
            return productId;
        }

        public void setProductId(String productId) {
            this.productId = productId;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }
    }
}
