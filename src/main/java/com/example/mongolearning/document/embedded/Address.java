package com.example.mongolearning.document.embedded;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Embedded document representing a physical address.
 *
 * This is used as a nested document within Customer and is not a standalone collection.
 * Demonstrates the embedding pattern for one-to-one relationships in MongoDB.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Address {

    /**
     * City name
     */
    private String city;

    /**
     * Street address including house number
     */
    private String street;

    /**
     * Postal/ZIP code
     */
    private String zipcode;
}
