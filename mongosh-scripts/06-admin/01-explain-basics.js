/**
 * explain() 기초 - 쿼리 실행 계획 분석
 *
 * 이 스크립트는 explain()의 세 가지 모드를 설명합니다:
 * - queryPlanner: 실행 계획만 보여줌
 * - executionStats: 실행 계획 + 성능 통계 (권장)
 * - allPlansExecution: 모든 후보 계획을 보여줌
 *
 * 학습 목표:
 * - COLLSCAN vs IXSCAN 이해하기
 * - 스테이지 타입과 실행 통계 분석하기
 * - 쿼리 효율성 계산하기
 */

// 테스트 데이터베이스 사용
use("monitoring_demo");

// 기존 데이터 정리 및 샘플 데이터 준비
db.orders.drop();

print("=== 샘플 데이터 생성 (10,000개 주문) ===\n");

// 10,000개 주문 삽입
const statuses = ["pending", "processing", "completed", "cancelled"];
const orders = [];

for (let i = 0; i < 10000; i++) {
    orders.push({
        orderId: `ORD-${String(i + 1).padStart(5, "0")}`,
        customerId: `CUST-${Math.floor(Math.random() * 1000) + 1}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        totalAmount: Math.floor(Math.random() * 100000) + 1000,
        orderDate: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        items: [
            { productId: `PROD-${Math.floor(Math.random() * 500) + 1}`, quantity: Math.floor(Math.random() * 10) + 1 }
        ]
    });
}

db.orders.insertMany(orders);

print(`${db.orders.countDocuments()}개 주문 삽입 완료\n`);


// =============================================================================
// 예제 1: queryPlanner 모드 (기본값)
// =============================================================================
print("=== 예제 1: queryPlanner 모드 ===");
print("실제로 쿼리를 실행하지 않고 실행 계획만 보여줍니다\n");

const query1 = db.orders.find({ status: "completed" });
const explainQueryPlanner = query1.explain();

print("쿼리: find({ status: 'completed' })\n");
print("queryPlanner의 주요 정보:");
print("- winningPlan.stage:", explainQueryPlanner.queryPlanner.winningPlan.stage);
print("- 이 모드에서는 실행 통계를 사용할 수 없습니다\n");


// =============================================================================
// 예제 2: executionStats 모드 (권장)
// =============================================================================
print("\n=== 예제 2: executionStats 모드 (권장) ===");
print("실행 계획 + 실제 성능 통계를 보여줍니다\n");

const explainExecStats = db.orders.find({ status: "completed" }).explain("executionStats");

print("쿼리: find({ status: 'completed' })\n");
print("스테이지 분석:");
print("- 스테이지:", explainExecStats.executionStats.executionStages.stage);
print("- 실행 시간:", explainExecStats.executionStats.executionTimeMillis, "ms");
print("\n문서 분석:");
print("- nReturned:", explainExecStats.executionStats.nReturned, "(반환된 문서)");
print("- totalDocsExamined:", explainExecStats.executionStats.totalDocsExamined, "(스캔한 문서)");
print("- totalKeysExamined:", explainExecStats.executionStats.totalKeysExamined, "(스캔한 인덱스 키)");

// 효율성 계산
const efficiency = (explainExecStats.executionStats.nReturned / explainExecStats.executionStats.totalDocsExamined * 100).toFixed(2);
print("\n효율성:", efficiency + "%");
print("(100% = 완벽, 스캔한 모든 문서가 반환됨)\n");

if (explainExecStats.executionStats.executionStages.stage === "COLLSCAN") {
    print("⚠️  경고: COLLSCAN 사용 중 (전체 컬렉션 스캔)");
    print("   대용량 컬렉션에서는 느립니다. 인덱스 추가를 고려하세요.\n");
}


// =============================================================================
// 예제 3: 인덱스 전후 비교 - 성능 비교
// =============================================================================
print("\n=== 예제 3: 성능 비교 (인덱스 전/후) ===\n");

// 이전: 인덱스 없이
print("이전: 인덱스 없는 쿼리");
const beforeExplain = db.orders.find({ status: "completed", totalAmount: { $gte: 50000 } }).explain("executionStats");

print("- 스테이지:", beforeExplain.executionStats.executionStages.stage);
print("- 실행 시간:", beforeExplain.executionStats.executionTimeMillis, "ms");
print("- 검사한 문서:", beforeExplain.executionStats.totalDocsExamined);
print("- 반환된 문서:", beforeExplain.executionStats.nReturned);
print("");

// 인덱스 생성
print("인덱스 생성 중: { status: 1, totalAmount: 1 }...");
db.orders.createIndex({ status: 1, totalAmount: 1 });
print("인덱스 생성 완료\n");

// 이후: 인덱스 사용
print("이후: 인덱스를 사용하는 쿼리");
const afterExplain = db.orders.find({ status: "completed", totalAmount: { $gte: 50000 } }).explain("executionStats");

print("- 스테이지:", afterExplain.executionStats.executionStages.stage);
print("- 실행 시간:", afterExplain.executionStats.executionTimeMillis, "ms");
print("- 검사한 문서:", afterExplain.executionStats.totalDocsExamined);
print("- 반환된 문서:", afterExplain.executionStats.nReturned);
print("");

// 개선 정도 계산
const timeBefore = beforeExplain.executionStats.executionTimeMillis;
const timeAfter = afterExplain.executionStats.executionTimeMillis;
const improvement = timeBefore > 0 ? ((timeBefore - timeAfter) / timeBefore * 100).toFixed(1) : 0;

print("성능 개선:");
print(`- 속도: ${improvement}% 향상`);
print(`- 검사 문서: ${beforeExplain.executionStats.totalDocsExamined} → ${afterExplain.executionStats.totalDocsExamined}`);
print(`  (${(beforeExplain.executionStats.totalDocsExamined / afterExplain.executionStats.totalDocsExamined).toFixed(1)}배 감소)\n`);


// =============================================================================
// 예제 4: 스테이지 타입 설명
// =============================================================================
print("\n=== 예제 4: 스테이지 타입 이해하기 ===\n");

// COLLSCAN
print("1. COLLSCAN (컬렉션 스캔)");
const collscanExplain = db.orders.find({ orderId: "ORD-00001" }).explain("executionStats");
print("   - 전체 컬렉션을 스캔 (느림)");
print("   - 스테이지:", collscanExplain.executionStats.executionStages.stage);
print("   - 사용 사례: 작은 컬렉션 또는 인덱스가 없는 쿼리\n");

// IXSCAN
print("2. IXSCAN (인덱스 스캔)");
const ixscanExplain = db.orders.find({ status: "completed" }).explain("executionStats");
print("   - 인덱스 사용 (빠름)");
print("   - 스테이지:", ixscanExplain.executionStats.executionStages.stage === "FETCH" ?
          ixscanExplain.executionStats.executionStages.inputStage.stage : "IXSCAN");
print("   - 사용된 인덱스:", ixscanExplain.executionStats.executionStages.inputStage?.indexName || "N/A");
print("   - 사용 사례: 인덱싱된 필드\n");

// FETCH
print("3. FETCH");
print("   - 인덱스 스캔 후 전체 문서 조회");
print("   - 항상 IXSCAN 다음에 발생");
print("   - 커버링 인덱스로 제거 가능\n");


// =============================================================================
// 예제 5: 집계 파이프라인 explain()
// =============================================================================
print("\n=== 예제 5: 집계 파이프라인 explain() ===\n");

print("쿼리: 월별 매출 집계");
const aggExplain = db.orders.explain("executionStats").aggregate([
    { $match: { status: "completed" } },
    { $group: {
        _id: { $month: "$orderDate" },
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { totalSales: -1 } },
    { $limit: 5 }
]);

if (aggExplain.stages) {
    print("파이프라인 스테이지:");
    aggExplain.stages.forEach((stage, index) => {
        if (stage.$cursor) {
            print(`  스테이지 ${index + 1}: $cursor`);
            print(`    - 스테이지: ${stage.$cursor.queryPlanner?.winningPlan?.stage || "N/A"}`);
        } else {
            const stageName = Object.keys(stage)[0];
            print(`  스테이지 ${index + 1}: ${stageName}`);
        }
    });
    print("");
}


// =============================================================================
// 예제 6: allPlansExecution 모드
// =============================================================================
print("\n=== 예제 6: allPlansExecution 모드 ===");
print("모든 후보 계획과 선택된 이유를 보여줍니다\n");

// 여러 인덱스 생성
db.orders.createIndex({ status: 1 });
db.orders.createIndex({ totalAmount: 1 });

const allPlansExplain = db.orders.find({
    status: "completed",
    totalAmount: { $gte: 50000 }
}).explain("allPlansExecution");

print("쿼리: find({ status: 'completed', totalAmount: { $gte: 50000 } })\n");
print("선택된 계획:");
print("- 스테이지:", allPlansExplain.queryPlanner.winningPlan.stage);
print("");

if (allPlansExplain.executionStats.allPlansExecution) {
    print("모든 후보 계획:", allPlansExplain.executionStats.allPlansExecution.length);
    print("(MongoDB가 모든 계획을 테스트하고 최선의 것을 선택했습니다)\n");
}


// =============================================================================
// 요약: 모니터링할 주요 메트릭
// =============================================================================
print("\n=== 요약: explain()의 주요 메트릭 ===\n");

print("1. executionTimeMillis");
print("   - 전체 쿼리 실행 시간");
print("   - 목표: 대부분의 쿼리에서 < 100ms\n");

print("2. totalDocsExamined / nReturned");
print("   - 선택도 = nReturned / totalDocsExamined");
print("   - 목표: 1.0에 가까움 (100%)\n");

print("3. 스테이지 타입");
print("   - IXSCAN: 좋음 (인덱스 사용)");
print("   - COLLSCAN: 나쁨 (전체 스캔)");
print("   - PROJECTION_COVERED: 우수 (커버링 인덱스)\n");

print("4. totalKeysExamined");
print("   - 스캔한 인덱스 엔트리 수");
print("   - nReturned에 가까워야 함\n");


// =============================================================================
// 실습 문제
// =============================================================================
print("\n=== 실습 문제 ===\n");

print("TODO: 다음의 느린 쿼리를 최적화하세요\n");
print("쿼리: customerId로 주문 찾기 및 orderDate로 정렬");
print("db.orders.find({ customerId: 'CUST-123' }).sort({ orderDate: -1 }).limit(10)\n");

print("단계:");
print("1. explain('executionStats')로 쿼리 실행");
print("2. COLLSCAN 또는 IXSCAN 사용 여부 확인");
print("3. 적절한 인덱스 생성");
print("4. explain()을 다시 실행하고 결과 비교");
print("5. 성능 개선 정도 계산\n");

// 현재 인덱스 보기
print("'orders' 컬렉션의 현재 인덱스:");
db.orders.getIndexes().forEach(idx => {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

print("\n✅ 스크립트 완료!");
print("explain 결과를 검토하고 실습 문제를 풀어보세요.\n");
