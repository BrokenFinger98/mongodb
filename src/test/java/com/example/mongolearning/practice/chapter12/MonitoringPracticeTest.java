package com.example.mongolearning.practice.chapter12;

import org.bson.Document;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.*;

/**
 * Chapter 12 - 모니터링 및 성능 튜닝 TDD 테스트
 *
 * 목적:
 * - MongoDB 모니터링 기능에 대한 테스트 주도 개발 실습
 * - 모든 테스트는 초기에 실패해야 함 (Red 단계)
 * - MonitoringPractice를 구현하여 테스트를 통과시킴 (Green 단계)
 *
 * 테스트 범위:
 * 1. explain()으로 쿼리 실행 계획 분석
 * 2. $indexStats로 인덱스 사용 통계 조회
 */
@SpringBootTest
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class MonitoringPracticeTest {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private MonitoringPractice practice;

    private static final String COLLECTION_NAME = "test_orders";

    @BeforeEach
    void setUp() {
        mongoTemplate.dropCollection(COLLECTION_NAME);

        // 1000개의 문서로 테스트 데이터 생성
        for (int i = 1; i <= 1000; i++) {
            Document order = new Document()
                    .append("orderId", i)
                    .append("customerId", "customer" + (i % 100))
                    .append("status", i % 3 == 0 ? "completed" : (i % 3 == 1 ? "pending" : "cancelled"))
                    .append("totalAmount", 10000 + (i * 100));

            mongoTemplate.save(order, COLLECTION_NAME);
        }
    }

    @AfterEach
    void tearDown() {
        mongoTemplate.dropCollection(COLLECTION_NAME);
    }

    /**
     * 테스트 1: 쿼리 실행 계획 분석
     *
     * 요구사항:
     * - 쿼리에 대한 explain()을 실행하여 실행 계획 분석
     * - explain 결과를 Document로 반환
     * - executionStats 섹션이 존재하는지 검증
     *
     * 분석할 쿼리:
     * - status = "completed"인 주문 찾기
     *
     * 예상 결과 구조:
     * {
     *   "executionStats": {
     *     "executionSuccess": true,
     *     "nReturned": <숫자>,
     *     "executionTimeMillis": <숫자>,
     *     "totalDocsExamined": <숫자>,
     *     ...
     *   }
     * }
     */
    @Test
    @Order(1)
    @DisplayName("쿼리_실행_계획을_분석한다")
    void analyzeQueryExecutionPlan() {
        // Given: 분석할 쿼리
        String status = "completed";

        // When: explain() 실행 후 결과 조회
        Document explainResult = practice.explainQuery(COLLECTION_NAME, status);

        // Then: explain 결과 구조 검증
        assertThat(explainResult).isNotNull();
        assertThat(explainResult).containsKey("executionStats");

        Document executionStats = (Document) explainResult.get("executionStats");
        assertThat(executionStats).isNotNull();

        // 주요 메트릭 존재 여부 검증
        assertThat(executionStats).containsKey("executionSuccess");
        assertThat(executionStats).containsKey("nReturned");
        assertThat(executionStats).containsKey("executionTimeMillis");
        assertThat(executionStats).containsKey("totalDocsExamined");

        // executionSuccess가 true인지 검증
        assertThat(executionStats.getBoolean("executionSuccess")).isTrue();

        // nReturned가 0보다 큰지 검증 (completed 주문을 찾아야 함)
        assertThat(executionStats.getInteger("nReturned")).isGreaterThan(0);

        // 학습을 위해 실행 통계 출력
        System.out.println("\n========== Query Execution Stats ==========");
        System.out.println("nReturned (반환된 문서 수): " + executionStats.getInteger("nReturned"));
        System.out.println("executionTimeMillis (실행 시간): " + executionStats.getInteger("executionTimeMillis") + "ms");
        System.out.println("totalDocsExamined (검사한 문서 수): " + executionStats.getInteger("totalDocsExamined"));

        Document executionStages = (Document) executionStats.get("executionStages");
        if (executionStages != null) {
            System.out.println("stage (실행 계획): " + executionStages.getString("stage"));
        }
    }

    /**
     * 테스트 2: 인덱스 사용 통계 조회
     *
     * 요구사항:
     * - status 필드에 인덱스 생성
     * - 인덱스를 사용하는 쿼리 실행
     * - $indexStats aggregation을 사용하여 인덱스 사용 통계 조회
     * - 새로 생성한 인덱스를 포함한 모든 인덱스의 통계 검증
     *
     * $indexStats 반환 문서 형식:
     * {
     *   "name": "status_1",
     *   "key": { "status": 1 },
     *   "host": "...",
     *   "accesses": {
     *     "ops": <사용 횟수>,
     *     "since": <날짜시간>
     *   }
     * }
     */
    @Test
    @Order(2)
    @DisplayName("인덱스_사용_통계를_조회한다")
    void getIndexUsageStatistics() {
        // Given: 인덱스 생성 및 쿼리 실행
        mongoTemplate.getCollection(COLLECTION_NAME).createIndex(new Document("status", 1));

        // 인덱스 사용을 위한 쿼리 실행
        for (int i = 0; i < 10; i++) {
            mongoTemplate.getCollection(COLLECTION_NAME)
                    .find(new Document("status", "completed"))
                    .into(new java.util.ArrayList<>());
        }

        // When: 인덱스 통계 조회
        List<Document> indexStats = practice.getIndexStats(COLLECTION_NAME);

        // Then: 인덱스 통계 검증
        assertThat(indexStats).isNotEmpty();

        // status_1 인덱스 통계 찾기
        Document statusIndexStat = indexStats.stream()
                .filter(stat -> "status_1".equals(stat.getString("name")))
                .findFirst()
                .orElse(null);

        assertThat(statusIndexStat).isNotNull();
        assertThat(statusIndexStat).containsKey("name");
        assertThat(statusIndexStat).containsKey("key");
        assertThat(statusIndexStat).containsKey("accesses");

        // 인덱스 키 구조 검증
        Document key = (Document) statusIndexStat.get("key");
        assertThat(key).isNotNull();
        assertThat(key.getInteger("status")).isEqualTo(1);

        // accesses 구조 검증
        Document accesses = (Document) statusIndexStat.get("accesses");
        assertThat(accesses).isNotNull();
        assertThat(accesses).containsKey("ops");
        assertThat(accesses).containsKey("since");

        // 인덱스가 사용되었는지 검증 (ops > 0)
        Number ops = (Number) accesses.get("ops");
        assertThat(ops.longValue()).isGreaterThan(0);

        // 학습을 위해 인덱스 통계 출력
        System.out.println("\n========== Index Usage Statistics ==========");
        indexStats.forEach(stat -> {
            String indexName = stat.getString("name");
            Document indexKey = (Document) stat.get("key");
            Document indexAccesses = (Document) stat.get("accesses");
            Number indexOps = indexAccesses != null ? (Number) indexAccesses.get("ops") : 0;

            System.out.println("인덱스: " + indexName);
            System.out.println("  키: " + indexKey);
            System.out.println("  사용 횟수: " + indexOps);
            System.out.println();
        });
    }
}
