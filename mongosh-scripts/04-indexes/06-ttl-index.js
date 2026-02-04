/**
 * Chapter 05: Indexes - TTL Index (Time To Live)
 *
 * Learning objectives:
 * - Create TTL indexes for automatic document expiration
 * - Understand TTL index behavior and timing
 * - Use cases: sessions, logs, temporary data
 * - Monitor and manage TTL index performance
 */

// Switch to learning database
use learningdb;

print("\n=== 1. What is TTL Index? ===");

print("TTL (Time To Live) Index:");
print("  - Automatically deletes documents after specified time");
print("  - Background thread runs every 60 seconds");
print("  - Works only on Date type fields");
print("  - Cannot be compound index");
print("  - Perfect for sessions, logs, cache data");


print("\n=== 2. Create Session Collection with TTL Index ===");

// Drop and recreate sessions collection
db.sessions.drop();

print("\nCreating TTL index on sessions collection...");
print("  Field: createdAt");
print("  TTL: 1800 seconds (30 minutes)");

// Create TTL index
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 1800, name: "session_ttl" }
);

print("\nTTL index created!");
printjson(db.sessions.getIndexes().find(idx => idx.name === "session_ttl"));


print("\n=== 3. Insert Test Sessions ===");

print("\nInserting test sessions...");

const now = new Date();
const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
const twentyMinutesAgo = new Date(now.getTime() - 20 * 60 * 1000);

db.sessions.insertMany([
  {
    userId: "user1",
    token: "token_abc123",
    createdAt: now,  // Will expire in 30 minutes
    lastActivity: now
  },
  {
    userId: "user2",
    token: "token_def456",
    createdAt: twentyMinutesAgo,  // Will expire in 10 minutes
    lastActivity: twentyMinutesAgo
  },
  {
    userId: "user3",
    token: "token_ghi789",
    createdAt: oneHourAgo,  // Should be expired (if TTL thread ran)
    lastActivity: oneHourAgo
  },
  {
    userId: "user4",
    token: "token_jkl012",
    createdAt: twoHoursAgo,  // Should be expired (if TTL thread ran)
    lastActivity: twoHoursAgo
  }
]);

print("Insert completed!");
print(`Total sessions: ${db.sessions.countDocuments()}`);

// Show all sessions
print("\nCurrent sessions:");
db.sessions.find().forEach(session => {
  const ageMinutes = Math.floor((now - session.createdAt) / 1000 / 60);
  const expiresIn = 30 - ageMinutes;
  const status = expiresIn > 0 ? `expires in ${expiresIn}min` : "should be deleted";
  print(`  - ${session.userId}: created ${ageMinutes} min ago (${status})`);
});


print("\n=== 4. TTL Index Behavior ===");

print("\nImportant notes about TTL deletion:");
print("1. Background thread runs every 60 seconds");
print("2. Deletion is NOT instant when TTL expires");
print("3. May have up to 60-second delay after expiration");
print("4. Documents with null or missing date field are NOT deleted");
print("5. TTL index only works on Date type (not timestamp numbers)");


print("\n=== 5. Use Case: Application Logs ===");

// Drop and recreate logs collection
db.logs.drop();

print("\nCreating logs collection with 7-day TTL...");

// Create TTL index for 7 days
db.logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 7 * 24 * 60 * 60, name: "log_ttl" }  // 7 days
);

// Insert sample logs
const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

db.logs.insertMany([
  {
    level: "INFO",
    message: "User logged in",
    userId: "user1",
    timestamp: now
  },
  {
    level: "ERROR",
    message: "Database connection failed",
    timestamp: threeDaysAgo
  },
  {
    level: "WARN",
    message: "Slow query detected",
    timestamp: sevenDaysAgo  // Should be expired
  }
]);

print(`Total logs: ${db.logs.countDocuments()}`);


print("\n=== 6. Use Case: Verification Codes ===");

// Drop and recreate verificationCodes collection
db.verificationCodes.drop();

print("\nCreating verification codes collection with 5-minute TTL...");

// Create TTL index for 5 minutes
db.verificationCodes.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 300, name: "code_ttl" }  // 5 minutes
);

// Insert sample codes
db.verificationCodes.insertMany([
  {
    email: "user1@test.com",
    code: "123456",
    createdAt: now,
    used: false
  },
  {
    email: "user2@test.com",
    code: "789012",
    createdAt: new Date(now.getTime() - 6 * 60 * 1000),  // 6 minutes ago (should be expired)
    used: false
  }
]);

print(`Total codes: ${db.verificationCodes.countDocuments()}`);


print("\n=== 7. Use Case: Shopping Cart ===");

// Drop and recreate carts collection
db.carts.drop();

print("\nCreating shopping cart collection with 24-hour TTL...");

// Create TTL index for 24 hours
db.carts.createIndex(
  { lastModified: 1 },
  { expireAfterSeconds: 24 * 60 * 60, name: "cart_ttl" }
);

// Insert sample carts
db.carts.insertMany([
  {
    userId: "user1",
    items: [
      { productId: "prod1", quantity: 2, price: 10000 }
    ],
    lastModified: now
  },
  {
    userId: "user2",
    items: [
      { productId: "prod2", quantity: 1, price: 50000 }
    ],
    lastModified: new Date(now.getTime() - 25 * 60 * 60 * 1000)  // 25 hours ago (should be expired)
  }
]);

print(`Total carts: ${db.carts.countDocuments()}`);


print("\n=== 8. Documents That Won't Expire ===");

