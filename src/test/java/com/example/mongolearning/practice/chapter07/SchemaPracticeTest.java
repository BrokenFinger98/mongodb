package com.example.mongolearning.practice.chapter07;

import org.bson.Document;
import org.bson.types.ObjectId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.*;

/**
 * Chapter 07 - Schema Design TDD 테스트
 *
 * 테스트 요구사항:
 * 1. 임베디드_문서를_저장하고_조회한다()
 * 2. 참조_패턴으로_관계를_구현한다()
 * 3. 서브셋_패턴으로_성능을_최적화한다()
 *
 * 테스트용 embedded MongoDB 사용
 */
@SpringBootTest
@ActiveProfiles("test")
class SchemaPracticeTest {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private SchemaPractice practice;

    @BeforeEach
    void setUp() {
        // 테스트 컬렉션 정리
        mongoTemplate.dropCollection("blog_posts");
        mongoTemplate.dropCollection("customers");
        mongoTemplate.dropCollection("orders_ref");
        mongoTemplate.dropCollection("products_review");
        mongoTemplate.dropCollection("reviews");
    }

    @Test
    @DisplayName("임베디드 문서를 저장하고 조회한다")
    void saveAndRetrieveEmbeddedDocument() {
        // Given: 블로그 게시글과 댓글을 Embedding 패턴으로 준비
        Document post = new Document()
            .append("title", "MongoDB Schema Design")
            .append("content", "Embedding vs Referencing 선택 가이드")
            .append("author", "홍길동")
            .append("createdAt", LocalDateTime.now())
            .append("tags", List.of("mongodb", "database", "schema"))
            .append("viewCount", 0)
            .append("comments", List.of(
                new Document()
                    .append("_id", new ObjectId())
                    .append("author", "김철수")
                    .append("content", "좋은 글 감사합니다!")
                    .append("createdAt", LocalDateTime.now()),
                new Document()
                    .append("_id", new ObjectId())
                    .append("author", "이영희")
                    .append("content", "많은 도움이 되었습니다.")
                    .append("createdAt", LocalDateTime.now())
            ));

        // When: Embedding 패턴으로 저장
        ObjectId postId = practice.saveBlogPostWithComments(post);

        // Then: 단일 쿼리로 모든 데이터 조회 가능
        Document retrieved = practice.findBlogPostWithComments(postId);

        assertThat(retrieved).isNotNull();
        assertThat(retrieved.getString("title")).isEqualTo("MongoDB Schema Design");
        assertThat(retrieved.getString("author")).isEqualTo("홍길동");

        @SuppressWarnings("unchecked")
        List<Document> comments = (List<Document>) retrieved.get("comments");
        assertThat(comments).hasSize(2);
        assertThat(comments.get(0).getString("author")).isEqualTo("김철수");
        assertThat(comments.get(1).getString("author")).isEqualTo("이영희");

        // When: 새 댓글 추가
        Document newComment = new Document()
            .append("_id", new ObjectId())
            .append("author", "박민수")
            .append("content", "Embedding 패턴이 이해됐습니다!")
            .append("createdAt", LocalDateTime.now());

        practice.addCommentToPost(postId, newComment);

        // Then: 댓글 개수 증가 확인
        Document updated = practice.findBlogPostWithComments(postId);
        @SuppressWarnings("unchecked")
        List<Document> updatedComments = (List<Document>) updated.get("comments");
        assertThat(updatedComments).hasSize(3);
    }

    @Test
    @DisplayName("참조 패턴으로 관계를 구현한다")
    void implementReferencingPattern() {
        // Given: 고객과 주문을 별도 컬렉션으로 준비
        Document customer = new Document()
            .append("name", "홍길동")
            .append("email", "hong@example.com")
            .append("phone", "010-1234-5678")
            .append("address", new Document()
                .append("city", "서울")
                .append("zipcode", "06000"));

        ObjectId customerId = practice.saveCustomer(customer);

        Document order = new Document()
            .append("orderNumber", "ORD-001")
            .append("customerId", customerId)  // 고객 참조
            .append("totalAmount", 150000)
            .append("status", "completed")
            .append("orderDate", LocalDateTime.now());

        // When: Referencing 패턴으로 저장
        ObjectId orderId = practice.saveOrderWithReference(order);

        // Then: 주문과 고객 정보를 JOIN하여 조회
        Document orderWithCustomer = practice.findOrderWithCustomerInfo(orderId);

        assertThat(orderWithCustomer).isNotNull();
        assertThat(orderWithCustomer.getString("orderNumber")).isEqualTo("ORD-001");
        assertThat(orderWithCustomer.getInteger("totalAmount")).isEqualTo(150000);

        // Customer 정보 포함 확인
        @SuppressWarnings("unchecked")
        Map<String, Object> customerInfo = (Map<String, Object>) orderWithCustomer.get("customer");
        assertThat(customerInfo).isNotNull();
        assertThat(customerInfo.get("name")).isEqualTo("홍길동");
        assertThat(customerInfo.get("email")).isEqualTo("hong@example.com");

        // When: 고객의 모든 주문 조회
        List<Document> customerOrders = practice.findOrdersByCustomerId(customerId);

        // Then: 주문 목록 확인
        assertThat(customerOrders).hasSize(1);
        assertThat(customerOrders.get(0).getString("orderNumber")).isEqualTo("ORD-001");
    }

    @Test
    @DisplayName("서브셋 패턴으로 성능을 최적화한다")
    void optimizeWithSubsetPattern() {
        // Given: 제품과 리뷰 데이터 준비
        ObjectId productId = new ObjectId();

        Document product = new Document()
            .append("_id", productId)
            .append("name", "아이폰 15 Pro")
            .append("price", 1500000)
            .append("reviewStats", new Document()
                .append("averageRating", 0.0)
                .append("totalCount", 0)
                .append("lastUpdated", LocalDateTime.now()))
            .append("recentReviews", List.of());  // Subset: 최신 5개만 저장

        practice.saveProductWithSubsetPattern(product);

        // When: 리뷰 10개 추가
        for (int i = 1; i <= 10; i++) {
            Document review = new Document()
                .append("productId", productId)
                .append("author", "User" + i)
                .append("rating", (i % 5) + 1)
                .append("comment", "리뷰 내용 " + i)
                .append("createdAt", LocalDateTime.now().minusDays(10 - i));

            practice.addReviewWithSubsetPattern(productId, review);
        }

        // Then: 제품 조회 시 최신 5개 리뷰만 포함
        Document productWithReviews = practice.findProductWithRecentReviews(productId);

        assertThat(productWithReviews).isNotNull();
        assertThat(productWithReviews.getString("name")).isEqualTo("아이폰 15 Pro");

        @SuppressWarnings("unchecked")
        List<Document> recentReviews = (List<Document>) productWithReviews.get("recentReviews");
        assertThat(recentReviews).hasSizeLessThanOrEqualTo(5);

        // 통계 업데이트 확인
        @SuppressWarnings("unchecked")
        Map<String, Object> stats = (Map<String, Object>) productWithReviews.get("reviewStats");
        assertThat(stats.get("totalCount")).isEqualTo(10);

        // Then: 전체 리뷰는 별도 컬렉션에서 조회
        List<Document> allReviews = practice.findAllReviewsByProductId(productId);
        assertThat(allReviews).hasSize(10);
    }
}
