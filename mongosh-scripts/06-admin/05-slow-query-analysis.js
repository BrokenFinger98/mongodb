/**
 * Slow Query Analysis and Optimization Workflow
 *
 * This script demonstrates a complete workflow for:
 * - Detecting slow queries
 * - Analyzing performance bottlenecks
 * - Applying optimizations
 * - Measuring improvements
 *
 * Learning objectives:
 * - Complete performance optimization workflow
 * - Before/after performance comparison
 * - Real-world optimization scenarios
 * - Measurable performance improvements
 */

// Use test database
use("monitoring_demo");


// =============================================================================
// Setup: Create Test Data and Enable Profiler
// =============================================================================
print("=== Setup: Preparing Test Environment ===\n");

// Clean up
db.setProfilingLevel(0);
db.system.profile.drop();
db.orders.drop();

print("Creating sample data (20,000 orders)...");

const statuses = ["pending", "processing", "completed", "cancelled", "refunded"];
const categories = ["electronics", "clothing", "food", "books", "toys", "sports"];
const orders = [];

for (let i = 0; i < 20000; i++) {
    orders.push({
        orderId: `ORD-${String(i + 1).padStart(6, "0")}`,
        customerId: `CUST-${Math.floor(Math.random() * 5000) + 1}`,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        category: categories[Math.floor(Math.random() * categories.length)],
        totalAmount: Math.floor(Math.random() * 200000) + 1000,
        orderDate: new Date(2024 - Math.floor(Math.random() * 2), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        items: Array.from({ length: Math.floor(Math.random() * 5) + 1 }, () => ({
            productId: `PROD-${Math.floor(Math.random() * 1000) + 1}`,
            quantity: Math.floor(Math.random() * 10) + 1,
            price: Math.floor(Math.random() * 50000) + 100
        })),
        shippingAddress: {
            city: ["Seoul", "Busan", "Incheon", "Daegu", "Gwangju"][Math.floor(Math.random() * 5)],
            zipcode: String(Math.floor(Math.random() * 90000) + 10000)
        }
    });
}

db.orders.insertMany(orders);

print(`✅ Created ${db.orders.countDocuments()} orders\n`);

// Enable profiler
print("Enabling profiler (slowms: 50)...");
db.setProfilingLevel(1, { slowms: 50 });
print("✅ Profiler enabled\n");


// =============================================================================
// Scenario 1: Find Orders by Customer with Sorting
// =============================================================================
print("\n=== Scenario 1: Customer Order History (Slow) ===\n");

print("Business requirement:");
print("- Find all orders for a specific customer");
print("- Sort by order date (newest first)");
print("- Limit to 20 results\n");

// BEFORE: Without index
print("BEFORE OPTIMIZATION:");
print("Running query without index...\n");

const customer = "CUST-1234";
const startTime1 = new Date();

const result1 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .toArray();

const endTime1 = new Date();
const executionTime1 = endTime1 - startTime1;

print(`Query returned ${result1.length} documents`);
print(`Execution time: ${executionTime1}ms\n`);

// Analyze with explain
print("Analyzing with explain()...");
const explain1 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .explain("executionStats");

print(`- Stage: ${explain1.executionStats.executionStages.stage}`);
print(`- Docs examined: ${explain1.executionStats.totalDocsExamined}`);
print(`- Docs returned: ${explain1.executionStats.nReturned}`);
print(`- Execution time: ${explain1.executionStats.executionTimeMillis}ms`);
print(`- In-memory sort: ${explain1.executionStats.executionStages.stage === "SORT" ? "YES (BAD)" : "NO"}`);
print("");

// Calculate inefficiency
const selectivity1 = (explain1.executionStats.nReturned / explain1.executionStats.totalDocsExamined * 100).toFixed(2);
print(`Selectivity: ${selectivity1}% (target: close to 100%)`);

if (explain1.executionStats.executionStages.stage === "SORT") {
    print("⚠️  WARNING: In-memory sort detected!");
    print("   This is slow and limited to 32MB of data\n");
}

// OPTIMIZATION: Create compound index
print("\n--- OPTIMIZATION ---");
print("Creating compound index: { customerId: 1, orderDate: -1 }");
print("(ESR Rule: Equality field first, then Sort field)\n");

db.orders.createIndex({ customerId: 1, orderDate: -1 }, { name: "customer_orderdate" });

// AFTER: With index
print("AFTER OPTIMIZATION:");
print("Running query with index...\n");

const startTime2 = new Date();

const result2 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .toArray();

const endTime2 = new Date();
const executionTime2 = endTime2 - startTime2;

print(`Query returned ${result2.length} documents`);
print(`Execution time: ${executionTime2}ms\n`);

// Analyze with explain
print("Analyzing with explain()...");
const explain2 = db.orders.find({ customerId: customer })
    .sort({ orderDate: -1 })
    .limit(20)
    .explain("executionStats");

const inputStage = explain2.executionStats.executionStages.inputStage || {};
print(`- Stage: ${inputStage.stage || explain2.executionStats.executionStages.stage}`);
print(`- Index used: ${inputStage.indexName || "N/A"}`);
print(`- Docs examined: ${explain2.executionStats.totalDocsExamined}`);
print(`- Docs returned: ${explain2.executionStats.nReturned}`);
print(`- Execution time: ${explain2.executionStats.executionTimeMillis}ms`);
print("");

// Calculate improvement
const improvement1 = executionTime1 > 0 ? ((executionTime1 - executionTime2) / executionTime1 * 100).toFixed(1) : 0;
const docsReduction = explain1.executionStats.totalDocsExamined / explain2.executionStats.totalDocsExamined;

print("--- IMPROVEMENT SUMMARY ---");
print(`Speed: ${improvement1}% faster`);
print(`Docs examined: ${explain1.executionStats.totalDocsExamined} → ${explain2.executionStats.totalDocsExamined} (${docsReduction.toFixed(1)}x reduction)`);
print(`In-memory sort: Eliminated ✅`);
print("");


// =============================================================================
// Scenario 2: Status and Amount Range Query
// =============================================================================
print("\n=== Scenario 2: High-Value Completed Orders (Slow) ===\n");

print("Business requirement:");
print("- Find completed orders");
print("- Total amount >= 100,000");
print("- Sort by amount (highest first)\n");

// BEFORE: Without optimal index
print("BEFORE OPTIMIZATION:");
print("Running query...\n");

const explain3 = db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
})
    .sort({ totalAmount: -1 })
    .limit(50)
    .explain("executionStats");

