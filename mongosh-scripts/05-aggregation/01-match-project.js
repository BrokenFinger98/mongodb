/**
 * 01. $match and $project Basics
 *
 * Learning objectives:
 * - $match: Filter documents (equivalent to SQL WHERE)
 * - $project: Select and transform fields (equivalent to SQL SELECT)
 * - Field inclusion/exclusion
 * - Computed fields and expressions
 *
 * SQL comparison:
 * SELECT name, email FROM users WHERE status = 'active'
 * ->
 * db.users.aggregate([
 *   { $match: { status: "active" } },
 *   { $project: { name: 1, email: 1 } }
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
    { _id: "C001", name: "Alice", email: "alice@test.com", city: "Seoul", status: "active" },
    { _id: "C002", name: "Bob", email: "bob@test.com", city: "Busan", status: "active" },
    { _id: "C003", name: "Charlie", email: "charlie@test.com", city: "Incheon", status: "inactive" },
    { _id: "C004", name: "David", email: "david@test.com", city: "Seoul", status: "active" }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 80 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 30 }
]);

db.orders.insertMany([
    {
        orderNumber: "ORD001",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000 }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD002",
        customerId: "C002",
        status: "completed",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P002", productName: "Mouse", quantity: 2, price: 30000 },
            { productId: "P003", productName: "Keyboard", quantity: 1, price: 80000 }
        ],
        totalAmount: 140000,
        shippingFee: 3000
    },
    {
        orderNumber: "ORD003",
        customerId: "C001",
        status: "completed",
        orderDate: new Date("2024-03-05"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000,
        shippingFee: 0
    },
    {
        orderNumber: "ORD004",
        customerId: "C003",
        status: "pending",
        orderDate: new Date("2024-03-20"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000 }
        ],
        totalAmount: 250000,
        shippingFee: 5000
    },
    {
        orderNumber: "ORD005",
        customerId: "C004",
        status: "cancelled",
        orderDate: new Date("2024-03-25"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000 }
        ],
        totalAmount: 1200000,
        shippingFee: 0
    }
]);

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $match - Filter documents
// ============================================================

print("\n=== Example 1: Basic $match ===");
print("SQL equivalent: SELECT * FROM orders WHERE status = 'completed'\n");

db.orders.aggregate([
    { $match: { status: "completed" } }
]).forEach(printjson);

// ============================================================
// Example 2: $match with multiple conditions
// ============================================================

print("\n=== Example 2: $match with multiple conditions ===");
print("SQL equivalent: SELECT * FROM orders WHERE status = 'completed' AND totalAmount >= 300000\n");

db.orders.aggregate([
    {
        $match: {
            status: "completed",
            totalAmount: { $gte: 300000 }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 3: $match with date range
// ============================================================

print("\n=== Example 3: $match with date range ===");
print("SQL equivalent: SELECT * FROM orders WHERE orderDate >= '2024-02-01' AND orderDate < '2024-04-01'\n");

db.orders.aggregate([
    {
        $match: {
            orderDate: {
                $gte: new Date("2024-02-01"),
                $lt: new Date("2024-04-01")
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: Basic $project - Field inclusion
// ============================================================

print("\n=== Example 4: Basic $project (inclusion) ===");
print("SQL equivalent: SELECT orderNumber, totalAmount FROM orders\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            _id: 0  // Exclude _id
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: $project - Field exclusion
// ============================================================

print("\n=== Example 5: $project (exclusion) ===");
print("Exclude specific fields (items is excluded)\n");

db.orders.aggregate([
    {
        $project: {
            items: 0  // Exclude items array
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: $project with computed fields
// ============================================================

print("\n=== Example 6: $project with computed fields ===");
print("SQL equivalent: SELECT orderNumber, totalAmount, shippingFee, (totalAmount + shippingFee) AS finalAmount\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            shippingFee: 1,
            finalAmount: { $add: ["$totalAmount", "$shippingFee"] }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: $project with nested field extraction
// ============================================================

print("\n=== Example 7: $project with nested field extraction ===");
print("Extract nested fields from embedded documents\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            firstProductId: { $arrayElemAt: ["$items.productId", 0] },  // Get first element
            firstProductName: { $arrayElemAt: ["$items.productName", 0] }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: String manipulation in $project
// ============================================================

print("\n=== Example 8: String manipulation ===");
print("Transform string fields\n");

db.customers.aggregate([
    {
        $project: {
            name: 1,
            email: 1,
            upperName: { $toUpper: "$name" },
            lowerEmail: { $toLower: "$email" },
            nameLength: { $strLenCP: "$name" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: Date field extraction
// ============================================================

print("\n=== Example 9: Date field extraction ===");
print("Extract year, month, day from date fields\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            orderDate: 1,
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            day: { $dayOfMonth: "$orderDate" },
            dayOfWeek: { $dayOfWeek: "$orderDate" }  // 1 = Sunday, 7 = Saturday
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: $match + $project pipeline
// ============================================================

print("\n=== Example 10: $match + $project pipeline ===");
print("SQL equivalent: SELECT orderNumber, totalAmount FROM orders WHERE status = 'completed'\n");

db.orders.aggregate([
    // Stage 1: Filter
    { $match: { status: "completed" } },
    // Stage 2: Select fields and compute
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            finalAmount: { $add: ["$totalAmount", "$shippingFee"] },
            orderMonth: { $month: "$orderDate" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: Complex filtering with $match
// ============================================================

print("\n=== Example 11: Complex filtering ===");
print("SQL equivalent: SELECT * FROM orders WHERE status IN ('completed', 'pending') AND totalAmount > 200000\n");

db.orders.aggregate([
    {
        $match: {
            status: { $in: ["completed", "pending"] },
            totalAmount: { $gt: 200000 }
        }
    },
    {
        $project: {
            orderNumber: 1,
            status: 1,
            totalAmount: 1,
            _id: 0
        }
    }
]).forEach(printjson);

// ============================================================
// Example 12: Mathematical operations
// ============================================================

print("\n=== Example 12: Mathematical operations ===");
print("Calculate discount and final price\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            price: 1,
            discount10: { $multiply: ["$price", 0.1] },
            discountedPrice: { $multiply: ["$price", 0.9] },
            priceInThousands: { $divide: ["$price", 1000] }
        }
    }
]).forEach(printjson);

// ============================================================
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Find all active customers from Seoul, showing only name and email (exclude _id)");
print("Solution:\n");

db.customers.aggregate([
    {
        $match: {
            status: "active",
            city: "Seoul"
        }
    },
    {
        $project: {
            _id: 0,
            name: 1,
            email: 1
        }
    }
]).forEach(printjson);

print("\n=== Script completed successfully! ===\n");
