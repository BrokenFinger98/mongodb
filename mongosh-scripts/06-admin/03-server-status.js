/**
 * serverStatus() - MongoDB Server Metrics Analysis
 *
 * The serverStatus command returns a comprehensive set of server metrics including:
 * - Connection statistics
 * - Operation counters
 * - Memory usage
 * - Network traffic
 * - WiredTiger storage engine metrics
 * - Replication status (if applicable)
 *
 * Learning objectives:
 * - Understand key server metrics
 * - Monitor connection pool usage
 * - Track operation rates (TPS)
 * - Analyze memory and cache utilization
 */

// Use test database
use("monitoring_demo");


// =============================================================================
// Example 1: Get Full Server Status
// =============================================================================
print("=== Example 1: Full Server Status ===\n");

print("Getting server status...");
const fullStatus = db.serverStatus();

print("\nServer Information:");
print("- Host:", fullStatus.host);
print("- Version:", fullStatus.version);
print("- Process:", fullStatus.process);
print("- Uptime:", fullStatus.uptime, "seconds");
print("- Uptime (days):", (fullStatus.uptime / 86400).toFixed(2));
print("");


// =============================================================================
// Example 2: Connection Statistics
// =============================================================================
print("\n=== Example 2: Connection Statistics ===\n");

const connections = fullStatus.connections;

print("Connection Pool Status:");
print("- Current connections:", connections.current);
print("- Available connections:", connections.available);
print("- Total created (lifetime):", connections.totalCreated);
print("");

// Calculate connection usage percentage
const totalCapacity = connections.current + connections.available;
const usagePercent = (connections.current / totalCapacity * 100).toFixed(2);

print("Connection Pool Analysis:");
print(`- Total capacity: ${totalCapacity}`);
print(`- Usage: ${usagePercent}%`);

if (usagePercent > 80) {
    print("  ⚠️  WARNING: Connection pool usage is high (>80%)");
    print("  Consider increasing maxPoolSize or investigating connection leaks");
} else if (usagePercent > 50) {
    print("  ⚡ NOTICE: Moderate connection pool usage (50-80%)");
    print("  Monitor during peak hours");
} else {
    print("  ✅ Connection pool usage is healthy (<50%)");
}
print("");


// =============================================================================
// Example 3: Operation Counters (TPS)
// =============================================================================
print("\n=== Example 3: Operation Counters ===\n");

const opcounters = fullStatus.opcounters;

print("Operation Counters (Lifetime):");
print("- insert:", opcounters.insert.toLocaleString());
print("- query:", opcounters.query.toLocaleString());
print("- update:", opcounters.update.toLocaleString());
print("- delete:", opcounters.delete.toLocaleString());
print("- getmore:", opcounters.getmore.toLocaleString());
print("- command:", opcounters.command.toLocaleString());
print("");

print("To calculate TPS (Transactions Per Second):");
print("1. Record opcounters now");
print("2. Wait 10 seconds");
print("3. Record opcounters again");
print("4. Calculate delta / 10");
print("");

// Demonstrate TPS calculation
print("Calculating TPS (10 second sample)...");
const before = db.serverStatus().opcounters;
const beforeTime = new Date();

// Generate some operations
for (let i = 0; i < 100; i++) {
    db.orders.find({ status: "completed" }).limit(1).toArray();
}

sleep(10000);  // Wait 10 seconds

const after = db.serverStatus().opcounters;
const afterTime = new Date();
const elapsedSeconds = (afterTime - beforeTime) / 1000;

print("\nTPS Calculation Results:");
print(`- Query TPS: ${((after.query - before.query) / elapsedSeconds).toFixed(2)}`);
print(`- Insert TPS: ${((after.insert - before.insert) / elapsedSeconds).toFixed(2)}`);
print(`- Update TPS: ${((after.update - before.update) / elapsedSeconds).toFixed(2)}`);
print(`- Delete TPS: ${((after.delete - before.delete) / elapsedSeconds).toFixed(2)}`);
print(`- Command TPS: ${((after.command - before.command) / elapsedSeconds).toFixed(2)}`);
print("");


