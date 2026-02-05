/**
 * Chapter 05: Indexes - Query Plan Analysis with explain()
 *
 * 학습 목표:
 * - explain() 모드 이해: queryPlanner, executionStats, allPlansExecution
 * - 실행 단계 분석: COLLSCAN, IXSCAN, FETCH, SORT
 * - 주요 메트릭 해석: nReturned, totalDocsExamined, executionTimeMillis
 * - 성능 병목 지점 식별
 * - explain() 출력을 기반으로 쿼리 최적화
 */

// learning 데이터베이스로 전환
use learningdb;

print("\n=== 1. 테스트 데이터 준비 ===");

// 컬렉션 삭제 및 재생성
db.orders.drop();

print("50,000개의 주문 삽입 중...");

const orders = [];
const statuses = ["pending", "processing", "completed", "cancelled"];
const priorities = ["low", "normal", "high", "urgent"];

for (let i = 1; i <= 50000; i++) {
  orders.push({
    orderNumber: `ORD${String(i).padStart(6, '0')}`,
    customerId: `customer${(i % 1000) + 1}`,
    status: statuses[i % statuses.length],
    priority: priorities[i % priorities.length],
    totalAmount: Math.floor(Math.random() * 500000) + 10000,
    orderDate: new Date(2024, 0, 1 + (i % 365)),
    items: [
      { productId: `prod${(i % 100) + 1}`, quantity: Math.floor(Math.random() * 5) + 1 }
    ]
  });

  if (orders.length === 10000) {
    db.orders.insertMany(orders);
    orders.length = 0;
  }
}
if (orders.length > 0) {
  db.orders.insertMany(orders);
}

print("삽입 완료!");
print(`전체 주문 수: ${db.orders.countDocuments()}`);


print("\n=== 2. explain() 모드 ===");

print("\nexplain()의 세 가지 모드:");
print("1. queryPlanner       - 쿼리 계획 표시 (기본값)");
print("2. executionStats     - 계획 + 실행 통계 표시");
print("3. allPlansExecution  - 모든 후보 계획 + 통계 표시");
print("");
print("가장 일반적으로 사용: executionStats");


print("\n=== 3. COLLSCAN - 컬렉션 스캔 (나쁨) ===");

print("\n인덱스 없이 쿼리:");
const collscanQuery = db.orders.find({ status: "completed" });
const collscanExplain = collscanQuery.explain("executionStats");

print("\n주요 정보:");
print("─────────────────────────────────────────────────");
print(`단계:               ${collscanExplain.executionStats.executionStages.stage}`);
print(`실행 시간:          ${collscanExplain.executionStats.executionTimeMillis}ms`);
print(`검사한 전체 문서:   ${collscanExplain.executionStats.totalDocsExamined}`);
print(`반환된 문서:        ${collscanExplain.executionStats.nReturned}`);
print("");

const efficiency = (collscanExplain.executionStats.nReturned / collscanExplain.executionStats.totalDocsExamined * 100).toFixed(2);
print(`쿼리 효율성:        ${efficiency}%`);
print(`(nReturned / totalDocsExamined * 100)`);
print("");
print("⚠️  COLLSCAN = 전체 테이블 스캔 (대규모 컬렉션에 나쁨)");


print("\n=== 4. IXSCAN - 인덱스 스캔 (좋음) ===");

// 인덱스 생성
db.orders.createIndex({ status: 1 }, { name: "status_idx" });

print("\n인덱스와 함께 쿼리:");
const ixscanQuery = db.orders.find({ status: "completed" });
const ixscanExplain = ixscanQuery.explain("executionStats");

print("\n주요 정보:");
print("─────────────────────────────────────────────────");
print(`단계:               ${ixscanExplain.executionStats.executionStages.stage}`);
print(`입력 단계:          ${ixscanExplain.executionStats.executionStages.inputStage.stage}`);
print(`사용된 인덱스:      ${ixscanExplain.executionStats.executionStages.inputStage.indexName}`);
print(`실행 시간:          ${ixscanExplain.executionStats.executionTimeMillis}ms`);
print(`검사한 인덱스 키:   ${ixscanExplain.executionStats.totalKeysExamined}`);
print(`검사한 전체 문서:   ${ixscanExplain.executionStats.totalDocsExamined}`);
print(`반환된 문서:        ${ixscanExplain.executionStats.nReturned}`);
print("");
print("✓ IXSCAN = 인덱스 스캔 (좋음)");
print("✓ FETCH = 인덱스 조회 후 문서 가져오기");


