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
 * E-commerce domain Product document
 *
 * Learning objectives:
 * - Map MongoDB collection using @Document annotation
 * - Set primary key (_id field) using @Id
 * - Create single field index using @Indexed
 * - Set custom field name using @Field
 * - Record audit information using @CreatedDate and @LastModifiedDate
 * - Use multikey index with array field (tags)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "products")
public class Product {

    /**
     * MongoDB ObjectId stored as string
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
     * Product price (decimal)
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
     * Product active status
     */
    @Field("active")
    @Builder.Default
    private Boolean active = true;

    /**
     * Product tags (for categorization and search)
     * MongoDB automatically creates multikey index when indexed
     */
    @Field("tags")
    private List<String> tags;

    /**
     * Document creation time (automatically filled by Spring Data)
     */
    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;

    /**
     * Last modification time (automatically updated by Spring Data)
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
