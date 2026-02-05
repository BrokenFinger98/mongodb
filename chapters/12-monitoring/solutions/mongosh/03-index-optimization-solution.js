/**
 * Chapter 12: Monitoring and Performance Tuning
 * Solution 03: 불필요한 인덱스 찾아서 제거, 커버링 인덱스 만들기
 */

// ========================================
// Step 1: 테스트 데이터 및 인덱스 준비
// ========================================

print("========== 테스트 데이터 준비 ==========");

db.users.drop();

const cities = ["Seoul", "Busan", "Incheon", "Daegu", "Daejeon"];
const statuses = ["active", "inactive", "suspended"];

const users = Array.from({ length: 5000 }, (_, i) => ({
    userId: i + 1,
    email: `user${i + 1}@test.com`,
    name: `User ${i + 1}`,
    age: Math.floor(Math.random() * 63) + 18,
    city: cities[Math.floor(Math.random() * cities.length)],
    status: statuses[Math.floor(Math.random() * statuses.length)],
    createdAt: new Date(
        new Date("2023-01-01").getTime() +
        Math.random() * (new Date("2024-12-31").getTime() - new Date("2023-01-01").getTime())
    )
}));

db.users.insertMany(users);

print(`✅ ${db.users.countDocuments()} 명의 사용자 생성`);

// 6개의 인덱스 생성 (일부는 사용 안 될 예정)
db.users.createIndex({ email: 1 });                      // 1. 자주 사용
db.users.createIndex({ name: 1 });                        // 2. 거의 사용 안 함
db.users.createIndex({ age: 1 });                         // 3. 거의 사용 안 함
db.users.createIndex({ city: 1, status: 1 });            // 4. 자주 사용
db.users.createIndex({ status: 1, age: 1 });             // 5. 사용 안 함
db.users.createIndex({ email: 1, name: 1, status: 1 }); // 6. 커버링 인덱스용

print("✅ 6개의 인덱스 생성 완료");

// ========================================
// Step 2: 인덱스 사용 통계 조회 (초기 상태)
// ========================================

print("\n========== 인덱스 사용 통계 (초기) ==========");

print("모든 인덱스 통계:");
db.users.aggregate([{ $indexStats: {} }]).forEach(doc => {
    print(`  ${doc.name}: ${doc.accesses.ops} ops (since ${doc.accesses.since})`);
});

// ========================================
// Step 3: 여러 쿼리 실행하여 인덱스 사용 패턴 생성
// ========================================

print("\n========== 쿼리 실행 (인덱스 사용 패턴 생성) ==========");

// 1. email 검색 (100번) - email 인덱스 사용
print("Query 1: email 검색 100번...");
for (let i = 0; i < 100; i++) {
    const randomId = Math.floor(Math.random() * 5000) + 1;
    db.users.findOne({ email: `user${randomId}@test.com` });
}

// 2. city + status 검색 (50번) - city_status 인덱스 사용
print("Query 2: city + status 검색 50번...");
for (let i = 0; i < 50; i++) {
    db.users.find({
        city: cities[Math.floor(Math.random() * cities.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)]
    }).toArray();
}

// 3. email + name + status 조회 (30번) - 커버링 인덱스 테스트용
print("Query 3: email로 검색하고 name, status만 조회 30번...");
for (let i = 0; i < 30; i++) {
    const randomId = Math.floor(Math.random() * 5000) + 1;
    db.users.find(
        { email: `user${randomId}@test.com` },
        { _id: 0, email: 1, name: 1, status: 1 }
    ).toArray();
}

// 4. status 검색 몇 번 - status_age 인덱스는 거의 사용 안 됨
print("Query 4: status 검색 5번...");
for (let i = 0; i < 5; i++) {
    db.users.find({ status: "active" }).limit(10).toArray();
}

print("✅ 쿼리 실행 완료");

// ========================================
// Step 4: 인덱스 사용 통계 재조회 및 분석
// ========================================

print("\n========== 인덱스 사용 통계 (쿼리 실행 후) ==========");

print("인덱스 사용 통계 (사용 빈도 높은 순):");
db.users.aggregate([
    { $indexStats: {} },
    { $sort: { "accesses.ops": -1 } }
]).forEach(doc => {
    print(`  ${doc.name}: ${doc.accesses.ops} ops`);
});

print("\n사용 빈도가 낮은 인덱스 (10회 미만):");
db.users.aggregate([
    { $indexStats: {} },
    { $match: { "accesses.ops": { $lt: 10 } } }
]).forEach(doc => {
    print(`  ⚠️ ${doc.name}: ${doc.accesses.ops} ops → 제거 후보`);
});

