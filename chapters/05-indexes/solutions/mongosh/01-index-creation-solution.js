/**
 * 해답 01: Index Creation - 적절한 인덱스 생성하기
 *
 * 학습 포인트:
 * - Single Field Index 생성
 * - Unique Index로 중복 방지
 * - Compound Index 기본
 * - 중첩 필드 인덱싱
 * - explain()으로 인덱스 사용 확인
 */

// 1. 이메일 고유 인덱스
db.users.createIndex(
    { email: 1 },
    { unique: true }  // 중복 방지
)

/**
 * 설명:
 * - unique: true로 이메일 중복 불가
 * - 중복 값 insert 시도 시 DuplicateKeyError 발생
 * - null 값도 하나만 허용
 */

// 검증
db.users.find({ email: "hong@test.com" }).explain("executionStats")

/**
 * 확인 포인트:
 * - stage: "IXSCAN" (인덱스 스캔)
 * - indexName: "email_1"
 * - totalKeysExamined: 1 (또는 0)
 * - totalDocsExamined: 1 (또는 0)
 */


// 2. 복합 인덱스 (category + active)
db.products.createIndex({ category: 1, active: 1 })

/**
 * 설명:
 * - 두 필드 모두 Equality 조건
 * - Equality 필드 순서는 선택도 높은 것부터 (일반적으로)
 * - category가 더 다양한 값 → 앞에 배치
 *
 * Index Prefix:
 * - { category: 1 }도 활용 가능
 * - { active: 1 }은 활용 불가 (prefix 아님)
 */

// 검증
db.products.find({ category: "electronics", active: true }).explain("executionStats")

/**
 * 확인 포인트:
 * - stage: "IXSCAN"
 * - indexName: "category_1_active_1"
 * - indexBounds에 두 필드 모두 포함
 */


// 3. 날짜 인덱스 (내림차순)
db.orders.createIndex({ orderDate: -1 })

/**
 * 설명:
 * - 최신 주문 조회 쿼리에 최적화
 * - -1 (내림차순)으로 생성하면 sort({ orderDate: -1 })에서 정렬 생략
 * - MongoDB는 인덱스를 양방향 탐색하므로 1/-1 차이 거의 없음
 * - 단, sort 방향과 일치하면 메모리 정렬 제거
 */

// 검증
db.orders.find().sort({ orderDate: -1 }).limit(10).explain("executionStats")

/**
 * 확인 포인트:
 * - stage: "IXSCAN"
 * - direction: "backward" (인덱스 역순 탐색)
 * - SORT stage 없음 (인덱스로 정렬됨)
 */


// 4. 중첩 필드 인덱스
db.users.createIndex({ "address.city": 1 })

/**
 * 설명:
 * - 중첩 필드는 "부모.자식" 형식으로 인덱싱
 * - 점(.) 표기법 사용
 * - address 객체 전체가 아닌 city 필드만 인덱싱
 */

// 검증
db.users.find({ "address.city": "서울" }).explain("executionStats")

/**
 * 확인 포인트:
 * - stage: "IXSCAN"
 * - indexName: "address.city_1"
 */


// 생성된 인덱스 확인
db.users.getIndexes()
db.products.getIndexes()
db.orders.getIndexes()

/**
 * 결과 예시:
 * [
 *   {
 *     v: 2,
 *     key: { _id: 1 },
 *     name: "_id_"
 *   },
 *   {
 *     v: 2,
 *     key: { email: 1 },
 *     name: "email_1",
 *     unique: true
 *   },
 *   {
 *     v: 2,
 *     key: { "address.city": 1 },
 *     name: "address.city_1"
 *   }
 * ]
 */


/**
 * 인덱스 성능 비교 (Before/After)
 */

// Before: 인덱스 없이
db.users.find({ email: "hong@test.com" }).explain("executionStats")
// stage: "COLLSCAN"
// totalDocsExamined: 10000 (전체 문서)
// executionTimeMillis: 50ms

// After: 인덱스 생성 후
db.users.find({ email: "hong@test.com" }).explain("executionStats")
// stage: "IXSCAN"
// totalKeysExamined: 1
// totalDocsExamined: 1
// executionTimeMillis: 2ms

/**
 * 개선 효과:
 * - 실행 시간: 50ms → 2ms (25배 개선)
 * - 검사 문서: 10000 → 1 (10000배 감소)
 */


/**
 * 인덱스 크기 확인
 */
db.users.stats().indexSizes
/**
 * 결과:
 * {
 *   "_id_": 208896,           // 200KB
 *   "email_1": 163840,        // 160KB
 *   "address.city_1": 81920   // 80KB
 * }
 */


/**
 * 인덱스 삭제 (필요시)
 */
// 이름으로 삭제
db.users.dropIndex("email_1")

// 필드로 삭제
db.users.dropIndex({ "address.city": 1 })

// _id 제외 모든 인덱스 삭제
db.users.dropIndexes()
