/**
 * 01-insert-examples.js
 *
 * Topic: Create Operations (insertOne, insertMany)
 * Learning objectives:
 * - Single document insertion with insertOne()
 * - Multiple document insertion with insertMany()
 * - Understand ordered vs unordered insert options
 * - Auto-generated _id field behavior
 *
 * RDB Comparison:
 * - insertOne() ≈ INSERT INTO table VALUES (...)
 * - insertMany() ≈ INSERT INTO table VALUES (...), (...), (...)
 */

// ========================================
// Setup: Use learning database
// ========================================

use learning;

// Clean up existing data for fresh start
db.products.drop();
db.orders.drop();
db.users.drop();

print("\n=== Insert Examples Started ===\n");

// ========================================
// Example 1: insertOne() - Single Document
// ========================================

print("--- Example 1: insertOne() ---");

// Insert a single product document
// MongoDB automatically generates _id if not provided
const result1 = db.products.insertOne({
    name: "Laptop",
    price: 1500000,
    category: "Electronics",
    stock: 10,
    tags: ["computer", "portable"],
    specs: {
        cpu: "Intel i7",
        ram: "16GB",
        storage: "512GB SSD"
    },
    createdAt: new Date()
});

print("Inserted document ID: " + result1.insertedId);
print("Acknowledged: " + result1.acknowledged);

// RDB Comparison:
// INSERT INTO products (name, price, category, stock, created_at)
// VALUES ('Laptop', 1500000, 'Electronics', 10, NOW());

// ========================================
// Example 2: insertOne() with Custom _id
// ========================================

print("\n--- Example 2: Custom _id ---");

// You can specify your own _id (not recommended in production)
db.products.insertOne({
    _id: "PROD-001",
    name: "Mouse",
    price: 25000,
    category: "Electronics",
    stock: 50,
    tags: ["accessories"],
    createdAt: new Date()
});

print("Product with custom _id inserted");

// ========================================
// Example 3: insertMany() - Ordered Insert
// ========================================

print("\n--- Example 3: insertMany() Ordered ---");

// ordered: true (default) - stops on first error
// If document #2 fails, document #3 won't be inserted
const result3 = db.products.insertMany([
    {
        name: "Keyboard",
        price: 80000,
        category: "Electronics",
        stock: 30,
        tags: ["accessories", "mechanical"],
        createdAt: new Date()
    },
    {
        name: "Monitor",
        price: 350000,
        category: "Electronics",
        stock: 15,
        tags: ["display", "4K"],
        specs: { size: "27inch", resolution: "3840x2160" },
        createdAt: new Date()
    },
    {
        name: "Desk",
        price: 300000,
        category: "Furniture",
        stock: 5,
        tags: ["office"],
        dimensions: { width: 120, depth: 60, height: 75 },
        createdAt: new Date()
    }
], { ordered: true });

print("Inserted " + result3.insertedIds.length + " documents");
print("Inserted IDs: ");
printjson(result3.insertedIds);

// ========================================
// Example 4: insertMany() - Unordered Insert
// ========================================

print("\n--- Example 4: insertMany() Unordered ---");