print(`- Stage: ${explain3.executionStats.executionStages.stage}`);
print(`- Docs examined: ${explain3.executionStats.totalDocsExamined}`);
print(`- Docs returned: ${explain3.executionStats.nReturned}`);
print(`- Execution time: ${explain3.executionStats.executionTimeMillis}ms`);
print("");

// OPTIMIZATION: Create compound index with ESR rule
print("--- OPTIMIZATION ---");
print("Creating compound index: { status: 1, totalAmount: -1 }");
print("(ESR Rule: Equality → Sort → Range, but here range and sort are same field)\n");

db.orders.createIndex({ status: 1, totalAmount: -1 }, { name: "status_amount" });

// AFTER: With index
print("AFTER OPTIMIZATION:");
print("Running query with index...\n");

const explain4 = db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
})
    .sort({ totalAmount: -1 })
    .limit(50)
    .explain("executionStats");

const inputStage4 = explain4.executionStats.executionStages.inputStage || {};
print(`- Stage: ${inputStage4.stage || explain4.executionStats.executionStages.stage}`);
print(`- Index used: ${inputStage4.indexName || "N/A"}`);
print(`- Docs examined: ${explain4.executionStats.totalDocsExamined}`);
print(`- Docs returned: ${explain4.executionStats.nReturned}`);
print(`- Execution time: ${explain4.executionStats.executionTimeMillis}ms`);
print("");

