package com.example.mongolearning.practice.chapter12;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Chapter 12 - 모니터링과 성능 튜닝 실습 (스켈레톤)
 *
 * 학습 목표:
 * - explain()을 사용하여 쿼리 실행 계획 분석
 * - $indexStats를 사용하여 인덱스 사용 통계 조회
 * - 성능 메트릭 이해 (executionTimeMillis, totalDocsExamined, nReturned)
 *
 * 과제:
 * 1. explainQuery() 구현하여 쿼리 실행 계획 분석
 * 2. getIndexStats() 구현하여 인덱스 사용 통계 조회
 *
 * 힌트:
 * - explain에는 mongoTemplate.executeCommand() 사용
 * - $indexStats 스테이지와 함께 mongoTemplate.aggregate() 사용
 * - 완전한 구현은 Chapter12MonitoringSolution 참조
 */
@Component
public class MonitoringPractice {

    private final MongoTemplate mongoTemplate;

    public MonitoringPractice(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Task 1: explain()을 사용하여 쿼리 실행 계획 분석
     *
     * 요구사항:
     * - find 쿼리에 대해 explain() 실행
     * - "executionStats" verbosity 모드 사용
     * - explain 결과를 Document로 반환
     *
     * 분석할 쿼리:
     * - db.collection.find({ status: <status> })
     *
     * 힌트:
     * - explain 명령 작성: { explain: { find: <collection>, filter: { status: <status> } }, verbosity: "executionStats" }
     * - mongoTemplate.executeCommand()를 사용하여 명령 실행
     * - 명령은 컬렉션이 아닌 데이터베이스에서 실행되어야 함
     *
     * 명령 구조 예시:
     * {
     *   "explain": {
     *     "find": "collection_name",
     *     "filter": { "status": "completed" }
     *   },
     *   "verbosity": "executionStats"
     * }
     *
     * @param collectionName 쿼리할 컬렉션
     * @param status status 필드의 필터 값
     * @return executionStats가 포함된 explain 결과 문서
     */
    public Document explainQuery(String collectionName, String status) {
        // TODO: 이 메서드를 구현하세요
        // Step 1: explain 명령 문서 작성
        // Step 2: mongoTemplate.executeCommand()를 사용하여 명령 실행
        // Step 3: 결과 반환

        throw new UnsupportedOperationException("TODO: explainQuery() 구현하기");
    }

    /**
     * Task 2: 인덱스 사용 통계 조회
     *
     * 요구사항:
     * - $indexStats aggregation 스테이지 사용
     * - 인덱스 통계 문서 리스트 반환
     *
     * $indexStats는 다음 구조의 문서를 반환:
     * {
     *   "name": "index_name",
     *   "key": { "field": 1 },
     *   "host": "hostname:port",
     *   "accesses": {
     *     "ops": <사용된 횟수>,
     *     "since": <datetime>
     *   }
     * }
     *
     * 힌트:
     * - Aggregation.indexStats()와 함께 Aggregation.newAggregation() 사용
     * - mongoTemplate.aggregate()를 사용하여 실행
     * - getMappedResults()를 List<Document>로 반환
     *
     * 예시:
     * Aggregation agg = Aggregation.newAggregation(Aggregation.indexStats());
     * AggregationResults<Document> results = mongoTemplate.aggregate(agg, collectionName, Document.class);
     * return results.getMappedResults();
     *
     * @param collectionName 분석할 컬렉션
     * @return 인덱스 통계 문서 리스트
     */
    public List<Document> getIndexStats(String collectionName) {
        // TODO: 이 메서드를 구현하세요
        // Step 1: $indexStats 스테이지로 aggregation 생성
        // Step 2: mongoTemplate.aggregate()를 사용하여 aggregation 실행
        // Step 3: 매핑된 결과 반환

        throw new UnsupportedOperationException("TODO: getIndexStats() 구현하기");
    }
}
