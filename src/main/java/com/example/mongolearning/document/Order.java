package com.example.mongolearning.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Order document entity
 *
 * Demonstrates:
 * - Complex document with embedded objects
 * - Array of embedded documents (items)
 * - Enum type storage
 */
@Document(collection = "orders")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    private String id;

    @Field("customer_id")
    private String customerId;

    @Field("order_items")
    private List<OrderItem> items;

    @Field("total_amount")
    private BigDecimal totalAmount;

    private OrderStatus status;

    @Field("order_date")
    private LocalDateTime orderDate;

    @Field("updated_at")
    private LocalDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItem {
        @Field("product_id")
        private String productId;

        @Field("product_name")
        private String productName;

        private Integer quantity;

        private BigDecimal price;

        private BigDecimal subtotal;
    }

    public enum OrderStatus {
        PENDING,
        CONFIRMED,
        PROCESSING,
        SHIPPED,
        DELIVERED,
        CANCELLED
    }
}
