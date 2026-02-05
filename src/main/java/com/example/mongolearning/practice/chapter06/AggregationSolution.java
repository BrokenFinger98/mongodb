package com.example.mongolearning.practice.chapter06;

import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.*;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

/**
 * Chapter 06 - Aggregation Framework Solution
 *
 * Spring Data MongoDB를 사용한 집계 메서드의 완전한 구현
 */
@Service
public class AggregationSolution {

    private final MongoTemplate mongoTemplate;

    public AggregationSolution(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Solution 1: 카테고리별 매출 집계
     */
    public List<Map<String, Object>> aggregateSalesByCategory() {
        Aggregation aggregation = newAggregation(
            // Step 1: 완료된 주문만 필터링
            match(Criteria.where("status").is("completed")),

            // Step 2: 카테고리별로 그룹화
            group("category")
                .sum("totalAmount").as("totalSales")
                .count().as("orderCount"),

            // Step 3: _id를 category로 이름 변경하기 위해 프로젝션
            project()
                .andExpression("_id").as("category")
                .and("totalSales").as("totalSales")
                .and("orderCount").as("orderCount")
                .andExclude("_id"),

            // Step 4: totalSales 내림차순으로 정렬
            sort(Sort.Direction.DESC, "totalSales")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
            aggregation, "orders", Document.class
        );

        return results.getMappedResults().stream()
            .map(doc -> (Map<String, Object>) doc)
            .toList();
    }

    /**
     * Solution 2: 월별 주문 통계 조회
     */
    public List<Map<String, Object>> aggregateMonthlyOrderStats(int year) {
        LocalDateTime startOfYear = LocalDateTime.of(year, 1, 1, 0, 0);
        LocalDateTime endOfYear = LocalDateTime.of(year + 1, 1, 1, 0, 0);

        Aggregation aggregation = newAggregation(
            // Step 1: 연도와 상태로 필터링
            match(Criteria.where("status").is("completed")
                .and("orderDate").gte(startOfYear).lt(endOfYear)),

            // Step 2: 먼저 월을 추출하기 위해 프로젝션
            project()
                .and("totalAmount").as("totalAmount")
                .and(DateOperators.Month.monthOf("orderDate")).as("month"),

            // Step 3: 월별로 그룹화
            group("month")
                .sum("totalAmount").as("totalSales")
                .count().as("orderCount"),

            // Step 4: 평균 계산 및 프로젝션
            project()
                .andExpression("_id").as("month")
                .and("totalSales").as("totalSales")
                .and("orderCount").as("orderCount")
                .andExpression("totalSales / orderCount").as("avgOrderAmount")
                .andExclude("_id"),

            // Step 5: 월별로 정렬
            sort(Sort.Direction.ASC, "month")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
            aggregation, "orders", Document.class
        );

        return results.getMappedResults().stream()
            .map(doc -> (Map<String, Object>) doc)
            .toList();
    }

    /**
     * Solution 3: 상위 N개 인기 상품 조회
     */
    public List<Map<String, Object>> aggregateTopSellingProducts(int limit) {
        Aggregation aggregation = newAggregation(
            // Step 1: 완료된 주문 필터링
            match(Criteria.where("status").is("completed")),

            // Step 2: items 배열 풀기
            unwind("items"),

            // Step 3: 상품별로 그룹화
            group("items.productId")
                .sum("items.quantity").as("totalQuantity")
                .sum("items.totalPrice").as("totalRevenue")
                .count().as("orderCount"),

            // Step 4: 프로젝션
            project()
                .andExpression("_id").as("productId")
                .and("totalQuantity").as("totalQuantity")
                .and("totalRevenue").as("totalRevenue")
                .and("orderCount").as("orderCount")
                .andExclude("_id"),

            // Step 5: 정렬 및 제한
            sort(Sort.Direction.DESC, "totalQuantity"),
            limit(limit)
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
            aggregation, "orders", Document.class
        );

        return results.getMappedResults().stream()
            .map(doc -> (Map<String, Object>) doc)
            .toList();
    }

    /**
     * Solution 4: 고객별 구매 패턴 분석
     */
    public List<Map<String, Object>> aggregateCustomerPurchasePatterns() {
        Aggregation aggregation = newAggregation(
            // Step 1: 완료된 주문 필터링
            match(Criteria.where("status").is("completed")),

            // Step 2: 고객별로 그룹화
            group("customerId")
                .count().as("totalOrders")
                .sum("totalAmount").as("totalSpent")
                .avg("totalAmount").as("avgOrderAmount")
                .first("orderDate").as("firstOrderDate")
                .last("orderDate").as("lastOrderDate"),

            // Step 3: 계산과 함께 프로젝션
            project()
                .andExpression("_id").as("customerId")
                .and("totalOrders").as("totalOrders")
                .and("totalSpent").as("totalSpent")
                .and("avgOrderAmount").as("avgOrderAmount")
                .and("firstOrderDate").as("firstOrderDate")
                .and("lastOrderDate").as("lastOrderDate")
                .andExclude("_id"),

            // Step 4: 총 지출액으로 정렬
            sort(Sort.Direction.DESC, "totalSpent")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
            aggregation, "orders", Document.class
        );

        return results.getMappedResults().stream()
            .map(doc -> (Map<String, Object>) doc)
            .toList();
    }

    /**
     * Solution 5: 가격대별 상품 분포
     */
    public List<Map<String, Object>> aggregateProductsByPriceRange() {
        Aggregation aggregation = newAggregation(
            // Step 1: 가격 범위별로 버킷화
            bucket("price")
                .withBoundaries(0, 10000, 30000, 50000, 100000, Double.MAX_VALUE)
                .withDefaultBucket("other")
                .andOutput("name").push().as("products")
                .andOutputCount().as("count"),

            // Step 2: _id 이름 변경을 위한 프로젝션
            project()
                .andExpression("_id").as("priceRange")
                .and("count").as("productCount")
                .and("products").as("products")
                .andExclude("_id")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
            aggregation, "products", Document.class
        );

        return results.getMappedResults().stream()
            .map(doc -> (Map<String, Object>) doc)
            .toList();
    }
}
