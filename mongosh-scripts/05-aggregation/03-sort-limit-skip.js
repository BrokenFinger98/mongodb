/**
 * 03. $sort, $limit, and $skip
 *
 * Learning objectives:
 * - $sort: Order documents (equivalent to SQL ORDER BY)
 * - $limit: Limit number of results (equivalent to SQL LIMIT)
 * - $skip: Skip documents (equivalent to SQL OFFSET)
 * - Pipeline ordering and optimization
 * - Pagination patterns in aggregation
 *
 * SQL comparison:
 * SELECT * FROM orders ORDER BY totalAmount DESC LIMIT 5 OFFSET 10
 * ->
 * db.orders.aggregate([
 *   { $sort: { totalAmount: -1 } },
 *   { $skip: 10 },
 *   { $limit: 5 }
 * ])
 */

// ============================================================
// Database setup
// ============================================================

use('aggregation_practice');

// Clean up
db.orders.drop();
db.customers.drop();

// Insert sample data
print("\n=== Inserting sample data ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", city: "Seoul", age: 28 },
    { _id: "C002", name: "Bob", city: "Busan", age: 35 },
    { _id: "C003", name: "Charlie", city: "Incheon", age: 42 },
    { _id: "C004", name: "David", city: "Seoul", age: 31 },
    { _id: "C005", name: "Eve", city: "Seoul", age: 26 }
]);

// Insert 20 orders for better pagination examples
db.orders.insertMany([
    { orderNumber: "ORD001", customerId: "C001", status: "completed", orderDate: new Date("2024-01-15"), totalAmount: 1200000 },
    { orderNumber: "ORD002", customerId: "C002", status: "completed", orderDate: new Date("2024-01-20"), totalAmount: 140000 },
    { orderNumber: "ORD003", customerId: "C001", status: "completed", orderDate: new Date("2024-02-05"), totalAmount: 350000 },
    { orderNumber: "ORD004", customerId: "C003", status: "pending", orderDate: new Date("2024-02-10"), totalAmount: 250000 },
    { orderNumber: "ORD005", customerId: "C004", status: "cancelled", orderDate: new Date("2024-02-15"), totalAmount: 1200000 },
    { orderNumber: "ORD006", customerId: "C001", status: "completed", orderDate: new Date("2024-03-01"), totalAmount: 610000 },
    { orderNumber: "ORD007", customerId: "C005", status: "completed", orderDate: new Date("2024-03-10"), totalAmount: 90000 },
    { orderNumber: "ORD008", customerId: "C002", status: "completed", orderDate: new Date("2024-03-15"), totalAmount: 700000 },
    { orderNumber: "ORD009", customerId: "C003", status: "completed", orderDate: new Date("2024-03-20"), totalAmount: 450000 },
    { orderNumber: "ORD010", customerId: "C004", status: "completed", orderDate: new Date("2024-03-25"), totalAmount: 180000 },
    { orderNumber: "ORD011", customerId: "C005", status: "pending", orderDate: new Date("2024-04-01"), totalAmount: 320000 },
    { orderNumber: "ORD012", customerId: "C001", status: "completed", orderDate: new Date("2024-04-05"), totalAmount: 890000 },
    { orderNumber: "ORD013", customerId: "C002", status: "completed", orderDate: new Date("2024-04-10"), totalAmount: 150000 },
    { orderNumber: "ORD014", customerId: "C003", status: "completed", orderDate: new Date("2024-04-15"), totalAmount: 220000 },
    { orderNumber: "ORD015", customerId: "C004", status: "cancelled", orderDate: new Date("2024-04-20"), totalAmount: 560000 },
    { orderNumber: "ORD016", customerId: "C005", status: "completed", orderDate: new Date("2024-04-25"), totalAmount: 410000 },
    { orderNumber: "ORD017", customerId: "C001", status: "completed", orderDate: new Date("2024-05-01"), totalAmount: 770000 },
    { orderNumber: "ORD018", customerId: "C002", status: "pending", orderDate: new Date("2024-05-05"), totalAmount: 290000 },
    { orderNumber: "ORD019", customerId: "C003", status: "completed", orderDate: new Date("2024-05-10"), totalAmount: 640000 },
    { orderNumber: "ORD020", customerId: "C004", status: "completed", orderDate: new Date("2024-05-15"), totalAmount: 380000 }
]);

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $sort (ascending)
// ============================================================

print("\n=== Example 1: Sort by amount (ascending) ===");
print("SQL equivalent: SELECT * FROM orders ORDER BY totalAmount ASC\n");

db.orders.aggregate([
    { $sort: { totalAmount: 1 } },     // 1 = ascending
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    },
    { $limit: 5 }                       // Show only first 5
]).forEach(printjson);

// ============================================================
// Example 2: $sort (descending)
// ============================================================

print("\n=== Example 2: Sort by amount (descending) ===");
print("SQL equivalent: SELECT * FROM orders ORDER BY totalAmount DESC\n");

