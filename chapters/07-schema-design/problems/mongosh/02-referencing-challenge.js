/**
 * Chapter 07 - Schema Design
 * Problem 02: Referencing 패턴으로 전자상거래 주문 설계
 *
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 1. 고객(customers), 상품(products), 주문(orders) 컬렉션 분리
 * 2. 주문에서 고객과 상품을 ObjectId로 참조
 * 3. $lookup을 사용하여 주문 상세 정보 조회
 * 4. 고객별 주문 내역 조회
 * 5. 상품 정보 업데이트 시 주문에 자동 반영되지 않음을 확인
 *
 * 학습 목표:
 * - Referencing 패턴의 장단점 이해
 * - Parent Reference vs Child Reference
 * - $lookup을 사용한 JOIN
 * - 참조 무결성 관리의 필요성
 */

// 컬렉션 초기화
db.customers.drop();
db.products.drop();
db.orders.drop();

print("전자상거래 Referencing 패턴 실습");
print("=".repeat(70));

// TODO 1: 고객 데이터 생성
// 힌트: 고객은 독립적인 엔티티

const customer1 = {
    // TODO: 필드 정의
    // name: "홍길동",
    // email: "hong@example.com",
    // phone: "010-1234-5678",
    // address: {
    //     street: "강남대로 123",
    //     city: "서울",
    //     zipcode: "12345"
    // },
    // createdAt: new Date()
};

// const customerId1 = db.customers.insertOne(customer1).insertedId;

// TODO 2: 상품 데이터 생성
// 힌트: 상품도 독립적으로 관리

const product1 = {
    // TODO: 필드 정의
    // name: "노트북",
    // price: 1500000,
    // category: "electronics",
    // stock: 50,
    // description: "고성능 노트북"
};

// const productId1 = db.products.insertOne(product1).insertedId;

// TODO 3: 주문 데이터 생성 (Parent Reference 패턴)
// 힌트: customerId와 items[].productId로 참조

const order1 = {
    // TODO: 필드 정의
    // orderNumber: "ORD-2024-001",
    // customerId: customerId1,        // 고객 참조
    // items: [
    //     {
    //         productId: productId1,   // 상품 참조
    //         quantity: 1,
    //         price: 1500000           // 주문 시점 가격 저장 (중복)
    //     }
    // ],
    // totalAmount: 1500000,
    // status: "pending",
    // orderDate: new Date()
};

// db.orders.insertOne(order1);

// TODO 4: $lookup으로 주문 상세 조회
// 힌트: customers와 products를 각각 lookup

// const orderDetail = db.orders.aggregate([
//     { $match: { orderNumber: "ORD-2024-001" } },
//     {
//         $lookup: {
//             from: "customers",
//             localField: "customerId",
//             foreignField: "_id",
//             as: "customer"
//         }
//     },
//     { $unwind: "$customer" },
//     // TODO: products도 lookup
// ]);

// TODO 5: 고객별 주문 내역 조회
// 힌트: orders에서 customerId로 필터링

// const customerOrders = db.orders.find({ customerId: customerId1 });

// TODO 6: 상품 가격 변경 후 주문 데이터 확인
// 힌트: 주문에는 주문 시점 가격이 저장되어 있어 영향 없음

// db.products.updateOne(
//     { _id: productId1 },
//     { $set: { price: 1600000 } }
// );

// const orderAfterPriceChange = db.orders.findOne({ orderNumber: "ORD-2024-001" });
// 주문의 price는 여전히 1500000

print("\n미션:");
print("1. 고객 3명, 상품 5개 생성");
print("2. 각 고객당 주문 2-3건 생성");
print("3. 특정 고객의 모든 주문 조회 (고객 정보 포함)");
print("4. 특정 상품이 포함된 모든 주문 찾기");
print("5. Referencing 패턴의 장단점 정리");
