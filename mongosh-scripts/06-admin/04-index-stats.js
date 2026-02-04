/**
 * Index Statistics and Optimization
 *
 * This script demonstrates how to:
 * - Analyze index usage with $indexStats
 * - Detect unused indexes
 * - Calculate index efficiency
 * - Identify redundant indexes
 * - Optimize index strategy
 *
 * Learning objectives:
 * - Monitor index usage patterns
 * - Find and remove unused indexes
 * - Understand index overhead
 * - Implement index optimization strategies
 */

// Use test database
use("monitoring_demo");


// =============================================================================
// Example 1: View All Indexes
// =============================================================================
print("=== Example 1: List All Indexes ===\n");

print("Indexes on 'orders' collection:");
const indexes = db.orders.getIndexes();

indexes.forEach((idx, index) => {
    print(`\n${index + 1}. ${idx.name}`);
    print(`   Key: ${JSON.stringify(idx.key)}`);
    print(`   Unique: ${idx.unique || false}`);
    print(`   Sparse: ${idx.sparse || false}`);
    if (idx.expireAfterSeconds !== undefined) {
        print(`   TTL: ${idx.expireAfterSeconds} seconds`);
    }
});
print("");


// =============================================================================
// Example 2: $indexStats Aggregation
// =============================================================================
print("\n=== Example 2: Index Usage Statistics ($indexStats) ===\n");

print("Getting index usage statistics...\n");

const indexStats = db.orders.aggregate([
    { $indexStats: {} }
]).toArray();

print("Index Usage Report:");
indexStats.forEach((stat, index) => {
    print(`\n${index + 1}. ${stat.name}`);
    print(`   Key: ${JSON.stringify(stat.key)}`);
    print(`   Host: ${stat.host}`);
    print(`   Accesses:`);
    print(`     - Operations: ${stat.accesses.ops.toLocaleString()}`);
    print(`     - Since: ${stat.accesses.since}`);

    // Calculate usage rate
    if (stat.accesses.ops === 0) {
        print(`   ⚠️  UNUSED - Consider removing`);
    } else if (stat.accesses.ops < 100) {
        print(`   ⚡ LOW USAGE - Review necessity`);
    } else {
        print(`   ✅ ACTIVE - Keep this index`);
    }
});
print("");


// =============================================================================
// Example 3: Find Unused Indexes
// =============================================================================
print("\n=== Example 3: Detect Unused Indexes ===\n");

const unusedIndexes = db.orders.aggregate([
    { $indexStats: {} },
    { $match: {
        "accesses.ops": 0,
        "name": { $ne: "_id_" }  // Exclude _id index
    }},
    { $project: {
        name: 1,
        key: 1,
        "accesses.ops": 1,
        "accesses.since": 1
    }}
]).toArray();

if (unusedIndexes.length > 0) {
    print(`⚠️  Found ${unusedIndexes.length} unused index(es):\n`);

    unusedIndexes.forEach((idx, index) => {
        print(`${index + 1}. ${idx.name}`);
        print(`   Key: ${JSON.stringify(idx.key)}`);
        print(`   Last checked since: ${idx.accesses.since}`);
        print(`   Recommendation: Consider removing with:`);
        print(`   db.orders.dropIndex("${idx.name}")`);
        print("");
    });
} else {
    print("✅ All indexes are being used.\n");
}


// =============================================================================
// Example 4: Index Size Analysis
// =============================================================================
print("\n=== Example 4: Index Size Analysis ===\n");

const collStats = db.orders.stats();

print("Collection Statistics:");
print(`- Total documents: ${collStats.count.toLocaleString()}`);
print(`- Data size: ${(collStats.size / 1024 / 1024).toFixed(2)} MB`);
print(`- Storage size: ${(collStats.storageSize / 1024 / 1024).toFixed(2)} MB`);
print(`- Total index size: ${(collStats.totalIndexSize / 1024 / 1024).toFixed(2)} MB`);
print(`- Number of indexes: ${collStats.nindexes}`);
print("");

