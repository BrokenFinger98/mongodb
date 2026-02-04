package com.example.mongolearning.repository;

import com.example.mongolearning.document.Customer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Customer repository
 *
 * Demonstrates:
 * - Basic CRUD operations
 * - Query methods for unique fields
 */
@Repository
public interface CustomerRepository extends MongoRepository<Customer, String> {

    // Find by email (unique identifier)
    Optional<Customer> findByEmail(String email);

    // Find by name
    Optional<Customer> findByName(String name);

    // Check if email exists
    boolean existsByEmail(String email);
}
