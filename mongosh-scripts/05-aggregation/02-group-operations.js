/**
 * 02. $group Operations
 *
 * Learning objectives:
 * - $group: Group documents by field (equivalent to SQL GROUP BY)
 * - Accumulator operators: $sum, $avg, $count, $min, $max, $first, $last, $push, $addToSet
 * - Multi-field grouping
 * - Counting and aggregating statistics
 *
 * SQL comparison:
 * SELECT customerId, COUNT(*), SUM(totalAmount) FROM orders GROUP BY customerId
 * ->
 * db.orders.aggregate([
 *   { $group: { _id: "$customerId", count: { $sum: 1 }, total: { $sum: "$totalAmount" } } }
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

// Insert sample data
print("\n=== Inserting sample data ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", email: "alice@test.com", city: "Seoul", status: "active", memberSince: new Date("2023-01-15") },
    { _id: "C002", name: "Bob", email: "bob@test.com", city: "Busan", status: "active", memberSince: new Date("2023-03-20") },
    { _id: "C003", name: "Charlie", email: "charlie@test.com", city: "Incheon", status: "inactive", memberSince: new Date("2023-05-10") },
    { _id: "C004", name: "David", email: "david@test.com", city: "Seoul", status: "active", memberSince: new Date("2023-07-01") },
    { _id: "C005", name: "Eve", email: "eve@test.com", city: "Seoul", status: "active", memberSince: new Date("2023-09-15") }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 80 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 30 },
    { _id: "P006", name: "Chair", category: "furniture", price: 180000, stock: 40 }
]);

db.orders.insertMany([
    {
        orderNumber: "ORD001",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000, category: "electronics" }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD002",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-01-20"),
        items: [
            { productId: "P002", productName: "Mouse", quantity: 2, price: 30000, category: "electronics" },
            { productId: "P003", productName: "Keyboard", quantity: 1, price: 80000, category: "electronics" }
        ],
        totalAmount: 140000,
        shippingFee: 3000
    },
    {
        orderNumber: "ORD003",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-02-05"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 1, price: 350000, category: "electronics" }
        ],
        totalAmount: 350000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD004",
        customerId: "C003",
        status: "pending",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000, category: "furniture" }
        ],
        totalAmount: 250000,
        shippingFee: 5000
    },
    {
        orderNumber: "ORD005",
        customerId: "C004",
        status: "cancelled",
        orderDate: new Date("2024-02-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000, category: "electronics" }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD006",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-03-01"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000, category: "furniture" },
            { productId: "P006", productName: "Chair", quantity: 2, price: 180000, category: "furniture" }
        ],
        totalAmount: 610000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD007",
        customerId: "C005",
        status: "completed",
        orderDate: new Date("2024-03-10"),
        items: [
            { productId: "P002", productName: "Mouse", quantity: 3, price: 30000, category: "electronics" }
        ],
        totalAmount: 90000,
        shippingFee: 3000
    },
    {
        orderNumber: "ORD008",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-03-15"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 2, price: 350000, category: "electronics" }
        ],
        totalAmount: 700000,
        shippingFee: 0
    }
]);

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $group with $sum (count)
// ============================================================

print("\n=== Example 1: Count documents per customer ===");
print("SQL equivalent: SELECT customerId, COUNT(*) as orderCount FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",           // Group by customerId
            orderCount: { $sum: 1 }       // Count documents
        }
    }
]).forEach(printjson);

// ============================================================
// Example 2: $sum with field values
// ============================================================

print("\n=== Example 2: Total amount per customer ===");
print("SQL equivalent: SELECT customerId, COUNT(*), SUM(totalAmount) FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 3: $avg - Calculate average
// ============================================================

print("\n=== Example 3: Average order amount per customer ===");
print("SQL equivalent: SELECT customerId, AVG(totalAmount) FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            avgOrderAmount: { $avg: "$totalAmount" },
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: $min and $max
// ============================================================

print("\n=== Example 4: Min and max order amounts per customer ===");
print("SQL equivalent: SELECT customerId, MIN(totalAmount), MAX(totalAmount) FROM orders GROUP BY customerId\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            minOrder: { $min: "$totalAmount" },
            maxOrder: { $max: "$totalAmount" },
            avgOrder: { $avg: "$totalAmount" },
            totalOrders: { $sum: 1 }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: $first and $last
// ============================================================

print("\n=== Example 5: First and last order dates per customer ===");
print("Note: $first and $last depend on document order, often used with $sort\n");

db.orders.aggregate([
    { $sort: { orderDate: 1 } },      // Sort by date ascending
    {
        $group: {
            _id: "$customerId",
            firstOrderDate: { $first: "$orderDate" },
            lastOrderDate: { $last: "$orderDate" },
            firstOrderNumber: { $first: "$orderNumber" },
            lastOrderNumber: { $last: "$orderNumber" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: $push - Create array of values
// ============================================================

print("\n=== Example 6: List all order numbers per customer ===");
print("SQL: Not directly equivalent, requires array aggregation\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            orderNumbers: { $push: "$orderNumber" },     // Push all values (including duplicates)
            orderDates: { $push: "$orderDate" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: $addToSet - Create array of unique values
// ============================================================

print("\n=== Example 7: Unique order statuses per customer ===");
print("$addToSet creates array with unique values only\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            statuses: { $addToSet: "$status" },          // Unique values only
            allOrderNumbers: { $push: "$orderNumber" },  // All values
            orderCount: { $sum: 1 }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: Group by multiple fields
// ============================================================

print("\n=== Example 8: Group by status and month ===");
print("SQL equivalent: SELECT status, MONTH(orderDate), COUNT(*), SUM(totalAmount) FROM orders GROUP BY status, MONTH(orderDate)\n");

db.orders.aggregate([
    {
        $group: {
            _id: {
                status: "$status",
                month: { $month: "$orderDate" }
            },
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" }
        }
    },
    { $sort: { "_id.month": 1, "_id.status": 1 } }
]).forEach(printjson);

// ============================================================
// Example 9: Group all documents (total aggregation)
// ============================================================

print("\n=== Example 9: Overall statistics ===");
print("SQL equivalent: SELECT COUNT(*), SUM(totalAmount), AVG(totalAmount) FROM orders\n");

db.orders.aggregate([
    {
        $group: {
            _id: null,                              // null = group all documents together
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" },
            minOrder: { $min: "$totalAmount" },
            maxOrder: { $max: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: Multiple accumulations with $push
// ============================================================

print("\n=== Example 10: Customer order summary with details ===");
print("Push multiple fields as objects\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
            orders: {
                $push: {
                    orderNumber: "$orderNumber",
                    date: "$orderDate",
                    amount: "$totalAmount"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: Count by status
// ============================================================

print("\n=== Example 11: Order count by status ===");
print("SQL equivalent: SELECT status, COUNT(*) FROM orders GROUP BY status\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$status",
            count: { $sum: 1 }
        }
    },
    { $sort: { count: -1 } }
]).forEach(printjson);

// ============================================================
// Example 12: Real-world example - Customer spending analysis
// ============================================================

print("\n=== Example 12: Customer spending analysis (completed orders only) ===");
print("Analyze customer purchasing behavior\n");

db.orders.aggregate([
    // Filter completed orders only
    { $match: { status: "completed" } },
    // Group by customer
    {
        $group: {
            _id: "$customerId",
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" },
            minOrder: { $min: "$totalAmount" },
            maxOrder: { $max: "$totalAmount" },
            orderNumbers: { $push: "$orderNumber" }
        }
    },
    // Sort by total spent (descending)
    { $sort: { totalSpent: -1 } }
]).forEach(printjson);

// ============================================================
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Find the total revenue by order status, showing only statuses with more than 1 order");
print("Hint: Use $group, then $match to filter groups\n");
print("Solution:\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$status",
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgRevenue: { $avg: "$totalAmount" }
        }
    },
    {
        $match: {
            orderCount: { $gt: 1 }    // Filter after grouping (equivalent to HAVING in SQL)
        }
    },
    { $sort: { totalRevenue: -1 } }
]).forEach(printjson);

print("\n=== Script completed successfully! ===\n");
