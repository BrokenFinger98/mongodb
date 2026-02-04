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
 * 주문(Order) 문서 엔티티
 *
 * 이 예제에서 배우는 것:
 * - 내장된 객체를 포함한 복잡한 문서 구조
 * - 내장된 문서 배열 (items)
 * - Enum 타입 저장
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
