package com.example.mongolearning.practice.chapter03;

import com.example.mongolearning.document.Product;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.*;

/**
 * Chapter 03 - CRUD 연산 TDD 테스트
 *
 * 목적:
 * - MongoDB CRUD 연산에 대한 테스트 주도 개발 실습
 * - 모든 테스트는 초기에 실패해야 함 (Red 단계)
 * - CrudPractice를 구현하여 테스트를 통과시킴 (Green 단계)
 *
 * 테스트 범위:
 * 1. 상품 저장 및 조회
 * 2. 가격 범위로 상품 검색
 * 3. 상품 재고 감소
 * 4. 카테고리별 상품 검색
 * 5. 상품 삭제
 */
@SpringBootTest
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class CrudPracticeTest {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private CrudPractice practice;

    private static final String COLLECTION_NAME = "products";

    @BeforeEach
    void setUp() {
        // 각 테스트 전에 컬렉션 정리
        mongoTemplate.dropCollection(COLLECTION_NAME);
    }

    @AfterEach
    void tearDown() {
        // 각 테스트 후에 컬렉션 정리
        mongoTemplate.dropCollection(COLLECTION_NAME);
    }

    /**
     * 테스트 1: 상품 저장 및 조회
     *
     * 요구사항:
     * - MongoTemplate을 사용하여 상품 저장
     * - 이름으로 저장된 상품 조회
     * - 모든 필드가 일치하는지 검증
     */
    @Test
    @Order(1)
    @DisplayName("상품을_저장하고_조회한다")
    void saveAndFindProduct() {
        // Given: 테스트용 상품 데이터 준비
        String productName = "무선 마우스";
        BigDecimal price = new BigDecimal("29900");
        String category = "electronics";
        Integer stock = 50;
        List<String> tags = Arrays.asList("wireless", "computer", "accessory");

        // When: 상품 저장 및 조회
        Product savedProduct = practice.saveProduct(productName, price, category, stock, tags);
        Product foundProduct = practice.findProductByName(productName);

        // Then: 상품이 올바르게 저장되고 조회되었는지 검증
        assertThat(savedProduct).isNotNull();
        assertThat(savedProduct.getId()).isNotNull();
        assertThat(savedProduct.getName()).isEqualTo(productName);
        assertThat(savedProduct.getPrice()).isEqualByComparingTo(price);
        assertThat(savedProduct.getCategory()).isEqualTo(category);
        assertThat(savedProduct.getStock()).isEqualTo(stock);
        assertThat(savedProduct.getTags()).containsExactlyInAnyOrderElementsOf(tags);

        assertThat(foundProduct).isNotNull();
        assertThat(foundProduct.getName()).isEqualTo(productName);
        assertThat(foundProduct.getPrice()).isEqualByComparingTo(price);
    }

    /**
     * 테스트 2: 가격 범위로 상품 검색
     *
     * 요구사항:
     * - 다양한 가격의 여러 상품 추가
     * - 가격 범위(20000 ~ 60000) 내의 상품 조회
     * - 범위 내의 상품만 반환되는지 검증
     */
    @Test
    @Order(2)
    @DisplayName("가격_범위로_상품을_조회한다")
    void findProductsByPriceRange() {
        // Given: 다양한 가격의 상품 추가
        insertTestProduct("무선 마우스", "29900", "electronics", 50);
        insertTestProduct("기계식 키보드", "89000", "electronics", 30);
        insertTestProduct("USB-C 케이블", "12000", "electronics", 100);
        insertTestProduct("노트북 거치대", "35000", "accessories", 25);
        insertTestProduct("블루투스 스피커", "55000", "electronics", 20);

        BigDecimal minPrice = new BigDecimal("20000");
        BigDecimal maxPrice = new BigDecimal("60000");

        // When: 가격 범위로 상품 검색
        List<Product> productsInRange = practice.findProductsByPriceRange(minPrice, maxPrice);

        // Then: 범위 내 3개의 상품만 검증
        assertThat(productsInRange).hasSize(3);
        assertThat(productsInRange)
            .extracting(Product::getName)
            .containsExactlyInAnyOrder("무선 마우스", "노트북 거치대", "블루투스 스피커");

        // 모든 가격이 범위 내에 있는지 검증
        productsInRange.forEach(product -> {
            assertThat(product.getPrice()).isBetween(minPrice, maxPrice);
        });
    }

    /**
     * 테스트 3: 상품 재고 감소
     *
     * 요구사항:
     * - 재고가 있는 상품 추가
     * - 지정된 수량만큼 재고 감소
     * - 재고가 올바르게 업데이트되었는지 검증
     * - 재고가 음수가 되지 않는지 검증
     */
    @Test
    @Order(3)
    @DisplayName("상품_재고를_감소시킨다")
    void decreaseProductStock() {
        // Given: 재고 100개인 상품 추가
        String productName = "USB-C 케이블";
        insertTestProduct(productName, "12000", "electronics", 100);

        // When: 재고를 5개 감소
        practice.decreaseStock(productName, 5);

        // Then: 재고가 95개인지 검증
        Product product = practice.findProductByName(productName);
        assertThat(product).isNotNull();
        assertThat(product.getStock()).isEqualTo(95);

        // When: 재고를 10개 더 감소
        practice.decreaseStock(productName, 10);

        // Then: 재고가 85개인지 검증
        Product updatedProduct = practice.findProductByName(productName);
        assertThat(updatedProduct.getStock()).isEqualTo(85);

        // When: 사용 가능한 재고보다 많이 감소 시도 (예외 발생 또는 적절한 처리)
        // 참고: 구현체에서 이 경우를 처리해야 함 - 예상 동작을 문서화
        // 현재는 재고가 음수가 되지 않는지만 테스트
        practice.decreaseStock(productName, 85);
        Product finalProduct = practice.findProductByName(productName);
        assertThat(finalProduct.getStock()).isEqualTo(0);
    }

    /**
     * 테스트 4: 카테고리별 상품 검색
     *
     * 요구사항:
     * - 다양한 카테고리의 상품 추가
     * - 카테고리별로 상품 조회
     * - 해당 카테고리의 상품만 반환되는지 검증
     * - 결과가 가격 내림차순으로 정렬되어야 함
     */
    @Test
    @Order(4)
    @DisplayName("카테고리별_상품을_조회한다")
    void findProductsByCategory() {
        // Given: 다양한 카테고리의 상품 추가
        insertTestProduct("무선 마우스", "29900", "electronics", 50);
        insertTestProduct("기계식 키보드", "89000", "electronics", 30);
        insertTestProduct("USB-C 케이블", "12000", "electronics", 100);
        insertTestProduct("노트북 거치대", "35000", "accessories", 25);
        insertTestProduct("휴대폰 케이스", "15000", "accessories", 80);

        // When: electronics 카테고리 상품 검색
        List<Product> electronics = practice.findProductsByCategory("electronics");

        // Then: 3개의 electronics 상품 검증
        assertThat(electronics).hasSize(3);
        assertThat(electronics)
            .extracting(Product::getCategory)
            .containsOnly("electronics");

        // 가격 내림차순으로 정렬되었는지 검증
        assertThat(electronics.get(0).getName()).isEqualTo("기계식 키보드"); // 89000
        assertThat(electronics.get(1).getName()).isEqualTo("무선 마우스");   // 29900
        assertThat(electronics.get(2).getName()).isEqualTo("USB-C 케이블"); // 12000

        // When: accessories 카테고리 상품 검색
        List<Product> accessories = practice.findProductsByCategory("accessories");

        // Then: 2개의 accessories 상품 검증
        assertThat(accessories).hasSize(2);
        assertThat(accessories)
            .extracting(Product::getCategory)
            .containsOnly("accessories");
    }

    /**
     * 테스트 5: 상품 삭제
     *
     * 요구사항:
     * - 상품 추가
     * - 이름으로 상품 삭제
     * - 상품이 삭제되었는지 검증
     * - 다른 상품들은 남아있는지 검증
     */
    @Test
    @Order(5)
    @DisplayName("상품을_삭제한다")
    void deleteProduct() {
        // Given: 여러 상품 추가
        insertTestProduct("무선 마우스", "29900", "electronics", 50);
        insertTestProduct("기계식 키보드", "89000", "electronics", 30);
        insertTestProduct("USB-C 케이블", "12000", "electronics", 100);

        // 3개의 상품이 존재하는지 검증
        long countBefore = mongoTemplate.count(
            new org.springframework.data.mongodb.core.query.Query(),
            Product.class
        );
        assertThat(countBefore).isEqualTo(3);

        // When: 상품 하나 삭제
        boolean deleted = practice.deleteProduct("기계식 키보드");

        // Then: 삭제가 성공했는지 검증
        assertThat(deleted).isTrue();

        // 상품이 삭제되었는지 검증
        Product deletedProduct = practice.findProductByName("기계식 키보드");
        assertThat(deletedProduct).isNull();

        // 다른 상품들은 남아있는지 검증
        long countAfter = mongoTemplate.count(
            new org.springframework.data.mongodb.core.query.Query(),
            Product.class
        );
        assertThat(countAfter).isEqualTo(2);

        Product mouse = practice.findProductByName("무선 마우스");
        Product cable = practice.findProductByName("USB-C 케이블");
        assertThat(mouse).isNotNull();
        assertThat(cable).isNotNull();

        // When: 존재하지 않는 상품 삭제 시도
        boolean notDeleted = practice.deleteProduct("존재하지않는상품");

        // Then: false를 반환해야 함
        assertThat(notDeleted).isFalse();
    }

    // 테스트용 상품 추가를 위한 헬퍼 메서드
    private void insertTestProduct(String name, String price, String category, Integer stock) {
        Product product = Product.builder()
            .name(name)
            .price(new BigDecimal(price))
            .category(category)
            .stock(stock)
            .active(true)
            .tags(Arrays.asList("test"))
            .build();
        mongoTemplate.insert(product);
    }
}