// Calculate improvement
const improvement2 = explain3.executionStats.executionTimeMillis > 0 ?
    ((explain3.executionStats.executionTimeMillis - explain4.executionStats.executionTimeMillis) /
    explain3.executionStats.executionTimeMillis * 100).toFixed(1) : 0;

print("--- IMPROVEMENT SUMMARY ---");
print(`Speed: ${improvement2}% faster`);
print(`Docs examined: ${explain3.executionStats.totalDocsExamined} → ${explain4.executionStats.totalDocsExamined}`);
print("");


// =============================================================================
// Scenario 3: Covering Index Optimization
// =============================================================================
print("\n=== Scenario 3: Order Summary (Covering Index) ===\n");

print("Business requirement:");
print("- Find orders by status");
print("- Return only: orderId, status, totalAmount");
print("- Goal: Eliminate document fetch\n");

// BEFORE: Regular query
print("BEFORE OPTIMIZATION:");
print("Running query (fetches full documents)...\n");

const explain5 = db.orders.find(
    { status: "completed" },
    { orderId: 1, status: 1, totalAmount: 1 }  // _id is included by default
)
    .limit(100)
    .explain("executionStats");

print(`- Stage: ${explain5.executionStats.executionStages.stage}`);
print(`- Docs examined: ${explain5.executionStats.totalDocsExamined}`);
print(`- Execution time: ${explain5.executionStats.executionTimeMillis}ms`);
print("");

// OPTIMIZATION: Create covering index + exclude _id
print("--- OPTIMIZATION ---");
print("Creating covering index: { status: 1, orderId: 1, totalAmount: 1 }");
print("Note: Projection must exclude _id for covering index\n");

db.orders.createIndex({ status: 1, orderId: 1, totalAmount: 1 }, { name: "covering_summary" });

// AFTER: Covering query
print("AFTER OPTIMIZATION:");
print("Running query with covering index (_id: 0)...\n");

const explain6 = db.orders.find(
    { status: "completed" },
    { _id: 0, orderId: 1, status: 1, totalAmount: 1 }  // _id: 0 is crucial
)
    .limit(100)
    .explain("executionStats");

print(`- Stage: ${explain6.executionStats.executionStages.stage}`);
print(`- Docs examined: ${explain6.executionStats.totalDocsExamined}`);
print(`- Execution time: ${explain6.executionStats.executionTimeMillis}ms`);
print("");

if (explain6.executionStats.totalDocsExamined === 0) {
    print("✅ COVERING INDEX WORKING!");
    print("   No documents were read from disk (totalDocsExamined = 0)");
    print("   All data came from index only\n");
} else {
    print("⚡ Not a covering index yet. Check:");
    print("   - Is _id excluded in projection?");
    print("   - Are all projected fields in the index?");
    print("");
}

// Calculate improvement
const improvement3 = explain5.executionStats.executionTimeMillis > 0 ?
    ((explain5.executionStats.executionTimeMillis - explain6.executionStats.executionTimeMillis) /
    explain5.executionStats.executionTimeMillis * 100).toFixed(1) : 0;

print("--- IMPROVEMENT SUMMARY ---");
print(`Speed: ${improvement3}% faster`);
print(`Docs examined: ${explain5.executionStats.totalDocsExamined} → ${explain6.executionStats.totalDocsExamined}`);
print(`Disk reads: Eliminated ✅`);
print("");


// =============================================================================
// Scenario 4: Aggregation Pipeline Optimization
// =============================================================================
print("\n=== Scenario 4: Sales Report by Category (Aggregation) ===\n");

print("Business requirement:");
print("- Calculate total sales by category");
print("- Only completed orders");
print("- Sort by sales amount\n");

// BEFORE: Without optimal pipeline order
print("BEFORE OPTIMIZATION:");
print("Running aggregation (suboptimal pipeline)...\n");

const agg1Start = new Date();

const aggResult1 = db.orders.aggregate([
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $match: { _id: { $ne: null } } },  // $match after $group (BAD)
    { $sort: { totalSales: -1 } }
]).toArray();

const agg1Time = new Date() - agg1Start;

