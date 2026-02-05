/**
 * 문제 04: Projection - 필드 선택과 배열 슬라이스
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. products 컬렉션에서 active 상품의 이름, 가격만 조회 (_id 포함)
 *    - Inclusion projection 사용
 *
 * 2. users 컬렉션에서 모든 사용자 조회하되 password, ssn 필드는 제외
 *    - Exclusion projection 사용
 *
 * 3. articles 컬렉션에서 댓글(comments) 배열의 처음 5개만 조회
 *    - $slice 연산자 사용
 *    - 제목(title), 작성자(author), 댓글(처음 5개)만 표시
 *
 * 4. posts 컬렉션에서 좋아요(likes)가 10개 이상인 댓글만 조회
 *    - Projection에서 $elemMatch 사용
 *    - 게시글 제목, 조건 만족하는 첫 번째 댓글만 표시
 *
 * 힌트:
 * - Inclusion: { field: 1 }
 * - Exclusion: { field: 0 }
 * - $slice: 배열 일부 조회
 * - $elemMatch (projection): 조건 만족하는 배열 요소만
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/04-query-operators/solutions/mongosh/04-projection-challenge.js
 */

// 1. Inclusion projection
// TODO: 쿼리를 작성하세요


// 2. Exclusion projection
// TODO: 쿼리를 작성하세요


// 3. $slice 연산자
// TODO: 쿼리를 작성하세요


// 4. Projection에서 $elemMatch
// TODO: 쿼리를 작성하세요
