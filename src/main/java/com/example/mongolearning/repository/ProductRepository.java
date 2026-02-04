package com.example.mongolearning.repository;

import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.custom.ProductRepositoryCustom;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

/**
 * MongoRepository와 ProductRepositoryCustom을 확장하는 Product 리포지토리 인터페이스.
 *
 * 학습 내용:
 * - CRUD 작업을 위한 MongoRepository 기본 사용법
 * - 쿼리 메서드 네이밍 규칙
 * - 커스텀 쿼리를 위한 @Query 어노테이션
 * - 복잡한 쿼리를 위한 커스텀 리포지토리 패턴
 *
 * 커스텀 인터페이스는 ProductRepositoryCustomImpl에서 별도로 구현되며
 * MongoTemplate을 사용하여 더 고급 쿼리 시나리오를 처리합니다.
 */
@Repository
public interface ProductRepository extends MongoRepository<Product, String>, ProductRepositoryCustom {

    // 쿼리 메서드 - 이름에 특정 문자열을 포함하는 상품 검색 (대소문자 구분 없음)
    List<Product> findByNameContainingIgnoreCase(String name);

    // 쿼리 메서드 - 카테고리로 검색
    List<Product> findByCategory(String category);

    // 쿼리 메서드 - 활성화된 상품 검색
    List<Product> findByActiveTrue();

    // 쿼리 메서드 - 가격 범위로 검색
    List<Product> findByPriceBetween(BigDecimal minPrice, BigDecimal maxPrice);

    // 쿼리 메서드 - 태그로 검색
    List<Product> findByTagsContaining(String tag);

    // @Query 어노테이션을 사용한 커스텀 쿼리
    @Query("{ 'price': { $lt: ?0 }, 'active': true }")
    List<Product> findActiveProductsUnderPrice(BigDecimal maxPrice);

    // 정렬이 포함된 커스텀 쿼리
    @Query(value = "{ 'category': ?0 }", sort = "{ 'price': 1 }")
    List<Product> findByCategorySortedByPrice(String category);
}
