/**
 * 해답 02: Compound Index - ESR Rule 적용한 복합 인덱스 설계
 *
 * 학습 포인트:
 * - ESR Rule (Equality, Sort, Range) 이해
 * - 복합 인덱스 필드 순서의 중요성
 * - Index Prefix 활용
 * - explain()으로 성능 비교
 */

/**
 * 쿼리 분석:
 * db.orders.find({
 *   status: "completed",              // Equality
 *   customerId: "user123",            // Equality
 *   totalAmount: { $gte: 50000 }      // Range
 * }).sort({ orderDate: -1 })          // Sort
 */

// 1. ESR 분석
/**
 * E (Equality): status, customerId
 * S (Sort): orderDate
 * R (Range): totalAmount
 *
 * 최적 순서: Equality → Sort → Range
 * → { status: 1, customerId: 1, orderDate: -1, totalAmount: 1 }
 */


// 2. 최적 인덱스 생성 (ESR 준수)
db.orders.createIndex({
    status: 1,         // E
    customerId: 1,     // E
    orderDate: -1,     // S (내림차순)
    totalAmount: 1     // R
}, { name: "optimal_esr_index" })

/**
 * 설명:
 * - Equality 필드 (status, customerId)가 먼저
 * - Sort 필드 (orderDate)가 중간
 * - Range 필드 (totalAmount)가 마지막
 *
 * 왜 이 순서인가?
 * 1. Equality로 후보 문서를 최소화
 * 2. Sort로 정렬된 순서로 읽기 (메모리 정렬 제거)
 * 3. Range로 추가 필터링
 */

// 검증
db.orders.find({
    status: "completed",
    customerId: "user123",
    totalAmount: { $gte: 50000 }
}).sort({ orderDate: -1 }).explain("executionStats")

/**
 * 결과 확인:
 * {
 *   "executionStats": {
 *     "executionTimeMillis": 5,
 *     "totalKeysExamined": 50,
 *     "totalDocsExamined": 50,
 *     "nReturned": 50,
 *     "executionStages": {
 *       "stage": "FETCH",
 *       "inputStage": {
 *         "stage": "IXSCAN",
 *         "indexName": "optimal_esr_index",
 *         "direction": "backward"
 *       }
 *     }
 *   }
 * }
 *
 * 주요 포인트:
 * - IXSCAN: 인덱스 사용
 * - SORT stage 없음: 인덱스로 정렬됨
 * - nReturned == totalDocsExamined: 효율적
 */


// 3. 잘못된 인덱스 생성 (비교용)
db.orders.createIndex({
    totalAmount: 1,    // R (Range가 먼저 - 잘못됨)
    status: 1,         // E
    customerId: 1,     // E
    orderDate: -1      // S
}, { name: "wrong_index" })

/**
 * 왜 비효율적인가?
 * - Range 필드가 먼저 오면 넓은 범위 스캔
 * - Equality 필드를 효과적으로 활용 못 함
 */

// 3-1. 잘못된 인덱스로 쿼리 실행
db.orders.find({
    status: "completed",
    customerId: "user123",
    totalAmount: { $gte: 50000 }
}).sort({ orderDate: -1 }).hint("wrong_index").explain("executionStats")

/**
 * 결과 (예상):
 * {
 *   "executionTimeMillis": 50,      // 느림
 *   "totalKeysExamined": 5000,       // 많은 키 검사
 *   "totalDocsExamined": 5000,
 *   "nReturned": 50,
 *   "executionStages": {
 *     "stage": "SORT",               // 메모리 정렬 발생
 *     "inputStage": {
 *       "stage": "FETCH",
 *       "inputStage": {
 *         "stage": "IXSCAN",
 *         "indexName": "wrong_index"
 *       }
 *     }
 *   }
 * }
 *
 * 문제점:
 * - totalKeysExamined >> nReturned (비효율)
 * - SORT stage 발생 (메모리 정렬)
 */

