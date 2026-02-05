/**
 * Chapter 06 - Aggregation Framework
 * Problem 05: 복합 파이프라인 - 월별 매출 리포트
 *
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 1. 2024년 1월~3월 완료된 주문 데이터 분석
 * 2. 월별로 그룹화
 * 3. 각 월의 총 매출, 주문 수, 평균 주문 금액 계산
 * 4. 고객 수도 카운트 (중복 제거)
 * 5. 월 순서대로 정렬
 * 6. 읽기 쉬운 형식으로 출력
 *
 * 학습 목표:
 * - 날짜 연산자 ($year, $month) 활용
 * - $addToSet으로 중복 제거 집계
 * - $size로 배열 크기 계산
 * - 복합 파이프라인 구성
 */

// 데이터 준비
db.orders.drop();

const customers = [
    ObjectId("650a1b2c3d4e5f6789012345"),
    ObjectId("650a1b2c3d4e5f6789012346"),
    ObjectId("650a1b2c3d4e5f6789012347"),
    ObjectId("650a1b2c3d4e5f6789012348"),
    ObjectId("650a1b2c3d4e5f6789012349")
];

db.orders.insertMany([
    // 1월 주문
    { orderNumber: "ORD001", orderDate: new Date("2024-01-05"), customerId: customers[0], totalAmount: 150000, status: "completed" },
    { orderNumber: "ORD002", orderDate: new Date("2024-01-12"), customerId: customers[1], totalAmount: 250000, status: "completed" },
    { orderNumber: "ORD003", orderDate: new Date("2024-01-18"), customerId: customers[0], totalAmount: 180000, status: "completed" },
    { orderNumber: "ORD004", orderDate: new Date("2024-01-25"), customerId: customers[2], totalAmount: 420000, status: "completed" },

    // 2월 주문
    { orderNumber: "ORD005", orderDate: new Date("2024-02-03"), customerId: customers[1], totalAmount: 320000, status: "completed" },
    { orderNumber: "ORD006", orderDate: new Date("2024-02-10"), customerId: customers[3], totalAmount: 185000, status: "completed" },
    { orderNumber: "ORD007", orderDate: new Date("2024-02-15"), customerId: customers[0], totalAmount: 290000, status: "pending" },
    { orderNumber: "ORD008", orderDate: new Date("2024-02-22"), customerId: customers[4], totalAmount: 510000, status: "completed" },
    { orderNumber: "ORD009", orderDate: new Date("2024-02-28"), customerId: customers[2], totalAmount: 150000, status: "completed" },

    // 3월 주문
    { orderNumber: "ORD010", orderDate: new Date("2024-03-05"), customerId: customers[1], totalAmount: 380000, status: "completed" },
    { orderNumber: "ORD011", orderDate: new Date("2024-03-12"), customerId: customers[3], totalAmount: 220000, status: "completed" },
    { orderNumber: "ORD012", orderDate: new Date("2024-03-19"), customerId: customers[0], totalAmount: 175000, status: "completed" },
    { orderNumber: "ORD013", orderDate: new Date("2024-03-26"), customerId: customers[4], totalAmount: 630000, status: "completed" },

    // 취소/보류된 주문 (제외되어야 함)
    { orderNumber: "ORD014", orderDate: new Date("2024-01-30"), customerId: customers[1], totalAmount: 300000, status: "cancelled" }
]);

print("테스트 데이터 준비 완료");

// TODO: 월별 매출 리포트 생성
// 힌트: $match → $group (with date operators) → $project → $sort

const result = db.orders.aggregate([
    // 1단계: 2024년 1-3월, status가 "completed"인 주문만 필터링
    // {
    //     $match: {
    //         status: "completed",
    //         orderDate: {
    //             $gte: new Date("2024-01-01"),
    //             $lt: new Date("2024-04-01")
    //         }
    //     }
    // },

    // 2단계: 월별로 그룹화하고 집계
    // {
    //     $group: {
    //         _id: {
    //             year: { $year: "$orderDate" },
    //             month: { $month: "$orderDate" }
    //         },
    //         totalSales: { $sum: "$totalAmount" },
    //         orderCount: { $sum: 1 },
    //         uniqueCustomers: { $addToSet: "$customerId" }  // 중복 제거
    //     }
    // },

    // 3단계: 계산 필드 추가 및 정리
    // {
    //     $project: {
    //         _id: 0,
    //         year: "$_id.year",
    //         month: "$_id.month",
    //         totalSales: 1,
    //         orderCount: 1,
    //         customerCount: { $size: "$uniqueCustomers" },
    //         avgOrderAmount: { $divide: ["$totalSales", "$orderCount"] }
    //     }
    // },

    // 4단계: 월 순서대로 정렬
    // {
    //     $sort: { year: 1, month: 1 }
    // }
]);

print("\n월별 매출 리포트 (2024년 1-3월):");
print("=".repeat(70));
result.forEach(report => {
    print(`\n${report.year}년 ${report.month}월`);
    print("  총 매출액:", report.totalSales.toLocaleString(), "원");
    print("  주문 건수:", report.orderCount, "건");
    print("  고객 수:", report.customerCount, "명");
    print("  평균 주문 금액:", Math.round(report.avgOrderAmount).toLocaleString(), "원");
});
