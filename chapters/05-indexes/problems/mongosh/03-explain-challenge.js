/**
 * 문제 03: Explain Analysis - explain()으로 성능 분석 후 최적화
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 다음 느린 쿼리를 분석하고 최적화하세요.
 *
 * 쿼리:
 * db.products.find({
 *   category: "electronics",
 *   price: { $gte: 100000, $lte: 500000 },
 *   stock: { $gt: 0 }
 * }).sort({ price: 1 })
 *
 * 작업:
 * 1. 인덱스 없이 explain("executionStats") 실행
 *    - stage: COLLSCAN 확인
 *    - totalDocsExamined 확인
 *    - executionTimeMillis 기록
 *
 * 2. 문제점 분석
 *    - 어떤 stage가 성능 저하 원인인가?
 *    - nReturned vs totalDocsExamined 비율은?
 *
 * 3. 인덱스 생성 (ESR Rule 적용)
 *    - Equality: category
 *    - Sort: price
 *    - Range: price (이미 Sort에 포함), stock
 *
 * 4. 인덱스 적용 후 explain() 재실행
 *    - stage: IXSCAN 확인
 *    - executionTimeMillis 개선 확인
 *    - SORT stage 제거 확인
 *
 * 5. 개선 효과 계산
 *    - 실행 시간 감소율
 *    - 검사 문서 수 감소율
 *
 * 힌트:
 * - explain("executionStats")로 상세 정보 조회
 * - COLLSCAN은 전체 스캔 의미 (느림)
 * - IXSCAN은 인덱스 스캔 의미 (빠름)
 * - SORT stage가 있으면 메모리 정렬 발생 (인덱스로 제거 가능)
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/05-indexes/solutions/mongosh/03-explain-challenge.js
 */

// 1. 인덱스 없이 실행
// TODO: explain("executionStats") 실행하고 결과 분석


// 2. 문제점 분석
// TODO: 주요 지표 기록
// - executionTimeMillis: ?
// - totalDocsExamined: ?
// - nReturned: ?
// - stage: ?


// 3. 최적 인덱스 생성
// TODO: ESR Rule 적용하여 인덱스 생성


// 4. 인덱스 적용 후 재실행
// TODO: explain("executionStats") 재실행


// 5. 개선 효과 계산
// TODO: Before/After 비교
