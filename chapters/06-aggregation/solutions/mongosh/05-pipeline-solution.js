/**
 * Chapter 06 - Aggregation Framework
 * Solution 05: 복합 파이프라인 - 월별 매출 리포트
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

print("테스트 데이터 준비 완료\n");

// Solution: 복합 Aggregation Pipeline
const result = db.orders.aggregate([
    // 1단계: 2024년 1-3월, status가 "completed"인 주문만 필터링
    {
        $match: {
            status: "completed",
            orderDate: {
                $gte: new Date("2024-01-01"),
                $lt: new Date("2024-04-01")
            }
        }
    },

    // 2단계: 월별로 그룹화하고 집계
    {
        $group: {
            _id: {
                year: { $year: "$orderDate" },      // 연도 추출
                month: { $month: "$orderDate" }     // 월 추출
            },
            totalSales: { $sum: "$totalAmount" },   // 총 매출
            orderCount: { $sum: 1 },                // 주문 수
            uniqueCustomers: { $addToSet: "$customerId" }  // 중복 제거된 고객 목록
        }
    },

    // 3단계: 계산 필드 추가 및 정리
    {
        $project: {
            _id: 0,
            year: "$_id.year",
            month: "$_id.month",
            totalSales: 1,
            orderCount: 1,
            customerCount: { $size: "$uniqueCustomers" },    // 배열 크기 = 고객 수
            avgOrderAmount: {
                $divide: ["$totalSales", "$orderCount"]      // 평균 주문 금액
            }
        }
    },

    // 4단계: 월 순서대로 정렬
    {
        $sort: { year: 1, month: 1 }
    }
]);

print("월별 매출 리포트 (2024년 1-3월):");
print("=".repeat(70));

let totalSalesAll = 0;
let totalOrdersAll = 0;

result.forEach(report => {
    print(`\n${report.year}년 ${report.month}월`);
    print("  총 매출액:", report.totalSales.toLocaleString(), "원");
    print("  주문 건수:", report.orderCount, "건");
    print("  고객 수:", report.customerCount, "명");
    print("  평균 주문 금액:", Math.round(report.avgOrderAmount).toLocaleString(), "원");
    print("  고객 1인당 평균 주문 횟수:", (report.orderCount / report.customerCount).toFixed(1), "건");

    totalSalesAll += report.totalSales;
    totalOrdersAll += report.orderCount;
});

print("\n" + "=".repeat(70));
print("분기 전체 요약 (1-3월)");
print("  총 매출액:", totalSalesAll.toLocaleString(), "원");
print("  총 주문 건수:", totalOrdersAll, "건");
print("  평균 주문 금액:", Math.round(totalSalesAll / totalOrdersAll).toLocaleString(), "원");

/**
 * 학습 포인트:
 *
 * 1. 날짜 연산자
 *    - $year: 날짜에서 연도 추출
 *    - $month: 날짜에서 월 추출 (1-12)
 *    - $dayOfMonth, $hour, $minute 등도 사용 가능
 *
 * 2. $addToSet vs $push
 *    - $addToSet: 중복 제거된 배열 생성
 *    - $push: 모든 값 추가 (중복 허용)
 *    → 고유 고객 수 계산 시 $addToSet 사용
 *
 * 3. $size 연산자
 *    - 배열의 길이 반환
 *    - $group에서 $addToSet로 수집한 후
 *      $project에서 $size로 개수 계산
 *
 * 4. $divide 표현식
 *    - 나눗셈 연산
 *    - 배열 형태: [$분자, $분모]
 *
 * 5. 복합 그룹화
 *    - _id에 객체 사용
 *    - 여러 필드 조합으로 그룹화 가능
 *    - 예: { year: ..., month: ... }
 *
 * 6. SQL 동등 쿼리
 *    SELECT
 *        YEAR(orderDate) AS year,
 *        MONTH(orderDate) AS month,
 *        SUM(totalAmount) AS totalSales,
 *        COUNT(*) AS orderCount,
 *        COUNT(DISTINCT customerId) AS customerCount,
 *        AVG(totalAmount) AS avgOrderAmount
 *    FROM orders
 *    WHERE status = 'completed'
 *      AND orderDate >= '2024-01-01'
 *      AND orderDate < '2024-04-01'
 *    GROUP BY YEAR(orderDate), MONTH(orderDate)
 *    ORDER BY year, month
 *
 * 7. 파이프라인 최적화
 *    - $match를 가장 앞에 배치 → 데이터 조기 필터링
 *    - 인덱스 활용 가능: { status: 1, orderDate: -1 }
 *    - $project는 필요한 경우에만 사용
 */

// 추가: 인덱스 생성 권장
print("\n\n권장 인덱스:");
print("db.orders.createIndex({ status: 1, orderDate: -1 })");
