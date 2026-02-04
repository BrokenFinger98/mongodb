/**
 * 06. $addFields, $bucket, and $bucketAuto
 *
 * Learning objectives:
 * - $addFields: Add new computed fields without excluding existing ones
 * - $set: Alias for $addFields
 * - $bucket: Group documents into ranges (manual boundaries)
 * - $bucketAuto: Automatic bucketing by count
 * - Use cases: categorization, histogram, data enrichment
 *
 * Difference from $project:
 * - $project: Must explicitly include all fields you want to keep
 * - $addFields: Adds new fields while preserving all existing fields
 */

// ============================================================
// Database setup
// ============================================================

use('aggregation_practice');

// Clean up
db.orders.drop();
db.products.drop();
db.customers.drop();
db.sales.drop();

// Insert sample data
print("\n=== Inserting sample data ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", age: 28, city: "Seoul", memberSince: new Date("2023-01-15") },
    { _id: "C002", name: "Bob", age: 35, city: "Busan", memberSince: new Date("2023-03-20") },
    { _id: "C003", name: "Charlie", age: 42, city: "Incheon", memberSince: new Date("2023-05-10") },
    { _id: "C004", name: "David", age: 31, city: "Seoul", memberSince: new Date("2023-07-01") },
    { _id: "C005", name: "Eve", age: 26, city: "Seoul", memberSince: new Date("2023-09-15") },
    { _id: "C006", name: "Frank", age: 55, city: "Busan", memberSince: new Date("2023-02-10") },
    { _id: "C007", name: "Grace", age: 23, city: "Seoul", memberSince: new Date("2023-11-20") },
    { _id: "C008", name: "Henry", age: 48, city: "Incheon", memberSince: new Date("2023-06-15") }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, cost: 900000, stock: 50 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, cost: 15000, stock: 200 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, cost: 45000, stock: 150 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, cost: 250000, stock: 80 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, cost: 180000, stock: 30 },
    { _id: "P006", name: "Chair", category: "furniture", price: 180000, cost: 120000, stock: 40 }
]);

db.orders.insertMany([
    { orderNumber: "ORD001", customerId: "C001", totalAmount: 1200000, orderDate: new Date("2024-01-15") },
    { orderNumber: "ORD002", customerId: "C002", totalAmount: 140000, orderDate: new Date("2024-01-20") },
    { orderNumber: "ORD003", customerId: "C001", totalAmount: 350000, orderDate: new Date("2024-02-05") },
    { orderNumber: "ORD004", customerId: "C003", totalAmount: 250000, orderDate: new Date("2024-02-10") },
    { orderNumber: "ORD005", customerId: "C004", totalAmount: 1200000, orderDate: new Date("2024-02-15") },
    { orderNumber: "ORD006", customerId: "C001", totalAmount: 610000, orderDate: new Date("2024-03-01") },
    { orderNumber: "ORD007", customerId: "C005", totalAmount: 90000, orderDate: new Date("2024-03-10") },
    { orderNumber: "ORD008", customerId: "C002", totalAmount: 700000, orderDate: new Date("2024-03-15") },
    { orderNumber: "ORD009", customerId: "C003", totalAmount: 450000, orderDate: new Date("2024-03-20") },
    { orderNumber: "ORD010", customerId: "C004", totalAmount: 180000, orderDate: new Date("2024-03-25") },
    { orderNumber: "ORD011", customerId: "C005", totalAmount: 320000, orderDate: new Date("2024-04-01") },
    { orderNumber: "ORD012", customerId: "C001", totalAmount: 890000, orderDate: new Date("2024-04-05") },
    { orderNumber: "ORD013", customerId: "C002", totalAmount: 150000, orderDate: new Date("2024-04-10") },
    { orderNumber: "ORD014", customerId: "C003", totalAmount: 220000, orderDate: new Date("2024-04-15") },
    { orderNumber: "ORD015", customerId: "C006", totalAmount: 560000, orderDate: new Date("2024-04-20") }
]);

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $addFields
// ============================================================

print("\n=== Example 1: Add computed fields with $addFields ===");
print("All original fields are preserved\n");

db.products.aggregate([
    {
        $addFields: {
            profit: { $subtract: ["$price", "$cost"] },
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                    100
                ]
            }
        }
    },
    { $limit: 3 }
]).forEach(printjson);

// ============================================================
// Example 2: Comparison - $addFields vs $project
// ============================================================

print("\n=== Example 2: $addFields vs $project ===");

print("\nUsing $project (must list all fields to keep):");
db.products.aggregate([
    {
        $project: {
            name: 1,
            price: 1,
            cost: 1,
            profit: { $subtract: ["$price", "$cost"] }
            // category, stock, _id are lost unless explicitly included
        }
    },
    { $limit: 2 }
]).forEach(printjson);

