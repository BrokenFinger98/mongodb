/**
 * 07. Conditional Expressions and Operators
 *
 * Learning objectives:
 * - $cond: If-then-else conditional expression
 * - $switch: Multi-branch conditional (like switch/case)
 * - $ifNull: Handle null/missing values
 * - Arithmetic expressions: $add, $subtract, $multiply, $divide, $mod
 * - Comparison operators: $eq, $ne, $gt, $gte, $lt, $lte
 * - Logical operators: $and, $or, $not
 * - String expressions: $concat, $substr, $toUpper, $toLower
 *
 * These expressions are used within aggregation stages like $project, $addFields, $match
 */

// ============================================================
// Database setup
// ============================================================

use('aggregation_practice');

// Clean up
db.orders.drop();
db.products.drop();
db.employees.drop();
db.students.drop();

// Insert sample data
print("\n=== Inserting sample data ===");

db.orders.insertMany([
    { orderNumber: "ORD001", customerId: "C001", status: "completed", totalAmount: 1200000, discount: null, orderDate: new Date("2024-01-15"), shippingFee: 0 },
    { orderNumber: "ORD002", customerId: "C002", status: "completed", totalAmount: 140000, discount: 14000, orderDate: new Date("2024-01-20"), shippingFee: 3000 },
    { orderNumber: "ORD003", customerId: "C001", status: "completed", totalAmount: 350000, discount: 0, orderDate: new Date("2024-02-05"), shippingFee: 0 },
    { orderNumber: "ORD004", customerId: "C003", status: "pending", totalAmount: 250000, orderDate: new Date("2024-02-10"), shippingFee: 5000 },
    { orderNumber: "ORD005", customerId: "C004", status: "cancelled", totalAmount: 1200000, discount: null, orderDate: new Date("2024-02-15"), shippingFee: 0 },
    { orderNumber: "ORD006", customerId: "C001", status: "completed", totalAmount: 610000, discount: 61000, orderDate: new Date("2024-03-01"), shippingFee: 0 },
    { orderNumber: "ORD007", customerId: "C005", status: "completed", totalAmount: 90000, orderDate: new Date("2024-03-10"), shippingFee: 3000 },
    { orderNumber: "ORD008", customerId: "C002", status: "completed", totalAmount: 700000, discount: 35000, orderDate: new Date("2024-03-15"), shippingFee: 0 }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50, rating: 4.5 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200, rating: 4.2 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150, rating: 4.8 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 5, rating: 4.6 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 0, rating: 4.3 },
    { _id: "P006", name: "Chair", category: "furniture", price: 180000, stock: 40, rating: null }
]);

db.employees.insertMany([
    { name: "Alice", department: "Engineering", salary: 80000000, performanceScore: 92, yearsOfService: 5 },
    { name: "Bob", department: "Sales", salary: 60000000, performanceScore: 85, yearsOfService: 3 },
    { name: "Charlie", department: "Engineering", salary: 95000000, performanceScore: 88, yearsOfService: 7 },
    { name: "David", department: "Marketing", salary: 55000000, performanceScore: 78, yearsOfService: 2 },
    { name: "Eve", department: "Sales", salary: 70000000, performanceScore: 95, yearsOfService: 4 },
    { name: "Frank", department: "Engineering", salary: 120000000, performanceScore: 97, yearsOfService: 10 }
]);

db.students.insertMany([
    { name: "Alice", midtermScore: 85, finalScore: 90, attendance: 95 },
    { name: "Bob", midtermScore: 75, finalScore: 80, attendance: 85 },
    { name: "Charlie", midtermScore: 90, finalScore: 92, attendance: 100 },
    { name: "David", midtermScore: 65, finalScore: 70, attendance: 75 },
    { name: "Eve", midtermScore: 95, finalScore: 98, attendance: 100 }
]);

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $cond (if-then-else)
// ============================================================

