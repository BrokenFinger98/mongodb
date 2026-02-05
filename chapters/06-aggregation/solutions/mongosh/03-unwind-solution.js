/**
 * Chapter 06 - Aggregation Framework
 * Solution 03: $unwind + $group으로 상품별 판매량 계산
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

print("테스트 데이터 준비 완료\n");

// Solution: $unwind + $group
const result = db.orders.aggregate([
    // 1단계: status가 "completed"인 주문만 필터링
    {
        $match: { status: "completed" }
    },

    // 2단계: items 배열 전개
    // 각 item마다 별도의 document가 생성됨
    {
        $unwind: "$items"
    },

    // 3단계: productId별로 그룹화
    {
        $group: {
            _id: "$items.productId",
            productName: { $first: "$items.productName" },  // 첫 번째 값 (모두 동일)
            totalQuantity: { $sum: "$items.quantity" },     // 수량 합계
            totalSales: {
                // 각 item의 (가격 * 수량)을 합산
                $sum: { $multiply: ["$items.price", "$items.quantity"] }
            }
        }
    },

    // 4단계: 매출액 내림차순 정렬
    {
        $sort: { totalSales: -1 }
    },

    // 5단계: 상위 5개만 반환
    {
        $limit: 5
    }
]);

print("베스트셀러 상품 TOP 5:");
print("=".repeat(70));
let rank = 1;
result.forEach(doc => {
    print(`\n${rank}위: ${doc.productName} (${doc._id})`);
    print(`  총 판매 수량: ${doc.totalQuantity}개`);
    print(`  총 매출액: ${doc.totalSales.toLocaleString()}원`);
    print(`  평균 판매 단가: ${Math.round(doc.totalSales / doc.totalQuantity).toLocaleString()}원`);
    rank++;
});

/**
 * 학습 포인트:
 *
 * 1. $unwind의 동작 방식
 *    입력: { items: [A, B, C] }
 *    출력: { items: A }, { items: B }, { items: C }
 *    → 배열의 각 요소마다 document 복제
 *
 * 2. $multiply 표현식
 *    - 배열 형태로 필드 전달: ["$field1", "$field2"]
 *    - $items.price와 $items.quantity 곱셈
 *
 * 3. $first vs $last
 *    - $first: 그룹 내 첫 번째 값
 *    - productName은 모든 document에서 동일하므로 $first 사용
 *
 * 4. $sort + $limit 조합
 *    - MongoDB가 Top-K 알고리즘으로 최적화
 *    - 모든 데이터를 정렬하지 않고 상위 5개만 유지
 *
 * 5. 전체 흐름
 *    orders (4개) → $unwind → items (9개)
 *                 → $group → products (4개)
 *                 → $sort → $limit → TOP 5
 */