db.orders.aggregate([
    { $sort: { totalAmount: -1 } },    // -1 = descending
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 3: Multi-field sort
// ============================================================

print("\n=== Example 3: Sort by multiple fields ===");
print("SQL equivalent: SELECT * FROM orders ORDER BY status ASC, totalAmount DESC\n");

db.orders.aggregate([
    {
        $sort: {
            status: 1,           // First by status (ascending)
            totalAmount: -1      // Then by amount (descending)
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            status: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: $limit - Top N results
// ============================================================

print("\n=== Example 4: Top 5 highest orders ===");
print("SQL equivalent: SELECT * FROM orders ORDER BY totalAmount DESC LIMIT 5\n");

db.orders.aggregate([
    { $sort: { totalAmount: -1 } },
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerId: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: $skip - Skip first N documents
// ============================================================

print("\n=== Example 5: Skip first 5 orders, show next 5 ===");
print("SQL equivalent: SELECT * FROM orders ORDER BY totalAmount DESC LIMIT 5 OFFSET 5\n");

db.orders.aggregate([
    { $sort: { totalAmount: -1 } },
    { $skip: 5 },                       // Skip first 5
    { $limit: 5 },                      // Take next 5
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: Pagination pattern (page 1)
// ============================================================

print("\n=== Example 6: Pagination - Page 1 (5 items per page) ===");
print("Page 1: skip 0, limit 5\n");

const pageSize = 5;
const page = 1;
const skipCount = (page - 1) * pageSize;

db.orders.aggregate([
    { $sort: { orderDate: -1 } },      // Most recent first
    { $skip: skipCount },
    { $limit: pageSize },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: Pagination pattern (page 3)
// ============================================================

print("\n=== Example 7: Pagination - Page 3 (5 items per page) ===");
print("Page 3: skip 10, limit 5\n");

const page3 = 3;
const skipCount3 = (page3 - 1) * pageSize;

db.orders.aggregate([
    { $sort: { orderDate: -1 } },
    { $skip: skipCount3 },
    { $limit: pageSize },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: Sort after $group
// ============================================================

print("\n=== Example 8: Top 3 customers by total spending ===");
print("SQL equivalent: SELECT customerId, SUM(totalAmount) FROM orders GROUP BY customerId ORDER BY SUM(totalAmount) DESC LIMIT 3\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    { $sort: { totalSpent: -1 } },     // Sort after grouping
    { $limit: 3 }                       // Top 3
]).forEach(printjson);

// ============================================================
// Example 9: Pipeline order optimization
// ============================================================

print("\n=== Example 9: Filter before sort (optimized) ===");
print("Best practice: $match before $sort reduces documents to sort\n");

db.orders.aggregate([
    { $match: { status: "completed" } },    // Filter first (reduces dataset)
    { $sort: { totalAmount: -1 } },         // Then sort (fewer documents)
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            status: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: Sort with date fields
// ============================================================

print("\n=== Example 10: Recent orders (date sorting) ===");
print("SQL equivalent: SELECT * FROM orders ORDER BY orderDate DESC LIMIT 5\n");

db.orders.aggregate([
    { $sort: { orderDate: -1 } },      // Most recent first
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: Complex pagination with filtering
// ============================================================

print("\n=== Example 11: Paginate completed orders only ===");
print("Filter + Sort + Pagination\n");

db.orders.aggregate([
    { $match: { status: "completed" } },    // Filter
    { $sort: { totalAmount: -1 } },         // Sort
    { $skip: 5 },                           // Skip
    { $limit: 5 },                          // Limit
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            orderDate: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 12: Get total count for pagination
// ============================================================

print("\n=== Example 12: Total count for pagination metadata ===");
print("Useful for showing 'Page X of Y'\n");

// Get total count
const totalCount = db.orders.countDocuments({ status: "completed" });
const totalPages = Math.ceil(totalCount / pageSize);

print(`Total completed orders: ${totalCount}`);
print(`Page size: ${pageSize}`);
print(`Total pages: ${totalPages}\n`);

// Get page data
db.orders.aggregate([
    { $match: { status: "completed" } },
    { $sort: { totalAmount: -1 } },
    { $skip: 0 },
    { $limit: pageSize },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 13: $limit with $group (top per group)
// ============================================================

print("\n=== Example 13: Highest order per customer ===");
print("Using $sort + $group with $first to get top per group\n");

db.orders.aggregate([
    { $sort: { customerId: 1, totalAmount: -1 } },  // Sort by customer, then amount
    {
        $group: {
            _id: "$customerId",
            highestOrder: { $first: "$orderNumber" },   // First after sort
            highestAmount: { $first: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 14: Performance tip - Index usage
// ============================================================

print("\n=== Example 14: Performance tip - Use indexes ===");
print("When sorting on a field, create an index for better performance\n");

// Create index for common sort field
db.orders.createIndex({ totalAmount: -1 });
db.orders.createIndex({ orderDate: -1 });

print("Indexes created: totalAmount, orderDate");
print("These indexes will speed up sort operations\n");

// Show indexes
db.orders.getIndexes().forEach(printjson);

// ============================================================
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Create a leaderboard showing top 5 customers by order count");
print("Requirements:");
print("  1. Count orders per customer");
print("  2. Sort by order count (descending)");
print("  3. Show top 5 only");
print("  4. Exclude _id from results\n");
print("Solution:\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    },
    { $sort: { orderCount: -1 } },
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            customerId: "$_id",
            orderCount: 1,
            totalSpent: 1
        }
    }
]).forEach(printjson);

print("\n=== Script completed successfully! ===\n");
