/**
 * Chapter 05: Indexes - Single Field Index
 *
 * Learning objectives:
 * - Understand Collection Scan vs Index Scan performance difference
 * - Create single field indexes
 * - Analyze query performance with explain()
 */

// Switch to learning database
use learningdb;

print("\n=== 1. Collection Scan (WITHOUT Index) ===");

// Drop collection and recreate for clean test
db.users.drop();

// Insert 100,000 sample users
print("Inserting 100,000 users...");
const users = [];
const cities = ["서울", "부산", "대구", "인천", "광주"];
const statuses = ["active", "inactive", "pending"];

for (let i = 1; i <= 100000; i++) {
  users.push({
    userId: `user${i}`,
    email: `user${i}@test.com`,
    name: `User ${i}`,
    age: 20 + (i % 50),
    city: cities[i % cities.length],
    status: statuses[i % statuses.length],
    balance: Math.floor(Math.random() * 1000000),
    createdAt: new Date(2024, 0, 1 + (i % 365))
  });

  if (users.length === 10000) {
    db.users.insertMany(users);
    users.length = 0;
  }
}
if (users.length > 0) {
  db.users.insertMany(users);
}

print("Insert completed!");
print(`Total users: ${db.users.countDocuments()}`);

// Check existing indexes (_id only)
print("\n=== Current Indexes ===");
printjson(db.users.getIndexes());

// Query WITHOUT index
print("\n=== Query WITHOUT Index (Collection Scan) ===");
const explainWithoutIndex = db.users.find({ email: "user50000@test.com" }).explain("executionStats");

print(`Stage: ${explainWithoutIndex.executionStats.executionStages.stage}`);
print(`Execution Time: ${explainWithoutIndex.executionStats.executionTimeMillis}ms`);
print(`Documents Examined: ${explainWithoutIndex.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${explainWithoutIndex.executionStats.nReturned}`);

// Key point: COLLSCAN examines all documents


print("\n=== 2. Creating Single Field Index ===");

// Create index on email field
db.users.createIndex({ email: 1 }, { name: "email_1" });

print("Index created successfully!");
printjson(db.users.getIndexes());


print("\n=== 3. Query WITH Index (Index Scan) ===");

const explainWithIndex = db.users.find({ email: "user50000@test.com" }).explain("executionStats");

print(`Stage: ${explainWithIndex.executionStats.executionStages.stage}`);
print(`Index Used: ${explainWithIndex.executionStats.executionStages.inputStage.indexName}`);
print(`Execution Time: ${explainWithIndex.executionStats.executionTimeMillis}ms`);
print(`Index Keys Examined: ${explainWithIndex.executionStats.totalKeysExamined}`);
print(`Documents Examined: ${explainWithIndex.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${explainWithIndex.executionStats.nReturned}`);

// Key point: IXSCAN (Index Scan) examines only matching documents


print("\n=== 4. Performance Comparison ===");

const timeBefore = explainWithoutIndex.executionStats.executionTimeMillis;
const timeAfter = explainWithIndex.executionStats.executionTimeMillis;
const improvement = timeBefore > 0 ? ((timeBefore - timeAfter) / timeBefore * 100).toFixed(2) : 0;

print(`WITHOUT Index: ${timeBefore}ms (examined ${explainWithoutIndex.executionStats.totalDocsExamined} docs)`);
print(`WITH Index:    ${timeAfter}ms (examined ${explainWithIndex.executionStats.totalDocsExamined} docs)`);
print(`Improvement:    ${improvement}% faster`);


print("\n=== 5. Index Direction (Ascending vs Descending) ===");

// For single field index, direction doesn't matter much
// MongoDB can traverse index in both directions

db.users.createIndex({ age: 1 }, { name: "age_asc" });    // Ascending
db.users.createIndex({ balance: -1 }, { name: "balance_desc" });  // Descending

// Both queries can use the index efficiently
print("\nAscending index, ascending sort:");
printjson(
  db.users.find({ age: { $gte: 30 } }).sort({ age: 1 }).limit(5)
    .explain("executionStats").executionStats.executionStages.stage
);

print("\nAscending index, descending sort:");
printjson(
  db.users.find({ age: { $gte: 30 } }).sort({ age: -1 }).limit(5)
    .explain("executionStats").executionStats.executionStages.stage
);


print("\n=== 6. Nested Field Index ===");

// Insert documents with nested fields
db.profiles.drop();
db.profiles.insertMany([
  { userId: "user1", address: { city: "서울", district: "강남구", zipcode: "12345" }, verified: true },
  { userId: "user2", address: { city: "부산", district: "해운대구", zipcode: "23456" }, verified: false },
  { userId: "user3", address: { city: "서울", district: "서초구", zipcode: "34567" }, verified: true },
  { userId: "user4", address: { city: "서울", district: "강남구", zipcode: "45678" }, verified: true }
]);

// Create index on nested field
db.profiles.createIndex({ "address.city": 1 }, { name: "address_city_1" });

print("\nQuery on nested field:");
const nestedQuery = db.profiles.find({ "address.city": "서울" }).explain("executionStats");
print(`Stage: ${nestedQuery.executionStats.executionStages.stage}`);
print(`Documents Examined: ${nestedQuery.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${nestedQuery.executionStats.nReturned}`);


print("\n=== 7. Index on Array Field (Multikey Index Preview) ===");

db.products.drop();
db.products.insertMany([
  { name: "Product A", tags: ["electronics", "computer", "laptop"], price: 1500000 },
  { name: "Product B", tags: ["electronics", "phone", "mobile"], price: 800000 },
  { name: "Product C", tags: ["book", "education"], price: 25000 },
  { name: "Product D", tags: ["electronics", "tablet"], price: 500000 }
]);

// Create index on array field (automatically becomes Multikey Index)
db.products.createIndex({ tags: 1 });

print("\nQuery on array field:");
const arrayQuery = db.products.find({ tags: "electronics" }).explain("executionStats");
print(`Stage: ${arrayQuery.executionStats.executionStages.stage}`);
print(`Is Multikey: ${arrayQuery.executionStats.executionStages.inputStage.isMultiKey}`);
print(`Documents Returned: ${arrayQuery.executionStats.nReturned}`);


print("\n=== 8. Index Management Commands ===");

// List all indexes
print("\nAll indexes on users collection:");
db.users.getIndexes().forEach(idx => {
  print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

// Get index statistics
print("\nIndex sizes:");
printjson(db.users.stats().indexSizes);

// Drop specific index
db.users.dropIndex("age_asc");
print("\nDropped 'age_asc' index");

// Verify index dropped
print("\nRemaining indexes:");
db.users.getIndexes().forEach(idx => {
  print(`  - ${idx.name}`);
});


print("\n=== Summary ===");
print("1. Single Field Index dramatically improves query performance");
print("2. Collection Scan (COLLSCAN) examines all documents");
print("3. Index Scan (IXSCAN) examines only matching documents");
print("4. Use explain('executionStats') to analyze query performance");
print("5. Index direction (1 or -1) doesn't matter for single field");
print("6. Can create indexes on nested fields using dot notation");
print("7. Indexes on array fields automatically become Multikey Indexes");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.users.drop();");
print("  db.profiles.drop();");
print("  db.products.drop();");
