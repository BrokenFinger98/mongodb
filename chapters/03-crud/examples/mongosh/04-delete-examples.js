/**
 * 04-delete-examples.js
 *
 * 주제: Delete 작업 (deleteOne, deleteMany)
 * 학습 목표:
 * - deleteOne()으로 단일 문서 삭제
 * - deleteMany()로 여러 문서 삭제
 * - 삭제 작업의 안전성 함의 이해
 * - 안전한 삭제를 위한 모범 사례
 * - 소프트 삭제 패턴 vs 하드 삭제
 *
 * RDB 비교:
 * - deleteOne() ≈ DELETE FROM table WHERE ... LIMIT 1
 * - deleteMany() ≈ DELETE FROM table WHERE ...
 */

// ========================================
// 설정: 샘플 데이터 존재 확인
// ========================================

use learning;

if (db.products.countDocuments() === 0) {
    print("경고: 샘플 데이터가 없습니다. 먼저 01-insert-examples.js를 실행하세요.");
    quit();
}

print("\n=== Delete 예제 시작 ===\n");

// ========================================
// 예제 1: deleteOne() - 단일 문서
// ========================================

print("--- 예제 1: deleteOne() ---");

// 삭제할 테스트 제품 삽입
db.products.insertOne({
    name: "Test Product",
    price: 10000,
    category: "Test",
    stock: 0,
    createdAt: new Date()
});

print("삭제 전: " + db.products.countDocuments({ name: "Test Product" }));

// 단일 문서 삭제
const deleteResult1 = db.products.deleteOne({ name: "Test Product" });

print("삭제된 수: " + deleteResult1.deletedCount);
print("삭제 후: " + db.products.countDocuments({ name: "Test Product" }));

// deleteOne 반환값:
// {
//   acknowledged: true,
//   deletedCount: 1  // 일치하는 것이 없으면 0
// }

// RDB 비교:
// DELETE FROM products WHERE name = 'Test Product' LIMIT 1;

// ========================================
// 예제 2: deleteOne() - 일치하는 것 없음
// ========================================

print("\n--- 예제 2: deleteOne() 일치 없음 ---");

// 존재하지 않는 문서 삭제 시도
const deleteResult2 = db.products.deleteOne({ name: "NonExistent" });

print("삭제된 수: " + deleteResult2.deletedCount);  // 0
print("아무것도 찾지 못해도 오류가 발생하지 않습니다");

// 안전: deleteOne()은 찾지 못해도 오류를 발생시키지 않습니다

// ========================================
// 예제 3: deleteMany() - 여러 문서
// ========================================

print("\n--- 예제 3: deleteMany() ---");

// 테스트 제품 삽입
db.products.insertMany([
    { name: "Expired Product 1", price: 1000, stock: 0, expired: true },
    { name: "Expired Product 2", price: 2000, stock: 0, expired: true },
    { name: "Expired Product 3", price: 3000, stock: 0, expired: true }
]);

print("이전: " + db.products.countDocuments({ expired: true }));

// 만료된 모든 제품 삭제
const deleteResult3 = db.products.deleteMany({ expired: true });

print("삭제된 수: " + deleteResult3.deletedCount);
print("이후: " + db.products.countDocuments({ expired: true }));

// RDB 비교:
// DELETE FROM products WHERE expired = true;

// ========================================
// 예제 4: 복잡한 필터로 삭제
// ========================================

print("\n--- 예제 4: 복잡한 필터 ---");

// 테스트 데이터 삽입
db.products.insertMany([
    { name: "Out of Stock 1", price: 10000, stock: 0, category: "Test" },
    { name: "Out of Stock 2", price: 20000, stock: 0, category: "Test" },
    { name: "Low Stock", price: 30000, stock: 3, category: "Test" },
    { name: "In Stock", price: 40000, stock: 50, category: "Test" }
]);

// Test 카테고리의 재고 없는 제품 삭제
const deleteResult4 = db.products.deleteMany({
    category: "Test",
    stock: 0
});

