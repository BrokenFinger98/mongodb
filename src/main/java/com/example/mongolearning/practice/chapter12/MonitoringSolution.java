package com.example.mongolearning.practice.chapter12;

import org.bson.Document;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Chapter 12 - 모니터링과 성능 튜닝 정답
 *
 * Chapter12MonitoringPractice의 완전한 구현입니다.
 * 직접 실습을 시도한 후 참고 자료로 사용하세요.
 *
 * 핵심 학습 포인트:
 * 1. explain() 명령 구조와 사용법
 * 2. $indexStats aggregation 스테이지
 * 3. executionStats 메트릭 해석
 * 4. 인덱스 사용 패턴 이해
 */
@Component
public class MonitoringSolution {

    private final MongoTemplate mongoTemplate;

    public MonitoringSolution(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Solution 1: explain()을 사용하여 쿼리 실행 계획 분석
     *
     * 구현 단계:
     * 1. find 쿼리로 explain 명령 문서 작성
     * 2. verbosity를 "executionStats"로 설정하여 상세 메트릭 확보
     * 3. mongoTemplate.executeCommand()를 사용하여 명령 실행
     *
     * executionStats의 주요 메트릭:
     * - executionSuccess: 쿼리가 성공적으로 실행되었는지 여부
     * - nReturned: 반환된 문서 수
     * - executionTimeMillis: 총 실행 시간 (밀리초)
     * - totalDocsExamined: 스캔한 문서 수
     * - totalKeysExamined: 스캔한 인덱스 키 수
     * - executionStages.stage: 실행 계획 스테이지 (COLLSCAN, IXSCAN, FETCH 등)
     *
     * 성능 분석:
     * - totalDocsExamined >> nReturned인 경우: 비효율적인 쿼리, 인덱스 필요
     * - stage가 COLLSCAN인 경우: 전체 컬렉션 스캔, 인덱스 추가 고려
     * - stage가 IXSCAN인 경우: 인덱스가 사용됨 (좋음)
     * - stage가 PROJECTION_COVERED인 경우: 커버링 인덱스 (매우 좋음)
     *
     * @param collectionName 쿼리할 컬렉션
     * @param status status 필드의 필터 값
     * @return executionStats가 포함된 explain 결과 문서
     */
    public Document explainQuery(String collectionName, String status) {
        // explain 명령 작성
        Document explainCommand = new Document()
                .append("explain", new Document()
                        .append("find", collectionName)
                        .append("filter", new Document("status", status))
                )
                .append("verbosity", "executionStats");

        // explain 명령 실행
        Document result = mongoTemplate.executeCommand(explainCommand);

        return result;
    }

    /**
     * Solution 2: 인덱스 사용 통계 조회
     *
     * 구현 단계:
     * 1. $indexStats 스테이지로 aggregation 파이프라인 생성
     * 2. mongoTemplate.aggregate()를 사용하여 aggregation 실행
     * 3. 매핑된 결과를 List<Document>로 반환
     *
     * $indexStats 출력 필드:
     * - name: 인덱스 이름 (예: "_id_", "status_1")
     * - key: 인덱스 키 명세 (예: { "status": 1 })
     * - host: MongoDB 호스트와 포트
     * - accesses.ops: 마지막 재시작 이후 인덱스가 사용된 횟수
     * - accesses.since: 추적이 시작된 타임스탬프
     *
     * 사용 사례:
     * - 사용되지 않는 인덱스 식별 (ops = 0 또는 매우 낮음)
     * - 최적화를 위해 많이 사용되는 인덱스 찾기
     * - 유지하거나 제거할 인덱스 결정
     * - 시간 경과에 따른 인덱스 사용 패턴 모니터링
     *
     * 모범 사례:
     * - 충분한 모니터링 기간 후 ops = 0인 인덱스 제거
     * - 성능을 향상시키는 ops가 높은 인덱스 유지
     * - 여러 단일 필드 인덱스를 복합 인덱스로 결합 고려
     *
     * @param collectionName 분석할 컬렉션
     * @return 인덱스 통계 문서 리스트
     */
    public List<Document> getIndexStats(String collectionName) {
        // $indexStats는 Spring Data MongoDB의 표준 Aggregation API에 없으므로
        // raw command를 사용하여 실행
        Document command = new Document("aggregate", collectionName)
                .append("pipeline", List.of(new Document("$indexStats", new Document())))
                .append("cursor", new Document());

        Document result = mongoTemplate.executeCommand(command);

        // cursor.firstBatch에서 결과 추출
        Document cursor = result.get("cursor", Document.class);
        if (cursor != null) {
            List<Document> batch = cursor.getList("firstBatch", Document.class);
            return batch != null ? batch : List.of();
        }
        return List.of();
    }

    /**
     * 추가 헬퍼: 서버 상태 가져오기 (보너스)
     *
     * 이 메서드는 MongoDB 서버 상태를 조회하는 방법을 보여주며,
     * 모니터링에 유용한 메트릭을 제공합니다.
     *
     * serverStatus의 주요 메트릭:
     * - connections: 현재 연결 수와 제한
     * - opcounters: 연산 카운터 (insert, query, update, delete)
     * - mem: 메모리 사용 통계
     * - network: 네트워크 트래픽 통계
     * - wiredTiger: 스토리지 엔진 통계
     *
     * @return 서버 상태 문서
     */
    public Document getServerStatus() {
        Document command = new Document("serverStatus", 1);
        return mongoTemplate.executeCommand(command);
    }

    /**
     * 추가 헬퍼: 컬렉션 통계 가져오기 (보너스)
     *
     * 이 메서드는 인덱스 크기와 문서 수를 포함한
     * 컬렉션 통계를 조회하는 방법을 보여줍니다.
     *
     * collStats의 주요 메트릭:
     * - count: 문서 수
     * - size: 문서의 총 크기 (바이트)
     * - avgObjSize: 평균 문서 크기
     * - storageSize: 패딩을 포함한 총 스토리지 크기
     * - nindexes: 인덱스 수
     * - totalIndexSize: 모든 인덱스의 총 크기
     * - indexSizes: 개별 인덱스 크기
     *
     * @param collectionName 분석할 컬렉션
     * @return 컬렉션 통계 문서
     */
    public Document getCollectionStats(String collectionName) {
        Document command = new Document("collStats", collectionName);
        return mongoTemplate.executeCommand(command);
    }
}