print("\n=== Example 1: $cond - Simple if-then-else ===");
print("Categorize orders by amount\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            orderSize: {
                $cond: {
                    if: { $gte: ["$totalAmount", 500000] },
                    then: "Large",
                    else: "Small"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 2: Nested $cond (multiple conditions)
// ============================================================

print("\n=== Example 2: Nested $cond - Multiple conditions ===");
print("Categorize into three sizes\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            orderSize: {
                $cond: {
                    if: { $gte: ["$totalAmount", 500000] },
                    then: "Large",
                    else: {
                        $cond: {
                            if: { $gte: ["$totalAmount", 200000] },
                            then: "Medium",
                            else: "Small"
                        }
                    }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 3: $switch (cleaner multi-branch)
// ============================================================

print("\n=== Example 3: $switch - Multiple conditions (cleaner) ===");
print("Better than nested $cond for multiple branches\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            orderSize: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalAmount", 1000000] }, then: "Extra Large" },
                        { case: { $gte: ["$totalAmount", 500000] }, then: "Large" },
                        { case: { $gte: ["$totalAmount", 200000] }, then: "Medium" },
                        { case: { $gte: ["$totalAmount", 100000] }, then: "Small" }
                    ],
                    default: "Tiny"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: $ifNull - Handle missing/null values
// ============================================================

print("\n=== Example 4: $ifNull - Provide default for null values ===");
print("Replace null discount with 0\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            discount: 1,
            discountApplied: { $ifNull: ["$discount", 0] },  // Use 0 if discount is null
            finalAmount: {
                $subtract: [
                    "$totalAmount",
                    { $ifNull: ["$discount", 0] }
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: Arithmetic expressions
// ============================================================

print("\n=== Example 5: Arithmetic operations ===");
print("Calculate total cost with shipping\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            shippingFee: 1,
            discount: { $ifNull: ["$discount", 0] },
            // Arithmetic operations
            subtotal: { $subtract: ["$totalAmount", { $ifNull: ["$discount", 0] }] },
            finalTotal: {
                $add: [
                    { $subtract: ["$totalAmount", { $ifNull: ["$discount", 0] }] },
                    "$shippingFee"
                ]
            },
            discountPercent: {
                $multiply: [
                    { $divide: [{ $ifNull: ["$discount", 0] }, "$totalAmount"] },
                    100
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: Comparison operators
// ============================================================

print("\n=== Example 6: Comparison operators ===");
print("Check various conditions\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            status: 1,
            isLargeOrder: { $gte: ["$totalAmount", 500000] },
            isCompleted: { $eq: ["$status", "completed"] },
            isNotPending: { $ne: ["$status", "pending"] },
            isSmallOrder: { $lt: ["$totalAmount", 200000] }
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 7: Logical operators ($and, $or, $not)
// ============================================================

print("\n=== Example 7: Logical operators ===");
print("Combine multiple conditions\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            status: 1,
            // AND: Large order AND completed
            isLargeCompleted: {
                $and: [
                    { $gte: ["$totalAmount", 500000] },
                    { $eq: ["$status", "completed"] }
                ]
            },
            // OR: Either pending or cancelled
            needsAttention: {
                $or: [
                    { $eq: ["$status", "pending"] },
                    { $eq: ["$status", "cancelled"] }
                ]
            },
            // NOT: Not completed
            isNotCompleted: {
                $not: { $eq: ["$status", "completed"] }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: String expressions
// ============================================================

print("\n=== Example 8: String operations ===");
print("Manipulate string fields\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            category: 1,
            // Concatenate strings
            displayName: {
                $concat: [
                    { $toUpper: { $substr: ["$category", 0, 1] } },  // First letter uppercase
                    { $substr: ["$category", 1, -1] },               // Rest of category
                    " - ",
                    "$name"
                ]
            },
            // String manipulation
            upperName: { $toUpper: "$name" },
            lowerCategory: { $toLower: "$category" },
            nameLength: { $strLenCP: "$name" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: Complex business logic
// ============================================================

print("\n=== Example 9: Complex business logic - Stock status ===");
print("Determine stock status and action needed\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            stock: 1,
            // Stock status
            stockStatus: {
                $switch: {
                    branches: [
                        { case: { $eq: ["$stock", 0] }, then: "Out of Stock" },
                        { case: { $lte: ["$stock", 10] }, then: "Low Stock" },
                        { case: { $lte: ["$stock", 50] }, then: "Normal" }
                    ],
                    default: "High Stock"
                }
            },
            // Action required
            actionRequired: {
                $cond: {
                    if: { $lte: ["$stock", 10] },
                    then: "Order More",
                    else: "No Action"
                }
            },
            // Urgency level
            urgencyLevel: {
                $cond: {
                    if: { $eq: ["$stock", 0] },
                    then: "Critical",
                    else: {
                        $cond: {
                            if: { $lte: ["$stock", 5] },
                            then: "High",
                            else: {
                                $cond: {
                                    if: { $lte: ["$stock", 20] },
                                    then: "Medium",
                                    else: "Low"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: Calculate bonus based on performance
// ============================================================

print("\n=== Example 10: Employee bonus calculation ===");
print("Calculate bonus based on performance score and years of service\n");

db.employees.aggregate([
    {
        $project: {
            name: 1,
            department: 1,
            salary: 1,
            performanceScore: 1,
            yearsOfService: 1,
            // Performance tier
            performanceTier: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$performanceScore", 90] }, then: "Excellent" },
                        { case: { $gte: ["$performanceScore", 80] }, then: "Good" },
                        { case: { $gte: ["$performanceScore", 70] }, then: "Satisfactory" }
                    ],
                    default: "Needs Improvement"
                }
            },
            // Bonus percentage
            bonusPercentage: {
                $add: [
                    // Base bonus by performance
                    {
                        $switch: {
                            branches: [
                                { case: { $gte: ["$performanceScore", 90] }, then: 15 },
                                { case: { $gte: ["$performanceScore", 80] }, then: 10 },
                                { case: { $gte: ["$performanceScore", 70] }, then: 5 }
                            ],
                            default: 0
                        }
                    },
                    // Additional bonus for years of service
                    {
                        $cond: {
                            if: { $gte: ["$yearsOfService", 5] },
                            then: { $multiply: [{ $subtract: ["$yearsOfService", 4] }, 1] },  // 1% per year after 5
                            else: 0
                        }
                    }
                ]
            },
            // Calculate actual bonus amount
            bonusAmount: {
                $multiply: [
                    "$salary",
                    {
                        $divide: [
                            {
                                $add: [
                                    {
                                        $switch: {
                                            branches: [
                                                { case: { $gte: ["$performanceScore", 90] }, then: 15 },
                                                { case: { $gte: ["$performanceScore", 80] }, then: 10 },
                                                { case: { $gte: ["$performanceScore", 70] }, then: 5 }
                                            ],
                                            default: 0
                                        }
                                    },
                                    {
                                        $cond: {
                                            if: { $gte: ["$yearsOfService", 5] },
                                            then: { $multiply: [{ $subtract: ["$yearsOfService", 4] }, 1] },
                                            else: 0
                                        }
                                    }
                                ]
                            },
                            100
                        ]
                    }
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: Grade calculation
// ============================================================

print("\n=== Example 11: Student grade calculation ===");
print("Calculate final grade with weighted average\n");

db.students.aggregate([
    {
        $project: {
            name: 1,
            midtermScore: 1,
            finalScore: 1,
            attendance: 1,
            // Weighted average: midterm 30%, final 50%, attendance 20%
            totalScore: {
                $add: [
                    { $multiply: ["$midtermScore", 0.3] },
                    { $multiply: ["$finalScore", 0.5] },
                    { $multiply: ["$attendance", 0.2] }
                ]
            },
            // Letter grade
            letterGrade: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $gte: [
                                    {
                                        $add: [
                                            { $multiply: ["$midtermScore", 0.3] },
                                            { $multiply: ["$finalScore", 0.5] },
                                            { $multiply: ["$attendance", 0.2] }
                                        ]
                                    },
                                    90
                                ]
                            },
                            then: "A"
                        },
                        {
                            case: {
                                $gte: [
                                    {
                                        $add: [
                                            { $multiply: ["$midtermScore", 0.3] },
                                            { $multiply: ["$finalScore", 0.5] },
                                            { $multiply: ["$attendance", 0.2] }
                                        ]
                                    },
                                    80
                                ]
                            },
                            then: "B"
                        },
                        {
                            case: {
                                $gte: [
                                    {
                                        $add: [
                                            { $multiply: ["$midtermScore", 0.3] },
                                            { $multiply: ["$finalScore", 0.5] },
                                            { $multiply: ["$attendance", 0.2] }
                                        ]
                                    },
                                    70
                                ]
                            },
                            then: "C"
                        }
                    ],
                    default: "F"
                }
            },
            // Pass/Fail
            status: {
                $cond: {
                    if: {
                        $gte: [
                            {
                                $add: [
                                    { $multiply: ["$midtermScore", 0.3] },
                                    { $multiply: ["$finalScore", 0.5] },
                                    { $multiply: ["$attendance", 0.2] }
                                ]
                            },
                            70
                        ]
                    },
                    then: "Pass",
                    else: "Fail"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 12: Product rating with fallback
// ============================================================

print("\n=== Example 12: Product rating with null handling ===");
print("Handle missing ratings and categorize products\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            category: 1,
            price: 1,
            rating: 1,
            // Use default rating if null
            effectiveRating: { $ifNull: ["$rating", 3.0] },
            // Rating category
            ratingCategory: {
                $switch: {
                    branches: [
                        { case: { $gte: [{ $ifNull: ["$rating", 3.0] }, 4.5] }, then: "Excellent" },
                        { case: { $gte: [{ $ifNull: ["$rating", 3.0] }, 4.0] }, then: "Good" },
                        { case: { $gte: [{ $ifNull: ["$rating", 3.0] }, 3.0] }, then: "Average" }
                    ],
                    default: "Below Average"
                }
            },
            // Recommendation
            recommended: {
                $and: [
                    { $gte: [{ $ifNull: ["$rating", 0] }, 4.0] },
                    { $gt: ["$stock", 0] }
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Create a customer order analysis with:");
print("  1. Calculate actual paid amount (totalAmount - discount + shippingFee)");
print("  2. Determine discount percentage (handle null discounts)");
print("  3. Categorize order priority based on:");
print("     - High: Large orders (>= 500000) that are pending");
print("     - Medium: Pending orders < 500000");
print("     - Low: All other orders");
print("  4. Add order age in days from orderDate to now\n");
print("Solution:\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            status: 1,
            totalAmount: 1,
            discount: { $ifNull: ["$discount", 0] },
            shippingFee: 1,
            orderDate: 1,
            // Calculate actual paid amount
            actualPaid: {
                $add: [
                    { $subtract: ["$totalAmount", { $ifNull: ["$discount", 0] }] },
                    "$shippingFee"
                ]
            },
            // Discount percentage
            discountPercentage: {
                $multiply: [
                    { $divide: [{ $ifNull: ["$discount", 0] }, "$totalAmount"] },
                    100
                ]
            },
            // Order priority
            priority: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $and: [
                                    { $eq: ["$status", "pending"] },
                                    { $gte: ["$totalAmount", 500000] }
                                ]
                            },
                            then: "High"
                        },
                        {
                            case: { $eq: ["$status", "pending"] },
                            then: "Medium"
                        }
                    ],
                    default: "Low"
                }
            },
            // Order age in days
            orderAgeInDays: {
                $divide: [
                    { $subtract: [new Date(), "$orderDate"] },
                    1000 * 60 * 60 * 24  // Convert milliseconds to days
                ]
            }
        }
    },
    { $sort: { priority: 1, orderAgeInDays: -1 } }
]).forEach(printjson);

print("\n=== Script completed successfully! ===\n");
