package com.example.mongolearning.practice.chapter06;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

/**
 * Chapter 06 - Aggregation Framework Practice (Skeleton)
 *
 * TODO: Implement the following aggregation methods using MongoTemplate
 *
 * Requirements:
 * 1. aggregateSalesByCategory() - 카테고리별 매출 집계
 * 2. aggregateMonthlyOrderStats() - 월별 주문 통계
 * 3. findTop3BestSellingProducts() - 베스트셀러 상품 TOP 3
 * 4. classifyCustomerSegments() - 고객 세그먼트 분류
 *
 * Hints:
 * - Use Aggregation.newAggregation()
 * - Use Aggregation.match(), group(), sort(), limit()
 * - Use DateOperators for date extraction
 * - Use ConditionalOperators for segment classification
 */
@Service
public class AggregationPractice {

    private final MongoTemplate mongoTemplate;

    public AggregationPractice(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * TODO: 카테고리별 매출 집계
     *
     * Requirements:
     * - status가 "completed"인 주문만 포함
     * - category별로 그룹화
     * - 총 매출액(totalSales)과 주문 수(orderCount) 계산
     * - 매출액 내림차순 정렬
     *
     * Expected result format:
     * [
     *   { "category": "electronics", "totalSales": 3500000, "orderCount": 2 },
     *   { "category": "books", "totalSales": 230000, "orderCount": 2 },
     *   ...
     * ]
     *
     * Hints:
     * - Use Aggregation.match(Criteria.where("status").is("completed"))
     * - Use Aggregation.group("category").sum("totalAmount").as("totalSales")
     * - Use Aggregation.sort(Sort.Direction.DESC, "totalSales")
     */
    public List<Map<String, Object>> aggregateSalesByCategory() {
        // TODO: Implement using MongoTemplate.aggregate()
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: 월별 주문 통계 조회
     *
     * Requirements:
     * - 특정 연도의 월별 통계 계산
     * - status가 "completed"인 주문만 포함
     * - 각 월의 총 매출, 주문 수, 평균 주문 금액 계산
     * - 월 순서대로 정렬
     *
     * Expected result format:
     * [
     *   {
     *     "month": 1,
     *     "totalSales": 330000,
     *     "orderCount": 2,
     *     "avgOrderAmount": 165000
     *   },
     *   ...
     * ]
     *
     * Hints:
     * - Use DateOperators.Month.monthOf("orderDate")
     * - Use Aggregation.group(Fields.from(Fields.field("month", ...)))
     * - Use ArithmeticOperators.Divide for average calculation
     *
     * @param year target year (e.g., 2024)
     */
    public List<Map<String, Object>> aggregateMonthlyOrderStats(int year) {
        // TODO: Implement with date range filtering
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: 베스트셀러 상품 TOP 3 조회
     *
     * Requirements:
     * - status가 "completed"인 주문의 items 배열 전개
     * - productId별로 그룹화
     * - 총 판매 수량과 총 매출액 계산
     * - 매출액 기준 내림차순 정렬
     * - 상위 3개만 반환
     *
     * Expected result format:
     * [
     *   {
     *     "productId": "P001",
     *     "productName": "노트북",
     *     "totalQuantity": 4,
     *     "totalSales": 6000000
     *   },
     *   ...
     * ]
     *
     * Hints:
     * - Use Aggregation.unwind("items")
     * - Use ArithmeticOperators.Multiply.valueOf("items.price").multiplyBy("items.quantity")
     * - Use Aggregation.limit(3)
     */
    public List<Map<String, Object>> findTop3BestSellingProducts() {
        // TODO: Implement with $unwind and $multiply
        throw new UnsupportedOperationException("Not implemented yet");
    }

    /**
     * TODO: 고객 세그먼트 분류
     *
     * Requirements:
     * - status가 "completed"인 주문 기준
     * - customerId별 총 구매액 계산
     * - 구매액에 따라 세그먼트 분류:
     *   - VIP: 1,000,000 이상
     *   - Gold: 500,000 이상
     *   - Silver: 100,000 이상
     *   - Bronze: 그 외
     * - 세그먼트별 고객 수와 평균 구매액 계산
     *
     * Expected result format:
     * [
     *   {
     *     "segment": "VIP",
     *     "customerCount": 5,
     *     "avgPurchaseAmount": 1500000
     *   },
     *   ...
     * ]
     *
     * Hints:
     * - Use ConditionalOperators.Cond or ConditionalOperators.Switch
     * - First group by customerId, then classify by totalPurchase
     * - Finally group by segment
     */
    public List<Map<String, Object>> classifyCustomerSegments() {
        // TODO: Implement with conditional operators
        throw new UnsupportedOperationException("Not implemented yet");
    }
}
