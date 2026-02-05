package com.example.mongolearning.repository;

import com.example.mongolearning.document.Account;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

/**
 * Account repository for Chapter 09: Transactions and Write Concern
 */
public interface AccountRepository extends MongoRepository<Account, String> {

    /**
     * Find account by business account ID
     */
    Optional<Account> findByAccountId(String accountId);

    /**
     * Check if account exists by business account ID
     */
    boolean existsByAccountId(String accountId);
}
