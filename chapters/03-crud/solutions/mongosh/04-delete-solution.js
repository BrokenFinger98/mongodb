// ============================================
// 챕터 03 - 해답 4: delete 연습
// ============================================

// 데이터베이스 선택
use('ecommerce');

// ============================================
// 사전 준비: 현재 상품 개수 확인
// ============================================
print("현재 상품 개수:", db.products.countDocuments(), "개\n");


// ============================================
// 해답 1: deleteOne으로 단일 문서 삭제
// ============================================

print("=== 해답 1: '웹캠' 삭제 ===");

// 삭제 전 확인
const beforeDelete = db.products.findOne({ name: "웹캠" });
if (beforeDelete) {
  print(`삭제 전: ${beforeDelete.name} - ${beforeDelete.price}원`);
} else {
  print("웹캠 상품이 없습니다. (이전 문제를 먼저 수행하세요)");
}

// 삭제 실행
const result1 = db.products.deleteOne({ name: "웹캠" });
print(`삭제된 문서: ${result1.deletedCount}개`);

// 삭제 후 확인
const afterDelete = db.products.findOne({ name: "웹캠" });
print(`삭제 후: ${afterDelete || "null (삭제됨)"}\n`);


// ============================================
// 해답 2: 조건부 삭제
// ============================================

print("=== 해답 2: stock이 0인 상품 모두 삭제 ===");

// 삭제 전 확인
print("삭제 전 재고 0인 상품:");
db.products.find({ stock: 0 }).forEach(doc => {
  print(`  - ${doc.name}`);
});

// 삭제 실행
const result2 = db.products.deleteMany({ stock: 0 });
print(`삭제된 문서: ${result2.deletedCount}개`);

// 삭제 후 확인
print("삭제 후 재고 0인 상품:", db.products.find({ stock: 0 }).toArray().length, "개\n");


// ============================================
// 해답 3: 복합 조건으로 삭제
// ============================================

print("=== 해답 3: electronics & active=false 삭제 ===");

// 테스트용 상품 추가
db.products.insertMany([
  { name: "구형 마우스", price: 5000, category: "electronics", stock: 3, active: false, tags: ["old"] },
  { name: "구형 키보드", price: 8000, category: "electronics", stock: 2, active: false, tags: ["old"] },
  { name: "낡은 케이블", price: 1000, category: "electronics", stock: 1, active: false, tags: ["old"] }
]);

// 삭제 전 확인
print("삭제 전:");
db.products.find({ category: "electronics", active: false }).forEach(doc => {
  print(`  - ${doc.name}`);
});

// 삭제 실행
const result3 = db.products.deleteMany({
  category: "electronics",
  active: false
});
print(`삭제된 문서: ${result3.deletedCount}개`);

// 삭제 후 확인
print("삭제 후:", db.products.find({ category: "electronics", active: false }).toArray().length, "개\n");


// ============================================
// 해답 4: Soft Delete 구현하기
// ============================================

print("=== 해답 4: Soft Delete ===");

// 테스트용 상품 추가
db.products.insertOne({
  name: "테스트 상품",
  price: 10000,
  category: "test",
  stock: 10,
  active: true,
  deleted: false
});

// Soft Delete 실행
const result4 = db.products.updateOne(
  { name: "테스트 상품" },
  {
    $set: {
      deleted: true,
      deletedAt: new Date()
    }
  }
);

print(`수정된 문서: ${result4.modifiedCount}개`);

// 결과 확인
const softDeleted = db.products.findOne({ name: "테스트 상품" });
print(`deleted: ${softDeleted.deleted}`);
print(`deletedAt: ${softDeleted.deletedAt}\n`);


// ============================================
// 해답 5: Soft Delete된 상품 제외하고 조회
// ============================================

print("=== 해답 5: active 상품만 조회 (soft deleted 제외) ===");

// 방법 1: deleted가 false이거나 존재하지 않는 경우
print("활성 상품 목록:");
db.products.find({
  $or: [
    { deleted: false },
    { deleted: { $exists: false } }
  ]
}).forEach(doc => {
  print(`  - ${doc.name}`);
});

// 방법 2 (더 간단): deleted가 true가 아닌 경우
print("\n또는 더 간단하게:");
db.products.find({
  deleted: { $ne: true }
}).forEach(doc => {
  print(`  - ${doc.name}`);
});
print("");


// ============================================
// 해답 6: Soft Delete된 상품만 조회
// ============================================

print("=== 해답 6: 휴지통 (soft deleted 상품만) ===");
db.products.find({ deleted: true }).forEach(doc => {
  print(`  - ${doc.name} (삭제일: ${doc.deletedAt})`);
});
print("");


// ============================================
// 해답 7: Soft Delete 복구하기
// ============================================

print("=== 해답 7: Soft Delete 복구 ===");

const result7 = db.products.updateOne(
  { name: "테스트 상품" },
  {
    $set: { deleted: false },
    $unset: { deletedAt: "" }
  }
);

print(`수정된 문서: ${result7.modifiedCount}개`);

// 결과 확인
const recovered = db.products.findOne({ name: "테스트 상품" });
print(`deleted: ${recovered.deleted}`);
print(`deletedAt: ${recovered.deletedAt || "없음 (제거됨)"}\n`);


// ============================================
// 해답 8: 영구 삭제 (Hard Delete)
// ============================================

print("=== 해답 8: 30일 지난 soft deleted 상품 영구 삭제 ===");

