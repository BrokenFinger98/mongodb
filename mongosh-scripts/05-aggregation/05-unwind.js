/**
 * 05. $unwind - Array Unwinding
 *
 * Learning objectives:
 * - $unwind: Deconstruct arrays into separate documents
 * - preserveNullAndEmptyArrays option
 * - includeArrayIndex option
 * - Working with embedded documents
 * - Array flattening patterns
 *
 * Concept:
 * $unwind converts each element of an array into a separate document
 * Input:  { _id: 1, items: ['a', 'b', 'c'] }
 * Output: { _id: 1, items: 'a' }
 *         { _id: 1, items: 'b' }
 *         { _id: 1, items: 'c' }
 */

// ============================================================
// Database setup
// ============================================================

use('aggregation_practice');

// Clean up
db.orders.drop();
db.surveys.drop();
db.students.drop();

// Insert sample data
print("\n=== Inserting sample data ===");

db.orders.insertMany([
    {
        _id: "O001",
        orderNumber: "ORD001",
        customerId: "C001",
        customerName: "Alice",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000 },
            { productId: "P002", productName: "Mouse", quantity: 2, price: 30000 },
            { productId: "P003", productName: "Keyboard", quantity: 1, price: 80000 }
        ],
        totalAmount: 1340000
    },
    {
        _id: "O002",
        orderNumber: "ORD002",
        customerId: "C002",
        customerName: "Bob",
        status: "completed",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000
    },
    {
        _id: "O003",
        orderNumber: "ORD003",
        customerId: "C003",
        customerName: "Charlie",
        status: "pending",
        orderDate: new Date("2024-03-05"),
        items: []  // Empty array
    },
    {
        _id: "O004",
        orderNumber: "ORD004",
        customerId: "C004",
        customerName: "David",
        status: "completed",
        orderDate: new Date("2024-03-20"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000 },
            { productId: "P006", productName: "Chair", quantity: 2, price: 180000 }
        ],
        totalAmount: 610000
    }
]);

db.surveys.insertMany([
    {
        _id: "S001",
        surveyName: "Customer Satisfaction Q1 2024",
        respondent: "Alice",
        responses: [
            { question: "How satisfied are you?", answer: 5 },
            { question: "Would you recommend us?", answer: "Yes" },
            { question: "What can we improve?", answer: "Faster shipping" }
        ]
    },
    {
        _id: "S002",
        surveyName: "Customer Satisfaction Q1 2024",
        respondent: "Bob",
        responses: [
            { question: "How satisfied are you?", answer: 4 },
            { question: "Would you recommend us?", answer: "Yes" }
        ]
    },
    {
        _id: "S003",
        surveyName: "Customer Satisfaction Q1 2024",
        respondent: "Charlie",
        responses: []  // No responses
    }
]);

db.students.insertMany([
    {
        _id: "ST001",
        name: "Alice",
        courses: [
            { courseId: "CS101", courseName: "Programming", grade: "A", credits: 3 },
            { courseId: "CS102", courseName: "Data Structures", grade: "B+", credits: 3 },
            { courseId: "MATH201", courseName: "Calculus", grade: "A-", credits: 4 }
        ]
    },
    {
        _id: "ST002",
        name: "Bob",
        courses: [
            { courseId: "CS101", courseName: "Programming", grade: "B", credits: 3 },
            { courseId: "ENG101", courseName: "English", grade: "A", credits: 3 }
        ]
    },
    {
        _id: "ST003",
        name: "Charlie",
        courses: []  // Not enrolled in any courses
    }
]);

print("Sample data inserted successfully!\n");

// ============================================================
// Example 1: Basic $unwind
// ============================================================

print("\n=== Example 1: Basic unwind - Expand order items ===");
print("Convert each order item into a separate document\n");