// =============================================================================
// Example 4: Memory Statistics
// =============================================================================
print("\n=== Example 4: Memory Statistics ===\n");

const mem = fullStatus.mem;

print("Memory Usage:");
print("- Bits:", mem.bits, "bit");
print("- Resident memory:", mem.resident, "MB");
print("- Virtual memory:", mem.virtual, "MB");
print("");

if (mem.resident > 8192) {  // 8GB
    print("⚠️  High memory usage detected");
    print("Consider:");
    print("  - Reviewing index sizes");
    print("  - Checking for memory leaks");
    print("  - Scaling vertically (more RAM)");
} else {
    print("✅ Memory usage is within normal range");
}
print("");


// =============================================================================
// Example 5: WiredTiger Cache Statistics
// =============================================================================
print("\n=== Example 5: WiredTiger Cache Statistics ===\n");

const wtCache = fullStatus.wiredTiger?.cache;

if (wtCache) {
    const bytesInCache = wtCache["bytes currently in the cache"];
    const maxBytes = wtCache["maximum bytes configured"];
    const cacheUsagePercent = (bytesInCache / maxBytes * 100).toFixed(2);

    print("WiredTiger Cache:");
    print(`- Current size: ${(bytesInCache / 1024 / 1024).toFixed(2)} MB`);
    print(`- Max size: ${(maxBytes / 1024 / 1024).toFixed(2)} MB`);
    print(`- Usage: ${cacheUsagePercent}%`);
    print("");

    // Cache activity
    const pagesRead = wtCache["pages read into cache"];
    const pagesWritten = wtCache["pages written from cache"];
    const evictions = wtCache["pages evicted by application threads"] || 0;

    print("Cache Activity:");
    print(`- Pages read: ${pagesRead.toLocaleString()}`);
    print(`- Pages written: ${pagesWritten.toLocaleString()}`);
    print(`- Pages evicted: ${evictions.toLocaleString()}`);
    print("");

    if (cacheUsagePercent > 95) {
        print("⚠️  Cache is nearly full (>95%)");
        print("Consider increasing WiredTiger cache size:");
        print("  --wiredTigerCacheSizeGB=<size>");
    } else if (evictions > 1000) {
        print("⚡ High eviction rate detected");
        print("This may indicate cache pressure");
    } else {
        print("✅ Cache is healthy");
    }
    print("");
} else {
    print("WiredTiger cache statistics not available\n");
}


// =============================================================================
// Example 6: Network Statistics
// =============================================================================
print("\n=== Example 6: Network Statistics ===\n");

const network = fullStatus.network;

print("Network Traffic (Lifetime):");
print(`- Bytes in: ${(network.bytesIn / 1024 / 1024).toFixed(2)} MB`);
print(`- Bytes out: ${(network.bytesOut / 1024 / 1024).toFixed(2)} MB`);
print(`- Total requests: ${network.numRequests.toLocaleString()}`);
print("");

// Calculate average request size
const avgRequestSize = network.bytesIn / network.numRequests;
const avgResponseSize = network.bytesOut / network.numRequests;

print("Average Traffic per Request:");
print(`- Inbound: ${avgRequestSize.toFixed(2)} bytes`);
print(`- Outbound: ${avgResponseSize.toFixed(2)} bytes`);
print("");


// =============================================================================
// Example 7: Asserts and Warnings
// =============================================================================
print("\n=== Example 7: Server Asserts ===\n");

const asserts = fullStatus.asserts;

print("Assert Counters (should be near zero):");
print("- regular:", asserts.regular);
print("- warning:", asserts.warning);
print("- msg:", asserts.msg);
print("- user:", asserts.user);
print("- rollovers:", asserts.rollovers);
print("");

