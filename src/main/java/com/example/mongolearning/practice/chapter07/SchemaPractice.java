package com.example.mongolearning.practice.chapter07;

import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Chapter 07 - Schema Design Practice (Skeleton)
 *
 * TODO: Implement the following schema design methods
 *
 * Requirements:
 * 1. Embedding Pattern - Blog posts with embedded comments
 * 2. Referencing Pattern - Orders referencing customers
 * 3. Subset Pattern - Products with recent reviews subset
 *
 * Hints:
 * - Use MongoTemplate.insert() and find()
 * - Use $push for array updates
 * - Use $lookup for referencing pattern
 * - Use $slice to limit array size in subset pattern
 */
@Service
public class SchemaPractice {

    private final MongoTemplate mongoTemplate;

    public SchemaPractice(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    // ===== Embedding Pattern =====

    /**
     * TODO: Save blog post with embedded comments
     *
     * Requirements:
     * - Save post document with comments array embedded
     * - Single document contains all related data
     *
     * @param post blog post document with embedded comments
     * @return inserted post ID
     */
    public ObjectId saveBlogPostWithComments(Document post) {
        // TODO: Implement using mongoTemplate.insert()
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Find blog post with all comments
     *
     * Requirements:
     * - Single query retrieves post and all comments
     *
     * @param postId post ID
     * @return post document with embedded comments
     */
    public Document findBlogPostWithComments(ObjectId postId) {
        // TODO: Implement using mongoTemplate.findById()
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Add comment to existing post
     *
     * Requirements:
     * - Use $push to add comment to array
     * - Increment comment count
     *
     * Hints:
     * - Use Update.push("comments", comment)
     * - Use Update.inc("commentCount", 1)
     *
     * @param postId post ID
     * @param comment new comment document
     */
    public void addCommentToPost(ObjectId postId, Document comment) {
        // TODO: Implement using mongoTemplate.updateFirst()
        throw new UnsupportedOperationException("Not implemented yet");
    }

    // ===== Referencing Pattern =====

    /**
     * TODO: Save customer document
     *
     * @param customer customer document
     * @return inserted customer ID
     */
    public ObjectId saveCustomer(Document customer) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Save order with customer reference
     *
     * Requirements:
     * - Order contains customerId field (ObjectId reference)
     * - Customer data is NOT embedded
     *
     * @param order order document with customerId reference
     * @return inserted order ID
     */
    public ObjectId saveOrderWithReference(Document order) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Find order with customer info using $lookup
     *
     * Requirements:
     * - Use Aggregation with $lookup stage
     * - Join orders collection with customers collection
     * - Return order with embedded customer object
     *
     * Hints:
     * - Use LookupOperation.newLookup()
     * - from("customers"), localField("customerId"), foreignField("_id")
     * - Use UnwindOperation to convert array to object
     *
     * @param orderId order ID
     * @return order document with customer info
     */
    public Document findOrderWithCustomerInfo(ObjectId orderId) {
        // TODO: Implement using Aggregation with $lookup
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Find all orders by customer ID
     *
     * Requirements:
     * - Find orders where customerId matches
     *
     * @param customerId customer ID
     * @return list of order documents
     */
    public List<Document> findOrdersByCustomerId(ObjectId customerId) {
        // TODO: Implement using mongoTemplate.find()
        throw new UnsupportedOperationException("Not implemented yet");
    }

    // ===== Subset Pattern =====

    /**
     * TODO: Save product with subset pattern
     *
     * Requirements:
     * - Product contains reviewStats (Computed Pattern)
     * - Product contains recentReviews array (Subset Pattern - max 5 items)
     *
     * @param product product document
     */
    public void saveProductWithSubsetPattern(Document product) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Add review with subset pattern
     *
     * Requirements:
     * - Save review to separate "reviews" collection
     * - Update product's recentReviews (keep only latest 5)
     * - Update product's reviewStats (totalCount, averageRating)
     *
     * Hints:
     * - Use $push with $each, $sort, $slice to maintain latest 5
     * - Use $inc to increment totalCount
     * - Recalculate averageRating from all reviews
     *
     * @param productId product ID
     * @param review review document
     */
    public void addReviewWithSubsetPattern(ObjectId productId, Document review) {
        // TODO: Implement
        // 1. Save review to "reviews" collection
        // 2. Update product's recentReviews with $push + $slice
        // 3. Update reviewStats
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Find product with recent reviews
     *
     * Requirements:
     * - Return product with recentReviews subset
     *
     * @param productId product ID
     * @return product document with recent reviews
     */
    public Document findProductWithRecentReviews(ObjectId productId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: Find all reviews by product ID
     *
     * Requirements:
     * - Query separate "reviews" collection
     * - Return all reviews for the product
     *
     * @param productId product ID
     * @return list of all review documents
     */
    public List<Document> findAllReviewsByProductId(ObjectId productId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not implemented yet");
    }
}
