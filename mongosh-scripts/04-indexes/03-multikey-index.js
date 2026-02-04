/**
 * Chapter 05: Indexes - Multikey Index
 *
 * Learning objectives:
 * - Understand how multikey indexes work on array fields
 * - Query array fields efficiently
 * - Learn multikey index constraints
 * - Compare performance with and without multikey index
 */

// Switch to learning database
use learningdb;

print("\n=== 1. Prepare Test Data ===");

// Drop and recreate products collection
db.products.drop();

print("Inserting products with array fields...");

const categories = ["electronics", "clothing", "books", "toys", "sports"];
const brands = ["BrandA", "BrandB", "BrandC", "BrandD", "BrandE"];

const products = [];
for (let i = 1; i <= 10000; i++) {
  const tagCount = Math.floor(Math.random() * 5) + 1;
  const tags = [];
  const tagPool = ["new", "sale", "popular", "featured", "limited", "bestseller", "eco-friendly"];
  for (let j = 0; j < tagCount; j++) {
    tags.push(tagPool[Math.floor(Math.random() * tagPool.length)]);
  }

  products.push({
    productId: `PROD${String(i).padStart(5, '0')}`,
    name: `Product ${i}`,
    category: categories[i % categories.length],
    brand: brands[i % brands.length],
    tags: [...new Set(tags)],  // Remove duplicates
    price: Math.floor(Math.random() * 500000) + 10000,
    stock: Math.floor(Math.random() * 100),
    ratings: [
      Math.floor(Math.random() * 5) + 1,
      Math.floor(Math.random() * 5) + 1,
      Math.floor(Math.random() * 5) + 1
    ]
  });

  if (products.length === 1000) {
    db.products.insertMany(products);
    products.length = 0;
  }
}
if (products.length > 0) {
  db.products.insertMany(products);
}

print("Insert completed!");
print(`Total products: ${db.products.countDocuments()}`);

// Show sample document
print("\nSample document:");
printjson(db.products.findOne());


print("\n=== 2. Query Array Field WITHOUT Index ===");

print("Query: Find products with 'popular' tag");
const explainBefore = db.products.find({ tags: "popular" })
  .explain("executionStats");

print(`Stage: ${explainBefore.executionStats.executionStages.stage}`);
print(`Execution Time: ${explainBefore.executionStats.executionTimeMillis}ms`);
print(`Documents Examined: ${explainBefore.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${explainBefore.executionStats.nReturned}`);


print("\n=== 3. Create Multikey Index ===");

// Create index on array field (automatically becomes multikey)
db.products.createIndex({ tags: 1 }, { name: "tags_multikey" });

print("Index created on 'tags' field");
print("MongoDB automatically detects array and creates multikey index");


print("\n=== 4. How Multikey Index Works ===");

print("\nExample document:");
print("  { _id: 1, name: 'Product A', tags: ['new', 'sale', 'popular'] }");
print("");
print("Multikey index creates entries for EACH array element:");
print("  Index Entry: 'new'     → points to document 1");
print("  Index Entry: 'sale'    → points to document 1");
print("  Index Entry: 'popular' → points to document 1");
print("");
print("When querying { tags: 'popular' }:");
print("  → Index lookup finds 'popular' entry");
print("  → Returns document 1 directly");


print("\n=== 5. Query Array Field WITH Multikey Index ===");

const explainAfter = db.products.find({ tags: "popular" })
  .explain("executionStats");

print(`Stage: ${explainAfter.executionStats.executionStages.stage}`);
print(`Index Used: ${explainAfter.executionStats.executionStages.inputStage.indexName}`);
print(`Is Multikey: ${explainAfter.executionStats.executionStages.inputStage.isMultiKey}`);
print(`Execution Time: ${explainAfter.executionStats.executionTimeMillis}ms`);
print(`Index Keys Examined: ${explainAfter.executionStats.totalKeysExamined}`);
print(`Documents Examined: ${explainAfter.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${explainAfter.executionStats.nReturned}`);


print("\n=== 6. Performance Comparison ===");

const timeBefore = explainBefore.executionStats.executionTimeMillis;
const timeAfter = explainAfter.executionStats.executionTimeMillis;

print(`WITHOUT Index: ${timeBefore}ms (examined ${explainBefore.executionStats.totalDocsExamined} docs)`);
print(`WITH Index:    ${timeAfter}ms (examined ${explainAfter.executionStats.totalDocsExamined} docs)`);
if (timeBefore > 0) {
  print(`Improvement:   ${((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)}% faster`);
}


print("\n=== 7. Array Query Operators ===");

// $in operator
print("\n1. Query with $in (multiple values):");
const inQuery = db.products.find({ tags: { $in: ["new", "sale"] } });
print("   Query: { tags: { $in: ['new', 'sale'] } }");
print(`   Count: ${inQuery.count()}`);
printjson(inQuery.explain("executionStats").executionStats.executionStages.inputStage.indexName);