// 3-2. 성능 비교
print("=== 최적 인덱스 ===")
const optimal = db.orders.find({
    status: "completed",
    customerId: "user123",
    totalAmount: { $gte: 50000 }
}).sort({ orderDate: -1 }).hint("optimal_esr_index").explain("executionStats")

print("실행 시간:", optimal.executionStats.executionTimeMillis, "ms")
print("검사 문서:", optimal.executionStats.totalDocsExamined)

print("\n=== 잘못된 인덱스 ===")
const wrong = db.orders.find({
    status: "completed",
    customerId: "user123",
    totalAmount: { $gte: 50000 }
}).sort({ orderDate: -1 }).hint("wrong_index").explain("executionStats")

print("실행 시간:", wrong.executionStats.executionTimeMillis, "ms")
print("검사 문서:", wrong.executionStats.totalDocsExamined)

// 3-3. 잘못된 인덱스 삭제
db.orders.dropIndex("wrong_index")


// 4. Index Prefix 테스트
// 4-1. status만 사용
db.orders.find({ status: "completed" }).explain("executionStats")
/**
 * indexName: "optimal_esr_index"
 * prefix: { status: 1 } 활용
 */

// 4-2. status + customerId 사용
db.orders.find({ status: "completed", customerId: "user123" }).explain("executionStats")
/**
 * indexName: "optimal_esr_index"
 * prefix: { status: 1, customerId: 1 } 활용
 */

// 4-3. customerId만 사용 (prefix 아님)
db.orders.find({ customerId: "user123" }).explain("executionStats")
/**
 * indexName: "_id_" 또는 COLLSCAN
 * optimal_esr_index 사용 안 됨 (prefix가 아니므로)
 */

// 4-4. orderDate만 사용 (prefix 아님)
db.orders.find().sort({ orderDate: -1 }).explain("executionStats")
/**
 * COLLSCAN + SORT 발생 가능
 * optimal_esr_index 사용 안 됨
 */


/**
 * Index Prefix 규칙 정리:
 *
 * 인덱스: { status: 1, customerId: 1, orderDate: -1, totalAmount: 1 }
 *
 * ✅ 활용 가능 (왼쪽부터 시작):
 * - { status: 1 }
 * - { status: 1, customerId: 1 }
 * - { status: 1, customerId: 1, orderDate: -1 }
 * - { status: 1, customerId: 1, orderDate: -1, totalAmount: 1 } (전체)
 *
 * ❌ 활용 불가 (왼쪽부터 시작 안 함):
 * - { customerId: 1 }
 * - { orderDate: -1 }
 * - { totalAmount: 1 }
 * - { status: 1, orderDate: -1 } (customerId 건너뜀)
 */


/**
 * ESR Rule 예외 사항:
 *
 * 1. Sort 필드가 Range 조건도 포함하는 경우
 *    - 쿼리: { status: "A" }, sort: { price: 1 }, filter: { price: { $lt: 1000 } }
 *    - price는 Sort이면서 Range
 *    - 인덱스: { status: 1, price: 1 } (price는 S/R 겸용)
 *
 * 2. Equality 필드 순서
 *    - Equality 필드끼리는 순서 무관 (선택도 높은 것 우선 권장)
 *    - { status: 1, customerId: 1 } == { customerId: 1, status: 1 } (성능 유사)
 */


/**
 * 인덱스 선택 가이드:
 *
 * | 쿼리 패턴 | 권장 인덱스 |
 * |----------|------------|
 * | find({ a: 1 }) | { a: 1 } |
 * | find({ a: 1, b: 1 }) | { a: 1, b: 1 } (Equality) |
 * | find({ a: 1 }).sort({ b: 1 }) | { a: 1, b: 1 } (E → S) |
 * | find({ a: { $gt: 10 } }).sort({ a: 1 }) | { a: 1 } (S == R) |
 * | find({ a: 1, b: { $gt: 10 } }).sort({ c: 1 }) | { a: 1, c: 1, b: 1 } (E → S → R) |
 */