print(deleteResult4.deletedCount + "개의 재고 없는 테스트 제품 삭제됨");
print("남은 테스트 제품: " + db.products.countDocuments({ category: "Test" }));

// RDB 비교:
// DELETE FROM products WHERE category = 'Test' AND stock = 0;

// ========================================
// 예제 5: 쿼리 연산자로 삭제
// ========================================

print("\n--- 예제 5: 쿼리 연산자로 삭제 ---");

// 테스트 주문 삽입
db.orders.insertMany([
    { orderNumber: "OLD-001", totalAmount: 10000, createdAt: new Date("2020-01-01"), status: "completed" },
    { orderNumber: "OLD-002", totalAmount: 20000, createdAt: new Date("2020-06-01"), status: "completed" },
    { orderNumber: "OLD-003", totalAmount: 30000, createdAt: new Date("2021-01-01"), status: "completed" },
    { orderNumber: "RECENT-001", totalAmount: 40000, createdAt: new Date(), status: "pending" }
]);

// 2021년 이전의 완료된 주문 삭제
const oldOrderCount = db.orders.countDocuments({
    createdAt: { $lt: new Date("2021-01-01") },
    status: "completed"
});

print("오래된 완료 주문: " + oldOrderCount);

const deleteResult5 = db.orders.deleteMany({
    createdAt: { $lt: new Date("2021-01-01") },
    status: "completed"
});

print("삭제됨: " + deleteResult5.deletedCount);

// RDB 비교:
// DELETE FROM orders
// WHERE created_at < '2021-01-01' AND status = 'completed';

// ========================================
// 예제 6: 위험 - deleteMany({})
// ========================================

print("\n--- 예제 6: 위험한 deleteMany({}) ---");

// 테스트 컬렉션 생성
db.tempCollection.insertMany([
    { item: "a" },
    { item: "b" },
    { item: "c" }
]);

print("임시 컬렉션 수: " + db.tempCollection.countDocuments());

// 경고: 빈 필터는 모든 문서 삭제
const deleteAll = db.tempCollection.deleteMany({});

print("모든 문서 삭제됨: " + deleteAll.deletedCount);
print("남은 것: " + db.tempCollection.countDocuments());

// RDB 비교:
// DELETE FROM temp_collection;  -- 모두 삭제!
// TRUNCATE TABLE temp_collection;  -- 더 빠르지만 비슷한 효과

// 안전 팁: 항상 필터를 사용하세요!
// 모범 사례: 먼저 find()로 필터 테스트

// ========================================
// 예제 7: 안전한 삭제 패턴
// ========================================

print("\n--- 예제 7: 안전한 삭제 패턴 ---");

// 1단계: 삭제될 항목 찾기 (드라이 런)
print("삭제될 문서:");
db.products.find({ category: "Test" }, { name: 1, _id: 0 }).forEach(function(p) {
    print("  - " + p.name);
});

// 2단계: 확인 요청 (실제 앱에서)
// const confirmed = confirm("이 제품들을 삭제하시겠습니까?");

// 3단계: 삭제 수행
const safeDelete = db.products.deleteMany({ category: "Test" });
print("\n삭제됨: " + safeDelete.deletedCount + "개 제품");

// 모범 사례:
// 1. 항상 먼저 find()로 필터 테스트
// 2. 단일 문서를 예상할 때는 deleteOne() 사용
// 3. deleteMany() 전에 재확인
// 4. 중요한 데이터는 소프트 삭제 고려
// 5. 캐스케이드 삭제에는 트랜잭션 사용
// 6. 대량 삭제 작업은 배치로 처리

// ========================================
// 예제 8: 소프트 삭제 패턴
// ========================================

print("\n--- 예제 8: 소프트 삭제 패턴 ---");

// 소프트 삭제: 제거 대신 삭제됨으로 표시
// 데이터 복구와 감사 추적 가능

// 테스트 제품 삽입
db.products.insertOne({
    name: "Important Product",
    price: 100000,
    category: "Important",
    stock: 10,
    deleted: false,
    createdAt: new Date()
});

