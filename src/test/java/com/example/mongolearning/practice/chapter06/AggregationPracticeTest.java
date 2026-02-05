package com.example.mongolearning.practice.chapter06;

import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Date;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.*;

/**
 * Chapter 06 - Aggregation Framework TDD 테스트
 *
 * 테스트 요구사항:
 * 1. 카테고리별_매출을_집계한다()
 * 2. 월별_주문_통계를_조회한다()
 * 3. 베스트셀러_상품_TOP3를_조회한다()
 * 4. 고객_세그먼트를_분류한다()
 *
 * 테스트용 embedded MongoDB 사용
 */
@SpringBootTest
@ActiveProfiles("test")
class AggregationPracticeTest {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private AggregationPractice practice;

    @BeforeEach
    void setUp() {
        // 테스트 데이터 정리
        mongoTemplate.dropCollection("orders");
        mongoTemplate.dropCollection("customers");
        mongoTemplate.dropCollection("products");

        // 테스트 데이터 준비
        prepareTestData();
    }

    @Test
    @DisplayName("카테고리별 매출을 집계한다")
    void aggregateSalesByCategory() {
        // When: 카테고리별 매출 집계 실행
        List<Map<String, Object>> result = practice.aggregateSalesByCategory();

        // Then: 결과 검증
        assertThat(result).isNotEmpty();

        // 첫 번째 카테고리 (가장 매출이 높은)
        Map<String, Object> top = result.get(0);
        assertThat(top).containsKey("category");
        assertThat(top).containsKey("totalSales");
        assertThat(top).containsKey("orderCount");

        // electronics 카테고리 검증
        Map<String, Object> electronics = result.stream()
            .filter(r -> "electronics".equals(r.get("category")))
            .findFirst()
            .orElseThrow();

        BigDecimal expectedSales = new BigDecimal("3500000");  // 1500000 + 2000000
        assertThat(electronics.get("totalSales"))
            .isEqualTo(expectedSales);
        assertThat(electronics.get("orderCount"))
            .isEqualTo(2);
    }

    @Test
    @DisplayName("월별 주문 통계를 조회한다")
    void aggregateMonthlyOrderStats() {
        // When: 2024년 월별 통계 조회
        List<Map<String, Object>> result = practice.aggregateMonthlyOrderStats(2024);

        // Then: 결과 검증
        assertThat(result).isNotEmpty();

        // 1월 데이터 검증
        Map<String, Object> january = result.stream()
            .filter(r -> Integer.valueOf(1).equals(r.get("month")))
            .findFirst()
            .orElseThrow();

        assertThat(january).containsKey("totalSales");
        assertThat(january).containsKey("orderCount");
        assertThat(january).containsKey("avgOrderAmount");

        // 1월은 2건의 주문 (150000 + 180000 = 330000)
        assertThat(january.get("orderCount")).isEqualTo(2);
        BigDecimal expectedTotal = new BigDecimal("330000");
        assertThat(january.get("totalSales")).isEqualTo(expectedTotal);
    }

    @Test
    @DisplayName("베스트셀러 상품 TOP 3를 조회한다")
    void findTop3BestSellingProducts() {
        // When: 베스트셀러 TOP 3 조회
        List<Map<String, Object>> result = practice.findTop3BestSellingProducts();

        // Then: 결과 검증
        assertThat(result).hasSize(3);

        // 1위 상품 검증
        Map<String, Object> top1 = result.get(0);
        assertThat(top1).containsKey("productId");
        assertThat(top1).containsKey("productName");
        assertThat(top1).containsKey("totalQuantity");
        assertThat(top1).containsKey("totalSales");

        // 노트북이 1위여야 함 (4개 판매)
        assertThat(top1.get("productName")).isEqualTo("노트북");
        assertThat(top1.get("totalQuantity")).isEqualTo(4);

        // 매출액 기준 내림차순 정렬 확인
        BigDecimal sales1 = (BigDecimal) result.get(0).get("totalSales");
        BigDecimal sales2 = (BigDecimal) result.get(1).get("totalSales");
        assertThat(sales1).isGreaterThanOrEqualTo(sales2);
    }