print("\n=== 5. 성능 비교 ===");

const timeBefore = collscanExplain.executionStats.executionTimeMillis;
const timeAfter = ixscanExplain.executionStats.executionTimeMillis;
const docsExaminedBefore = collscanExplain.executionStats.totalDocsExamined;
const docsExaminedAfter = ixscanExplain.executionStats.totalDocsExamined;

print("\nCOLLSCAN vs IXSCAN:");
print("─────────────────────────────────────────────────");
print(`실행 시간:          ${timeBefore}ms → ${timeAfter}ms`);
print(`검사한 문서:        ${docsExaminedBefore} → ${docsExaminedAfter}`);
if (timeBefore > 0) {
  print(`속도 개선:          ${((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)}%`);
}
print(`문서 스캔 감소:     ${((docsExaminedBefore - docsExaminedAfter) / docsExaminedBefore * 100).toFixed(2)}%`);


print("\n=== 6. SORT 단계 (인메모리 정렬 - 나쁨) ===");

print("\n정렬 필드에 인덱스가 없는 정렬 쿼리:");
const sortQuery = db.orders.find({ status: "completed" }).sort({ totalAmount: -1 });
const sortExplain = sortQuery.explain("executionStats");

print("\n실행 단계:");
let currentStage = sortExplain.executionStats.executionStages;
let depth = 0;
while (currentStage) {
  const indent = "  ".repeat(depth);
  print(`${indent}${currentStage.stage}`);

  if (currentStage.stage === "SORT") {
    print(`${indent}  ⚠️  인메모리 정렬 (대규모 결과 세트에 느림)`);
  }

  currentStage = currentStage.inputStage;
  depth++;
}


print("\n=== 7. 복합 인덱스로 SORT 제거 ===");

// 필터와 정렬을 모두 지원하는 복합 인덱스 생성
db.orders.createIndex({ status: 1, totalAmount: -1 }, { name: "status_amount_idx" });

print("\n복합 인덱스와 함께 쿼리:");
const optimizedSortQuery = db.orders.find({ status: "completed" }).sort({ totalAmount: -1 });
const optimizedSortExplain = optimizedSortQuery.explain("executionStats");

print("\n실행 단계:");
currentStage = optimizedSortExplain.executionStats.executionStages;
depth = 0;
while (currentStage) {
  const indent = "  ".repeat(depth);
  print(`${indent}${currentStage.stage}`);

  if (currentStage.stage === "IXSCAN") {
    print(`${indent}  인덱스: ${currentStage.indexName}`);
  }

  currentStage = currentStage.inputStage;
  depth++;
}

print("\n✓ SORT 단계 제거됨 (결과가 이미 인덱스로 정렬됨)");


print("\n=== 8. 주요 메트릭 분석 ===");

print("\n중요한 explain() 메트릭:");
print("─────────────────────────────────────────────────");
print("");
print("1. executionTimeMillis");
print("   전체 쿼리 실행 시간");
print(`   예제: ${ixscanExplain.executionStats.executionTimeMillis}ms`);
print("");
print("2. nReturned");
print("   클라이언트에 반환된 문서 수");
print(`   예제: ${ixscanExplain.executionStats.nReturned}`);
print("");
print("3. totalDocsExamined");
print("   스캔한 문서 수");
print(`   예제: ${ixscanExplain.executionStats.totalDocsExamined}`);
print("   이상적: nReturned ≈ totalDocsExamined");
print("");
print("4. totalKeysExamined");
print("   스캔한 인덱스 키 수");
print(`   예제: ${ixscanExplain.executionStats.totalKeysExamined}`);
print("");
print("5. stage");
print("   실행 단계 타입");
print("   COLLSCAN (나쁨), IXSCAN (좋음), FETCH, SORT 등");


print("\n=== 9. 쿼리 효율성 점수 ===");

