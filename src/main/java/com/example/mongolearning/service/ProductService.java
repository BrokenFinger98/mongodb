package com.example.mongolearning.service;

import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Product service
 *
 * Demonstrates:
 * - Using both MongoRepository and MongoTemplate
 * - CRUD operations
 * - Complex search queries
 * - Partial updates with MongoTemplate
 */
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * Create a new product
     */
    public Product createProduct(Product product) {
        product.setCreatedAt(LocalDateTime.now());
        product.setUpdatedAt(LocalDateTime.now());
        product.setActive(true);
        return productRepository.save(product);
    }

    /**
     * Find product by ID
     */
    public Optional<Product> findById(String id) {
        return productRepository.findById(id);
    }

    /**
     * Find all active products
     */
    public List<Product> findAllActiveProducts() {
        return productRepository.findByActiveTrue();
    }

    /**
     * Search products by name (case-insensitive)
     */
    public List<Product> searchByName(String name) {
        return productRepository.findByNameContainingIgnoreCase(name);
    }

    /**
     * Find products by category
     */
    public List<Product> findByCategory(String category) {
        return productRepository.findByCategory(category);
    }

    /**
     * Find products within price range
     */
    public List<Product> findByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        return productRepository.findByPriceBetween(minPrice, maxPrice);
    }

    /**
     * Find products by tag
     */
    public List<Product> findByTag(String tag) {
        return productRepository.findByTagsContaining(tag);
    }

    /**
     * Advanced search using MongoTemplate
     * Demonstrates complex query building with multiple optional filters
     */
    public List<Product> advancedSearch(String name, String category, BigDecimal minPrice,
                                       BigDecimal maxPrice, String tag, Boolean active) {
        Query query = new Query();

        if (name != null && !name.isEmpty()) {
            query.addCriteria(Criteria.where("product_name").regex(name, "i"));
        }

        if (category != null && !category.isEmpty()) {
            query.addCriteria(Criteria.where("category").is(category));
        }

        if (minPrice != null || maxPrice != null) {
            Criteria priceCriteria = Criteria.where("price");
            if (minPrice != null) {
                priceCriteria.gte(minPrice);
            }
            if (maxPrice != null) {
                priceCriteria.lte(maxPrice);
            }
            query.addCriteria(priceCriteria);
        }

        if (tag != null && !tag.isEmpty()) {
            query.addCriteria(Criteria.where("tags").in(tag));
        }

        if (active != null) {
            query.addCriteria(Criteria.where("active").is(active));
        }

        query.with(Sort.by(Sort.Direction.ASC, "price"));

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Update product price
     * Demonstrates partial update using MongoTemplate
     */
    public boolean updatePrice(String productId, BigDecimal newPrice) {
        Query query = new Query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .set("price", newPrice)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Product.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Update stock quantity
     * Demonstrates atomic increment operation
     */
    public boolean updateStock(String productId, int quantity) {
        Query query = new Query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .inc("stock_quantity", quantity)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Product.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Deactivate product (soft delete)
     */
    public boolean deactivateProduct(String productId) {
        Query query = new Query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .set("active", false)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Product.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Update product (full update)
     */
    public Product updateProduct(String productId, Product product) {
        product.setId(productId);
        product.setUpdatedAt(LocalDateTime.now());
        return productRepository.save(product);
    }

    /**
     * Delete product (hard delete)
     */
    public void deleteProduct(String productId) {
        productRepository.deleteById(productId);
    }

    /**
     * Check if product has sufficient stock
     */
    public boolean hasStock(String productId, int requiredQuantity) {
        Optional<Product> product = productRepository.findById(productId);
        return product.map(p -> p.getStockQuantity() >= requiredQuantity).orElse(false);
    }

    /**
     * Get low stock products
     * Demonstrates custom query with MongoTemplate
     */
    public List<Product> findLowStockProducts(int threshold) {
        Query query = new Query()
                .addCriteria(Criteria.where("stock_quantity").lte(threshold))
                .addCriteria(Criteria.where("active").is(true))
                .with(Sort.by(Sort.Direction.ASC, "stock_quantity"));

        return mongoTemplate.find(query, Product.class);
    }
}
