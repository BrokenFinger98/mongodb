package com.example.mongolearning.document.embedded;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Embedded document representing an item within an order.
 *
 * This is denormalized data - we store product information directly in the order
 * to preserve the product name/price at the time of purchase, even if the product
 * details change later.
 *
 * Demonstrates the embedding pattern for one-to-many relationships in MongoDB.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderItem {

    /**
     * Reference to the Product document ID
     */
    private String productId;

    /**
     * Product name at the time of order (denormalized)
     */
    private String productName;

    /**
     * Product price at the time of order (denormalized)
     */
    private BigDecimal price;

    /**
     * Quantity ordered
     */
    private Integer quantity;

    /**
     * Calculate line total (price * quantity)
     */
    public BigDecimal getLineTotal() {
        if (price == null || quantity == null) {
            return BigDecimal.ZERO;
        }
        return price.multiply(BigDecimal.valueOf(quantity));
    }
}
