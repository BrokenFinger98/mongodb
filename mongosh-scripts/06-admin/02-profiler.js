/**
 * Profiler - Slow Query Detection and Analysis
 *
 * The Database Profiler logs query performance data into the system.profile collection.
 *
 * Profiler Levels:
 * - 0: Disabled (default)
 * - 1: Log slow operations only (threshold-based) - RECOMMENDED for production
 * - 2: Log all operations (use only in development)
 *
 * Learning objectives:
 * - Enable and configure profiler
 * - Query system.profile collection
 * - Identify and analyze slow queries
 * - Detect COLLSCAN patterns
 */

// Use test database
use("monitoring_demo");

// Clean up previous profiling data
db.setProfilingLevel(0);
db.system.profile.drop();


// =============================================================================
// Example 1: Check Current Profiling Status
// =============================================================================
print("=== Example 1: Check Profiling Status ===\n");

const initialStatus = db.getProfilingStatus();
print("Current Profiling Status:");
print("- Level:", initialStatus.was);
print("  (0 = off, 1 = slow ops only, 2 = all ops)");
print("- Slow threshold:", initialStatus.slowms, "ms");
if (initialStatus.sampleRate !== undefined) {
    print("- Sample rate:", initialStatus.sampleRate * 100, "%");
}
print("");


// =============================================================================
// Example 2: Enable Profiler (Level 1 - Slow Queries Only)
// =============================================================================
print("\n=== Example 2: Enable Profiler for Slow Queries ===\n");

// Enable profiler: log queries slower than 50ms
print("Enabling profiler: level 1, slowms 50");
db.setProfilingLevel(1, { slowms: 50 });

const newStatus = db.getProfilingStatus();
print("\nProfiler enabled:");
print("- Level:", newStatus.was);
print("- Slow threshold:", newStatus.slowms, "ms");
print("- All queries taking > 50ms will be logged to system.profile\n");


// =============================================================================
// Example 3: Generate Some Queries (Including Slow Ones)
// =============================================================================
print("\n=== Example 3: Generate Test Queries ===\n");

print("Running queries to generate profiling data...\n");

// Fast query (with index)
print("1. Fast query (with index):");
db.orders.find({ status: "completed" }).limit(5).toArray();
print("   Query executed with index\n");

// Slow query (without index - COLLSCAN)
print("2. Slow query (without index - COLLSCAN):");
db.orders.find({ orderId: { $regex: /^ORD-.*5$/ } }).toArray();
print("   Query executed with regex (slow)\n");

// Complex aggregation
print("3. Complex aggregation:");
db.orders.aggregate([
    { $match: { totalAmount: { $gte: 30000 } } },
    { $group: {
        _id: "$status",
        avgAmount: { $avg: "$totalAmount" },
        count: { $sum: 1 }
    }},
    { $sort: { avgAmount: -1 } }
]).toArray();
print("   Aggregation executed\n");

// Another slow query
print("4. Another slow query (sorting without index):");
db.orders.find({ totalAmount: { $gte: 50000 } })
    .sort({ orderDate: -1 })
    .limit(10)
    .toArray();
print("   Query executed with sort\n");

// Wait a moment for profiler to write
sleep(100);


// =============================================================================
// Example 4: Query system.profile Collection
// =============================================================================
print("\n=== Example 4: Query system.profile Collection ===\n");

// Count profiled operations
const profileCount = db.system.profile.countDocuments();
print(`Total profiled operations: ${profileCount}\n`);

if (profileCount > 0) {
    // Show recent slow queries
    print("Recent slow queries (top 5):");
    const recentQueries = db.system.profile.find()
        .sort({ ts: -1 })
        .limit(5);

    let queryNum = 1;
    recentQueries.forEach(doc => {
        print(`\n${queryNum}. Operation: ${doc.op}`);
        print(`   Namespace: ${doc.ns}`);
        print(`   Duration: ${doc.millis} ms`);
        print(`   Timestamp: ${doc.ts}`);
        if (doc.planSummary) {
            print(`   Plan: ${doc.planSummary}`);
        }
        if (doc.command) {
            if (doc.command.find) {
                print(`   Filter: ${JSON.stringify(doc.command.filter || {})}`);
            }
        }
        print(`   Docs Examined: ${doc.docsExamined || 0}`);
        print(`   Docs Returned: ${doc.nreturned || 0}`);
        queryNum++;
    });
    print("");
}


// =============================================================================
// Example 5: Find Queries Slower Than Threshold
// =============================================================================
print("\n=== Example 5: Find Queries Slower Than 100ms ===\n");

