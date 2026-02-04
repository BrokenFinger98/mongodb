/**
 * Chapter 05: Indexes - Query Plan Analysis with explain()
 *
 * Learning objectives:
 * - Understand explain() modes: queryPlanner, executionStats, allPlansExecution
 * - Analyze execution stages: COLLSCAN, IXSCAN, FETCH, SORT
 * - Interpret key metrics: nReturned, totalDocsExamined, executionTimeMillis
 * - Identify performance bottlenecks
 * - Optimize queries based on explain() output
 */

// Switch to learning database
use learningdb;

print("\n=== 1. Prepare Test Data ===");

// Drop and recreate collection
db.orders.drop();

print("Inserting 50,000 orders...");

const orders = [];
const statuses = ["pending", "processing", "completed", "cancelled"];
const priorities = ["low", "normal", "high", "urgent"];

for (let i = 1; i <= 50000; i++) {
  orders.push({
    orderNumber: `ORD${String(i).padStart(6, '0')}`,
    customerId: `customer${(i % 1000) + 1}`,
    status: statuses[i % statuses.length],
    priority: priorities[i % priorities.length],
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


print("\n=== 2. explain() Modes ===");

print("\nThree modes of explain():");
print("1. queryPlanner       - Shows query plan (default)");
print("2. executionStats     - Shows plan + execution statistics");
print("3. allPlansExecution  - Shows all candidate plans + stats");
print("");
print("Most commonly used: executionStats");


print("\n=== 3. COLLSCAN - Collection Scan (Bad) ===");

print("\nQuery WITHOUT index:");
const collscanQuery = db.orders.find({ status: "completed" });
const collscanExplain = collscanQuery.explain("executionStats");

print("\nKey Information:");
print("─────────────────────────────────────────────────");
print(`Stage:               ${collscanExplain.executionStats.executionStages.stage}`);
print(`Execution Time:      ${collscanExplain.executionStats.executionTimeMillis}ms`);
print(`Total Docs Examined: ${collscanExplain.executionStats.totalDocsExamined}`);
print(`Docs Returned:       ${collscanExplain.executionStats.nReturned}`);
print("");

const efficiency = (collscanExplain.executionStats.nReturned / collscanExplain.executionStats.totalDocsExamined * 100).toFixed(2);
print(`Query Efficiency:    ${efficiency}%`);
print(`(nReturned / totalDocsExamined * 100)`);
print("");
print("⚠️  COLLSCAN = Full table scan (BAD for large collections)");


print("\n=== 4. IXSCAN - Index Scan (Good) ===");

// Create index
db.orders.createIndex({ status: 1 }, { name: "status_idx" });

print("\nQuery WITH index:");
const ixscanQuery = db.orders.find({ status: "completed" });
const ixscanExplain = ixscanQuery.explain("executionStats");

print("\nKey Information:");
print("─────────────────────────────────────────────────");
print(`Stage:               ${ixscanExplain.executionStats.executionStages.stage}`);
print(`Input Stage:         ${ixscanExplain.executionStats.executionStages.inputStage.stage}`);
print(`Index Used:          ${ixscanExplain.executionStats.executionStages.inputStage.indexName}`);
print(`Execution Time:      ${ixscanExplain.executionStats.executionTimeMillis}ms`);
print(`Index Keys Examined: ${ixscanExplain.executionStats.totalKeysExamined}`);
print(`Total Docs Examined: ${ixscanExplain.executionStats.totalDocsExamined}`);
print(`Docs Returned:       ${ixscanExplain.executionStats.nReturned}`);
print("");
print("✓ IXSCAN = Index scan (GOOD)");
print("✓ FETCH = Fetching documents after index lookup");


print("\n=== 5. Performance Comparison ===");

const timeBefore = collscanExplain.executionStats.executionTimeMillis;
const timeAfter = ixscanExplain.executionStats.executionTimeMillis;
const docsExaminedBefore = collscanExplain.executionStats.totalDocsExamined;
const docsExaminedAfter = ixscanExplain.executionStats.totalDocsExamined;

print("\nCOLLSCAN vs IXSCAN:");
print("─────────────────────────────────────────────────");
print(`Execution Time:      ${timeBefore}ms → ${timeAfter}ms`);
print(`Documents Examined:  ${docsExaminedBefore} → ${docsExaminedAfter}`);
if (timeBefore > 0) {
  print(`Speed Improvement:   ${((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)}%`);
}
print(`Doc Scan Reduction:  ${((docsExaminedBefore - docsExaminedAfter) / docsExaminedBefore * 100).toFixed(2)}%`);


print("\n=== 6. SORT Stage (In-Memory Sort - Bad) ===");

print("\nQuery with sort (no index on sort field):");
const sortQuery = db.orders.find({ status: "completed" }).sort({ totalAmount: -1 });
const sortExplain = sortQuery.explain("executionStats");

print("\nExecution Stages:");
let currentStage = sortExplain.executionStats.executionStages;
let depth = 0;
while (currentStage) {
  const indent = "  ".repeat(depth);
  print(`${indent}${currentStage.stage}`);

  if (currentStage.stage === "SORT") {
    print(`${indent}  ⚠️  In-memory sort (slow for large result sets)`);
  }

  currentStage = currentStage.inputStage;
  depth++;
}


print("\n=== 7. Eliminate SORT with Compound Index ===");

// Create compound index that supports both filter and sort
db.orders.createIndex({ status: 1, totalAmount: -1 }, { name: "status_amount_idx" });

print("\nQuery with compound index:");
const optimizedSortQuery = db.orders.find({ status: "completed" }).sort({ totalAmount: -1 });
const optimizedSortExplain = optimizedSortQuery.explain("executionStats");

print("\nExecution Stages:");
currentStage = optimizedSortExplain.executionStats.executionStages;
depth = 0;
while (currentStage) {
  const indent = "  ".repeat(depth);
  print(`${indent}${currentStage.stage}`);

  if (currentStage.stage === "IXSCAN") {
    print(`${indent}  Index: ${currentStage.indexName}`);
  }

  currentStage = currentStage.inputStage;
  depth++;
}

print("\n✓ SORT stage eliminated (results already sorted by index)");


print("\n=== 8. Key Metrics Analysis ===");

print("\nImportant explain() metrics:");
print("─────────────────────────────────────────────────");
print("");
print("1. executionTimeMillis");
print("   Total query execution time");
print(`   Example: ${ixscanExplain.executionStats.executionTimeMillis}ms`);
print("");
print("2. nReturned");
print("   Number of documents returned to client");
print(`   Example: ${ixscanExplain.executionStats.nReturned}`);
print("");
print("3. totalDocsExamined");
print("   Number of documents scanned");
print(`   Example: ${ixscanExplain.executionStats.totalDocsExamined}`);
print("   Ideal: nReturned ≈ totalDocsExamined");
print("");
print("4. totalKeysExamined");
print("   Number of index keys scanned");
print(`   Example: ${ixscanExplain.executionStats.totalKeysExamined}`);
print("");
print("5. stage");
print("   Execution stage type");
print("   COLLSCAN (bad), IXSCAN (good), FETCH, SORT, etc.");


print("\n=== 9. Query Efficiency Score ===");

function analyzeQueryEfficiency(explain) {
  const stats = explain.executionStats;
  const returned = stats.nReturned;
  const examined = stats.totalDocsExamined;

  print("\nQuery Efficiency Analysis:");
  print("─────────────────────────────────────────────────");
  print(`Documents Returned:  ${returned}`);
  print(`Documents Examined:  ${examined}`);

  if (examined === 0) {
    print("Efficiency:          N/A (covered query or no docs)");
    return;
  }

  const efficiency = (returned / examined * 100);
  print(`Efficiency:          ${efficiency.toFixed(2)}%`);
  print("");

  if (efficiency >= 90) {
    print("✓ Excellent (>= 90%)");
  } else if (efficiency >= 50) {
    print("⚠️  Good (50-89%) - Could be improved");
  } else if (efficiency >= 10) {
    print("⚠️  Fair (10-49%) - Needs optimization");
  } else {
    print("❌ Poor (< 10%) - Requires immediate attention");
  }
}

// Analyze COLLSCAN query
print("\nCOLLSCAN Query:");
analyzeQueryEfficiency(collscanExplain);

// Analyze IXSCAN query
print("\n\nIXSCAN Query:");
analyzeQueryEfficiency(ixscanExplain);


print("\n=== 10. Covered Query (Best Performance) ===");

print("\nCovered Query: Query satisfied entirely by index");
print("(no document fetch needed)");

// Create index with all needed fields
db.orders.createIndex({ status: 1, orderNumber: 1, orderDate: 1 }, { name: "covered_idx" });

// Query with projection matching index
const coveredQuery = db.orders.find(
  { status: "completed" },
  { _id: 0, status: 1, orderNumber: 1, orderDate: 1 }  // Must exclude _id
);

const coveredExplain = coveredQuery.explain("executionStats");

print("\nCovered query execution:");
print(`Total Docs Examined: ${coveredExplain.executionStats.totalDocsExamined}`);
print(`Index Keys Examined: ${coveredExplain.executionStats.totalKeysExamined}`);

if (coveredExplain.executionStats.totalDocsExamined === 0) {
  print("\n✓ This is a COVERED QUERY!");
  print("✓ No documents fetched (totalDocsExamined = 0)");
  print("✓ Fastest possible query");
}


print("\n=== 11. Multiple Query Plans ===");

print("\nWhen multiple indexes available, MongoDB evaluates plans:");

// Create multiple indexes
db.orders.createIndex({ customerId: 1 }, { name: "customer_idx" });
db.orders.createIndex({ orderDate: 1 }, { name: "date_idx" });

const multiIndexQuery = db.orders.find({
  customerId: "customer500",
  orderDate: { $gte: new Date("2024-01-01") }
});

const multiIndexExplain = multiIndexQuery.explain("allPlansExecution");

print("\nWinning Plan:");
print(`  Index: ${multiIndexExplain.executionStats.executionStages.inputStage.indexName}`);
print(`  Time: ${multiIndexExplain.executionStats.executionTimeMillis}ms`);

print("\nRejected Plans:");
if (multiIndexExplain.executionStats.allPlansExecution && multiIndexExplain.executionStats.allPlansExecution.length > 1) {
  multiIndexExplain.executionStats.allPlansExecution.slice(1).forEach((plan, idx) => {
    print(`  Plan ${idx + 1}: (rejected)`);
  });
}


print("\n=== 12. Identify Performance Problems ===");

print("\nCommon Performance Issues:");
print("");
print("1. COLLSCAN on large collections");
print("   Solution: Create appropriate index");
print("");
print("2. SORT stage (in-memory sort)");
print("   Solution: Include sort field in index");
print("");
print("3. totalDocsExamined >> nReturned");
print("   Solution: Improve index selectivity");
print("");
print("4. Multiple IXSCAN stages");
print("   Solution: Create compound index");
print("");
print("5. Long executionTimeMillis");
print("   Solution: Analyze stages and add indexes");


print("\n=== 13. Real-World Query Optimization ===");

print("\nOriginal Query:");
print("db.orders.find({");
print("  status: 'completed',");
print("  totalAmount: { $gte: 100000 }");
print("}).sort({ orderDate: -1 }).limit(10)");

// Query without optimal index
const slowQuery = db.orders.find({
  status: "completed",
  totalAmount: { $gte: 100000 }
}).sort({ orderDate: -1 }).limit(10);

const slowExplain = slowQuery.explain("executionStats");

print("\n📊 Before Optimization:");
print(`  Execution Time: ${slowExplain.executionStats.executionTimeMillis}ms`);
print(`  Docs Examined:  ${slowExplain.executionStats.totalDocsExamined}`);
print(`  Docs Returned:  ${slowExplain.executionStats.nReturned}`);

// Create optimal index (ESR rule: Equality → Sort → Range)
db.orders.createIndex({
  status: 1,        // E
  orderDate: -1,    // S
  totalAmount: 1    // R
}, { name: "optimal_idx" });

// Query with optimal index
const fastQuery = db.orders.find({
  status: "completed",
  totalAmount: { $gte: 100000 }
}).sort({ orderDate: -1 }).limit(10).hint("optimal_idx");

const fastExplain = fastQuery.explain("executionStats");

print("\n📊 After Optimization:");
print(`  Execution Time: ${fastExplain.executionStats.executionTimeMillis}ms`);
print(`  Docs Examined:  ${fastExplain.executionStats.totalDocsExamined}`);
print(`  Docs Returned:  ${fastExplain.executionStats.nReturned}`);
print("");
if (slowExplain.executionStats.executionTimeMillis > 0) {
  const improvement = ((slowExplain.executionStats.executionTimeMillis - fastExplain.executionStats.executionTimeMillis) /
    slowExplain.executionStats.executionTimeMillis * 100);
  print(`  ✓ ${improvement.toFixed(2)}% faster`);
}


print("\n=== 14. explain() Best Practices ===");

print("\n1. Always use executionStats mode for meaningful analysis");
print("2. Check executionTimeMillis for overall performance");
print("3. Verify nReturned ≈ totalDocsExamined (high efficiency)");
print("4. Look for COLLSCAN and eliminate with indexes");
print("5. Look for SORT and eliminate with compound indexes");
print("6. Aim for covered queries when possible");
print("7. Test queries with production-like data volume");
print("8. Use hint() to force specific index for testing");


print("\n=== 15. Execution Stage Quick Reference ===");

print("\nStage          Meaning                    Performance");
print("─────────────  ─────────────────────────  ───────────");
print("COLLSCAN       Collection scan            ❌ Bad");
print("IXSCAN         Index scan                 ✓ Good");
print("FETCH          Fetch documents            ✓ Normal");
print("SORT           In-memory sort             ⚠️  Avoid if possible");
print("SORT_KEY_GEN   Sort key generation        ⚠️  Part of sort");
print("LIMIT          Limit results              ✓ Good");
print("SKIP           Skip documents             ⚠️  Can be slow");
print("COUNT          Count documents            Varies");
print("TEXT           Text search                ✓ Good with text index");
print("GEO_NEAR       Geospatial query          ✓ Good with geo index");


print("\n=== Summary ===");
print("1. Use explain('executionStats') for query analysis");
print("2. Key metrics: executionTimeMillis, nReturned, totalDocsExamined");
print("3. COLLSCAN = bad, IXSCAN = good");
print("4. Eliminate SORT stage with compound indexes");
print("5. Aim for nReturned ≈ totalDocsExamined");
print("6. Covered queries (totalDocsExamined = 0) are fastest");
print("7. Apply ESR rule for compound indexes");
print("8. Monitor and optimize slow queries in production");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.orders.drop();");
