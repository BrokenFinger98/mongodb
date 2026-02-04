/**
 * Chapter 04: Query Operators - Logical Operators (논리 연산자)
 *
 * 다루는 연산자:
 * - $and: 논리 AND로 쿼리 절 결합
 * - $or: 논리 OR로 쿼리 절 결합
 * - $not: 쿼리 표현식의 효과를 반전
 * - $nor: 논리 NOR로 쿼리 절 결합 (not or)
 */

// learning 데이터베이스로 전환
use learningdb;

// 이전 데이터 정리
db.orders.drop();

// 샘플 주문 데이터 삽입
db.orders.insertMany([
    {
        orderId: "ORD-001",
        customerId: "CUST-101",
        customerName: "Hong Gildong",
        status: "completed",
        totalAmount: 150000,
        items: [
            { productName: "Laptop", quantity: 1, price: 150000 }
        ],
        orderDate: new Date("2024-01-15"),
        isPaid: true,
        shippingCity: "Seoul"
    },
    {
        orderId: "ORD-002",
        customerId: "CUST-102",
        customerName: "Kim Younghee",
        status: "pending",
        totalAmount: 45000,
        items: [
            { productName: "Mouse", quantity: 2, price: 25000 },
            { productName: "Keyboard", quantity: 1, price: 20000 }
        ],
        orderDate: new Date("2024-01-20"),
        isPaid: false,
        shippingCity: "Busan"
    },
    {
        orderId: "ORD-003",
        customerId: "CUST-103",
        customerName: "Lee Cheolsu",
        status: "processing",
        totalAmount: 320000,
        items: [
            { productName: "Monitor", quantity: 2, price: 160000 }
        ],
        orderDate: new Date("2024-01-22"),
        isPaid: true,
        shippingCity: "Seoul"
    },
    {
        orderId: "ORD-004",
        customerId: "CUST-104",
        customerName: "Park Jimin",
        status: "cancelled",
        totalAmount: 80000,
        items: [
            { productName: "Keyboard", quantity: 1, price: 80000 }
        ],
        orderDate: new Date("2024-01-25"),
        isPaid: false,
        shippingCity: "Incheon"
    },
    {
        orderId: "ORD-005",
        customerId: "CUST-105",
        customerName: "Choi Minsoo",
        status: "completed",
        totalAmount: 250000,
        items: [
            { productName: "Webcam", quantity: 1, price: 120000 },
            { productName: "Microphone", quantity: 1, price: 130000 }
        ],
        orderDate: new Date("2024-01-28"),
        isPaid: true,
        shippingCity: "Daegu"
    },
    {
        orderId: "ORD-006",
        customerId: "CUST-106",
        customerName: "Jung Sora",
        status: "pending",
        totalAmount: 180000,
        items: [
            { productName: "Chair", quantity: 1, price: 180000 }
        ],
        orderDate: new Date("2024-02-01"),
        isPaid: true,
        shippingCity: "Seoul"
    }
]);

