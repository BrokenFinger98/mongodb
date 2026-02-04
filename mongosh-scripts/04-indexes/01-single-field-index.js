/**
 * Chapter 05: Indexes - Single Field Index
 *
 * 학습 목표:
 * - Collection Scan과 Index Scan의 성능 차이 이해하기
 * - 단일 필드 인덱스 생성하기
 * - explain()을 사용하여 쿼리 성능 분석하기
 */

// 학습용 데이터베이스로 전환
use learningdb;

print("\n=== 1. Collection Scan (인덱스 없이) ===");

// 깨끗한 테스트를 위해 컬렉션 삭제 후 재생성
db.users.drop();

// 10만 명의 샘플 사용자 삽입
print("10만 명의 사용자 삽입 중...");
const users = [];
const cities = ["서울", "부산", "대구", "인천", "광주"];
const statuses = ["active", "inactive", "pending"];

for (let i = 1; i <= 100000; i++) {
  users.push({
    userId: `user${i}`,
    email: `user${i}@test.com`,
    name: `User ${i}`,
    age: 20 + (i % 50),
    city: cities[i % cities.length],
    status: statuses[i % statuses.length],
    balance: Math.floor(Math.random() * 1000000),
    createdAt: new Date(2024, 0, 1 + (i % 365))
  });

  if (users.length === 10000) {
    db.users.insertMany(users);
    users.length = 0;
  }
}
if (users.length > 0) {
  db.users.insertMany(users);
}

print("삽입 완료!");
print(`전체 사용자 수: ${db.users.countDocuments()}`);

// 기존 인덱스 확인 (_id만 존재)
print("\n=== 현재 인덱스 목록 ===");
printjson(db.users.getIndexes());

// 인덱스 없이 쿼리 실행
print("\n=== 인덱스 없이 쿼리 실행 (Collection Scan) ===");
const explainWithoutIndex = db.users.find({ email: "user50000@test.com" }).explain("executionStats");

print(`단계: ${explainWithoutIndex.executionStats.executionStages.stage}`);
print(`실행 시간: ${explainWithoutIndex.executionStats.executionTimeMillis}ms`);
print(`검사한 문서 수: ${explainWithoutIndex.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainWithoutIndex.executionStats.nReturned}`);

// 핵심 포인트: COLLSCAN은 모든 문서를 검사합니다


print("\n=== 2. 단일 필드 인덱스 생성 ===");

// email 필드에 인덱스 생성
db.users.createIndex({ email: 1 }, { name: "email_1" });

print("인덱스 생성 완료!");
printjson(db.users.getIndexes());


print("\n=== 3. 인덱스를 사용한 쿼리 (Index Scan) ===");

const explainWithIndex = db.users.find({ email: "user50000@test.com" }).explain("executionStats");

print(`단계: ${explainWithIndex.executionStats.executionStages.stage}`);
print(`사용된 인덱스: ${explainWithIndex.executionStats.executionStages.inputStage.indexName}`);
print(`실행 시간: ${explainWithIndex.executionStats.executionTimeMillis}ms`);
print(`검사한 인덱스 키 수: ${explainWithIndex.executionStats.totalKeysExamined}`);
print(`검사한 문서 수: ${explainWithIndex.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainWithIndex.executionStats.nReturned}`);

// 핵심 포인트: IXSCAN (Index Scan)은 일치하는 문서만 검사합니다


print("\n=== 4. 성능 비교 ===");

const timeBefore = explainWithoutIndex.executionStats.executionTimeMillis;
const timeAfter = explainWithIndex.executionStats.executionTimeMillis;
const improvement = timeBefore > 0 ? ((timeBefore - timeAfter) / timeBefore * 100).toFixed(2) : 0;

print(`인덱스 없이: ${timeBefore}ms (${explainWithoutIndex.executionStats.totalDocsExamined}개 문서 검사)`);
print(`인덱스 사용: ${timeAfter}ms (${explainWithIndex.executionStats.totalDocsExamined}개 문서 검사)`);
print(`성능 향상:   ${improvement}% 더 빠름`);


print("\n=== 5. 인덱스 방향 (오름차순 vs 내림차순) ===");

// 단일 필드 인덱스의 경우 방향은 크게 중요하지 않습니다
// MongoDB는 인덱스를 양방향으로 순회할 수 있습니다

