package com.example.mongolearning.practice.chapter08;

import com.example.mongolearning.config.TestMongoConfig;
import com.example.mongolearning.document.Order;
import com.example.mongolearning.document.Product;
import org.bson.Document;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Chapter 08: Spring Data MongoDB 심화 실습 테스트
 *
 * 이 테스트를 통과시키기 위해 SpringDataPractice 클래스를 완성하세요.
 *
 * 학습 목표:
 * 1. Repository 쿼리 메서드 네이밍 규칙 이해
 * 2. @Query 어노테이션으로 복합 조건 작성
 * 3. MongoTemplate과 Criteria API로 동적 쿼리 구현
 * 4. Aggregation API로 통계 데이터 생성
 * 5. Auditing으로 자동 날짜 설정
 * 6. 커스텀 컨버터로 Enum 변환
 */
@SpringBootTest
@ActiveProfiles("test")
@Import(TestMongoConfig.class)
@DisplayName("Chapter 08: Spring Data MongoDB 심화 실습")
class SpringDataPracticeTest {

    @Autowired
    private SpringDataPractice practice;

    @Autowired
    private MongoTemplate mongoTemplate;

    @BeforeEach
    void setUp() {
        // 테스트 데이터 초기화
        mongoTemplate.dropCollection(Product.class);
        mongoTemplate.dropCollection(Order.class);

        // 제품 테스트 데이터 삽입
        List<Product> products = Arrays.asList(
                Product.builder()
                        .id("prod1")
                        .name("노트북")
                        .category("전자제품")
                        .price(new BigDecimal("1500000"))
                        .stock(10)
                        .active(true)
                        .tags(Arrays.asList("컴퓨터", "전자제품", "인기"))
                        .build(),
                Product.builder()
                        .id("prod2")
                        .name("마우스")
                        .category("전자제품")
                        .price(new BigDecimal("30000"))
                        .stock(50)
                        .active(true)
                        .tags(Arrays.asList("액세서리", "전자제품"))
                        .build(),
                Product.builder()
                        .id("prod3")
                        .name("책상")
                        .category("가구")
                        .price(new BigDecimal("200000"))
                        .stock(5)
                        .active(true)
                        .tags(Arrays.asList("가구", "인테리어"))
                        .build(),
                Product.builder()
                        .id("prod4")
                        .name("의자")
                        .category("가구")
                        .price(new BigDecimal("150000"))
                        .stock(8)
                        .active(false)
                        .tags(Arrays.asList("가구", "인테리어"))
                        .build()
        );
        mongoTemplate.insertAll(products);

        // 주문 테스트 데이터 삽입
        List<Order> orders = Arrays.asList(
                Order.builder()
                        .id("order1")
                        .customerId("cust1")
                        .totalAmount(new BigDecimal("1500000"))
                        .status(Order.OrderStatus.PENDING)
                        .orderDate(LocalDateTime.now().minusDays(1))
                        .build(),
                Order.builder()
                        .id("order2")
                        .customerId("cust2")
                        .totalAmount(new BigDecimal("30000"))
                        .status(Order.OrderStatus.CONFIRMED)
                        .orderDate(LocalDateTime.now().minusDays(2))
                        .build(),
                Order.builder()
                        .id("order3")
                        .customerId("cust1")
                        .totalAmount(new BigDecimal("200000"))
                        .status(Order.OrderStatus.DELIVERED)
                        .orderDate(LocalDateTime.now().minusDays(5))
                        .build()
        );
        mongoTemplate.insertAll(orders);
    }

    @Test
    @DisplayName("Test 1: 쿼리 메서드로 상품을 조회한다")
    void 쿼리_메서드로_상품을_조회한다() {
        // given: "전자제품" 카테고리의 상품이 2개 있음

        // when: 카테고리로 상품 조회
        List<Product> products = practice.findByCategory("전자제품");

        // then: 2개의 전자제품이 조회됨
        assertThat(products).isNotNull();
        assertThat(products).hasSize(2);
        assertThat(products)
                .extracting(Product::getName)
                .containsExactlyInAnyOrder("노트북", "마우스");
    }

