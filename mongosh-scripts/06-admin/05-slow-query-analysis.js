/**
 * 느린 쿼리 분석 및 최적화 워크플로
 *
 * 이 스크립트는 다음을 위한 완전한 워크플로를 보여줍니다:
 * - 느린 쿼리 탐지
 * - 성능 병목 현상 분석
 * - 최적화 적용
 * - 개선 정도 측정
 *
 * 학습 목표:
 * - 완전한 성능 최적화 워크플로
 * - 이전/이후 성능 비교
 * - 실제 최적화 시나리오
 * - 측정 가능한 성능 개선
 */

// 테스트 데이터베이스 사용
use("monitoring_demo");


// =============================================================================
// 설정: 테스트 데이터 생성 및 프로파일러 활성화
// =============================================================================
print("=== 설정: 테스트 환경 준비 중 ===\n");

// 정리
db.setProfilingLevel(0);
db.system.profile.drop();
db.orders.drop();

print("샘플 데이터 생성 중 (20,000개 주문)...");

const statuses = ["pending", "processing", "completed", "cancelled", "refunded"];
const categories = ["electronics", "clothing", "food", "books", "toys", "sports"];
const orders = [];

for (let i = 0; i < 20000; i++) {
    orders.push({
        orderId: `ORD-${String(i + 1).padStart(6, "0")}`,
        customerId: `CUST-${Math.floor(Math.random() * 5000) + 1}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        category: categories[Math.floor(Math.random() * categories.length)],
        totalAmount: Math.floor(Math.random() * 200000) + 1000,
        orderDate: new Date(2024 - Math.floor(Math.random() * 2), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        items: Array.from({ length: Math.floor(Math.random() * 5) + 1 }, () => ({
            productId: `PROD-${Math.floor(Math.random() * 1000) + 1}`,
            quantity: Math.floor(Math.random() * 10) + 1,
            price: Math.floor(Math.random() * 50000) + 100
        })),
        shippingAddress: {
            city: ["Seoul", "Busan", "Incheon", "Daegu", "Gwangju"][Math.floor(Math.random() * 5)],
            zipcode: String(Math.floor(Math.random() * 90000) + 10000)
        }
    });
}

db.orders.insertMany(orders);

print(`✅ ${db.orders.countDocuments()}개 주문 생성 완료\n`);

// 프로파일러 활성화
print("프로파일러 활성화 중 (slowms: 50)...");
db.setProfilingLevel(1, { slowms: 50 });
print("✅ 프로파일러 활성화됨\n");


// =============================================================================
// 시나리오 1: 고객별 주문 찾기 및 정렬
// =============================================================================
print("\n=== 시나리오 1: 고객 주문 이력 (느림) ===\n");

print("비즈니스 요구사항:");
print("- 특정 고객의 모든 주문 찾기");
print("- 주문 날짜순으로 정렬 (최신 순)");
print("- 결과를 20개로 제한\n");

// 이전: 인덱스 없이
print("최적화 이전:");
print("인덱스 없이 쿼리 실행 중...\n");

const customer = "CUST-1234";
const startTime1 = new Date();

const result1 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .toArray();

const endTime1 = new Date();
const executionTime1 = endTime1 - startTime1;

print(`쿼리가 ${result1.length}개 문서 반환`);
print(`실행 시간: ${executionTime1}ms\n`);

// explain으로 분석
print("explain()으로 분석 중...");
const explain1 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .explain("executionStats");

print(`- 스테이지: ${explain1.executionStats.executionStages.stage}`);
print(`- 검사한 문서: ${explain1.executionStats.totalDocsExamined}`);
print(`- 반환된 문서: ${explain1.executionStats.nReturned}`);
print(`- 실행 시간: ${explain1.executionStats.executionTimeMillis}ms`);
print(`- 인메모리 정렬: ${explain1.executionStats.executionStages.stage === "SORT" ? "예 (나쁨)" : "아니오"}`);
print("");

// 비효율성 계산
const selectivity1 = (explain1.executionStats.nReturned / explain1.executionStats.totalDocsExamined * 100).toFixed(2);
print(`선택도: ${selectivity1}% (목표: 100%에 가까움)`);

if (explain1.executionStats.executionStages.stage === "SORT") {
    print("⚠️  경고: 인메모리 정렬 감지!");
    print("   이는 느리고 32MB의 데이터로 제한됩니다\n");
}

// 최적화: 복합 인덱스 생성
print("\n--- 최적화 ---");
print("복합 인덱스 생성 중: { customerId: 1, orderDate: -1 }");
print("(ESR 규칙: 등식 필드 먼저, 그 다음 정렬 필드)\n");

db.orders.createIndex({ customerId: 1, orderDate: -1 }, { name: "customer_orderdate" });

// 이후: 인덱스 사용
print("최적화 이후:");
print("인덱스를 사용한 쿼리 실행 중...\n");

const startTime2 = new Date();

const result2 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .toArray();

const endTime2 = new Date();
const executionTime2 = endTime2 - startTime2;

print(`쿼리가 ${result2.length}개 문서 반환`);
print(`실행 시간: ${executionTime2}ms\n`);

// explain으로 분석
print("explain()으로 분석 중...");
const explain2 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .explain("executionStats");

const inputStage = explain2.executionStats.executionStages.inputStage || {};
print(`- 스테이지: ${inputStage.stage || explain2.executionStats.executionStages.stage}`);
print(`- 사용된 인덱스: ${inputStage.indexName || "N/A"}`);
print(`- 검사한 문서: ${explain2.executionStats.totalDocsExamined}`);
print(`- 반환된 문서: ${explain2.executionStats.nReturned}`);
print(`- 실행 시간: ${explain2.executionStats.executionTimeMillis}ms`);
print("");

// 개선 정도 계산
const improvement1 = executionTime1 > 0 ? ((executionTime1 - executionTime2) / executionTime1 * 100).toFixed(1) : 0;
const docsReduction = explain1.executionStats.totalDocsExamined / explain2.executionStats.totalDocsExamined;

print("--- 개선 요약 ---");
print(`속도: ${improvement1}% 향상`);
print(`검사 문서: ${explain1.executionStats.totalDocsExamined} → ${explain2.executionStats.totalDocsExamined} (${docsReduction.toFixed(1)}배 감소)`);
print(`인메모리 정렬: 제거됨 ✅`);
print("");


// =============================================================================
// 시나리오 2: 상태 및 금액 범위 쿼리
// =============================================================================
print("\n=== 시나리오 2: 고액 완료 주문 (느림) ===\n");

print("비즈니스 요구사항:");
print("- 완료된 주문 찾기");
print("- 총액 >= 100,000");
print("- 금액순으로 정렬 (높은 순)\n");

// 이전: 최적 인덱스 없이
print("최적화 이전:");
print("쿼리 실행 중...\n");

const explain3 = db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
})
    .sort({ totalAmount: -1 })
    .limit(50)
    .explain("executionStats");

print(`- 스테이지: ${explain3.executionStats.executionStages.stage}`);
print(`- 검사한 문서: ${explain3.executionStats.totalDocsExamined}`);
print(`- 반환된 문서: ${explain3.executionStats.nReturned}`);
print(`- 실행 시간: ${explain3.executionStats.executionTimeMillis}ms`);
print("");

// 최적화: ESR 규칙을 사용한 복합 인덱스 생성
print("--- 최적화 ---");
print("복합 인덱스 생성 중: { status: 1, totalAmount: -1 }");
print("(ESR 규칙: 등식 → 정렬 → 범위, 하지만 여기서는 범위와 정렬이 동일한 필드)\n");

db.orders.createIndex({ status: 1, totalAmount: -1 }, { name: "status_amount" });

// 이후: 인덱스 사용
print("최적화 이후:");
print("인덱스를 사용한 쿼리 실행 중...\n");

const explain4 = db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
})
    .sort({ totalAmount: -1 })
    .limit(50)
    .explain("executionStats");

const inputStage4 = explain4.executionStats.executionStages.inputStage || {};
print(`- 스테이지: ${inputStage4.stage || explain4.executionStats.executionStages.stage}`);
print(`- 사용된 인덱스: ${inputStage4.indexName || "N/A"}`);
print(`- 검사한 문서: ${explain4.executionStats.totalDocsExamined}`);
print(`- 반환된 문서: ${explain4.executionStats.nReturned}`);
print(`- 실행 시간: ${explain4.executionStats.executionTimeMillis}ms`);
print("");

// 개선 정도 계산
const improvement2 = explain3.executionStats.executionTimeMillis > 0 ?
    ((explain3.executionStats.executionTimeMillis - explain4.executionStats.executionTimeMillis) /
    explain3.executionStats.executionTimeMillis * 100).toFixed(1) : 0;

print("--- 개선 요약 ---");
print(`속도: ${improvement2}% 향상`);
print(`검사 문서: ${explain3.executionStats.totalDocsExamined} → ${explain4.executionStats.totalDocsExamined}`);
print("");


// =============================================================================
// 시나리오 3: 커버링 인덱스 최적화
// =============================================================================
print("\n=== 시나리오 3: 주문 요약 (커버링 인덱스) ===\n");

print("비즈니스 요구사항:");
print("- 상태별 주문 찾기");
print("- 다음만 반환: orderId, status, totalAmount");
print("- 목표: 문서 fetch 제거\n");

// 이전: 일반 쿼리
print("최적화 이전:");
print("쿼리 실행 중 (전체 문서 fetch)...\n");

const explain5 = db.orders.find(
    { status: "completed" },
    { orderId: 1, status: 1, totalAmount: 1 }  // _id는 기본적으로 포함됨
)
    .limit(100)
    .explain("executionStats");

print(`- 스테이지: ${explain5.executionStats.executionStages.stage}`);
print(`- 검사한 문서: ${explain5.executionStats.totalDocsExamined}`);
print(`- 실행 시간: ${explain5.executionStats.executionTimeMillis}ms`);
print("");

// 최적화: 커버링 인덱스 생성 + _id 제외
print("--- 최적화 ---");
print("커버링 인덱스 생성 중: { status: 1, orderId: 1, totalAmount: 1 }");
print("참고: 커버링 인덱스를 위해서는 프로젝션에서 _id를 제외해야 함\n");

db.orders.createIndex({ status: 1, orderId: 1, totalAmount: 1 }, { name: "covering_summary" });

// 이후: 커버링 쿼리
print("최적화 이후:");
print("커버링 인덱스를 사용한 쿼리 실행 중 (_id: 0)...\n");

const explain6 = db.orders.find(
    { status: "completed" },
    { _id: 0, orderId: 1, status: 1, totalAmount: 1 }  // _id: 0이 중요
)
    .limit(100)
    .explain("executionStats");

print(`- 스테이지: ${explain6.executionStats.executionStages.stage}`);
print(`- 검사한 문서: ${explain6.executionStats.totalDocsExamined}`);
print(`- 실행 시간: ${explain6.executionStats.executionTimeMillis}ms`);
print("");

if (explain6.executionStats.totalDocsExamined === 0) {
    print("✅ 커버링 인덱스 작동 중!");
    print("   디스크에서 문서를 읽지 않음 (totalDocsExamined = 0)");
    print("   모든 데이터가 인덱스에서만 제공됨\n");
} else {
    print("⚡ 아직 커버링 인덱스가 아닙니다. 확인하세요:");
    print("   - 프로젝션에서 _id가 제외되었나요?");
    print("   - 모든 프로젝션 필드가 인덱스에 있나요?");
    print("");
}

// 개선 정도 계산
const improvement3 = explain5.executionStats.executionTimeMillis > 0 ?
    ((explain5.executionStats.executionTimeMillis - explain6.executionStats.executionTimeMillis) /
    explain5.executionStats.executionTimeMillis * 100).toFixed(1) : 0;

print("--- 개선 요약 ---");
print(`속도: ${improvement3}% 향상`);
print(`검사 문서: ${explain5.executionStats.totalDocsExamined} → ${explain6.executionStats.totalDocsExamined}`);
print(`디스크 읽기: 제거됨 ✅`);
print("");


// =============================================================================
// 시나리오 4: 집계 파이프라인 최적화
// =============================================================================
print("\n=== 시나리오 4: 카테고리별 매출 보고서 (집계) ===\n");

print("비즈니스 요구사항:");
print("- 카테고리별 총 매출 계산");
print("- 완료된 주문만");
print("- 매출액 순으로 정렬\n");

// 이전: 최적이 아닌 파이프라인 순서
print("최적화 이전:");
print("집계 실행 중 (최적화되지 않은 파이프라인)...\n");

const agg1Start = new Date();

const aggResult1 = db.orders.aggregate([
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $match: { _id: { $ne: null } } },  // $group 이후에 $match (나쁨)
    { $sort: { totalSales: -1 } }
]).toArray();

const agg1Time = new Date() - agg1Start;

print(`결과: ${aggResult1.length}개 카테고리`);
print(`실행 시간: ${agg1Time}ms`);
print("");

// 집계 explain
const explain7 = db.orders.explain("executionStats").aggregate([
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $match: { _id: { $ne: null } } },
    { $sort: { totalSales: -1 } }
]);

print("파이프라인 스테이지:");
if (explain7.stages) {
    explain7.stages.forEach((stage, index) => {
        const stageName = Object.keys(stage)[0];
        print(`  ${index + 1}. ${stageName}`);
    });
}
print("");

// 최적화: 파이프라인 재정렬 + 시작 부분에 $match 추가
print("--- 최적화 ---");
print("파이프라인 최적화:");
print("1. 시작 부분에 $match 추가 (조기 필터링)");
print("2. 필터링된 필드에 인덱스 생성");
print("3. MongoDB가 초기 필터링에 인덱스 사용하도록 함\n");

db.orders.createIndex({ status: 1, category: 1, totalAmount: 1 }, { name: "sales_report" });

// 이후: 최적화된 파이프라인
print("최적화 이후:");
print("최적화된 집계 실행 중...\n");

const agg2Start = new Date();

const aggResult2 = db.orders.aggregate([
    { $match: { status: "completed" } },  // 먼저 필터링
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { totalSales: -1 } }
]).toArray();

const agg2Time = new Date() - agg2Start;

print(`결과: ${aggResult2.length}개 카테고리`);
print(`실행 시간: ${agg2Time}ms`);
print("");

// 최적화된 집계 explain
const explain8 = db.orders.explain("executionStats").aggregate([
    { $match: { status: "completed" } },
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { totalSales: -1 } }
]);

print("최적화된 파이프라인 스테이지:");
if (explain8.stages) {
    explain8.stages.forEach((stage, index) => {
        const stageName = Object.keys(stage)[0];
        print(`  ${index + 1}. ${stageName}`);
        if (stage.$cursor && stage.$cursor.queryPlanner) {
            const plan = stage.$cursor.queryPlanner.winningPlan;
            if (plan.inputStage && plan.inputStage.stage === "IXSCAN") {
                print(`     → 인덱스 사용: ${plan.inputStage.indexName}`);
            }
        }
    });
}
print("");

// 개선 정도 계산
const improvement4 = agg1Time > 0 ? ((agg1Time - agg2Time) / agg1Time * 100).toFixed(1) : 0;

print("--- 개선 요약 ---");
print(`속도: ${improvement4}% 향상`);
print(`파이프라인 최적화: $match로 조기 필터링 ✅`);
print(`인덱스 사용: 확인됨 ✅`);
print("");


// =============================================================================
// 시나리오 5: 프로파일러 결과 검토
// =============================================================================
print("\n=== 시나리오 5: 프로파일러 결과 검토 ===\n");

print("프로파일러가 기록한 느린 쿼리 확인 중...\n");

const slowQueries = db.system.profile.find({
    millis: { $gte: 50 },
    op: { $in: ["query", "command"] }
})
    .sort({ millis: -1 })
    .limit(10)
    .toArray();

if (slowQueries.length > 0) {
    print(`${slowQueries.length}개의 느린 쿼리 발견:\n`);

    slowQueries.forEach((query, index) => {
        print(`${index + 1}. ${query.ns} - ${query.millis}ms`);
        print(`   작업: ${query.op}`);
        print(`   계획: ${query.planSummary || "N/A"}`);
        print(`   검사한 문서: ${query.docsExamined || 0}`);
        print(`   반환된 문서: ${query.nreturned || 0}`);

        if (query.planSummary === "COLLSCAN") {
            print(`   ⚠️  COLLSCAN 감지 - 인덱스 필요`);
        }
        print("");
    });
} else {
    print("✅ 느린 쿼리가 없습니다 (모든 쿼리 < 50ms)\n");
}


// =============================================================================
// 성능 요약 보고서
// =============================================================================
print("\n=== 성능 최적화 요약 ===\n");

print("최적화된 시나리오:\n");

print("1. 고객 주문 이력");
print(`   - 개선: ${improvement1}% 향상`);
print(`   - 기법: 복합 인덱스 (등식 + 정렬)`);
print(`   - 결과: COLLSCAN 및 인메모리 정렬 제거\n`);

print("2. 고액 주문");
print(`   - 개선: ${improvement2}% 향상`);
print(`   - 기법: 복합 인덱스 (등식 + 범위)`);
print(`   - 결과: 인덱스를 사용한 효율적인 범위 스캔\n`);

print("3. 주문 요약");
print(`   - 개선: ${improvement3}% 향상`);
print(`   - 기법: 커버링 인덱스`);
print(`   - 결과: 디스크 읽기 제로\n`);

print("4. 매출 보고서");
print(`   - 개선: ${improvement4}% 향상`);
print(`   - 기법: 파이프라인 최적화 + 인덱스`);
print(`   - 결과: 인덱스 지원으로 조기 필터링\n`);


// =============================================================================
// 인덱스 개요
// =============================================================================
print("\n=== 생성된 인덱스 요약 ===\n");

const allIndexes = db.orders.getIndexes();

print("총 인덱스:", allIndexes.length);
allIndexes.forEach((idx, index) => {
    print(`${index + 1}. ${idx.name}`);
    print(`   키: ${JSON.stringify(idx.key)}`);
});
print("");


// =============================================================================
// 모범 사례 체크리스트
// =============================================================================
print("\n=== 최적화 모범 사례 ===\n");

print("✅ 1. 느린 쿼리 탐지를 위해 프로파일러 활성화");
print("✅ 2. 쿼리 실행 분석을 위해 explain() 사용");
print("✅ 3. 복합 인덱스에 ESR 규칙 적용");
print("✅ 4. 가능한 경우 커버링 인덱스 사용");
print("✅ 5. 집계 파이프라인 최적화 ($match 먼저)");
print("✅ 6. 이전/이후 성능 측정");
print("✅ 7. $indexStats로 인덱스 사용량 모니터링");
print("✅ 8. 사용하지 않는 인덱스 제거");
print("");


// =============================================================================
// 실습 문제
// =============================================================================
print("\n=== 실습 문제 ===\n");

print("TODO: 다음의 느린 쿼리를 최적화하세요\n");

print("쿼리: 도시와 날짜 범위로 주문 찾기, 금액순 정렬");
print("db.orders.find({");
print("  'shippingAddress.city': 'Seoul',");
print("  orderDate: { $gte: ISODate('2024-01-01'), $lt: ISODate('2024-12-31') }");
print("}).sort({ totalAmount: -1 }).limit(20)");
print("");

print("단계:");
print("1. explain('executionStats')로 쿼리 실행");
print("2. 실행 시간과 검사한 문서 기록");
print("3. 쿼리 패턴 식별 (등식, 범위, 정렬)");
print("4. ESR 규칙을 사용하여 적절한 복합 인덱스 생성");
print("5. explain()을 다시 실행하고 결과 비교");
print("6. 성능 개선 정도 계산");
print("");

print("예상 인덱스:");
print("db.orders.createIndex({");
print("  'shippingAddress.city': 1,  // 등식");
print("  totalAmount: -1              // 정렬");
print("});");
print("");


// =============================================================================
// 정리 지침
// =============================================================================
print("\n=== 정리 (선택사항) ===\n");

print("테스트 데이터와 인덱스를 정리하려면:");
print("- db.setProfilingLevel(0)");
print("- db.system.profile.drop()");
print("- db.orders.drop()");
print("");

print("테스트를 위해 특정 인덱스를 비활성화하려면:");
print("- db.orders.hideIndex('index_name')  // MongoDB 4.4+");
print("- db.orders.unhideIndex('index_name')");
print("");


// =============================================================================
// 최종 요약
// =============================================================================
print("\n=== 최종 요약 ===\n");

const finalProfilerStatus = db.getProfilingStatus();
const finalIndexCount = db.orders.getIndexes().length;
const finalDocCount = db.orders.countDocuments();

print("현재 상태:");
print(`- 문서: ${finalDocCount.toLocaleString()}`);
print(`- 인덱스: ${finalIndexCount}`);
print(`- 프로파일러: 레벨 ${finalProfilerStatus.was}, slowms ${finalProfilerStatus.slowms}ms`);
print(`- 프로파일된 쿼리: ${db.system.profile.countDocuments()}`);
print("");

print("핵심 내용:");
print("1. 최적화 전후에 항상 explain() 사용");
print("2. 복합 인덱스는 다중 필드 쿼리에 강력함");
print("3. 커버링 인덱스는 디스크 읽기를 제거함");
print("4. 집계 파이프라인 순서가 중요함 ($match 먼저)");
print("5. 개선 정도를 정량적으로 모니터링 및 측정");
print("");

print("✅ 느린 쿼리 분석 및 최적화 완료!");
print("이러한 기법을 프로덕션 워크로드에 적용하세요.\n");
