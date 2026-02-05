/**
 * Chapter 06 - Aggregation Framework
 * Problem 01: $match + $group으로 카테고리별 매출 집계
 *
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. orders 컬렉션에서 status가 "completed"인 주문만 필터링
 * 2. category 필드를 기준으로 그룹화
 * 3. 각 카테고리별 총 매출액(totalAmount의 합)과 주문 수 계산
 * 4. 총 매출액 내림차순으로 정렬
 *
 * 예상 결과:
 * [
 *   { _id: "electronics", totalSales: 5000000, orderCount: 150 },
 *   { _id: "books", totalSales: 2500000, orderCount: 300 },
 *   ...
 * ]
 */

// 데이터 준비 (테스트용)
db.orders.drop();
db.orders.insertMany([
    { orderNumber: "ORD001", category: "electronics", totalAmount: 1500000, status: "completed", orderDate: new Date("2024-01-15") },
    { orderNumber: "ORD002", category: "books", totalAmount: 50000, status: "completed", orderDate: new Date("2024-01-16") },
    { orderNumber: "ORD003", category: "electronics", totalAmount: 800000, status: "pending", orderDate: new Date("2024-01-17") },
    { orderNumber: "ORD004", category: "books", totalAmount: 120000, status: "completed", orderDate: new Date("2024-01-18") },
    { orderNumber: "ORD005", category: "clothing", totalAmount: 250000, status: "completed", orderDate: new Date("2024-01-19") },
    { orderNumber: "ORD006", category: "electronics", totalAmount: 2000000, status: "completed", orderDate: new Date("2024-01-20") },
    { orderNumber: "ORD007", category: "books", totalAmount: 75000, status: "cancelled", orderDate: new Date("2024-01-21") },
    { orderNumber: "ORD008", category: "clothing", totalAmount: 180000, status: "completed", orderDate: new Date("2024-01-22") }
]);

print("테스트 데이터 삽입 완료");
print("총 주문 수:", db.orders.countDocuments());

// TODO: 여기에 Aggregation Pipeline을 작성하세요
// 힌트: $match → $group → $sort 순서로 스테이지 구성

const result = db.orders.aggregate([
    // 1단계: status가 "completed"인 문서만 필터링
    // { $match: { /* 조건 작성 */ } },

    // 2단계: category별로 그룹화하고 집계
    // { $group: {
    //     _id: /* 그룹화 기준 */,
    //     totalSales: { /* 집계 연산자 */ },
    //     orderCount: { /* 집계 연산자 */ }
    // }},

    // 3단계: totalSales 기준 내림차순 정렬
    // { $sort: { /* 정렬 기준 */ } }
]);

print("\n결과:");
result.forEach(doc => printjson(doc));
