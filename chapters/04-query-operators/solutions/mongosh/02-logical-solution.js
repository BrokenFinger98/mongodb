/**
 * 해답 02: Logical Operators - 복합 논리 조건
 *
 * 학습 포인트:
 * - $or로 여러 조건 중 하나 만족
 * - 암묵적 $and로 조건 조합
 * - 중첩된 논리 연산자 구조 이해
 * - ISODate()로 날짜 조건 설정
 */

// 정답
db.orders.find(
    {
        // 모든 주문은 2024-01-01 이후여야 함 (암묵적 AND)
        orderDate: { $gte: ISODate("2024-01-01T00:00:00Z") },

        // 다음 조건 중 하나라도 만족 (OR)
        $or: [
            // 조건 A: 긴급 주문
            { status: "urgent" },

            // 조건 B: pending이고 고액
            {
                status: "pending",
                totalAmount: { $gte: 50000 }
            },

            // 조건 C: processing이고 특정 고객
            {
                status: "processing",
                customerId: "user123"
            }
        ]
    },
    {
        orderNumber: 1,
        customerName: 1,
        status: 1,
        totalAmount: 1,
        _id: 0
    }
).sort({ totalAmount: -1 })  // 총액 내림차순

/**
 * 설명:
 *
 * 1. 암묵적 AND (Implicit AND)
 *    - 같은 레벨의 조건들은 자동으로 AND 처리
 *    - orderDate 조건과 $or 조건이 모두 만족해야 함
 *
 * 2. $or 연산자
 *    - 배열 안의 조건 중 하나라도 true면 매칭
 *    - SQL: WHERE ... OR ... OR ...
 *
 * 3. 중첩 조건
 *    - $or 배열 내부에서 여러 필드 조건은 AND 처리
 *    - { status: "pending", totalAmount: { $gte: 50000 } }
 *    - 두 조건을 모두 만족해야 함
 *
 * 4. ISODate()
 *    - MongoDB에서 날짜 비교 시 사용
 *    - Z는 UTC 시간대 의미
 *
 * SQL 등가 쿼리:
 * SELECT orderNumber, customerName, status, totalAmount
 * FROM orders
 * WHERE orderDate >= '2024-01-01'
 *   AND (
 *     status = 'urgent'
 *     OR (status = 'pending' AND totalAmount >= 50000)
 *     OR (status = 'processing' AND customerId = 'user123')
 *   )
 * ORDER BY totalAmount DESC
 *
 * 명시적 $and 표현 (동일한 결과, 가독성 떨어짐):
 */

db.orders.find({
    $and: [
        { orderDate: { $gte: ISODate("2024-01-01T00:00:00Z") } },
        {
            $or: [
                { status: "urgent" },
                { status: "pending", totalAmount: { $gte: 50000 } },
                { status: "processing", customerId: "user123" }
            ]
        }
    ]
}, { orderNumber: 1, customerName: 1, status: 1, totalAmount: 1, _id: 0 })
.sort({ totalAmount: -1 })
