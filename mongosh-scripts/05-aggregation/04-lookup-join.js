/**
 * 04. $lookup - JOIN 연산
 *
 * 학습 목표:
 * - $lookup: 컬렉션 조인 (SQL JOIN과 동일)
 * - Left outer join 패턴
 * - 여러 컬렉션 조인
 * - 중첩 lookup
 * - 성능 고려사항
 *
 * SQL 비교:
 * SELECT * FROM orders LEFT JOIN customers ON orders.customerId = customers._id
 * ->
 * db.orders.aggregate([
 *   { $lookup: {
 *       from: "customers",
 *       localField: "customerId",
 *       foreignField: "_id",
 *       as: "customerInfo"
 *   }}
 * ])
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 데이터 정리
db.orders.drop();
db.customers.drop();
db.products.drop();
db.reviews.drop();

// 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", email: "alice@test.com", city: "Seoul", status: "active" },
    { _id: "C002", name: "Bob", email: "bob@test.com", city: "Busan", status: "active" },
    { _id: "C003", name: "Charlie", email: "charlie@test.com", city: "Incheon", status: "inactive" },
    { _id: "C004", name: "David", email: "david@test.com", city: "Seoul", status: "active" },
    { _id: "C005", name: "Eve", email: "eve@test.com", city: "Seoul", status: "active" }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50, brand: "TechCorp" },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200, brand: "TechCorp" },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150, brand: "TechCorp" },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 80, brand: "ViewMax" },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 30, brand: "OfficePro" }
]);

db.orders.insertMany([
    {
        _id: "O001",
        orderNumber: "ORD001",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", quantity: 1, price: 1200000 },
            { productId: "P002", quantity: 2, price: 30000 }
        ],
        totalAmount: 1260000
    },
    {
        _id: "O002",
        orderNumber: "ORD002",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P003", quantity: 1, price: 80000 }
        ],
        totalAmount: 80000
    },
    {
        _id: "O003",
        orderNumber: "ORD003",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-03-05"),
        items: [
            { productId: "P004", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000
    },
    {
        _id: "O004",
        orderNumber: "ORD004",
        customerId: "C003",
        status: "pending",
        orderDate: new Date("2024-03-20"),
        items: [
            { productId: "P005", quantity: 1, price: 250000 }
        ],
        totalAmount: 250000
    },
    {
        _id: "O005",
        orderNumber: "ORD005",
        customerId: "C004",
        status: "cancelled",
        orderDate: new Date("2024-03-25"),
        items: [
            { productId: "P001", quantity: 1, price: 1200000 }
        ],
        totalAmount: 1200000
    }
]);

db.reviews.insertMany([
    { _id: "R001", productId: "P001", customerId: "C001", rating: 5, comment: "Excellent laptop!", date: new Date("2024-01-20") },
    { _id: "R002", productId: "P001", customerId: "C004", rating: 4, comment: "Good performance", date: new Date("2024-03-30") },
    { _id: "R003", productId: "P002", customerId: "C001", rating: 5, comment: "Great mouse", date: new Date("2024-01-22") },
    { _id: "R004", productId: "P003", customerId: "C002", rating: 4, comment: "Nice keyboard", date: new Date("2024-02-15") },
    { _id: "R005", productId: "P004", customerId: "C001", rating: 5, comment: "Perfect monitor", date: new Date("2024-03-10") }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// Example 1: 기본 $lookup - 주문과 고객 조인
// ============================================================

print("\n=== Example 1: 기본 lookup - 고객 정보가 포함된 주문 ===");
print("SQL 동일 구문: SELECT * FROM orders LEFT JOIN customers ON orders.customerId = customers._id\n");

db.orders.aggregate([
    {
        $lookup: {
            from: "customers",           // 조인할 컬렉션
            localField: "customerId",    // orders의 필드
            foreignField: "_id",         // customers의 필드
            as: "customerInfo"           // 출력 배열 필드 이름
        }
    },
    { $limit: 2 }
]).forEach(printjson);

// ============================================================
// Example 2: lookup 결과 펼치기 (1:1 관계)
// ============================================================

print("\n=== Example 2: 고객 정보 펼치기 (배열을 객체로 변환) ===");
print("customerInfo를 배열에서 단일 객체로 변환\n");

db.orders.aggregate([
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customerInfo"
        }
    },
    {
        $unwind: "$customerInfo"        // 배열을 객체로 변환
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            customerName: "$customerInfo.name",
            customerEmail: "$customerInfo.email",
            customerCity: "$customerInfo.city"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 3: 반대 방향 lookup (고객에서 주문으로)
// ============================================================

print("\n=== Example 3: 고객과 그들의 주문 ===");
print("SQL 동일 구문: SELECT * FROM customers LEFT JOIN orders ON customers._id = orders.customerId\n");

db.customers.aggregate([
    {
        $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "customerId",
            as: "orders"
        }
    },
    {
        $project: {
            name: 1,
            email: 1,
            orderCount: { $size: "$orders" },        // 주문 수 계산
            totalSpent: { $sum: "$orders.totalAmount" }  // 금액 합계
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: 여러 개의 lookup (체인 조인)
// ============================================================

print("\n=== Example 4: 고객과 제품 세부정보가 포함된 주문 ===");
print("여러 컬렉션을 순차적으로 조인\n");

db.orders.aggregate([
    // 고객과 조인
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    // 아이템을 펼쳐서 각 아이템을 제품과 조인
    { $unwind: "$items" },
    // 제품과 조인
    {
        $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "productDetails"
        }
    },
    { $unwind: "$productDetails" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: "$customer.name",
            productName: "$productDetails.name",
            category: "$productDetails.category",
            quantity: "$items.quantity",
            price: "$items.price"
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 5: 파이프라인이 포함된 고급 lookup
// ============================================================

print("\n=== Example 5: 파이프라인이 포함된 lookup (조인된 데이터 필터링) ===");
print("파이프라인을 사용해 조인된 문서를 필터링하고 변환\n");

db.customers.aggregate([
    {
        $lookup: {
            from: "orders",
            let: { custId: "$_id" },     // 변수 정의
            pipeline: [
                {
                    $match: {
                        $expr: {
                            $and: [
                                { $eq: ["$customerId", "$$custId"] },
                                { $eq: ["$status", "completed"] }
                            ]
                        }
                    }
                },
                {
                    $project: {
                        orderNumber: 1,
                        totalAmount: 1,
                        orderDate: 1
                    }
                }
            ],
            as: "completedOrders"
        }
    },
    {
        $project: {
            name: 1,
            email: 1,
            completedOrderCount: { $size: "$completedOrders" },
            totalRevenue: { $sum: "$completedOrders.totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: 제품과 리뷰
// ============================================================

print("\n=== Example 6: 제품과 그들의 리뷰 ===");
print("제품을 리뷰와 조인 (1:다)\n");

db.products.aggregate([
    {
        $lookup: {
            from: "reviews",
            localField: "_id",
            foreignField: "productId",
            as: "reviews"
        }
    },
    {
        $project: {
            name: 1,
            category: 1,
            price: 1,
            reviewCount: { $size: "$reviews" },
            avgRating: { $avg: "$reviews.rating" },
            reviews: {
                $map: {
                    input: "$reviews",
                    as: "review",
                    in: {
                        rating: "$$review.rating",
                        comment: "$$review.comment"
                    }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: Self-lookup (계층적 데이터)
// ============================================================

print("\n=== Example 7: 같은 도시의 고객 찾기 ===");
print("Self-join으로 관련 문서 찾기\n");

db.customers.aggregate([
    {
        $lookup: {
            from: "customers",
            let: { city: "$city", custId: "$_id" },
            pipeline: [
                {
                    $match: {
                        $expr: {
                            $and: [
                                { $eq: ["$city", "$$city"] },
                                { $ne: ["$_id", "$$custId"] }  // 자기 자신 제외
                            ]
                        }
                    }
                },
                {
                    $project: { name: 1, email: 1 }
                }
            ],
            as: "sameCityCustomers"
        }
    },
    {
        $match: {
            "sameCityCustomers.0": { $exists: true }  // 같은 도시에 다른 고객이 있는 경우만
        }
    },
    {
        $project: {
            name: 1,
            city: 1,
            sameCityCustomers: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: 파이프라인 내에서 집계가 포함된 lookup
// ============================================================

print("\n=== Example 8: 주문 통계가 포함된 고객 ===");
print("lookup 파이프라인에서 집계 데이터 계산\n");

db.customers.aggregate([
    {
        $lookup: {
            from: "orders",
            let: { custId: "$_id" },
            pipeline: [
                { $match: { $expr: { $eq: ["$customerId", "$$custId"] } } },
                {
                    $group: {
                        _id: null,
                        totalOrders: { $sum: 1 },
                        totalSpent: { $sum: "$totalAmount" },
                        avgOrderValue: { $avg: "$totalAmount" }
                    }
                }
            ],
            as: "orderStats"
        }
    },
    { $unwind: { path: "$orderStats", preserveNullAndEmptyArrays: true } },
    {
        $project: {
            name: 1,
            email: 1,
            city: 1,
            totalOrders: { $ifNull: ["$orderStats.totalOrders", 0] },
            totalSpent: { $ifNull: ["$orderStats.totalSpent", 0] },
            avgOrderValue: { $ifNull: ["$orderStats.avgOrderValue", 0] }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: 다대다 관계
// ============================================================

print("\n=== Example 9: 고객이 주문한 제품 ===");
print("주문 아이템을 통해 제품 찾기\n");

db.customers.aggregate([
    // 주문 조인
    {
        $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "customerId",
            as: "orders"
        }
    },
    // 주문과 아이템 펼치기
    { $unwind: "$orders" },
    { $unwind: "$orders.items" },
    // 제품 조인
    {
        $lookup: {
            from: "products",
            localField: "orders.items.productId",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // 고객별로 다시 그룹화
    {
        $group: {
            _id: "$_id",
            name: { $first: "$name" },
            email: { $first: "$email" },
            productsOrdered: {
                $addToSet: {
                    productId: "$product._id",
                    productName: "$product.name",
                    category: "$product.category"
                }
            }
        }
    },
    {
        $project: {
            _id: 0,
            name: 1,
            email: 1,
            productsOrdered: 1,
            totalUniqueProducts: { $size: "$productsOrdered" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: lookup 전 필터링 (성능 최적화)
// ============================================================

print("\n=== Example 10: 성능 팁 - lookup 전 필터링 ===");
print("비용이 많이 드는 조인 작업 전에 문서 수 줄이기\n");

db.orders.aggregate([
    // 먼저 필터링 (조인할 문서 수 감소)
    { $match: { status: "completed", totalAmount: { $gte: 100000 } } },
    // 그 다음 lookup
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            customerName: "$customer.name",
            customerEmail: "$customer.email"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: 중첩 lookup (3-way 조인)
// ============================================================

print("\n=== Example 11: 고객과 제품 리뷰가 포함된 주문 ===");
print("3중 조인: orders -> products -> reviews\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // 고객 조인
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    { $unwind: "$items" },
    // 중첩된 리뷰 lookup이 포함된 제품 조인
    {
        $lookup: {
            from: "products",
            let: { prodId: "$items.productId" },
            pipeline: [
                { $match: { $expr: { $eq: ["$_id", "$$prodId"] } } },
                // 리뷰에 대한 중첩 lookup
                {
                    $lookup: {
                        from: "reviews",
                        localField: "_id",
                        foreignField: "productId",
                        as: "reviews"
                    }
                },
                {
                    $project: {
                        name: 1,
                        category: 1,
                        avgRating: { $avg: "$reviews.rating" },
                        reviewCount: { $size: "$reviews" }
                    }
                }
            ],
            as: "productInfo"
        }
    },
    { $unwind: "$productInfo" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: "$customer.name",
            productName: "$productInfo.name",
            productRating: "$productInfo.avgRating",
            reviewCount: "$productInfo.reviewCount"
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 주문된 모든 제품을 다음 정보와 함께 찾기:");
print("  1. 제품명과 카테고리");
print("  2. 총 판매 수량");
print("  3. 구매한 고유 고객 수");
print("  4. 리뷰의 평균 평점\n");
print("해답:\n");

db.products.aggregate([
    // 이 제품을 포함하는 주문 lookup
    {
        $lookup: {
            from: "orders",
            let: { prodId: "$_id" },
            pipeline: [
                { $unwind: "$items" },
                { $match: { $expr: { $eq: ["$items.productId", "$$prodId"] } } },
                {
                    $group: {
                        _id: "$items.productId",
                        totalQuantity: { $sum: "$items.quantity" },
                        customers: { $addToSet: "$customerId" }
                    }
                }
            ],
            as: "orderStats"
        }
    },
    // 리뷰 lookup
    {
        $lookup: {
            from: "reviews",
            localField: "_id",
            foreignField: "productId",
            as: "reviews"
        }
    },
    // 주문된 제품만
    { $match: { "orderStats.0": { $exists: true } } },
    { $unwind: "$orderStats" },
    {
        $project: {
            _id: 0,
            productName: "$name",
            category: 1,
            totalQuantitySold: "$orderStats.totalQuantity",
            uniqueCustomers: { $size: "$orderStats.customers" },
            avgRating: { $avg: "$reviews.rating" },
            reviewCount: { $size: "$reviews" }
        }
    },
    { $sort: { totalQuantitySold: -1 } }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
