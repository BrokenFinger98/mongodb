/**
 * Chapter 06 - Aggregation Framework
 * Problem 03: $unwind + $group으로 상품별 판매량 계산
 *
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 1. orders 컬렉션의 items 배열을 전개 ($unwind)
 * 2. productId별로 그룹화
 * 3. 각 상품의 총 판매 수량과 총 매출액 계산
 * 4. 매출액 기준 내림차순 정렬
 * 5. 상위 5개 상품만 반환
 *
 * 학습 목표:
 * - $unwind로 배열 요소를 개별 문서로 전개
 * - $multiply로 수량 * 가격 계산
 * - $limit으로 결과 제한
 */

// 데이터 준비
db.orders.drop();

db.orders.insertMany([
    {
        orderNumber: "ORD001",
        customerId: ObjectId(),
        items: [
            { productId: "P001", productName: "노트북", price: 1500000, quantity: 1 },
            { productId: "P002", productName: "마우스", price: 30000, quantity: 2 }
        ],
        status: "completed"
    },
    {
        orderNumber: "ORD002",
        customerId: ObjectId(),
        items: [
            { productId: "P001", productName: "노트북", price: 1500000, quantity: 2 },
            { productId: "P003", productName: "키보드", price: 80000, quantity: 1 }
        ],
        status: "completed"
    },
    {
        orderNumber: "ORD003",
        customerId: ObjectId(),
        items: [
            { productId: "P002", productName: "마우스", price: 30000, quantity: 3 },
            { productId: "P004", productName: "모니터", price: 300000, quantity: 1 }
        ],
        status: "completed"
    },
    {
        orderNumber: "ORD004",
        customerId: ObjectId(),
        items: [
            { productId: "P003", productName: "키보드", price: 80000, quantity: 2 },
            { productId: "P001", productName: "노트북", price: 1500000, quantity: 1 }
        ],
        status: "completed"
    }
]);

print("테스트 데이터 준비 완료");

// TODO: $unwind와 $group을 사용하여 상품별 판매 통계 계산
// 힌트: $unwind → $group (with $multiply) → $sort → $limit

const result = db.orders.aggregate([
    // 1단계: status가 "completed"인 주문만 필터링
    // { $match: { /* 조건 */ } },

    // 2단계: items 배열 전개
    // { $unwind: /* 배열 필드 */ },

    // 3단계: productId별로 그룹화
    // {
    //     $group: {
    //         _id: "$items.productId",
    //         productName: { $first: "$items.productName" },
    //         totalQuantity: { /* 수량 합계 */ },
    //         totalSales: {
    //             $sum: { $multiply: [ /* 가격 * 수량 */ ] }
    //         }
    //     }
    // },

    // 4단계: 매출액 내림차순 정렬
    // { $sort: { /* 정렬 기준 */ } },

    // 5단계: 상위 5개만 반환
    // { $limit: 5 }
]);

print("\n베스트셀러 상품 TOP 5:");
result.forEach(doc => printjson(doc));
