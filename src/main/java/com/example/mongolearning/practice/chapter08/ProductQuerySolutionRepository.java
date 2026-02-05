package com.example.mongolearning.practice.chapter08;

import com.example.mongolearning.document.Product;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

/**
 * Product 쿼리 실습용 Repository - 정답
 *
 * 학습 포인트:
 * 1. 쿼리 메서드: 메서드명만으로 쿼리 자동 생성
 * 2. @Query 어노테이션: 복잡한 조건을 JSON 형식으로 작성
 */
@Repository
public interface ProductQuerySolutionRepository extends MongoRepository<Product, String> {

    /**
     * 해답 1: 쿼리 메서드로 카테고리별 조회
     *
     * 메서드명 규칙:
     * - findBy + 필드명
     * - 자동으로 { "category": ?0 } 쿼리로 변환됨
     *
     * 다른 예시:
     * - findByName(String name) → { "name": ?0 }
     * - findByPriceGreaterThan(BigDecimal price) → { "price": { $gt: ?0 } }
     * - findByCategoryAndActive(String category, Boolean active) → { "category": ?0, "active": ?1 }
     */
    List<Product> findByCategory(String category);

    /**
     * 해답 2: @Query 어노테이션으로 복합 조건 작성
     *
     * @Query 사용법:
     * - JSON 형식으로 MongoDB 쿼리 작성
     * - 파라미터는 ?0, ?1, ?2 순서로 참조
     * - MongoDB 연산자를 그대로 사용 가능 ($gte, $lte, $in, $or 등)
     *
     * 이 쿼리의 의미:
     * - category가 ?0 (첫 번째 파라미터)와 일치
     * - price가 ?1 (두 번째 파라미터) 이상 ($gte: greater than or equal)
     *
     * 다른 예시:
     * - @Query("{ 'status': { $in: ?0 } }") → status가 리스트에 포함
     * - @Query("{ $or: [{ 'name': ?0 }, { 'tags': ?0 }] }") → OR 조건
     * - @Query("{ 'price': { $gte: ?0, $lte: ?1 } }") → 범위 조건
     */
    @Query("{ 'category': ?0, 'price': { $gte: ?1 } }")
    List<Product> findByCategoryAndMinPrice(String category, BigDecimal minPrice);
}