// ========================================
// Step 5: 불필요한 인덱스 제거
// ========================================

print("\n========== 불필요한 인덱스 제거 ==========");

print("제거할 인덱스:");
print("1. name_1");
print("2. age_1");
print("3. status_1_age_1");

db.users.dropIndex("name_1");
print("✅ name_1 제거");

db.users.dropIndex("age_1");
print("✅ age_1 제거");

db.users.dropIndex("status_1_age_1");
print("✅ status_1_age_1 제거");

print("✅ 불필요한 인덱스 제거 완료");

print("\n남은 인덱스:");
db.users.getIndexes().forEach(index => {
    print(`  - ${index.name}: ${JSON.stringify(index.key)}`);
});

// ========================================
// Step 6: 커버링 인덱스 검증
// ========================================

print("\n========== 커버링 인덱스 검증 ==========");

print("커버링 인덱스 테스트:");
const coveringQuery = {
    email: "user100@test.com"
};
const coveringProjection = {
    _id: 0,
    email: 1,
    name: 1,
    status: 1
};

const explainResult = db.users.find(coveringQuery, coveringProjection)
    .explain("executionStats");

const execStats = explainResult.executionStats;
const inputStage = execStats.executionStages.inputStage || execStats.executionStages;

print("\n커버링 인덱스 지표:");
print(`  Stage: ${execStats.executionStages.stage}`);
print(`  Input Stage: ${inputStage.stage || "N/A"}`);
print(`  totalDocsExamined: ${execStats.totalDocsExamined}`);
print(`  totalKeysExamined: ${execStats.totalKeysExamined}`);
print(`  nReturned: ${execStats.nReturned}`);

if (execStats.totalDocsExamined === 0) {
    print("  ✅ 커버링 인덱스 성공! (문서 읽기 없음)");
} else {
    print("  ❌ 커버링 인덱스 미적용 (문서 읽기 발생)");
}

// ========================================
// Step 7: 커버링 인덱스 vs 일반 쿼리 비교
// ========================================

print("\n========== 커버링 인덱스 vs 일반 쿼리 비교 ==========");

// 1. 커버링 인덱스 쿼리 (_id 제외)
print("1. 커버링 인덱스 쿼리 (_id 제외):");
const coveringExplain = db.users.find(
    { email: "user100@test.com" },
    { _id: 0, email: 1, name: 1, status: 1 }
).explain("executionStats");

print(`  totalDocsExamined: ${coveringExplain.executionStats.totalDocsExamined}`);
print(`  totalKeysExamined: ${coveringExplain.executionStats.totalKeysExamined}`);

// 2. 일반 쿼리 (_id 포함)
print("\n2. 일반 쿼리 (_id 포함):");
const normalExplain = db.users.find(
    { email: "user100@test.com" },
    { email: 1, name: 1, status: 1 }
).explain("executionStats");

print(`  totalDocsExamined: ${normalExplain.executionStats.totalDocsExamined}`);
print(`  totalKeysExamined: ${normalExplain.executionStats.totalKeysExamined}`);

print("\n비교 결과:");
print(`커버링 인덱스: totalDocsExamined = ${coveringExplain.executionStats.totalDocsExamined}`);
print(`일반 쿼리: totalDocsExamined = ${normalExplain.executionStats.totalDocsExamined}`);
print("→ 커버링 인덱스는 문서를 읽지 않아 I/O가 없음!");

// ========================================
// Step 8: 인덱스 크기 확인
// ========================================

print("\n========== 인덱스 크기 확인 ==========");

const stats = db.users.stats();

print("인덱스별 크기:");
let totalIndexSize = 0;
for (const [name, size] of Object.entries(stats.indexSizes)) {
    print(`  ${name}: ${(size / 1024).toFixed(2)} KB`);
    totalIndexSize += size;
}

print(`\n전체 인덱스 크기: ${(totalIndexSize / 1024).toFixed(2)} KB`);
print(`데이터 크기: ${(stats.size / 1024).toFixed(2)} KB`);
print(`인덱스/데이터 비율: ${(totalIndexSize / stats.size * 100).toFixed(2)}%`);

print("\n========== 문제 완료 ==========");
print("✅ $indexStats로 인덱스 사용 통계 조회");
print("✅ 사용하지 않는 인덱스 식별 및 제거");
print("✅ 커버링 인덱스로 totalDocsExamined = 0 달성");
print("✅ 커버링 인덱스와 일반 쿼리 차이 확인");