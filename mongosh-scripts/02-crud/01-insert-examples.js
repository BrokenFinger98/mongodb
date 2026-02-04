/**
 * 01-insert-examples.js
 *
 * 주제: Create 작업 (insertOne, insertMany)
 * 학습 목표:
 * - insertOne()으로 단일 문서 삽입
 * - insertMany()로 여러 문서 삽입
 * - ordered vs unordered 삽입 옵션 이해
 * - 자동 생성되는 _id 필드 동작 이해
 *
 * RDB 비교:
 * - insertOne() ≈ INSERT INTO table VALUES (...)
 * - insertMany() ≈ INSERT INTO table VALUES (...), (...), (...)
 */

// ========================================
// 설정: learning 데이터베이스 사용
// ========================================

use learning;

// 깨끗한 시작을 위해 기존 데이터 정리
db.products.drop();
db.orders.drop();
db.users.drop();

print("\n=== Insert 예제 시작 ===\n");

// ========================================
// 예제 1: insertOne() - 단일 문서
// ========================================

print("--- 예제 1: insertOne() ---");

// 단일 제품 문서 삽입
// MongoDB는 _id를 제공하지 않으면 자동으로 생성합니다
const result1 = db.products.insertOne({
    name: "Laptop",
    price: 1500000,
    category: "Electronics",
    stock: 10,
    tags: ["computer", "portable"],
    specs: {
        cpu: "Intel i7",
        ram: "16GB",
        storage: "512GB SSD"
    },
    createdAt: new Date()
});

print("삽입된 문서 ID: " + result1.insertedId);
print("Acknowledged: " + result1.acknowledged);

// RDB 비교:
// INSERT INTO products (name, price, category, stock, created_at)
// VALUES ('Laptop', 1500000, 'Electronics', 10, NOW());

// ========================================
// 예제 2: insertOne() - 커스텀 _id
// ========================================

print("\n--- 예제 2: 커스텀 _id ---");

// 자신만의 _id를 지정할 수 있습니다 (프로덕션에서는 권장하지 않음)
db.products.insertOne({
    _id: "PROD-001",
    name: "Mouse",
    price: 25000,
    category: "Electronics",
    stock: 50,
    tags: ["accessories"],
    createdAt: new Date()
});

print("커스텀 _id를 가진 제품이 삽입되었습니다");

// ========================================
// 예제 3: insertMany() - 순차 삽입
// ========================================

print("\n--- 예제 3: insertMany() 순차(Ordered) ---");

// ordered: true (기본값) - 첫 번째 오류에서 중단
// 문서 #2가 실패하면, 문서 #3은 삽입되지 않습니다
const result3 = db.products.insertMany([
    {
        name: "Keyboard",
        price: 80000,
        category: "Electronics",
        stock: 30,
        tags: ["accessories", "mechanical"],
        createdAt: new Date()
    },
    {
        name: "Monitor",
        price: 350000,
        category: "Electronics",
        stock: 15,
        tags: ["display", "4K"],
        specs: { size: "27inch", resolution: "3840x2160" },
        createdAt: new Date()
    },
    {
        name: "Desk",
        price: 300000,
        category: "Furniture",
        stock: 5,
        tags: ["office"],
        dimensions: { width: 120, depth: 60, height: 75 },
        createdAt: new Date()
    }
], { ordered: true });

print(result3.insertedIds.length + "개의 문서가 삽입되었습니다");
print("삽입된 ID들: ");
printjson(result3.insertedIds);

// ========================================
// 예제 4: insertMany() - 비순차 삽입
// ========================================

print("\n--- 예제 4: insertMany() 비순차(Unordered) ---");