// ordered: false - continues even if some documents fail
// Useful for bulk imports where partial success is acceptable
db.orders.insertMany([
    {
        orderNumber: "ORD-001",
        customerName: "김철수",
        items: [
            { productId: "PROD-001", name: "Mouse", quantity: 2, price: 25000 }
        ],
        totalAmount: 50000,
        status: "pending",
        createdAt: new Date()
    },
    {
        orderNumber: "ORD-002",
        customerName: "이영희",
        items: [
            { productId: "PROD-002", name: "Keyboard", quantity: 1, price: 80000 },
            { productId: "PROD-001", name: "Mouse", quantity: 1, price: 25000 }
        ],
        totalAmount: 105000,
        status: "completed",
        createdAt: new Date("2024-01-15")
    },
    {
        orderNumber: "ORD-003",
        customerName: "박민수",
        items: [
            { productId: "PROD-003", name: "Monitor", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000,
        status: "pending",
        createdAt: new Date()
    }
], { ordered: false });

print("Orders inserted successfully");

// ========================================
// Example 5: Handling Duplicate _id
// ========================================

print("\n--- Example 5: Duplicate _id Error ---");

// This will fail because _id must be unique
try {
    db.products.insertOne({
        _id: "PROD-001",  // Already exists
        name: "Duplicate Product",
        price: 10000
    });
} catch (e) {
    print("Error: " + e.message);
    print("Reason: _id must be unique");
}

// ========================================
// Example 6: Batch Insert Performance
// ========================================

print("\n--- Example 6: Batch Insert (100 users) ---");

// Generate 100 user documents for bulk insert
const users = [];
for (let i = 1; i <= 100; i++) {
    users.push({
        userId: "USER-" + String(i).padStart(4, '0'),
        name: "사용자" + i,
        email: "user" + i + "@example.com",
        age: 20 + (i % 50),
        city: ["서울", "부산", "대구", "인천", "광주"][i % 5],
        registeredAt: new Date(),
        isActive: i % 3 !== 0  // 2/3 of users are active
    });
}

const startTime = new Date();
const bulkResult = db.users.insertMany(users, { ordered: false });
const endTime = new Date();

print("Inserted " + bulkResult.insertedIds.length + " users");
print("Time taken: " + (endTime - startTime) + "ms");

// RDB Comparison:
// INSERT INTO users (user_id, name, email, age, city, registered_at, is_active)
// VALUES (...), (...), (...) -- 100 rows

// ========================================
// Example 7: Nested Document Insert
// ========================================

print("\n--- Example 7: Nested Documents ---");

// MongoDB excels at storing nested/embedded documents
// RDB would require multiple tables with foreign keys
db.orders.insertOne({
    orderNumber: "ORD-004",
    customer: {
        customerId: "CUST-001",
        name: "홍길동",
        email: "hong@example.com",
        address: {
            street: "강남대로 123",
            city: "서울",
            zipcode: "06000",
            country: "Korea"
        }
    },
    items: [
        {
            productId: "PROD-001",
            name: "Mouse",
            quantity: 3,
            unitPrice: 25000,
            subtotal: 75000
        },
        {
            productId: "PROD-002",
            name: "Keyboard",
            quantity: 1,
            unitPrice: 80000,
            subtotal: 80000
        }
    ],
    payment: {
        method: "credit_card",
        cardLastFour: "1234",
        transactionId: "TXN-123456"
    },
    totalAmount: 155000,
    status: "completed",
    createdAt: new Date(),
    updatedAt: new Date()
});

print("Order with nested documents inserted");

// RDB Comparison: Would need 4+ tables
// - orders (id, customer_id, total_amount, ...)
// - customers (id, name, email, address_id, ...)
// - addresses (id, street, city, zipcode, country)
// - order_items (id, order_id, product_id, quantity, ...)
// - payments (id, order_id, method, transaction_id, ...)

// ========================================
// Verification: Count Documents
// ========================================

print("\n=== Verification ===");
print("Products count: " + db.products.countDocuments());
print("Orders count: " + db.orders.countDocuments());
print("Users count: " + db.users.countDocuments());

// Show sample documents
print("\nSample Product:");
printjson(db.products.findOne({ name: "Laptop" }));

print("\nSample Order with Nested Data:");
printjson(db.orders.findOne({ orderNumber: "ORD-004" }));

print("\n=== Insert Examples Completed ===\n");

// ========================================
// Key Takeaways
// ========================================

/*
1. insertOne() - Single document, returns insertedId
2. insertMany() - Multiple documents, returns array of insertedIds
3. ordered:true (default) - Sequential insert, stops on error
4. ordered:false - Parallel insert, continues on error
5. _id auto-generation - ObjectId() created if not provided
6. Nested documents - Store related data together (denormalization)
7. No schema enforcement - Flexible document structure

RDB vs MongoDB Insert:
┌────────────────────┬──────────────────────┬────────────────────┐
│ Operation          │ RDB                  │ MongoDB            │
├────────────────────┼──────────────────────┼────────────────────┤
│ Single insert      │ INSERT VALUES (...)  │ insertOne(doc)     │
│ Bulk insert        │ INSERT VALUES (...)+ │ insertMany([docs]) │
│ Auto ID            │ AUTO_INCREMENT       │ ObjectId()         │
│ Nested data        │ Multiple tables+FK   │ Embedded documents │
│ Transaction        │ Required for safety  │ Single doc atomic  │
└────────────────────┴──────────────────────┴────────────────────┘
*/
