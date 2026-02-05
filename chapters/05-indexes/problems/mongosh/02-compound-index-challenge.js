/**
 * 문제 02: Compound Index - ESR Rule 적용한 복합 인덱스 설계
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 다음 쿼리에 최적화된 복합 인덱스를 ESR Rule에 따라 설계하세요.
 *
 * 쿼리:
 * db.orders.find({
 *   status: "completed",
 *   customerId: "user123",
 *   totalAmount: { $gte: 50000 }
 * }).sort({ orderDate: -1 })
 *
 * 작업:
 * 1. ESR 분석
 *    - Equality 필드: ?
 *    - Sort 필드: ?
 *    - Range 필드: ?
 *
 * 2. 최적 인덱스 생성
 *    - ESR 순서에 맞게 필드 배치
 *
 * 3. 잘못된 인덱스와 비교
 *    - Range → Equality 순서로 생성
 *    - explain()으로 성능 비교
 *
 * 4. Index Prefix 테스트
 *    - 생성한 인덱스가 다음 쿼리들에도 사용되는지 확인
 *    - db.orders.find({ status: "completed" })
 *    - db.orders.find({ status: "completed", customerId: "user123" })
 *
 * 힌트:
 * - ESR Rule: Equality → Sort → Range
 * - Equality 필드는 순서 바꿔도 무방
 * - explain()의 executionTimeMillis 비교
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/05-indexes/solutions/mongosh/02-compound-index-challenge.js
 */

// 1. ESR 분석
// TODO: Equality, Sort, Range 필드 식별


// 2. 최적 인덱스 생성 (ESR 준수)
// TODO: createIndex() 작성


// 3. 잘못된 인덱스 생성 (비교용)
// TODO: Range → Equality 순서로 생성


// 3-1. 원본 쿼리 성능 비교
// TODO: explain()으로 두 인덱스 비교


// 3-2. 잘못된 인덱스 삭제
// TODO: dropIndex() 사용


// 4. Index Prefix 테스트
// TODO: 부분 쿼리들이 인덱스 사용하는지 확인
