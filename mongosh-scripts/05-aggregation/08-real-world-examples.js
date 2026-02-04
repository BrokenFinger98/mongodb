/**
 * 08. Real-World Aggregation Examples
 *
 * Learning objectives:
 * - Monthly sales report with trends
 * - Customer segmentation (RFM analysis)
 * - Top products by category
 * - Revenue analysis with multiple dimensions
 * - Cohort analysis
 * - Advanced reporting patterns
 *
 * These examples demonstrate practical business scenarios
 * combining multiple aggregation stages and techniques
 */

// ============================================================
// Database setup
// ============================================================

use('aggregation_practice');

// Clean up
db.orders.drop();
db.customers.drop();
db.products.drop();
db.orderItems.drop();

// Insert comprehensive sample data
print("\n=== Inserting sample data ===");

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

// Generate realistic orders across multiple months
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

    // Generate orders for Jan-Apr 2024
    for (let month = 0; month < 4; month++) {
        const ordersInMonth = 8 + Math.floor(Math.random() * 5); // 8-12 orders per month

        for (let i = 0; i < ordersInMonth; i++) {
            const customerId = customers[Math.floor(Math.random() * customers.length)];
            const day = 1 + Math.floor(Math.random() * 28);
            const orderDate = new Date(2024, month, day);
            const orderId = `O${String(orderNum).padStart(3, '0')}`;
            const orderNumber = `ORD${String(orderNum).padStart(3, '0')}`;

            // Random 1-3 items per order
            const itemCount = 1 + Math.floor(Math.random() * 3);
            let totalAmount = 0;
            const items = [];

            for (let j = 0; j < itemCount; j++) {
                const product = products[Math.floor(Math.random() * products.length)];
                const quantity = 1 + Math.floor(Math.random() * 2); // 1-2 quantity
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
// Example 1: Monthly Sales Report
// ============================================================

print("\n=== Example 1: Monthly Sales Report ===");
print("Business question: What are our monthly sales trends?\n");

db.orders.aggregate([
    // Only completed orders
    { $match: { status: "completed" } },
    // Extract year and month
    {
        $addFields: {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" }
        }
    },
    // Group by year-month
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
    // Add month name and customer count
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
    // Sort by date
    { $sort: { "_id.year": 1, "_id.month": 1 } },
    // Format output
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
// Example 2: Top Products by Revenue
// ============================================================

print("\n=== Example 2: Top 5 Products by Revenue ===");
print("Business question: Which products generate the most revenue?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // Group by product
    {
        $group: {
            _id: "$items.productId",
            totalQuantitySold: { $sum: "$items.quantity" },
            totalRevenue: { $sum: "$items.subtotal" },
            orderCount: { $sum: 1 }
        }
    },
    // Join with products to get details
    {
        $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "productInfo"
        }
    },
    { $unwind: "$productInfo" },
    // Calculate profit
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
    // Sort by revenue
    { $sort: { totalRevenue: -1 } },
    { $limit: 5 },
    // Format output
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
// Example 3: Customer Segmentation (RFM Analysis)
// ============================================================

print("\n=== Example 3: Customer Segmentation (Recency, Frequency, Monetary) ===");
print("Business question: How do we segment our customers?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // Group by customer
    {
        $group: {
            _id: "$customerId",
            lastOrderDate: { $max: "$orderDate" },
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" }
        }
    },
    // Calculate recency (days since last order)
    {
        $addFields: {
            recency: {
                $divide: [
                    { $subtract: [new Date(), "$lastOrderDate"] },
                    1000 * 60 * 60 * 24  // Convert to days
                ]
            }
        }
    },
    // Join with customer info
    {
        $lookup: {
            from: "customers",
            localField: "_id",
            foreignField: "_id",
            as: "customerInfo"
        }
    },
    { $unwind: "$customerInfo" },
    // Segment customers
    {
        $addFields: {
            segment: {
                $switch: {
                    branches: [
                        // VIP: Recent (< 30 days), Frequent (>= 5 orders), High value (>= 1M)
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
                        // Loyal: Recent (< 60 days), Frequent (>= 3 orders)
                        {
                            case: {
                                $and: [
                                    { $lt: ["$recency", 60] },
                                    { $gte: ["$orderCount", 3] }
                                ]
                            },
                            then: "Loyal"
                        },
                        // At Risk: Not recent (>= 60 days) but was frequent
                        {
                            case: {
                                $and: [
                                    { $gte: ["$recency", 60] },
                                    { $gte: ["$orderCount", 3] }
                                ]
                            },
                            then: "At Risk"
                        },
                        // New: Recent (< 30 days), few orders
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
    // Sort by total spent
    { $sort: { totalSpent: -1 } },
    // Format output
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
// Example 4: Category Performance Analysis
// ============================================================

print("\n=== Example 4: Category Performance Analysis ===");
print("Business question: How are different categories performing?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // Join with products
    {
        $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // Group by category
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
    // Calculate metrics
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
// Example 5: Cohort Analysis (Customer Retention)
// ============================================================

print("\n=== Example 5: Customer Cohort Analysis ===");
print("Business question: When did customers first purchase and are they still active?\n");

db.customers.aggregate([
    // Lookup first order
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
    // Lookup last order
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
    // Lookup total orders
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
    // Only customers with orders
    { $match: { "firstOrder.0": { $exists: true } } },
    { $unwind: "$firstOrder" },
    { $unwind: "$lastOrder" },
    { $unwind: { path: "$orderStats", preserveNullAndEmptyArrays: true } },
    // Calculate metrics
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
    // Group by cohort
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
// Example 6: Revenue Breakdown by Multiple Dimensions
// ============================================================

print("\n=== Example 6: Revenue Breakdown (Category + Month) ===");
print("Business question: How does each category perform monthly?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // Join with products
    {
        $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // Group by category and month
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
    // Add month name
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
// Example 7: Top Customers by City
// ============================================================

print("\n=== Example 7: Top Customer per City ===");
print("Business question: Who is the best customer in each city?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // Group by customer
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    // Join customer info
    {
        $lookup: {
            from: "customers",
            localField: "_id",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    // Sort by city and total spent
    { $sort: { "customer.city": 1, totalSpent: -1 } },
    // Group by city and get top customer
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
// Example 8: Product Bundle Analysis
// ============================================================

print("\n=== Example 8: Frequently Bought Together ===");
print("Business question: Which products are often purchased together?\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // Only orders with multiple items
    { $match: { $expr: { $gt: [{ $size: "$items" }, 1] } } },
    { $unwind: "$items" },
    // Group by order to get product combinations
    {
        $group: {
            _id: "$_id",
            products: { $push: "$items.productId" }
        }
    },
    // Create product pairs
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
    // Group by product pair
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
    // Lookup product names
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

print("\n=== All real-world examples completed! ===\n");
