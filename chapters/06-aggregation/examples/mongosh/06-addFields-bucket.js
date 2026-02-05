/**
 * 06. $addFields, $bucket, and $bucketAuto
 *
 * 학습 목표:
 * - $addFields: 기존 필드를 제외하지 않고 새로운 계산 필드 추가
 * - $set: $addFields의 별칭
 * - $bucket: 범위별로 문서 그룹화 (수동 경계값)
 * - $bucketAuto: 개수 기준 자동 버킷팅
 * - 사용 사례: 분류, 히스토그램, 데이터 강화
 *
 * $project와의 차이:
 * - $project: 유지하려는 모든 필드를 명시적으로 포함해야 함
 * - $addFields: 모든 기존 필드를 유지하면서 새 필드 추가
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 데이터 정리
db.orders.drop();
db.products.drop();
db.customers.drop();
db.sales.drop();

// 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", age: 28, city: "Seoul", memberSince: new Date("2023-01-15") },
    { _id: "C002", name: "Bob", age: 35, city: "Busan", memberSince: new Date("2023-03-20") },
    { _id: "C003", name: "Charlie", age: 42, city: "Incheon", memberSince: new Date("2023-05-10") },
    { _id: "C004", name: "David", age: 31, city: "Seoul", memberSince: new Date("2023-07-01") },
    { _id: "C005", name: "Eve", age: 26, city: "Seoul", memberSince: new Date("2023-09-15") },
    { _id: "C006", name: "Frank", age: 55, city: "Busan", memberSince: new Date("2023-02-10") },
    { _id: "C007", name: "Grace", age: 23, city: "Seoul", memberSince: new Date("2023-11-20") },
    { _id: "C008", name: "Henry", age: 48, city: "Incheon", memberSince: new Date("2023-06-15") }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, cost: 900000, stock: 50 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, cost: 15000, stock: 200 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, cost: 45000, stock: 150 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, cost: 250000, stock: 80 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, cost: 180000, stock: 30 },
    { _id: "P006", name: "Chair", category: "furniture", price: 180000, cost: 120000, stock: 40 }
]);

db.orders.insertMany([
    { orderNumber: "ORD001", customerId: "C001", totalAmount: 1200000, orderDate: new Date("2024-01-15") },
    { orderNumber: "ORD002", customerId: "C002", totalAmount: 140000, orderDate: new Date("2024-01-20") },
    { orderNumber: "ORD003", customerId: "C001", totalAmount: 350000, orderDate: new Date("2024-02-05") },
    { orderNumber: "ORD004", customerId: "C003", totalAmount: 250000, orderDate: new Date("2024-02-10") },
    { orderNumber: "ORD005", customerId: "C004", totalAmount: 1200000, orderDate: new Date("2024-02-15") },
    { orderNumber: "ORD006", customerId: "C001", totalAmount: 610000, orderDate: new Date("2024-03-01") },
    { orderNumber: "ORD007", customerId: "C005", totalAmount: 90000, orderDate: new Date("2024-03-10") },
    { orderNumber: "ORD008", customerId: "C002", totalAmount: 700000, orderDate: new Date("2024-03-15") },
    { orderNumber: "ORD009", customerId: "C003", totalAmount: 450000, orderDate: new Date("2024-03-20") },
    { orderNumber: "ORD010", customerId: "C004", totalAmount: 180000, orderDate: new Date("2024-03-25") },
    { orderNumber: "ORD011", customerId: "C005", totalAmount: 320000, orderDate: new Date("2024-04-01") },
    { orderNumber: "ORD012", customerId: "C001", totalAmount: 890000, orderDate: new Date("2024-04-05") },
    { orderNumber: "ORD013", customerId: "C002", totalAmount: 150000, orderDate: new Date("2024-04-10") },
    { orderNumber: "ORD014", customerId: "C003", totalAmount: 220000, orderDate: new Date("2024-04-15") },
    { orderNumber: "ORD015", customerId: "C006", totalAmount: 560000, orderDate: new Date("2024-04-20") }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// Example 1: 기본 $addFields
// ============================================================

print("\n=== Example 1: $addFields로 계산된 필드 추가 ===");
print("모든 원본 필드가 유지됩니다\n");

db.products.aggregate([
    {
        $addFields: {
            profit: { $subtract: ["$price", "$cost"] },
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                    100
                ]
            }
        }
    },
    { $limit: 3 }
]).forEach(printjson);

// ============================================================
// Example 2: 비교 - $addFields vs $project
// ============================================================

print("\n=== Example 2: $addFields vs $project ===");

print("\n$project 사용 (유지할 모든 필드를 나열해야 함):");
db.products.aggregate([
    {
        $project: {
            name: 1,
            price: 1,
            cost: 1,
            profit: { $subtract: ["$price", "$cost"] }
            // category, stock, _id는 명시적으로 포함하지 않으면 손실됨
        }
    },
    { $limit: 2 }
]).forEach(printjson);

print("\n$addFields 사용 (모든 필드가 자동으로 유지됨):");
db.products.aggregate([
    {
        $addFields: {
            profit: { $subtract: ["$price", "$cost"] }
            // 모든 원본 필드(category, stock 등)가 유지됨
        }
    },
    { $limit: 2 }
]).forEach(printjson);

// ============================================================
// Example 3: $set ($addFields의 별칭)
// ============================================================

print("\n=== Example 3: $set ($addFields와 동일) ===");
print("$set과 $addFields는 동일합니다\n");

db.products.aggregate([
    {
        $set: {  // $addFields와 정확히 동일
            stockValue: { $multiply: ["$cost", "$stock"] },
            inventoryStatus: {
                $cond: {
                    if: { $gte: ["$stock", 100] },
                    then: "High",
                    else: { $cond: {
                        if: { $gte: ["$stock", 50] },
                        then: "Medium",
                        else: "Low"
                    }}
                }
            }
        }
    },
    { $limit: 3 }
]).forEach(printjson);

// ============================================================
// Example 4: 날짜 추출 필드 추가
// ============================================================

print("\n=== Example 4: 날짜 구성 요소 추출 ===");
print("orderDate에서 연도, 월, 일 필드 추가\n");

db.orders.aggregate([
    {
        $addFields: {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            dayOfMonth: { $dayOfMonth: "$orderDate" },
            dayOfWeek: { $dayOfWeek: "$orderDate" },
            quarter: {
                $ceil: { $divide: [{ $month: "$orderDate" }, 3] }
            }
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 5: $bucket - 수동 가격 범위
// ============================================================

print("\n=== Example 5: $bucket - 가격 범위별 주문 그룹화 ===");
print("사용자 정의 경계값으로 수동 버킷 생성\n");

db.orders.aggregate([
    {
        $bucket: {
            groupBy: "$totalAmount",          // 버킷팅할 필드
            boundaries: [0, 100000, 300000, 600000, 1000000, 2000000],  // 버킷 경계값
            default: "Other",                 // 경계값 밖의 값들
            output: {
                count: { $sum: 1 },
                orders: { $push: "$orderNumber" },
                avgAmount: { $avg: "$totalAmount" },
                totalRevenue: { $sum: "$totalAmount" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: $bucket - 고객 연령대
// ============================================================

print("\n=== Example 6: $bucket - 고객 연령대 인구통계 ===");
print("연령대별 고객 세분화\n");

db.customers.aggregate([
    {
        $bucket: {
            groupBy: "$age",
            boundaries: [0, 25, 35, 50, 100],  // 연령 범위
            default: "Other",
            output: {
                count: { $sum: 1 },
                customers: { $push: "$name" },
                avgAge: { $avg: "$age" },
                cities: { $addToSet: "$city" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: $bucketAuto - 자동 버킷팅
// ============================================================

print("\n=== Example 7: $bucketAuto - 자동 가격 버킷 ===");
print("MongoDB가 자동으로 버킷 경계값 결정\n");

db.orders.aggregate([
    {
        $bucketAuto: {
            groupBy: "$totalAmount",
            buckets: 4,                       // 버킷 개수 (MongoDB가 경계값 결정)
            output: {
                count: { $sum: 1 },
                minAmount: { $min: "$totalAmount" },
                maxAmount: { $max: "$totalAmount" },
                avgAmount: { $avg: "$totalAmount" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: granularity가 있는 $bucketAuto
// ============================================================

print("\n=== Example 8: granularity가 있는 $bucketAuto ===");
print("버킷 경계값에 선호 숫자 사용\n");

db.orders.aggregate([
    {
        $bucketAuto: {
            groupBy: "$totalAmount",
            buckets: 5,
            granularity: "POWERSOF2",        // R5, R10, R20, R40, R80, 1-2-5, E6, E12, E24, E48, E96, E192, POWERSOF2
            output: {
                count: { $sum: 1 },
                orders: { $push: "$orderNumber" },
                avgAmount: { $avg: "$totalAmount" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: $addFields와 $bucket 결합
// ============================================================

print("\n=== Example 9: 필드 추가 후 버킷팅 ===");
print("수익률 계산 후 범위별 그룹화\n");

db.products.aggregate([
    // 1단계: 수익률 필드 추가
    {
        $addFields: {
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                    100
                ]
            }
        }
    },
    // 2단계: 수익률별 버킷팅
    {
        $bucket: {
            groupBy: "$profitMargin",
            boundaries: [0, 20, 30, 40, 100],  // 수익률 범위
            default: "Other",
            output: {
                count: { $sum: 1 },
                products: { $push: "$name" },
                avgMargin: { $avg: "$profitMargin" },
                categories: { $addToSet: "$category" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: 복잡한 필드 계산
// ============================================================

print("\n=== Example 10: 여러 계산된 필드 ===");
print("한 번에 여러 계산 필드 추가\n");

db.orders.aggregate([
    {
        $addFields: {
            // 날짜 필드
            orderYear: { $year: "$orderDate" },
            orderMonth: { $month: "$orderDate" },
            // 분류
            orderSize: {
                $switch: {
                    branches: [
                        { case: { $lt: ["$totalAmount", 100000] }, then: "Small" },
                        { case: { $lt: ["$totalAmount", 500000] }, then: "Medium" },
                        { case: { $lt: ["$totalAmount", 1000000] }, then: "Large" }
                    ],
                    default: "Extra Large"
                }
            },
            // 할인 계산 (가상)
            discount: {
                $cond: {
                    if: { $gte: ["$totalAmount", 500000] },
                    then: { $multiply: ["$totalAmount", 0.1] },
                    else: 0
                }
            },
            finalAmount: {
                $subtract: [
                    "$totalAmount",
                    {
                        $cond: {
                            if: { $gte: ["$totalAmount", 500000] },
                            then: { $multiply: ["$totalAmount", 0.1] },
                            else: 0
                        }
                    }
                ]
            }
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 11: 실전 예제 - 고객 세분화
// ============================================================

print("\n=== Example 11: 총 지출액 기준 고객 세분화 ===");
print("고객별 총 지출액 계산 후 세분화\n");

db.orders.aggregate([
    // 고객별 그룹화
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    // 세그먼트 필드 추가
    {
        $addFields: {
            customerSegment: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalSpent", 1500000] }, then: "VIP" },
                        { case: { $gte: ["$totalSpent", 500000] }, then: "Gold" },
                        { case: { $gte: ["$totalSpent", 200000] }, then: "Silver" }
                    ],
                    default: "Bronze"
                }
            },
            avgOrderValue: { $divide: ["$totalSpent", "$orderCount"] }
        }
    },
    { $sort: { totalSpent: -1 } }
]).forEach(printjson);

// ============================================================
// Example 12: $bucketAuto로 히스토그램
// ============================================================

print("\n=== Example 12: 주문 금액 히스토그램 ===");
print("주문 분포를 보여주는 히스토그램 생성\n");

db.orders.aggregate([
    {
        $bucketAuto: {
            groupBy: "$totalAmount",
            buckets: 5,
            output: {
                count: { $sum: 1 },
                minAmount: { $min: "$totalAmount" },
                maxAmount: { $max: "$totalAmount" },
                orders: { $push: { orderNumber: "$orderNumber", amount: "$totalAmount" } }
            }
        }
    },
    // 시각적 막대 추가
    {
        $addFields: {
            visualBar: {
                $reduce: {
                    input: { $range: [0, "$count"] },
                    initialValue: "",
                    in: { $concat: ["$$value", "█"] }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 13: 시간 기반 버킷팅
// ============================================================

print("\n=== Example 13: 월별 주문 분석 ===");
print("월 추출 후 주문 수로 버킷팅\n");

db.orders.aggregate([
    {
        $addFields: {
            month: { $month: "$orderDate" },
            monthName: {
                $switch: {
                    branches: [
                        { case: { $eq: [{ $month: "$orderDate" }, 1] }, then: "January" },
                        { case: { $eq: [{ $month: "$orderDate" }, 2] }, then: "February" },
                        { case: { $eq: [{ $month: "$orderDate" }, 3] }, then: "March" },
                        { case: { $eq: [{ $month: "$orderDate" }, 4] }, then: "April" }
                    ],
                    default: "Other"
                }
            }
        }
    },
    {
        $group: {
            _id: "$monthName",
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" }
        }
    },
    { $sort: { _id: 1 } }
]).forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 제품 수익성 분석");
print("요구사항:");
print("  1. 각 제품의 수익과 수익률 계산");
print("  2. 수익성 카테고리 추가 (High >30%, Medium 20-30%, Low <20%)");
print("  3. $bucket을 사용해 수익률 범위별로 제품 그룹화");
print("  4. 버킷당 개수와 평균 수익률 표시\n");
print("해답:\n");

db.products.aggregate([
    // 1단계: 수익 계산 추가
    {
        $addFields: {
            profit: { $subtract: ["$price", "$cost"] },
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                    100
                ]
            },
            profitCategory: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $gte: [
                                    { $multiply: [
                                        { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                                        100
                                    ]},
                                    30
                                ]
                            },
                            then: "High"
                        },
                        {
                            case: {
                                $gte: [
                                    { $multiply: [
                                        { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                                        100
                                    ]},
                                    20
                                ]
                            },
                            then: "Medium"
                        }
                    ],
                    default: "Low"
                }
            }
        }
    },
    // 2단계: 수익률별 버킷팅
    {
        $bucket: {
            groupBy: "$profitMargin",
            boundaries: [0, 20, 30, 40, 100],
            default: "Other",
            output: {
                count: { $sum: 1 },
                products: { $push: "$name" },
                avgMargin: { $avg: "$profitMargin" },
                totalProfit: { $sum: "$profit" }
            }
        }
    }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
