/**
 * 문제 03: Array Operators - 배열 필드 쿼리
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 1. products 컬렉션에서 tags 배열에 "mongodb"와 "database"를 모두 포함하는 상품 조회
 *    - $all 연산자 사용
 *    - 상품명, 태그, 가격만 표시
 *
 * 2. orders 컬렉션에서 items 배열 중 다음 조건을 만족하는 항목이 있는 주문 조회
 *    - 수량(quantity)이 5개 이상이고
 *    - 가격(price)이 10,000원 미만인 항목
 *    - $elemMatch 연산자 사용
 *    - 주문번호, 고객명, 해당 항목만 표시
 *
 * 3. products 컬렉션에서 tags 배열의 크기가 정확히 3개인 상품 조회
 *    - $size 연산자 사용
 *
 * 힌트:
 * - $all: 배열에 모든 요소 포함 확인
 * - $elemMatch: 배열 요소가 여러 조건 동시 만족
 * - $size: 배열 길이 확인
 * - Projection에서도 $elemMatch 사용 가능
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/04-query-operators/solutions/mongosh/03-array-challenge.js
 */

// 1. $all 연산자 - 모든 태그 포함
// TODO: 쿼리를 작성하세요


// 2. $elemMatch 연산자 - 배열 요소 복합 조건
// TODO: 쿼리를 작성하세요


// 3. $size 연산자 - 배열 크기
// TODO: 쿼리를 작성하세요