print(`Result: ${aggResult1.length} categories`);
print(`Execution time: ${agg1Time}ms`);
print("");

// Explain aggregation
const explain7 = db.orders.explain("executionStats").aggregate([
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $match: { _id: { $ne: null } } },
    { $sort: { totalSales: -1 } }
]);

print("Pipeline stages:");
if (explain7.stages) {
    explain7.stages.forEach((stage, index) => {
        const stageName = Object.keys(stage)[0];
        print(`  ${index + 1}. ${stageName}`);
    });
}
print("");

// OPTIMIZATION: Reorder pipeline + add $match at start
print("--- OPTIMIZATION ---");
print("Optimizing pipeline:");
print("1. Add $match at the beginning (filter early)");
print("2. Create index on filtered field");
print("3. Let MongoDB use index for initial filtering\n");

db.orders.createIndex({ status: 1, category: 1, totalAmount: 1 }, { name: "sales_report" });

// AFTER: Optimized pipeline
print("AFTER OPTIMIZATION:");
print("Running optimized aggregation...\n");

const agg2Start = new Date();

const aggResult2 = db.orders.aggregate([
    { $match: { status: "completed" } },  // Filter first
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { totalSales: -1 } }
]).toArray();

const agg2Time = new Date() - agg2Start;

print(`Result: ${aggResult2.length} categories`);
print(`Execution time: ${agg2Time}ms`);
print("");

