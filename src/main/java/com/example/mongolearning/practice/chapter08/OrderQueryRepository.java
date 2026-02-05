package com.example.mongolearning.practice.chapter08;

import com.example.mongolearning.document.Order;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

/**
 * Order 쿼리 실습용 Repository
 *
 * 이 Repository는 SpringDataPractice에서 사용됩니다.
 * 기본 CRUD 메서드만 제공합니다.
 */
@Repository
public interface OrderQueryRepository extends MongoRepository<Order, String> {
    // 기본 메서드만 사용
}
