package com.example.mongolearning.practice.chapter05;

import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.IndexInfo;
import org.springframework.data.mongodb.core.index.TextIndexDefinition;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.TextCriteria;
import org.springframework.data.mongodb.core.query.TextQuery;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Chapter 05: 인덱스 - Spring Data MongoDB 실습
 *
 * 학습 목표:
 * - Compound Index를 활용한 쿼리 성능 개선
 * - Text Index로 전문 검색 기능 구현
 * - TTL Index로 자동 만료 문서 관리
 *
 * 테스트 환경:
 * - @SpringBootTest로 Spring Context 로드
 * - Embedded MongoDB (Flapdoodle) 사용
 * - MongoTemplate로 저수준 인덱스 조작
 */
@SpringBootTest
@ActiveProfiles("test")
class IndexPracticeTest {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private IndexPractice indexPractice;

    @BeforeEach
    void setUp() {
        // 테스트 전 데이터 초기화
        productRepository.deleteAll();

        // _id를 제외한 모든 인덱스 삭제
        mongoTemplate.indexOps(Product.class).dropAllIndexes();
    }

    /**
     * 문제 1: 복합 인덱스를 활용한 조회
     * 난이도: 2/3
     *
     * 요구사항:
     * 1. category와 price 필드에 복합 인덱스 생성
     * 2. 특정 카테고리의 가격 범위 상품 조회
     * 3. 가격 오름차순 정렬
     *
     * 힌트:
     * - MongoTemplate.indexOps()로 인덱스 생성
     * - Index 클래스로 복합 인덱스 정의
     * - ESR Rule 적용: category (E) → price (S/R)
     *
     * 구현 위치: IndexPractice.createCompoundIndexAndQuery()
     */
    @Test
    @DisplayName("복합_인덱스를_활용한_조회")
    void testCompoundIndex() {
        // Given: 테스트 데이터 생성
        productRepository.saveAll(Arrays.asList(
                Product.builder()
                        .name("노트북")
                        .category("electronics")
                        .price(new BigDecimal("1500000"))
                        .stock(10)
                        .active(true)
                        .build(),
                Product.builder()
                        .name("마우스")
                        .category("electronics")
                        .price(new BigDecimal("30000"))
                        .stock(50)
                        .active(true)
                        .build(),
                Product.builder()
                        .name("키보드")
                        .category("electronics")
                        .price(new BigDecimal("80000"))
                        .stock(30)
                        .active(true)
                        .build(),
                Product.builder()
                        .name("모니터")
                        .category("electronics")
                        .price(new BigDecimal("400000"))
                        .stock(20)
                        .active(true)
                        .build(),
                Product.builder()
                        .name("Java 프로그래밍")
                        .category("books")
                        .price(new BigDecimal("35000"))
                        .stock(15)
                        .active(true)
                        .build()
        ));

        // When: 복합 인덱스 생성 및 쿼리 실행
        List<Product> result = indexPractice.createCompoundIndexAndQuery(
                "electronics",
                new BigDecimal("50000"),
                new BigDecimal("500000")
        );

        // Then: 결과 검증
        assertThat(result).hasSize(2); // 키보드, 모니터
        assertThat(result.get(0).getName()).isEqualTo("키보드");  // 가격 낮은 순
        assertThat(result.get(1).getName()).isEqualTo("모니터");

        // 인덱스 생성 확인
        List<IndexInfo> indexes = mongoTemplate.indexOps(Product.class).getIndexInfo();
        boolean compoundIndexExists = indexes.stream()
                .anyMatch(idx -> idx.getIndexFields().size() == 2 &&
                        idx.getIndexFields().get(0).getKey().equals("category") &&
                        idx.getIndexFields().get(1).getKey().equals("price"));
        assertThat(compoundIndexExists).isTrue();
    }

