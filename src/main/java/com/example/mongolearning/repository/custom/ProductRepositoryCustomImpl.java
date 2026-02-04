package com.example.mongolearning.repository.custom;

import com.example.mongolearning.document.Product;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Implementation of ProductRepositoryCustom using MongoTemplate.
 *
 * Demonstrates:
 * - MongoTemplate for complex query operations
 * - Criteria API for dynamic query building
 * - Aggregation pipeline for analytical queries
 * - Pagination support with MongoTemplate
 * - Dynamic filter criteria construction
 *
 * MongoTemplate provides more control than derived query methods, enabling
 * complex queries, aggregations, and programmatic criteria construction.
 */
@Repository
@RequiredArgsConstructor
public class ProductRepositoryCustomImpl implements ProductRepositoryCustom {

    private final MongoTemplate mongoTemplate;

    /**
     * Search products by multiple criteria.
     *
     * Builds a query with AND logic connecting all non-null criteria.
     *
     * @param category Product category (nullable)
     * @param minPrice Minimum price (nullable)
     * @param maxPrice Maximum price (nullable)
     * @param inStock Whether product must be in stock
     * @return List of products matching all criteria
     */
    @Override
    public List<Product> searchProducts(String category, BigDecimal minPrice, BigDecimal maxPrice, boolean inStock) {
        // Start with an empty Criteria that will be AND'd with additional criteria
        Criteria criteria = new Criteria();

        // Add category filter if provided
        if (category != null && !category.isEmpty()) {
            criteria = criteria.and("category").is(category);
        }

        // Add price range filter if provided
        if (minPrice != null && maxPrice != null) {
            criteria = criteria.and("price").gte(minPrice).lte(maxPrice);
        } else if (minPrice != null) {
            criteria = criteria.and("price").gte(minPrice);
        } else if (maxPrice != null) {
            criteria = criteria.and("price").lte(maxPrice);
        }

        // Add stock filter
        if (inStock) {
            criteria = criteria.and("stock").gt(0);
        }

        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Find products by dynamic filter map with pagination.
     *
     * Supports flexible filtering through a map-based approach.
     * Recognized filter keys:
     * - "category": String - exact category match
     * - "minPrice": BigDecimal - minimum price
     * - "maxPrice": BigDecimal - maximum price
     * - "stock": Integer - minimum stock level
     * - "active": Boolean - active status
     *
     * @param filterMap Map containing filter criteria
     * @param pageable Pagination information
     * @return Page of products matching filters
     */
    @Override
    public Page<Product> findByDynamicFilter(Map<String, Object> filterMap, Pageable pageable) {
        Criteria criteria = buildCriteriaFromMap(filterMap);

        Query query = new Query(criteria).with(pageable);

        // Total count for pagination
        long total = mongoTemplate.count(new Query(criteria), Product.class);

        // Fetch paginated results
        List<Product> products = mongoTemplate.find(query, Product.class);

        return new PageImpl<>(products, pageable, total);
    }

    /**
     * Find products containing all specified tags.
     *
     * Uses $all operator to find documents where tags array contains all values.
     *
     * @param tags List of tags that product must contain
     * @return Products containing all specified tags
     */
    @Override
    public List<Product> findProductsWithAllTags(List<String> tags) {
        Criteria criteria = Criteria.where("tags").all(tags);
        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Find products containing any of the specified tags.
     *
     * Uses $in operator to find documents where tags array contains at least one value.
     *
     * @param tags List of tags where product must contain at least one
     * @return Products containing any of the specified tags
     */
    @Override
    public List<Product> findProductsWithAnyTag(List<String> tags) {
        Criteria criteria = Criteria.where("tags").in(tags);
        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Search products by text on name and category fields.
     *
     * Performs case-insensitive partial matching on name and category.
     *
     * @param searchText Text to search for
     * @param pageable Pagination information
     * @return Page of products matching search text
     */
    @Override
    public Page<Product> searchByText(String searchText, Pageable pageable) {
        // Create OR criteria for name and category search
        Criteria criteria = new Criteria().orOperator(
                Criteria.where("name").regex(searchText, "i"),
                Criteria.where("category").regex(searchText, "i")
        );

        Query query = new Query(criteria).with(pageable);
        long total = mongoTemplate.count(new Query(criteria), Product.class);
        List<Product> products = mongoTemplate.find(query, Product.class);

        return new PageImpl<>(products, pageable, total);
    }

    /**
     * Get product statistics by category using aggregation pipeline.
     *
     * Demonstrates MongoDB aggregation framework:
     * 1. $group - Groups products by category and calculates statistics
     * 2. Custom result mapping to CategoryStatistics record
     *
     * @return List of category statistics
     */
    @Override
    public List<CategoryStatistics> getCategoryStatistics() {
        // Create aggregation pipeline
        Aggregation aggregation = Aggregation.newAggregation(
                // Stage 1: Group by category and calculate statistics
                Aggregation.group("category")
                        .count().as("productCount")
                        .avg("price").as("averagePrice")
                        .avg("stock").as("averageStock")
                        .sum("price").as("totalValue"),

                // Stage 2: Sort by product count descending
                Aggregation.sort(org.springframework.data.domain.Sort.Direction.DESC, "productCount"),

                // Stage 3: Project fields for result mapping
                Aggregation.project("productCount", "averagePrice", "averageStock", "totalValue")
                        .and("_id").as("category")
        );

        // Execute aggregation
        AggregationResults<CategoryStatistics> results = mongoTemplate.aggregate(
                aggregation,
                Product.class,
                CategoryStatistics.class
        );

        return results.getMappedResults();
    }

    /**
     * Find products matching name pattern and price range.
     *
     * Uses regex for flexible name matching and range for price.
     *
     * @param namePattern Regex pattern for product name
     * @param minPrice Minimum price
     * @param maxPrice Maximum price
     * @return Products matching all criteria
     */
    @Override
    public List<Product> findByNamePatternAndPriceRange(String namePattern, BigDecimal minPrice, BigDecimal maxPrice) {
        Criteria criteria = Criteria.where("name").regex(namePattern, "i")
                .and("price").gte(minPrice).lte(maxPrice);

        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Get products sorted by specified field with pagination.
     *
     * Demonstrates sort direction control and pagination combination.
     *
     * @param sortField Primary sort field
     * @param ascending Sort direction
     * @param pageable Pagination information
     * @return Page of products sorted by specified field
     */
    @Override
    public Page<Product> findProductsSorted(String sortField, boolean ascending, Pageable pageable) {
        org.springframework.data.domain.Sort.Direction direction =
                ascending ? org.springframework.data.domain.Sort.Direction.ASC
                        : org.springframework.data.domain.Sort.Direction.DESC;

        // Merge sort from parameters with pageable sort
        org.springframework.data.domain.Sort sort = org.springframework.data.domain.Sort
                .by(direction, sortField);

        Query query = new Query().with(sort).with(pageable);
        long total = mongoTemplate.count(new Query(), Product.class);
        List<Product> products = mongoTemplate.find(query, Product.class);

        return new PageImpl<>(products, pageable, total);
    }

    /**
     * Delete products matching dynamic filter criteria.
     *
     * @param filterMap Map containing delete criteria
     * @return Number of deleted documents
     */
    @Override
    public long deleteByDynamicFilter(Map<String, Object> filterMap) {
        Criteria criteria = buildCriteriaFromMap(filterMap);
        Query query = new Query(criteria);

        var result = mongoTemplate.remove(query, Product.class);
        return result.getDeletedCount();
    }

    /**
     * Helper method to build Criteria from a filter map.
     *
     * Supports multiple filter keys:
     * - "category": exact match
     * - "minPrice" and "maxPrice": price range
     * - "stock": minimum stock level
     * - "active": active status
     *
     * @param filterMap Map containing filter criteria
     * @return Combined Criteria with AND logic
     */
    private Criteria buildCriteriaFromMap(Map<String, Object> filterMap) {
        List<Criteria> criteriaList = new ArrayList<>();

        // Add category filter
        if (filterMap.containsKey("category") && filterMap.get("category") != null) {
            criteriaList.add(Criteria.where("category").is(filterMap.get("category")));
        }

        // Add price range filters
        if (filterMap.containsKey("minPrice") && filterMap.get("minPrice") != null) {
            criteriaList.add(Criteria.where("price").gte(filterMap.get("minPrice")));
        }
        if (filterMap.containsKey("maxPrice") && filterMap.get("maxPrice") != null) {
            criteriaList.add(Criteria.where("price").lte(filterMap.get("maxPrice")));
        }

        // Add stock filter
        if (filterMap.containsKey("stock") && filterMap.get("stock") != null) {
            criteriaList.add(Criteria.where("stock").gte(filterMap.get("stock")));
        }

        // Add active filter
        if (filterMap.containsKey("active") && filterMap.get("active") != null) {
            criteriaList.add(Criteria.where("active").is(filterMap.get("active")));
        }

        // Combine all criteria with AND logic
        if (criteriaList.isEmpty()) {
            return new Criteria();
        }

        return new Criteria().andOperator(criteriaList.toArray(new Criteria[0]));
    }
}
