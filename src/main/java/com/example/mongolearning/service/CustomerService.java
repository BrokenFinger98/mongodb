package com.example.mongolearning.service;

import com.example.mongolearning.document.Customer;
import com.example.mongolearning.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Customer service
 *
 * Demonstrates:
 * - Basic CRUD operations
 * - Validation logic
 * - Embedded document updates
 * - MongoTemplate for partial updates
 */
@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * Create a new customer
     * Validates email uniqueness before creation
     */
    public Customer createCustomer(Customer customer) {
        if (customerRepository.existsByEmail(customer.getEmail())) {
            throw new IllegalArgumentException("Email already exists: " + customer.getEmail());
        }

        customer.setCreatedAt(LocalDateTime.now());
        return customerRepository.save(customer);
    }

    /**
     * Find customer by ID
     */
    public Optional<Customer> findById(String id) {
        return customerRepository.findById(id);
    }

    /**
     * Find customer by email
     */
    public Optional<Customer> findByEmail(String email) {
        return customerRepository.findByEmail(email);
    }

    /**
     * Find customer by name
     */
    public Optional<Customer> findByName(String name) {
        return customerRepository.findByName(name);
    }

    /**
     * Find all customers
     */
    public List<Customer> findAllCustomers() {
        return customerRepository.findAll();
    }

    /**
     * Update customer information (full update)
     */
    public Customer updateCustomer(String customerId, Customer customer) {
        Optional<Customer> existing = customerRepository.findById(customerId);
        if (existing.isEmpty()) {
            throw new IllegalArgumentException("Customer not found: " + customerId);
        }

        // Check if email is being changed and if new email already exists
        if (!existing.get().getEmail().equals(customer.getEmail())) {
            if (customerRepository.existsByEmail(customer.getEmail())) {
                throw new IllegalArgumentException("Email already exists: " + customer.getEmail());
            }
        }

        customer.setId(customerId);
        customer.setCreatedAt(existing.get().getCreatedAt());
        return customerRepository.save(customer);
    }

    /**
     * Update customer email
     * Demonstrates partial update using MongoTemplate
     */
    public boolean updateEmail(String customerId, String newEmail) {
        if (customerRepository.existsByEmail(newEmail)) {
            throw new IllegalArgumentException("Email already exists: " + newEmail);
        }

        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("email", newEmail);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Update customer phone
     */
    public boolean updatePhone(String customerId, String newPhone) {
        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("phone", newPhone);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Update customer address
     * Demonstrates updating embedded document
     */
    public boolean updateAddress(String customerId, Customer.Address newAddress) {
        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("address", newAddress);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Update specific address field
     * Demonstrates updating nested field in embedded document
     */
    public boolean updateAddressCity(String customerId, String newCity) {
        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("address.city", newCity);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * Delete customer
     */
    public void deleteCustomer(String customerId) {
        customerRepository.deleteById(customerId);
    }

    /**
     * Check if customer exists by ID
     */
    public boolean existsById(String customerId) {
        return customerRepository.existsById(customerId);
    }

    /**
     * Check if email exists
     */
    public boolean existsByEmail(String email) {
        return customerRepository.existsByEmail(email);
    }

    /**
     * Search customers by city
     * Demonstrates querying embedded document fields
     */
    public List<Customer> findByCity(String city) {
        Query query = new Query(Criteria.where("address.city").is(city));
        return mongoTemplate.find(query, Customer.class);
    }

    /**
     * Search customers by state
     */
    public List<Customer> findByState(String state) {
        Query query = new Query(Criteria.where("address.state").is(state));
        return mongoTemplate.find(query, Customer.class);
    }

    /**
     * Search customers by name pattern (case-insensitive)
     */
    public List<Customer> searchByName(String namePattern) {
        Query query = new Query(Criteria.where("name").regex(namePattern, "i"));
        return mongoTemplate.find(query, Customer.class);
    }
}