// 소프트 삭제: 삭제 대신 업데이트
db.products.updateOne(
    { name: "Important Product" },
    {
        $set: {
            deleted: true,
            deletedAt: new Date(),
            deletedBy: "admin"
        }
    }
);

print("소프트 삭제된 제품:");
printjson(db.products.findOne({ name: "Important Product" }));

// 활성 제품 쿼리 (소프트 삭제된 것 제외)
print("\n활성 제품 수: " +
    db.products.countDocuments({ deleted: { $ne: true } }));

// 삭제된 제품 쿼리
print("삭제된 제품 수: " +
    db.products.countDocuments({ deleted: true }));

// 소프트 삭제된 제품 복원
db.products.updateOne(
    { name: "Important Product" },
    {
        $set: { deleted: false },
        $unset: { deletedAt: "", deletedBy: "" }
    }
);

print("제품 복원됨!");

// 보관 기간 후 소프트 삭제된 항목 하드 삭제
const retentionDate = new Date();
retentionDate.setDate(retentionDate.getDate() - 90);  // 90일 전

db.products.deleteMany({
    deleted: true,
    deletedAt: { $lt: retentionDate }
});

// 소프트 삭제 장점:
// - 데이터 복구 가능
// - 감사 추적 유지
// - 중요 데이터에 안전
//
// 소프트 삭제 단점:
// - 저장 공간 증가
// - 쿼리에서 삭제된 항목 필터링 필요
// - 고유 제약 조건에 삭제된 항목 포함

// ========================================
// 예제 9: 중첩 필드로 삭제
// ========================================

print("\n--- 예제 9: 중첩 필드로 삭제 ---");

// 테스트 주문 삽입
db.orders.insertMany([
    {
        orderNumber: "CANCEL-001",
        customer: { name: "김철수", email: "kim@test.com" },
        status: "cancelled",
        totalAmount: 10000
    },
    {
        orderNumber: "CANCEL-002",
        customer: { name: "이영희", email: "lee@test.com" },
        status: "cancelled",
        totalAmount: 20000
    }
]);

// 중첩 필드로 주문 삭제
const cancelledByKim = db.orders.deleteMany({
    "customer.name": "김철수",
    status: "cancelled"
});

print("김철수의 삭제된 주문: " + cancelledByKim.deletedCount);

// RDB 비교: JOIN 필요
// DELETE o FROM orders o
// JOIN customers c ON o.customer_id = c.id
// WHERE c.name = '김철수' AND o.status = 'cancelled';

// ========================================
// 예제 10: 배열에서 삭제
// ========================================

print("\n--- 예제 10: 배열 요소 삭제 ---");

// 참고: 배열 요소를 제거하려면 deleteOne/deleteMany가 아닌 $pull 사용
// deleteOne/deleteMany는 전체 문서를 제거합니다

// 잘못된 방법: 전체 제품 삭제
// db.products.deleteOne({ tags: "accessories" });

// 올바른 방법: $pull을 사용하여 배열 요소 제거
db.products.updateMany(
    {},
    { $pull: { tags: "accessories" } }
);

print("모든 제품에서 'accessories' 태그 제거됨");

// 배열이 비어있는 문서 삭제
db.products.deleteMany({ tags: { $size: 0 } });

print("태그가 없는 제품 삭제됨");

// RDB 비교:
// DELETE FROM product_tags WHERE tag = 'accessories';

// ========================================
// 예제 11: 캐스케이드 삭제 패턴
// ========================================

print("\n--- 예제 11: 캐스케이드 삭제 ---");

// MongoDB에는 외래 키 캐스케이드가 없습니다
// 관련 문서를 수동으로 삭제해야 합니다

// 테스트 데이터 삽입
const testCustomerId = new ObjectId();
db.customers.insertOne({
    _id: testCustomerId,
    name: "Test Customer",
    email: "test@example.com"
});

