/**
 * Chapter 06 - Aggregation Framework
 * Solution 01: $match + $group으로 카테고리별 매출 집계
 */

// 데이터 준비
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

// Solution: Aggregation Pipeline
const result = db.orders.aggregate([
    // 1단계: status가 "completed"인 문서만 필터링
    {
        $match: { status: "completed" }
    },

    // 2단계: category별로 그룹화하고 집계
    {
        $group: {
            _id: "$category",                       // category 필드로 그룹화
            totalSales: { $sum: "$totalAmount" },   // totalAmount 합계
            orderCount: { $sum: 1 }                 // 문서 수 카운트
        }
    },

    // 3단계: totalSales 기준 내림차순 정렬
    {
        $sort: { totalSales: -1 }
    }
]);

print("\n카테고리별 매출 집계 결과:");
print("=".repeat(60));
result.forEach(doc => {
    print(`카테고리: ${doc._id}`);
    print(`  총 매출액: ${doc.totalSales.toLocaleString()}원`);
    print(`  주문 건수: ${doc.orderCount}건`);
    print(`  평균 주문액: ${Math.round(doc.totalSales / doc.orderCount).toLocaleString()}원`);
    print("");
});

/**
 * 학습 포인트:
 *
 * 1. $match는 파이프라인 앞쪽에 배치
 *    - 초기에 데이터를 필터링하여 이후 스테이지 처리량 감소
 *    - 인덱스 활용 가능 (status 필드에 인덱스가 있다면)
 *
 * 2. $group 집계 연산자
 *    - $sum: "$field" → 필드 값의 합계
 *    - $sum: 1 → 문서 개수 카운트
 *
 * 3. $sort는 -1 (내림차순), 1 (오름차순)
 */
