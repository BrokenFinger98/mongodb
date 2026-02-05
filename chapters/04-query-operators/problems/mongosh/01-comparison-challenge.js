/**
 * 문제 01: Comparison Operators - 비교 연산자 조합
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * products 컬렉션에서 다음 조건을 모두 만족하는 상품을 조회하세요.
 * 1. 가격(price)이 10,000원 초과 100,000원 이하
 * 2. 카테고리(category)가 "electronics" 또는 "books" 중 하나
 * 3. 재고(stock)가 5개 이상
 * 4. 결과는 가격 오름차순으로 정렬
 * 5. 상품명, 가격, 재고만 표시 (_id 제외)
 *
 * 힌트:
 * - $gt, $lte 연산자 사용
 * - $in 연산자로 여러 값 조건 지정
 * - sort(), projection 조합
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/04-query-operators/solutions/mongosh/01-comparison-challenge.js
 */

// TODO: 여기에 쿼리를 작성하세요
db.products.find(
    {
        // TODO: 조건을 작성하세요
    },
    {
        // TODO: Projection을 작성하세요
    }
)
// TODO: sort() 추가
