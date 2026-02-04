/**
 * 02-find-examples.js
 *
 * Topic: Read Operations (find, findOne, cursor)
 * Learning objectives:
 * - Query documents with find() and findOne()
 * - Understand cursor concept and iteration
 * - Use cursor methods: limit(), skip(), sort()
 * - Query nested documents and arrays
 * - Basic query operators ($eq, $gt, $lt, $gte, $lte)
 *
 * RDB Comparison:
 * - find() ≈ SELECT * FROM table WHERE ...
 * - findOne() ≈ SELECT * FROM table WHERE ... LIMIT 1
 * - cursor methods ≈ LIMIT, OFFSET, ORDER BY
 */

// ========================================
// Setup: Ensure sample data exists
// ========================================

use learning;

// Run insert examples first if collections are empty
if (db.products.countDocuments() === 0) {
    print("WARNING: No sample data found. Please run 01-insert-examples.js first.");
    quit();
}

print("\n=== Find Examples Started ===\n");

// ========================================
// Example 1: findOne() - Single Document
// ========================================

print("--- Example 1: findOne() ---");

// Find one document matching the filter
const laptop = db.products.findOne({ name: "Laptop" });
print("Found product:");
printjson(laptop);

// findOne returns null if no match
const notFound = db.products.findOne({ name: "NonExistent" });
print("Not found result: " + notFound);

// RDB Comparison:
// SELECT * FROM products WHERE name = 'Laptop' LIMIT 1;

// ========================================
// Example 2: find() - Multiple Documents
// ========================================

print("\n--- Example 2: find() All Documents ---");

// find() without filter returns ALL documents
// Returns a cursor, not actual documents
const allProducts = db.products.find();
print("Total products: " + allProducts.count());

// Iterate through cursor
print("Product names:");
db.products.find().forEach(function(product) {
    print("  - " + product.name + " (" + product.category + ")");
});

// RDB Comparison:
// SELECT * FROM products;

// ========================================
// Example 3: find() with Filter
// ========================================

print("\n--- Example 3: find() with Filter ---");

// Find all electronics
const electronics = db.products.find({ category: "Electronics" });
print("Electronics products:");
electronics.forEach(function(product) {
    print("  - " + product.name + ": " + product.price + "원");
});

// Multiple conditions (implicit AND)
const affordableElectronics = db.products.find({
    category: "Electronics",
    price: { $lt: 100000 }
});
print("\nAffordable electronics (< 100,000원):");
affordableElectronics.forEach(function(product) {
    print("  - " + product.name + ": " + product.price + "원");
});

// RDB Comparison:
// SELECT * FROM products
// WHERE category = 'Electronics' AND price < 100000;

// ========================================
// Example 4: Comparison Operators
// ========================================

print("\n--- Example 4: Comparison Operators ---");

// $eq (equals) - usually implicit
print("Price exactly 80000:");
printjson(db.products.findOne({ price: { $eq: 80000 } }));