print("\nTesting documents with missing/null date field:");

db.sessions.insertMany([
  {
    userId: "user5",
    token: "token_no_date"
    // Missing createdAt field - will NOT be deleted
  },
  {
    userId: "user6",
    token: "token_null_date",
    createdAt: null  // Null date - will NOT be deleted
  }
]);

print("\nDocuments without date or with null date will NOT be deleted by TTL");
print("Always ensure the TTL field has a valid Date value");


print("\n=== 9. Update TTL Duration ===");

print("\nCurrent sessions TTL index:");
const currentIndex = db.sessions.getIndexes().find(idx => idx.name === "session_ttl");
print(`  expireAfterSeconds: ${currentIndex.expireAfterSeconds} (${currentIndex.expireAfterSeconds / 60} minutes)`);

print("\nChanging TTL to 3600 seconds (1 hour)...");

// Update TTL using collMod command
db.runCommand({
  collMod: "sessions",
  index: {
    keyPattern: { createdAt: 1 },
    expireAfterSeconds: 3600  // Change to 1 hour
  }
});

print("\nTTL updated!");
const updatedIndex = db.sessions.getIndexes().find(idx => idx.name === "session_ttl");
print(`  expireAfterSeconds: ${updatedIndex.expireAfterSeconds} (${updatedIndex.expireAfterSeconds / 60} minutes)`);


print("\n=== 10. Monitor TTL Deletions ===");

print("\nMonitoring TTL operations:");
print("Use serverStatus to check TTL pass and deletes");

const serverStatus = db.serverStatus();
if (serverStatus.metrics && serverStatus.metrics.ttl) {
  print(`  TTL Passes: ${serverStatus.metrics.ttl.passes}`);
  print(`  TTL Deleted: ${serverStatus.metrics.ttl.deletedDocuments}`);
} else {
  print("  TTL metrics not available in this MongoDB version");
}


print("\n=== 11. TTL with Time-based Expiration ===");

print("\nExample: Document expires at specific time (not duration-based)");

// Drop and recreate offers collection
db.offers.drop();

// Create TTL index with 0 seconds (expires at the date specified in field)
db.offers.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: "offer_expiry" }
);

// Insert offers with absolute expiration time
const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

db.offers.insertMany([
  {
    code: "SUMMER2024",
    discount: 20,
    expiresAt: tomorrow  // Expires tomorrow
  },
  {
    code: "WINTER2023",
    discount: 15,
    expiresAt: yesterday  // Should be expired
  }
]);

print("\nOffers created:");
db.offers.find().forEach(offer => {
  const isExpired = offer.expiresAt < now;
  print(`  - ${offer.code}: expires ${offer.expiresAt.toISOString()} (${isExpired ? "expired" : "active"})`);
});


print("\n=== 12. Performance Considerations ===");

print("\nTTL Index Performance:");
print("1. Deletion runs in background (low impact)");
print("2. Delete operations are not instant");
print("3. Large deletions may cause temporary load");
print("4. Monitor with db.serverStatus().metrics.ttl");
print("5. Consider manual cleanup for immediate deletion");


print("\n=== 13. Limitations ===");

print("\nTTL Index Limitations:");
print("✗ Cannot be compound index");
print("✗ Only works on Date type fields");
print("✗ Cannot use on capped collections");
print("✗ Cannot use on _id field");
print("✗ Deletion is not instant (up to 60 second delay)");
print("✗ Only one TTL index per collection (but can create on different fields)");


print("\n=== 14. Best Practices ===");

print("\n1. Use for temporary data (sessions, logs, cache)");
print("2. Set reasonable TTL values (not too short)");
print("3. Always use Date type (not numbers or strings)");
print("4. Ensure date field is set on all documents");
print("5. Monitor TTL metrics in production");
print("6. Consider immediate cleanup for critical data");
print("7. Document TTL behavior for team members");


print("\n=== 15. Immediate Cleanup (Alternative) ===");

print("\nFor immediate deletion (not waiting for TTL thread):");
print("Use manual delete query:");
print("");
print("db.sessions.deleteMany({");
print("  createdAt: { $lt: new Date(Date.now() - 30 * 60 * 1000) }");
print("});");
print("");
print("This bypasses TTL thread and deletes immediately");


print("\n=== 16. List All TTL Indexes ===");

print("\nTTL indexes in current database:");
db.getCollectionNames().forEach(collName => {
  const ttlIndexes = db.getCollection(collName).getIndexes().filter(idx =>
    idx.hasOwnProperty("expireAfterSeconds")
  );

  if (ttlIndexes.length > 0) {
    print(`\n  Collection: ${collName}`);
    ttlIndexes.forEach(idx => {
      print(`    - ${idx.name}: ${JSON.stringify(idx.key)}, expires after ${idx.expireAfterSeconds}s`);
    });
  }
});


print("\n=== Summary ===");
print("1. TTL Index automatically deletes expired documents");
print("2. Background thread runs every 60 seconds");
print("3. Works only on Date type fields");
print("4. Cannot be compound index");
print("5. Use expireAfterSeconds for duration-based expiration");
print("6. Set expireAfterSeconds: 0 for absolute time expiration");
print("7. Documents with null/missing date field won't expire");
print("8. Use cases: sessions, logs, verification codes, carts");
print("9. Update TTL using collMod command");
print("10. Monitor with serverStatus().metrics.ttl");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.sessions.drop();");
print("  db.logs.drop();");
print("  db.verificationCodes.drop();");
print("  db.carts.drop();");
print("  db.offers.drop();");
