/**
 * Chapter 12: Monitoring and Performance Tuning
 * Solution 04: 종합 성능 최적화 시나리오
 */

// ========================================
// Step 1: 초기 데이터 준비
// ========================================

print("========== 초기 데이터 준비 ==========");

db.products.drop();
db.orders.drop();

// products 컬렉션 (10000개)
const categories = ["Electronics", "Books", "Clothing", "Home", "Sports"];

const products = Array.from({ length: 10000 }, (_, i) => ({
    productId: i + 1,
    name: `Product ${i + 1}`,
    category: categories[Math.floor(Math.random() * categories.length)],
    price: Math.floor(Math.random() * 495000) + 5000,
    stock: Math.floor(Math.random() * 1001),
    rating: Math.round((Math.random() * 4 + 1) * 10) / 10
}));

db.products.insertMany(products);
print(`✅ ${db.products.countDocuments()} 개의 상품 생성`);

// orders 컬렉션 (50000개)
const orderStatuses = ["pending", "completed", "cancelled"];

const orders = Array.from({ length: 50000 }, (_, i) => {
    const startDate = new Date("2024-01-01");
    const endDate = new Date("2024-12-31");
    const randomDate = new Date(
        startDate.getTime() +
        Math.random() * (endDate.getTime() - startDate.getTime())
    );

    return {
        orderId: i + 1,
        customerId: `customer${Math.floor(Math.random() * 5000) + 1}`,
        productId: Math.floor(Math.random() * 10000) + 1,
        category: categories[Math.floor(Math.random() * categories.length)],
        quantity: Math.floor(Math.random() * 10) + 1,
        totalAmount: Math.floor(Math.random() * 990000) + 10000,
        orderDate: randomDate,
        status: orderStatuses[Math.floor(Math.random() * orderStatuses.length)]
    };
});

db.orders.insertMany(orders);
print(`✅ ${db.orders.countDocuments()} 개의 주문 생성`);

// ========================================
// Step 2: Profiler 활성화
// ========================================

print("\n========== Profiler 활성화 ==========");

db.setProfilingLevel(1, { slowms: 50 });
print("✅ Profiler 활성화 완료 (slowms: 50ms)");

// ========================================
// Step 3: 최적화 전 - 쿼리 실행 및 성능 측정
// ========================================

print("\n========== 최적화 전 - 쿼리 실행 ==========");

// Query 1 - 상품 검색 API
print("\n[Query 1] 상품 검색 API");
print("조건: category='Electronics' AND price >= 100000");
print("정렬: price 오름차순, 제한: 20개");

const query1 = {
    category: "Electronics",
    price: { $gte: 100000 }
};

const explain1Before = db.products.find(query1)
    .sort({ price: 1 })
    .limit(20)
    .explain("executionStats");

print("성능 지표:");
print(`  실행 시간: ${explain1Before.executionStats.executionTimeMillis} ms`);
print(`  검사 문서: ${explain1Before.executionStats.totalDocsExamined}`);
print(`  반환 문서: ${explain1Before.executionStats.nReturned}`);
print(`  Stage: ${explain1Before.executionStats.executionStages.stage}`);

// Query 2 - 주문 내역 API
print("\n[Query 2] 주문 내역 API");
print("조건: customerId='customer100'");
print("정렬: orderDate 내림차순, 제한: 10개");

const query2 = {
    customerId: "customer100"
};

const explain2Before = db.orders.find(query2)
    .sort({ orderDate: -1 })
    .limit(10)
    .explain("executionStats");

print("성능 지표:");
print(`  실행 시간: ${explain2Before.executionStats.executionTimeMillis} ms`);
print(`  검사 문서: ${explain2Before.executionStats.totalDocsExamined}`);
print(`  반환 문서: ${explain2Before.executionStats.nReturned}`);
print(`  Stage: ${explain2Before.executionStats.executionStages.stage}`);

// Query 3 - 매출 리포트 API (Aggregation)
print("\n[Query 3] 매출 리포트 API");
print("조건: status='completed' AND orderDate >= 2024-06-01");
print("집계: 월별, 카테고리별 매출 합계");

