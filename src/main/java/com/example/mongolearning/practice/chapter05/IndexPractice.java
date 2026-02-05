package com.example.mongolearning.practice.chapter05;

import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.ProductRepository;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.data.mongodb.core.index.TextIndexDefinition;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.TextCriteria;
import org.springframework.data.mongodb.core.query.TextQuery;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Chapter 05: 인덱스 - 실습 문제 (Skeleton)
 *
 * TODO: 각 메서드를 구현하세요.
 */
@Component
public class IndexPractice {

    private final MongoTemplate mongoTemplate;
    private final ProductRepository productRepository;

    public IndexPractice(MongoTemplate mongoTemplate, ProductRepository productRepository) {
        this.mongoTemplate = mongoTemplate;
        this.productRepository = productRepository;
    }

    /**
     * 문제 1: 복합 인덱스를 생성하고 쿼리를 실행하세요.
     *
     * 요구사항:
     * 1. category와 price 필드에 복합 인덱스 생성
     *    - ESR Rule 적용: category (Equality) → price (Sort/Range)
     *    - Index 클래스 사용
     *
     * 2. 특정 카테고리의 가격 범위 상품 조회
     *    - category == 입력값
     *    - minPrice <= price <= maxPrice
     *    - price 오름차순 정렬
     *
     * 힌트:
     * - mongoTemplate.indexOps(Product.class).ensureIndex()
     * - Index.on("field", Sort.Direction.ASC)
     * - Query.addCriteria(Criteria.where()...)
     *
     * @param category 카테고리
     * @param minPrice 최소 가격
     * @param maxPrice 최대 가격
     * @return 조회된 상품 목록 (가격 오름차순)
     */
    public List<Product> createCompoundIndexAndQuery(String category, BigDecimal minPrice, BigDecimal maxPrice) {
        // TODO: 1. category와 price에 복합 인덱스 생성
        // 힌트: Index.on("category", Sort.Direction.ASC).on("price", Sort.Direction.ASC)


        // TODO: 2. 쿼리 작성
        // - category 조건
        // - price 범위 조건 (minPrice <= price <= maxPrice)
        // - price 오름차순 정렬


        return Collections.emptyList(); // TODO: 실제 조회 결과 반환
    }

    /**
     * 문제 2: Text Index로 상품을 검색하세요.
     *
     * 요구사항:
     * 1. name 필드에 Text Index 생성
     *    - TextIndexDefinition 사용
     *
     * 2. 키워드로 상품 검색
     *    - TextCriteria로 검색 조건 생성
     *    - 관련도 스코어 포함
     *
     * 힌트:
     * - TextIndexDefinition.builder().onField("name").build()
     * - TextCriteria.forDefaultLanguage().matching(keyword)
     * - TextQuery.queryText(criteria).sortByScore()
     *
     * @param keyword 검색 키워드
     * @return 검색된 상품 목록 (관련도 높은 순)
     */
    public List<Product> searchProductsByText(String keyword) {
        // TODO: 1. Text Index 생성
        // 힌트: TextIndexDefinition definition = TextIndexDefinition.builder().onField("name").build();
        //       mongoTemplate.indexOps(Product.class).ensureIndex(definition);


        // TODO: 2. TextCriteria 생성
        // 힌트: TextCriteria.forDefaultLanguage().matching(keyword)


        // TODO: 3. TextQuery 생성 및 실행
        // 힌트: TextQuery.queryText(criteria).sortByScore()


        return Collections.emptyList(); // TODO: 실제 검색 결과 반환
    }

    /**
     * 문제 3: TTL Index를 생성하고 테스트 문서를 저장하세요.
     *
     * 요구사항:
     * 1. createdAt 필드에 TTL Index 생성 (5초 후 만료)
     *    - Index.on().expire() 사용
     *
     * 2. 테스트용 상품 생성 및 저장
     *    - name: "임시 상품"
     *    - createdAt: 현재 시간
     *
     * 힌트:
     * - Index.on("createdAt", Sort.Direction.ASC).expire(5, TimeUnit.SECONDS)
     * - Product.builder()...createdAt(LocalDateTime.now())...build()
     * - productRepository.save()
     *
     * @return 생성된 상품의 ID
     */
    public String createTTLIndexAndVerify() {
        // TODO: 1. TTL Index 생성 (5초 후 만료)
        // 힌트: Index ttlIndex = new Index().on("createdAt", Sort.Direction.ASC).expire(5, TimeUnit.SECONDS);
        //       mongoTemplate.indexOps(Product.class).ensureIndex(ttlIndex);


        // TODO: 2. 테스트 상품 생성 및 저장
        // 힌트: Product product = Product.builder()
        //           .name("임시 상품")
        //           .category("temp")
        //           .price(BigDecimal.ZERO)
        //           .stock(0)
        //           .active(false)
        //           .createdAt(LocalDateTime.now())
        //           .build();
        //       Product saved = productRepository.save(product);


        return null; // TODO: 저장된 상품의 ID 반환
    }
}