db.orders.insertMany([
    { customerId: testCustomerId, orderNumber: "TEST-001", totalAmount: 10000 },
    { customerId: testCustomerId, orderNumber: "TEST-002", totalAmount: 20000 }
]);

// 캐스케이드 삭제: 고객과 그들의 주문 삭제
const deletedOrders = db.orders.deleteMany({ customerId: testCustomerId });
const deletedCustomer = db.customers.deleteOne({ _id: testCustomerId });

print("삭제된 고객: " + deletedCustomer.deletedCount);
print("삭제된 주문: " + deletedOrders.deletedCount);

// 모범 사례: 캐스케이드 삭제에는 트랜잭션 사용
// session.startTransaction();
// try {
//   db.orders.deleteMany({ customerId: ... });
//   db.customers.deleteOne({ _id: ... });
//   session.commitTransaction();
// } catch (error) {
//   session.abortTransaction();
// }

// RDB 비교:
// DELETE FROM customers WHERE id = ... CASCADE;
// (FK 제약 조건을 통해 관련 주문 자동 삭제)

// ========================================
// 예제 12: 배치로 대량 삭제
// ========================================

print("\n--- 예제 12: 배치로 대량 삭제 ---");

// 많은 테스트 문서 삽입
const testDocs = [];
for (let i = 1; i <= 50; i++) {
    testDocs.push({ testId: i, batch: "cleanup" });
}
db.tempData.insertMany(testDocs);

// 배치로 삭제 (대규모 데이터셋에 안전)
const batchSize = 10;
let totalDeleted = 0;

while (true) {
    // 이 배치에서 삭제할 ID 찾기
    const idsToDelete = db.tempData
        .find({ batch: "cleanup" }, { _id: 1 })
        .limit(batchSize)
        .toArray()
        .map(doc => doc._id);

    if (idsToDelete.length === 0) break;

    // 이 배치 삭제
    const result = db.tempData.deleteMany({
        _id: { $in: idsToDelete }
    });

    totalDeleted += result.deletedCount;
    print("배치 삭제됨: " + result.deletedCount);
}

print("총 삭제됨: " + totalDeleted);

// 왜 배치 삭제?
// - 장시간 잠금 방지
// - 진행 상황 추적 가능
// - 작업 일시 중지/재개 가능
// - 메모리 압력 감소

// ========================================
// 예제 13: Delete vs Drop
// ========================================

print("\n--- 예제 13: Delete vs Drop ---");

// 테스트 컬렉션 생성
db.testCollection.insertMany([
    { item: "a" },
    { item: "b" },
    { item: "c" }
]);

// deleteMany({}) - 모든 문서 제거, 컬렉션과 인덱스 유지
db.testCollection.deleteMany({});
print("deleteMany 후: 컬렉션 존재 = " +
    db.getCollectionNames().includes("testCollection"));

// 데이터 복원
db.testCollection.insertMany([{ item: "a" }, { item: "b" }]);

// drop() - 컬렉션 전체 제거 (문서 + 인덱스 + 메타데이터)
db.testCollection.drop();
print("drop 후: 컬렉션 존재 = " +
    db.getCollectionNames().includes("testCollection"));

// 사용 사례:
// - deleteMany({}) - 데이터 지우기, 구조 유지 (프로덕션에서 드묾)
// - drop() - 전체 컬렉션 제거 (스키마 변경, 정리)

// RDB 비교:
// DELETE FROM table;       -- deleteMany({})
// DROP TABLE table;        -- drop()
// TRUNCATE TABLE table;    -- DELETE보다 빠름, 비슷한 효과

// ========================================
// 검증 및 정리
// ========================================

print("\n=== 정리 및 검증 ===");

// 테스트 데이터 정리
db.products.deleteMany({ category: { $in: ["Test", "Important"] } });
db.orders.deleteMany({ orderNumber: { $regex: /^(TEST|OLD|CANCEL|RECENT)/ } });
db.tempData.drop();
db.customers.deleteMany({ email: "test@example.com" });

print("테스트 데이터 정리됨");

