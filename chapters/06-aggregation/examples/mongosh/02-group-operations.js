/**
 * 02. $group 연산
 *
 * 학습 목표:
 * - $group: 필드별 문서 그룹화 (SQL GROUP BY와 동일)
 * - 누적 연산자: $sum, $avg, $count, $min, $max, $first, $last, $push, $addToSet
 * - 다중 필드 그룹화
 * - 통계 카운팅 및 집계
 *
 * SQL 비교:
 * SELECT customerId, COUNT(*), SUM(totalAmount) FROM orders GROUP BY customerId
 * ->
 * db.orders.aggregate([
 *   { $group: { _id: "$customerId", count: { $sum: 1 }, total: { $sum: "$totalAmount" } } }
 * ])
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 정리
db.orders.drop();
db.customers.drop();
db.products.drop();

// 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", email: "alice@test.com", city: "Seoul", status: "active", memberSince: new Date("2023-01-15") },
    { _id: "C002", name: "Bob", email: "bob@test.com", city: "Busan", status: "active", memberSince: new Date("2023-03-20") },
    { _id: "C003", name: "Charlie", email: "charlie@test.com", city: "Incheon", status: "inactive", memberSince: new Date("2023-05-10") },
    { _id: "C004", name: "David", email: "david@test.com", city: "Seoul", status: "active", memberSince: new Date("2023-07-01") },
    { _id: "C005", name: "Eve", email: "eve@test.com", city: "Seoul", status: "active", memberSince: new Date("2023-09-15") }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 80 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 30 },
    { _id: "P006", name: "Chair", category: "furniture", price: 180000, stock: 40 }
]);

db.orders.insertMany([
    {
        orderNumber: "ORD001",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000, category: "electronics" }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD002",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-01-20"),
        items: [
            { productId: "P002", productName: "Mouse", quantity: 2, price: 30000, category: "electronics" },
            { productId: "P003", productName: "Keyboard", quantity: 1, price: 80000, category: "electronics" }
        ],
        totalAmount: 140000,
        shippingFee: 3000
    },
    {
        orderNumber: "ORD003",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-02-05"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 1, price: 350000, category: "electronics" }
        ],
        totalAmount: 350000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD004",
        customerId: "C003",
        status: "pending",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000, category: "furniture" }
        ],
        totalAmount: 250000,
        shippingFee: 5000
    },
    {
        orderNumber: "ORD005",
        customerId: "C004",
        status: "cancelled",
        orderDate: new Date("2024-02-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000, category: "electronics" }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD006",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-03-01"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000, category: "furniture" },
            { productId: "P006", productName: "Chair", quantity: 2, price: 180000, category: "furniture" }
        ],
        totalAmount: 610000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD007",
        customerId: "C005",
        status: "completed",
        orderDate: new Date("2024-03-10"),
        items: [
            { productId: "P002", productName: "Mouse", quantity: 3, price: 30000, category: "electronics" }
        ],
        totalAmount: 90000,
        shippingFee: 3000
    },
    {
        orderNumber: "ORD008",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-03-15"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 2, price: 350000, category: "electronics" }
        ],
        totalAmount: 700000,
        shippingFee: 0
    }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// 예제 1: $sum을 사용한 기본 $group (카운트)
// ============================================================

print("\n=== 예제 1: 고객별 문서 카운트 ===");
print("SQL 동일: SELECT customerId, COUNT(*) as orderCount FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",           // customerId로 그룹화
            orderCount: { $sum: 1 }       // 문서 카운트
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 2: 필드 값을 사용한 $sum
// ============================================================

print("\n=== 예제 2: 고객별 총액 ===");
print("SQL 동일: SELECT customerId, COUNT(*), SUM(totalAmount) FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 3: $avg - 평균 계산
// ============================================================

print("\n=== 예제 3: 고객별 평균 주문 금액 ===");
print("SQL 동일: SELECT customerId, AVG(totalAmount) FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            avgOrderAmount: { $avg: "$totalAmount" },
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 4: $min과 $max
// ============================================================

print("\n=== 예제 4: 고객별 최소 및 최대 주문 금액 ===");
print("SQL 동일: SELECT customerId, MIN(totalAmount), MAX(totalAmount) FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            minOrder: { $min: "$totalAmount" },
            maxOrder: { $max: "$totalAmount" },
            avgOrder: { $avg: "$totalAmount" },
            totalOrders: { $sum: 1 }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 5: $first와 $last
// ============================================================

print("\n=== 예제 5: 고객별 첫 주문 및 마지막 주문 날짜 ===");
print("참고: $first와 $last는 문서 순서에 따라 달라지며, 보통 $sort와 함께 사용됨\n");

db.orders.aggregate([
    { $sort: { orderDate: 1 } },      // 날짜 기준 오름차순 정렬
    {
        $group: {
            _id: "$customerId",
            firstOrderDate: { $first: "$orderDate" },
            lastOrderDate: { $last: "$orderDate" },
            firstOrderNumber: { $first: "$orderNumber" },
            lastOrderNumber: { $last: "$orderNumber" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 6: $push - 값 배열 생성
// ============================================================

print("\n=== 예제 6: 고객별 모든 주문 번호 나열 ===");
print("SQL: 직접적으로 동일하지 않음, 배열 집계 필요\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            orderNumbers: { $push: "$orderNumber" },     // 모든 값 푸시 (중복 포함)
            orderDates: { $push: "$orderDate" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 7: $addToSet - 고유 값 배열 생성
// ============================================================

print("\n=== 예제 7: 고객별 고유 주문 상태 ===");
print("$addToSet은 고유 값만 포함하는 배열 생성\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            statuses: { $addToSet: "$status" },          // 고유 값만
            allOrderNumbers: { $push: "$orderNumber" },  // 모든 값
            orderCount: { $sum: 1 }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 8: 다중 필드 그룹화
// ============================================================

print("\n=== 예제 8: 상태 및 월별 그룹화 ===");
print("SQL 동일: SELECT status, MONTH(orderDate), COUNT(*), SUM(totalAmount) FROM orders GROUP BY status, MONTH(orderDate)\n");

db.orders.aggregate([
    {
        $group: {
            _id: {
                status: "$status",
                month: { $month: "$orderDate" }
            },
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" }
        }
    },
    { $sort: { "_id.month": 1, "_id.status": 1 } }
]).forEach(printjson);

// ============================================================
// 예제 9: 모든 문서 그룹화 (전체 집계)
// ============================================================

print("\n=== 예제 9: 전체 통계 ===");
print("SQL 동일: SELECT COUNT(*), SUM(totalAmount), AVG(totalAmount) FROM orders\n");

db.orders.aggregate([
    {
        $group: {
            _id: null,                              // null = 모든 문서를 함께 그룹화
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" },
            minOrder: { $min: "$totalAmount" },
            maxOrder: { $max: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 10: $push를 사용한 다중 누적
// ============================================================

print("\n=== 예제 10: 세부 정보가 포함된 고객 주문 요약 ===");
print("여러 필드를 객체로 푸시\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
            orders: {
                $push: {
                    orderNumber: "$orderNumber",
                    date: "$orderDate",
                    amount: "$totalAmount"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 11: 상태별 카운트
// ============================================================

print("\n=== 예제 11: 상태별 주문 카운트 ===");
print("SQL 동일: SELECT status, COUNT(*) FROM orders GROUP BY status\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$status",
            count: { $sum: 1 }
        }
    },
    { $sort: { count: -1 } }
]).forEach(printjson);

// ============================================================
// 예제 12: 실제 예제 - 고객 지출 분석
// ============================================================

print("\n=== 예제 12: 고객 지출 분석 (완료된 주문만) ===");
print("고객 구매 행동 분석\n");

db.orders.aggregate([
    // 완료된 주문만 필터링
    { $match: { status: "completed" } },
    // 고객별 그룹화
    {
        $group: {
            _id: "$customerId",
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" },
            minOrder: { $min: "$totalAmount" },
            maxOrder: { $max: "$totalAmount" },
            orderNumbers: { $push: "$orderNumber" }
        }
    },
    // 총 지출 기준 내림차순 정렬
    { $sort: { totalSpent: -1 } }
]).forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 주문 상태별 총 수익 찾기, 1개 이상의 주문이 있는 상태만 표시");
print("힌트: $group 사용 후 $match로 그룹 필터링\n");
print("해답:\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$status",
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgRevenue: { $avg: "$totalAmount" }
        }
    },
    {
        $match: {
            orderCount: { $gt: 1 }    // 그룹화 후 필터링 (SQL의 HAVING과 동일)
        }
    },
    { $sort: { totalRevenue: -1 } }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
