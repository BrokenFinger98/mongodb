/**
 * Chapter 04: Query Operators - Logical Operators
 *
 * Operators covered:
 * - $and: joins query clauses with logical AND
 * - $or: joins query clauses with logical OR
 * - $not: inverts the effect of a query expression
 * - $nor: joins query clauses with logical NOR (not or)
 */

// Switch to learning database
use learningdb;

// Clean up previous data
db.orders.drop();

// Insert sample order data
db.orders.insertMany([
    {
        orderId: "ORD-001",
        customerId: "CUST-101",
        customerName: "Hong Gildong",
        status: "completed",
        totalAmount: 150000,
        items: [
            { productName: "Laptop", quantity: 1, price: 150000 }
        ],
        orderDate: new Date("2024-01-15"),
        isPaid: true,
        shippingCity: "Seoul"
    },
    {
        orderId: "ORD-002",
        customerId: "CUST-102",
        customerName: "Kim Younghee",
        status: "pending",
        totalAmount: 45000,
        items: [
            { productName: "Mouse", quantity: 2, price: 25000 },
            { productName: "Keyboard", quantity: 1, price: 20000 }
        ],
        orderDate: new Date("2024-01-20"),
        isPaid: false,
        shippingCity: "Busan"
    },
    {
        orderId: "ORD-003",
        customerId: "CUST-103",
        customerName: "Lee Cheolsu",
        status: "processing",
        totalAmount: 320000,
        items: [
            { productName: "Monitor", quantity: 2, price: 160000 }
        ],
        orderDate: new Date("2024-01-22"),
        isPaid: true,
        shippingCity: "Seoul"
    },
    {
        orderId: "ORD-004",
        customerId: "CUST-104",
        customerName: "Park Jimin",
        status: "cancelled",
        totalAmount: 80000,
        items: [
            { productName: "Keyboard", quantity: 1, price: 80000 }
        ],
        orderDate: new Date("2024-01-25"),
        isPaid: false,
        shippingCity: "Incheon"
    },
    {
        orderId: "ORD-005",
        customerId: "CUST-105",
        customerName: "Choi Minsoo",
        status: "completed",
        totalAmount: 250000,
        items: [
            { productName: "Webcam", quantity: 1, price: 120000 },
            { productName: "Microphone", quantity: 1, price: 130000 }
        ],
        orderDate: new Date("2024-01-28"),
        isPaid: true,
        shippingCity: "Daegu"
    },
    {
        orderId: "ORD-006",
        customerId: "CUST-106",
        customerName: "Jung Sora",
        status: "pending",
        totalAmount: 180000,
        items: [
            { productName: "Chair", quantity: 1, price: 180000 }
        ],
        orderDate: new Date("2024-02-01"),
        isPaid: true,
        shippingCity: "Seoul"
    }
]);