// 최종 개수
print("\n=== 최종 통계 ===");
print("제품: " + db.products.countDocuments());
print("주문: " + db.orders.countDocuments());
print("사용자: " + db.users.countDocuments());

print("\n=== Delete 예제 완료 ===\n");

// ========================================
// 핵심 요약
// ========================================

/*
Delete 작업 요약:

메서드:
- deleteOne(filter): 첫 번째 일치 문서 삭제
- deleteMany(filter): 일치하는 모든 문서 삭제
- drop(): 전체 컬렉션 제거

안전 가이드라인:
1. 항상 먼저 find()로 필터 테스트
2. 단일 문서를 예상할 때는 deleteOne() 사용
3. deleteMany() 전에 재확인
4. 프로덕션에서 절대 deleteMany({}) 사용 금지 (빈 필터)
5. 중요한 데이터는 소프트 삭제 고려
6. 캐스케이드 삭제에는 트랜잭션 사용
7. 대량 삭제 작업은 배치로 처리

소프트 삭제 패턴:
- 제거 대신 삭제됨으로 표시
- 데이터 복구와 감사 추적 가능
- 쿼리에서 삭제된 항목 필터링: { deleted: { $ne: true } }
- 보관 기간 후 하드 삭제

Delete vs Drop:
- deleteMany({}): 모든 문서 제거, 컬렉션 유지
- drop(): 전체 컬렉션 제거 (더 빠름)

RDB vs MongoDB Delete:
┌──────────────────────┬───────────────────────┬────────────────────┐
│ 작업                 │ RDB                   │ MongoDB            │
├──────────────────────┼───────────────────────┼────────────────────┤
│ 하나 삭제            │ DELETE ... LIMIT 1    │ deleteOne()        │
│ 여러 개 삭제         │ DELETE ... WHERE ...  │ deleteMany()       │
│ 전체 삭제            │ DELETE FROM table     │ deleteMany({})     │
│ Truncate             │ TRUNCATE TABLE        │ deleteMany({})     │
│ 테이블 삭제          │ DROP TABLE            │ drop()             │
│ 캐스케이드 삭제      │ ON DELETE CASCADE     │ 수동/트랜잭션      │
│ 소프트 삭제          │ UPDATE SET deleted    │ $set: {deleted}    │
│ 배열 요소            │ DELETE FROM tags...   │ $pull              │
└──────────────────────┴───────────────────────┴────────────────────┘

Delete 반환값:
{
  acknowledged: true,
  deletedCount: 2  // 삭제된 문서 수
}

일반 패턴:

1. 안전한 삭제:
   const docs = db.collection.find(filter);
   // 문서 검토...
   db.collection.deleteMany(filter);

2. 소프트 삭제:
   db.collection.updateOne(filter, {
     $set: { deleted: true, deletedAt: new Date() }
   });

3. 캐스케이드 삭제:
   session.startTransaction();
   db.orders.deleteMany({ customerId: id });
   db.customers.deleteOne({ _id: id });
   session.commitTransaction();

4. 배치 삭제:
   while (db.collection.countDocuments(filter) > 0) {
     db.collection.deleteMany(filter).limit(1000);
   }

성능 고려사항:
- 삭제 작업은 잠금 획득
- 대규모 deleteMany()는 느릴 수 있음
- 대규모 데이터셋은 배치로 고려
- drop()이 deleteMany({})보다 빠름
- 인덱스가 삭제 성능에 영향

모범 사례:
✓ 삭제 전 find()로 필터 테스트
✓ 다중 컬렉션 삭제에는 트랜잭션 사용
✓ 중요 데이터에 소프트 삭제 구현
✓ 대량 삭제 작업 배치로 처리
✓ deletedCount 반환값 모니터링
✓ 데이터 보관 정책 설정

✗ 확인 없이 deleteMany({}) 사용 금지
✗ 필터 테스트 없이 삭제 금지
✗ 대규모 단일 배치 삭제 피하기
✗ 관련 문서 삭제 잊지 말기
*/