print("\n========================================");
print("1. $and - 명시적 AND (두 조건 모두 참)");
print("SQL: WHERE status = 'completed' AND totalAmount > 200000");
print("========================================");
db.orders.find(
    {
        $and: [
            { status: "completed" },
            { totalAmount: { $gt: 200000 } }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, totalAmount: 1, _id: 0 }
);

// 참고: 암시적 AND (더 일반적)
print("\n[암시적 AND - 동일한 결과]");
db.orders.find(
    {
        status: "completed",
        totalAmount: { $gt: 200000 }
    },
    { orderId: 1, customerName: 1, status: 1, totalAmount: 1, _id: 0 }
);

print("\n========================================");
print("2. $and - 동일한 필드에 여러 조건이 필요할 때");
print("SQL: WHERE totalAmount >= 100000 AND totalAmount <= 250000");
print("========================================");
db.orders.find(
    {
        $and: [
            { totalAmount: { $gte: 100000 } },
            { totalAmount: { $lte: 250000 } }
        ]
    },
    { orderId: 1, customerName: 1, totalAmount: 1, _id: 0 }
).sort({ totalAmount: 1 });

// 참고: 더 간단하게 작성할 수도 있음
print("\n[간단한 버전 - 동일한 결과]");
db.orders.find(
    { totalAmount: { $gte: 100000, $lte: 250000 } },
    { orderId: 1, customerName: 1, totalAmount: 1, _id: 0 }
).sort({ totalAmount: 1 });

print("\n========================================");
print("3. $or - 조건 중 하나만 참이면 됨");
print("SQL: WHERE status = 'pending' OR status = 'processing'");
print("========================================");
db.orders.find(
    {
        $or: [
            { status: "pending" },
            { status: "processing" }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, _id: 0 }
);

print("\n========================================");
print("4. $or - 서로 다른 필드");
print("SQL: WHERE totalAmount > 200000 OR shippingCity = 'Seoul'");
print("========================================");
db.orders.find(
    {
        $or: [
            { totalAmount: { $gt: 200000 } },
            { shippingCity: "Seoul" }
        ]
    },
    { orderId: 1, customerName: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("5. $and와 $or 결합");
print("SQL: WHERE isPaid = true AND (status = 'completed' OR status = 'processing')");
print("========================================");
db.orders.find(
    {
        isPaid: true,
        $or: [
            { status: "completed" },
            { status: "processing" }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, isPaid: 1, _id: 0 }
);

print("\n========================================");
print("6. 여러 $or를 사용한 복잡한 조건");
print("SQL: WHERE (status = 'completed' OR status = 'processing') AND (totalAmount > 150000 OR shippingCity = 'Seoul')");
print("========================================");
db.orders.find(
    {
        $and: [
            {
                $or: [
                    { status: "completed" },
                    { status: "processing" }
                ]
            },
            {
                $or: [
                    { totalAmount: { $gt: 150000 } },
                    { shippingCity: "Seoul" }
                ]
            }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("7. $not - 쿼리 표현식 반전");
print("SQL: WHERE NOT (totalAmount > 200000)");
print("참고: WHERE totalAmount <= 200000과 동일");
print("========================================");
db.orders.find(
    { totalAmount: { $not: { $gt: 200000 } } },
    { orderId: 1, customerName: 1, totalAmount: 1, _id: 0 }
).sort({ totalAmount: 1 });

print("\n========================================");
print("8. $not과 정규 표현식");
print("SQL: WHERE NOT REGEXP_LIKE(customerName, '^Kim')");
print("========================================");
db.orders.find(
    { customerName: { $not: /^Kim/ } },
    { orderId: 1, customerName: 1, _id: 0 }
);

print("\n========================================");
print("9. $nor - 어떤 조건도 참이 아님");
print("SQL: WHERE NOT (status = 'cancelled' OR isPaid = false)");
print("참고: 결제 완료되고 취소되지 않은 주문만 반환");
print("========================================");
db.orders.find(
    {
        $nor: [
            { status: "cancelled" },
            { isPaid: false }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, isPaid: 1, _id: 0 }
);

print("\n========================================");
print("10. $nor과 여러 조건");
print("SQL: WHERE NOT (totalAmount < 100000 OR shippingCity = 'Busan')");
print("========================================");
db.orders.find(
    {
        $nor: [
            { totalAmount: { $lt: 100000 } },
            { shippingCity: "Busan" }
        ]
    },
    { orderId: 1, customerName: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("11. 실전 예제: 문제가 있는 주문 찾기");
print("조건: (status = 'pending' OR status = 'processing') AND isPaid = false");
print("========================================");
db.orders.find(
    {
        $or: [
            { status: "pending" },
            { status: "processing" }
        ],
        isPaid: false
    },
    { orderId: 1, customerName: 1, status: 1, isPaid: 1, totalAmount: 1, _id: 0 }
);

print("\n========================================");
print("12. 실전 예제: 주요 도시의 고액 주문");
print("조건: totalAmount >= 150000 AND shippingCity IN ('Seoul', 'Busan')");
print("========================================");
db.orders.find(
    {
        totalAmount: { $gte: 150000 },
        shippingCity: { $in: ["Seoul", "Busan"] }
    },
    { orderId: 1, customerName: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("예상 출력 요약:");
print("========================================");
print("- 총 주문: 6개");
print("- Completed AND > 200000: 1개 (ORD-005)");
print("- Pending OR Processing: 3개");
print("- Paid AND (Completed OR Processing): 2개");
print("- NOR (cancelled OR unpaid): 3개");
print("- 문제 있는 주문 (pending/processing + unpaid): 1개 (ORD-002)");
