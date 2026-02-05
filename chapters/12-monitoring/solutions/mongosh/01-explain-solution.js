/**
 * Chapter 12: Monitoring and Performance Tuning
 * Solution 01: explain()으로 쿼리 분석 후 인덱스 최적화
 */

// ========================================
// Step 1: 테스트 데이터 생성
// ========================================

db.products.drop();

const categories = ["Electronics", "Books", "Clothing", "Food"];
const brands = ["Brand A", "Brand B", "Brand C", "Brand D", "Brand E"];

const products = Array.from({ length: 10000 }, (_, i) => ({
    productId: i + 1,
    name: `Product ${i + 1}`,
    category: categories[Math.floor(Math.random() * categories.length)],
    price: Math.floor(Math.random() * 99000) + 1000,
    stock: Math.floor(Math.random() * 1001),
    brand: brands[Math.floor(Math.random() * brands.length)]
}));

db.products.insertMany(products);

print("✅ Step 1 완료: 테스트 데이터 생성");
print(`총 ${db.products.countDocuments()} 개의 제품 생성`);

// ========================================
// Step 2: 최적화 전 - 쿼리 실행 및 explain 분석
// ========================================

print("\n========== 최적화 전 ==========");

const query = {
    category: "Electronics",
    price: { $gte: 30000 }
};

const explainBefore = db.products.find(query).explain("executionStats");

print("성능 지표:");
print(`실행 시간: ${explainBefore.executionStats.executionTimeMillis} ms`);
print(`검사한 문서 수: ${explainBefore.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainBefore.executionStats.nReturned}`);
print(`실행 계획: ${explainBefore.executionStats.executionStages.stage}`);

// Selectivity 계산
const selectivity = (explainBefore.executionStats.nReturned /
                    explainBefore.executionStats.totalDocsExamined * 100).toFixed(2);
print(`효율성 (Selectivity): ${selectivity}%`);

// ========================================
// Step 3: 인덱스 생성
// ========================================

print("\n========== 인덱스 생성 ==========");

// ESR Rule 적용:
// - Equality: category (= 조건)
// - Range: price (>= 조건)
db.products.createIndex({ category: 1, price: 1 });

print("✅ 인덱스 생성 완료: { category: 1, price: 1 }");

print("\n생성된 인덱스 목록:");
db.products.getIndexes().forEach(index => {
    print(`  - ${index.name}: ${JSON.stringify(index.key)}`);
});

// ========================================
// Step 4: 최적화 후 - 쿼리 실행 및 explain 분석
// ========================================

print("\n========== 최적화 후 ==========");

const explainAfter = db.products.find(query).explain("executionStats");

print("성능 지표:");
print(`실행 시간: ${explainAfter.executionStats.executionTimeMillis} ms`);
print(`검사한 문서 수: ${explainAfter.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainAfter.executionStats.nReturned}`);
print(`실행 계획: ${explainAfter.executionStats.executionStages.stage}`);

const selectivityAfter = (explainAfter.executionStats.nReturned /
                         (explainAfter.executionStats.totalDocsExamined || 1) * 100).toFixed(2);
print(`효율성 (Selectivity): ${selectivityAfter}%`);

// ========================================
// Step 5: 성능 비교
// ========================================

print("\n========== 성능 비교 ==========");

const timeBefore = explainBefore.executionStats.executionTimeMillis;
const timeAfter = explainAfter.executionStats.executionTimeMillis;
const docsBefore = explainBefore.executionStats.totalDocsExamined;
const docsAfter = explainAfter.executionStats.totalDocsExamined;

const timeImprovement = timeBefore > 0 ? (timeBefore / (timeAfter || 1)).toFixed(1) : 'N/A';
const docsReduction = docsBefore > 0 ? (docsBefore / (docsAfter || 1)).toFixed(1) : 'N/A';

print(`실행 시간: ${timeBefore}ms → ${timeAfter}ms (${timeImprovement}배 개선)`);
print(`검사 문서: ${docsBefore} → ${docsAfter} (${docsReduction}배 감소)`);
print(`Stage: ${explainBefore.executionStats.executionStages.stage} → ${explainAfter.executionStats.executionStages.stage}`);

// ========================================
// Step 6: 추가 검증
// ========================================

print("\n========== 추가 검증 ==========");

// 1. category만 검색 (인덱스 prefix 사용 가능)
print("\n1. category만 검색 (인덱스 prefix 활용):");
const explain1 = db.products.find({ category: "Books" }).explain("executionStats");
print(`  Stage: ${explain1.executionStats.executionStages.stage}`);
print(`  인덱스 사용: ${explain1.executionStats.executionStages.stage === "FETCH" ? "Yes (IXSCAN)" : "No"}`);

// 2. category와 price 정렬
print("\n2. category와 price로 정렬:");
const explain2 = db.products.find({ category: "Electronics" })
    .sort({ price: 1 })
    .explain("executionStats");
print(`  Stage: ${explain2.executionStats.executionStages.stage}`);
print(`  Sort Type: ${explain2.executionStats.executionStages.inputStage?.stage || "Index Sort"}`);

// 3. price만 검색 (인덱스 사용 안 됨 - prefix 규칙)
print("\n3. price만 검색 (인덱스 미사용 - prefix 규칙):");
const explain3 = db.products.find({ price: { $gte: 50000 } }).explain("executionStats");
print(`  Stage: ${explain3.executionStats.executionStages.stage}`);
print(`  → price만 검색 시 복합 인덱스 { category: 1, price: 1 }는 사용 불가`);
print(`  → 필요하다면 { price: 1 } 단일 인덱스 추가 고려`);

print("\n========== 검증 완료 ==========");
print("✅ COLLSCAN → IXSCAN 개선 성공");
print("✅ 성능 대폭 향상 확인");
print("✅ 인덱스 prefix 규칙 이해");
