/**
 * Chapter 06 - Aggregation Framework
 * Solution 02: $lookup으로 주문-고객 JOIN 구현
 */

// 데이터 준비
db.customers.drop();
db.orders.drop();

const customer1 = db.customers.insertOne({
    name: "홍길동",
    email: "hong@example.com",
    phone: "010-1234-5678"
}).insertedId;

const customer2 = db.customers.insertOne({
    name: "김철수",
    email: "kim@example.com",
    phone: "010-2345-6789"
}).insertedId;

const customer3 = db.customers.insertOne({
    name: "이영희",
    email: "lee@example.com",
    phone: "010-3456-7890"
}).insertedId;

db.orders.insertMany([
    { orderNumber: "ORD001", customerId: customer1, totalAmount: 150000, status: "completed" },
    { orderNumber: "ORD002", customerId: customer2, totalAmount: 250000, status: "pending" },
    { orderNumber: "ORD003", customerId: customer1, totalAmount: 80000, status: "completed" },
    { orderNumber: "ORD004", customerId: customer3, totalAmount: 320000, status: "completed" }
]);

print("테스트 데이터 준비 완료\n");

// Solution: $lookup을 사용한 JOIN
const result = db.orders.aggregate([
    // 1단계: customers 컬렉션과 조인
    {
        $lookup: {
            from: "customers",              // 조인할 컬렉션
            localField: "customerId",       // 현재 컬렉션(orders)의 필드
            foreignField: "_id",            // customers 컬렉션의 필드
            as: "customer"                  // 결과 배열 이름
        }
    },

    // 2단계: customer 배열을 객체로 변환
    // $lookup은 항상 배열을 반환하므로 $unwind로 평탄화
    {
        $unwind: "$customer"
    },

    // 3단계: 필요한 필드만 선택
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            status: 1,
            customerName: "$customer.name",
            customerEmail: "$customer.email"
        }
    }
]);

print("주문-고객 조인 결과:");
print("=".repeat(60));
result.forEach(doc => printjson(doc));

/**
 * 학습 포인트:
 *
 * 1. $lookup 구조
 *    - from: 조인할 컬렉션명
 *    - localField: 현재 컬렉션의 외래키
 *    - foreignField: 대상 컬렉션의 기본키
 *    - as: 조인 결과를 담을 배열 필드명
 *
 * 2. $unwind의 역할
 *    - $lookup의 결과는 항상 배열
 *    - 1:1 관계라도 [{ ... }] 형태로 반환됨
 *    - $unwind로 { ... } 객체로 변환
 *
 * 3. $project로 중첩 필드 접근
 *    - "$customer.name" 형태로 접근
 *    - 별칭(alias)로 이름 변경 가능
 *
 * 4. SQL과 비교
 *    SELECT
 *        o.orderNumber,
 *        o.totalAmount,
 *        c.name AS customerName,
 *        c.email AS customerEmail
 *    FROM orders o
 *    LEFT JOIN customers c ON o.customerId = c._id
 */
