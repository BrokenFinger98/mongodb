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
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Chapter 05: 인덱스 - 정답 코드
 *
 * 학습 포인트:
 * - MongoTemplate.indexOps()로 인덱스 생성
 * - 복합 인덱스 (Compound Index) 구현
 * - Text Index로 전문 검색
 * - TTL Index로 자동 만료
 */
@Component
public class IndexSolution {

    private final MongoTemplate mongoTemplate;
    private final ProductRepository productRepository;

    public IndexSolution(MongoTemplate mongoTemplate, ProductRepository productRepository) {
        this.mongoTemplate = mongoTemplate;
        this.productRepository = productRepository;
    }

    /**
     * 정답 1: 복합 인덱스를 생성하고 쿼리를 실행
     */
    public List<Product> createCompoundIndexAndQuery(String category, BigDecimal minPrice, BigDecimal maxPrice) {
        // 1. 복합 인덱스 생성 (category ASC, price ASC)
        Index compoundIndex = new Index()
                .on("category", Sort.Direction.ASC)
                .on("price", Sort.Direction.ASC)
                .named("category_price_idx");

        mongoTemplate.indexOps(Product.class).ensureIndex(compoundIndex);

        /**
         * 설명:
         * - Index 클래스로 복합 인덱스 정의
         * - on() 메서드로 필드와 정렬 방향 지정
         * - named()로 인덱스명 지정 (옵션)
         * - ensureIndex()로 인덱스 생성 (이미 존재하면 무시)
         *
         * ESR Rule 적용:
         * - E (Equality): category
         * - S/R (Sort/Range): price (정렬이면서 범위 조건)
         */

        // 2. 쿼리 작성
        Query query = new Query();
        query.addCriteria(Criteria.where("category").is(category));
        query.addCriteria(Criteria.where("price").gte(minPrice).lte(maxPrice));
        query.with(Sort.by(Sort.Direction.ASC, "price"));

        /**
         * 설명:
         * - Criteria.where()로 조건 생성
         * - gte(): Greater Than or Equal (이상)
         * - lte(): Less Than or Equal (이하)
         * - Sort.by()로 정렬 조건 추가
         */

        // 3. 쿼리 실행
        List<Product> result = mongoTemplate.find(query, Product.class);

        return result;
    }

    /**
     * 정답 2: Text Index로 상품 검색
     */
    public List<Product> searchProductsByText(String keyword) {
        // 1. Text Index 생성 (name 필드)
        TextIndexDefinition textIndex = TextIndexDefinition.builder()
                .onField("name")
                .build();

        mongoTemplate.indexOps(Product.class).ensureIndex(textIndex);

        /**
         * 설명:
         * - TextIndexDefinition으로 Text Index 정의
         * - onField()로 텍스트 검색 대상 필드 지정
         * - 컬렉션당 하나의 Text Index만 생성 가능
         *
         * 여러 필드에 Text Index:
         * TextIndexDefinition.builder()
         *     .onField("name")
         *     .onField("description")
         *     .withDefaultLanguage("korean")
         *     .build();
         */

        // 2. TextCriteria 생성
        TextCriteria criteria = TextCriteria.forDefaultLanguage()
                .matching(keyword);

        /**
         * 설명:
         * - TextCriteria로 텍스트 검색 조건 생성
         * - forDefaultLanguage(): 기본 언어 사용
         * - matching(): 검색 키워드 지정
         *
         * 고급 검색:
         * - matchingAny("keyword1", "keyword2"): OR 검색
         * - matchingPhrase("exact phrase"): 정확한 구문 검색
         */

        // 3. TextQuery 생성 및 실행
        TextQuery textQuery = TextQuery.queryText(criteria)
                .sortByScore();  // 관련도 스코어로 정렬

        /**
         * 설명:
         * - TextQuery로 텍스트 검색 쿼리 생성
         * - sortByScore(): 관련도 높은 순으로 정렬
         * - includeScore(): 스코어 포함 (필요시)
         */

        List<Product> result = mongoTemplate.find(textQuery, Product.class);

        return result;
    }