print("Individual Index Sizes:");
const indexSizes = collStats.indexSizes;

// Sort by size
const sortedIndexes = Object.entries(indexSizes)
    .sort((a, b) => b[1] - a[1]);

sortedIndexes.forEach(([name, size], index) => {
    const sizeMB = (size / 1024 / 1024).toFixed(2);
    const percentage = (size / collStats.totalIndexSize * 100).toFixed(1);

    print(`${index + 1}. ${name}`);
    print(`   Size: ${sizeMB} MB (${percentage}%)`);
});
print("");

// Index overhead calculation
const dataToIndexRatio = (collStats.totalIndexSize / collStats.size * 100).toFixed(1);
print(`Index overhead: ${dataToIndexRatio}% of data size`);

if (dataToIndexRatio > 50) {
    print("⚠️  High index overhead (>50% of data size)");
    print("   Consider removing unused or redundant indexes");
} else {
    print("✅ Index overhead is reasonable");
}
print("");


// =============================================================================
// Example 5: Identify Redundant Indexes
// =============================================================================
print("\n=== Example 5: Detect Redundant Indexes ===\n");

print("Redundant index patterns:\n");

print("Example 1: Single-field index when compound index exists");
print("  - Index A: { status: 1 }");
print("  - Index B: { status: 1, orderDate: -1 }");
print("  → Index A is redundant (Index B covers it)\n");

print("Example 2: Same fields, different order (for equality)");
print("  - Index A: { status: 1, customerId: 1 }");
print("  - Index B: { customerId: 1, status: 1 }");
print("  → May be redundant depending on query patterns\n");

// Check current indexes for redundancy
print("Checking 'orders' collection for potential redundancy:\n");

const currentIndexes = db.orders.getIndexes();
const indexKeys = currentIndexes.map(idx => ({
    name: idx.name,
    key: idx.key,
    fields: Object.keys(idx.key)
}));

// Simple redundancy check: single field vs compound with same prefix
for (let i = 0; i < indexKeys.length; i++) {
    for (let j = i + 1; j < indexKeys.length; j++) {
        const idx1 = indexKeys[i];
        const idx2 = indexKeys[j];

        // Check if one is a prefix of the other
        if (idx1.fields.length === 1 && idx2.fields.length > 1) {
            if (idx2.fields[0] === idx1.fields[0]) {
                print(`⚠️  Potential redundancy detected:`);
                print(`   Index "${idx1.name}": ${JSON.stringify(idx1.key)}`);
                print(`   Index "${idx2.name}": ${JSON.stringify(idx2.key)}`);
                print(`   → "${idx1.name}" may be redundant if equality queries dominate\n`);
            }
        } else if (idx2.fields.length === 1 && idx1.fields.length > 1) {
            if (idx1.fields[0] === idx2.fields[0]) {
                print(`⚠️  Potential redundancy detected:`);
                print(`   Index "${idx2.name}": ${JSON.stringify(idx2.key)}`);
                print(`   Index "${idx1.name}": ${JSON.stringify(idx1.key)}`);
                print(`   → "${idx2.name}" may be redundant if equality queries dominate\n`);
            }
        }
    }
}


// =============================================================================
// Example 6: Index Usage Efficiency
// =============================================================================
print("\n=== Example 6: Index Usage Efficiency ===\n");

print("Analyzing index efficiency (usage vs size)...\n");

const statsWithSize = db.orders.aggregate([
    { $indexStats: {} }
]).toArray();

print("Index Efficiency Report:");
print("(Higher score = more efficient)\n");