// 테스트 데이터 추가
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 31);

db.products.insertMany([
  {
    name: "오래된 삭제 상품1",
    price: 10000,
    category: "test",
    stock: 0,
    deleted: true,
    deletedAt: thirtyDaysAgo
  },
  {
    name: "오래된 삭제 상품2",
    price: 20000,
    category: "test",
    stock: 0,
    deleted: true,
    deletedAt: thirtyDaysAgo
  },
  {
    name: "최근 삭제 상품",
    price: 30000,
    category: "test",
    stock: 0,
    deleted: true,
    deletedAt: new Date()
  }
]);

// 30일 기준 날짜 계산
const cutoffDate = new Date();
cutoffDate.setDate(cutoffDate.getDate() - 30);

print(`기준 날짜: ${cutoffDate}`);

// 삭제 전 확인
print("\n삭제 전 soft deleted 상품:");
db.products.find({ deleted: true }).forEach(doc => {
  print(`  - ${doc.name} (삭제일: ${doc.deletedAt})`);
});

// 30일 지난 상품 영구 삭제
const result8 = db.products.deleteMany({
  deleted: true,
  deletedAt: { $lt: cutoffDate }
});

print(`\n영구 삭제된 문서: ${result8.deletedCount}개`);

// 삭제 후 확인
print("\n삭제 후 soft deleted 상품:");
db.products.find({ deleted: true }).forEach(doc => {
  print(`  - ${doc.name} (삭제일: ${doc.deletedAt})`);
});
print("");


// ============================================
// 해답 9: 테스트 데이터 정리
// ============================================

print("=== 해답 9: 테스트 데이터 정리 ===");

const result9 = db.products.deleteMany({ category: "test" });
print(`정리된 테스트 상품: ${result9.deletedCount}개\n`);

// 정리 확인
const remaining = db.products.find({ category: "test" }).toArray();
print(`남은 테스트 상품: ${remaining.length}개\n`);


// ============================================
// 해답 10: 최종 상품 개수 확인
// ============================================

print("=== 해답 10: 최종 통계 ===");

const finalCount = db.products.countDocuments();
print(`최종 상품 개수: ${finalCount}개\n`);

print("카테고리별 상품 개수:");
db.products.aggregate([
  { $group: { _id: "$category", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
]).forEach(doc => {
  print(`  - ${doc._id}: ${doc.count}개`);
});
print("");


// ============================================
// 📚 학습 정리
// ============================================
print("=".repeat(50));
print("📚 학습한 내용 정리");
print("=".repeat(50));

print("\n1. deleteOne:");
print("   - 조건에 맞는 첫 번째 문서만 삭제");
print("   - 문법: db.collection.deleteOne(필터)");
print("   - 반환값: { deletedCount: 숫자 }");

print("\n2. deleteMany:");
print("   - 조건에 맞는 모든 문서 삭제");
print("   - 조건 없이 사용하면 전체 삭제 (주의!)");
print("   - db.collection.deleteMany({}) // 전체 삭제");

print("\n3. Hard Delete vs Soft Delete:");
print("\n   Hard Delete (물리 삭제):");
print("   - 실제로 데이터를 삭제");
print("   - 복구 불가능");
print("   - 디스크 공간 절약");
print("   - 사용 예: 로그 데이터, 임시 데이터");

print("\n   Soft Delete (논리 삭제):");
print("   - deleted 플래그만 설정");
print("   - 복구 가능");
print("   - 감사 추적 가능");
print("   - 사용 예: 사용자 데이터, 주문 데이터");

print("\n4. Soft Delete 구현 패턴:");
print("   삭제:");
print("   updateOne({ _id }, {");
print("     $set: { deleted: true, deletedAt: new Date() }");
print("   })");

print("\n   조회 (active만):");
print("   find({ deleted: { $ne: true } })");

print("\n   복구:");
print("   updateOne({ _id }, {");
print("     $set: { deleted: false },");
print("     $unset: { deletedAt: '' }");
print("   })");

print("\n5. TTL 인덱스 (자동 삭제):");
print("   - Time To Live 인덱스");
print("   - 특정 시간 후 자동 삭제");
print("   - 로그, 세션, 임시 데이터에 유용");
print("\n   예시:");
print("   db.collection.createIndex(");
print("     { createdAt: 1 },");
print("     { expireAfterSeconds: 86400 } // 24시간");
print("   )");

print("\n6. 삭제 전 주의사항:");
print("   ✅ 삭제 조건 확인 (find로 먼저 확인)");
print("   ✅ 백업 여부 확인");
print("   ✅ 연관 데이터 처리 (외래 키 역할 필드)");
print("   ✅ 트랜잭션 필요 여부");
print("   ✅ 삭제 권한 확인");

print("\n7. 실무 활용:");
print("   - 사용자 계정: Soft Delete (복구 가능)");
print("   - 주문/결제: Soft Delete (감사 필요)");
print("   - 로그: Hard Delete 또는 TTL");
print("   - 세션: TTL 인덱스");
print("   - 임시 파일: Hard Delete");
print("   - 휴지통 기능: Soft Delete + 30일 후 Hard Delete");

print("\n8. 성능 고려사항:");
print("   - Soft Delete 시 인덱스에 deleted 필드 포함");
print("   - 예: { category: 1, deleted: 1 }");
print("   - 대량 삭제는 deleteMany보다 drop + 재생성이 빠를 수 있음");
print("   - 정기적인 Hard Delete로 디스크 공간 관리");