function analyzeQueryEfficiency(explain) {
  const stats = explain.executionStats;
  const returned = stats.nReturned;
  const examined = stats.totalDocsExamined;

  print("\n쿼리 효율성 분석:");
  print("─────────────────────────────────────────────────");
  print(`반환된 문서:        ${returned}`);
  print(`검사한 문서:        ${examined}`);

  if (examined === 0) {
    print("효율성:             N/A (커버드 쿼리 또는 문서 없음)");
    return;
  }

  const efficiency = (returned / examined * 100);
  print(`효율성:             ${efficiency.toFixed(2)}%`);
  print("");

  if (efficiency >= 90) {
    print("✓ 우수함 (>= 90%)");
  } else if (efficiency >= 50) {
    print("⚠️  좋음 (50-89%) - 개선 가능");
  } else if (efficiency >= 10) {
    print("⚠️  보통 (10-49%) - 최적화 필요");
  } else {
    print("❌ 나쁨 (< 10%) - 즉시 주의 필요");
  }
}

// COLLSCAN 쿼리 분석
print("\nCOLLSCAN 쿼리:");
analyzeQueryEfficiency(collscanExplain);

// IXSCAN 쿼리 분석
print("\n\nIXSCAN 쿼리:");
analyzeQueryEfficiency(ixscanExplain);


print("\n=== 10. 커버드 쿼리 (최고 성능) ===");

print("\n커버드 쿼리: 인덱스만으로 완전히 만족되는 쿼리");
print("(문서 가져오기 필요 없음)");

// 필요한 모든 필드가 포함된 인덱스 생성
db.orders.createIndex({ status: 1, orderNumber: 1, orderDate: 1 }, { name: "covered_idx" });

// 인덱스와 일치하는 프로젝션으로 쿼리
const coveredQuery = db.orders.find(
  { status: "completed" },
  { _id: 0, status: 1, orderNumber: 1, orderDate: 1 }  // _id 제외 필수
);

const coveredExplain = coveredQuery.explain("executionStats");

print("\n커버드 쿼리 실행:");
print(`검사한 전체 문서:   ${coveredExplain.executionStats.totalDocsExamined}`);
print(`검사한 인덱스 키:   ${coveredExplain.executionStats.totalKeysExamined}`);

if (coveredExplain.executionStats.totalDocsExamined === 0) {
  print("\n✓ 이것은 커버드 쿼리입니다!");
  print("✓ 문서를 가져오지 않음 (totalDocsExamined = 0)");
  print("✓ 가능한 가장 빠른 쿼리");
}


print("\n=== 11. 다중 쿼리 계획 ===");

print("\n여러 인덱스가 사용 가능할 때 MongoDB는 계획을 평가합니다:");

// 여러 인덱스 생성
db.orders.createIndex({ customerId: 1 }, { name: "customer_idx" });
db.orders.createIndex({ orderDate: 1 }, { name: "date_idx" });

const multiIndexQuery = db.orders.find({
  customerId: "customer500",
  orderDate: { $gte: new Date("2024-01-01") }
});

const multiIndexExplain = multiIndexQuery.explain("allPlansExecution");

print("\n우승 계획:");
print(`  인덱스: ${multiIndexExplain.executionStats.executionStages.inputStage.indexName}`);
print(`  시간: ${multiIndexExplain.executionStats.executionTimeMillis}ms`);

print("\n거부된 계획:");
if (multiIndexExplain.executionStats.allPlansExecution && multiIndexExplain.executionStats.allPlansExecution.length > 1) {
  multiIndexExplain.executionStats.allPlansExecution.slice(1).forEach((plan, idx) => {
    print(`  계획 ${idx + 1}: (거부됨)`);
  });
}


print("\n=== 12. 성능 문제 식별 ===");

print("\n일반적인 성능 문제:");
print("");
print("1. 대규모 컬렉션에서 COLLSCAN");
print("   해결책: 적절한 인덱스 생성");
print("");
print("2. SORT 단계 (인메모리 정렬)");
print("   해결책: 인덱스에 정렬 필드 포함");
print("");
print("3. totalDocsExamined >> nReturned");
print("   해결책: 인덱스 선택도 개선");
print("");
print("4. 다중 IXSCAN 단계");
print("   해결책: 복합 인덱스 생성");
print("");
print("5. 긴 executionTimeMillis");
print("   해결책: 단계 분석 및 인덱스 추가");


print("\n=== 13. 실제 쿼리 최적화 ===");

