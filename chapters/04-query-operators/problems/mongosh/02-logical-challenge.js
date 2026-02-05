/**
 * 문제 02: Logical Operators - 복합 논리 조건
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * orders 컬렉션에서 다음 조건 중 하나라도 만족하는 주문을 조회하세요.
 * - 조건 A: 상태(status)가 "urgent"
 * - 조건 B: (상태가 "pending"이고 총액(totalAmount)이 50,000원 이상)
 * - 조건 C: (상태가 "processing"이고 고객ID(customerId)가 "user123")
 *
 * 추가 조건:
 * - 주문일(orderDate)은 2024년 1월 1일 이후
 * - 결과는 총액 내림차순 정렬
 * - 주문번호, 고객명, 상태, 총액만 표시
 *
 * 힌트:
 * - $or 연산자로 여러 조건 조합
 * - 암묵적 $and 활용
 * - ISODate() 사용
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/04-query-operators/solutions/mongosh/02-logical-challenge.js
 */

// TODO: 여기에 쿼리를 작성하세요
db.orders.find(
    {
        // TODO: 조건을 작성하세요
    },
    {
        // TODO: Projection을 작성하세요
    }
)
// TODO: sort() 추가