const slowQueries = db.system.profile.find({
    millis: { $gte: 100 }
}).sort({ millis: -1 }).toArray();

if (slowQueries.length > 0) {
    print(`Found ${slowQueries.length} queries slower than 100ms:\n`);

    slowQueries.forEach((query, index) => {
        print(`${index + 1}. ${query.ns} - ${query.millis}ms`);
        print(`   Operation: ${query.op}`);
        print(`   Plan: ${query.planSummary || "N/A"}`);
        print(`   Selectivity: ${query.nreturned || 0} / ${query.docsExamined || 0}`);
        print("");
    });
} else {
    print("No queries slower than 100ms found.");
    print("(This is good! All queries are performing well)\n");
}


// =============================================================================
// Example 6: Find COLLSCAN Operations
// =============================================================================
print("\n=== Example 6: Detect COLLSCAN (Full Collection Scans) ===\n");

const collscans = db.system.profile.find({
    "execStats.stage": "COLLSCAN"
}).toArray();

// Also check planSummary field
const collscansByPlan = db.system.profile.find({
    planSummary: "COLLSCAN"
}).sort({ millis: -1 }).toArray();

const totalCollscans = collscans.length + collscansByPlan.length;

if (totalCollscans > 0) {
    print(`⚠️  Found ${totalCollscans} COLLSCAN operations (need optimization):\n`);

    collscansByPlan.forEach((query, index) => {
        print(`${index + 1}. ${query.ns} - ${query.millis}ms`);
        print(`   Operation: ${query.op}`);
        if (query.command?.filter) {
            print(`   Filter: ${JSON.stringify(query.command.filter)}`);
        }
        print(`   Docs Examined: ${query.docsExamined || 0}`);
        print(`   Docs Returned: ${query.nreturned || 0}`);
        print(`   ⚡ Recommendation: Create index on filter fields`);
        print("");
    });
} else {
    print("✅ No COLLSCAN operations found. All queries are using indexes.\n");
}


// =============================================================================
// Example 7: Aggregation Analysis - Top Slowest Operations
// =============================================================================
print("\n=== Example 7: Top 10 Slowest Operations ===\n");

const topSlow = db.system.profile.aggregate([
    { $match: { op: { $in: ["query", "command"] } } },
    { $sort: { millis: -1 } },
    { $limit: 10 },
    { $project: {
        ns: 1,
        op: 1,
        millis: 1,
        docsExamined: 1,
        nreturned: 1,
        planSummary: 1,
        ts: 1
    }}
]).toArray();

if (topSlow.length > 0) {
    topSlow.forEach((query, index) => {
        print(`${index + 1}. ${query.ns}`);
        print(`   Duration: ${query.millis}ms`);
        print(`   Plan: ${query.planSummary || "N/A"}`);
        print(`   Examined/Returned: ${query.docsExamined || 0} / ${query.nreturned || 0}`);
        print(`   Time: ${query.ts}`);
        print("");
    });
} else {
    print("No operations logged yet.\n");
}


// =============================================================================
// Example 8: Collection-wise Performance Analysis
// =============================================================================
print("\n=== Example 8: Average Query Time by Collection ===\n");

const collectionStats = db.system.profile.aggregate([
    { $match: { op: "query" } },
    { $group: {
        _id: "$ns",
        avgMillis: { $avg: "$millis" },
        maxMillis: { $max: "$millis" },
        minMillis: { $min: "$millis" },
        queryCount: { $sum: 1 }
    }},
    { $sort: { avgMillis: -1 } }
]).toArray();

if (collectionStats.length > 0) {
    print("Collection Performance Summary:");
    collectionStats.forEach(stat => {
        print(`\n${stat._id}`);
        print(`  Avg: ${stat.avgMillis.toFixed(2)}ms`);
        print(`  Max: ${stat.maxMillis}ms`);
        print(`  Min: ${stat.minMillis}ms`);
        print(`  Total queries: ${stat.queryCount}`);
    });
    print("");
} else {
    print("No query operations logged yet.\n");
}


// =============================================================================
// Example 9: Plan Summary Distribution
// =============================================================================
print("\n=== Example 9: Query Plan Distribution ===\n");

const planDistribution = db.system.profile.aggregate([
    { $match: { planSummary: { $exists: true } } },
    { $group: {
        _id: "$planSummary",
        count: { $sum: 1 },
        avgMillis: { $avg: "$millis" }
    }},
    { $sort: { count: -1 } }
]).toArray();