// ordered: false - 일부 문서가 실패해도 계속 진행
// 부분 성공이 허용되는 대량 임포트에 유용합니다
db.orders.insertMany([
    {
        orderNumber: "ORD-001",
        customerName: "김철수",
        items: [
            { productId: "PROD-001", name: "Mouse", quantity: 2, price: 25000 }
        ],
        totalAmount: 50000,
        status: "pending",
        createdAt: new Date()
    },
    {
        orderNumber: "ORD-002",
        customerName: "이영희",
        items: [
            { productId: "PROD-002", name: "Keyboard", quantity: 1, price: 80000 },
            { productId: "PROD-001", name: "Mouse", quantity: 1, price: 25000 }
        ],
        totalAmount: 105000,
        status: "completed",
        createdAt: new Date("2024-01-15")
    },
    {
        orderNumber: "ORD-003",
        customerName: "박민수",
        items: [
            { productId: "PROD-003", name: "Monitor", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000,
        status: "pending",
        createdAt: new Date()
    }
], { ordered: false });

print("주문이 성공적으로 삽입되었습니다");

// ========================================
// 예제 5: 중복 _id 처리
// ========================================

print("\n--- 예제 5: 중복 _id 오류 ---");

// _id는 고유해야 하므로 실패합니다
try {
    db.products.insertOne({
        _id: "PROD-001",  // 이미 존재함
        name: "Duplicate Product",
        price: 10000
    });
} catch (e) {
    print("오류: " + e.message);
    print("이유: _id는 고유해야 합니다");
}

// ========================================
// 예제 6: 대량 삽입 성능
// ========================================

print("\n--- 예제 6: 대량 삽입 (100명의 사용자) ---");

// 대량 삽입을 위한 100개의 사용자 문서 생성
const users = [];
for (let i = 1; i <= 100; i++) {
    users.push({
        userId: "USER-" + String(i).padStart(4, '0'),
        name: "사용자" + i,
        email: "user" + i + "@example.com",
        age: 20 + (i % 50),
        city: ["서울", "부산", "대구", "인천", "광주"][i % 5],
        registeredAt: new Date(),
        isActive: i % 3 !== 0  // 2/3의 사용자가 활성 상태
    });
}

const startTime = new Date();
const bulkResult = db.users.insertMany(users, { ordered: false });
const endTime = new Date();

print(bulkResult.insertedIds.length + "명의 사용자가 삽입되었습니다");
print("소요 시간: " + (endTime - startTime) + "ms");

// RDB 비교:
// INSERT INTO users (user_id, name, email, age, city, registered_at, is_active)
// VALUES (...), (...), (...) -- 100개의 행

// ========================================
// 예제 7: 중첩 문서 삽입
// ========================================

print("\n--- 예제 7: 중첩 문서 ---");

// MongoDB는 중첩/임베디드 문서 저장에 탁월합니다
// RDB에서는 외래 키를 사용한 여러 테이블이 필요합니다
db.orders.insertOne({
    orderNumber: "ORD-004",
    customer: {
        customerId: "CUST-001",
        name: "홍길동",
        email: "hong@example.com",
        address: {
            street: "강남대로 123",
            city: "서울",
            zipcode: "06000",
            country: "Korea"
        }
    },
    items: [
        {
            productId: "PROD-001",
            name: "Mouse",
            quantity: 3,
            unitPrice: 25000,
            subtotal: 75000
        },
        {
            productId: "PROD-002",
            name: "Keyboard",
            quantity: 1,
            unitPrice: 80000,
            subtotal: 80000
        }
    ],
    payment: {
        method: "credit_card",
        cardLastFour: "1234",
        transactionId: "TXN-123456"
    },
    totalAmount: 155000,
    status: "completed",
    createdAt: new Date(),
    updatedAt: new Date()
});

print("중첩 문서를 포함한 주문이 삽입되었습니다");

// RDB 비교: 4개 이상의 테이블이 필요합니다
// - orders (id, customer_id, total_amount, ...)
// - customers (id, name, email, address_id, ...)
// - addresses (id, street, city, zipcode, country)
// - order_items (id, order_id, product_id, quantity, ...)
// - payments (id, order_id, method, transaction_id, ...)

// ========================================
// 검증: 문서 수 확인
// ========================================

print("\n=== 검증 ===");
print("제품 수: " + db.products.countDocuments());
print("주문 수: " + db.orders.countDocuments());
print("사용자 수: " + db.users.countDocuments());

// 샘플 문서 표시
print("\n샘플 제품:");
printjson(db.products.findOne({ name: "Laptop" }));

print("\n중첩 데이터를 포함한 샘플 주문:");
printjson(db.orders.findOne({ orderNumber: "ORD-004" }));

print("\n=== Insert 예제 완료 ===\n");

// ========================================
// 핵심 요약
// ========================================

/*
1. insertOne() - 단일 문서, insertedId 반환
2. insertMany() - 여러 문서, insertedIds 배열 반환
3. ordered:true (기본값) - 순차 삽입, 오류 시 중단
4. ordered:false - 병렬 삽입, 오류 시 계속 진행
5. _id 자동 생성 - 제공하지 않으면 ObjectId() 생성
6. 중첩 문서 - 관련 데이터를 함께 저장 (비정규화)
7. 스키마 강제 없음 - 유연한 문서 구조

RDB vs MongoDB 삽입:
┌────────────────────┬──────────────────────┬────────────────────┐
│ 작업               │ RDB                  │ MongoDB            │
├────────────────────┼──────────────────────┼────────────────────┤
│ 단일 삽입          │ INSERT VALUES (...)  │ insertOne(doc)     │
│ 대량 삽입          │ INSERT VALUES (...)+ │ insertMany([docs]) │
│ 자동 ID            │ AUTO_INCREMENT       │ ObjectId()         │
│ 중첩 데이터        │ 여러 테이블+FK       │ 임베디드 문서      │
│ 트랜잭션           │ 안전성을 위해 필요   │ 단일 문서는 원자적 │
└────────────────────┴──────────────────────┴────────────────────┘
*/