    /**
     * 정답 3: TTL Index 생성 및 테스트 문서 저장
     */
    public String createTTLIndexAndVerify() {
        // 1. TTL Index 생성 (5초 후 만료)
        Index ttlIndex = new Index()
                .on("createdAt", Sort.Direction.ASC)
                .expire(5, TimeUnit.SECONDS)
                .named("createdAt_ttl_idx");

        mongoTemplate.indexOps(Product.class).ensureIndex(ttlIndex);

        /**
         * 설명:
         * - expire()로 TTL 설정
         * - TimeUnit으로 시간 단위 지정
         * - createdAt 필드는 Date 또는 LocalDateTime 타입이어야 함
         *
         * TTL 동작 원리:
         * - MongoDB 백그라운드 스레드가 60초마다 실행
         * - expireAfterSeconds 이후 문서를 자동 삭제
         * - 정확한 시간 보장 안 됨 (최대 60초 지연 가능)
         *
         * 주의사항:
         * - TTL Index는 단일 필드에만 생성 가능
         * - 복합 인덱스에서는 TTL 동작 안 함
         * - Date/LocalDateTime 타입 필드만 가능
         */

        // 2. 테스트 상품 생성 및 저장
        Product product = Product.builder()
                .name("임시 상품")
                .category("temp")
                .price(BigDecimal.ZERO)
                .stock(0)
                .active(false)
                .createdAt(LocalDateTime.now())  // 현재 시간
                .build();

        Product saved = productRepository.save(product);

        /**
         * 동작 흐름:
         * 1. createdAt = 2024-02-05 10:00:00
         * 2. TTL = 5초
         * 3. 만료 시간 = 2024-02-05 10:00:05
         * 4. 백그라운드 스레드가 60초마다 확인
         * 5. 2024-02-05 10:01:00 실행 시 삭제됨
         *
         * 실제 삭제 시간: 10:00:05 ~ 10:01:05 사이
         */

        return saved.getId();
    }

    /**
     * 추가 예제: Unique Index 생성
     */
    public void createUniqueIndex() {
        Index uniqueIndex = new Index()
                .on("email", Sort.Direction.ASC)
                .unique()  // 고유 인덱스
                .named("email_unique_idx");

        mongoTemplate.indexOps(Product.class).ensureIndex(uniqueIndex);

        /**
         * 설명:
         * - unique()로 고유 인덱스 설정
         * - 중복 값 insert 시 DuplicateKeyError 발생
         * - null 값도 하나만 허용
         */
    }

    /**
     * 추가 예제: Partial Index 생성 (조건부 인덱스)
     */
    public void createPartialIndex() {
        Index partialIndex = new Index()
                .on("price", Sort.Direction.ASC)
                .partial(org.springframework.data.mongodb.core.index.PartialIndexFilter.of(Criteria.where("active").is(true)))  // active=true인 문서만 인덱싱
                .named("active_products_price_idx");

        mongoTemplate.indexOps(Product.class).ensureIndex(partialIndex);

        /**
         * 설명:
         * - partial()로 조건부 인덱스 생성
         * - 조건 만족하는 문서만 인덱싱 → 인덱스 크기 감소
         * - 디스크 공간 절약, 쓰기 성능 향상
         *
         * 사용 사례:
         * - active 상품만 자주 조회
         * - inactive 상품은 인덱싱 불필요
         */
    }

    /**
     * 추가 예제: Sparse Index 생성 (희소 인덱스)
     */
    public void createSparseIndex() {
        Index sparseIndex = new Index()
                .on("phoneNumber", Sort.Direction.ASC)
                .sparse()  // 필드가 존재하는 문서만 인덱싱
                .named("phoneNumber_sparse_idx");

        mongoTemplate.indexOps(Product.class).ensureIndex(sparseIndex);

        /**
         * 설명:
         * - sparse()로 희소 인덱스 생성
         * - phoneNumber 필드가 있는 문서만 인덱싱
         * - null이거나 필드가 없는 문서는 제외
         *
         * Partial Index와의 차이:
         * - Sparse: 필드 존재 여부만 확인
         * - Partial: 복잡한 조건 지정 가능
         */
    }
}