db.users.createIndex({ age: 1 }, { name: "age_asc" });    // 오름차순
db.users.createIndex({ balance: -1 }, { name: "balance_desc" });  // 내림차순

// 두 쿼리 모두 인덱스를 효율적으로 사용할 수 있습니다
print("\n오름차순 인덱스로 오름차순 정렬:");
printjson(
  db.users.find({ age: { $gte: 30 } }).sort({ age: 1 }).limit(5)
    .explain("executionStats").executionStats.executionStages.stage
);

print("\n오름차순 인덱스로 내림차순 정렬:");
printjson(
  db.users.find({ age: { $gte: 30 } }).sort({ age: -1 }).limit(5)
    .explain("executionStats").executionStats.executionStages.stage
);


print("\n=== 6. 중첩 필드 인덱스 ===");

// 중첩 필드가 있는 문서 삽입
db.profiles.drop();
db.profiles.insertMany([
  { userId: "user1", address: { city: "서울", district: "강남구", zipcode: "12345" }, verified: true },
  { userId: "user2", address: { city: "부산", district: "해운대구", zipcode: "23456" }, verified: false },
  { userId: "user3", address: { city: "서울", district: "서초구", zipcode: "34567" }, verified: true },
  { userId: "user4", address: { city: "서울", district: "강남구", zipcode: "45678" }, verified: true }
]);

// 중첩 필드에 인덱스 생성
db.profiles.createIndex({ "address.city": 1 }, { name: "address_city_1" });

print("\n중첩 필드 쿼리:");
const nestedQuery = db.profiles.find({ "address.city": "서울" }).explain("executionStats");
print(`단계: ${nestedQuery.executionStats.executionStages.stage}`);
print(`검사한 문서 수: ${nestedQuery.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${nestedQuery.executionStats.nReturned}`);


print("\n=== 7. 배열 필드 인덱스 (Multikey Index 미리보기) ===");

db.products.drop();
db.products.insertMany([
  { name: "Product A", tags: ["electronics", "computer", "laptop"], price: 1500000 },
  { name: "Product B", tags: ["electronics", "phone", "mobile"], price: 800000 },
  { name: "Product C", tags: ["book", "education"], price: 25000 },
  { name: "Product D", tags: ["electronics", "tablet"], price: 500000 }
]);

// 배열 필드에 인덱스 생성 (자동으로 Multikey Index가 됨)
db.products.createIndex({ tags: 1 });

print("\n배열 필드 쿼리:");
const arrayQuery = db.products.find({ tags: "electronics" }).explain("executionStats");
print(`단계: ${arrayQuery.executionStats.executionStages.stage}`);
print(`Multikey 여부: ${arrayQuery.executionStats.executionStages.inputStage.isMultiKey}`);
print(`반환된 문서 수: ${arrayQuery.executionStats.nReturned}`);


print("\n=== 8. 인덱스 관리 명령어 ===");

// 모든 인덱스 목록 조회
print("\nusers 컬렉션의 모든 인덱스:");
db.users.getIndexes().forEach(idx => {
  print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

// 인덱스 통계 조회
print("\n인덱스 크기:");
printjson(db.users.stats().indexSizes);

// 특정 인덱스 삭제
db.users.dropIndex("age_asc");
print("\n'age_asc' 인덱스 삭제됨");

// 인덱스 삭제 확인
print("\n남은 인덱스 목록:");
db.users.getIndexes().forEach(idx => {
  print(`  - ${idx.name}`);
});


print("\n=== 요약 ===");
print("1. 단일 필드 인덱스는 쿼리 성능을 극적으로 향상시킵니다");
print("2. Collection Scan (COLLSCAN)은 모든 문서를 검사합니다");
print("3. Index Scan (IXSCAN)은 일치하는 문서만 검사합니다");
print("4. explain('executionStats')를 사용하여 쿼리 성능을 분석합니다");
print("5. 단일 필드의 경우 인덱스 방향(1 또는 -1)은 중요하지 않습니다");
print("6. 점 표기법을 사용하여 중첩 필드에 인덱스를 생성할 수 있습니다");
print("7. 배열 필드의 인덱스는 자동으로 Multikey Index가 됩니다");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 다음을 실행하세요:");
print("  db.users.drop();");
print("  db.profiles.drop();");
print("  db.products.drop();");
