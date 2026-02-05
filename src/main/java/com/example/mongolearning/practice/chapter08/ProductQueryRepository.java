package com.example.mongolearning.practice.chapter08;

import com.example.mongolearning.document.Product;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

/**
 * Product 쿼리 실습용 Repository
 *
 * TODO: 아래 메서드들을 추가하여 테스트를 통과시키세요
 *
 * 문제 1: 쿼리 메서드 추가
 * - 메서드명: findByCategory
 * - 파라미터: String category
 * - 반환: List<Product>
 *
 * 문제 2: @Query 어노테이션 사용
 * - 메서드명: findByCategoryAndMinPrice
 * - 파라미터: String category, BigDecimal minPrice
 * - 반환: List<Product>
 * - @Query 어노테이션으로 복합 조건 작성
 */
@Repository
public interface ProductQueryRepository extends MongoRepository<Product, String> {

    // TODO: 문제 1 - 쿼리 메서드를 추가하세요
    // List<Product> findByCategory(String category);

    // TODO: 문제 2 - @Query 어노테이션을 사용한 메서드를 추가하세요
    // @Query("{ 'category': ?0, 'price': { $gte: ?1 } }")
    // List<Product> findByCategoryAndMinPrice(String category, BigDecimal minPrice);
}
