package com.example.mongolearning.repository.custom;

import com.example.mongolearning.document.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Product 문서를 위한 커스텀 리포지토리 인터페이스.
 *
 * 학습 내용:
 * - 표준 MongoRepository를 넘어서는 커스텀 쿼리 메서드
 * - 동적 조건을 사용한 복잡한 필터링
 * - 페이지네이션 지원
 * - Aggregation 파이프라인 사용
 *
 * 이 인터페이스는 Product 컬렉션에 대한 고급 검색 및 필터링 작업의 계약을 정의합니다.
 * 구현체는 유연한 쿼리 빌딩을 위해 MongoTemplate과 Criteria API를 사용합니다.
 */
public interface ProductRepositoryCustom {

    /**
     * 여러 조건으로 상품 검색.
     *
     * @param category 상품 카테고리 (null 가능)
     * @param minPrice 최소 가격 (null 가능)
     * @param maxPrice 최대 가격 (null 가능)
     * @param inStock 재고가 있어야 하는지 여부
     * @return 모든 조건과 일치하는 상품 목록
     */
    List<Product> searchProducts(String category, BigDecimal minPrice, BigDecimal maxPrice, boolean inStock);

    /**
     * 동적 필터 맵으로 상품 검색.
     *
     * 맵 기반 접근 방식으로 유연한 필터링을 지원합니다.
     * 일반적인 키: "category", "minPrice", "maxPrice", "stock", "active"
     *
     * @param filterMap 필터 조건을 포함하는 맵
     * @param pageable 페이지네이션 정보
     * @return 필터와 일치하는 상품 페이지
     */
    Page<Product> findByDynamicFilter(Map<String, Object> filterMap, Pageable pageable);

    /**
     * 여러 태그로 상품 검색 (모든 태그가 일치해야 함).
     *
     * @param tags 상품이 포함해야 하는 태그 목록
     * @return 지정된 모든 태그를 포함하는 상품
     */
    List<Product> findProductsWithAllTags(List<String> tags);

    /**
     * 지정된 태그 중 하나라도 포함하는 상품 검색.
     *
     * @param tags 상품이 하나 이상 포함해야 하는 태그 목록
     * @return 지정된 태그 중 하나라도 포함하는 상품
     */
    List<Product> findProductsWithAnyTag(List<String> tags);

    /**
     * 이름과 카테고리에서 텍스트 검색으로 상품 찾기.
     *
     * @param searchText 검색할 텍스트
     * @param pageable 페이지네이션 정보
     * @return 검색 텍스트와 일치하는 상품 페이지
     */
    Page<Product> searchByText(String searchText, Pageable pageable);

    /**
     * Aggregation 파이프라인을 사용하여 카테고리별 상품 통계 가져오기.
     *
     * 다음을 포함한 집계 데이터를 반환합니다:
     * - 카테고리별 평균 가격
     * - 카테고리별 총 상품 수
     * - 카테고리별 평균 재고 수준
     *
     * @return 카테고리 통계 목록
     */
    List<CategoryStatistics> getCategoryStatistics();

    /**
     * 정규식을 사용한 텍스트 검색으로 복잡한 중첩 조건을 가진 상품 찾기.
     *
     * @param namePattern 상품 이름의 정규식 패턴
     * @param minPrice 최소 가격
     * @param maxPrice 최대 가격
     * @return 모든 조건과 일치하는 상품
     */
    List<Product> findByNamePatternAndPriceRange(String namePattern, BigDecimal minPrice, BigDecimal maxPrice);

    /**
     * 여러 필드로 정렬되고 페이지네이션이 적용된 상품 가져오기.
     *
     * @param sortField 기본 정렬 필드
     * @param ascending 정렬 방향
     * @param pageable 페이지네이션 정보
     * @return 지정된 필드로 정렬된 상품 페이지
     */
    Page<Product> findProductsSorted(String sortField, boolean ascending, Pageable pageable);

    /**
     * 동적 조건과 일치하는 상품 삭제.
     *
     * @param filterMap 삭제 조건을 포함하는 맵
     * @return 삭제된 문서 수
     */
    long deleteByDynamicFilter(Map<String, Object> filterMap);

    /**
     * Aggregation에서 나온 카테고리 통계를 위한 DTO.
     */
    record CategoryStatistics(
            String category,
            long productCount,
            BigDecimal averagePrice,
            Integer averageStock,
            BigDecimal totalValue
    ) {}
}