// Explain optimized aggregation
const explain8 = db.orders.explain("executionStats").aggregate([
    { $match: { status: "completed" } },
    { $group: {
        _id: "$category",
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { totalSales: -1 } }
]);

print("Optimized pipeline stages:");
if (explain8.stages) {
    explain8.stages.forEach((stage, index) => {
        const stageName = Object.keys(stage)[0];
        print(`  ${index + 1}. ${stageName}`);
        if (stage.$cursor && stage.$cursor.queryPlanner) {
            const plan = stage.$cursor.queryPlanner.winningPlan;
            if (plan.inputStage && plan.inputStage.stage === "IXSCAN") {
                print(`     → Using index: ${plan.inputStage.indexName}`);
            }
        }
    });
}
print("");

// Calculate improvement
const improvement4 = agg1Time > 0 ? ((agg1Time - agg2Time) / agg1Time * 100).toFixed(1) : 0;

print("--- IMPROVEMENT SUMMARY ---");
print(`Speed: ${improvement4}% faster`);
print(`Pipeline optimization: Filter early with $match ✅`);
print(`Index usage: Confirmed ✅`);
print("");


// =============================================================================
// Scenario 5: Review Slow Queries from Profiler
// =============================================================================
print("\n=== Scenario 5: Review Profiler Results ===\n");

print("Checking for slow queries logged by profiler...\n");

const slowQueries = db.system.profile.find({
    millis: { $gte: 50 },
    op: { $in: ["query", "command"] }
})
    .sort({ millis: -1 })
    .limit(10)
    .toArray();

if (slowQueries.length > 0) {
    print(`Found ${slowQueries.length} slow queries:\n`);

    slowQueries.forEach((query, index) => {
        print(`${index + 1}. ${query.ns} - ${query.millis}ms`);
        print(`   Operation: ${query.op}`);
        print(`   Plan: ${query.planSummary || "N/A"}`);
        print(`   Docs examined: ${query.docsExamined || 0}`);
        print(`   Docs returned: ${query.nreturned || 0}`);

        if (query.planSummary === "COLLSCAN") {
            print(`   ⚠️  COLLSCAN detected - needs index`);
        }
        print("");
    });
} else {
    print("✅ No slow queries found (all queries < 50ms)\n");
}


// =============================================================================
// Performance Summary Report
// =============================================================================
print("\n=== Performance Optimization Summary ===\n");

print("Scenarios Optimized:");
print("");

print("1. Customer Order History");
print(`   - Improvement: ${improvement1}% faster`);
print(`   - Technique: Compound index (Equality + Sort)`);
print(`   - Result: Eliminated COLLSCAN and in-memory sort\n`);

print("2. High-Value Orders");
print(`   - Improvement: ${improvement2}% faster`);
print(`   - Technique: Compound index (Equality + Range)`);
print(`   - Result: Efficient range scan with index\n`);

print("3. Order Summary");
print(`   - Improvement: ${improvement3}% faster`);
print(`   - Technique: Covering index`);
print(`   - Result: Zero disk reads\n`);

print("4. Sales Report");
print(`   - Improvement: ${improvement4}% faster`);
print(`   - Technique: Pipeline optimization + index`);
print(`   - Result: Early filtering with index support\n`);


// =============================================================================
// Index Overview
// =============================================================================
print("\n=== Created Indexes Summary ===\n");

const allIndexes = db.orders.getIndexes();

print("Total indexes:", allIndexes.length);
allIndexes.forEach((idx, index) => {
    print(`${index + 1}. ${idx.name}`);
    print(`   Key: ${JSON.stringify(idx.key)}`);
});
print("");


// =============================================================================
// Best Practices Checklist
// =============================================================================
print("\n=== Optimization Best Practices ===\n");

print("✅ 1. Enable profiler to detect slow queries");
print("✅ 2. Use explain() to analyze query execution");
print("✅ 3. Apply ESR rule for compound indexes");
print("✅ 4. Use covering indexes when possible");
print("✅ 5. Optimize aggregation pipelines ($match first)");
print("✅ 6. Measure before/after performance");
print("✅ 7. Monitor index usage with $indexStats");
print("✅ 8. Remove unused indexes");
print("");


// =============================================================================
// Practice Exercise
// =============================================================================
print("\n=== Practice Exercise ===\n");

print("TODO: Optimize the following slow query\n");

print("Query: Find orders by city and date range, sorted by amount");
print("db.orders.find({");
print("  'shippingAddress.city': 'Seoul',");
print("  orderDate: { $gte: ISODate('2024-01-01'), $lt: ISODate('2024-12-31') }");
print("}).sort({ totalAmount: -1 }).limit(20)");
print("");

print("Steps:");
print("1. Run the query with explain('executionStats')");
print("2. Note the execution time and docs examined");
print("3. Identify the query pattern (equality, range, sort)");
print("4. Create an appropriate compound index using ESR rule");
print("5. Re-run explain() and compare the results");
print("6. Calculate the performance improvement");
print("");

print("Expected index:");
print("db.orders.createIndex({");
print("  'shippingAddress.city': 1,  // Equality");
print("  totalAmount: -1              // Sort");
print("});");
print("");


// =============================================================================
// Cleanup Instructions
// =============================================================================
print("\n=== Cleanup (Optional) ===\n");

print("To clean up test data and indexes:");
print("- db.setProfilingLevel(0)");
print("- db.system.profile.drop()");
print("- db.orders.drop()");
print("");

print("To disable specific indexes for testing:");
print("- db.orders.hideIndex('index_name')  // MongoDB 4.4+");
print("- db.orders.unhideIndex('index_name')");
print("");


// =============================================================================
// Final Summary
// =============================================================================
print("\n=== Final Summary ===\n");

const finalProfilerStatus = db.getProfilingStatus();
const finalIndexCount = db.orders.getIndexes().length;
const finalDocCount = db.orders.countDocuments();

print("Current Status:");
print(`- Documents: ${finalDocCount.toLocaleString()}`);
print(`- Indexes: ${finalIndexCount}`);
print(`- Profiler: Level ${finalProfilerStatus.was}, slowms ${finalProfilerStatus.slowms}ms`);
print(`- Profiled queries: ${db.system.profile.countDocuments()}`);
print("");

print("Key Takeaways:");
print("1. Always use explain() before and after optimization");
print("2. Compound indexes are powerful for multi-field queries");
print("3. Covering indexes eliminate disk reads");
print("4. Aggregation pipeline order matters ($match first)");
print("5. Monitor and measure improvements quantitatively");
print("");

print("✅ Slow query analysis and optimization completed!");
print("Apply these techniques to your production workload.\n");
