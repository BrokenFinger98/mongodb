/**
 * Chapter 05: Indexes - Compound Index with ESR Rule
 *
 * Learning objectives:
 * - Understand compound index structure
 * - Apply ESR Rule (Equality, Sort, Range)
 * - Understand index prefix concept
 * - Compare different index orders
 */

// Switch to learning database
use learningdb;

print("\n=== 1. Prepare Test Data ===");

// Drop and recreate orders collection
db.orders.drop();

print("Inserting 50,000 orders...");
const orders = [];
const statuses = ["pending", "processing", "completed", "cancelled"];
const customers = [];
for (let i = 1; i <= 100; i++) {
  customers.push(`customer${i}`);
}

for (let i = 1; i <= 50000; i++) {
  orders.push({
    orderNumber: `ORD${String(i).padStart(6, '0')}`,
    customerId: customers[i % customers.length],
    status: statuses[i % statuses.length],
    totalAmount: Math.floor(Math.random() * 500000) + 10000,
    orderDate: new Date(2024, 0, 1 + (i % 365)),
    items: [
      { productId: `prod${(i % 100) + 1}`, quantity: Math.floor(Math.random() * 5) + 1 }
    ]
  });

  if (orders.length === 10000) {
    db.orders.insertMany(orders);
    orders.length = 0;
  }
}
if (orders.length > 0) {
  db.orders.insertMany(orders);
}

print("Insert completed!");
print(`Total orders: ${db.orders.countDocuments()}`);


print("\n=== 2. Query WITHOUT Compound Index ===");

// Target query: Find completed orders for a customer, sorted by date
const testQuery = {
  customerId: "customer50",
  status: "completed"
};

const explainBefore = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .explain("executionStats");

print("Query: Find completed orders for customer50, sorted by orderDate");
print(`Stage: ${explainBefore.executionStats.executionStages.stage}`);
print(`Execution Time: ${explainBefore.executionStats.executionTimeMillis}ms`);
print(`Documents Examined: ${explainBefore.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${explainBefore.executionStats.nReturned}`);

// Key point: COLLSCAN + in-memory SORT (slow)


print("\n=== 3. ESR Rule Explained ===");
print("ESR Rule: Optimal field order for compound index");
print("  E (Equality): Fields with exact match conditions ($eq, direct value)");
print("  S (Sort):     Fields used in sort()");
print("  R (Range):    Fields with range conditions ($gt, $gte, $lt, $lte, $in)");
print("");
print("For our query:");
print("  customerId: 'customer50'     → Equality");
print("  status: 'completed'          → Equality");
print("  orderDate: sort({ ... })     → Sort");
print("  totalAmount: { $gte: 10000 } → Range (if added)");


print("\n=== 4. Create Compound Index (ESR Order) ===");

// Create index following ESR rule
db.orders.createIndex(
  {
    customerId: 1,    // E (Equality)
    status: 1,        // E (Equality)
    orderDate: -1     // S (Sort)
  },
  { name: "customer_status_date" }
);

print("Index created: { customerId: 1, status: 1, orderDate: -1 }");


print("\n=== 5. Query WITH Compound Index ===");

const explainAfter = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .explain("executionStats");

print(`Stage: ${explainAfter.executionStats.executionStages.stage}`);
print(`Index Used: ${explainAfter.executionStats.executionStages.inputStage.indexName}`);
print(`Execution Time: ${explainAfter.executionStats.executionTimeMillis}ms`);
print(`Index Keys Examined: ${explainAfter.executionStats.totalKeysExamined}`);
print(`Documents Examined: ${explainAfter.executionStats.totalDocsExamined}`);
print(`Documents Returned: ${explainAfter.executionStats.nReturned}`);

// Key point: IXSCAN + no SORT stage (fast)


print("\n=== 6. Performance Comparison ===");

const timeBefore = explainBefore.executionStats.executionTimeMillis;
const timeAfter = explainAfter.executionStats.executionTimeMillis;

print(`WITHOUT Index: ${timeBefore}ms`);
print(`WITH Index:    ${timeAfter}ms`);
if (timeBefore > 0) {
  print(`Improvement:   ${((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)}% faster`);
}
print("");
print("Additional benefits:");
print(`  - SORT stage eliminated (sorted by index)`);
print(`  - Documents examined: ${explainBefore.executionStats.totalDocsExamined} → ${explainAfter.executionStats.totalDocsExamined}`);


print("\n=== 7. Index Prefix Concept ===");
print("Compound index { a: 1, b: 1, c: 1 } can support queries on:");
print("  ✓ { a }");
print("  ✓ { a, b }");
print("  ✓ { a, b, c }");
print("  ✗ { b } (not a prefix)");
print("  ✗ { c } (not a prefix)");
print("  ✗ { b, c } (not a prefix)");
print("");

// Test index prefix usage
print("Our index { customerId: 1, status: 1, orderDate: -1 } supports:");

// Prefix 1: customerId only
print("\n1. Query with customerId only:");
const prefix1 = db.orders.find({ customerId: "customer50" })
  .explain("executionStats");
print(`   Uses Index: ${prefix1.executionStats.executionStages.inputStage.indexName}`);

