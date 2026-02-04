package com.example.mongolearning.repository;

import com.example.mongolearning.document.Customer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * 고객 리포지토리
 *
 * 학습 내용:
 * - 기본 CRUD 작업
 * - 고유 필드를 위한 쿼리 메서드
 */
@Repository
public interface CustomerRepository extends MongoRepository<Customer, String> {

    // 이메일로 검색 (고유 식별자)
    Optional<Customer> findByEmail(String email);

    // 이름으로 검색
    Optional<Customer> findByName(String name);

    // 이메일 존재 여부 확인
    boolean existsByEmail(String email);
}