db.orders.aggregate([
    { $unwind: "$items" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            quantity: "$items.quantity",
            price: "$items.price"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 2: $unwind removes empty arrays by default
// ============================================================

print("\n=== Example 2: Default behavior - Empty arrays removed ===");
print("Notice: ORD003 (with empty items array) is not in the result\n");

const resultCount = db.orders.aggregate([
    { $unwind: "$items" }
]).toArray().length;

print(`Total documents after unwind: ${resultCount}`);
print("(Original: 4 orders, but only 3 have items)\n");

// ============================================================
// Example 3: preserveNullAndEmptyArrays option
// ============================================================

print("\n=== Example 3: Preserve empty arrays ===");
print("Use preserveNullAndEmptyArrays: true to keep documents with empty arrays\n");

db.orders.aggregate([
    {
        $unwind: {
            path: "$items",
            preserveNullAndEmptyArrays: true  // Keep documents even if array is empty or missing
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            hasItems: { $cond: [{ $ifNull: ["$items", false] }, true, false] }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: includeArrayIndex option
// ============================================================

print("\n=== Example 4: Include array index ===");
print("Track the position of each element in the original array\n");

db.orders.aggregate([
    {
        $unwind: {
            path: "$items",
            includeArrayIndex: "itemIndex"  // Add field with array position (0-based)
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            itemIndex: 1,
            productName: "$items.productName",
            quantity: "$items.quantity"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: Multiple $unwind stages
// ============================================================

print("\n=== Example 5: Nested arrays - Multiple unwinds ===");
print("Use multiple unwind stages for nested arrays\n");

// Insert sample data with nested arrays
db.orders.insertOne({
    _id: "O005",
    orderNumber: "ORD005",
    customerName: "Eve",
    items: [
        {
            productName: "Bundle Pack",
            contents: ["Item A", "Item B", "Item C"]
        },
        {
            productName: "Starter Kit",
            contents: ["Item X", "Item Y"]
        }
    ]
});

db.orders.aggregate([
    { $match: { orderNumber: "ORD005" } },
    { $unwind: "$items" },              // First unwind: items array
    { $unwind: "$items.contents" },     // Second unwind: nested contents array
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            productName: "$items.productName",
            content: "$items.contents"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: $unwind + $group pattern (array analysis)
// ============================================================

print("\n=== Example 6: Unwind + Group - Product sales analysis ===");
print("Pattern: Unwind arrays, then group to analyze\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.productId",
            productName: { $first: "$items.productName" },
            totalQuantitySold: { $sum: "$items.quantity" },
            totalRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
            orderCount: { $sum: 1 }
        }
    },
    { $sort: { totalRevenue: -1 } }
]).forEach(printjson);

// ============================================================
// Example 7: Survey response analysis
// ============================================================

print("\n=== Example 7: Survey response analysis ===");
print("Analyze individual survey responses\n");

db.surveys.aggregate([
    { $unwind: "$responses" },
    {
        $project: {
            _id: 0,
            surveyName: 1,
            respondent: 1,
            question: "$responses.question",
            answer: "$responses.answer"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: Calculate average from array elements
// ============================================================

print("\n=== Example 8: Calculate satisfaction score average ===");
print("Unwind + Filter + Group to calculate averages\n");

db.surveys.aggregate([
    { $unwind: "$responses" },
    // Filter only numeric satisfaction scores
    {
        $match: {
            "responses.question": "How satisfied are you?",
            "responses.answer": { $type: "number" }
        }
    },
    {
        $group: {
            _id: null,
            avgSatisfaction: { $avg: "$responses.answer" },
            totalResponses: { $sum: 1 }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: Student course enrollment analysis
// ============================================================

print("\n=== Example 9: Course enrollment analysis ===");
print("Find most popular courses\n");

db.students.aggregate([
    { $unwind: "$courses" },
    {
        $group: {
            _id: "$courses.courseId",
            courseName: { $first: "$courses.courseName" },
            enrolledStudents: { $push: "$name" },
            enrollmentCount: { $sum: 1 },
            avgGrade: { $avg: { $cond: [
                { $eq: ["$courses.grade", "A"] }, 4.0,
                { $cond: [
                    { $eq: ["$courses.grade", "A-"] }, 3.7,
                    { $cond: [
                        { $eq: ["$courses.grade", "B+"] }, 3.3,
                        { $cond: [
                            { $eq: ["$courses.grade", "B"] }, 3.0,
                            2.0
                        ]}
                    ]}
                ]}
            ]}}
        }
    },
    { $sort: { enrollmentCount: -1 } }
]).forEach(printjson);

// ============================================================
// Example 10: Student credit hours calculation
// ============================================================

print("\n=== Example 10: Total credit hours per student ===");
print("Preserve students with no courses using preserveNullAndEmptyArrays\n");

db.students.aggregate([
    {
        $unwind: {
            path: "$courses",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $group: {
            _id: "$_id",
            studentName: { $first: "$name" },
            totalCredits: { $sum: "$courses.credits" },
            courseCount: {
                $sum: { $cond: [{ $ifNull: ["$courses", false] }, 1, 0] }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: Complex filtering after unwind
// ============================================================

print("\n=== Example 11: Find high-value items (> 100,000) ===");
print("Unwind then filter individual items\n");

db.orders.aggregate([
    { $unwind: "$items" },
    {
        $match: {
            "items.price": { $gt: 100000 }  // Filter after unwind
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            price: "$items.price"
        }
    },
    { $sort: { price: -1 } }
]).forEach(printjson);

// ============================================================
// Example 12: Combine unwind with lookup
// ============================================================

print("\n=== Example 12: Unwind + Lookup pattern ===");
print("Expand array elements then join with another collection\n");

// Create products collection for lookup
db.products.drop();
db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", brand: "TechCorp" },
    { _id: "P002", name: "Mouse", category: "electronics", brand: "TechCorp" },
    { _id: "P003", name: "Keyboard", category: "electronics", brand: "TechCorp" },
    { _id: "P004", name: "Monitor", category: "electronics", brand: "ViewMax" },
    { _id: "P005", name: "Desk", category: "furniture", brand: "OfficePro" },
    { _id: "P006", name: "Chair", category: "furniture", brand: "OfficePro" }
]);

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // Join with products to get additional info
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
            customerName: 1,
            productName: "$items.productName",
            category: "$productDetails.category",
            brand: "$productDetails.brand",
            quantity: "$items.quantity",
            revenue: { $multiply: ["$items.quantity", "$items.price"] }
        }
    },
    { $limit: 10 }
]).forEach(printjson);

// ============================================================
// Practice Problem
// ============================================================

print("\n=== Practice Problem ===");
print("Problem: Find the top 3 products by revenue");
print("Requirements:");
print("  1. Use completed orders only");
print("  2. Calculate total revenue per product (quantity * price)");
print("  3. Sort by revenue descending");
print("  4. Show top 3\n");
print("Solution:\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.productId",
            productName: { $first: "$items.productName" },
            totalQuantity: { $sum: "$items.quantity" },
            totalRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } }
        }
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: 3 },
    {
        $project: {
            _id: 0,
            productId: "$_id",
            productName: 1,
            totalQuantity: 1,
            totalRevenue: 1
        }
    }
]).forEach(printjson);

print("\n=== Script completed successfully! ===\n");
