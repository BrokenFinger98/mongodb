package com.example.mongolearning.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Product document for the e-commerce domain.
 *
 * Demonstrates:
 * - @Document annotation to map to MongoDB collection
 * - @Id for primary key (_id field)
 * - @Indexed for single field index
 * - @Field for custom field names
 * - @CreatedDate and @LastModifiedDate for auditing
 * - Array field (tags) for multikey index
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "products")
public class Product {

    /**
     * MongoDB ObjectId as string
     */
    @Id
    private String id;

    /**
     * Product name (indexed for search performance)
     */
    @Indexed
    @Field("name")
    private String name;

    /**
     * Product price in decimal
     */
    @Field("price")
    private BigDecimal price;

    /**
     * Product category (indexed for filtering)
     */
    @Indexed
    @Field("category")
    private String category;

    /**
     * Available stock quantity
     */
    @Field("stock")
    private Integer stock;

    /**
     * Product stock quantity (alias for stock field, used in service layer)
     */
    @Field("stock")
    private Integer stockQuantity;

    /**
     * Product active status
     */
    @Field("active")
    @Builder.Default
    private Boolean active = true;

    /**
     * Product tags for categorization and search
     * MongoDB will automatically create a multikey index if indexed
     */
    @Field("tags")
    private List<String> tags;

    /**
     * Document creation timestamp (auto-populated by Spring Data)
     */
    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;

    /**
     * Last modification timestamp (auto-updated by Spring Data)
     */
    @LastModifiedDate
    @Field("updated_at")
    private LocalDateTime updatedAt;

    /**
     * Check if product is in stock
     */
    public boolean isInStock() {
        return stock != null && stock > 0;
    }

    /**
     * Decrease stock by quantity
     */
    public void decreaseStock(int quantity) {
        if (stock == null || stock < quantity) {
            throw new IllegalStateException("Insufficient stock");
        }
        this.stock -= quantity;
    }

    /**
     * Set active status
     */
    public void setActive(boolean active) {
        this.active = active;
    }

    /**
     * Get active status
     */
    public Boolean getActive() {
        return this.active;
    }

    /**
     * Get stock quantity
     */
    public Integer getStockQuantity() {
        return this.stock != null ? this.stock : 0;
    }
}
