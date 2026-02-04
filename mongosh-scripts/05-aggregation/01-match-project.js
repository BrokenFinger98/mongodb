/**
 * 01. $match와 $project 기본
 *
 * 학습 목표:
 * - $match: 문서 필터링 (SQL WHERE와 동일)
 * - $project: 필드 선택 및 변환 (SQL SELECT와 동일)
 * - 필드 포함/제외
 * - 계산 필드 및 표현식
 *
 * SQL 비교:
 * SELECT name, email FROM users WHERE status = 'active'
 * ->
 * db.users.aggregate([
 *   { $match: { status: "active" } },
 *   { $project: { name: 1, email: 1 } }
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
    { _id: "C001", name: "Alice", email: "alice@test.com", city: "Seoul", status: "active" },
    { _id: "C002", name: "Bob", email: "bob@test.com", city: "Busan", status: "active" },
    { _id: "C003", name: "Charlie", email: "charlie@test.com", city: "Incheon", status: "inactive" },
    { _id: "C004", name: "David", email: "david@test.com", city: "Seoul", status: "active" }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 80 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 30 }
]);

db.orders.insertMany([
    {
        orderNumber: "ORD001",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000 }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD002",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P002", productName: "Mouse", quantity: 2, price: 30000 },
            { productId: "P003", productName: "Keyboard", quantity: 1, price: 80000 }
        ],
        totalAmount: 140000,
        shippingFee: 3000
    },
    {
        orderNumber: "ORD003",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-03-05"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD004",
        customerId: "C003",
        status: "pending",
        orderDate: new Date("2024-03-20"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000 }
        ],
        totalAmount: 250000,
        shippingFee: 5000
    },
    {
        orderNumber: "ORD005",
        customerId: "C004",
        status: "cancelled",
        orderDate: new Date("2024-03-25"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000 }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// 예제 1: 기본 $match - 문서 필터링
// ============================================================

print("\n=== 예제 1: 기본 $match ===");
print("SQL 동일: SELECT * FROM orders WHERE status = 'completed'\n");

db.orders.aggregate([
    { $match: { status: "completed" } }
]).forEach(printjson);

// ============================================================
// 예제 2: 여러 조건을 가진 $match
// ============================================================

print("\n=== 예제 2: 여러 조건을 가진 $match ===");
print("SQL 동일: SELECT * FROM orders WHERE status = 'completed' AND totalAmount >= 300000\n");

db.orders.aggregate([
    {
        $match: {
            status: "completed",
            totalAmount: { $gte: 300000 }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 3: 날짜 범위를 사용한 $match
// ============================================================

print("\n=== 예제 3: 날짜 범위를 사용한 $match ===");
print("SQL 동일: SELECT * FROM orders WHERE orderDate >= '2024-02-01' AND orderDate < '2024-04-01'\n");

db.orders.aggregate([
    {
        $match: {
            orderDate: {
                $gte: new Date("2024-02-01"),
                $lt: new Date("2024-04-01")
            }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 4: 기본 $project - 필드 포함
// ============================================================

print("\n=== 예제 4: 기본 $project (포함) ===");
print("SQL 동일: SELECT orderNumber, totalAmount FROM orders\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            _id: 0  // _id 제외
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 5: $project - 필드 제외
// ============================================================

print("\n=== 예제 5: $project (제외) ===");
print("특정 필드 제외 (items가 제외됨)\n");

db.orders.aggregate([
    {
        $project: {
            items: 0  // items 배열 제외
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 6: 계산 필드를 사용한 $project
// ============================================================

print("\n=== 예제 6: 계산 필드를 사용한 $project ===");
print("SQL 동일: SELECT orderNumber, totalAmount, shippingFee, (totalAmount + shippingFee) AS finalAmount\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            shippingFee: 1,
            finalAmount: { $add: ["$totalAmount", "$shippingFee"] }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 7: 중첩 필드 추출을 사용한 $project
// ============================================================

print("\n=== 예제 7: 중첩 필드 추출을 사용한 $project ===");
print("임베디드 문서에서 중첩 필드 추출\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            firstProductId: { $arrayElemAt: ["$items.productId", 0] },  // 첫 번째 요소 가져오기
            firstProductName: { $arrayElemAt: ["$items.productName", 0] }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 8: $project에서 문자열 조작
// ============================================================

print("\n=== 예제 8: 문자열 조작 ===");
print("문자열 필드 변환\n");

db.customers.aggregate([
    {
        $project: {
            name: 1,
            email: 1,
            upperName: { $toUpper: "$name" },
            lowerEmail: { $toLower: "$email" },
            nameLength: { $strLenCP: "$name" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 9: 날짜 필드 추출
// ============================================================

print("\n=== 예제 9: 날짜 필드 추출 ===");
print("날짜 필드에서 년, 월, 일 추출\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            orderDate: 1,
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            day: { $dayOfMonth: "$orderDate" },
            dayOfWeek: { $dayOfWeek: "$orderDate" }  // 1 = 일요일, 7 = 토요일
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 10: $match + $project 파이프라인
// ============================================================

print("\n=== 예제 10: $match + $project 파이프라인 ===");
print("SQL 동일: SELECT orderNumber, totalAmount FROM orders WHERE status = 'completed'\n");

db.orders.aggregate([
    // 단계 1: 필터링
    { $match: { status: "completed" } },
    // 단계 2: 필드 선택 및 계산
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            finalAmount: { $add: ["$totalAmount", "$shippingFee"] },
            orderMonth: { $month: "$orderDate" }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 11: $match를 사용한 복잡한 필터링
// ============================================================

print("\n=== 예제 11: 복잡한 필터링 ===");
print("SQL 동일: SELECT * FROM orders WHERE status IN ('completed', 'pending') AND totalAmount > 200000\n");

db.orders.aggregate([
    {
        $match: {
            status: { $in: ["completed", "pending"] },
            totalAmount: { $gt: 200000 }
        }
    },
    {
        $project: {
            orderNumber: 1,
            status: 1,
            totalAmount: 1,
            _id: 0
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 12: 수학 연산
// ============================================================

print("\n=== 예제 12: 수학 연산 ===");
print("할인 및 최종 가격 계산\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            price: 1,
            discount10: { $multiply: ["$price", 0.1] },
            discountedPrice: { $multiply: ["$price", 0.9] },
            priceInThousands: { $divide: ["$price", 1000] }
        }
    }
]).forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 서울에 거주하는 모든 활성 고객을 찾아 이름과 이메일만 표시하기 (_id 제외)");
print("해답:\n");

db.customers.aggregate([
    {
        $match: {
            status: "active",
            city: "Seoul"
        }
    },
    {
        $project: {
            _id: 0,
            name: 1,
            email: 1
        }
    }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