    @Test
    @DisplayName("고객 세그먼트를 분류한다")
    void classifyCustomerSegments() {
        // When: 고객 구매액 기준 세그먼트 분류
        List<Map<String, Object>> result = practice.classifyCustomerSegments();

        // Then: 결과 검증
        assertThat(result).isNotEmpty();

        // VIP 세그먼트 검증 (총 구매액 1000000 이상)
        Map<String, Object> vip = result.stream()
            .filter(r -> "VIP".equals(r.get("segment")))
            .findFirst()
            .orElse(null);

        if (vip != null) {
            assertThat(vip).containsKey("customerCount");
            assertThat(vip).containsKey("avgPurchaseAmount");
            assertThat((Integer) vip.get("customerCount")).isGreaterThan(0);
        }

        // 모든 세그먼트에 필수 필드 존재 확인
        for (Map<String, Object> segment : result) {
            assertThat(segment).containsKeys("segment", "customerCount");
        }
    }

    /**
     * Aggregation 테스트를 위한 테스트 데이터 준비
     * Raw Document를 사용하여 Aggregation에 필요한 필드 구조를 자유롭게 구성
     */
    private void prepareTestData() {
        Date jan15 = Date.from(LocalDateTime.of(2024, 1, 15, 10, 0).toInstant(ZoneOffset.UTC));
        Date jan20 = Date.from(LocalDateTime.of(2024, 1, 20, 14, 30).toInstant(ZoneOffset.UTC));
        Date feb10 = Date.from(LocalDateTime.of(2024, 2, 10, 11, 0).toInstant(ZoneOffset.UTC));

        // 테스트 주문 생성 (Raw Document)
        Document order1 = new Document()
                .append("customerId", "C001")
                .append("orderDate", jan15)
                .append("category", "electronics")
                .append("totalAmount", new BigDecimal("1500000"))
                .append("status", "completed")
                .append("items", List.of(
                        new Document("productId", "P001").append("productName", "노트북")
                                .append("price", new BigDecimal("1500000")).append("quantity", 1)
                ));

        Document order2 = new Document()
                .append("customerId", "C002")
                .append("orderDate", jan20)
                .append("category", "books")
                .append("totalAmount", new BigDecimal("50000"))
                .append("status", "completed")
                .append("items", List.of(
                        new Document("productId", "P002").append("productName", "프로그래밍 책")
                                .append("price", new BigDecimal("50000")).append("quantity", 1)
                ));

        Document order3 = new Document()
                .append("customerId", "C001")
                .append("orderDate", jan20)
                .append("category", "electronics")
                .append("totalAmount", new BigDecimal("2000000"))
                .append("status", "completed")
                .append("items", List.of(
                        new Document("productId", "P001").append("productName", "노트북")
                                .append("price", new BigDecimal("1500000")).append("quantity", 1),
                        new Document("productId", "P003").append("productName", "마우스")
                                .append("price", new BigDecimal("500000")).append("quantity", 1)
                ));

        Document order4 = new Document()
                .append("customerId", "C003")
                .append("orderDate", jan15)
                .append("category", "books")
                .append("totalAmount", new BigDecimal("120000"))
                .append("status", "pending");

        Document order5 = new Document()
                .append("customerId", "C004")
                .append("orderDate", feb10)
                .append("category", "clothing")
                .append("totalAmount", new BigDecimal("250000"))
                .append("status", "completed");

        Document order6 = new Document()
                .append("customerId", "C002")
                .append("orderDate", jan20)
                .append("category", "books")
                .append("totalAmount", new BigDecimal("180000"))
                .append("status", "completed")
                .append("items", List.of(
                        new Document("productId", "P001").append("productName", "노트북")
                                .append("price", new BigDecimal("1500000")).append("quantity", 2)
                ));

        mongoTemplate.insert(order1, "orders");
        mongoTemplate.insert(order2, "orders");
        mongoTemplate.insert(order3, "orders");
        mongoTemplate.insert(order4, "orders");
        mongoTemplate.insert(order5, "orders");
        mongoTemplate.insert(order6, "orders");
    }
}