// $all operator
print("\n2. Query with $all (must have all values):");
const allQuery = db.products.find({ tags: { $all: ["new", "popular"] } });
print("   Query: { tags: { $all: ['new', 'popular'] } }");
print(`   Count: ${allQuery.count()}`);
// Note: $all uses index for first element, then filters in memory

// Array exact match
print("\n3. Query with exact array match:");
const exactQuery = db.products.find({ tags: ["new", "sale", "popular"] });
print("   Query: { tags: ['new', 'sale', 'popular'] }");
print(`   Count: ${exactQuery.count()}`);
print("   Note: Order and all elements must match exactly");


print("\n=== 8. Compound Index with Array Field ===");

// Create compound index: non-array + array
db.products.createIndex({ category: 1, tags: 1 }, { name: "category_tags" });

print("\nCompound index: { category: 1, tags: 1 }");

const compoundQuery = db.products.find({
  category: "electronics",
  tags: "popular"
}).explain("executionStats");

print("Query: { category: 'electronics', tags: 'popular' }");
print(`Index Used: ${compoundQuery.executionStats.executionStages.inputStage.indexName}`);
print(`Is Multikey: ${compoundQuery.executionStats.executionStages.inputStage.isMultiKey}`);


print("\n=== 9. Multikey Index Constraint ===");

print("\nIMPORTANT CONSTRAINT:");
print("Cannot create compound index with MORE THAN ONE array field");
print("");

// Try to create invalid compound index
db.constraintTest.drop();
db.constraintTest.insertOne({
  tags: ["tag1", "tag2"],
  categories: ["cat1", "cat2"]
});

print("Attempting to create index { tags: 1, categories: 1 } on document with two arrays...");

try {
  db.constraintTest.createIndex({ tags: 1, categories: 1 });
  print("ERROR: Should have failed!");
} catch (e) {
  print(`✓ Expected error: ${e.message}`);
}

print("\nAllowed combinations:");
print("  ✓ { arrayField: 1 }");
print("  ✓ { regularField: 1, arrayField: 1 }");
print("  ✓ { arrayField: 1, regularField: 1 }");
print("  ✗ { arrayField1: 1, arrayField2: 1 }  (NOT allowed)");


print("\n=== 10. Nested Array Index ===");

// Create collection with nested documents in array
db.orders.drop();
db.orders.insertMany([
  {
    orderId: "ORD001",
    items: [
      { productId: "PROD001", name: "Laptop", quantity: 1, price: 1500000 },
      { productId: "PROD002", name: "Mouse", quantity: 2, price: 30000 }
    ]
  },
  {
    orderId: "ORD002",
    items: [
      { productId: "PROD003", name: "Keyboard", quantity: 1, price: 80000 }
    ]
  },
  {
    orderId: "ORD003",
    items: [
      { productId: "PROD001", name: "Laptop", quantity: 1, price: 1500000 }
    ]
  }
]);

// Create index on nested array field
db.orders.createIndex({ "items.productId": 1 }, { name: "items_productId" });

print("\nNested array index created: { 'items.productId': 1 }");

const nestedQuery = db.orders.find({ "items.productId": "PROD001" });
print("\nQuery: { 'items.productId': 'PROD001' }");
print(`Count: ${nestedQuery.count()}`);
printjson(nestedQuery.explain("executionStats").executionStats.executionStages.inputStage);


print("\n=== 11. Array of Numbers Index ===");

// Index on ratings array (numbers)
db.products.createIndex({ ratings: 1 }, { name: "ratings_multikey" });

print("\nIndex on numeric array: { ratings: 1 }");

// Find products with rating of 5
const ratingsQuery = db.products.find({ ratings: 5 });
print("\nQuery: { ratings: 5 }");
print(`Count: ${ratingsQuery.count()}`);

// Find products with rating >= 4
const ratingsRangeQuery = db.products.find({ ratings: { $gte: 4 } });
print("\nQuery: { ratings: { $gte: 4 } }");
print(`Count: ${ratingsRangeQuery.count()}`);


print("\n=== 12. Index Size and Performance ===");

print("\nIndex sizes:");
const stats = db.products.stats();
printjson(stats.indexSizes);

print("\nNote: Multikey indexes are larger than regular indexes");
print("because they create index entries for each array element");


print("\n=== 13. Best Practices ===");

print("\n1. Use multikey indexes for array queries");
print("2. Avoid deep nesting in arrays (query performance)");
print("3. Consider array size (very large arrays → large index)");
print("4. Combine with regular fields in compound index (allowed)");
print("5. Cannot have two array fields in same compound index");
print("6. Use $all for 'must contain all' queries");
print("7. Use $in for 'must contain any' queries");


print("\n=== Summary ===");
print("1. Multikey index automatically created on array fields");
print("2. Creates index entry for each array element");
print("3. Significantly improves array query performance");
print("4. Constraint: Only ONE array field per compound index");
print("5. Works with nested documents in arrays");
print("6. Supports $in, $all operators efficiently");
print("7. Can combine with non-array fields in compound index");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.products.drop();");
print("  db.orders.drop();");
print("  db.constraintTest.drop();");
