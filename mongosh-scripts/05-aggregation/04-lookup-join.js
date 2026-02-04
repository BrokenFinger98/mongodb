/**
 * 04. $lookup - JOIN Operations
 *
 * Learning objectives:
 * - $lookup: Join collections (equivalent to SQL JOIN)
 * - Left outer join pattern
 * - Joining multiple collections
 * - Nested lookups
 * - Performance considerations
 *
 * SQL comparison:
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
// Database setup
// ============================================================

use('aggregation_practice');

// Clean up
db.orders.drop();
db.customers.drop();
db.products.drop();
db.reviews.drop();

// Insert sample data
print("\n=== Inserting sample data ===");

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

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $lookup - Join orders with customers
// ============================================================

print("\n=== Example 1: Basic lookup - Orders with customer info ===");
print("SQL equivalent: SELECT * FROM orders LEFT JOIN customers ON orders.customerId = customers._id\n");

db.orders.aggregate([
    {
        $lookup: {
            from: "customers",           // Collection to join
            localField: "customerId",    // Field in orders
            foreignField: "_id",         // Field in customers
            as: "customerInfo"           // Output array field name
        }
    },
    { $limit: 2 }
]).forEach(printjson);

// ============================================================
// Example 2: Unwind lookup results (1-to-1 relationship)
// ============================================================

print("\n=== Example 2: Unwind customer info (convert array to object) ===");
print("Convert customerInfo from array to single object\n");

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
        $unwind: "$customerInfo"        // Convert array to object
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
// Example 3: Lookup from the other side (customers to orders)
// ============================================================

print("\n=== Example 3: Customers with their orders ===");
print("SQL equivalent: SELECT * FROM customers LEFT JOIN orders ON customers._id = orders.customerId\n");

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
            orderCount: { $size: "$orders" },        // Count orders
            totalSpent: { $sum: "$orders.totalAmount" }  // Sum amounts
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: Multiple lookups (chain joins)
// ============================================================

print("\n=== Example 4: Orders with customer and product details ===");
print("Join multiple collections in sequence\n");

db.orders.aggregate([
    // Join with customers
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    // Unwind items to join each item with products
    { $unwind: "$items" },
    // Join with products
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
// Example 5: Advanced lookup with pipeline
// ============================================================

print("\n=== Example 5: Lookup with pipeline (filtering joined data) ===");
print("Use pipeline to filter and transform joined documents\n");

db.customers.aggregate([
    {
        $lookup: {
            from: "orders",
            let: { custId: "$_id" },     // Define variable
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
// Example 6: Products with reviews
// ============================================================

print("\n=== Example 6: Products with their reviews ===");
print("Join products with reviews (1-to-many)\n");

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
// Example 7: Self-lookup (hierarchical data)
// ============================================================

print("\n=== Example 7: Find customers from same city ===");
print("Self-join to find related documents\n");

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
                                { $ne: ["$_id", "$$custId"] }  // Exclude self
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
            "sameCityCustomers.0": { $exists: true }  // Only customers with others in same city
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
// Example 8: Lookup with aggregation in pipeline
// ============================================================

print("\n=== Example 8: Customers with order statistics ===");
print("Calculate aggregated data in lookup pipeline\n");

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
// Example 9: Many-to-many relationship
// ============================================================

print("\n=== Example 9: Customers with products they ordered ===");
print("Navigate through order items to find products\n");

db.customers.aggregate([
    // Join orders
    {
        $lookup: {
            from: "orders",
            localField: "_id",
            foreignField: "customerId",
            as: "orders"
        }
    },
    // Unwind orders and items
    { $unwind: "$orders" },
    { $unwind: "$orders.items" },
    // Join products
    {
        $lookup: {
            from: "products",
            localField: "orders.items.productId",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // Group back by customer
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
// Example 10: Filter before lookup (performance optimization)
// ============================================================

print("\n=== Example 10: Performance tip - Filter before lookup ===");
print("Reduce documents before expensive join operation\n");

db.orders.aggregate([
    // Filter first (reduces documents to join)
    { $match: { status: "completed", totalAmount: { $gte: 100000 } } },
    // Then lookup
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
// Example 11: Nested lookup (3-way join)
// ============================================================

print("\n=== Example 11: Orders with customer and product reviews ===");
print("Triple join: orders -> products -> reviews\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    // Join customers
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
    // Join products with nested reviews lookup
    {
        $lookup: {
            from: "products",
            let: { prodId: "$items.productId" },
            pipeline: [
                { $match: { $expr: { $eq: ["$_id", "$$prodId"] } } },
                // Nested lookup for reviews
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
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Find all products that have been ordered, with:");
print("  1. Product name and category");
print("  2. Total quantity sold");
print("  3. Number of different customers who bought it");
print("  4. Average rating from reviews\n");
print("Solution:\n");

db.products.aggregate([
    // Lookup orders containing this product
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
    // Lookup reviews
    {
        $lookup: {
            from: "reviews",
            localField: "_id",
            foreignField: "productId",
            as: "reviews"
        }
    },
    // Only products that have been ordered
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

print("\n=== Script completed successfully! ===\n");
