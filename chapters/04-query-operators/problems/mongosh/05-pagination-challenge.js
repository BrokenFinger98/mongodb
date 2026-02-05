/**
 * 문제 05: Pagination - 정렬과 페이지네이션 구현
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * products 컬렉션에서 페이지네이션을 구현하세요.
 *
 * 1. 기본 페이지네이션
 *    - 페이지 크기: 20개
 *    - 3페이지 조회 (41번째 ~ 60번째 상품)
 *    - 가격 내림차순 정렬
 *    - 상품명, 가격, 카테고리만 표시
 *
 * 2. 전체 개수 및 페이지 수 계산
 *    - 전체 상품 개수 조회
 *    - 전체 페이지 수 계산 (페이지 크기: 20)
 *
 * 3. Range-based Pagination (성능 개선)
 *    - 마지막 조회 상품의 _id를 기준으로 다음 20개 조회
 *    - skip() 대신 { _id: { $gt: lastSeenId } } 사용
 *    - _id 오름차순 정렬
 *
 * 힌트:
 * - skip(): (pageNumber - 1) * pageSize
 * - limit(): pageSize
 * - countDocuments(): 전체 개수
 * - Math.ceil(total / pageSize): 전체 페이지 수
 * - Range-based는 대규모 데이터에서 효율적
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/04-query-operators/solutions/mongosh/05-pagination-challenge.js
 */

// 1. 기본 페이지네이션
const pageSize = 20;
const pageNumber = 3;

// TODO: 3페이지 조회 쿼리를 작성하세요


// 2. 전체 개수 및 페이지 수
// TODO: countDocuments()를 사용하여 전체 개수 조회


// TODO: 전체 페이지 수 계산


// 3. Range-based Pagination
// 가정: 마지막 조회 상품의 _id
const lastSeenId = ObjectId("65b8f1e2a3c4d5e6f7890123");

// TODO: Range-based 페이지네이션 쿼리 작성
