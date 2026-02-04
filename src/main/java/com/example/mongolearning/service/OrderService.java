package com.example.mongolearning.service;

import com.example.mongolearning.document.Order;
import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.OrderRepository;
import com.example.mongolearning.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * 주문 서비스
 *
 * 학습 내용:
 * - @Transactional을 사용한 다중 문서 트랜잭션
 * - 복잡한 비즈니스 로직 (재고 업데이트를 포함한 주문 생성)
 * - 상태 관리
 * - 주문 항목 계산
 * - 날짜 범위 쿼리
 */
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * 자동 재고 차감과 함께 새로운 주문 생성
     *
     * MongoDB 다중 문서 트랜잭션 예제
     * - 주문 문서 생성
     * - 각 상품의 재고 업데이트
     * - 작업 실패 시 롤백
     *
     * @Transactional은 여러 컬렉션에 걸친 원자성을 보장함
     */
    @Transactional
    public Order createOrder(String customerId, List<OrderItemRequest> itemRequests) {
        // 고객 존재 여부 검증
        if (customerId == null || customerId.isEmpty()) {
            throw new IllegalArgumentException("Customer ID is required");
        }

        // 주문 항목 구성 및 총액 계산
        List<Order.OrderItem> orderItems = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        for (OrderItemRequest request : itemRequests) {
            // 상품 조회 및 재고 검증
            Product product = productRepository.findById(request.getProductId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Product not found: " + request.getProductId()));

            if (!product.getActive()) {
                throw new IllegalArgumentException(
                        "Product is not active: " + product.getName());
            }

            if (product.getStockQuantity() < request.getQuantity()) {
                throw new IllegalArgumentException(
                        "Insufficient stock for product: " + product.getName() +
                        " (Available: " + product.getStockQuantity() +
                        ", Requested: " + request.getQuantity() + ")");
            }

            // 소계 계산
            BigDecimal subtotal = product.getPrice()
                    .multiply(BigDecimal.valueOf(request.getQuantity()));

            // 주문 항목 생성
            Order.OrderItem orderItem = Order.OrderItem.builder()
                    .productId(product.getId())
                    .productName(product.getName())
                    .quantity(request.getQuantity())
                    .price(product.getPrice())
                    .subtotal(subtotal)
                    .build();

            orderItems.add(orderItem);
            totalAmount = totalAmount.add(subtotal);

            // 원자적 연산을 사용한 재고 차감
            Query query = new Query(Criteria.where("_id").is(product.getId()));
            Update update = new Update()
                    .inc("stock_quantity", -request.getQuantity())
                    .set("updated_at", LocalDateTime.now());

            var result = mongoTemplate.updateFirst(query, update, Product.class);

            if (result.getModifiedCount() == 0) {
                throw new IllegalStateException(
                        "Failed to update stock for product: " + product.getName());
            }
        }

        // 주문 생성
        Order order = Order.builder()
                .customerId(customerId)
                .items(orderItems)
                .totalAmount(totalAmount)
                .status(Order.OrderStatus.PENDING)
                .orderDate(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        return orderRepository.save(order);
    }

    /**
     * ID로 주문 조회
     */
    public Optional<Order> findById(String orderId) {
        return orderRepository.findById(orderId);
    }

    /**
     * 고객의 모든 주문 조회
     */
    public List<Order> findByCustomerId(String customerId) {
        return orderRepository.findByCustomerId(customerId);
    }

    /**
     * 상태별 주문 조회
     */
    public List<Order> findByStatus(Order.OrderStatus status) {
        return orderRepository.findByStatus(status);
    }

    /**
     * 날짜 범위로 주문 조회
     */
    public List<Order> findByDateRange(LocalDateTime startDate, LocalDateTime endDate) {
        return orderRepository.findByOrderDateBetween(startDate, endDate);
    }

    /**
     * 고객의 최근 주문 조회
     */
    public List<Order> getRecentOrdersByCustomer(String customerId) {
        return orderRepository.findRecentOrdersByCustomer(customerId);
    }

    /**
     * 주문 상태 업데이트
     *
     * 상태 워크플로우 관리 예제
     */
    public boolean updateOrderStatus(String orderId, Order.OrderStatus newStatus) {
        Optional<Order> orderOpt = orderRepository.findById(orderId);

        if (orderOpt.isEmpty()) {
            throw new IllegalArgumentException("Order not found: " + orderId);
        }

        Order order = orderOpt.get();

        // 상태 전환 검증
        if (!isValidStatusTransition(order.getStatus(), newStatus)) {
            throw new IllegalArgumentException(
                    "Invalid status transition from " + order.getStatus() + " to " + newStatus);
        }

        Query query = new Query(Criteria.where("_id").is(orderId));
        Update update = new Update()
                .set("status", newStatus)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Order.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 주문 취소 및 재고 복원
     *
     * 보상 트랜잭션 예제
     * - 주문 상태를 CANCELLED로 업데이트
     * - 상품 재고 수량 복원
     */
    @Transactional
    public boolean cancelOrder(String orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found: " + orderId));

        // PENDING 또는 CONFIRMED 상태의 주문만 취소 가능
        if (order.getStatus() != Order.OrderStatus.PENDING &&
            order.getStatus() != Order.OrderStatus.CONFIRMED) {
            throw new IllegalStateException(
                    "Cannot cancel order with status: " + order.getStatus());
        }

        // 각 항목의 재고 복원
        for (Order.OrderItem item : order.getItems()) {
            Query query = new Query(Criteria.where("_id").is(item.getProductId()));
            Update update = new Update()
                    .inc("stock_quantity", item.getQuantity())
                    .set("updated_at", LocalDateTime.now());

            mongoTemplate.updateFirst(query, update, Product.class);
        }

        // 주문 상태 업데이트
        Query query = new Query(Criteria.where("_id").is(orderId));
        Update update = new Update()
                .set("status", Order.OrderStatus.CANCELLED)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Order.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 상태 전환 검증
     *
     * 허용되는 상태 전환에 대한 비즈니스 규칙
     */
    private boolean isValidStatusTransition(Order.OrderStatus currentStatus,
                                           Order.OrderStatus newStatus) {
        // 동일 상태 허용 (멱등성)
        if (currentStatus == newStatus) {
            return true;
        }

        return switch (currentStatus) {
            case PENDING -> newStatus == Order.OrderStatus.CONFIRMED ||
                          newStatus == Order.OrderStatus.CANCELLED;
            case CONFIRMED -> newStatus == Order.OrderStatus.PROCESSING ||
                            newStatus == Order.OrderStatus.CANCELLED;
            case PROCESSING -> newStatus == Order.OrderStatus.SHIPPED;
            case SHIPPED -> newStatus == Order.OrderStatus.DELIVERED;
            case DELIVERED, CANCELLED -> false; // 최종 상태
        };
    }

    /**
     * 고객별 주문 수 조회
     */
    public long getOrderCountByCustomer(String customerId) {
        Query query = new Query(Criteria.where("customer_id").is(customerId));
        return mongoTemplate.count(query, Order.class);
    }

    /**
     * 고객별 총 주문 금액 조회
     */
    public BigDecimal getTotalOrderAmountByCustomer(String customerId) {
        List<Order> orders = orderRepository.findByCustomerId(customerId);
        return orders.stream()
                .filter(order -> order.getStatus() != Order.OrderStatus.CANCELLED)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * 주문 항목 생성을 위한 요청 DTO
     */
    public static class OrderItemRequest {
        private String productId;
        private Integer quantity;

        public OrderItemRequest() {
        }

        public OrderItemRequest(String productId, Integer quantity) {
            this.productId = productId;
            this.quantity = quantity;
        }

        public String getProductId() {
            return productId;
        }

        public void setProductId(String productId) {
            this.productId = productId;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }
    }
}
