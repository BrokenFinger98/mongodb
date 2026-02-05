package com.example.mongolearning.document;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Account document for Chapter 09: Transactions and Write Concern
 *
 * Purpose:
 * - Demonstrates single document atomicity
 * - Used in transaction examples
 * - Shows Write Concern configuration
 */
@Document(collection = "accounts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class Account {

    @Id
    private String id;

    /**
     * Business account ID (e.g., "ACC001", "A", "B")
     */
    private String accountId;

    /**
     * Account owner name
     */
    private String owner;

    /**
     * Current balance
     */
    private BigDecimal balance;

    /**
     * Created timestamp
     */
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Last updated timestamp
     */
    private LocalDateTime updatedAt;
}
