/**
 * Chapter 04: Query Operators - Comparison Operators
 *
 * Operators covered:
 * - $eq: equals
 * - $ne: not equals
 * - $gt: greater than
 * - $gte: greater than or equal
 * - $lt: less than
 * - $lte: less than or equal
 * - $in: matches any value in array
 * - $nin: does not match any value in array
 */

// Switch to learning database
use learningdb;

// Clean up previous data
db.products.drop();

// Insert sample product data
db.products.insertMany([
    {
        name: "Laptop",
        category: "Electronics",
        price: 1200000,
        stock: 15,
        brand: "Samsung",
        rating: 4.5,
        tags: ["computer", "portable", "work"]
    },
    {
        name: "Mouse",
        category: "Electronics",
        price: 25000,
        stock: 100,
        brand: "Logitech",
        rating: 4.2,
        tags: ["accessory", "computer"]
    },
    {
        name: "Keyboard",
        category: "Electronics",
        price: 89000,
        stock: 50,
        brand: "Logitech",
        rating: 4.7,
        tags: ["accessory", "computer", "mechanical"]
    },
    {
        name: "Monitor",
        category: "Electronics",
        price: 350000,
        stock: 30,
        brand: "LG",
        rating: 4.6,
        tags: ["display", "computer"]
    },
    {
        name: "Desk Chair",
        category: "Furniture",
        price: 180000,
        stock: 20,
        brand: "Herman Miller",
        rating: 4.8,
        tags: ["office", "ergonomic"]
    },
    {
        name: "Webcam",
        category: "Electronics",
        price: 120000,
        stock: 0,
        brand: "Logitech",
        rating: 4.3,
        tags: ["video", "accessory"]
    }
]);

print("\n========================================");
print("1. $eq (equals) - Exact match");
print("SQL: WHERE category = 'Electronics'");
print("========================================");
db.products.find(
    { category: { $eq: "Electronics" } },
    { name: 1, category: 1, price: 1, _id: 0 }
);

// Note: { category: "Electronics" } is shorthand for { category: { $eq: "Electronics" } }
print("\n[Shorthand version - same result]");
db.products.find(
    { category: "Electronics" },
    { name: 1, category: 1, price: 1, _id: 0 }
);

print("\n========================================");
print("2. $ne (not equals) - Exclude specific value");
print("SQL: WHERE category != 'Electronics'");
print("========================================");
db.products.find(
    { category: { $ne: "Electronics" } },
    { name: 1, category: 1, _id: 0 }
);

print("\n========================================");
print("3. $gt (greater than)");
print("SQL: WHERE price > 100000");
print("========================================");
db.products.find(
    { price: { $gt: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("4. $gte (greater than or equal)");
print("SQL: WHERE price >= 100000");
print("========================================");
db.products.find(
    { price: { $gte: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("5. $lt (less than)");
print("SQL: WHERE price < 100000");
print("========================================");
db.products.find(
    { price: { $lt: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("6. $lte (less than or equal)");
print("SQL: WHERE price <= 100000");
print("========================================");
db.products.find(
    { price: { $lte: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("7. Range query (combining $gte and $lte)");
print("SQL: WHERE price BETWEEN 50000 AND 200000");
print("========================================");
db.products.find(
    { price: { $gte: 50000, $lte: 200000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("8. $in (matches any value in array)");
print("SQL: WHERE brand IN ('Logitech', 'LG')");
print("========================================");
db.products.find(
    { brand: { $in: ["Logitech", "LG"] } },
    { name: 1, brand: 1, price: 1, _id: 0 }
).sort({ brand: 1 });

print("\n========================================");
print("9. $nin (not in array)");
print("SQL: WHERE brand NOT IN ('Logitech', 'LG')");
print("========================================");
db.products.find(
    { brand: { $nin: ["Logitech", "LG"] } },
    { name: 1, brand: 1, price: 1, _id: 0 }
);

print("\n========================================");
print("10. Combining multiple conditions");
print("SQL: WHERE category = 'Electronics' AND price > 100000");
print("========================================");
db.products.find(
    {
        category: "Electronics",
        price: { $gt: 100000 }
    },
    { name: 1, category: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("11. Out of stock products (stock equals zero)");
print("SQL: WHERE stock = 0");
print("========================================");
db.products.find(
    { stock: { $eq: 0 } },
    { name: 1, stock: 1, _id: 0 }
);

print("\n========================================");
print("12. Products with stock (not zero)");
print("SQL: WHERE stock != 0");
print("========================================");
db.products.find(
    { stock: { $ne: 0 } },
    { name: 1, stock: 1, _id: 0 }
);

print("\n========================================");
print("13. High-rated products (rating >= 4.5)");
print("SQL: WHERE rating >= 4.5");
print("========================================");
db.products.find(
    { rating: { $gte: 4.5 } },
    { name: 1, rating: 1, _id: 0 }
).sort({ rating: -1 });

print("\n========================================");
print("14. Count products by condition");
print("SQL: SELECT COUNT(*) FROM products WHERE price > 100000");
print("========================================");
const expensiveCount = db.products.countDocuments({ price: { $gt: 100000 } });
print(`Number of products with price > 100000: ${expensiveCount}`);

print("\n========================================");
print("Expected Output Summary:");
print("========================================");
print("- Total products inserted: 6");
print("- Electronics products: 5");
print("- Non-Electronics: 1");
print("- Products > 100000 won: 4");
print("- Logitech or LG brand: 4");
print("- Out of stock: 1 (Webcam)");
print("- High-rated (>= 4.5): 4");