// $gt (greater than)
print("\nProducts > 100,000원:");
db.products.find({ price: { $gt: 100000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// $gte (greater than or equal)
print("\nProducts >= 300,000원:");
db.products.find({ price: { $gte: 300000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// $lt (less than)
print("\nProducts < 50,000원:");
db.products.find({ price: { $lt: 50000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// $lte (less than or equal)
print("\nProducts <= 100,000원:");
db.products.find({ price: { $lte: 100000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// Range query (between)
print("\nProducts between 50,000 and 500,000원:");
db.products.find({
    price: { $gte: 50000, $lte: 500000 }
}).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// RDB Comparison:
// SELECT * FROM products WHERE price > 100000;
// SELECT * FROM products WHERE price BETWEEN 50000 AND 500000;

// ========================================
// Example 5: Cursor Methods
// ========================================

print("\n--- Example 5: Cursor Methods ---");

// limit() - restrict number of results
print("Top 3 products:");
db.products.find().limit(3).forEach(function(p) {
    print("  - " + p.name);
});

// sort() - order results (1 = ascending, -1 = descending)
print("\nProducts sorted by price (ascending):");
db.products.find().sort({ price: 1 }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

print("\nProducts sorted by price (descending):");
db.products.find().sort({ price: -1 }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// skip() - skip first N documents (pagination)
print("\nSkip first 2 products:");
db.products.find().skip(2).limit(3).forEach(function(p) {
    print("  - " + p.name);
});

// Method chaining for pagination
print("\nPage 2 (3 items per page):");
const page = 2;
const pageSize = 3;
db.products.find()
    .sort({ price: 1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .forEach(function(p) {
        print("  - " + p.name + ": " + p.price + "원");
    });

// RDB Comparison:
// SELECT * FROM products ORDER BY price ASC LIMIT 3;
// SELECT * FROM products ORDER BY price DESC LIMIT 3 OFFSET 3;

// ========================================
// Example 6: Query Nested Documents
// ========================================

print("\n--- Example 6: Nested Documents ---");

// Query nested fields using dot notation
print("Products with Intel CPU:");
db.products.find({ "specs.cpu": "Intel i7" }).forEach(function(p) {
    print("  - " + p.name);
    print("    CPU: " + p.specs.cpu);
    print("    RAM: " + p.specs.ram);
});

// Query orders by nested customer name
print("\nOrders from 홍길동:");
db.orders.find({ "customer.name": "홍길동" }).forEach(function(order) {
    print("  - Order: " + order.orderNumber);
    print("    Amount: " + order.totalAmount + "원");
});

// Query nested address
print("\nOrders to Seoul:");
db.orders.find({ "customer.address.city": "서울" }).forEach(function(order) {
    print("  - Order: " + order.orderNumber + " (Customer: " + order.customer.name + ")");
});

// RDB Comparison: Requires JOIN
// SELECT o.* FROM orders o
// JOIN customers c ON o.customer_id = c.id
// WHERE c.name = '홍길동';

// ========================================
// Example 7: Query Arrays
// ========================================

print("\n--- Example 7: Array Queries ---");

// Find documents where array contains a value
print("Products with 'accessories' tag:");
db.products.find({ tags: "accessories" }).forEach(function(p) {
    print("  - " + p.name + " (tags: " + p.tags.join(", ") + ")");
});

// Query array element count
print("\nOrders with 2 items:");
db.orders.find({ items: { $size: 2 } }).forEach(function(order) {
    print("  - Order: " + order.orderNumber + " (" + order.items.length + " items)");
});

// Query nested array fields
print("\nOrders containing Mouse:");
db.orders.find({ "items.name": "Mouse" }).forEach(function(order) {
    print("  - Order: " + order.orderNumber);
    order.items.forEach(function(item) {
        if (item.name === "Mouse") {
            print("    Mouse quantity: " + item.quantity);
        }
    });
});

// RDB Comparison: Requires JOIN to order_items table
// SELECT DISTINCT o.* FROM orders o
// JOIN order_items oi ON o.id = oi.order_id
// WHERE oi.product_name = 'Mouse';

// ========================================
// Example 8: Projection - Select Specific Fields
// ========================================

print("\n--- Example 8: Projection ---");

// Include only specific fields (1 = include, 0 = exclude)
print("Product names and prices only:");
db.products.find({}, { name: 1, price: 1, _id: 0 }).forEach(function(p) {
    printjson(p);
});

// Exclude specific fields
print("\nProducts without tags:");
db.products.find({}, { tags: 0 }).limit(2).forEach(function(p) {
    printjson(p);
});

// Projection on nested fields
print("\nOrders with customer name only:");
db.orders.find(
    { status: "completed" },
    { orderNumber: 1, "customer.name": 1, totalAmount: 1, _id: 0 }
).forEach(function(order) {
    printjson(order);
});

// RDB Comparison:
// SELECT name, price FROM products;
// SELECT order_number, customer_name, total_amount FROM orders;

// ========================================
// Example 9: Count and Distinct
// ========================================

print("\n--- Example 9: Count and Distinct ---");

// Count documents
const totalProducts = db.products.countDocuments();
const electronicsCount = db.products.countDocuments({ category: "Electronics" });
print("Total products: " + totalProducts);
print("Electronics products: " + electronicsCount);

// Distinct values
const categories = db.products.distinct("category");
print("\nCategories: " + categories.join(", "));

const cities = db.users.distinct("city");
print("Cities: " + cities.join(", "));

// RDB Comparison:
// SELECT COUNT(*) FROM products;
// SELECT COUNT(*) FROM products WHERE category = 'Electronics';
// SELECT DISTINCT category FROM products;

// ========================================
// Example 10: exists and null
// ========================================

print("\n--- Example 10: Field Existence ---");

// Find documents where field exists
print("Products with specs field:");
db.products.find({ specs: { $exists: true } }).forEach(function(p) {
    print("  - " + p.name);
});

print("\nProducts without specs field:");
db.products.find({ specs: { $exists: false } }).forEach(function(p) {
    print("  - " + p.name);
});

// Find documents where field is null
db.products.insertOne({ name: "Pending Product", price: null, stock: 0 });
print("\nProducts with null price:");
db.products.find({ price: null }).forEach(function(p) {
    print("  - " + p.name);
});

// Cleanup
db.products.deleteOne({ name: "Pending Product" });

// RDB Comparison:
// SELECT * FROM products WHERE specs IS NOT NULL;
// SELECT * FROM products WHERE price IS NULL;

// ========================================
// Example 11: Advanced Query - Users
// ========================================

print("\n--- Example 11: User Queries ---");

// Find active users in Seoul
print("Active users in Seoul:");
db.users.find({ city: "서울", isActive: true })
    .limit(5)
    .forEach(function(user) {
        print("  - " + user.name + " (" + user.email + ")");
    });

// Find users aged 30-40
print("\nUsers aged 30-40:");
db.users.find({
    age: { $gte: 30, $lte: 40 }
}).limit(5).forEach(function(user) {
    print("  - " + user.name + " (Age: " + user.age + ", City: " + user.city + ")");
});

// Count users by city
print("\nUser count by city:");
const userCities = db.users.distinct("city");
userCities.forEach(function(city) {
    const count = db.users.countDocuments({ city: city });
    print("  - " + city + ": " + count + " users");
});

// RDB Comparison:
// SELECT * FROM users WHERE city = '서울' AND is_active = true LIMIT 5;
// SELECT city, COUNT(*) FROM users GROUP BY city;

// ========================================
// Verification
// ========================================

print("\n=== Statistics ===");
print("Total products: " + db.products.countDocuments());
print("Total orders: " + db.orders.countDocuments());
print("Total users: " + db.users.countDocuments());
print("Active users: " + db.users.countDocuments({ isActive: true }));
print("Pending orders: " + db.orders.countDocuments({ status: "pending" }));

print("\n=== Find Examples Completed ===\n");

// ========================================
// Key Takeaways
// ========================================

/*
1. findOne(filter) - Returns single document or null
2. find(filter) - Returns cursor to iterate results
3. Cursor methods: limit(), skip(), sort() (chainable)
4. Comparison operators: $eq, $gt, $gte, $lt, $lte
5. Dot notation: Query nested fields with "parent.child"
6. Array queries: Match array elements directly
7. Projection: Select specific fields { field: 1 } or exclude { field: 0 }
8. $exists: Check field presence
9. countDocuments(), distinct() - Aggregation helpers

Cursor Concept:
┌─────────────────────────────────────────────────────┐
│ find() → Cursor → Batch 1 (101 docs)                │
│                → hasNext() → Batch 2 (101 docs)     │
│                → hasNext() → Batch 3 (remaining)    │
└─────────────────────────────────────────────────────┘

RDB vs MongoDB Query:
┌──────────────────────┬─────────────────────────┬─────────────────────┐
│ Operation            │ RDB                     │ MongoDB             │
├──────────────────────┼─────────────────────────┼─────────────────────┤
│ Select all           │ SELECT *                │ find()              │
│ Select one           │ SELECT * ... LIMIT 1    │ findOne()           │
│ Where condition      │ WHERE col = val         │ find({field: val})  │
│ Comparison           │ WHERE price > 100       │ {price: {$gt: 100}} │
│ Range                │ WHERE age BETWEEN 20,30 │ {age: {$gte:20,$lte:30}} │
│ Order by             │ ORDER BY price DESC     │ sort({price: -1})   │
│ Limit                │ LIMIT 10                │ limit(10)           │
│ Offset               │ OFFSET 20               │ skip(20)            │
│ Count                │ COUNT(*)                │ countDocuments()    │
│ Distinct             │ DISTINCT category       │ distinct("category")│
│ Nested data          │ JOIN required           │ Dot notation        │
│ NULL check           │ IS NULL                 │ {field: null}       │
│ Field exists         │ IS NOT NULL             │ {field: {$exists:true}} │
└──────────────────────┴─────────────────────────┴─────────────────────┘
*/