if (asserts.regular > 0 || asserts.warning > 0) {
    print("⚠️  Server asserts detected!");
    print("Check logs for details: db.adminCommand({ getLog: 'global' })");
} else {
    print("✅ No asserts detected");
}
print("");


// =============================================================================
// Example 8: Extra Info (Page Faults)
// =============================================================================
print("\n=== Example 8: Extra Info - Page Faults ===\n");

const extraInfo = fullStatus.extra_info;

if (extraInfo && extraInfo.page_faults !== undefined) {
    print("Page Faults (Lifetime):", extraInfo.page_faults.toLocaleString());
    print("");
    print("High page faults indicate:");
    print("- Working set > available RAM");
    print("- Frequent disk I/O");
    print("- Performance degradation");
    print("");
} else {
    print("Page fault information not available on this platform\n");
}


// =============================================================================
// Example 9: Custom Monitoring Function
// =============================================================================
print("\n=== Example 9: Custom Monitoring Function ===\n");

function printServerHealth() {
    const status = db.serverStatus();
    const conn = status.connections;
    const ops = status.opcounters;
    const mem = status.mem;

    print("===== Server Health Report =====");
    print(`Time: ${new Date().toISOString()}`);
    print("");
    print("Connections:");
    print(`  ${conn.current} / ${conn.current + conn.available} (${(conn.current / (conn.current + conn.available) * 100).toFixed(1)}%)`);
    print("");
    print("Operations (Total):");
    print(`  Query: ${ops.query.toLocaleString()}`);
    print(`  Insert: ${ops.insert.toLocaleString()}`);
    print(`  Update: ${ops.update.toLocaleString()}`);
    print("");
    print("Memory:");
    print(`  Resident: ${mem.resident} MB`);
    print(`  Virtual: ${mem.virtual} MB`);
    print("================================");
    print("");
}

print("Example: Continuous monitoring function");
print("Usage: printServerHealth();\n");

printServerHealth();


// =============================================================================
// Example 10: Periodic Monitoring Script
// =============================================================================
print("\n=== Example 10: Periodic Monitoring (30 seconds) ===\n");

function monitorServer(durationSeconds, intervalSeconds) {
    const iterations = Math.floor(durationSeconds / intervalSeconds);

    print(`Monitoring for ${durationSeconds} seconds (every ${intervalSeconds}s)...\n`);

    for (let i = 0; i < iterations; i++) {
        const status = db.serverStatus();
        const conn = status.connections;
        const ops = status.opcounters;

        print(`[${new Date().toLocaleTimeString()}] Conn: ${conn.current}, Ops: Q=${ops.query} I=${ops.insert} U=${ops.update}`);

        if (i < iterations - 1) {
            sleep(intervalSeconds * 1000);
        }
    }

    print("\nMonitoring completed.\n");
}

print("Example function: monitorServer(durationSeconds, intervalSeconds)");
print("Usage: monitorServer(30, 5);  // Monitor for 30 seconds, every 5 seconds\n");

// Uncomment to run
// monitorServer(30, 5);


// =============================================================================
// Example 11: Storage Statistics
// =============================================================================
print("\n=== Example 11: Storage Statistics ===\n");

const storageEngine = fullStatus.storageEngine;

if (storageEngine) {
    print("Storage Engine:");
    print(`- Name: ${storageEngine.name}`);
    print("");
}

// Get database stats
const dbStats = db.stats();

print("Database Statistics:");
print(`- Database: ${dbStats.db}`);
print(`- Collections: ${dbStats.collections}`);
print(`- Views: ${dbStats.views}`);
print(`- Indexes: ${dbStats.indexes}`);
print(`- Data size: ${(dbStats.dataSize / 1024 / 1024).toFixed(2)} MB`);
print(`- Storage size: ${(dbStats.storageSize / 1024 / 1024).toFixed(2)} MB`);
print(`- Index size: ${(dbStats.indexSize / 1024 / 1024).toFixed(2)} MB`);
print(`- Total size: ${(dbStats.totalSize / 1024 / 1024).toFixed(2)} MB`);
print("");


