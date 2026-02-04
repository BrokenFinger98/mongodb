package com.example.mongolearning.repository;

import com.example.mongolearning.document.Order;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 주문 리포지토리
 *
 * 학습 내용:
 * - 여러 조건을 사용하는 쿼리 메서드
 * - 날짜 범위 쿼리
 * - Enum 필드 쿼리
 */
@Repository
public interface OrderRepository extends MongoRepository<Order, String> {

    // 고객 ID로 주문 검색
    List<Order> findByCustomerId(String customerId);

    // 주문 상태로 검색
    List<Order> findByStatus(Order.OrderStatus status);

    // 고객과 상태로 주문 검색
    List<Order> findByCustomerIdAndStatus(String customerId, Order.OrderStatus status);

    // 날짜 범위로 주문 검색
    List<Order> findByOrderDateBetween(LocalDateTime startDate, LocalDateTime endDate);

    // 커스텀 쿼리 - 고객의 최근 주문 조회
    @Query(value = "{ 'customer_id': ?0 }", sort = "{ 'order_date': -1 }")
    List<Order> findRecentOrdersByCustomer(String customerId);
}