statsWithSize.forEach((stat, index) => {
    const sizeBytes = indexSizes[stat.name] || 0;
    const sizeMB = (sizeBytes / 1024 / 1024).toFixed(2);
    const usage = stat.accesses.ops;

    // Calculate efficiency score (usage per MB)
    const efficiencyScore = sizeBytes > 0 ? (usage / (sizeBytes / 1024 / 1024)).toFixed(2) : 0;

    print(`${index + 1}. ${stat.name}`);
    print(`   Size: ${sizeMB} MB`);
    print(`   Usage: ${usage.toLocaleString()} operations`);
    print(`   Efficiency score: ${efficiencyScore} ops/MB`);

    if (usage === 0 && stat.name !== "_id_") {
        print(`   ⚠️  UNUSED - Remove to save ${sizeMB} MB`);
    } else if (efficiencyScore < 100 && usage > 0) {
        print(`   ⚡ LOW EFFICIENCY - Consider if this index is necessary`);
    } else if (usage > 0) {
        print(`   ✅ EFFICIENT`);
    }
    print("");
});


// =============================================================================
// Example 7: Create Test Indexes for Demonstration
// =============================================================================
print("\n=== Example 7: Demonstrating Index Usage Tracking ===\n");

// Create a test index
print("Creating a test index: { customerId: 1, orderDate: -1 }...");
db.orders.createIndex({ customerId: 1, orderDate: -1 }, { name: "test_customer_date" });

print("\nRunning queries to generate usage...");

// Use the index
for (let i = 1; i <= 50; i++) {
    db.orders.find({ customerId: `CUST-${i}` }).sort({ orderDate: -1 }).limit(5).toArray();
}

print("Executed 50 queries using the new index\n");

// Wait for stats to update
sleep(1000);

// Check usage
const newIndexStats = db.orders.aggregate([
    { $indexStats: {} },
    { $match: { name: "test_customer_date" } }
]).toArray();

if (newIndexStats.length > 0) {
    print("New index statistics:");
    print(`- Name: ${newIndexStats[0].name}`);
    print(`- Operations: ${newIndexStats[0].accesses.ops}`);
    print(`- Since: ${newIndexStats[0].accesses.since}`);
    print("");
}


// =============================================================================
// Example 8: Index Maintenance Recommendations
// =============================================================================
print("\n=== Example 8: Index Maintenance Recommendations ===\n");

function analyzeIndexHealth() {
    const stats = db.orders.aggregate([{ $indexStats: {} }]).toArray();
    const sizes = db.orders.stats().indexSizes;

    const recommendations = [];

    stats.forEach(stat => {
        const size = sizes[stat.name] || 0;
        const sizeMB = (size / 1024 / 1024).toFixed(2);
        const usage = stat.accesses.ops;

        if (usage === 0 && stat.name !== "_id_") {
            recommendations.push({
                priority: "HIGH",
                index: stat.name,
                issue: "Unused index",
                action: `Drop index to save ${sizeMB} MB`,
                command: `db.orders.dropIndex("${stat.name}")`
            });
        } else if (usage < 10 && usage > 0 && stat.name !== "_id_") {
            recommendations.push({
                priority: "MEDIUM",
                index: stat.name,
                issue: "Very low usage",
                action: "Review if index is still needed",
                command: `db.orders.dropIndex("${stat.name}")`
            });
        } else if (size > 50 * 1024 * 1024 && usage < 1000) {  // >50MB and <1000 uses
            recommendations.push({
                priority: "MEDIUM",
                index: stat.name,
                issue: "Large size with low usage",
                action: "Consider dropping if query pattern changed",
                command: `db.orders.dropIndex("${stat.name}")`
            });
        }
    });

    return recommendations;
}

const recommendations = analyzeIndexHealth();

if (recommendations.length > 0) {
    print(`Found ${recommendations.length} optimization opportunity(ies):\n`);

    recommendations.forEach((rec, index) => {
        print(`${index + 1}. [${rec.priority}] ${rec.index}`);
        print(`   Issue: ${rec.issue}`);
        print(`   Action: ${rec.action}`);
        print(`   Command: ${rec.command}`);
        print("");
    });
} else {
    print("✅ No index optimization opportunities found.\n");
}


// =============================================================================
// Example 9: Index Reset Statistics (MongoDB restart)
// =============================================================================
print("\n=== Example 9: Understanding Index Statistics Reset ===\n");

