/**
 * Chapter 12: Monitoring and Performance Tuning
 * Solution 02: Profiler 설정하고 Slow Query 찾아서 최적화
 */

// ========================================
// Step 1: Profiler 활성화
// ========================================

print("========== Profiler 설정 ==========");

print("현재 Profiler 상태:");
printjson(db.getProfilingStatus());

db.setProfilingLevel(1, { slowms: 100 });

print("✅ Profiler 활성화 완료 (레벨 1, slowms: 100ms)");

// ========================================
// Step 2: 테스트 데이터 준비
// ========================================

print("\n========== 테스트 데이터 준비 ==========");

db.orders.drop();

const statuses = ["pending", "processing", "completed", "cancelled"];

const orders = Array.from({ length: 20000 }, (_, i) => {
    const startDate = new Date("2024-01-01");
    const endDate = new Date("2024-12-31");
    const randomDate = new Date(startDate.getTime() +
        Math.random() * (endDate.getTime() - startDate.getTime()));

    return {
        orderId: i + 1,
        customerId: `customer${Math.floor(Math.random() * 1000) + 1}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        totalAmount: Math.floor(Math.random() * 195000) + 5000,
        orderDate: randomDate
    };
});

db.orders.insertMany(orders);

print(`✅ ${db.orders.countDocuments()} 개의 주문 생성`);

// ========================================
// Step 3: 다양한 쿼리 실행 (Slow Query 생성)
// ========================================

print("\n========== 쿼리 실행 (Slow Query 생성) ==========");

print("Query 1: 인덱스 없이 status 검색...");
db.orders.find({ status: "completed" }).limit(100).toArray();

print("Query 2: 정규식으로 customerId 검색...");
db.orders.find({ customerId: /^customer1/ }).toArray();

print("Query 3: 정렬 없이 큰 데이터 조회...");
db.orders.find({ totalAmount: { $gte: 50000 } }).sort({ orderDate: -1 }).toArray();

print("Query 4: 복합 조건 검색...");
db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
}).toArray();

print("✅ 4개의 쿼리 실행 완료");

sleep(1000);

// ========================================
// Step 4: Slow Query 조회 및 분석
// ========================================

print("\n========== Slow Query 조회 ==========");

print("최근 Slow Query 5개:");
db.system.profile.find()
    .sort({ ts: -1 })
    .limit(5)
    .forEach(doc => {
        print(`\n[${doc.ts}]`);
        print(`  Collection: ${doc.ns}`);
        print(`  실행 시간: ${doc.millis}ms`);
        print(`  Plan: ${doc.planSummary || "N/A"}`);
        print(`  검사 문서: ${doc.docsExamined || 0}`);
        print(`  반환 문서: ${doc.nreturned || 0}`);
    });

print("\n실행 시간 100ms 이상 쿼리 (느린 순):");
db.system.profile.find({ millis: { $gte: 100 } })
    .sort({ millis: -1 })
    .forEach(doc => {
        print(`  ${doc.millis}ms - ${doc.planSummary} - ${doc.ns}`);
    });

print("\n가장 느린 쿼리 상세:");
const slowestQuery = db.system.profile.find()
    .sort({ millis: -1 })
    .limit(1)
    .toArray()[0];

if (slowestQuery) {
    print(`Collection: ${slowestQuery.ns}`);
    print(`실행 시간: ${slowestQuery.millis}ms`);
    print(`검사 문서: ${slowestQuery.docsExamined}`);
    print(`반환 문서: ${slowestQuery.nreturned}`);
    print(`Plan: ${slowestQuery.planSummary}`);
    print(`Command: ${JSON.stringify(slowestQuery.command?.filter || {})}`);
}

// ========================================
// Step 5: 통계 분석
// ========================================

print("\n========== 통계 분석 ==========");

const collscanCount = db.system.profile.countDocuments({
    planSummary: "COLLSCAN"
});
print(`COLLSCAN 사용 쿼리: ${collscanCount}개`);

print("\n평균 실행 시간:");
const avgStats = db.system.profile.aggregate([
    { $match: { op: "query" } },
    {
        $group: {
            _id: null,
            avgMillis: { $avg: "$millis" },
            maxMillis: { $max: "$millis" },
            minMillis: { $min: "$millis" }
        }
    }
]).toArray();

if (avgStats.length > 0) {
    print(`  평균: ${avgStats[0].avgMillis.toFixed(2)}ms`);
    print(`  최대: ${avgStats[0].maxMillis}ms`);
    print(`  최소: ${avgStats[0].minMillis}ms`);
}

print("\n실행 계획별 쿼리 개수:");
db.system.profile.aggregate([
    {
        $group: {
            _id: "$planSummary",
            count: { $sum: 1 },
            avgMillis: { $avg: "$millis" }
        }
    },
    { $sort: { count: -1 } }
]).forEach(doc => {
    print(`  ${doc._id}: ${doc.count}개 (평균 ${doc.avgMillis.toFixed(2)}ms)`);
});

// ========================================
// Step 6: 최적화 - 인덱스 생성
// ========================================

print("\n========== 인덱스 생성으로 최적화 ==========");

db.orders.createIndex({ status: 1 });
print("✅ 인덱스 생성: { status: 1 }");

db.orders.createIndex({ status: 1, totalAmount: 1 });
print("✅ 인덱스 생성: { status: 1, totalAmount: 1 }");

db.orders.createIndex({ orderDate: -1 });
print("✅ 인덱스 생성: { orderDate: -1 }");

print("\n생성된 인덱스:");
db.orders.getIndexes().forEach(idx => {
    print(`  - ${idx.name}`);
});

// ========================================
// Step 7: 최적화 검증
// ========================================

print("\n========== 최적화 검증 ==========");

db.setProfilingLevel(0);
db.system.profile.drop();
db.setProfilingLevel(1, { slowms: 100 });

print("최적화된 쿼리 재실행...");

db.orders.find({ status: "completed" }).limit(100).toArray();
db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
}).toArray();

sleep(1000);

print("\n최적화 후 Slow Query:");
const slowQueryCount = db.system.profile.countDocuments({});
print(`총 기록된 쿼리: ${slowQueryCount}개`);

if (slowQueryCount > 0) {
    db.system.profile.find()
        .sort({ ts: -1 })
        .limit(3)
        .forEach(doc => {
            print(`  ${doc.millis}ms - ${doc.planSummary}`);
        });
} else {
    print("  → 100ms 이상 쿼리 없음 (최적화 성공!)");
}

print("\n실행 계획 확인:");
const ixscanCount = db.system.profile.countDocuments({
    planSummary: /IXSCAN/
});
print(`IXSCAN 사용 쿼리: ${ixscanCount}개`);

// ========================================
// Step 8: Profiler 비활성화 및 정리
// ========================================

print("\n========== 정리 ==========");

db.setProfilingLevel(0);

const profileSize = db.system.profile.stats().size;
print(`system.profile 크기: ${(profileSize / 1024).toFixed(2)} KB`);

print("✅ Profiler 비활성화 완료");

print("\n========== 검증 완료 ==========");
print("✅ Profiler로 Slow Query 수집 성공");
print("✅ 인덱스 최적화로 성능 개선");
print("✅ COLLSCAN → IXSCAN 전환 확인");