print("\nUsing $addFields (all fields preserved automatically):");
db.products.aggregate([
    {
        $addFields: {
            profit: { $subtract: ["$price", "$cost"] }
            // All original fields (category, stock, etc.) are preserved
        }
    },
    { $limit: 2 }
]).forEach(printjson);

// ============================================================
// Example 3: $set (alias for $addFields)
// ============================================================

print("\n=== Example 3: $set (same as $addFields) ===");
print("$set and $addFields are identical\n");

db.products.aggregate([
    {
        $set: {  // Exactly same as $addFields
            stockValue: { $multiply: ["$cost", "$stock"] },
            inventoryStatus: {
                $cond: {
                    if: { $gte: ["$stock", 100] },
                    then: "High",
                    else: { $cond: {
                        if: { $gte: ["$stock", 50] },
                        then: "Medium",
                        else: "Low"
                    }}
                }
            }
        }
    },
    { $limit: 3 }
]).forEach(printjson);

// ============================================================
// Example 4: Add date extraction fields
// ============================================================

print("\n=== Example 4: Extract date components ===");
print("Add year, month, day fields from orderDate\n");

db.orders.aggregate([
    {
        $addFields: {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
            dayOfMonth: { $dayOfMonth: "$orderDate" },
            dayOfWeek: { $dayOfWeek: "$orderDate" },
            quarter: {
                $ceil: { $divide: [{ $month: "$orderDate" }, 3] }
            }
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 5: $bucket - Manual price ranges
// ============================================================

print("\n=== Example 5: $bucket - Group orders by price ranges ===");
print("Create manual buckets with custom boundaries\n");

db.orders.aggregate([
    {
        $bucket: {
            groupBy: "$totalAmount",          // Field to bucket by
            boundaries: [0, 100000, 300000, 600000, 1000000, 2000000],  // Bucket boundaries
            default: "Other",                 // For values outside boundaries
            output: {
                count: { $sum: 1 },
                orders: { $push: "$orderNumber" },
                avgAmount: { $avg: "$totalAmount" },
                totalRevenue: { $sum: "$totalAmount" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: $bucket - Customer age groups
// ============================================================

print("\n=== Example 6: $bucket - Customer age demographics ===");
print("Segment customers by age groups\n");

db.customers.aggregate([
    {
        $bucket: {
            groupBy: "$age",
            boundaries: [0, 25, 35, 50, 100],  // Age ranges
            default: "Other",
            output: {
                count: { $sum: 1 },
                customers: { $push: "$name" },
                avgAge: { $avg: "$age" },
                cities: { $addToSet: "$city" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: $bucketAuto - Automatic bucketing
// ============================================================

print("\n=== Example 7: $bucketAuto - Automatic price buckets ===");
print("MongoDB automatically determines bucket boundaries\n");

db.orders.aggregate([
    {
        $bucketAuto: {
            groupBy: "$totalAmount",
            buckets: 4,                       // Number of buckets (MongoDB determines boundaries)
            output: {
                count: { $sum: 1 },
                minAmount: { $min: "$totalAmount" },
                maxAmount: { $max: "$totalAmount" },
                avgAmount: { $avg: "$totalAmount" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: $bucketAuto with granularity
// ============================================================

print("\n=== Example 8: $bucketAuto with granularity ===");
print("Use preferred numbers for bucket boundaries\n");

db.orders.aggregate([
    {
        $bucketAuto: {
            groupBy: "$totalAmount",
            buckets: 5,
            granularity: "POWERSOF2",        // R5, R10, R20, R40, R80, 1-2-5, E6, E12, E24, E48, E96, E192, POWERSOF2
            output: {
                count: { $sum: 1 },
                orders: { $push: "$orderNumber" },
                avgAmount: { $avg: "$totalAmount" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: Combine $addFields with $bucket
// ============================================================

print("\n=== Example 9: Add fields then bucket ===");
print("Calculate profit margin then group by ranges\n");

db.products.aggregate([
    // Step 1: Add profit margin field
    {
        $addFields: {
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                    100
                ]
            }
        }
    },
    // Step 2: Bucket by profit margin
    {
        $bucket: {
            groupBy: "$profitMargin",
            boundaries: [0, 20, 30, 40, 100],  // Profit margin ranges
            default: "Other",
            output: {
                count: { $sum: 1 },
                products: { $push: "$name" },
                avgMargin: { $avg: "$profitMargin" },
                categories: { $addToSet: "$category" }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: Complex field calculations
// ============================================================

print("\n=== Example 10: Multiple computed fields ===");
print("Add multiple calculated fields at once\n");

db.orders.aggregate([
    {
        $addFields: {
            // Date fields
            orderYear: { $year: "$orderDate" },
            orderMonth: { $month: "$orderDate" },
            // Categorization
            orderSize: {
                $switch: {
                    branches: [
                        { case: { $lt: ["$totalAmount", 100000] }, then: "Small" },
                        { case: { $lt: ["$totalAmount", 500000] }, then: "Medium" },
                        { case: { $lt: ["$totalAmount", 1000000] }, then: "Large" }
                    ],
                    default: "Extra Large"
                }
            },
            // Discount calculation (hypothetical)
            discount: {
                $cond: {
                    if: { $gte: ["$totalAmount", 500000] },
                    then: { $multiply: ["$totalAmount", 0.1] },
                    else: 0
                }
            },
            finalAmount: {
                $subtract: [
                    "$totalAmount",
                    {
                        $cond: {
                            if: { $gte: ["$totalAmount", 500000] },
                            then: { $multiply: ["$totalAmount", 0.1] },
                            else: 0
                        }
                    }
                ]
            }
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 11: Real-world example - Customer segmentation
// ============================================================

print("\n=== Example 11: Customer segmentation by total spending ===");
print("Calculate total spending per customer and segment them\n");

db.orders.aggregate([
    // Group by customer
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    // Add segment field
    {
        $addFields: {
            customerSegment: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalSpent", 1500000] }, then: "VIP" },
                        { case: { $gte: ["$totalSpent", 500000] }, then: "Gold" },
                        { case: { $gte: ["$totalSpent", 200000] }, then: "Silver" }
                    ],
                    default: "Bronze"
                }
            },
            avgOrderValue: { $divide: ["$totalSpent", "$orderCount"] }
        }
    },
    { $sort: { totalSpent: -1 } }
]).forEach(printjson);

// ============================================================
// Example 12: Histogram with $bucketAuto
// ============================================================

print("\n=== Example 12: Order amount histogram ===");
print("Create a histogram showing order distribution\n");

db.orders.aggregate([
    {
        $bucketAuto: {
            groupBy: "$totalAmount",
            buckets: 5,
            output: {
                count: { $sum: 1 },
                minAmount: { $min: "$totalAmount" },
                maxAmount: { $max: "$totalAmount" },
                orders: { $push: { orderNumber: "$orderNumber", amount: "$totalAmount" } }
            }
        }
    },
    // Add visual bar
    {
        $addFields: {
            visualBar: {
                $reduce: {
                    input: { $range: [0, "$count"] },
                    initialValue: "",
                    in: { $concat: ["$$value", "█"] }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 13: Time-based bucketing
// ============================================================

print("\n=== Example 13: Monthly order analysis ===");
print("Extract month then bucket by order count\n");

db.orders.aggregate([
    {
        $addFields: {
            month: { $month: "$orderDate" },
            monthName: {
                $switch: {
                    branches: [
                        { case: { $eq: [{ $month: "$orderDate" }, 1] }, then: "January" },
                        { case: { $eq: [{ $month: "$orderDate" }, 2] }, then: "February" },
                        { case: { $eq: [{ $month: "$orderDate" }, 3] }, then: "March" },
                        { case: { $eq: [{ $month: "$orderDate" }, 4] }, then: "April" }
                    ],
                    default: "Other"
                }
            }
        }
    },
    {
        $group: {
            _id: "$monthName",
            orderCount: { $sum: 1 },
            totalRevenue: { $sum: "$totalAmount" },
            avgOrderValue: { $avg: "$totalAmount" }
        }
    },
    { $sort: { _id: 1 } }
]).forEach(printjson);

// ============================================================
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Product profitability analysis");
print("Requirements:");
print("  1. Calculate profit and profit margin for each product");
print("  2. Add a profitability category (High >30%, Medium 20-30%, Low <20%)");
print("  3. Group products by profit margin ranges using $bucket");
print("  4. Show count and average margin per bucket\n");
print("Solution:\n");

db.products.aggregate([
    // Step 1: Add profit calculations
    {
        $addFields: {
            profit: { $subtract: ["$price", "$cost"] },
            profitMargin: {
                $multiply: [
                    { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                    100
                ]
            },
            profitCategory: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $gte: [
                                    { $multiply: [
                                        { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                                        100
                                    ]},
                                    30
                                ]
                            },
                            then: "High"
                        },
                        {
                            case: {
                                $gte: [
                                    { $multiply: [
                                        { $divide: [{ $subtract: ["$price", "$cost"] }, "$price"] },
                                        100
                                    ]},
                                    20
                                ]
                            },
                            then: "Medium"
                        }
                    ],
                    default: "Low"
                }
            }
        }
    },
    // Step 2: Bucket by profit margin
    {
        $bucket: {
            groupBy: "$profitMargin",
            boundaries: [0, 20, 30, 40, 100],
            default: "Other",
            output: {
                count: { $sum: 1 },
                products: { $push: "$name" },
                avgMargin: { $avg: "$profitMargin" },
                totalProfit: { $sum: "$profit" }
            }
        }
    }
]).forEach(printjson);

print("\n=== Script completed successfully! ===\n");
