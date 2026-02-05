/**
 * Chapter 06 - Aggregation Framework
 * Problem 02: $lookup으로 주문-고객 JOIN 구현
 *
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. orders 컬렉션과 customers 컬렉션을 조인
 * 2. customerId를 기준으로 고객 정보 가져오기
 * 3. 결과에 주문번호, 총액, 고객이름, 고객이메일 포함
 * 4. $unwind를 사용하여 customer 배열을 객체로 변환
 *
 * 학습 목표:
 * - $lookup의 기본 문법 이해
 * - $unwind로 배열 평탄화
 * - $project로 필드 선택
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

print("테스트 데이터 준비 완료");

// TODO: $lookup을 사용하여 주문과 고객 정보 조인
// 힌트: $lookup → $unwind → $project

const result = db.orders.aggregate([
    // 1단계: customers 컬렉션과 조인
    // {
    //     $lookup: {
    //         from: "customers",           // 조인할 컬렉션
    //         localField: /* 현재 컬렉션 필드 */,
    //         foreignField: /* 조인할 컬렉션 필드 */,
    //         as: "customer"               // 결과 배열 이름
    //     }
    // },

    // 2단계: customer 배열을 객체로 변환
    // { $unwind: "$customer" },

    // 3단계: 필요한 필드만 선택
    // {
    //     $project: {
    //         _id: 0,
    //         orderNumber: 1,
    //         totalAmount: 1,
    //         customerName: "$customer.name",
    //         customerEmail: "$customer.email"
    //     }
    // }
]);

print("\n결과:");
result.forEach(doc => printjson(doc));