print("\n원본 쿼리:");
print("db.orders.find({");
print("  status: 'completed',");
print("  totalAmount: { $gte: 100000 }");
print("}).sort({ orderDate: -1 }).limit(10)");

// 최적 인덱스 없이 쿼리
const slowQuery = db.orders.find({
  status: "completed",
  totalAmount: { $gte: 100000 }
}).sort({ orderDate: -1 }).limit(10);

const slowExplain = slowQuery.explain("executionStats");

print("\n📊 최적화 전:");
print(`  실행 시간: ${slowExplain.executionStats.executionTimeMillis}ms`);
print(`  검사한 문서: ${slowExplain.executionStats.totalDocsExamined}`);
print(`  반환된 문서: ${slowExplain.executionStats.nReturned}`);

// 최적 인덱스 생성 (ESR 규칙: Equality → Sort → Range)
db.orders.createIndex({
  status: 1,        // E
  orderDate: -1,    // S
  totalAmount: 1    // R
}, { name: "optimal_idx" });

// 최적 인덱스와 함께 쿼리
const fastQuery = db.orders.find({
  status: "completed",
  totalAmount: { $gte: 100000 }
}).sort({ orderDate: -1 }).limit(10).hint("optimal_idx");

const fastExplain = fastQuery.explain("executionStats");

print("\n📊 최적화 후:");
print(`  실행 시간: ${fastExplain.executionStats.executionTimeMillis}ms`);
print(`  검사한 문서: ${fastExplain.executionStats.totalDocsExamined}`);
print(`  반환된 문서: ${fastExplain.executionStats.nReturned}`);
print("");
if (slowExplain.executionStats.executionTimeMillis > 0) {
  const improvement = ((slowExplain.executionStats.executionTimeMillis - fastExplain.executionStats.executionTimeMillis) /
    slowExplain.executionStats.executionTimeMillis * 100);
  print(`  ✓ ${improvement.toFixed(2)}% 더 빠름`);
}


print("\n=== 14. explain() 모범 사례 ===");

print("\n1. 의미 있는 분석을 위해 항상 executionStats 모드 사용");
print("2. 전체 성능을 위해 executionTimeMillis 확인");
print("3. nReturned ≈ totalDocsExamined 확인 (높은 효율성)");
print("4. COLLSCAN을 찾아 인덱스로 제거");
print("5. SORT를 찾아 복합 인덱스로 제거");
print("6. 가능한 경우 커버드 쿼리 지향");
print("7. 프로덕션과 유사한 데이터 양으로 쿼리 테스트");
print("8. 테스트를 위해 특정 인덱스를 강제하려면 hint() 사용");


print("\n=== 15. 실행 단계 빠른 참조 ===");

print("\n단계           의미                       성능");
print("─────────────  ─────────────────────────  ───────────");
print("COLLSCAN       컬렉션 스캔                ❌ 나쁨");
print("IXSCAN         인덱스 스캔                ✓ 좋음");
print("FETCH          문서 가져오기              ✓ 정상");
print("SORT           인메모리 정렬              ⚠️  가능하면 피하기");
print("SORT_KEY_GEN   정렬 키 생성               ⚠️  정렬의 일부");
print("LIMIT          결과 제한                  ✓ 좋음");
print("SKIP           문서 건너뛰기              ⚠️  느릴 수 있음");
print("COUNT          문서 카운트                다양함");
print("TEXT           텍스트 검색                ✓ 텍스트 인덱스와 함께 좋음");
print("GEO_NEAR       지리공간 쿼리              ✓ 지오 인덱스와 함께 좋음");


print("\n=== 요약 ===");
print("1. 쿼리 분석을 위해 explain('executionStats') 사용");
print("2. 주요 메트릭: executionTimeMillis, nReturned, totalDocsExamined");
print("3. COLLSCAN = 나쁨, IXSCAN = 좋음");
print("4. 복합 인덱스로 SORT 단계 제거");
print("5. nReturned ≈ totalDocsExamined 지향");
print("6. 커버드 쿼리(totalDocsExamined = 0)가 가장 빠름");
print("7. 복합 인덱스에 ESR 규칙 적용");
print("8. 프로덕션에서 느린 쿼리 모니터링 및 최적화");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 실행:");
print("  db.orders.drop();");
