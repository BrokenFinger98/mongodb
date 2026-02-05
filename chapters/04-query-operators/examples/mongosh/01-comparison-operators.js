/**
 * Chapter 04: Query Operators - Comparison Operators (비교 연산자)
 *
 * 다루는 연산자:
 * - $eq: equals (같음)
 * - $ne: not equals (같지 않음)
 * - $gt: greater than (보다 큼)
 * - $gte: greater than or equal (크거나 같음)
 * - $lt: less than (보다 작음)
 * - $lte: less than or equal (작거나 같음)
 * - $in: matches any value in array (배열 내 값 중 하나와 일치)
 * - $nin: does not match any value in array (배열 내 어떤 값과도 일치하지 않음)
 */

// learning 데이터베이스로 전환
use learningdb;

// 이전 데이터 정리
db.products.drop();

// 샘플 제품 데이터 삽입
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
print("1. $eq (equals) - 정확히 일치");
print("SQL: WHERE category = 'Electronics'");
print("========================================");
db.products.find(
    { category: { $eq: "Electronics" } },
    { name: 1, category: 1, price: 1, _id: 0 }
);

// 참고: { category: "Electronics" }는 { category: { $eq: "Electronics" } }의 단축 표현
print("\n[단축 버전 - 동일한 결과]");
db.products.find(
    { category: "Electronics" },
    { name: 1, category: 1, price: 1, _id: 0 }
);

print("\n========================================");
print("2. $ne (not equals) - 특정 값 제외");
print("SQL: WHERE category != 'Electronics'");
print("========================================");
db.products.find(
    { category: { $ne: "Electronics" } },
    { name: 1, category: 1, _id: 0 }
);

print("\n========================================");
print("3. $gt (greater than) - 보다 큼");
print("SQL: WHERE price > 100000");
print("========================================");
db.products.find(
    { price: { $gt: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("4. $gte (greater than or equal) - 크거나 같음");
print("SQL: WHERE price >= 100000");
print("========================================");
db.products.find(
    { price: { $gte: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("5. $lt (less than) - 보다 작음");
print("SQL: WHERE price < 100000");
print("========================================");
db.products.find(
    { price: { $lt: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("6. $lte (less than or equal) - 작거나 같음");
print("SQL: WHERE price <= 100000");
print("========================================");
db.products.find(
    { price: { $lte: 100000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("7. 범위 쿼리 ($gte와 $lte 결합)");
print("SQL: WHERE price BETWEEN 50000 AND 200000");
print("========================================");
db.products.find(
    { price: { $gte: 50000, $lte: 200000 } },
    { name: 1, price: 1, _id: 0 }
).sort({ price: 1 });

print("\n========================================");
print("8. $in (배열 내 값 중 하나와 일치)");
print("SQL: WHERE brand IN ('Logitech', 'LG')");
print("========================================");
db.products.find(
    { brand: { $in: ["Logitech", "LG"] } },
    { name: 1, brand: 1, price: 1, _id: 0 }
).sort({ brand: 1 });

print("\n========================================");
print("9. $nin (배열 내 어떤 값과도 일치하지 않음)");
print("SQL: WHERE brand NOT IN ('Logitech', 'LG')");
print("========================================");
db.products.find(
    { brand: { $nin: ["Logitech", "LG"] } },
    { name: 1, brand: 1, price: 1, _id: 0 }
);

print("\n========================================");
print("10. 여러 조건 결합");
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
print("11. 품절 상품 (재고가 0)");
print("SQL: WHERE stock = 0");
print("========================================");
db.products.find(
    { stock: { $eq: 0 } },
    { name: 1, stock: 1, _id: 0 }
);

print("\n========================================");
print("12. 재고 있는 상품 (0이 아님)");
print("SQL: WHERE stock != 0");
print("========================================");
db.products.find(
    { stock: { $ne: 0 } },
    { name: 1, stock: 1, _id: 0 }
);

print("\n========================================");
print("13. 높은 평점 상품 (평점 >= 4.5)");
print("SQL: WHERE rating >= 4.5");
print("========================================");
db.products.find(
    { rating: { $gte: 4.5 } },
    { name: 1, rating: 1, _id: 0 }
).sort({ rating: -1 });

print("\n========================================");
print("14. 조건별 상품 수 집계");
print("SQL: SELECT COUNT(*) FROM products WHERE price > 100000");
print("========================================");
const expensiveCount = db.products.countDocuments({ price: { $gt: 100000 } });
print(`가격이 100000원 초과인 상품 수: ${expensiveCount}`);

print("\n========================================");
print("예상 출력 요약:");
print("========================================");
print("- 총 삽입된 상품: 6개");
print("- Electronics 카테고리 상품: 5개");
print("- Non-Electronics 상품: 1개");
print("- 100000원 초과 상품: 4개");
print("- Logitech 또는 LG 브랜드: 4개");
print("- 품절 상품: 1개 (Webcam)");
print("- 높은 평점 (>= 4.5): 4개");
