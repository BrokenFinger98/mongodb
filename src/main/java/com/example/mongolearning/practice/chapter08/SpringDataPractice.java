package com.example.mongolearning.practice.chapter08;

import com.example.mongolearning.document.Order;
import com.example.mongolearning.document.Product;
import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Chapter 08: Spring Data MongoDB 심화 실습
 *
 * 이 클래스의 메서드들을 구현하여 테스트를 통과시키세요.
 *
 * 학습 목표:
 * 1. Repository 쿼리 메서드 네이밍 규칙
 * 2. @Query 어노테이션 사용법
 * 3. MongoTemplate과 Criteria API
 * 4. Aggregation API로 통계 생성
 * 5. Auditing 설정
 * 6. Enum 변환 처리
 * 7. Fluent API로 쿼리 작성
 */
@Component
public class SpringDataPractice {

    private final MongoTemplate mongoTemplate;
    private final ProductQueryRepository productRepository;
    private final OrderQueryRepository orderRepository;

    public SpringDataPractice(
            MongoTemplate mongoTemplate,
            ProductQueryRepository productRepository,
            OrderQueryRepository orderRepository
    ) {
        this.mongoTemplate = mongoTemplate;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    /**
     * 문제 1: 쿼리 메서드로 카테고리별 상품 조회
     *
     * 요구사항:
     * - Repository의 쿼리 메서드를 사용하여 특정 카테고리의 상품을 조회하세요
     * - ProductQueryRepository에 적절한 메서드를 추가하세요
     *
     * 힌트:
     * 1. Spring Data MongoDB의 쿼리 메서드 네이밍 규칙을 사용하세요
     * 2. findBy + 필드명 형태로 메서드를 정의하면 자동으로 쿼리가 생성됩니다
     * 3. 예: findByCategory(String category)
     *
     * @param category 조회할 카테고리
     * @return 해당 카테고리의 상품 목록
     */
    public List<Product> findByCategory(String category) {
        // TODO: ProductQueryRepository의 쿼리 메서드를 호출하세요
        // 1. productRepository에서 카테고리로 조회하는 메서드를 호출
        // 2. ProductQueryRepository 인터페이스에 메서드를 먼저 추가해야 합니다
        return null;
    }

    /**
     * 문제 2: @Query 어노테이션으로 복합 조건 조회
     *
     * 요구사항:
     * - 특정 카테고리이면서 가격이 최소 금액 이상인 상품을 조회하세요
     * - ProductQueryRepository에 @Query 어노테이션을 사용한 메서드를 추가하세요
     *
     * 힌트:
     * 1. @Query 어노테이션에 MongoDB 쿼리를 JSON 형식으로 작성합니다
     * 2. 파라미터는 ?0, ?1 형태로 참조합니다
     * 3. 예: @Query("{ 'category': ?0, 'price': { $gte: ?1 } }")
     * 4. $gte는 "greater than or equal" 연산자입니다
     *
     * @param category 조회할 카테고리
     * @param minPrice 최소 가격
     * @return 조건에 맞는 상품 목록
     */
    public List<Product> findByComplexCondition(String category, BigDecimal minPrice) {
        // TODO: ProductQueryRepository의 @Query 메서드를 호출하세요
        // 1. ProductQueryRepository에 @Query 어노테이션을 사용한 메서드 추가
        // 2. 메서드 이름: findByCategoryAndMinPrice
        // 3. 파라미터: category, minPrice
        return null;
    }

    /**
     * 문제 3: MongoTemplate으로 동적 쿼리 실행
     *
     * 요구사항:
     * - Map으로 받은 필터 조건을 기반으로 동적 쿼리를 생성하세요
     * - MongoTemplate과 Criteria API를 사용하세요
     *
     * 힌트:
     * 1. Query query = new Query()로 쿼리 객체를 생성합니다
     * 2. Criteria를 사용하여 조건을 추가합니다
     * 3. filters.containsKey()로 조건 존재 여부를 확인합니다
     * 4. 조건 추가 예시:
     *    - category: Criteria.where("category").is(value)
     *    - minPrice: Criteria.where("price").gte(value)
     *    - active: Criteria.where("active").is(value)
     * 5. query.addCriteria(criteria)로 조건을 쿼리에 추가합니다
     * 6. mongoTemplate.find(query, Product.class)로 실행합니다
     *
     * @param filters 동적 필터 조건 (category, minPrice, active 등)
     * @return 조건에 맞는 상품 목록
     */
    public List<Product> searchDynamic(Map<String, Object> filters) {
        // TODO: MongoTemplate과 Criteria를 사용하여 동적 쿼리를 작성하세요
        // 1. Query와 Criteria 임포트 필요:
        //    import org.springframework.data.mongodb.core.query.Query;
        //    import org.springframework.data.mongodb.core.query.Criteria;
        // 2. Query 객체 생성
        // 3. filters에서 category가 있으면 조건 추가
        // 4. filters에서 minPrice가 있으면 price >= minPrice 조건 추가
        // 5. filters에서 active가 있으면 조건 추가
        // 6. mongoTemplate.find()로 조회
        return null;
    }

    /**
     * 문제 4: Aggregation API로 카테고리별 통계 조회
     *
     * 요구사항:
     * - 카테고리별로 상품 개수와 평균 가격을 계산하세요
     * - Spring Data MongoDB의 Aggregation API를 사용하세요
     *
     * 힌트:
     * 1. Aggregation을 사용하여 파이프라인을 구성합니다
     * 2. 필요한 스테이지:
     *    - group("category"): 카테고리별로 그룹화
     *    - count().as("count"): 개수 세기
     *    - avg("price").as("avgPrice"): 평균 가격 계산
     * 3. 예시:
     *    Aggregation agg = Aggregation.newAggregation(
     *        Aggregation.group("category")
     *            .count().as("count")
     *            .avg("price").as("avgPrice")
     *    );
     * 4. mongoTemplate.aggregate(agg, "products", Document.class)로 실행
     * 5. getMappedResults()로 결과를 List<Document>로 받습니다
     *
     * @return 카테고리별 통계 (Document 리스트)
     */
    public List<Document> getCategoryStats() {
        // TODO: Aggregation API를 사용하여 카테고리별 통계를 조회하세요
        // 1. Aggregation 임포트:
        //    import org.springframework.data.mongodb.core.aggregation.Aggregation;
        // 2. newAggregation()으로 파이프라인 생성
        // 3. group()으로 카테고리별 그룹화
        // 4. count(), avg() 사용
        // 5. mongoTemplate.aggregate()로 실행
        return null;
    }

    /**
     * 문제 5: Auditing으로 생성일시 자동 설정
     *
     * 요구사항:
     * - 상품 저장 시 createdAt과 updatedAt이 자동으로 설정되도록 하세요
     * - MongoTemplate을 사용하여 저장하세요
     *
     * 힌트:
     * 1. Product 엔티티에는 이미 @CreatedDate, @LastModifiedDate가 설정되어 있습니다
     * 2. MongoTemplate의 save() 메서드를 사용하면 자동으로 날짜가 설정됩니다
     * 3. 단, MongoConfig에 @EnableMongoAuditing이 필요합니다
     * 4. mongoTemplate.save(product)를 호출하기만 하면 됩니다
     *
     * @param product 저장할 상품
     * @return 저장된 상품 (ID와 날짜 필드가 채워짐)
     */
    public Product saveWithAudit(Product product) {
        // TODO: MongoTemplate을 사용하여 상품을 저장하세요
        // 1. mongoTemplate.save(product)를 호출
        // 2. 반환된 객체에는 자동으로 createdAt, updatedAt이 설정됩니다
        // 참고: Application 클래스에 @EnableMongoAuditing 어노테이션이 필요합니다
        return null;
    }

    /**
     * 문제 6: Enum 변환 처리
     *
     * 요구사항:
     * - Order 엔티티의 OrderStatus Enum이 올바르게 저장/조회되는지 확인하세요
     * - MongoTemplate을 사용하여 저장하세요
     *
     * 힌트:
     * 1. Spring Data MongoDB는 Enum을 기본적으로 문자열로 저장합니다
     * 2. mongoTemplate.save(order)를 호출하면 자동으로 변환됩니다
     * 3. 커스텀 변환이 필요한 경우 Converter를 구현할 수 있습니다
     * 4. 이 예제에서는 기본 동작만 확인합니다
     *
     * @param order 저장할 주문
     * @return 저장된 주문
     */
    public Order saveWithEnumConversion(Order order) {
        // TODO: MongoTemplate을 사용하여 주문을 저장하세요
        // 1. mongoTemplate.save(order)를 호출
        // 2. OrderStatus Enum이 자동으로 문자열로 변환되어 저장됩니다
        return null;
    }

    /**
     * 문제 7: Fluent API로 상품을 조회합니다.
     *
     * Criteria API와 동일한 기능이지만 체이닝 방식으로 더 읽기 좋은 코드를 작성할 수 있습니다.
     *
     * 요구사항:
     * - 특정 카테고리이면서 가격이 최소 금액 이상인 상품을 조회하세요
     * - MongoTemplate의 Fluent API를 사용하세요
     *
     * 힌트:
     * 1. mongoTemplate.query(Product.class)로 시작합니다
     * 2. .matching(query)로 조건을 지정합니다
     * 3. .all()로 결과를 가져옵니다
     * 4. query는 기존 Criteria API와 동일하게 작성합니다
     *
     * @param category 조회할 카테고리
     * @param minPrice 최소 가격
     * @return 조건에 맞는 상품 목록
     */
    public List<Product> findByFluentApi(String category, BigDecimal minPrice) {
        // TODO: MongoTemplate의 Fluent API를 사용하여 조회하세요
        //
        // 👉 힌트 1: mongoTemplate.query(Product.class) 로 시작합니다
        // 👉 힌트 2: .matching(query) 로 조건을 지정합니다
        // 👉 힌트 3: .all() 로 결과를 가져옵니다
        //
        // 🔑 정답은 SpringDataSolution.java 참고
        return null;
    }
}