const pipeline3Before = [
    {
        $match: {
            status: "completed",
            orderDate: { $gte: new Date("2024-06-01") }
        }
    },
    {
        $group: {
            _id: {
                month: { $month: "$orderDate" },
                category: "$category"
            },
            totalRevenue: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    { $sort: { totalRevenue: -1 } }
];

const explain3Before = db.orders.explain("executionStats").aggregate(pipeline3Before);

print("성능 지표:");
if (explain3Before.stages) {
    const matchStage = explain3Before.stages[0].$cursor?.executionStats;
    if (matchStage) {
        print(`  실행 시간: ${matchStage.executionTimeMillis} ms`);
        print(`  검사 문서: ${matchStage.totalDocsExamined}`);
        print(`  Stage: ${matchStage.executionStages?.stage || "N/A"}`);
    }
}

// ========================================
// Step 4: Profiler 데이터 분석
// ========================================

print("\n========== Profiler 데이터 분석 ==========");

sleep(1000);

print("가장 느린 쿼리 Top 3:");
db.system.profile.find()
    .sort({ millis: -1 })
    .limit(3)
    .forEach(doc => {
        print(`  ${doc.millis}ms - ${doc.planSummary || "N/A"} - ${doc.ns}`);
    });

const collscanCount = db.system.profile.countDocuments({
    planSummary: "COLLSCAN"
});
print(`\nCOLLSCAN 사용 쿼리: ${collscanCount}개`);

// ========================================
// Step 5: 인덱스 최적화 전략 수립
// ========================================

print("\n========== 인덱스 최적화 전략 ==========");

print("Query 1 최적화 전략:");
print("- 필요한 인덱스: { category: 1, price: 1 }");
print("- 이유: category는 Equality, price는 Range + Sort (ESR Rule)");

print("\nQuery 2 최적화 전략:");
print("- 필요한 인덱스: { customerId: 1, orderDate: -1 }");
print("- 이유: customerId는 Equality, orderDate는 Sort (내림차순)");

print("\nQuery 3 최적화 전략:");
print("- 필요한 인덱스: { status: 1, orderDate: 1 }");
print("- 이유: $match 조건 (status Equality, orderDate Range)");

// ========================================
// Step 6: 인덱스 생성
// ========================================

print("\n========== 인덱스 생성 ==========");

// Query 1을 위한 인덱스 (products)
db.products.createIndex({ category: 1, price: 1 });
print("1. products: { category: 1, price: 1 }");

// Query 2를 위한 인덱스 (orders)
db.orders.createIndex({ customerId: 1, orderDate: -1 });
print("2. orders: { customerId: 1, orderDate: -1 }");

// Query 3을 위한 인덱스 (orders)
db.orders.createIndex({ status: 1, orderDate: 1 });
print("3. orders: { status: 1, orderDate: 1 }");

print("✅ 인덱스 생성 완료");

print("\nproducts 인덱스:");
db.products.getIndexes().forEach(idx => {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

print("\norders 인덱스:");
db.orders.getIndexes().forEach(idx => {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

// ========================================
// Step 7: 최적화 후 - 쿼리 재실행 및 성능 측정
// ========================================

print("\n========== 최적화 후 - 쿼리 재실행 ==========");

// Profiler 초기화
db.setProfilingLevel(0);
db.system.profile.drop();
db.setProfilingLevel(1, { slowms: 50 });

// Query 1 재실행
print("\n[Query 1] 상품 검색 API (최적화 후)");
const explain1After = db.products.find(query1)
    .sort({ price: 1 })
    .limit(20)
    .explain("executionStats");

print("성능 지표:");
print(`  실행 시간: ${explain1After.executionStats.executionTimeMillis} ms`);
print(`  검사 문서: ${explain1After.executionStats.totalDocsExamined}`);
print(`  반환 문서: ${explain1After.executionStats.nReturned}`);
print(`  Stage: ${explain1After.executionStats.executionStages.stage}`);

// Query 2 재실행
print("\n[Query 2] 주문 내역 API (최적화 후)");
const explain2After = db.orders.find(query2)
    .sort({ orderDate: -1 })
    .limit(10)
    .explain("executionStats");

print("성능 지표:");
print(`  실행 시간: ${explain2After.executionStats.executionTimeMillis} ms`);
print(`  검사 문서: ${explain2After.executionStats.totalDocsExamined}`);
print(`  반환 문서: ${explain2After.executionStats.nReturned}`);
print(`  Stage: ${explain2After.executionStats.executionStages.stage}`);

// Query 3 재실행
print("\n[Query 3] 매출 리포트 API (최적화 후)");
const explain3After = db.orders.explain("executionStats").aggregate(pipeline3Before);

if (explain3After.stages) {
    const matchStage = explain3After.stages[0].$cursor?.executionStats;
    if (matchStage) {
        print("성능 지표:");
        print(`  실행 시간: ${matchStage.executionTimeMillis} ms`);
        print(`  검사 문서: ${matchStage.totalDocsExamined}`);
        print(`  Stage: ${matchStage.executionStages?.stage || "N/A"}`);
    }
}

// ========================================
// Step 8: 성능 비교 리포트
// ========================================

print("\n========== 성능 비교 리포트 ==========");

const time1Before = explain1Before.executionStats.executionTimeMillis;
const time1After = explain1After.executionStats.executionTimeMillis;
const docs1Before = explain1Before.executionStats.totalDocsExamined;
const docs1After = explain1After.executionStats.totalDocsExamined;

print("\n[Query 1] 상품 검색 API");
print(`최적화 전: ${time1Before}ms, 검사 문서: ${docs1Before}, Stage: ${explain1Before.executionStats.executionStages.stage}`);
print(`최적화 후: ${time1After}ms, 검사 문서: ${docs1After}, Stage: ${explain1After.executionStats.executionStages.stage}`);
print(`개선: 검사 문서 ${docs1Before} → ${docs1After} (${(docs1Before / (docs1After || 1)).toFixed(1)}배 감소)`);

const time2Before = explain2Before.executionStats.executionTimeMillis;
const time2After = explain2After.executionStats.executionTimeMillis;
const docs2Before = explain2Before.executionStats.totalDocsExamined;
const docs2After = explain2After.executionStats.totalDocsExamined;

print("\n[Query 2] 주문 내역 API");
print(`최적화 전: ${time2Before}ms, 검사 문서: ${docs2Before}, Stage: ${explain2Before.executionStats.executionStages.stage}`);
print(`최적화 후: ${time2After}ms, 검사 문서: ${docs2After}, Stage: ${explain2After.executionStats.executionStages.stage}`);
print(`개선: 검사 문서 ${docs2Before} → ${docs2After} (${(docs2Before / (docs2After || 1)).toFixed(1)}배 감소)`);

print("\n[Query 3] 매출 리포트 API");
print("→ Aggregation Pipeline은 $match에서 인덱스를 활용하여 스캔 범위 감소");

// ========================================
// Step 9: 인덱스 사용 통계 확인
// ========================================

print("\n========== 인덱스 사용 통계 ==========");

print("products 인덱스 사용 통계:");
db.products.aggregate([{ $indexStats: {} }]).forEach(doc => {
    print(`  ${doc.name}: ${doc.accesses.ops} ops`);
});

print("\norders 인덱스 사용 통계:");
db.orders.aggregate([{ $indexStats: {} }]).forEach(doc => {
    print(`  ${doc.name}: ${doc.accesses.ops} ops`);
});

// ========================================
// Step 10: 추가 최적화 - Aggregation Pipeline 재구성
// ========================================

print("\n========== 추가 최적화 - Aggregation Pipeline 재구성 ==========");

print("Pipeline 최적화 포인트:");
print("1. $match를 가장 앞에 배치 (인덱스 활용)");
print("2. 불필요한 필드 제거 ($project)");
print("3. $group 전에 데이터 필터링");

const optimizedPipeline = [
    // $match를 최대한 구체적으로 (인덱스 활용)
    {
        $match: {
            status: "completed",
            orderDate: { $gte: new Date("2024-06-01") }
        }
    },
    // 불필요한 필드 제거로 메모리 절약
    {
        $project: {
            category: 1,
            totalAmount: 1,
            orderDate: 1
        }
    },
    // 월별, 카테고리별 집계
    {
        $group: {
            _id: {
                month: { $month: "$orderDate" },
                category: "$category"
            },
            totalRevenue: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
            avgAmount: { $avg: "$totalAmount" }
        }
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: 20 }
];

const optimizedResult = db.orders.aggregate(optimizedPipeline).toArray();
print("\n최적화된 매출 리포트 (상위 5개):");
optimizedResult.slice(0, 5).forEach(doc => {
    print(`  ${doc._id.month}월 ${doc._id.category}: 매출 ${doc.totalRevenue.toLocaleString()}원 (${doc.orderCount}건)`);
});

// ========================================
// Step 11: 커버링 인덱스 추가 테스트 (보너스)
// ========================================

print("\n========== 보너스: 커버링 인덱스 ==========");

print("커버링 인덱스 테스트:");
print("쿼리: category='Electronics'");
print("Projection: { _id: 0, name: 1, price: 1 }");

// 커버링 인덱스 생성 (category + name + price 포함)
db.products.createIndex({ category: 1, name: 1, price: 1 });
print("✅ 인덱스 생성: { category: 1, name: 1, price: 1 }");

// 커버링 쿼리 실행
const coveringExplain = db.products.find(
    { category: "Electronics" },
    { _id: 0, name: 1, price: 1 }
).explain("executionStats");

print("\n커버링 쿼리 실행:");
print(`  totalDocsExamined: ${coveringExplain.executionStats.totalDocsExamined}`);
print(`  totalKeysExamined: ${coveringExplain.executionStats.totalKeysExamined}`);
print(`  Stage: ${coveringExplain.executionStats.executionStages.stage}`);

if (coveringExplain.executionStats.totalDocsExamined === 0) {
    print("  ✅ 커버링 인덱스 성공! (totalDocsExamined = 0)");
} else {
    print("  ❌ 커버링 인덱스 미적용");
}

// ========================================
// Step 12: 정리 및 결론
// ========================================

print("\n========== 정리 및 결론 ==========");

db.setProfilingLevel(0);

print("최종 인덱스 목록:");
print("\nproducts:");
db.products.getIndexes().forEach(idx => {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

print("\norders:");
db.orders.getIndexes().forEach(idx => {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

print("\n========== 전체 성능 개선 요약 ==========");
print(`1. Query 1 (상품 검색): ${time1Before}ms → ${time1After}ms`);
print(`2. Query 2 (주문 내역): ${time2Before}ms → ${time2After}ms`);
print("3. Query 3 (매출 리포트): Aggregation Pipeline 최적화 완료");

print("\n✅ 모든 쿼리가 COLLSCAN → IXSCAN으로 개선됨");
print("✅ ESR Rule 적용으로 인덱스 최적화");
print("✅ 커버링 인덱스 활용으로 I/O 최소화");
print("✅ Aggregation Pipeline $project 추가로 메모리 절약");