if (planDistribution.length > 0) {
    print("Plan Type Distribution:");
    planDistribution.forEach(plan => {
        print(`\n${plan._id}`);
        print(`  Count: ${plan.count}`);
        print(`  Avg Duration: ${plan.avgMillis.toFixed(2)}ms`);

        if (plan._id === "COLLSCAN") {
            print(`  ⚠️  HIGH PRIORITY: Needs index optimization`);
        } else if (plan._id.includes("IXSCAN")) {
            print(`  ✅ Good: Using index`);
        }
    });
    print("");
} else {
    print("No plan summary data available.\n");
}


// =============================================================================
// Example 10: Sample Rate Configuration
// =============================================================================
print("\n=== Example 10: Sample Rate Configuration ===\n");

print("Profiler can sample operations to reduce overhead:");
print("\nExample: Log 50% of slow queries (>50ms)");
print("db.setProfilingLevel(1, { slowms: 50, sampleRate: 0.5 });\n");

print("This is useful when:");
print("- High query volume");
print("- system.profile collection grows too large");
print("- You only need a representative sample\n");


// =============================================================================
// Example 11: Manage system.profile Collection Size
// =============================================================================
print("\n=== Example 11: Manage system.profile Size ===\n");

const profileStats = db.system.profile.stats();
print("system.profile Collection Statistics:");
print(`- Count: ${profileStats.count} documents`);
print(`- Size: ${(profileStats.size / 1024).toFixed(2)} KB`);
print(`- Capped: ${profileStats.capped}`);

if (profileStats.capped && profileStats.maxSize) {
    print(`- Max Size: ${(profileStats.maxSize / 1024 / 1024).toFixed(2)} MB`);
}

print("\nTo resize system.profile (requires recreation):");
print("1. db.setProfilingLevel(0)");
print("2. db.system.profile.drop()");
print("3. db.createCollection('system.profile', { capped: true, size: 10485760 })  // 10MB");
print("4. db.setProfilingLevel(1, { slowms: 100 })\n");


// =============================================================================
// Example 12: Disable Profiler
// =============================================================================
print("\n=== Example 12: Disable Profiler ===\n");

print("To disable profiler (recommended after analysis):");
print("db.setProfilingLevel(0);\n");

print("Note: system.profile data persists even after disabling.");
print("Clear it manually if needed: db.system.profile.drop()\n");


// =============================================================================
// Practice Exercise
// =============================================================================
print("\n=== Practice Exercise ===\n");

print("TODO: Analyze your application's slow queries\n");

print("Steps:");
print("1. Enable profiler with appropriate threshold");
print("   db.setProfilingLevel(1, { slowms: 100 });");
print("");
print("2. Run your application workload");
print("");
print("3. Find top 10 slowest queries");
print("   db.system.profile.find().sort({ millis: -1 }).limit(10);");
print("");
print("4. Identify COLLSCAN operations");
print("   db.system.profile.find({ planSummary: 'COLLSCAN' });");
print("");
print("5. Create indexes for slow queries");
print("");
print("6. Re-run queries and verify improvement with explain()");
print("");
print("7. Disable profiler when done");
print("   db.setProfilingLevel(0);");
print("");


// =============================================================================
// Best Practices
// =============================================================================
print("\n=== Best Practices ===\n");

print("1. Production Environment:");
print("   - Use level 1 (slow queries only)");
print("   - Set slowms to 100-200ms");
print("   - Use sampleRate < 1.0 for high-traffic systems");
print("");

print("2. Development Environment:");
print("   - Level 2 is acceptable for debugging");
print("   - Lower slowms (e.g., 50ms) for fine-tuning");
print("");

print("3. Monitoring:");
print("   - Regularly review system.profile");
print("   - Automate slow query alerts");
print("   - Track trends over time");
print("");

print("4. Cleanup:");
print("   - Limit system.profile size (capped collection)");
print("   - Archive old profiling data if needed");
print("   - Disable profiler when not actively monitoring");
print("");


// =============================================================================
// Summary
// =============================================================================
print("\n=== Summary ===\n");

const finalStatus = db.getProfilingStatus();
print("Current profiler configuration:");
print(`- Level: ${finalStatus.was}`);
print(`- Slow threshold: ${finalStatus.slowms}ms`);
print(`- Profiled operations: ${db.system.profile.countDocuments()}`);
print("");

print("Key commands:");
print("- db.setProfilingLevel(1, { slowms: 100 })  // Enable");
print("- db.getProfilingStatus()                   // Check status");
print("- db.system.profile.find().sort({ millis: -1 })  // View slow queries");
print("- db.setProfilingLevel(0)                   // Disable");
print("");

print("✅ Profiler setup completed!");
print("Monitor your queries and optimize the slow ones.\n");
