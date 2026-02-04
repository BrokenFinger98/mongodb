package com.example.mongolearning.repository.custom;

import com.example.mongolearning.document.Product;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * MongoTemplate을 사용한 ProductRepositoryCustom의 구현체.
 *
 * 학습 내용:
 * - 복잡한 쿼리 작업을 위한 MongoTemplate
 * - 동적 쿼리 빌딩을 위한 Criteria API
 * - 분석 쿼리를 위한 Aggregation 파이프라인
 * - MongoTemplate을 사용한 페이지네이션 지원
 * - 동적 필터 조건 구성
 *
 * MongoTemplate은 파생 쿼리 메서드보다 더 많은 제어를 제공하며,
 * 복잡한 쿼리, 집계, 프로그래밍 방식의 조건 구성을 가능하게 합니다.
 */
@Repository
@RequiredArgsConstructor
public class ProductRepositoryCustomImpl implements ProductRepositoryCustom {

    private final MongoTemplate mongoTemplate;

    /**
     * 여러 조건으로 상품 검색.
     *
     * 모든 null이 아닌 조건을 AND 로직으로 연결하는 쿼리를 구성합니다.
     *
     * @param category 상품 카테고리 (null 가능)
     * @param minPrice 최소 가격 (null 가능)
     * @param maxPrice 최대 가격 (null 가능)
     * @param inStock 재고가 있어야 하는지 여부
     * @return 모든 조건과 일치하는 상품 목록
     */
    @Override
    public List<Product> searchProducts(String category, BigDecimal minPrice, BigDecimal maxPrice, boolean inStock) {
        // 추가 조건과 AND로 결합될 빈 Criteria로 시작
        Criteria criteria = new Criteria();

        // 카테고리가 제공된 경우 필터 추가
        if (category != null && !category.isEmpty()) {
            criteria = criteria.and("category").is(category);
        }

        // 가격 범위가 제공된 경우 필터 추가
        if (minPrice != null && maxPrice != null) {
            criteria = criteria.and("price").gte(minPrice).lte(maxPrice);
        } else if (minPrice != null) {
            criteria = criteria.and("price").gte(minPrice);
        } else if (maxPrice != null) {
            criteria = criteria.and("price").lte(maxPrice);
        }

        // 재고 필터 추가
        if (inStock) {
            criteria = criteria.and("stock").gt(0);
        }

        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 페이지네이션이 적용된 동적 필터 맵으로 상품 검색.
     *
     * 맵 기반 접근 방식을 통해 유연한 필터링을 지원합니다.
     * 인식되는 필터 키:
     * - "category": String - 정확한 카테고리 일치
     * - "minPrice": BigDecimal - 최소 가격
     * - "maxPrice": BigDecimal - 최대 가격
     * - "stock": Integer - 최소 재고 수준
     * - "active": Boolean - 활성 상태
     *
     * @param filterMap 필터 조건을 포함하는 맵
     * @param pageable 페이지네이션 정보
     * @return 필터와 일치하는 상품 페이지
     */
    @Override
    public Page<Product> findByDynamicFilter(Map<String, Object> filterMap, Pageable pageable) {
        Criteria criteria = buildCriteriaFromMap(filterMap);

        Query query = new Query(criteria).with(pageable);

        // 페이지네이션을 위한 전체 개수
        long total = mongoTemplate.count(new Query(criteria), Product.class);

        // 페이지네이션이 적용된 결과 조회
        List<Product> products = mongoTemplate.find(query, Product.class);

        return new PageImpl<>(products, pageable, total);
    }

    /**
     * 지정된 모든 태그를 포함하는 상품 검색.
     *
     * tags 배열에 모든 값이 포함된 문서를 찾기 위해 $all 연산자를 사용합니다.
     *
     * @param tags 상품이 포함해야 하는 태그 목록
     * @return 지정된 모든 태그를 포함하는 상품
     */
    @Override
    public List<Product> findProductsWithAllTags(List<String> tags) {
        Criteria criteria = Criteria.where("tags").all(tags);
        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 지정된 태그 중 하나라도 포함하는 상품 검색.
     *
     * tags 배열에 하나 이상의 값이 포함된 문서를 찾기 위해 $in 연산자를 사용합니다.
     *
     * @param tags 상품이 하나 이상 포함해야 하는 태그 목록
     * @return 지정된 태그 중 하나라도 포함하는 상품
     */
    @Override
    public List<Product> findProductsWithAnyTag(List<String> tags) {
        Criteria criteria = Criteria.where("tags").in(tags);
        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 이름과 카테고리 필드에서 텍스트로 상품 검색.
     *
     * 이름과 카테고리에 대해 대소문자를 구분하지 않는 부분 일치를 수행합니다.
     *
     * @param searchText 검색할 텍스트
     * @param pageable 페이지네이션 정보
     * @return 검색 텍스트와 일치하는 상품 페이지
     */
    @Override
    public Page<Product> searchByText(String searchText, Pageable pageable) {
        // 이름과 카테고리 검색을 위한 OR 조건 생성
        Criteria criteria = new Criteria().orOperator(
                Criteria.where("name").regex(searchText, "i"),
                Criteria.where("category").regex(searchText, "i")
        );

        Query query = new Query(criteria).with(pageable);
        long total = mongoTemplate.count(new Query(criteria), Product.class);
        List<Product> products = mongoTemplate.find(query, Product.class);

        return new PageImpl<>(products, pageable, total);
    }

    /**
     * Aggregation 파이프라인을 사용하여 카테고리별 상품 통계 가져오기.
     *
     * MongoDB Aggregation 프레임워크 학습:
     * 1. $group - 카테고리별로 상품을 그룹화하고 통계 계산
     * 2. CategoryStatistics 레코드로 커스텀 결과 매핑
     *
     * @return 카테고리 통계 목록
     */
    @Override
    public List<CategoryStatistics> getCategoryStatistics() {
        // Aggregation 파이프라인 생성
        Aggregation aggregation = Aggregation.newAggregation(
                // Stage 1: 카테고리별로 그룹화하고 통계 계산
                Aggregation.group("category")
                        .count().as("productCount")
                        .avg("price").as("averagePrice")
                        .avg("stock").as("averageStock")
                        .sum("price").as("totalValue"),

                // Stage 2: 상품 개수 기준 내림차순 정렬
                Aggregation.sort(org.springframework.data.domain.Sort.Direction.DESC, "productCount"),

                // Stage 3: 결과 매핑을 위한 필드 프로젝션
                Aggregation.project("productCount", "averagePrice", "averageStock", "totalValue")
                        .and("_id").as("category")
        );

        // Aggregation 실행
        AggregationResults<CategoryStatistics> results = mongoTemplate.aggregate(
                aggregation,
                Product.class,
                CategoryStatistics.class
        );

        return results.getMappedResults();
    }

    /**
     * 이름 패턴과 가격 범위와 일치하는 상품 검색.
     *
     * 유연한 이름 매칭을 위해 정규식을, 가격을 위해 범위를 사용합니다.
     *
     * @param namePattern 상품 이름의 정규식 패턴
     * @param minPrice 최소 가격
     * @param maxPrice 최대 가격
     * @return 모든 조건과 일치하는 상품
     */
    @Override
    public List<Product> findByNamePatternAndPriceRange(String namePattern, BigDecimal minPrice, BigDecimal maxPrice) {
        Criteria criteria = Criteria.where("name").regex(namePattern, "i")
                .and("price").gte(minPrice).lte(maxPrice);

        Query query = new Query(criteria);
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 페이지네이션이 적용된 지정된 필드로 정렬된 상품 가져오기.
     *
     * 정렬 방향 제어와 페이지네이션 결합을 학습합니다.
     *
     * @param sortField 기본 정렬 필드
     * @param ascending 정렬 방향
     * @param pageable 페이지네이션 정보
     * @return 지정된 필드로 정렬된 상품 페이지
     */
    @Override
    public Page<Product> findProductsSorted(String sortField, boolean ascending, Pageable pageable) {
        org.springframework.data.domain.Sort.Direction direction =
                ascending ? org.springframework.data.domain.Sort.Direction.ASC
                        : org.springframework.data.domain.Sort.Direction.DESC;

        // 매개변수의 정렬을 pageable 정렬과 병합
        org.springframework.data.domain.Sort sort = org.springframework.data.domain.Sort
                .by(direction, sortField);

        Query query = new Query().with(sort).with(pageable);
        long total = mongoTemplate.count(new Query(), Product.class);
        List<Product> products = mongoTemplate.find(query, Product.class);

        return new PageImpl<>(products, pageable, total);
    }

    /**
     * 동적 필터 조건과 일치하는 상품 삭제.
     *
     * @param filterMap 삭제 조건을 포함하는 맵
     * @return 삭제된 문서 수
     */
    @Override
    public long deleteByDynamicFilter(Map<String, Object> filterMap) {
        Criteria criteria = buildCriteriaFromMap(filterMap);
        Query query = new Query(criteria);

        var result = mongoTemplate.remove(query, Product.class);
        return result.getDeletedCount();
    }

    /**
     * 필터 맵에서 Criteria를 구성하는 헬퍼 메서드.
     *
     * 여러 필터 키를 지원합니다:
     * - "category": 정확한 일치
     * - "minPrice" 및 "maxPrice": 가격 범위
     * - "stock": 최소 재고 수준
     * - "active": 활성 상태
     *
     * @param filterMap 필터 조건을 포함하는 맵
     * @return AND 로직으로 결합된 Criteria
     */
    private Criteria buildCriteriaFromMap(Map<String, Object> filterMap) {
        List<Criteria> criteriaList = new ArrayList<>();

        // 카테고리 필터 추가
        if (filterMap.containsKey("category") && filterMap.get("category") != null) {
            criteriaList.add(Criteria.where("category").is(filterMap.get("category")));
        }

        // 가격 범위 필터 추가
        if (filterMap.containsKey("minPrice") && filterMap.get("minPrice") != null) {
            criteriaList.add(Criteria.where("price").gte(filterMap.get("minPrice")));
        }
        if (filterMap.containsKey("maxPrice") && filterMap.get("maxPrice") != null) {
            criteriaList.add(Criteria.where("price").lte(filterMap.get("maxPrice")));
        }

        // 재고 필터 추가
        if (filterMap.containsKey("stock") && filterMap.get("stock") != null) {
            criteriaList.add(Criteria.where("stock").gte(filterMap.get("stock")));
        }

        // 활성 필터 추가
        if (filterMap.containsKey("active") && filterMap.get("active") != null) {
            criteriaList.add(Criteria.where("active").is(filterMap.get("active")));
        }

        // 모든 조건을 AND 로직으로 결합
        if (criteriaList.isEmpty()) {
            return new Criteria();
        }

        return new Criteria().andOperator(criteriaList.toArray(new Criteria[0]));
    }
}
