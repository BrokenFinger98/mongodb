/**
 * explain() Basics - Query Execution Plan Analysis
 *
 * This script demonstrates the three modes of explain():
 * - queryPlanner: Shows only the execution plan
 * - executionStats: Shows execution plan + performance statistics (RECOMMENDED)
 * - allPlansExecution: Shows all candidate plans
 *
 * Learning objectives:
 * - Understand COLLSCAN vs IXSCAN
 * - Analyze stage types and execution statistics
 * - Calculate query efficiency
 */

// Use test database
use("monitoring_demo");

// Clean up and prepare sample data
db.orders.drop();

print("=== Creating sample data (10,000 orders) ===\n");

// Insert 10,000 orders
const statuses = ["pending", "processing", "completed", "cancelled"];
const orders = [];

for (let i = 0; i < 10000; i++) {
    orders.push({
        orderId: `ORD-${String(i + 1).padStart(5, "0")}`,
        customerId: `CUST-${Math.floor(Math.random() * 1000) + 1}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        totalAmount: Math.floor(Math.random() * 100000) + 1000,
        orderDate: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        items: [
            { productId: `PROD-${Math.floor(Math.random() * 500) + 1}`, quantity: Math.floor(Math.random() * 10) + 1 }
        ]
    });
}

db.orders.insertMany(orders);

print(`Inserted ${db.orders.countDocuments()} orders\n`);


// =============================================================================
// Example 1: queryPlanner Mode (Default)
// =============================================================================
print("=== Example 1: queryPlanner Mode ===");
print("Shows only the execution plan WITHOUT actually running the query\n");

const query1 = db.orders.find({ status: "completed" });
const explainQueryPlanner = query1.explain();

print("Query: find({ status: 'completed' })\n");
print("Key information from queryPlanner:");
print("- winningPlan.stage:", explainQueryPlanner.queryPlanner.winningPlan.stage);
print("- No execution statistics available in this mode\n");


// =============================================================================
// Example 2: executionStats Mode (RECOMMENDED)
// =============================================================================
print("\n=== Example 2: executionStats Mode (RECOMMENDED) ===");
print("Shows execution plan + actual performance statistics\n");

const explainExecStats = db.orders.find({ status: "completed" }).explain("executionStats");

print("Query: find({ status: 'completed' })\n");
print("Stage Analysis:");
print("- Stage:", explainExecStats.executionStats.executionStages.stage);
print("- Execution Time:", explainExecStats.executionStats.executionTimeMillis, "ms");
print("\nDocument Analysis:");
print("- nReturned:", explainExecStats.executionStats.nReturned, "(documents returned)");
print("- totalDocsExamined:", explainExecStats.executionStats.totalDocsExamined, "(documents scanned)");
print("- totalKeysExamined:", explainExecStats.executionStats.totalKeysExamined, "(index keys scanned)");

// Calculate efficiency
const efficiency = (explainExecStats.executionStats.nReturned / explainExecStats.executionStats.totalDocsExamined * 100).toFixed(2);
print("\nEfficiency:", efficiency + "%");
print("(100% = perfect, every scanned document was returned)\n");

if (explainExecStats.executionStats.executionStages.stage === "COLLSCAN") {
    print("⚠️  WARNING: Using COLLSCAN (full collection scan)");
    print("   This is slow for large collections. Consider adding an index.\n");
}


// =============================================================================
// Example 3: Before and After Index - Performance Comparison
// =============================================================================
print("\n=== Example 3: Performance Comparison (Before/After Index) ===\n");

// BEFORE: Without index
print("BEFORE: Query without index");
const beforeExplain = db.orders.find({ status: "completed", totalAmount: { $gte: 50000 } }).explain("executionStats");

print("- Stage:", beforeExplain.executionStats.executionStages.stage);
print("- Execution Time:", beforeExplain.executionStats.executionTimeMillis, "ms");
print("- Docs Examined:", beforeExplain.executionStats.totalDocsExamined);
print("- Docs Returned:", beforeExplain.executionStats.nReturned);
print("");

// Create index
print("Creating index: { status: 1, totalAmount: 1 }...");
db.orders.createIndex({ status: 1, totalAmount: 1 });
print("Index created\n");

// AFTER: With index
print("AFTER: Query with index");
const afterExplain = db.orders.find({ status: "completed", totalAmount: { $gte: 50000 } }).explain("executionStats");

print("- Stage:", afterExplain.executionStats.executionStages.stage);
print("- Execution Time:", afterExplain.executionStats.executionTimeMillis, "ms");
print("- Docs Examined:", afterExplain.executionStats.totalDocsExamined);
print("- Docs Returned:", afterExplain.executionStats.nReturned);
print("");

// Calculate improvement
const timeBefore = beforeExplain.executionStats.executionTimeMillis;
const timeAfter = afterExplain.executionStats.executionTimeMillis;
const improvement = timeBefore > 0 ? ((timeBefore - timeAfter) / timeBefore * 100).toFixed(1) : 0;

print("Performance Improvement:");
print(`- Speed: ${improvement}% faster`);
print(`- Docs Examined: ${beforeExplain.executionStats.totalDocsExamined} → ${afterExplain.executionStats.totalDocsExamined}`);
print(`  (${(beforeExplain.executionStats.totalDocsExamined / afterExplain.executionStats.totalDocsExamined).toFixed(1)}x reduction)\n`);


// =============================================================================
// Example 4: Stage Types Explanation
// =============================================================================
print("\n=== Example 4: Understanding Stage Types ===\n");

// COLLSCAN
print("1. COLLSCAN (Collection Scan)");
const collscanExplain = db.orders.find({ orderId: "ORD-00001" }).explain("executionStats");
print("   - Scans entire collection (SLOW)");
print("   - Stage:", collscanExplain.executionStats.executionStages.stage);
print("   - Use case: Small collections or queries without indexes\n");

// IXSCAN
print("2. IXSCAN (Index Scan)");
const ixscanExplain = db.orders.find({ status: "completed" }).explain("executionStats");
print("   - Uses index (FAST)");
print("   - Stage:", ixscanExplain.executionStats.executionStages.stage === "FETCH" ?
          ixscanExplain.executionStats.executionStages.inputStage.stage : "IXSCAN");
print("   - Index used:", ixscanExplain.executionStats.executionStages.inputStage?.indexName || "N/A");
print("   - Use case: Indexed fields\n");

// FETCH
print("3. FETCH");
print("   - Retrieves full documents after index scan");
print("   - Always follows IXSCAN");
print("   - Can be eliminated with covering indexes\n");


// =============================================================================
// Example 5: Aggregation Pipeline explain()
// =============================================================================
print("\n=== Example 5: Aggregation Pipeline explain() ===\n");

print("Query: Monthly sales aggregation");
const aggExplain = db.orders.explain("executionStats").aggregate([
    { $match: { status: "completed" } },
    { $group: {
        _id: { $month: "$orderDate" },
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { totalSales: -1 } },
    { $limit: 5 }
]);

if (aggExplain.stages) {
    print("Pipeline Stages:");
    aggExplain.stages.forEach((stage, index) => {
        if (stage.$cursor) {
            print(`  Stage ${index + 1}: $cursor`);
            print(`    - Stage: ${stage.$cursor.queryPlanner?.winningPlan?.stage || "N/A"}`);
        } else {
            const stageName = Object.keys(stage)[0];
            print(`  Stage ${index + 1}: ${stageName}`);
        }
    });
    print("");
}


// =============================================================================
// Example 6: allPlansExecution Mode
// =============================================================================
print("\n=== Example 6: allPlansExecution Mode ===");
print("Shows all candidate plans and why one was chosen\n");

// Create multiple indexes
db.orders.createIndex({ status: 1 });
db.orders.createIndex({ totalAmount: 1 });

const allPlansExplain = db.orders.find({
    status: "completed",
    totalAmount: { $gte: 50000 }
}).explain("allPlansExecution");

print("Query: find({ status: 'completed', totalAmount: { $gte: 50000 } })\n");
print("Winning Plan:");
print("- Stage:", allPlansExplain.queryPlanner.winningPlan.stage);
print("");

if (allPlansExplain.executionStats.allPlansExecution) {
    print("All Candidate Plans:", allPlansExplain.executionStats.allPlansExecution.length);
    print("(MongoDB tested all these plans and chose the best one)\n");
}


// =============================================================================
// Summary: Key Metrics to Monitor
// =============================================================================
print("\n=== Summary: Key Metrics in explain() ===\n");

print("1. executionTimeMillis");
print("   - Total query execution time");
print("   - Target: < 100ms for most queries\n");

print("2. totalDocsExamined / nReturned");
print("   - Selectivity = nReturned / totalDocsExamined");
print("   - Target: Close to 1.0 (100%)\n");

print("3. Stage Types");
print("   - IXSCAN: Good (using index)");
print("   - COLLSCAN: Bad (full scan)");
print("   - PROJECTION_COVERED: Excellent (covering index)\n");

print("4. totalKeysExamined");
print("   - Number of index entries scanned");
print("   - Should be close to nReturned\n");


// =============================================================================
// Practice Exercise
// =============================================================================
print("\n=== Practice Exercise ===\n");

print("TODO: Optimize this slow query\n");
print("Query: Find orders by customerId and sort by orderDate");
print("db.orders.find({ customerId: 'CUST-123' }).sort({ orderDate: -1 }).limit(10)\n");

print("Steps:");
print("1. Run the query with explain('executionStats')");
print("2. Check if it uses COLLSCAN or IXSCAN");
print("3. Create an appropriate index");
print("4. Run explain() again and compare the results");
print("5. Calculate the performance improvement\n");

// Show current indexes
print("Current indexes on 'orders' collection:");
db.orders.getIndexes().forEach(idx => {
    print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});

print("\n✅ Script completed!");
print("Review the explain output and try the practice exercise.\n");
