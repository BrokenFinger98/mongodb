/**
 * 해답 03: Explain Analysis - explain()으로 성능 분석 후 최적화
 *
 * 학습 포인트:
 * - explain() 출력 해석
 * - COLLSCAN vs IXSCAN 차이
 * - 인덱스 최적화 전후 비교
 * - 성능 개선 효과 측정
 */

/**
 * 쿼리:
 * db.products.find({
 *   category: "electronics",
 *   price: { $gte: 100000, $lte: 500000 },
 *   stock: { $gt: 0 }
 * }).sort({ price: 1 })
 */

// 1. 인덱스 없이 explain() 실행
const beforeOptimization = db.products.find({
    category: "electronics",
    price: { $gte: 100000, $lte: 500000 },
    stock: { $gt: 0 }
}).sort({ price: 1 }).explain("executionStats")

printjson(beforeOptimization.executionStats)

/**
 * 결과 예시 (인덱스 없음):
 * {
 *   "executionSuccess": true,
 *   "nReturned": 150,                  // 반환된 문서 수
 *   "executionTimeMillis": 450,        // 실행 시간 (ms)
 *   "totalKeysExamined": 0,            // 인덱스 키 검사 수 (0 = 인덱스 미사용)
 *   "totalDocsExamined": 10000,        // 검사한 문서 수
 *   "executionStages": {
 *     "stage": "SORT",                 // 메모리 정렬 발생
 *     "sortPattern": { "price": 1 },
 *     "inputStage": {
 *       "stage": "COLLSCAN",           // 전체 컬렉션 스캔
 *       "filter": { ... },
 *       "direction": "forward"
 *     }
 *   }
 * }
 */


// 2. 문제점 분석
print("=== 최적화 전 분석 ===")
print("실행 시간:", beforeOptimization.executionStats.executionTimeMillis, "ms")
print("검사 문서:", beforeOptimization.executionStats.totalDocsExamined)
print("반환 문서:", beforeOptimization.executionStats.nReturned)
print("효율성 비율:", (beforeOptimization.executionStats.nReturned / beforeOptimization.executionStats.totalDocsExamined * 100).toFixed(2), "%")
print("Stage:", beforeOptimization.executionStats.executionStages.stage)
print("Input Stage:", beforeOptimization.executionStats.executionStages.inputStage.stage)

/**
 * 문제점:
 * 1. COLLSCAN: 전체 컬렉션 스캔 (10,000개 문서)
 * 2. 효율성: 150 / 10000 = 1.5% (98.5% 낭비)
 * 3. SORT stage: 메모리에서 정렬 (느림)
 * 4. 인덱스 미사용: totalKeysExamined = 0
 *
 * 개선 방안:
 * - 인덱스 생성으로 COLLSCAN → IXSCAN
 * - 인덱스 정렬로 SORT stage 제거
 */


// 3. ESR 분석 및 최적 인덱스 생성
/**
 * 쿼리 분석:
 * - Equality: category = "electronics"
 * - Sort: price (오름차순)
 * - Range: price ($gte, $lte), stock ($gt)
 *
 * ESR 순서:
 * - E: category
 * - S: price (Sort이면서 Range)
 * - R: stock
 *
 * 최적 인덱스: { category: 1, price: 1, stock: 1 }
 */

db.products.createIndex({
    category: 1,   // E
    price: 1,      // S (Sort) & R (Range 겸용)
    stock: 1       // R
}, { name: "category_price_stock_idx" })

/**
 * 설명:
 * - price는 Sort 필드이면서 Range 필드
 * - ESR Rule: E (category) → S (price) → R (stock)
 * - price가 정렬 기준이므로 인덱스 순서와 일치 → SORT stage 제거
 */


// 4. 인덱스 적용 후 explain() 재실행
const afterOptimization = db.products.find({
    category: "electronics",
    price: { $gte: 100000, $lte: 500000 },
    stock: { $gt: 0 }
}).sort({ price: 1 }).explain("executionStats")

printjson(afterOptimization.executionStats)

/**
 * 결과 예시 (인덱스 적용):
 * {
 *   "executionSuccess": true,
 *   "nReturned": 150,
 *   "executionTimeMillis": 5,          // 450ms → 5ms (90배 개선)
 *   "totalKeysExamined": 150,          // 인덱스 키 150개 검사
 *   "totalDocsExamined": 150,          // 문서 150개만 검사
 *   "executionStages": {
 *     "stage": "FETCH",                // SORT stage 사라짐
 *     "inputStage": {
 *       "stage": "IXSCAN",             // 인덱스 스캔
 *       "indexName": "category_price_stock_idx",
 *       "indexBounds": {
 *         "category": ["\"electronics\"", "\"electronics\""],
 *         "price": [100000, 500000],
 *         "stock": [0, Infinity]
 *       },
 *       "direction": "forward"
 *     }
 *   }
 * }
 */