print("\n========================================");
print("1. $and - Explicit AND (both conditions must be true)");
print("SQL: WHERE status = 'completed' AND totalAmount > 200000");
print("========================================");
db.orders.find(
    {
        $and: [
            { status: "completed" },
            { totalAmount: { $gt: 200000 } }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, totalAmount: 1, _id: 0 }
);

// Note: Implicit AND (more common)
print("\n[Implicit AND - same result]");
db.orders.find(
    {
        status: "completed",
        totalAmount: { $gt: 200000 }
    },
    { orderId: 1, customerName: 1, status: 1, totalAmount: 1, _id: 0 }
);

print("\n========================================");
print("2. $and - When same field needs multiple conditions");
print("SQL: WHERE totalAmount >= 100000 AND totalAmount <= 250000");
print("========================================");
db.orders.find(
    {
        $and: [
            { totalAmount: { $gte: 100000 } },
            { totalAmount: { $lte: 250000 } }
        ]
    },
    { orderId: 1, customerName: 1, totalAmount: 1, _id: 0 }
).sort({ totalAmount: 1 });

// Note: This can also be written more simply
print("\n[Simpler version - same result]");
db.orders.find(
    { totalAmount: { $gte: 100000, $lte: 250000 } },
    { orderId: 1, customerName: 1, totalAmount: 1, _id: 0 }
).sort({ totalAmount: 1 });

print("\n========================================");
print("3. $or - Either condition can be true");
print("SQL: WHERE status = 'pending' OR status = 'processing'");
print("========================================");
db.orders.find(
    {
        $or: [
            { status: "pending" },
            { status: "processing" }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, _id: 0 }
);

print("\n========================================");
print("4. $or - Different fields");
print("SQL: WHERE totalAmount > 200000 OR shippingCity = 'Seoul'");
print("========================================");
db.orders.find(
    {
        $or: [
            { totalAmount: { $gt: 200000 } },
            { shippingCity: "Seoul" }
        ]
    },
    { orderId: 1, customerName: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("5. Combining $and and $or");
print("SQL: WHERE isPaid = true AND (status = 'completed' OR status = 'processing')");
print("========================================");
db.orders.find(
    {
        isPaid: true,
        $or: [
            { status: "completed" },
            { status: "processing" }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, isPaid: 1, _id: 0 }
);

print("\n========================================");
print("6. Complex condition with multiple $or");
print("SQL: WHERE (status = 'completed' OR status = 'processing') AND (totalAmount > 150000 OR shippingCity = 'Seoul')");
print("========================================");
db.orders.find(
    {
        $and: [
            {
                $or: [
                    { status: "completed" },
                    { status: "processing" }
                ]
            },
            {
                $or: [
                    { totalAmount: { $gt: 150000 } },
                    { shippingCity: "Seoul" }
                ]
            }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("7. $not - Inverts query expression");
print("SQL: WHERE NOT (totalAmount > 200000)");
print("Note: Same as WHERE totalAmount <= 200000");
print("========================================");
db.orders.find(
    { totalAmount: { $not: { $gt: 200000 } } },
    { orderId: 1, customerName: 1, totalAmount: 1, _id: 0 }
).sort({ totalAmount: 1 });

print("\n========================================");
print("8. $not with regular expressions");
print("SQL: WHERE NOT REGEXP_LIKE(customerName, '^Kim')");
print("========================================");
db.orders.find(
    { customerName: { $not: /^Kim/ } },
    { orderId: 1, customerName: 1, _id: 0 }
);

print("\n========================================");
print("9. $nor - Neither condition is true");
print("SQL: WHERE NOT (status = 'cancelled' OR isPaid = false)");
print("Note: Returns only paid AND non-cancelled orders");
print("========================================");
db.orders.find(
    {
        $nor: [
            { status: "cancelled" },
            { isPaid: false }
        ]
    },
    { orderId: 1, customerName: 1, status: 1, isPaid: 1, _id: 0 }
);

print("\n========================================");
print("10. $nor with multiple conditions");
print("SQL: WHERE NOT (totalAmount < 100000 OR shippingCity = 'Busan')");
print("========================================");
db.orders.find(
    {
        $nor: [
            { totalAmount: { $lt: 100000 } },
            { shippingCity: "Busan" }
        ]
    },
    { orderId: 1, customerName: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("11. Real-world example: Find problematic orders");
print("Condition: (status = 'pending' OR status = 'processing') AND isPaid = false");
print("========================================");
db.orders.find(
    {
        $or: [
            { status: "pending" },
            { status: "processing" }
        ],
        isPaid: false
    },
    { orderId: 1, customerName: 1, status: 1, isPaid: 1, totalAmount: 1, _id: 0 }
);

print("\n========================================");
print("12. Real-world example: High-value orders in major cities");
print("Condition: totalAmount >= 150000 AND shippingCity IN ('Seoul', 'Busan')");
print("========================================");
db.orders.find(
    {
        totalAmount: { $gte: 150000 },
        shippingCity: { $in: ["Seoul", "Busan"] }
    },
    { orderId: 1, customerName: 1, totalAmount: 1, shippingCity: 1, _id: 0 }
);

print("\n========================================");
print("Expected Output Summary:");
print("========================================");
print("- Total orders: 6");
print("- Completed AND > 200000: 1 (ORD-005)");
print("- Pending OR Processing: 3");
print("- Paid AND (Completed OR Processing): 2");
print("- NOR (cancelled OR unpaid): 3");
print("- Problematic orders (pending/processing + unpaid): 1 (ORD-002)");