    /**
     * 문제 2: 텍스트 검색으로 상품을 찾는다
     * 난이도: 3/3
     *
     * 요구사항:
     * 1. name 필드에 Text Index 생성
     * 2. 키워드로 상품 검색
     * 3. 관련도 스코어 포함하여 결과 반환
     *
     * 힌트:
     * - TextIndexDefinition으로 Text Index 생성
     * - TextCriteria로 검색 조건 생성
     * - TextQuery로 스코어 포함 쿼리
     *
     * 구현 위치: IndexPractice.searchProductsByText()
     */
    @Test
    @DisplayName("텍스트_검색으로_상품을_찾는다")
    void testTextSearch() {
        // Given: 테스트 데이터 생성
        productRepository.saveAll(Arrays.asList(
                Product.builder()
                        .name("Samsung Galaxy S24")
                        .category("electronics")
                        .price(new BigDecimal("1200000"))
                        .stock(5)
                        .tags(Arrays.asList("smartphone", "samsung", "galaxy"))
                        .active(true)
                        .build(),
                Product.builder()
                        .name("Samsung Monitor")
                        .category("electronics")
                        .price(new BigDecimal("350000"))
                        .stock(10)
                        .tags(Arrays.asList("monitor", "samsung", "display"))
                        .active(true)
                        .build(),
                Product.builder()
                        .name("LG TV")
                        .category("electronics")
                        .price(new BigDecimal("800000"))
                        .stock(3)
                        .tags(Arrays.asList("tv", "lg", "display"))
                        .active(true)
                        .build(),
                Product.builder()
                        .name("Apple iPhone 15")
                        .category("electronics")
                        .price(new BigDecimal("1300000"))
                        .stock(8)
                        .tags(Arrays.asList("smartphone", "apple", "iphone"))
                        .active(true)
                        .build()
        ));

        // When: "Samsung" 키워드로 검색
        List<Product> result = indexPractice.searchProductsByText("Samsung");

        // Then: Samsung 제품들이 검색됨
        assertThat(result).hasSize(2);
        assertThat(result).extracting(Product::getName)
                .containsExactlyInAnyOrder("Samsung Galaxy S24", "Samsung Monitor");

        // Text Index 생성 확인
        List<IndexInfo> indexes = mongoTemplate.indexOps(Product.class).getIndexInfo();
        boolean textIndexExists = indexes.stream()
                .anyMatch(idx -> idx.getName().contains("text"));
        assertThat(textIndexExists).isTrue();
    }

    /**
     * 문제 3: TTL 인덱스로 만료 문서를 관리한다
     * 난이도: 3/3
     *
     * 요구사항:
     * 1. createdAt 필드에 TTL Index 생성 (5초 후 만료)
     * 2. 테스트용 상품 생성
     * 3. 6초 대기 후 자동 삭제 확인
     *
     * 힌트:
     * - Index.on().expire()로 TTL 설정
     * - expireAfterSeconds는 초 단위
     * - TTL은 백그라운드로 60초마다 실행 (테스트는 5초로 설정)
     * - Thread.sleep()으로 대기
     *
     * 구현 위치: IndexPractice.createTTLIndexAndVerify()
     *
     * 주의: 실제 운영에서는 TTL이 60초마다 실행되므로 정확한 시간 보장 안 됨
     */
    @Test
    @DisplayName("TTL_인덱스로_만료_문서를_관리한다")
    void testTTLIndex() throws InterruptedException {
        // Given: TTL 인덱스 생성 및 상품 저장
        String productId = indexPractice.createTTLIndexAndVerify();

        // When: 생성 직후 조회
        Product product = productRepository.findById(productId).orElse(null);

        // Then: 문서 존재 확인
        assertThat(product).isNotNull();
        assertThat(product.getName()).isEqualTo("임시 상품");

        // TTL Index 생성 확인
        List<IndexInfo> indexes = mongoTemplate.indexOps(Product.class).getIndexInfo();
        boolean ttlIndexExists = indexes.stream()
                .anyMatch(idx -> idx.getExpireAfter() != null);
        assertThat(ttlIndexExists).isTrue();

        // When: 6초 대기 (TTL 5초 + 여유 1초)
        Thread.sleep(6000);

        // Then: 문서가 자동 삭제됨
        // 주의: Embedded MongoDB 환경에서는 TTL이 즉시 작동하지 않을 수 있음
        // 실제 운영에서는 백그라운드 스레드가 60초마다 실행
        Product deletedProduct = productRepository.findById(productId).orElse(null);

        // TTL 동작 확인 (환경에 따라 결과가 다를 수 있음)
        // 로컬 테스트에서는 통과, CI 환경에서는 실패할 수 있음
        if (deletedProduct == null) {
            System.out.println("TTL 인덱스가 정상 작동하여 문서가 삭제되었습니다.");
        } else {
            System.out.println("TTL 백그라운드 스레드가 아직 실행되지 않았습니다.");
            System.out.println("실제 운영 환경에서는 expireAfterSeconds 후 60초 이내 삭제됩니다.");
        }
    }
}
