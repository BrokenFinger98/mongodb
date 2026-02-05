/**
 * 문제 01: Index Creation - 적절한 인덱스 생성하기
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 다음 쿼리들의 성능을 개선하기 위한 적절한 인덱스를 생성하세요.
 *
 * 1. 이메일로 사용자 조회 (고유값)
 *    db.users.find({ email: "hong@test.com" })
 *    - 이메일은 중복 불가
 *
 * 2. 활성 상품만 카테고리별 조회
 *    db.products.find({ category: "electronics", active: true })
 *
 * 3. 최신 주문 조회 (날짜 내림차순)
 *    db.orders.find().sort({ orderDate: -1 }).limit(10)
 *
 * 4. 중첩 필드 조회
 *    db.users.find({ "address.city": "서울" })
 *
 * 각 쿼리에 대해:
 * - 인덱스 생성
 * - explain("executionStats")로 검증
 * - COLLSCAN → IXSCAN 확인
 *
 * 힌트:
 * - createIndex() 사용
 * - unique 옵션으로 고유 인덱스 생성
 * - 복합 인덱스는 쿼리 패턴 고려
 * - 중첩 필드는 "필드.서브필드" 형식
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/05-indexes/solutions/mongosh/01-index-creation-challenge.js
 */

// 1. 이메일 고유 인덱스
// TODO: 인덱스 생성


// 검증
// TODO: explain()으로 확인


// 2. 복합 인덱스 (category + active)
// TODO: 인덱스 생성


// 검증
// TODO: explain()으로 확인


// 3. 날짜 인덱스
// TODO: 인덱스 생성


// 검증
// TODO: explain()으로 확인


// 4. 중첩 필드 인덱스
// TODO: 인덱스 생성


// 검증
// TODO: explain()으로 확인


// 생성된 인덱스 확인
// TODO: getIndexes() 사용