// Prefix 2: customerId + status
print("\n2. Query with customerId + status:");
const prefix2 = db.orders.find({ customerId: "customer50", status: "completed" })
  .explain("executionStats");
print(`   Uses Index: ${prefix2.executionStats.executionStages.inputStage.indexName}`);

// Full index
print("\n3. Query with customerId + status + orderDate sort:");
const prefix3 = db.orders.find({ customerId: "customer50", status: "completed" })
  .sort({ orderDate: -1 })
  .explain("executionStats");
print(`   Uses Index: ${prefix3.executionStats.executionStages.inputStage.indexName}`);

// Not a prefix: status only
print("\n4. Query with status only (NOT a prefix):");
const notPrefix = db.orders.find({ status: "completed" })
  .explain("executionStats");
print(`   Stage: ${notPrefix.executionStats.executionStages.stage}`);
print(`   Cannot use compound index efficiently`);


print("\n=== 8. BAD vs GOOD Index Order ===");

// Create BAD index (violates ESR rule)
db.orders.createIndex(
  {
    orderDate: -1,     // S (Sort) - should be after Equality
    status: 1,         // E (Equality) - should be first
    customerId: 1      // E (Equality) - should be first
  },
  { name: "bad_order" }
);

print("\nBAD Index: { orderDate: -1, status: 1, customerId: 1 }");
print("(Violates ESR rule: Sort before Equality)");

const badIndexQuery = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .hint("bad_order")
  .explain("executionStats");

print(`  Documents Examined: ${badIndexQuery.executionStats.totalDocsExamined}`);

print("\nGOOD Index: { customerId: 1, status: 1, orderDate: -1 }");
print("(Follows ESR rule: Equality → Sort)");

const goodIndexQuery = db.orders.find(testQuery)
  .sort({ orderDate: -1 })
  .hint("customer_status_date")
  .explain("executionStats");

print(`  Documents Examined: ${goodIndexQuery.executionStats.totalDocsExamined}`);

// Clean up bad index
db.orders.dropIndex("bad_order");


print("\n=== 9. ESR with Range Condition ===");

print("\nQuery with Range condition:");
print("  customerId: 'customer50'         → Equality");
print("  status: 'completed'              → Equality");
print("  orderDate: sort                  → Sort");
print("  totalAmount: { $gte: 100000 }    → Range");

// Create optimal index: E → S → R
db.orders.createIndex(
  {
    customerId: 1,     // E
    status: 1,         // E
    orderDate: -1,     // S
    totalAmount: 1     // R
  },
  { name: "esr_complete" }
);

const esrQuery = db.orders.find({
  customerId: "customer50",
  status: "completed",
  totalAmount: { $gte: 100000 }
}).sort({ orderDate: -1 });

print("\nQuery with Range condition:");
printjson(esrQuery.explain("executionStats").executionStats.executionStages.inputStage.indexName);


print("\n=== 10. Equality Field Order ===");
print("Within Equality fields, order doesn't matter much:");
print("  { a: 1, b: 1, c: 1 } ≈ { b: 1, a: 1, c: 1 } (for Equality on a, b)");
print("");
print("Choose order based on:");
print("  1. Cardinality (high cardinality first)");
print("  2. Query frequency (most frequent first)");
print("  3. Selectivity (most selective first)");

// Example: customerId has higher cardinality than status
print("\nExample:");
print(`  Unique customers: ${db.orders.distinct("customerId").length}`);
print(`  Unique statuses:  ${db.orders.distinct("status").length}`);
print("  → customerId should come before status");


print("\n=== 11. Multiple Compound Indexes ===");

// Create multiple compound indexes for different query patterns
db.orders.createIndex({ status: 1, orderDate: -1 }, { name: "status_date" });
db.orders.createIndex({ orderDate: -1 }, { name: "date_only" });

print("\nCreated multiple compound indexes:");
db.orders.getIndexes().forEach(idx => {
  if (idx.name !== "_id_") {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
  }
});

print("\nEach index serves different query patterns:");
print("  customer_status_date: Queries filtering by customer AND status");
print("  status_date:          Queries filtering by status only");
print("  date_only:            Queries sorting by date only");


print("\n=== 12. Covered Query (Bonus) ===");
print("Covered Query: Query served entirely by index (no document fetch)");

const coveredQuery = db.orders.find(
  { customerId: "customer50", status: "completed" },
  { _id: 0, customerId: 1, status: 1, orderDate: 1 }  // Projection matches index
).hint("customer_status_date");

print("\nCovered query projection: { _id: 0, customerId: 1, status: 1, orderDate: 1 }");
const coveredExplain = coveredQuery.explain("executionStats");
print(`Documents Examined: ${coveredExplain.executionStats.totalDocsExamined}`);
print(coveredExplain.executionStats.totalDocsExamined === 0
  ? "✓ This is a covered query (totalDocsExamined = 0)"
  : "✗ Not a covered query");


print("\n=== Summary ===");
print("1. ESR Rule: Equality → Sort → Range");
print("2. Compound index supports prefix queries (left to right)");
print("3. Field order is CRITICAL for performance");
print("4. Within Equality fields, order based on cardinality/selectivity");
print("5. Create multiple indexes for different query patterns");
print("6. Use explain() to verify index usage");
print("7. Covered queries (projection matches index) are most efficient");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.orders.drop();");
