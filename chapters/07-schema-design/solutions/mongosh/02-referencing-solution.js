/**
 * Chapter 07 - Schema Design
 * Solution 02: Referencing 패턴으로 전자상거래 주문 설계
 */

// 컬렉션 초기화
db.customers.drop();
db.products.drop();
db.orders.drop();

print("전자상거래 Referencing 패턴 Solution");
print("=".repeat(70));

// Solution 1: 고객 데이터 생성
print("\n[ 고객 데이터 생성 ]");

const customer1Id = db.customers.insertOne({
    name: "홍길동",
    email: "hong@example.com",
    phone: "010-1234-5678",
    address: {
        street: "강남대로 123",
        city: "서울",
        zipcode: "06000"
    },
    createdAt: new Date("2024-01-10")
}).insertedId;

const customer2Id = db.customers.insertOne({
    name: "김철수",
    email: "kim@example.com",
    phone: "010-2345-6789",
    address: {
        street: "테헤란로 456",
        city: "서울",
        zipcode: "06100"
    },
    createdAt: new Date("2024-01-15")
}).insertedId;

const customer3Id = db.customers.insertOne({
    name: "이영희",
    email: "lee@example.com",
    phone: "010-3456-7890",
    address: {
        street: "판교로 789",
        city: "성남",
        zipcode: "13494"
    },
    createdAt: new Date("2024-01-20")
}).insertedId;

print(`고객 ${db.customers.countDocuments()}명 생성 완료`);

// Solution 2: 상품 데이터 생성
print("\n[ 상품 데이터 생성 ]");

const product1Id = db.products.insertOne({
    name: "노트북",
    price: 1500000,
    category: "electronics",
    stock: 50,
    description: "고성능 노트북",
    specs: {
        cpu: "Intel i7",
        ram: "16GB",
        storage: "512GB SSD"
    }
}).insertedId;

const product2Id = db.products.insertOne({
    name: "무선 마우스",
    price: 35000,
    category: "accessories",
    stock: 200,
    description: "Bluetooth 무선 마우스"
}).insertedId;

const product3Id = db.products.insertOne({
    name: "기계식 키보드",
    price: 120000,
    category: "accessories",
    stock: 100,
    description: "RGB 백라이트 기계식 키보드"
}).insertedId;

const product4Id = db.products.insertOne({
    name: "27인치 모니터",
    price: 350000,
    category: "display",
    stock: 75,
    description: "4K UHD 모니터"
}).insertedId;

const product5Id = db.products.insertOne({
    name: "노트북 가방",
    price: 45000,
    category: "accessories",
    stock: 150,
    description: "방수 노트북 가방"
}).insertedId;

print(`상품 ${db.products.countDocuments()}개 생성 완료`);

// Solution 3: 주문 데이터 생성 (Parent Reference 패턴)
print("\n[ 주문 데이터 생성 ]");

db.orders.insertOne({
    orderNumber: "ORD-2024-001",
    customerId: customer1Id,                    // 고객 참조
    items: [
        {
            productId: product1Id,              // 상품 참조
            productName: "노트북",               // 스냅샷 (주문 시점 정보)
            quantity: 1,
            price: 1500000                      // 주문 시점 가격
        },
        {
            productId: product2Id,
            productName: "무선 마우스",
            quantity: 2,
            price: 35000
        }
    ],
    totalAmount: 1570000,
    status: "completed",
    orderDate: new Date("2024-01-25T10:30:00Z"),
    shippingAddress: {
        street: "강남대로 123",
        city: "서울",
        zipcode: "06000"
    }
});

db.orders.insertOne({
    orderNumber: "ORD-2024-002",
    customerId: customer1Id,
    items: [
        {
            productId: product3Id,
            productName: "기계식 키보드",
            quantity: 1,
            price: 120000
        }
    ],
    totalAmount: 120000,
    status: "pending",
    orderDate: new Date("2024-02-01T14:00:00Z"),
    shippingAddress: {
        street: "강남대로 123",
        city: "서울",
        zipcode: "06000"
    }
});

db.orders.insertOne({
    orderNumber: "ORD-2024-003",
    customerId: customer2Id,
    items: [
        {
            productId: product1Id,
            productName: "노트북",
            quantity: 1,
            price: 1500000
        },
        {
            productId: product4Id,
            productName: "27인치 모니터",
            quantity: 1,
            price: 350000
        }
    ],
    totalAmount: 1850000,
    status: "completed",
    orderDate: new Date("2024-02-02T11:00:00Z"),
    shippingAddress: {
        street: "테헤란로 456",
        city: "서울",
        zipcode: "06100"
    }
});

db.orders.insertOne({
    orderNumber: "ORD-2024-004",
    customerId: customer3Id,
    items: [
        {
            productId: product2Id,
            productName: "무선 마우스",
            quantity: 3,
            price: 35000
        },
        {
            productId: product5Id,
            productName: "노트북 가방",
            quantity: 1,
            price: 45000
        }
    ],
    totalAmount: 150000,
    status: "shipped",
    orderDate: new Date("2024-02-03T09:15:00Z"),
    shippingAddress: {
        street: "판교로 789",
        city: "성남",
        zipcode: "13494"
    }
});