print("Important: $indexStats counters reset when:");
print("1. MongoDB server restarts");
print("2. Collection is dropped and recreated");
print("3. Index is rebuilt");
print("");

print("Best practices:");
print("- Monitor index usage over a full business cycle (7-30 days)");
print("- Export stats regularly for historical analysis");
print("- Don't make decisions based on short sampling periods");
print("");


// =============================================================================
// Example 10: Export Index Stats for Monitoring
// =============================================================================
print("\n=== Example 10: Export Index Stats (JSON format) ===\n");

function exportIndexStats(collectionName) {
    const stats = db[collectionName].aggregate([
        { $indexStats: {} },
        { $project: {
            _id: 0,
            name: 1,
            key: 1,
            host: 1,
            accesses: 1
        }}
    ]).toArray();

    return {
        timestamp: new Date().toISOString(),
        collection: collectionName,
        indexes: stats
    };
}

const exportData = exportIndexStats("orders");

print("Exported stats (JSON):");
print(JSON.stringify(exportData, null, 2));
print("");

print("You can save this output and compare over time to detect trends.\n");


// =============================================================================
// Practice Exercise
// =============================================================================
print("\n=== Practice Exercise ===\n");

print("TODO: Implement index optimization workflow\n");

print("Steps:");
print("1. Generate index usage report for all collections");
print("   collections.forEach(c => db[c].aggregate([{ $indexStats: {} }]))");
print("");
print("2. Identify unused indexes (ops = 0)");
print("");
print("3. Calculate index overhead (totalIndexSize / dataSize)");
print("");
print("4. Find redundant indexes (prefix matching)");
print("");
print("5. Test dropping unused indexes in staging environment");
print("");
print("6. Monitor query performance after removal");
print("");
print("7. Apply changes to production during maintenance window");
print("");


// =============================================================================
// Best Practices
// =============================================================================
print("\n=== Best Practices ===\n");

print("1. Regular Index Audits:");
print("   - Review index usage monthly");
print("   - Remove unused indexes");
print("   - Check for redundancy");
print("");

print("2. Index Creation:");
print("   - Create indexes based on query patterns");
print("   - Use explain() to verify index usage");
print("   - Consider ESR rule (Equality, Sort, Range)");
print("");

print("3. Index Maintenance:");
print("   - Monitor index sizes");
print("   - Track growth over time");
print("   - Rebuild fragmented indexes if needed");
print("");

print("4. Performance Impact:");
print("   - Each index slows down writes");
print("   - Indexes consume memory and disk space");
print("   - Balance read performance vs write performance");
print("");

print("5. Testing:");
print("   - Test index changes in staging first");
print("   - Use background: true for large collections");
print("   - Monitor during index creation");
print("");


// =============================================================================
// Summary
// =============================================================================
print("\n=== Summary ===\n");

print("Key Commands:");
print("- db.collection.getIndexes()               // List all indexes");
print("- db.collection.aggregate([{$indexStats:{}}])  // Usage statistics");
print("- db.collection.stats().indexSizes         // Index sizes");
print("- db.collection.dropIndex('name')          // Remove index");
print("");

print("Optimization Workflow:");
print("1. Identify unused indexes → Drop them");
print("2. Find redundant indexes → Keep the most useful one");
print("3. Check index sizes → Remove oversized unused ones");
print("4. Monitor query patterns → Create missing indexes");
print("5. Verify with explain() → Ensure indexes are used");
print("");

const finalStats = db.orders.aggregate([{ $indexStats: {} }]).toArray();
print(`Current status: ${finalStats.length} indexes on 'orders' collection`);

const totalOps = finalStats.reduce((sum, stat) => sum + stat.accesses.ops, 0);
print(`Total index operations: ${totalOps.toLocaleString()}`);
print("");

print("✅ Index statistics analysis completed!");
print("Use this data to optimize your index strategy.\n");
