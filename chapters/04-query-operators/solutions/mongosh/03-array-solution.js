/**
 * 해답 03: Array Operators - 배열 필드 쿼리
 *
 * 학습 포인트:
 * - $all: 배열에 모든 요소 포함 확인
 * - $elemMatch: 배열 요소가 여러 조건 동시 만족
 * - $size: 배열 길이 확인
 * - Projection에서 $elemMatch 활용
 */

// 1. $all 연산자 - 모든 태그 포함
db.products.find(
    {
        tags: { $all: ["mongodb", "database"] }  // tags 배열에 두 값 모두 포함
    },
    {
        name: 1,
        tags: 1,
        price: 1,
        _id: 0
    }
)

/**
 * 설명:
 * - $all은 배열에 지정된 모든 요소가 포함되어 있는지 확인
 * - 순서는 상관없음
 * - tags: ["mongodb", "nosql", "database"] → 매칭됨
 * - tags: ["mongodb", "sql"] → 매칭 안 됨 ("database" 없음)
 *
 * $in과의 차이:
 * - $in: 하나라도 포함되면 매칭
 * - $all: 모두 포함되어야 매칭
 */


// 2. $elemMatch 연산자 - 배열 요소 복합 조건
db.orders.find(
    {
        items: {
            $elemMatch: {
                quantity: { $gte: 5 },    // 수량 5개 이상
                price: { $lt: 10000 }      // 가격 10,000원 미만
            }
        }
    },
    {
        orderNumber: 1,
        customerName: 1,
        items: {
            $elemMatch: {  // Projection에서도 $elemMatch 사용
                quantity: { $gte: 5 },
                price: { $lt: 10000 }
            }
        },
        _id: 0
    }
)

/**
 * 설명:
 * - $elemMatch는 배열의 같은 요소가 여러 조건을 모두 만족해야 함
 *
 * 예시 데이터:
 * {
 *   orderNumber: "ORD-001",
 *   items: [
 *     { name: "A", quantity: 10, price: 5000 },  ✅ 매칭 (quantity >= 5 AND price < 10000)
 *     { name: "B", quantity: 2, price: 15000 }
 *   ]
 * }
 *
 * 잘못된 방법 (서로 다른 요소가 조건 만족 가능):
 * db.orders.find({
 *   "items.quantity": { $gte: 5 },
 *   "items.price": { $lt: 10000 }
 * })
 * // items[0].quantity = 10, items[1].price = 5000 이어도 매칭됨 (잘못된 결과)
 *
 * Projection에서 $elemMatch:
 * - 조건을 만족하는 첫 번째 배열 요소만 반환
 * - 모든 매칭 요소를 보려면 Aggregation의 $filter 사용
 */


// 3. $size 연산자 - 배열 크기
db.products.find({
    tags: { $size: 3 }  // tags 배열의 길이가 정확히 3
})

/**
 * 설명:
 * - $size는 정확한 배열 길이만 확인 가능
 * - 범위 조건 불가 (예: $size: { $gt: 3 } ❌)
 *
 * 배열 크기 범위 조건이 필요한 경우:
 * - 방법 1: tags.3 필드 존재 확인
 */

// tags 배열에 4개 이상 요소 (인덱스 3 존재)
db.products.find({
    "tags.3": { $exists: true }
})

// tags 배열에 3개 미만 요소 (인덱스 2 미존재)
db.products.find({
    "tags.2": { $exists: false }
})

/**
 * - 방법 2: Aggregation $size 사용
 */
db.products.aggregate([
    {
        $match: {
            $expr: { $gt: [{ $size: "$tags" }, 3] }  // tags 길이 > 3
        }
    }
])

/**
 * 종합 예제: 복잡한 배열 쿼리
 */
db.orders.find({
    // items 배열에 고가 상품(50,000원 이상) 포함
    "items.price": { $gte: 50000 },

    // items 배열에 수량 10개 이상이고 가격 20,000원 미만인 항목 포함
    items: {
        $elemMatch: {
            quantity: { $gte: 10 },
            price: { $lt: 20000 }
        }
    },

    // items 배열 크기 2개 이상
    "items.1": { $exists: true }
})