print(`주문 ${db.orders.countDocuments()}건 생성 완료`);

// Solution 4: $lookup으로 주문 상세 조회
print("\n[ $lookup으로 주문 상세 조회 ]");

const orderDetail = db.orders.aggregate([
    { $match: { orderNumber: "ORD-2024-001" } },

    // 고객 정보 조인
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },

    // 최종 프로젝션
    {
        $project: {
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1,
            status: 1,
            "customer.name": 1,
            "customer.email": 1,
            items: 1
        }
    }
]).toArray();

print("\n주문 상세 정보:");
printjson(orderDetail[0]);

// Solution 5: 고객별 주문 내역 조회
print("\n[ 고객별 주문 내역: 홍길동 ]");

const customerOrders = db.orders.find(
    { customerId: customer1Id },
    { orderNumber: 1, orderDate: 1, totalAmount: 1, status: 1 }
).sort({ orderDate: -1 });

customerOrders.forEach(order => {
    print(`주문번호: ${order.orderNumber}`);
    print(`  일자: ${order.orderDate.toISOString().split('T')[0]}`);
    print(`  금액: ${order.totalAmount.toLocaleString()}원`);
    print(`  상태: ${order.status}\n`);
});

// Solution 6: 특정 상품이 포함된 모든 주문 찾기
print("[ 특정 상품이 포함된 주문: 노트북 ]");

const ordersWithProduct = db.orders.find(
    { "items.productId": product1Id },
    { orderNumber: 1, orderDate: 1, "customer.name": 1 }
);

print(`노트북이 포함된 주문: ${ordersWithProduct.count()}건`);
ordersWithProduct.forEach(order => {
    print(`- ${order.orderNumber}`);
});

// Solution 7: 상품 가격 변경 후 확인
print("\n[ 상품 가격 변경 ]");

print("현재 노트북 가격:", db.products.findOne({ _id: product1Id }).price);

db.products.updateOne(
    { _id: product1Id },
    { $set: { price: 1600000 } }
);

print("변경된 노트북 가격:", db.products.findOne({ _id: product1Id }).price);

const orderAfterPriceChange = db.orders.findOne({ orderNumber: "ORD-2024-001" });
const laptopInOrder = orderAfterPriceChange.items.find(item =>
    item.productId.equals(product1Id)
);

print("주문 내 노트북 가격 (변경 전 가격 유지):", laptopInOrder.price);

// Solution 8: 고객별 구매 통계 (Aggregation)
print("\n[ 고객별 구매 통계 ]");

const customerStats = db.orders.aggregate([
    { $match: { status: "completed" } },
    {
        $group: {
            _id: "$customerId",
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    },
    {
        $lookup: {
            from: "customers",
            localField: "_id",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    {
        $project: {
            _id: 0,
            customerName: "$customer.name",
            email: "$customer.email",
            totalOrders: 1,
            totalSpent: 1,
            avgOrderAmount: { $divide: ["$totalSpent", "$totalOrders"] }
        }
    },
    { $sort: { totalSpent: -1 } }
]);

print("구매 통계:");
customerStats.forEach(stat => {
    print(`\n고객: ${stat.customerName}`);
    print(`  총 주문: ${stat.totalOrders}건`);
    print(`  총 구매액: ${stat.totalSpent.toLocaleString()}원`);
    print(`  평균 주문액: ${Math.round(stat.avgOrderAmount).toLocaleString()}원`);
});

/**
 * 학습 포인트:
 *
 * 1. Referencing 패턴의 장점
 *    - 데이터 중복 없음 (정규화)
 *    - 각 엔티티 독립적 관리
 *    - Document 크기 제한 회피
 *
 * 2. Referencing 패턴의 단점
 *    - 여러 쿼리 또는 $lookup 필요 (성능 저하)
 *    - 참조 무결성 자동 보장 안 됨 (애플리케이션 책임)
 *
 * 3. Parent Reference vs Child Reference
 *    - Parent Reference: 자식이 부모 ID 저장 (1:Many에 유리)
 *    - Child Reference: 부모가 자식 ID 배열 저장 (1:Few에 유리)
 *    - 이 예제는 Parent Reference 사용
 *
 * 4. 스냅샷 패턴 (Snapshot)
 *    - 주문 시점의 상품 정보 저장 (price, productName)
 *    - 상품 정보가 변경되어도 주문 데이터는 변경 안 됨
 *    - 이력 관리에 유용
 *
 * 5. 언제 Referencing을 사용하나?
 *    - 데이터가 독립적으로 조회될 때
 *    - 관계가 1:Many (Many가 큼)일 때
 *    - 하위 데이터가 자주 변경될 때
 *
 * 6. 인덱스 생성 권장
 *    - customerId: 고객별 주문 조회용
 *    - items.productId: 상품별 주문 조회용
 */

print("\n권장 인덱스:");
print("db.orders.createIndex({ customerId: 1, orderDate: -1 })");
print("db.orders.createIndex({ 'items.productId': 1 })");
print("db.orders.createIndex({ status: 1 })");
