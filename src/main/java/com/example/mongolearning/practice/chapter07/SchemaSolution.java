package com.example.mongolearning.practice.chapter07;

import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.aggregation.LookupOperation;
import org.springframework.data.mongodb.core.aggregation.UnwindOperation;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

/**
 * Chapter 07 - Schema Design 정답
 *
 * 스키마 디자인 패턴의 완전한 구현
 */
@Service
public class SchemaSolution {

    private final MongoTemplate mongoTemplate;

    public SchemaSolution(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    // ===== Embedding Pattern =====

    /**
     * 댓글이 임베딩된 블로그 포스트 저장
     */
    public ObjectId saveBlogPostWithComments(Document post) {
        // 임베딩된 comments 배열과 함께 포스트 삽입
        Document inserted = mongoTemplate.insert(post, "blog_posts");
        return inserted.getObjectId("_id");
    }

    /**
     * 모든 댓글과 함께 블로그 포스트 찾기 (단일 쿼리)
     */
    public Document findBlogPostWithComments(ObjectId postId) {
        Query query = new Query(Criteria.where("_id").is(postId));
        return mongoTemplate.findOne(query, Document.class, "blog_posts");
    }

    /**
     * 기존 포스트에 댓글 추가
     */
    public void addCommentToPost(ObjectId postId, Document comment) {
        Query query = new Query(Criteria.where("_id").is(postId));

        Update update = new Update()
            .push("comments", comment)
            .inc("commentCount", 1);

        mongoTemplate.updateFirst(query, update, "blog_posts");
    }

    // ===== Referencing Pattern =====

    /**
     * 고객 문서 저장
     */
    public ObjectId saveCustomer(Document customer) {
        Document inserted = mongoTemplate.insert(customer, "customers");
        return inserted.getObjectId("_id");
    }

    /**
     * 고객 참조와 함께 주문 저장
     */
    public ObjectId saveOrderWithReference(Document order) {
        Document inserted = mongoTemplate.insert(order, "orders_ref");
        return inserted.getObjectId("_id");
    }

    /**
     * $lookup을 사용하여 고객 정보와 함께 주문 찾기
     */
    public Document findOrderWithCustomerInfo(ObjectId orderId) {
        // Step 1: 특정 주문 매칭
        Aggregation aggregation = newAggregation(
            match(Criteria.where("_id").is(orderId)),

            // Step 2: customers 컬렉션에서 고객 조회
            LookupOperation.newLookup()
                .from("customers")
                .localField("customerId")
                .foreignField("_id")
                .as("customerArray"),

            // Step 3: 고객 배열을 객체로 풀기
            Aggregation.unwind("customerArray"),

            // Step 4: customerArray를 customer로 이름 변경하기 위해 프로젝션
            project()
                .and("orderNumber").as("orderNumber")
                .and("totalAmount").as("totalAmount")
                .and("status").as("status")
                .and("orderDate").as("orderDate")
                .and("customerArray").as("customer")
        );

        AggregationResults<Document> results = mongoTemplate.aggregate(
            aggregation, "orders_ref", Document.class
        );

        return results.getUniqueMappedResult();
    }

    /**
     * 고객 ID로 모든 주문 찾기
     */
    public List<Document> findOrdersByCustomerId(ObjectId customerId) {
        Query query = new Query(Criteria.where("customerId").is(customerId));
        return mongoTemplate.find(query, Document.class, "orders_ref");
    }

    // ===== Subset Pattern =====

    /**
     * Subset 패턴으로 상품 저장
     */
    public void saveProductWithSubsetPattern(Document product) {
        mongoTemplate.insert(product, "products_review");
    }

    /**
     * Subset 패턴으로 리뷰 추가
     */
    public void addReviewWithSubsetPattern(ObjectId productId, Document review) {
        // Step 1: 별도의 "reviews" 컬렉션에 리뷰 저장
        review.append("productId", productId);
        mongoTemplate.insert(review, "reviews");

        // Step 2: 상품의 recentReviews 업데이트 (최근 5개만 유지)
        Query query = new Query(Criteria.where("_id").is(productId));

        // $push를 $each, $sort, $slice와 함께 사용하여 최근 5개 리뷰 유지
        // sort()와 slice()는 each() 앞에 호출해야 함
        Update update = new Update()
            .push("recentReviews")
            .sort(org.springframework.data.domain.Sort.by(
                org.springframework.data.domain.Sort.Direction.DESC, "createdAt"
            ))
            .slice(5)  // 최근 5개만 유지
            .each(review);

        // totalCount 증가
        update.inc("reviewStats.totalCount", 1);

        mongoTemplate.updateFirst(query, update, "products_review");

        // Step 3: averageRating 재계산
        List<Document> allReviews = findAllReviewsByProductId(productId);
        if (!allReviews.isEmpty()) {
            double avgRating = allReviews.stream()
                .mapToInt(r -> r.getInteger("rating"))
                .average()
                .orElse(0.0);

            Update statsUpdate = new Update()
                .set("reviewStats.averageRating", Math.round(avgRating * 10) / 10.0)
                .set("reviewStats.lastUpdated", LocalDateTime.now());

            mongoTemplate.updateFirst(query, statsUpdate, "products_review");
        }
    }

    /**
     * 최근 리뷰와 함께 상품 찾기
     */
    public Document findProductWithRecentReviews(ObjectId productId) {
        Query query = new Query(Criteria.where("_id").is(productId));
        return mongoTemplate.findOne(query, Document.class, "products_review");
    }

    /**
     * 별도 컬렉션에서 상품 ID로 모든 리뷰 찾기
     */
    public List<Document> findAllReviewsByProductId(ObjectId productId) {
        Query query = new Query(Criteria.where("productId").is(productId));
        return mongoTemplate.find(query, Document.class, "reviews");
    }

    /**
     * 학습 포인트:
     *
     * ===== Embedding Pattern =====
     * 1. 장점:
     *    - 단일 쿼리로 모든 데이터 조회 (우수한 성능)
     *    - 데이터 지역성(locality) 확보
     *    - 원자성 보장 (단일 Document는 항상 원자적)
     *
     * 2. 단점:
     *    - 데이터 중복 가능성
     *    - Document 크기 제한 (16MB)
     *    - 임베딩된 데이터를 독립적으로 업데이트하기 어려움
     *
     * 3. 사용 시점:
     *    - 데이터가 항상 함께 조회될 때
     *    - 관계가 1:Few일 때
     *    - 하위 데이터가 독립적으로 조회될 필요가 없을 때
     *
     * 4. Spring Data MongoDB 구현:
     *    - mongoTemplate.insert()로 모든 데이터를 한 번에 저장
     *    - Update.push()로 배열에 요소 추가
     *    - Update.inc()로 카운터 증가
     *
     * ===== Referencing Pattern =====
     * 1. 장점:
     *    - 데이터 중복 없음 (정규화)
     *    - 각 엔티티를 독립적으로 관리
     *    - Document 크기 제한 회피
     *
     * 2. 단점:
     *    - 여러 쿼리 또는 $lookup 필요 (성능 저하)
     *    - 참조 무결성이 자동으로 보장되지 않음 (애플리케이션 책임)
     *
     * 3. 사용 시점:
     *    - 데이터가 독립적으로 조회될 때
     *    - 관계가 1:Many (Many가 큼)일 때
     *    - 하위 데이터가 자주 변경될 때
     *
     * 4. Spring Data MongoDB 구현:
     *    - LookupOperation으로 $lookup 스테이지 생성
     *    - from(), localField(), foreignField(), as() 설정
     *    - UnwindOperation으로 배열을 객체로 변환
     *
     * ===== Subset Pattern =====
     * 1. 문제:
     *    - 관련 데이터가 너무 많아서 전부 임베딩할 수 없는 경우
     *
     * 2. 해결:
     *    - 자주 접근하는 데이터만 임베딩 (recentReviews)
     *    - 전체 데이터는 별도 컬렉션에 저장 (reviews)
     *
     * 3. 장점:
     *    - 대부분의 경우 단일 쿼리로 충분
     *    - Document 크기 제한 회피
     *    - 전체 데이터 접근도 가능
     *
     * 4. Spring Data MongoDB 구현:
     *    - Update.push().each().slice(n): 배열 크기 제한
     *    - Update.push().sort(): 정렬된 상태 유지
     *    - 별도 컬렉션에도 저장하여 전체 데이터 보존
     *
     * 5. 업데이트 전략:
     *    - 새 데이터 추가 시:
     *      a) 별도 컬렉션에 저장
     *      b) $push + $slice로 subset 업데이트
     *      c) 통계 재계산
     *
     * ===== 패턴 선택 가이드 =====
     *
     * | 조건 | 권장 패턴 |
     * |------|----------|
     * | 데이터가 항상 함께 조회됨 | Embedding |
     * | 데이터가 독립적으로 조회됨 | Referencing |
     * | 1:1 또는 1:Few 관계 | Embedding |
     * | 1:Many (Many가 매우 큼) | Referencing + Subset |
     * | 데이터가 자주 변경됨 | Referencing |
     * | 데이터가 거의 불변 | Embedding |
     * | 읽기 성능이 최우선 | Embedding |
     * | 쓰기 성능이 최우선 | Referencing |
     */
}
