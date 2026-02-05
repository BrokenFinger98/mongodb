/**
 * Chapter 05: Indexes - Compound Index with ESR Rule
 *
 * 학습 목표:
 * - 복합 인덱스 구조 이해하기
 * - ESR Rule (Equality, Sort, Range) 적용하기
 * - 인덱스 프리픽스 개념 이해하기
 * - 다양한 인덱스 순서 비교하기
 */

// 학습용 데이터베이스로 전환
use learningdb;

print("\n=== 1. 테스트 데이터 준비 ===");

// orders 컬렉션 삭제 후 재생성
db.orders.drop();

print("5만 개의 주문 삽입 중...");
const orders = [];
const statuses = ["pending", "processing", "completed", "cancelled"];
const customers = [];
for (let i = 1; i <= 100; i++) {
  customers.push(`customer${i}`);
}

for (let i = 1; i <= 50000; i++) {
  orders.push({
    orderNumber: `ORD${String(i).padStart(6, '0')}`,
    customerId: customers[i % customers.length],
    status: statuses[i % statuses.length],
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


print("\n=== 2. 복합 인덱스 없이 쿼리 실행 ===");

// 대상 쿼리: 특정 고객의 완료된 주문을 날짜순으로 조회
const testQuery = {
  customerId: "customer50",
  status: "completed"
};

const explainBefore = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .explain("executionStats");

print("쿼리: customer50의 완료된 주문을 orderDate 기준으로 정렬");
print(`단계: ${explainBefore.executionStats.executionStages.stage}`);
print(`실행 시간: ${explainBefore.executionStats.executionTimeMillis}ms`);
print(`검사한 문서 수: ${explainBefore.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainBefore.executionStats.nReturned}`);

// 핵심 포인트: COLLSCAN + 메모리 내 SORT (느림)


print("\n=== 3. ESR Rule 설명 ===");
print("ESR Rule: 복합 인덱스의 최적 필드 순서");
print("  E (Equality): 정확히 일치하는 조건 필드 ($eq, 직접 값)");
print("  S (Sort):     정렬에 사용되는 필드 sort()");
print("  R (Range):    범위 조건 필드 ($gt, $gte, $lt, $lte, $in)");
print("");
print("우리 쿼리의 경우:");
print("  customerId: 'customer50'     → Equality");
print("  status: 'completed'          → Equality");
print("  orderDate: sort({ ... })     → Sort");
print("  totalAmount: { $gte: 10000 } → Range (추가될 경우)");


print("\n=== 4. 복합 인덱스 생성 (ESR 순서) ===");

// ESR 규칙을 따르는 인덱스 생성
db.orders.createIndex(
  {
    customerId: 1,    // E (Equality)
    status: 1,        // E (Equality)
    orderDate: -1     // S (Sort)
  },
  { name: "customer_status_date" }
);

print("인덱스 생성됨: { customerId: 1, status: 1, orderDate: -1 }");


print("\n=== 5. 복합 인덱스를 사용한 쿼리 ===");

const explainAfter = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .explain("executionStats");

print(`단계: ${explainAfter.executionStats.executionStages.stage}`);
print(`사용된 인덱스: ${explainAfter.executionStats.executionStages.inputStage.indexName}`);
print(`실행 시간: ${explainAfter.executionStats.executionTimeMillis}ms`);
print(`검사한 인덱스 키 수: ${explainAfter.executionStats.totalKeysExamined}`);
print(`검사한 문서 수: ${explainAfter.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainAfter.executionStats.nReturned}`);

// 핵심 포인트: IXSCAN + SORT 단계 없음 (빠름)


print("\n=== 6. 성능 비교 ===");

const timeBefore = explainBefore.executionStats.executionTimeMillis;
const timeAfter = explainAfter.executionStats.executionTimeMillis;

print(`인덱스 없이: ${timeBefore}ms`);
print(`인덱스 사용: ${timeAfter}ms`);
if (timeBefore > 0) {
  print(`성능 향상:   ${((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)}% 더 빠름`);
}
print("");
print("추가 이점:");
print(`  - SORT 단계 제거됨 (인덱스로 정렬됨)`);
print(`  - 검사한 문서 수: ${explainBefore.executionStats.totalDocsExamined} → ${explainAfter.executionStats.totalDocsExamined}`);


print("\n=== 7. 인덱스 프리픽스 개념 ===");
print("복합 인덱스 { a: 1, b: 1, c: 1 }은 다음 쿼리를 지원합니다:");
print("  ✓ { a }");
print("  ✓ { a, b }");
print("  ✓ { a, b, c }");
print("  ✗ { b } (프리픽스 아님)");
print("  ✗ { c } (프리픽스 아님)");
print("  ✗ { b, c } (프리픽스 아님)");
print("");

// 인덱스 프리픽스 사용 테스트
print("우리 인덱스 { customerId: 1, status: 1, orderDate: -1 }가 지원하는 쿼리:");

// 프리픽스 1: customerId만
print("\n1. customerId만 사용하는 쿼리:");
const prefix1 = db.orders.find({ customerId: "customer50" })
  .explain("executionStats");
print(`   인덱스 사용: ${prefix1.executionStats.executionStages.inputStage.indexName}`);

// 프리픽스 2: customerId + status
print("\n2. customerId + status 사용하는 쿼리:");
const prefix2 = db.orders.find({ customerId: "customer50", status: "completed" })
  .explain("executionStats");
print(`   인덱스 사용: ${prefix2.executionStats.executionStages.inputStage.indexName}`);

// 전체 인덱스
print("\n3. customerId + status + orderDate 정렬 쿼리:");
const prefix3 = db.orders.find({ customerId: "customer50", status: "completed" })
  .sort({ orderDate: -1 })
  .explain("executionStats");
print(`   인덱스 사용: ${prefix3.executionStats.executionStages.inputStage.indexName}`);

// 프리픽스가 아닌 경우: status만
print("\n4. status만 사용하는 쿼리 (프리픽스 아님):");
const notPrefix = db.orders.find({ status: "completed" })
  .explain("executionStats");
print(`   단계: ${notPrefix.executionStats.executionStages.stage}`);
print(`   복합 인덱스를 효율적으로 사용할 수 없음`);


print("\n=== 8. 나쁜 인덱스 vs 좋은 인덱스 순서 ===");

// 나쁜 인덱스 생성 (ESR 규칙 위반)
db.orders.createIndex(
  {
    orderDate: -1,     // S (Sort) - Equality 뒤에 와야 함
    status: 1,         // E (Equality) - 먼저 와야 함
    customerId: 1      // E (Equality) - 먼저 와야 함
  },
  { name: "bad_order" }
);

print("\n나쁜 인덱스: { orderDate: -1, status: 1, customerId: 1 }");
print("(ESR 규칙 위반: Sort가 Equality보다 앞에 있음)");

const badIndexQuery = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .hint("bad_order")
  .explain("executionStats");

print(`  검사한 문서 수: ${badIndexQuery.executionStats.totalDocsExamined}`);

print("\n좋은 인덱스: { customerId: 1, status: 1, orderDate: -1 }");
print("(ESR 규칙 준수: Equality → Sort)");

const goodIndexQuery = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .hint("customer_status_date")
  .explain("executionStats");

print(`  검사한 문서 수: ${goodIndexQuery.executionStats.totalDocsExamined}`);

// 나쁜 인덱스 정리
db.orders.dropIndex("bad_order");


print("\n=== 9. Range 조건을 포함한 ESR ===");

print("\nRange 조건이 있는 쿼리:");
print("  customerId: 'customer50'         → Equality");
print("  status: 'completed'              → Equality");
print("  orderDate: sort                  → Sort");
print("  totalAmount: { $gte: 100000 }    → Range");

// 최적 인덱스 생성: E → S → R
db.orders.createIndex(
  {
    customerId: 1,     // E
    status: 1,         // E
    orderDate: -1,     // S
    totalAmount: 1     // R
  },
  { name: "esr_complete" }
);

const esrQuery = db.orders.find({
  customerId: "customer50",
  status: "completed",
  totalAmount: { $gte: 100000 }
}).sort({ orderDate: -1 });

print("\nRange 조건이 있는 쿼리:");
printjson(esrQuery.explain("executionStats").executionStats.executionStages.inputStage.indexName);


print("\n=== 10. Equality 필드 순서 ===");
print("Equality 필드 내에서는 순서가 크게 중요하지 않습니다:");
print("  { a: 1, b: 1, c: 1 } ≈ { b: 1, a: 1, c: 1 } (a, b가 Equality일 때)");
print("");
print("다음을 기준으로 순서를 선택하세요:");
print("  1. 카디널리티 (높은 카디널리티를 먼저)");
print("  2. 쿼리 빈도 (가장 자주 사용되는 것을 먼저)");
print("  3. 선택도 (가장 선택적인 것을 먼저)");

// 예: customerId가 status보다 카디널리티가 높음
print("\n예시:");
print(`  고유한 고객 수: ${db.orders.distinct("customerId").length}`);
print(`  고유한 상태 수: ${db.orders.distinct("status").length}`);
print("  → customerId가 status보다 앞에 와야 함");


print("\n=== 11. 여러 복합 인덱스 ===");

// 다양한 쿼리 패턴을 위한 여러 복합 인덱스 생성
db.orders.createIndex({ status: 1, orderDate: -1 }, { name: "status_date" });
db.orders.createIndex({ orderDate: -1 }, { name: "date_only" });

print("\n생성된 여러 복합 인덱스:");
db.orders.getIndexes().forEach(idx => {
  if (idx.name !== "_id_") {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
  }
});

print("\n각 인덱스는 다른 쿼리 패턴을 지원합니다:");
print("  customer_status_date: 고객과 상태로 필터링하는 쿼리");
print("  status_date:          상태만으로 필터링하는 쿼리");
print("  date_only:            날짜로만 정렬하는 쿼리");


print("\n=== 12. 커버드 쿼리 (보너스) ===");
print("커버드 쿼리: 인덱스만으로 쿼리가 완전히 처리됨 (문서 조회 불필요)");

const coveredQuery = db.orders.find(
  { customerId: "customer50", status: "completed" },
  { _id: 0, customerId: 1, status: 1, orderDate: 1 }  // 프로젝션이 인덱스와 일치
).hint("customer_status_date");

print("\n커버드 쿼리 프로젝션: { _id: 0, customerId: 1, status: 1, orderDate: 1 }");
const coveredExplain = coveredQuery.explain("executionStats");
print(`검사한 문서 수: ${coveredExplain.executionStats.totalDocsExamined}`);
print(coveredExplain.executionStats.totalDocsExamined === 0
  ? "✓ 이것은 커버드 쿼리입니다 (totalDocsExamined = 0)"
  : "✗ 커버드 쿼리가 아닙니다");


print("\n=== 요약 ===");
print("1. ESR Rule: Equality → Sort → Range");
print("2. 복합 인덱스는 프리픽스 쿼리를 지원합니다 (왼쪽에서 오른쪽으로)");
print("3. 필드 순서는 성능에 매우 중요합니다");
print("4. Equality 필드 내에서는 카디널리티/선택도에 따라 순서를 정합니다");
print("5. 다양한 쿼리 패턴을 위해 여러 인덱스를 생성합니다");
print("6. explain()을 사용하여 인덱스 사용을 확인합니다");
print("7. 커버드 쿼리(프로젝션이 인덱스와 일치)가 가장 효율적입니다");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 다음을 실행하세요:");
print("  db.orders.drop();");
