package com.example.mongolearning.service;

import com.example.mongolearning.document.Order;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.aggregation.GroupOperation;
import org.springframework.data.mongodb.core.aggregation.MatchOperation;
import org.springframework.data.mongodb.core.aggregation.ProjectionOperation;
import org.springframework.data.mongodb.core.aggregation.SortOperation;
import org.springframework.data.mongodb.core.aggregation.UnwindOperation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

/**
 * Report service
 *
 * Demonstrates:
 * - MongoDB Aggregation Pipeline with Spring Data
 * - Complex aggregation operations ($group, $unwind, $match, $project, $sort)
 * - Data analysis and reporting patterns
 * - Working with aggregation results
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final MongoTemplate mongoTemplate;

    /**
     * Get monthly sales report
     *
     * Aggregation pipeline:
     * 1. $match - Filter out cancelled orders
     * 2. $project - Extract year and month from date
     * 3. $group - Group by year and month
     * 4. $sort - Sort by year and month descending
     *
     * Returns sales summary grouped by month
     */
    public List<MonthlySalesReport> getMonthlySalesReport() {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
        );

        ProjectionOperation dateProjection = project()
                .andExpression("year(order_date)").as("year")
                .andExpression("month(order_date)").as("month")
                .andInclude("total_amount");

        GroupOperation groupOperation = group("year", "month")
                .count().as("orderCount")
                .sum("total_amount").as("totalSales")
                .avg("total_amount").as("averageOrderValue");

        ProjectionOperation projectionOperation = project()
                .and("_id.year").as("year")
                .and("_id.month").as("month")
                .andInclude("orderCount", "totalSales", "averageOrderValue");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "year", "month");

        Aggregation aggregation = newAggregation(
                matchOperation,
                dateProjection,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<MonthlySalesReport> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                MonthlySalesReport.class
        );

        return results.getMappedResults();
    }

    /**
     * Get monthly sales report for specific date range
     *
     * Demonstrates parameterized aggregation with date filtering
     */
    public List<MonthlySalesReport> getMonthlySalesReport(LocalDateTime startDate,
                                                          LocalDateTime endDate) {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
                        .and("order_date").gte(startDate).lte(endDate)
        );

        ProjectionOperation dateProjection = project()
                .andExpression("year(order_date)").as("year")
                .andExpression("month(order_date)").as("month")
                .andInclude("total_amount");

        GroupOperation groupOperation = group("year", "month")
                .count().as("orderCount")
                .sum("total_amount").as("totalSales")
                .avg("total_amount").as("averageOrderValue");

        ProjectionOperation projectionOperation = project()
                .and("_id.year").as("year")
                .and("_id.month").as("month")
                .andInclude("orderCount", "totalSales", "averageOrderValue");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "year", "month");

        Aggregation aggregation = newAggregation(
                matchOperation,
                dateProjection,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<MonthlySalesReport> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                MonthlySalesReport.class
        );

        return results.getMappedResults();
    }

    /**
     * Get top selling products
     *
     * Aggregation pipeline:
     * 1. $match - Filter active orders
     * 2. $unwind - Deconstruct order items array
     * 3. $group - Group by product
     * 4. $project - Format output
     * 5. $sort - Sort by total quantity
     * 6. $limit - Get top N products
     *
     * Demonstrates working with embedded document arrays
     */
    public List<TopSellingProduct> getTopSellingProducts(int limit) {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
        );

        UnwindOperation unwindOperation = unwind("order_items");

        GroupOperation groupOperation = group("order_items.product_id")
                .first("order_items.product_name").as("productName")
                .sum("order_items.quantity").as("totalQuantitySold")
                .sum("order_items.subtotal").as("totalRevenue")
                .count().as("orderCount");

        ProjectionOperation projectionOperation = project()
                .and("_id").as("productId")
                .andInclude("productName", "totalQuantitySold", "totalRevenue", "orderCount");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "totalQuantitySold");

        Aggregation aggregation = newAggregation(
                matchOperation,
                unwindOperation,
                groupOperation,
                projectionOperation,
                sortOperation,
                limit(limit)
        );

        AggregationResults<TopSellingProduct> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                TopSellingProduct.class
        );

        return results.getMappedResults();
    }

    /**
     * Get customer segmentation by purchase amount
     *
     * Aggregation pipeline:
     * 1. $match - Filter active orders
     * 2. $group - Group by customer
     * 3. $project - Calculate metrics and assign segment
     * 4. $sort - Sort by total spent
     *
     * Segments customers into VIP, Regular, and New categories
     */
    public List<CustomerSegmentation> getCustomerSegmentation() {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
        );

        GroupOperation groupOperation = group("customer_id")
                .count().as("orderCount")
                .sum("total_amount").as("totalSpent")
                .avg("total_amount").as("averageOrderValue")
                .first("order_date").as("firstOrderDate")
                .last("order_date").as("lastOrderDate");

        ProjectionOperation projectionOperation = project()
                .and("_id").as("customerId")
                .andInclude("orderCount", "totalSpent", "averageOrderValue",
                           "firstOrderDate", "lastOrderDate")
                .andExpression(
                        "cond(gte(totalSpent, 10000), 'VIP', " +
                        "cond(gte(orderCount, 5), 'Regular', 'New'))"
                ).as("segment");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "totalSpent");

        Aggregation aggregation = newAggregation(
                matchOperation,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<CustomerSegmentation> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                CustomerSegmentation.class
        );

        return results.getMappedResults();
    }

    /**
     * Get order status summary
     *
     * Simple aggregation to count orders by status
     * Useful for dashboard overview
     */
    public List<OrderStatusSummary> getOrderStatusSummary() {
        GroupOperation groupOperation = group("status")
                .count().as("count")
                .sum("total_amount").as("totalAmount");

        ProjectionOperation projectionOperation = project()
                .and("_id").as("status")
                .andInclude("count", "totalAmount");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "count");

        Aggregation aggregation = newAggregation(
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<OrderStatusSummary> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                OrderStatusSummary.class
        );

        return results.getMappedResults();
    }

    /**
     * Get daily sales trend for last N days
     *
     * Demonstrates date-based aggregation for trend analysis
     */
    public List<DailySalesTrend> getDailySalesTrend(int days) {
        LocalDateTime startDate = LocalDateTime.now().minusDays(days);

        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
                        .and("order_date").gte(startDate)
        );

        ProjectionOperation dateProjection = project()
                .andExpression("year(order_date)").as("year")
                .andExpression("month(order_date)").as("month")
                .andExpression("dayOfMonth(order_date)").as("day")
                .andInclude("total_amount");

        GroupOperation groupOperation = group("year", "month", "day")
                .count().as("orderCount")
                .sum("total_amount").as("totalSales");

        ProjectionOperation projectionOperation = project()
                .and("_id.year").as("year")
                .and("_id.month").as("month")
                .and("_id.day").as("day")
                .andInclude("orderCount", "totalSales");

        SortOperation sortOperation = sort(Sort.Direction.ASC, "year", "month", "day");

        Aggregation aggregation = newAggregation(
                matchOperation,
                dateProjection,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<DailySalesTrend> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                DailySalesTrend.class
        );

        return results.getMappedResults();
    }

    /**
     * Result DTOs for aggregation queries
     */

    public static class MonthlySalesReport {
        private Integer year;
        private Integer month;
        private Long orderCount;
        private BigDecimal totalSales;
        private BigDecimal averageOrderValue;

        public MonthlySalesReport() {
        }

        // Getters and Setters
        public Integer getYear() {
            return year;
        }

        public void setYear(Integer year) {
            this.year = year;
        }

        public Integer getMonth() {
            return month;
        }

        public void setMonth(Integer month) {
            this.month = month;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }

        public BigDecimal getTotalSales() {
            return totalSales;
        }

        public void setTotalSales(BigDecimal totalSales) {
            this.totalSales = totalSales;
        }

        public BigDecimal getAverageOrderValue() {
            return averageOrderValue;
        }

        public void setAverageOrderValue(BigDecimal averageOrderValue) {
            this.averageOrderValue = averageOrderValue;
        }
    }

    public static class TopSellingProduct {
        private String productId;
        private String productName;
        private Integer totalQuantitySold;
        private BigDecimal totalRevenue;
        private Long orderCount;

        public TopSellingProduct() {
        }

        // Getters and Setters
        public String getProductId() {
            return productId;
        }

        public void setProductId(String productId) {
            this.productId = productId;
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public Integer getTotalQuantitySold() {
            return totalQuantitySold;
        }

        public void setTotalQuantitySold(Integer totalQuantitySold) {
            this.totalQuantitySold = totalQuantitySold;
        }

        public BigDecimal getTotalRevenue() {
            return totalRevenue;
        }

        public void setTotalRevenue(BigDecimal totalRevenue) {
            this.totalRevenue = totalRevenue;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }
    }

    public static class CustomerSegmentation {
        private String customerId;
        private Long orderCount;
        private BigDecimal totalSpent;
        private BigDecimal averageOrderValue;
        private LocalDateTime firstOrderDate;
        private LocalDateTime lastOrderDate;
        private String segment;

        public CustomerSegmentation() {
        }

        // Getters and Setters
        public String getCustomerId() {
            return customerId;
        }

        public void setCustomerId(String customerId) {
            this.customerId = customerId;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }

        public BigDecimal getTotalSpent() {
            return totalSpent;
        }

        public void setTotalSpent(BigDecimal totalSpent) {
            this.totalSpent = totalSpent;
        }

        public BigDecimal getAverageOrderValue() {
            return averageOrderValue;
        }

        public void setAverageOrderValue(BigDecimal averageOrderValue) {
            this.averageOrderValue = averageOrderValue;
        }

        public LocalDateTime getFirstOrderDate() {
            return firstOrderDate;
        }

        public void setFirstOrderDate(LocalDateTime firstOrderDate) {
            this.firstOrderDate = firstOrderDate;
        }

        public LocalDateTime getLastOrderDate() {
            return lastOrderDate;
        }

        public void setLastOrderDate(LocalDateTime lastOrderDate) {
            this.lastOrderDate = lastOrderDate;
        }

        public String getSegment() {
            return segment;
        }

        public void setSegment(String segment) {
            this.segment = segment;
        }
    }

    public static class OrderStatusSummary {
        private Order.OrderStatus status;
        private Long count;
        private BigDecimal totalAmount;

        public OrderStatusSummary() {
        }

        // Getters and Setters
        public Order.OrderStatus getStatus() {
            return status;
        }

        public void setStatus(Order.OrderStatus status) {
            this.status = status;
        }

        public Long getCount() {
            return count;
        }

        public void setCount(Long count) {
            this.count = count;
        }

        public BigDecimal getTotalAmount() {
            return totalAmount;
        }

        public void setTotalAmount(BigDecimal totalAmount) {
            this.totalAmount = totalAmount;
        }
    }

    public static class DailySalesTrend {
        private Integer year;
        private Integer month;
        private Integer day;
        private Long orderCount;
        private BigDecimal totalSales;

        public DailySalesTrend() {
        }

        // Getters and Setters
        public Integer getYear() {
            return year;
        }

        public void setYear(Integer year) {
            this.year = year;
        }

        public Integer getMonth() {
            return month;
        }

        public void setMonth(Integer month) {
            this.month = month;
        }

        public Integer getDay() {
            return day;
        }

        public void setDay(Integer day) {
            this.day = day;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }

        public BigDecimal getTotalSales() {
            return totalSales;
        }

        public void setTotalSales(BigDecimal totalSales) {
            this.totalSales = totalSales;
        }
    }
}
