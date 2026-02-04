package com.example.mongolearning.service;

import com.example.mongolearning.document.Order;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.aggregation.GroupOperation;
import org.springframework.data.mongodb.core.aggregation.MatchOperation;
import org.springframework.data.mongodb.core.aggregation.ProjectionOperation;
import org.springframework.data.mongodb.core.aggregation.SortOperation;
import org.springframework.data.mongodb.core.aggregation.UnwindOperation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

/**
 * 리포트 서비스
 *
 * 학습 내용:
 * - Spring Data를 사용한 MongoDB Aggregation Pipeline
 * - 복잡한 집계 연산 ($group, $unwind, $match, $project, $sort)
 * - 데이터 분석 및 리포팅 패턴
 * - 집계 결과 작업
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private final MongoTemplate mongoTemplate;

    /**
     * 월별 매출 리포트 조회
     *
     * 집계 파이프라인:
     * 1. $match - 취소된 주문 필터링
     * 2. $project - 날짜에서 연도와 월 추출
     * 3. $group - 연도와 월별로 그룹화
     * 4. $sort - 연도와 월 기준 내림차순 정렬
     *
     * 월별로 그룹화된 매출 요약 반환
     */
    public List<MonthlySalesReport> getMonthlySalesReport() {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
        );

        ProjectionOperation dateProjection = project()
                .andExpression("year(order_date)").as("year")
                .andExpression("month(order_date)").as("month")
                .andInclude("total_amount");

        GroupOperation groupOperation = group("year", "month")
                .count().as("orderCount")
                .sum("total_amount").as("totalSales")
                .avg("total_amount").as("averageOrderValue");

        ProjectionOperation projectionOperation = project()
                .and("_id.year").as("year")
                .and("_id.month").as("month")
                .andInclude("orderCount", "totalSales", "averageOrderValue");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "year", "month");

        Aggregation aggregation = newAggregation(
                matchOperation,
                dateProjection,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<MonthlySalesReport> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                MonthlySalesReport.class
        );

        return results.getMappedResults();
    }

    /**
     * 특정 날짜 범위의 월별 매출 리포트 조회
     *
     * 날짜 필터링이 포함된 파라미터화된 집계 예제
     */
    public List<MonthlySalesReport> getMonthlySalesReport(LocalDateTime startDate,
                                                          LocalDateTime endDate) {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
                        .and("order_date").gte(startDate).lte(endDate)
        );

        ProjectionOperation dateProjection = project()
                .andExpression("year(order_date)").as("year")
                .andExpression("month(order_date)").as("month")
                .andInclude("total_amount");

        GroupOperation groupOperation = group("year", "month")
                .count().as("orderCount")
                .sum("total_amount").as("totalSales")
                .avg("total_amount").as("averageOrderValue");

        ProjectionOperation projectionOperation = project()
                .and("_id.year").as("year")
                .and("_id.month").as("month")
                .andInclude("orderCount", "totalSales", "averageOrderValue");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "year", "month");

        Aggregation aggregation = newAggregation(
                matchOperation,
                dateProjection,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<MonthlySalesReport> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                MonthlySalesReport.class
        );

        return results.getMappedResults();
    }

    /**
     * 베스트셀러 상품 조회
     *
     * 집계 파이프라인:
     * 1. $match - 활성 주문 필터링
     * 2. $unwind - 주문 항목 배열 분해
     * 3. $group - 상품별 그룹화
     * 4. $project - 출력 형식 지정
     * 5. $sort - 총 판매량 기준 정렬
     * 6. $limit - 상위 N개 상품 조회
     *
     * 임베디드 문서 배열 작업 예제
     */
    public List<TopSellingProduct> getTopSellingProducts(int limit) {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
        );

        UnwindOperation unwindOperation = unwind("order_items");

        GroupOperation groupOperation = group("order_items.product_id")
                .first("order_items.product_name").as("productName")
                .sum("order_items.quantity").as("totalQuantitySold")
                .sum("order_items.subtotal").as("totalRevenue")
                .count().as("orderCount");

        ProjectionOperation projectionOperation = project()
                .and("_id").as("productId")
                .andInclude("productName", "totalQuantitySold", "totalRevenue", "orderCount");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "totalQuantitySold");

        Aggregation aggregation = newAggregation(
                matchOperation,
                unwindOperation,
                groupOperation,
                projectionOperation,
                sortOperation,
                limit(limit)
        );

        AggregationResults<TopSellingProduct> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                TopSellingProduct.class
        );

        return results.getMappedResults();
    }

    /**
     * 구매 금액별 고객 세그먼테이션 조회
     *
     * 집계 파이프라인:
     * 1. $match - 활성 주문 필터링
     * 2. $group - 고객별 그룹화
     * 3. $project - 지표 계산 및 세그먼트 할당
     * 4. $sort - 총 소비액 기준 정렬
     *
     * 고객을 VIP, Regular, New 카테고리로 세그먼트화
     */
    public List<CustomerSegmentation> getCustomerSegmentation() {
        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
        );

        GroupOperation groupOperation = group("customer_id")
                .count().as("orderCount")
                .sum("total_amount").as("totalSpent")
                .avg("total_amount").as("averageOrderValue")
                .first("order_date").as("firstOrderDate")
                .last("order_date").as("lastOrderDate");

        ProjectionOperation projectionOperation = project()
                .and("_id").as("customerId")
                .andInclude("orderCount", "totalSpent", "averageOrderValue",
                           "firstOrderDate", "lastOrderDate")
                .andExpression(
                        "cond(gte(totalSpent, 10000), 'VIP', " +
                        "cond(gte(orderCount, 5), 'Regular', 'New'))"
                ).as("segment");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "totalSpent");

        Aggregation aggregation = newAggregation(
                matchOperation,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<CustomerSegmentation> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                CustomerSegmentation.class
        );

        return results.getMappedResults();
    }

    /**
     * 주문 상태별 요약 조회
     *
     * 상태별 주문 수를 집계하는 간단한 집계
     * 대시보드 개요에 유용함
     */
    public List<OrderStatusSummary> getOrderStatusSummary() {
        GroupOperation groupOperation = group("status")
                .count().as("count")
                .sum("total_amount").as("totalAmount");

        ProjectionOperation projectionOperation = project()
                .and("_id").as("status")
                .andInclude("count", "totalAmount");

        SortOperation sortOperation = sort(Sort.Direction.DESC, "count");

        Aggregation aggregation = newAggregation(
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<OrderStatusSummary> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                OrderStatusSummary.class
        );

        return results.getMappedResults();
    }

    /**
     * 최근 N일간 일별 매출 추이 조회
     *
     * 트렌드 분석을 위한 날짜 기반 집계 예제
     */
    public List<DailySalesTrend> getDailySalesTrend(int days) {
        LocalDateTime startDate = LocalDateTime.now().minusDays(days);

        MatchOperation matchOperation = match(
                Criteria.where("status").ne(Order.OrderStatus.CANCELLED)
                        .and("order_date").gte(startDate)
        );

        ProjectionOperation dateProjection = project()
                .andExpression("year(order_date)").as("year")
                .andExpression("month(order_date)").as("month")
                .andExpression("dayOfMonth(order_date)").as("day")
                .andInclude("total_amount");

        GroupOperation groupOperation = group("year", "month", "day")
                .count().as("orderCount")
                .sum("total_amount").as("totalSales");

        ProjectionOperation projectionOperation = project()
                .and("_id.year").as("year")
                .and("_id.month").as("month")
                .and("_id.day").as("day")
                .andInclude("orderCount", "totalSales");

        SortOperation sortOperation = sort(Sort.Direction.ASC, "year", "month", "day");

        Aggregation aggregation = newAggregation(
                matchOperation,
                dateProjection,
                groupOperation,
                projectionOperation,
                sortOperation
        );

        AggregationResults<DailySalesTrend> results = mongoTemplate.aggregate(
                aggregation,
                "orders",
                DailySalesTrend.class
        );

        return results.getMappedResults();
    }

    /**
     * 집계 쿼리 결과를 위한 DTO 클래스
     */

    public static class MonthlySalesReport {
        private Integer year;
        private Integer month;
        private Long orderCount;
        private BigDecimal totalSales;
        private BigDecimal averageOrderValue;

        public MonthlySalesReport() {
        }

        // Getters and Setters
        public Integer getYear() {
            return year;
        }

        public void setYear(Integer year) {
            this.year = year;
        }

        public Integer getMonth() {
            return month;
        }

        public void setMonth(Integer month) {
            this.month = month;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }

        public BigDecimal getTotalSales() {
            return totalSales;
        }

        public void setTotalSales(BigDecimal totalSales) {
            this.totalSales = totalSales;
        }

        public BigDecimal getAverageOrderValue() {
            return averageOrderValue;
        }

        public void setAverageOrderValue(BigDecimal averageOrderValue) {
            this.averageOrderValue = averageOrderValue;
        }
    }

    public static class TopSellingProduct {
        private String productId;
        private String productName;
        private Integer totalQuantitySold;
        private BigDecimal totalRevenue;
        private Long orderCount;

        public TopSellingProduct() {
        }

        // Getters and Setters
        public String getProductId() {
            return productId;
        }

        public void setProductId(String productId) {
            this.productId = productId;
        }

        public String getProductName() {
            return productName;
        }

        public void setProductName(String productName) {
            this.productName = productName;
        }

        public Integer getTotalQuantitySold() {
            return totalQuantitySold;
        }

        public void setTotalQuantitySold(Integer totalQuantitySold) {
            this.totalQuantitySold = totalQuantitySold;
        }

        public BigDecimal getTotalRevenue() {
            return totalRevenue;
        }

        public void setTotalRevenue(BigDecimal totalRevenue) {
            this.totalRevenue = totalRevenue;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }
    }

    public static class CustomerSegmentation {
        private String customerId;
        private Long orderCount;
        private BigDecimal totalSpent;
        private BigDecimal averageOrderValue;
        private LocalDateTime firstOrderDate;
        private LocalDateTime lastOrderDate;
        private String segment;

        public CustomerSegmentation() {
        }

        // Getters and Setters
        public String getCustomerId() {
            return customerId;
        }

        public void setCustomerId(String customerId) {
            this.customerId = customerId;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }

        public BigDecimal getTotalSpent() {
            return totalSpent;
        }

        public void setTotalSpent(BigDecimal totalSpent) {
            this.totalSpent = totalSpent;
        }

        public BigDecimal getAverageOrderValue() {
            return averageOrderValue;
        }

        public void setAverageOrderValue(BigDecimal averageOrderValue) {
            this.averageOrderValue = averageOrderValue;
        }

        public LocalDateTime getFirstOrderDate() {
            return firstOrderDate;
        }

        public void setFirstOrderDate(LocalDateTime firstOrderDate) {
            this.firstOrderDate = firstOrderDate;
        }

        public LocalDateTime getLastOrderDate() {
            return lastOrderDate;
        }

        public void setLastOrderDate(LocalDateTime lastOrderDate) {
            this.lastOrderDate = lastOrderDate;
        }

        public String getSegment() {
            return segment;
        }

        public void setSegment(String segment) {
            this.segment = segment;
        }
    }

    public static class OrderStatusSummary {
        private Order.OrderStatus status;
        private Long count;
        private BigDecimal totalAmount;

        public OrderStatusSummary() {
        }

        // Getters and Setters
        public Order.OrderStatus getStatus() {
            return status;
        }

        public void setStatus(Order.OrderStatus status) {
            this.status = status;
        }

        public Long getCount() {
            return count;
        }

        public void setCount(Long count) {
            this.count = count;
        }

        public BigDecimal getTotalAmount() {
            return totalAmount;
        }

        public void setTotalAmount(BigDecimal totalAmount) {
            this.totalAmount = totalAmount;
        }
    }

    public static class DailySalesTrend {
        private Integer year;
        private Integer month;
        private Integer day;
        private Long orderCount;
        private BigDecimal totalSales;

        public DailySalesTrend() {
        }

        // Getters and Setters
        public Integer getYear() {
            return year;
        }

        public void setYear(Integer year) {
            this.year = year;
        }

        public Integer getMonth() {
            return month;
        }

        public void setMonth(Integer month) {
            this.month = month;
        }

        public Integer getDay() {
            return day;
        }

        public void setDay(Integer day) {
            this.day = day;
        }

        public Long getOrderCount() {
            return orderCount;
        }

        public void setOrderCount(Long orderCount) {
            this.orderCount = orderCount;
        }

        public BigDecimal getTotalSales() {
            return totalSales;
        }

        public void setTotalSales(BigDecimal totalSales) {
            this.totalSales = totalSales;
        }
    }
}