// 5. 개선 효과 계산
print("\n=== 최적화 후 분석 ===")
print("실행 시간:", afterOptimization.executionStats.executionTimeMillis, "ms")
print("검사 문서:", afterOptimization.executionStats.totalDocsExamined)
print("반환 문서:", afterOptimization.executionStats.nReturned)
print("효율성 비율:", (afterOptimization.executionStats.nReturned / afterOptimization.executionStats.totalDocsExamined * 100).toFixed(2), "%")
print("Stage:", afterOptimization.executionStats.executionStages.stage)
print("Input Stage:", afterOptimization.executionStats.executionStages.inputStage.stage)
print("Index Name:", afterOptimization.executionStats.executionStages.inputStage.indexName)

print("\n=== 개선 효과 ===")
const timeBefore = beforeOptimization.executionStats.executionTimeMillis
const timeAfter = afterOptimization.executionStats.executionTimeMillis
const docsBefore = beforeOptimization.executionStats.totalDocsExamined
const docsAfter = afterOptimization.executionStats.totalDocsExamined

print("실행 시간 감소:", timeBefore, "ms →", timeAfter, "ms")
print("개선율:", ((timeBefore - timeAfter) / timeBefore * 100).toFixed(2), "%")
print("속도 향상:", (timeBefore / timeAfter).toFixed(1), "배")

print("\n검사 문서 감소:", docsBefore, "→", docsAfter)
print("감소율:", ((docsBefore - docsAfter) / docsBefore * 100).toFixed(2), "%")
print("효율성 향상:", (docsBefore / docsAfter).toFixed(1), "배")

/**
 * 출력 예시:
 * === 최적화 전 분석 ===
 * 실행 시간: 450 ms
 * 검사 문서: 10000
 * 반환 문서: 150
 * 효율성 비율: 1.50 %
 * Stage: SORT
 * Input Stage: COLLSCAN
 *
 * === 최적화 후 분석 ===
 * 실행 시간: 5 ms
 * 검사 문서: 150
 * 반환 문서: 150
 * 효율성 비율: 100.00 %
 * Stage: FETCH
 * Input Stage: IXSCAN
 * Index Name: category_price_stock_idx
 *
 * === 개선 효과 ===
 * 실행 시간 감소: 450 ms → 5 ms
 * 개선율: 98.89 %
 * 속도 향상: 90.0 배
 *
 * 검사 문서 감소: 10000 → 150
 * 감소율: 98.50 %
 * 효율성 향상: 66.7 배
 */


/**
 * explain() 주요 지표 해석:
 *
 * 1. executionTimeMillis
 *    - 쿼리 실행 시간 (밀리초)
 *    - 낮을수록 좋음
 *
 * 2. totalKeysExamined
 *    - 검사한 인덱스 키 수
 *    - 0이면 인덱스 미사용
 *    - nReturned와 비슷하면 효율적
 *
 * 3. totalDocsExamined
 *    - 검사한 실제 문서 수
 *    - nReturned와 비슷하면 효율적
 *    - nReturned << totalDocsExamined이면 비효율
 *
 * 4. nReturned
 *    - 실제 반환된 문서 수
 *
 * 5. stage
 *    - COLLSCAN: 전체 스캔 (나쁨)
 *    - IXSCAN: 인덱스 스캔 (좋음)
 *    - FETCH: 인덱스로 찾은 문서 가져오기 (보통)
 *    - SORT: 메모리 정렬 (나쁨, 인덱스로 제거 가능)
 *
 * 효율성 지표:
 * - 이상적: nReturned == totalDocsExamined == totalKeysExamined
 * - 좋음: nReturned >= totalDocsExamined * 0.9 (90% 이상)
 * - 나쁨: nReturned < totalDocsExamined * 0.1 (10% 미만)
 */


/**
 * explain() 모드 비교:
 */

// 1. queryPlanner (기본)
db.products.find({ category: "electronics" }).explain()
// 실행 계획만 출력, 실제 실행 안 함

// 2. executionStats
db.products.find({ category: "electronics" }).explain("executionStats")
// 실행 계획 + 실행 통계 (권장)

// 3. allPlansExecution
db.products.find({ category: "electronics" }).explain("allPlansExecution")
// 모든 후보 계획 실행 결과 (디버깅용)


/**
 * 인덱스 최적화 체크리스트:
 *
 * ✅ IXSCAN 사용하는가?
 * ✅ SORT stage가 없는가?
 * ✅ nReturned / totalDocsExamined 비율이 높은가? (90% 이상)
 * ✅ executionTimeMillis가 허용 범위인가? (< 100ms)
 * ✅ totalKeysExamined가 적절한가?
 */
