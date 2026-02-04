/**
 * 08. 실무 Aggregation 예제
 *
 * 학습 목표:
 * - 월별 매출 리포트와 트렌드 분석
 * - 고객 세분화 (RFM 분석)
 * - 카테고리별 상위 제품
 * - 다차원 매출 분석
 * - 코호트 분석
 * - 고급 리포팅 패턴
 *
 * 이 예제들은 여러 aggregation 단계와 기법을 결합한
 * 실무 비즈니스 시나리오를 보여줍니다
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 정리
db.orders.drop();
db.customers.drop();
db.products.drop();
db.orderItems.drop();

// 포괄적인 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice Kim", email: "alice@test.com", city: "Seoul", joinDate: new Date("2023-01-15"), segment: null },
    { _id: "C002", name: "Bob Lee", email: "bob@test.com", city: "Busan", joinDate: new Date("2023-02-20"), segment: null },
    { _id: "C003", name: "Charlie Park", email: "charlie@test.com", city: "Incheon", joinDate: new Date("2023-03-10"), segment: null },
    { _id: "C004", name: "David Choi", email: "david@test.com", city: "Seoul", joinDate: new Date("2023-04-05"), segment: null },
    { _id: "C005", name: "Eve Jung", email: "eve@test.com", city: "Seoul", joinDate: new Date("2023-05-12"), segment: null },
    { _id: "C006", name: "Frank Shin", email: "frank@test.com", city: "Busan", joinDate: new Date("2023-06-18"), segment: null },
    { _id: "C007", name: "Grace Han", email: "grace@test.com", city: "Seoul", joinDate: new Date("2023-07-22"), segment: null },
    { _id: "C008", name: "Henry Yoon", email: "henry@test.com", city: "Incheon", joinDate: new Date("2023-08-30"), segment: null }
]);

db.products.insertMany([
    { _id: "P001", name: "Premium Laptop", category: "electronics", subCategory: "computers", price: 1500000, cost: 1100000, brand: "TechCorp" },
    { _id: "P002", name: "Wireless Mouse", category: "electronics", subCategory: "accessories", price: 35000, cost: 18000, brand: "TechCorp" },
    { _id: "P003", name: "Mechanical Keyboard", category: "electronics", subCategory: "accessories", price: 120000, cost: 70000, brand: "TechCorp" },
    { _id: "P004", name: "4K Monitor", category: "electronics", subCategory: "displays", price: 450000, cost: 320000, brand: "ViewMax" },
    { _id: "P005", name: "Standing Desk", category: "furniture", subCategory: "desks", price: 380000, cost: 250000, brand: "OfficePro" },
    { _id: "P006", name: "Ergonomic Chair", category: "furniture", subCategory: "chairs", price: 280000, cost: 180000, brand: "OfficePro" },
    { _id: "P007", name: "USB-C Hub", category: "electronics", subCategory: "accessories", price: 55000, cost: 30000, brand: "TechCorp" },
    { _id: "P008", name: "Desk Lamp", category: "furniture", subCategory: "lighting", price: 65000, cost: 35000, brand: "LightCo" },
    { _id: "P009", name: "Webcam HD", category: "electronics", subCategory: "accessories", price: 95000, cost: 55000, brand: "ViewMax" },
    { _id: "P010", name: "Bookshelf", category: "furniture", subCategory: "storage", price: 150000, cost: 95000, brand: "OfficePro" }
]);

// 여러 달에 걸쳐 현실적인 주문 생성
const orders = [];
const orderItems = [];
let orderNum = 1;

const generateOrders = () => {
    const customers = ["C001", "C002", "C003", "C004", "C005", "C006", "C007", "C008"];
    const products = [
        { id: "P001", price: 1500000 },
        { id: "P002", price: 35000 },
        { id: "P003", price: 120000 },
        { id: "P004", price: 450000 },
        { id: "P005", price: 380000 },
        { id: "P006", price: 280000 },
        { id: "P007", price: 55000 },
        { id: "P008", price: 65000 },
        { id: "P009", price: 95000 },
        { id: "P010", price: 150000 }
    ];

    // 2024년 1-4월 주문 생성
    for (let month = 0; month < 4; month++) {
        const ordersInMonth = 8 + Math.floor(Math.random() * 5); // 월별 8-12개 주문

        for (let i = 0; i < ordersInMonth; i++) {
            const customerId = customers[Math.floor(Math.random() * customers.length)];
            const day = 1 + Math.floor(Math.random() * 28);
            const orderDate = new Date(2024, month, day);
            const orderId = `O${String(orderNum).padStart(3, '0')}`;
            const orderNumber = `ORD${String(orderNum).padStart(3, '0')}`;

            // 주문당 랜덤 1-3개 아이템
            const itemCount = 1 + Math.floor(Math.random() * 3);
            let totalAmount = 0;
            const items = [];

            for (let j = 0; j < itemCount; j++) {
                const product = products[Math.floor(Math.random() * products.length)];
                const quantity = 1 + Math.floor(Math.random() * 2); // 수량 1-2개
                const itemTotal = product.price * quantity;
                totalAmount += itemTotal;

                items.push({
                    productId: product.id,
                    quantity: quantity,
                    price: product.price,
                    subtotal: itemTotal
                });
            }

            const status = Math.random() > 0.1 ? "completed" : (Math.random() > 0.5 ? "pending" : "cancelled");

            orders.push({
                _id: orderId,
                orderNumber: orderNumber,
                customerId: customerId,
                orderDate: orderDate,
                status: status,
                items: items,
                totalAmount: totalAmount,
                shippingFee: totalAmount >= 500000 ? 0 : 3000
            });

            orderNum++;
        }
    }
};

generateOrders();
db.orders.insertMany(orders);

print(`Inserted ${db.customers.countDocuments()} customers`);
print(`Inserted ${db.products.countDocuments()} products`);
print(`Inserted ${db.orders.countDocuments()} orders`);
print("Sample data ready!\n");

// ============================================================
// 예제 1: 월별 매출 리포트
// ============================================================

print("\n=== 예제 1: 월별 매출 리포트 ===");
print("비즈니스 질문: 월별 매출 트렌드는 어떻게 되나요?\n");

db.orders.aggregate([
    // 완료된 주문만
    { $match: { status: "completed" } },
    // 연도와 월 추출
    {
        $addFields: {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" }
        }
    },
    // 연-월로 그룹화
    {
        $group: {
            _id: {
                year: "$year",
                month: "$month"
            },
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" },
            uniqueCustomers: { $addToSet: "$customerId" }
        }
    },
    // 월 이름과 고객 수 추가
    {
        $addFields: {
            monthName: {
                $switch: {
                    branches: [
                        { case: { $eq: ["$_id.month", 1] }, then: "January" },
                        { case: { $eq: ["$_id.month", 2] }, then: "February" },
                        { case: { $eq: ["$_id.month", 3] }, then: "March" },
                        { case: { $eq: ["$_id.month", 4] }, then: "April" }
                    ],
                    default: "Unknown"
                }
            },
            uniqueCustomerCount: { $size: "$uniqueCustomers" }
        }
    },
    // 날짜순 정렬
    { $sort: { "_id.year": 1, "_id.month": 1 } },
    // 출력 형식화
    {
        $project: {
            _id: 0,
            period: { $concat: ["$monthName", " ", { $toString: "$_id.year" }] },
            orderCount: 1,
            totalRevenue: 1,
            avgOrderValue: { $round: ["$avgOrderValue", 0] },
            uniqueCustomers: "$uniqueCustomerCount"
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 2: 매출 기준 상위 제품
// ============================================================

print("\n=== 예제 2: 매출 기준 상위 5개 제품 ===");
print("비즈니스 질문: 어떤 제품이 가장 많은 매출을 발생시키나요?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // 제품별 그룹화
    {
        $group: {
            _id: "$items.productId",
            totalQuantitySold: { $sum: "$items.quantity" },
            totalRevenue: { $sum: "$items.subtotal" },
            orderCount: { $sum: 1 }
        }
    },
    // 제품 상세 정보를 얻기 위해 조인
    {
        $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "productInfo"
        }
    },
    { $unwind: "$productInfo" },
    // 이익 계산
    {
        $addFields: {
            totalCost: { $multiply: ["$totalQuantitySold", "$productInfo.cost"] },
            totalProfit: {
                $subtract: [
                    "$totalRevenue",
                    { $multiply: ["$totalQuantitySold", "$productInfo.cost"] }
                ]
            }
        }
    },
    // 매출순 정렬
    { $sort: { totalRevenue: -1 } },
    { $limit: 5 },
    // 출력 형식화
    {
        $project: {
            _id: 0,
            productId: "$_id",
            productName: "$productInfo.name",
            category: "$productInfo.category",
            quantitySold: "$totalQuantitySold",
            revenue: "$totalRevenue",
            profit: "$totalProfit",
            profitMargin: {
                $concat: [
                    {
                        $toString: {
                            $round: [
                                { $multiply: [{ $divide: ["$totalProfit", "$totalRevenue"] }, 100] },
                                1
                            ]
                        }
                    },
                    "%"
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 3: 고객 세분화 (RFM 분석)
// ============================================================

print("\n=== 예제 3: 고객 세분화 (Recency, Frequency, Monetary) ===");
print("비즈니스 질문: 고객을 어떻게 세분화할 수 있나요?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // 고객별 그룹화
    {
        $group: {
            _id: "$customerId",
            lastOrderDate: { $max: "$orderDate" },
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" }
        }
    },
    // Recency 계산 (마지막 주문 이후 일수)
    {
        $addFields: {
            recency: {
                $divide: [
                    { $subtract: [new Date(), "$lastOrderDate"] },
                    1000 * 60 * 60 * 24  // 일수로 변환
                ]
            }
        }
    },
    // 고객 정보와 조인
    {
        $lookup: {
            from: "customers",
            localField: "_id",
            foreignField: "_id",
            as: "customerInfo"
        }
    },
    { $unwind: "$customerInfo" },
    // 고객 세분화
    {
        $addFields: {
            segment: {
                $switch: {
                    branches: [
                        // VIP: 최근 (< 30일), 빈도 높음 (>= 5 주문), 고가치 (>= 100만원)
                        {
                            case: {
                                $and: [
                                    { $lt: ["$recency", 30] },
                                    { $gte: ["$orderCount", 5] },
                                    { $gte: ["$totalSpent", 1000000] }
                                ]
                            },
                            then: "VIP"
                        },
                        // 충성: 최근 (< 60일), 빈도 높음 (>= 3 주문)
                        {
                            case: {
                                $and: [
                                    { $lt: ["$recency", 60] },
                                    { $gte: ["$orderCount", 3] }
                                ]
                            },
                            then: "Loyal"
                        },
                        // 위험: 오래됨 (>= 60일) 하지만 빈도는 높았음
                        {
                            case: {
                                $and: [
                                    { $gte: ["$recency", 60] },
                                    { $gte: ["$orderCount", 3] }
                                ]
                            },
                            then: "At Risk"
                        },
                        // 신규: 최근 (< 30일), 적은 주문
                        {
                            case: {
                                $and: [
                                    { $lt: ["$recency", 30] },
                                    { $lt: ["$orderCount", 3] }
                                ]
                            },
                            then: "New"
                        }
                    ],
                    default: "Regular"
                }
            }
        }
    },
    // 총 지출액순 정렬
    { $sort: { totalSpent: -1 } },
    // 출력 형식화
    {
        $project: {
            _id: 0,
            customerId: "$_id",
            customerName: "$customerInfo.name",
            city: "$customerInfo.city",
            segment: 1,
            recencyDays: { $round: ["$recency", 0] },
            orderCount: 1,
            totalSpent: 1,
            avgOrderValue: { $round: ["$avgOrderValue", 0] },
            lastOrderDate: 1
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 4: 카테고리 성과 분석
// ============================================================

print("\n=== 예제 4: 카테고리 성과 분석 ===");
print("비즈니스 질문: 각 카테고리의 성과는 어떤가요?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // 제품 정보와 조인
    {
        $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // 카테고리별 그룹화
    {
        $group: {
            _id: "$product.category",
            totalRevenue: { $sum: "$items.subtotal" },
            totalQuantity: { $sum: "$items.quantity" },
            orderCount: { $sum: 1 },
            uniqueProducts: { $addToSet: "$items.productId" },
            totalCost: { $sum: { $multiply: ["$items.quantity", "$product.cost"] } }
        }
    },
    // 지표 계산
    {
        $addFields: {
            totalProfit: { $subtract: ["$totalRevenue", "$totalCost"] },
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$totalRevenue", "$totalCost"] }, "$totalRevenue"] },
                    100
                ]
            },
            avgOrderValue: { $divide: ["$totalRevenue", "$orderCount"] },
            productCount: { $size: "$uniqueProducts" }
        }
    },
    { $sort: { totalRevenue: -1 } },
    {
        $project: {
            _id: 0,
            category: "$_id",
            revenue: "$totalRevenue",
            profit: "$totalProfit",
            profitMargin: { $round: ["$profitMargin", 2] },
            quantitySold: "$totalQuantity",
            orderCount: 1,
            avgOrderValue: { $round: ["$avgOrderValue", 0] },
            productsSold: "$productCount"
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 5: 코호트 분석 (고객 유지율)
// ============================================================

print("\n=== 예제 5: 고객 코호트 분석 ===");
print("비즈니스 질문: 고객들이 언제 첫 구매를 했고, 여전히 활성 상태인가요?\n");

db.customers.aggregate([
    // 첫 주문 조회
    {
        $lookup: {
            from: "orders",
            let: { custId: "$_id" },
            pipeline: [
                { $match: { $expr: { $eq: ["$customerId", "$$custId"] }, status: "completed" } },
                { $sort: { orderDate: 1 } },
                { $limit: 1 },
                { $project: { orderDate: 1 } }
            ],
            as: "firstOrder"
        }
    },
    // 마지막 주문 조회
    {
        $lookup: {
            from: "orders",
            let: { custId: "$_id" },
            pipeline: [
                { $match: { $expr: { $eq: ["$customerId", "$$custId"] }, status: "completed" } },
                { $sort: { orderDate: -1 } },
                { $limit: 1 },
                { $project: { orderDate: 1 } }
            ],
            as: "lastOrder"
        }
    },
    // 전체 주문 조회
    {
        $lookup: {
            from: "orders",
            let: { custId: "$_id" },
            pipeline: [
                { $match: { $expr: { $eq: ["$customerId", "$$custId"] }, status: "completed" } },
                {
                    $group: {
                        _id: null,
                        orderCount: { $sum: 1 },
                        totalSpent: { $sum: "$totalAmount" }
                    }
                }
            ],
            as: "orderStats"
        }
    },
    // 주문이 있는 고객만
    { $match: { "firstOrder.0": { $exists: true } } },
    { $unwind: "$firstOrder" },
    { $unwind: "$lastOrder" },
    { $unwind: { path: "$orderStats", preserveNullAndEmptyArrays: true } },
    // 지표 계산
    {
        $addFields: {
            cohortMonth: {
                $concat: [
                    { $toString: { $year: "$firstOrder.orderDate" } },
                    "-",
                    {
                        $cond: {
                            if: { $lt: [{ $month: "$firstOrder.orderDate" }, 10] },
                            then: { $concat: ["0", { $toString: { $month: "$firstOrder.orderDate" } }] },
                            else: { $toString: { $month: "$firstOrder.orderDate" } }
                        }
                    }
                ]
            },
            daysSinceFirstOrder: {
                $divide: [
                    { $subtract: [new Date(), "$firstOrder.orderDate"] },
                    1000 * 60 * 60 * 24
                ]
            },
            daysSinceLastOrder: {
                $divide: [
                    { $subtract: [new Date(), "$lastOrder.orderDate"] },
                    1000 * 60 * 60 * 24
                ]
            },
            isActive: {
                $lt: [
                    { $divide: [{ $subtract: [new Date(), "$lastOrder.orderDate"] }, 1000 * 60 * 60 * 24] },
                    60
                ]
            }
        }
    },
    // 코호트별 그룹화
    {
        $group: {
            _id: "$cohortMonth",
            customerCount: { $sum: 1 },
            activeCustomers: {
                $sum: { $cond: ["$isActive", 1, 0] }
            },
            totalOrders: { $sum: "$orderStats.orderCount" },
            totalRevenue: { $sum: "$orderStats.totalSpent" },
            avgLifetimeDays: { $avg: "$daysSinceFirstOrder" }
        }
    },
    {
        $addFields: {
            retentionRate: {
                $multiply: [
                    { $divide: ["$activeCustomers", "$customerCount"] },
                    100
                ]
            },
            avgRevenuePerCustomer: { $divide: ["$totalRevenue", "$customerCount"] }
        }
    },
    { $sort: { _id: 1 } },
    {
        $project: {
            _id: 0,
            cohortMonth: "$_id",
            customerCount: 1,
            activeCustomers: 1,
            retentionRate: { $round: ["$retentionRate", 1] },
            totalOrders: 1,
            totalRevenue: 1,
            avgRevenuePerCustomer: { $round: ["$avgRevenuePerCustomer", 0] }
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 6: 다차원 매출 분석
// ============================================================

print("\n=== 예제 6: 매출 분석 (카테고리 + 월) ===");
print("비즈니스 질문: 각 카테고리의 월별 성과는 어떤가요?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // 제품 정보와 조인
    {
        $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // 카테고리와 월별 그룹화
    {
        $group: {
            _id: {
                category: "$product.category",
                year: { $year: "$orderDate" },
                month: { $month: "$orderDate" }
            },
            revenue: { $sum: "$items.subtotal" },
            quantity: { $sum: "$items.quantity" }
        }
    },
    // 월 이름 추가
    {
        $addFields: {
            monthName: {
                $switch: {
                    branches: [
                        { case: { $eq: ["$_id.month", 1] }, then: "Jan" },
                        { case: { $eq: ["$_id.month", 2] }, then: "Feb" },
                        { case: { $eq: ["$_id.month", 3] }, then: "Mar" },
                        { case: { $eq: ["$_id.month", 4] }, then: "Apr" }
                    ],
                    default: "Unknown"
                }
            }
        }
    },
    { $sort: { "_id.category": 1, "_id.year": 1, "_id.month": 1 } },
    {
        $project: {
            _id: 0,
            category: "$_id.category",
            period: { $concat: ["$monthName", " ", { $toString: "$_id.year" }] },
            revenue: 1,
            quantitySold: "$quantity"
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 7: 도시별 최고 고객
// ============================================================

print("\n=== 예제 7: 도시별 최고 고객 ===");
print("비즈니스 질문: 각 도시에서 가장 우수한 고객은 누구인가요?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // 고객별 그룹화
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    // 고객 정보 조인
    {
        $lookup: {
            from: "customers",
            localField: "_id",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    // 도시와 총 지출액 기준 정렬
    { $sort: { "customer.city": 1, totalSpent: -1 } },
    // 도시별 그룹화 및 최고 고객 추출
    {
        $group: {
            _id: "$customer.city",
            topCustomer: { $first: "$customer.name" },
            topCustomerId: { $first: "$_id" },
            totalSpent: { $first: "$totalSpent" },
            orderCount: { $first: "$orderCount" },
            allCustomers: { $push: { name: "$customer.name", spent: "$totalSpent" } }
        }
    },
    { $sort: { totalSpent: -1 } },
    {
        $project: {
            _id: 0,
            city: "$_id",
            topCustomer: 1,
            topCustomerId: 1,
            totalSpent: 1,
            orderCount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// 예제 8: 제품 번들 분석
// ============================================================

print("\n=== 예제 8: 함께 자주 구매된 제품 ===");
print("비즈니스 질문: 어떤 제품들이 함께 구매되나요?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // 여러 아이템이 있는 주문만
    { $match: { $expr: { $gt: [{ $size: "$items" }, 1] } } },
    { $unwind: "$items" },
    // 주문별로 그룹화하여 제품 조합 얻기
    {
        $group: {
            _id: "$_id",
            products: { $push: "$items.productId" }
        }
    },
    // 제품 쌍 생성
    { $unwind: "$products" },
    {
        $lookup: {
            from: "orders",
            let: { orderId: "$_id", product1: "$products" },
            pipeline: [
                { $match: { $expr: { $eq: ["$_id", "$$orderId"] } } },
                { $unwind: "$items" },
                { $match: { $expr: { $ne: ["$items.productId", "$$product1"] } } },
                { $group: { _id: "$items.productId" } }
            ],
            as: "pairedProducts"
        }
    },
    { $unwind: "$pairedProducts" },
    // 제품 쌍별로 그룹화
    {
        $group: {
            _id: {
                product1: "$products",
                product2: "$pairedProducts._id"
            },
            frequency: { $sum: 1 }
        }
    },
    { $sort: { frequency: -1 } },
    { $limit: 10 },
    // 제품명 조회
    {
        $lookup: {
            from: "products",
            localField: "_id.product1",
            foreignField: "_id",
            as: "prod1"
        }
    },
    {
        $lookup: {
            from: "products",
            localField: "_id.product2",
            foreignField: "_id",
            as: "prod2"
        }
    },
    { $unwind: "$prod1" },
    { $unwind: "$prod2" },
    {
        $project: {
            _id: 0,
            product1: "$prod1.name",
            product2: "$prod2.name",
            frequency: 1,
            recommendation: "Consider bundling these products"
        }
    }
]).forEach(printjson);

print("\n=== 모든 실무 예제 완료! ===\n");
