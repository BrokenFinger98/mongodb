package com.example.mongolearning.practice.chapter08;

import com.example.mongolearning.document.Order;
import com.example.mongolearning.document.Product;
import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

/**
 * Chapter 08: Spring Data MongoDB 심화 실습 - 정답
 *
 * 이 클래스는 SpringDataPractice의 정답 코드입니다.
 *
 * 학습 포인트:
 * 1. Repository 쿼리 메서드는 메서드명만으로 쿼리가 자동 생성됩니다
 * 2. @Query 어노테이션으로 복잡한 쿼리를 JSON 형식으로 작성할 수 있습니다
 * 3. MongoTemplate + Criteria API로 동적 쿼리를 타입 세이프하게 작성합니다
 * 4. Aggregation API는 복잡한 집계 파이프라인을 자바 코드로 표현합니다
 * 5. @EnableMongoAuditing으로 생성/수정 시간을 자동 관리합니다
 * 6. Enum은 기본적으로 문자열로 변환되어 저장됩니다
 * 7. Fluent API로 더 읽기 좋은 쿼리를 작성할 수 있습니다
 */
@Component
public class SpringDataSolution {

    private final MongoTemplate mongoTemplate;
    private final ProductQuerySolutionRepository productRepository;
    private final OrderQueryRepository orderRepository;

