package com.example.mongolearning.repository.custom;

import com.example.mongolearning.document.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Custom repository interface for Product document.
 *
 * Demonstrates:
 * - Custom query methods beyond standard MongoRepository
 * - Complex filtering with dynamic criteria
 * - Pagination support
 * - Aggregation pipeline usage
 *
 * This interface defines the contract for advanced search and filtering operations
 * on the Product collection. Implementation uses MongoTemplate and Criteria API
 * for flexible query building.
 */
public interface ProductRepositoryCustom {

    /**
     * Search products by multiple criteria.
     *
     * @param category Product category (nullable)
     * @param minPrice Minimum price (nullable)
     * @param maxPrice Maximum price (nullable)
     * @param inStock Whether product must be in stock
     * @return List of products matching all criteria
     */
    List<Product> searchProducts(String category, BigDecimal minPrice, BigDecimal maxPrice, boolean inStock);

    /**
     * Find products by dynamic filter map.
     *
     * Supports flexible filtering with a map-based approach.
     * Common keys: "category", "minPrice", "maxPrice", "stock", "active"
     *
     * @param filterMap Map containing filter criteria
     * @param pageable Pagination information
     * @return Page of products matching filters
     */
    Page<Product> findByDynamicFilter(Map<String, Object> filterMap, Pageable pageable);

    /**
     * Find products by multiple tags (all must match).
     *
     * @param tags List of tags that product must contain
     * @return Products containing all specified tags
     */
    List<Product> findProductsWithAllTags(List<String> tags);

    /**
     * Find products by any of the specified tags.
     *
     * @param tags List of tags where product must contain at least one
     * @return Products containing any of the specified tags
     */
    List<Product> findProductsWithAnyTag(List<String> tags);

    /**
     * Find products with text search on name and category.
     *
     * @param searchText Text to search for
     * @param pageable Pagination information
     * @return Page of products matching search text
     */
    Page<Product> searchByText(String searchText, Pageable pageable);

    /**
     * Get product statistics by category using aggregation pipeline.
     *
     * Returns aggregated data including:
     * - Average price per category
     * - Total products per category
     * - Average stock level per category
     *
     * @return List of category statistics
     */
    List<CategoryStatistics> getCategoryStatistics();

    /**
     * Find products with complex nested criteria using Text search with regex.
     *
     * @param namePattern Regex pattern for product name
     * @param minPrice Minimum price
     * @param maxPrice Maximum price
     * @return Products matching all criteria
     */
    List<Product> findByNamePatternAndPriceRange(String namePattern, BigDecimal minPrice, BigDecimal maxPrice);

    /**
     * Get products sorted with multiple fields and pagination.
     *
     * @param sortField Primary sort field
     * @param ascending Sort direction
     * @param pageable Pagination information
     * @return Page of products sorted by specified field
     */
    Page<Product> findProductsSorted(String sortField, boolean ascending, Pageable pageable);

    /**
     * Delete products matching dynamic criteria.
     *
     * @param filterMap Map containing delete criteria
     * @return Number of deleted documents
     */
    long deleteByDynamicFilter(Map<String, Object> filterMap);

    /**
     * DTO for category statistics from aggregation.
     */
    record CategoryStatistics(
            String category,
            long productCount,
            BigDecimal averagePrice,
            Integer averageStock,
            BigDecimal totalValue
    ) {}
}