    @Test
    @DisplayName("Test 2: @Query 어노테이션으로 복합 조건을 조회한다")
    void Query_어노테이션으로_복합_조건을_조회한다() {
        // given: 전자제품 카테고리에 가격이 100만원 이상인 상품이 1개 있음

        // when: 카테고리와 최소 가격으로 조회
        List<Product> products = practice.findByComplexCondition(
                "전자제품",
                new BigDecimal("1000000")
        );

        // then: 노트북만 조회됨
        assertThat(products).isNotNull();
        assertThat(products).hasSize(1);
        assertThat(products.get(0).getName()).isEqualTo("노트북");
        assertThat(products.get(0).getPrice())
                .isGreaterThanOrEqualTo(new BigDecimal("1000000"));
    }

    @Test
    @DisplayName("Test 3: MongoTemplate으로 동적 쿼리를 실행한다")
    void MongoTemplate으로_동적_쿼리를_실행한다() {
        // given: 동적 필터 조건
        Map<String, Object> filters = new HashMap<>();
        filters.put("category", "가구");
        filters.put("minPrice", new BigDecimal("150000"));
        filters.put("active", true);

        // when: 동적 쿼리 실행
        List<Product> products = practice.searchDynamic(filters);

        // then: 조건에 맞는 상품만 조회됨 (책상만)
        assertThat(products).isNotNull();
        assertThat(products).hasSize(1);
        assertThat(products.get(0).getName()).isEqualTo("책상");
        assertThat(products.get(0).getActive()).isTrue();
    }

    @Test
    @DisplayName("Test 4: Aggregation API로 통계를 조회한다")
    void Aggregation_API로_통계를_조회한다() {
        // given: 여러 카테고리의 상품이 있음

        // when: 카테고리별 통계 조회
        List<Document> stats = practice.getCategoryStats();

        // then: 카테고리별 개수와 평균 가격이 계산됨
        assertThat(stats).isNotNull();
        assertThat(stats).hasSize(2);

        // 전자제품 통계 확인
        Document electronicsStats = stats.stream()
                .filter(doc -> "전자제품".equals(doc.getString("_id")))
                .findFirst()
                .orElseThrow();

        assertThat(electronicsStats.getInteger("count")).isEqualTo(2);
        assertThat(electronicsStats.get("avgPrice")).isNotNull();

        // 가구 통계 확인
        Document furnitureStats = stats.stream()
                .filter(doc -> "가구".equals(doc.getString("_id")))
                .findFirst()
                .orElseThrow();

        assertThat(furnitureStats.getInteger("count")).isEqualTo(2);
    }

    @Test
    @DisplayName("Test 5: Auditing으로 생성일시가 자동 설정된다")
    void Auditing으로_생성일시가_자동_설정된다() {
        // given: 새로운 상품 (createdAt, updatedAt 없음)
        Product newProduct = Product.builder()
                .name("키보드")
                .category("전자제품")
                .price(new BigDecimal("80000"))
                .stock(20)
                .active(true)
                .build();

        // when: 상품 저장
        Product saved = practice.saveWithAudit(newProduct);

        // then: 생성일시와 수정일시가 자동으로 설정됨
        assertThat(saved).isNotNull();
        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
        assertThat(saved.getCreatedAt()).isBeforeOrEqualTo(LocalDateTime.now());
    }

    @Test
    @DisplayName("Test 6: 커스텀 컨버터로 Enum을 변환한다")
    void 커스텀_컨버터로_Enum을_변환한다() {
        // given: 새로운 주문 (Enum 상태 포함)
        Order newOrder = Order.builder()
                .customerId("cust3")
                .totalAmount(new BigDecimal("500000"))
                .status(Order.OrderStatus.PROCESSING)
                .orderDate(LocalDateTime.now())
                .build();

        // when: 주문 저장
        Order saved = practice.saveWithEnumConversion(newOrder);

        // then: Enum이 올바르게 저장되고 조회됨
        assertThat(saved).isNotNull();
        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getStatus()).isEqualTo(Order.OrderStatus.PROCESSING);

        // MongoDB에서 직접 조회하여 저장 형식 확인
        Document rawDoc = mongoTemplate.getCollection("orders")
                .find(new Document("_id", saved.getId()))
                .first();

        assertThat(rawDoc).isNotNull();
        // Enum은 기본적으로 문자열로 저장됨
        assertThat(rawDoc.get("status")).isEqualTo("PROCESSING");
    }
}