    public SpringDataSolution(
            MongoTemplate mongoTemplate,
            ProductQuerySolutionRepository productRepository,
            OrderQueryRepository orderRepository
    ) {
        this.mongoTemplate = mongoTemplate;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    /**
     * 해답 1: 쿼리 메서드로 카테고리별 상품 조회
     *
     * 해설:
     * - Spring Data MongoDB의 쿼리 메서드 네이밍 규칙을 사용합니다
     * - findBy + 필드명 형태로 메서드를 정의하면 자동으로 쿼리가 생성됩니다
     * - 예: findByCategory → { "category": ?0 } 쿼리로 변환
     *
     * 실무 팁:
     * - 단순 조건은 쿼리 메서드를 사용하는 것이 가독성이 좋습니다
     * - 메서드명이 너무 길어지면 @Query 사용을 고려하세요
     */
    public List<Product> findByCategory(String category) {
        return productRepository.findByCategory(category);
    }

    /**
     * 해답 2: @Query 어노테이션으로 복합 조건 조회
     *
     * 해설:
     * - @Query 어노테이션에 MongoDB 쿼리를 JSON 형식으로 작성합니다
     * - 파라미터는 ?0, ?1, ?2 형태로 순서대로 참조합니다
     * - $gte, $lte, $in 등 MongoDB 연산자를 그대로 사용할 수 있습니다
     *
     * 실무 팁:
     * - 복잡한 조건이나 MongoDB 특수 연산자가 필요할 때 유용합니다
     * - 쿼리 메서드명이 너무 길어질 때 대안으로 사용합니다
     * - JSON 형식이므로 오타에 주의하세요 (런타임 에러 발생 가능)
     */
    public List<Product> findByComplexCondition(String category, BigDecimal minPrice) {
        return productRepository.findByCategoryAndMinPrice(category, minPrice);
    }

    /**
     * 해답 3: MongoTemplate으로 동적 쿼리 실행
     *
     * 해설:
     * - Query와 Criteria API를 사용하여 조건을 동적으로 구성합니다
     * - Criteria.where(field)로 필드를 지정하고 is(), gte() 등으로 조건을 추가합니다
     * - 여러 조건을 and()로 연결하거나 개별적으로 addCriteria()합니다
     *
     * 실무 팁:
     * - 검색 필터가 선택적일 때 (null일 수 있을 때) 매우 유용합니다
     * - 타입 세이프하므로 컴파일 타임에 오류를 잡을 수 있습니다
     * - JPA의 Criteria API와 유사한 패턴입니다
     */
    public List<Product> searchDynamic(Map<String, Object> filters) {
        Query query = new Query();

        // 카테고리 조건 추가
        if (filters.containsKey("category")) {
            query.addCriteria(Criteria.where("category").is(filters.get("category")));
        }

        // 최소 가격 조건 추가
        if (filters.containsKey("minPrice")) {
            query.addCriteria(Criteria.where("price").gte(filters.get("minPrice")));
        }

        // 활성화 상태 조건 추가
        if (filters.containsKey("active")) {
            query.addCriteria(Criteria.where("active").is(filters.get("active")));
        }

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 해답 4: Aggregation API로 카테고리별 통계 조회
     *
     * 해설:
     * - Aggregation.newAggregation()으로 파이프라인을 구성합니다
     * - group(): SQL의 GROUP BY와 동일한 역할
     * - count().as("count"): 그룹별 개수 세기
     * - avg("price").as("avgPrice"): 평균 계산
     * - mongoTemplate.aggregate()로 실행하고 결과를 Document로 받습니다
     *
     * 실무 팁:
     * - 복잡한 통계나 리포트 생성에 매우 강력합니다
     * - match, project, sort, limit 등 다양한 스테이지를 조합할 수 있습니다
     * - MongoDB의 Aggregation Framework를 자바 코드로 표현한 것입니다
     * - explain()으로 실행 계획을 확인하여 성능을 최적화하세요
     */
    public List<Document> getCategoryStats() {
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.group("category")
                        .count().as("count")
                        .avg("price").as("avgPrice")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
                aggregation,
                "products",
                Document.class
        );

        return results.getMappedResults();
    }

    /**
     * 해답 5: Auditing으로 생성일시 자동 설정
     *
     * 해설:
     * - Product 엔티티에 @CreatedDate, @LastModifiedDate가 설정되어 있습니다
     * - MongoConfig에 @EnableMongoAuditing을 추가하면 자동으로 동작합니다
     * - mongoTemplate.save()를 호출하면 저장 전에 자동으로 날짜가 설정됩니다
     *
     * 실무 팁:
     * - Auditing은 생성/수정 정보를 자동으로 관리하여 휴먼 에러를 방지합니다
     * - @CreatedBy, @LastModifiedBy로 생성/수정자도 자동 기록할 수 있습니다
     * - AuditorAware 인터페이스를 구현하여 현재 사용자 정보를 제공합니다
     */
    public Product saveWithAudit(Product product) {
        return mongoTemplate.save(product);
    }

    /**
     * 해답 6: Enum 변환 처리
     *
     * 해설:
     * - Spring Data MongoDB는 Enum을 기본적으로 문자열(name())로 저장합니다
     * - 별도의 Converter 없이도 자동으로 변환됩니다
     * - 조회 시에도 자동으로 Enum 타입으로 역변환됩니다
     *
     * 실무 팁:
     * - 기본 문자열 변환 대신 ordinal()이나 커스텀 값을 사용하려면 Converter 구현
     * - Converter 예시:
     *   @WritingConverter
     *   class OrderStatusWriteConverter implements Converter<OrderStatus, String> {
     *       public String convert(OrderStatus status) {
     *           return status.name().toLowerCase();
     *       }
     *   }
     * - MongoCustomConversions 빈에 등록하여 사용합니다
     */
    public Order saveWithEnumConversion(Order order) {
        return mongoTemplate.save(order);
    }

    /**
     * 해답 7: Fluent API로 상품을 조회합니다
     *
     * 해설:
     * - mongoTemplate.query(Entity.class)로 Fluent API를 시작합니다
     * - .matching(query)로 쿼리 조건을 지정합니다
     * - .all()로 모든 결과를 List로 반환합니다
     * - Criteria API와 동일한 기능이지만 메서드 체이닝으로 더 읽기 좋습니다
     *
     * Criteria API vs Fluent API 비교:
     *
     * [Criteria API 방식]
     * Query query = new Query();
     * query.addCriteria(Criteria.where("category").is(category));
     * query.addCriteria(Criteria.where("price").gte(minPrice));
     * return mongoTemplate.find(query, Product.class);
     *
     * [Fluent API 방식]
     * return mongoTemplate.query(Product.class)
     *     .matching(query(where("category").is(category).and("price").gte(minPrice)))
     *     .all();
     *
     * 실무 팁:
     * - 코드가 더 간결하고 가독성이 좋습니다
     * - static import를 활용하면 더욱 깔끔해집니다 (where, query)
     * - 단일 조회에서는 Fluent API, 복잡한 동적 쿼리에서는 Criteria API 사용을 권장합니다
     */
    public List<Product> findByFluentApi(String category, BigDecimal minPrice) {
        return mongoTemplate.query(Product.class)
                .matching(query(where("category").is(category).and("price").gte(minPrice)))
                .all();
    }

    /**
     * Fluent API 예제 2: 존재 여부 확인
     *
     * 해설:
     * - .exists()로 조건에 맞는 문서가 존재하는지 boolean으로 반환합니다
     * - 전체 문서를 가져오지 않고 존재 여부만 확인하므로 성능이 좋습니다
     *
     * 실무 팁:
     * - 중복 체크나 유효성 검증에 유용합니다
     * - 예: 이메일 중복 확인, 사용자 존재 여부 확인
     */
    public boolean existsByFluent(String name) {
        return mongoTemplate.query(Product.class)
                .matching(query(where("name").is(name)))
                .exists();
    }

    /**
     * Fluent API 예제 3: 첫 번째 결과만 조회
     *
     * 해설:
     * - .first()로 조건에 맞는 첫 번째 문서만 Optional로 반환합니다
     * - 정렬을 적용하여 원하는 순서의 첫 번째 문서를 가져올 수 있습니다
     * - Optional을 반환하므로 null-safe한 코드를 작성할 수 있습니다
     *
     * Criteria API vs Fluent API 비교:
     *
     * [Criteria API 방식]
     * Query query = new Query()
     *     .addCriteria(Criteria.where("category").is(category))
     *     .with(Sort.by(Sort.Direction.DESC, "price"))
     *     .limit(1);
     * Product product = mongoTemplate.findOne(query, Product.class);
     * return Optional.ofNullable(product);
     *
     * [Fluent API 방식]
     * return mongoTemplate.query(Product.class)
     *     .matching(query(where("category").is(category)).with(Sort.by(Sort.Direction.DESC, "price")))
     *     .first();
     *
     * 실무 팁:
     * - 가장 최근 데이터, 가장 비싼/저렴한 상품 등을 조회할 때 유용합니다
     * - .firstValue()를 사용하면 Optional 대신 바로 값을 반환합니다 (null 가능)
     */
    public Optional<Product> findFirstByFluent(String category) {
        return mongoTemplate.query(Product.class)
                .matching(query(where("category").is(category)).with(Sort.by(Sort.Direction.DESC, "price")))
                .first();
    }

    /**
     * Fluent API 예제 4: 개수 세기
     *
     * 해설:
     * - .count()로 조건에 맞는 문서의 개수를 long으로 반환합니다
     * - 문서를 가져오지 않고 개수만 세므로 성능이 좋습니다
     *
     * 실무 팁:
     * - 통계, 페이징의 총 개수 계산 등에 유용합니다
     * - 예: 카테고리별 상품 개수, 활성 사용자 수
     */
    public long countByFluent(String category) {
        return mongoTemplate.query(Product.class)
                .matching(query(where("category").is(category)))
                .count();
    }
}
