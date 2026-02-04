package com.example.mongolearning.repository;

import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.custom.ProductRepositoryCustom;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

/**
 * Product repository interface extending MongoRepository and ProductRepositoryCustom.
 *
 * Demonstrates:
 * - Basic MongoRepository usage for CRUD operations
 * - Query method naming conventions
 * - @Query annotation for custom queries
 * - Custom repository pattern for complex queries
 *
 * The custom interface is implemented separately in ProductRepositoryCustomImpl
 * using MongoTemplate for more advanced query scenarios.
 */
@Repository
public interface ProductRepository extends MongoRepository<Product, String>, ProductRepositoryCustom {

    // Query method - finds by name containing (case-insensitive)
    List<Product> findByNameContainingIgnoreCase(String name);

    // Query method - finds by category
    List<Product> findByCategory(String category);

    // Query method - finds by active status
    List<Product> findByActiveTrue();

    // Query method - finds by price range
    List<Product> findByPriceBetween(BigDecimal minPrice, BigDecimal maxPrice);

    // Query method - finds by tag
    List<Product> findByTagsContaining(String tag);

    // Custom query using @Query annotation
    @Query("{ 'price': { $lt: ?0 }, 'active': true }")
    List<Product> findActiveProductsUnderPrice(BigDecimal maxPrice);

    // Custom query with sort
    @Query(value = "{ 'category': ?0 }", sort = "{ 'price': 1 }")
    List<Product> findByCategorySortedByPrice(String category);
}