// =============================================================================
// Example 12: Replication Status (if applicable)
// =============================================================================
print("\n=== Example 12: Replication Status ===\n");

const repl = fullStatus.repl;

if (repl) {
    print("Replication Status:");
    print(`- Set name: ${repl.setName || "N/A"}`);
    print(`- Is master: ${repl.ismaster || repl.isWritablePrimary || false}`);
    print(`- Is secondary: ${repl.secondary || false}`);

    if (repl.hosts) {
        print(`- Hosts: ${repl.hosts.join(", ")}`);
    }
    if (repl.primary) {
        print(`- Primary: ${repl.primary}`);
    }
    print("");
} else {
    print("Not running in replica set mode (standalone instance)\n");
}


// =============================================================================
// Practice Exercise
// =============================================================================
print("\n=== Practice Exercise ===\n");

print("TODO: Create a monitoring dashboard\n");

print("Create a function that displays:");
print("1. Connection pool usage with color-coded status");
print("2. Current TPS for each operation type");
print("3. Memory usage trends");
print("4. Cache hit ratio (if using WiredTiger)");
print("5. Network throughput");
print("");

print("Example skeleton:");
print(`
function dashboardMonitor() {
    const status = db.serverStatus();

    // Connection health
    const conn = status.connections;
    const connUsage = conn.current / (conn.current + conn.available);

    // Display with color coding
    if (connUsage > 0.8) {
        print("🔴 Connections: HIGH");
    } else if (connUsage > 0.5) {
        print("🟡 Connections: MEDIUM");
    } else {
        print("🟢 Connections: LOW");
    }

    // Add more metrics...
}
`);
print("");


// =============================================================================
// Best Practices
// =============================================================================
print("\n=== Best Practices ===\n");

print("1. Regular Monitoring:");
print("   - Check serverStatus every 1-5 minutes");
print("   - Set up alerts for thresholds");
print("   - Track trends over time");
print("");

print("2. Key Metrics to Watch:");
print("   - Connection pool usage (alert if >80%)");
print("   - Operation rates (TPS)");
print("   - Memory usage (resident RAM)");
print("   - Cache eviction rate");
print("   - Page faults");
print("");

print("3. Integration:");
print("   - Export to monitoring tools (Prometheus, Grafana)");
print("   - Use MongoDB Atlas built-in monitoring");
print("   - Create custom dashboards");
print("");

print("4. Automation:");
print("   - Schedule periodic checks");
print("   - Alert on anomalies");
print("   - Log metrics for historical analysis");
print("");


// =============================================================================
// Summary
// =============================================================================
print("\n=== Summary ===\n");

print("Key Commands:");
print("- db.serverStatus()           // Full server metrics");
print("- db.serverStatus().connections  // Connection pool");
print("- db.serverStatus().opcounters   // Operation counters");
print("- db.serverStatus().mem          // Memory usage");
print("- db.stats()                  // Database statistics");
print("");

print("Monitoring Tools:");
print("- mongostat (CLI)             // Real-time stats");
print("- mongotop (CLI)              // Collection-level activity");
print("- MongoDB Compass             // GUI monitoring");
print("- MongoDB Atlas               // Cloud monitoring");
print("");

const finalStatus = db.serverStatus();
print("Current Server Status:");
print(`- Uptime: ${(finalStatus.uptime / 3600).toFixed(2)} hours`);
print(`- Connections: ${finalStatus.connections.current}`);
print(`- Total operations: ${Object.values(finalStatus.opcounters).reduce((a, b) => a + b, 0).toLocaleString()}`);
print("");

print("✅ Server status analysis completed!");
print("Use these metrics to monitor your MongoDB instance health.\n");
