/**
 * Chapter 05: Indexes - Index Management
 *
 * Learning objectives:
 * - List and inspect indexes
 * - Create indexes with various options
 * - Drop and rebuild indexes
 * - Understand index properties (unique, sparse, partial)
 * - Monitor index usage and size
 * - Manage index performance
 */

// Switch to learning database
use learningdb;

print("\n=== 1. Prepare Test Data ===");

// Drop and recreate collection
db.products.drop();

print("Inserting products...");

const products = [];
for (let i = 1; i <= 10000; i++) {
  products.push({
    productId: `PROD${String(i).padStart(5, '0')}`,
    name: `Product ${i}`,
    category: ["electronics", "clothing", "books", "toys", "sports"][i % 5],
    price: Math.floor(Math.random() * 500000) + 10000,
    stock: Math.floor(Math.random() * 100),
    active: i % 10 !== 0,  // 90% active, 10% inactive
    email: i % 2 === 0 ? `product${i}@test.com` : null,  // 50% have email
    createdAt: new Date(2024, 0, 1 + (i % 365))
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


print("\n=== 2. List All Indexes ===");

print("\nMethod 1: getIndexes()");
const indexes = db.products.getIndexes();
printjson(indexes);

print("\nMethod 2: Custom format");
print("Index Name               Key Pattern                          Unique  Sparse");
print("───────────────────────  ───────────────────────────────────  ──────  ──────");
indexes.forEach(idx => {
  const name = (idx.name + " ".repeat(24)).substring(0, 24);
  const key = (JSON.stringify(idx.key) + " ".repeat(36)).substring(0, 36);
  const unique = idx.unique ? "Yes" : "No ";
  const sparse = idx.sparse ? "Yes" : "No ";
  print(`${name} ${key} ${unique}     ${sparse}`);
});


print("\n=== 3. Create Basic Indexes ===");

// Single field index
db.products.createIndex({ category: 1 }, { name: "category_idx" });
print("✓ Created: category_idx");

// Compound index
db.products.createIndex({ category: 1, price: -1 }, { name: "category_price_idx" });
print("✓ Created: category_price_idx");

// Descending index
db.products.createIndex({ createdAt: -1 }, { name: "created_desc_idx" });
print("✓ Created: created_desc_idx");

print("\nCurrent indexes:");
db.products.getIndexes().forEach(idx => {
  print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});


print("\n=== 4. Unique Index ===");

print("\nCreating unique index on productId...");
db.products.createIndex({ productId: 1 }, { unique: true, name: "productId_unique" });

print("✓ Unique index created");

// Try to insert duplicate
print("\nTrying to insert duplicate productId...");
try {
  db.products.insertOne({
    productId: "PROD00001",  // Duplicate
    name: "Duplicate Product"
  });
  print("ERROR: Should have failed!");
} catch (e) {
  print(`✓ Expected error: ${e.message}`);
  print("  Unique constraint prevents duplicates");
}


print("\n=== 5. Sparse Index ===");

print("\nSparse Index: Only indexes documents where field EXISTS");

// Create sparse index
db.products.createIndex({ email: 1 }, { sparse: true, name: "email_sparse" });

print("✓ Sparse index created on 'email'");

// Count documents
const totalDocs = db.products.countDocuments();
const docsWithEmail = db.products.countDocuments({ email: { $exists: true, $ne: null } });

print(`\nTotal documents:          ${totalDocs}`);
print(`Documents with email:     ${docsWithEmail}`);
print(`Documents without email:  ${totalDocs - docsWithEmail}`);
print("");
print("Sparse index only contains entries for documents with email field");


print("\n=== 6. Partial Index ===");

print("\nPartial Index: Indexes only documents matching filter expression");

// Create partial index (only active products)
db.products.createIndex(
  { name: 1 },
  {
    partialFilterExpression: { active: true },
    name: "active_products_idx"
  }
);

print("✓ Partial index created (only active products)");

const activeDocs = db.products.countDocuments({ active: true });
const inactiveDocs = db.products.countDocuments({ active: false });

print(`\nActive products:    ${activeDocs} (indexed)`);
print(`Inactive products:  ${inactiveDocs} (not indexed)`);

// Query active products (uses partial index)
print("\nQuery active products:");
const activeQuery = db.products.find({ name: "Product 100", active: true })
  .explain("executionStats");
print(`  Stage: ${activeQuery.executionStats.executionStages.stage}`);
if (activeQuery.executionStats.executionStages.inputStage) {
  print(`  Index: ${activeQuery.executionStats.executionStages.inputStage.indexName}`);
}

// Query inactive products (cannot use partial index)
print("\nQuery inactive products (cannot use partial index):");
const inactiveQuery = db.products.find({ name: "Product 100", active: false })
  .explain("executionStats");
print(`  Stage: ${inactiveQuery.executionStats.executionStages.stage}`);


print("\n=== 7. TTL Index ===");

// Create sessions collection with TTL index
db.sessions.drop();
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 3600, name: "session_ttl" }  // 1 hour
);

print("✓ TTL index created on sessions collection");
print("  Documents will expire after 3600 seconds (1 hour)");


print("\n=== 8. Text Index ===");

// Create text index
db.products.createIndex(
  { name: "text", category: "text" },
  { name: "product_text_idx" }
);

print("✓ Text index created on name and category");

// Test text search
const textSearchResults = db.products.find({ $text: { $search: "Product 100" } }).limit(5);
print(`\nText search results: ${textSearchResults.count()}`);


print("\n=== 9. Background Index (Historical) ===");

print("\nBackground Index Build:");
print("  MongoDB < 5.0: Specify { background: true }");
print("  MongoDB >= 5.0: All index builds are non-blocking by default");
print("");
print("Example (MongoDB < 5.0):");
print("  db.collection.createIndex({ field: 1 }, { background: true })");
print("");
print("MongoDB 5.0+: No need to specify background option");


print("\n=== 10. Index Statistics ===");

print("\nCollection statistics:");
const stats = db.products.stats();

print(`  Document count:  ${stats.count}`);
print(`  Storage size:    ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
print(`  Index count:     ${stats.nindexes}`);
print(`  Total index size: ${(stats.totalIndexSize / 1024 / 1024).toFixed(2)} MB`);

print("\nIndex sizes:");
Object.keys(stats.indexSizes).forEach(indexName => {
  const sizeKB = (stats.indexSizes[indexName] / 1024).toFixed(2);
  print(`  ${indexName}: ${sizeKB} KB`);
});


print("\n=== 11. Drop Index ===");

print("\nDropping indexes...");

// Method 1: Drop by name
db.products.dropIndex("category_idx");
print("✓ Dropped index: category_idx");

// Method 2: Drop by key pattern
db.products.dropIndex({ createdAt: -1 });
print("✓ Dropped index: created_desc_idx");

// Verify
print("\nRemaining indexes:");
db.products.getIndexes().forEach(idx => {
  print(`  - ${idx.name}`);
});


print("\n=== 12. Drop All Indexes ===");

print("\nBefore dropIndexes():");
print(`  Index count: ${db.products.getIndexes().length}`);

// Drop all indexes except _id
db.products.dropIndexes();

print("\nAfter dropIndexes():");
print(`  Index count: ${db.products.getIndexes().length} (only _id remains)`);
print("");
print("Note: _id index cannot be dropped");


print("\n=== 13. Rebuild Indexes ===");

// Recreate indexes
db.products.createIndex({ category: 1 }, { name: "category_idx" });
db.products.createIndex({ price: 1 }, { name: "price_idx" });
db.products.createIndex({ category: 1, price: -1 }, { name: "category_price_idx" });

print("✓ Recreated test indexes");

print("\nRebuilding all indexes with reIndex():");
print("Note: reIndex() rebuilds all indexes in collection");
print("Use case: Defragment indexes, reclaim disk space");

const reindexResult = db.products.reIndex();
printjson(reindexResult);

print("\n⚠️  Warning: reIndex() blocks all operations during rebuild");
print("   Use only during maintenance window");


print("\n=== 14. Hide/Unhide Index (MongoDB 4.4+) ===");

print("\nHiding index (makes it invisible to query planner):");
print("Useful for testing before dropping index");

try {
  db.products.hideIndex("price_idx");
  print("✓ Hidden index: price_idx");

  // Index is hidden but still maintained
  const hiddenIdx = db.products.getIndexes().find(idx => idx.name === "price_idx");
  print(`  Hidden status: ${hiddenIdx.hidden || false}`);

  // Unhide index
  db.products.unhideIndex("price_idx");
  print("✓ Unhidden index: price_idx");
} catch (e) {
  print(`Note: hide/unhide index requires MongoDB 4.4+ (${e.message})`);
}


print("\n=== 15. Index Naming Best Practices ===");

print("\nIndex Naming Conventions:");
print("1. Descriptive names (not auto-generated)");
print("   Good: 'user_email_unique'");
print("   Bad:  'email_1'");
print("");
print("2. Include field names and purpose");
print("   'status_date_idx'  (compound: status + date)");
print("   'email_unique'     (unique constraint)");
print("   'session_ttl'      (TTL index)");
print("");
print("3. Use consistent naming pattern");
print("   '{field}_idx'      (regular index)");
print("   '{field}_unique'   (unique index)");
print("   '{field}_text'     (text index)");
print("   '{field}_ttl'      (TTL index)");


print("\n=== 16. Monitor Index Usage ===");

print("\nChecking index usage statistics:");
print("Note: Requires MongoDB 3.2+");

try {
  const indexStats = db.products.aggregate([{ $indexStats: {} }]).toArray();

  print("\nIndex Usage Statistics:");
  print("Index Name                   Ops Count  Since");
  print("───────────────────────────  ─────────  ─────");

  indexStats.forEach(stat => {
    const name = (stat.name + " ".repeat(28)).substring(0, 28);
    const ops = String(stat.accesses.ops).padStart(9, " ");
    const since = stat.accesses.since.toISOString().substring(0, 10);
    print(`${name} ${ops}  ${since}`);
  });

  print("\nNote: Low ops count may indicate unused index (consider dropping)");
} catch (e) {
  print(`$indexStats not available: ${e.message}`);
}


print("\n=== 17. Index Build Progress ===");

print("\nMonitoring index build progress:");
print("db.currentOp() shows in-progress index builds");
print("");
print("Example output:");
print("{");
print("  op: 'command',");
print("  desc: 'IndexBuilder',");
print("  msg: 'Index Build (background)',");
print("  progress: {");
print("    done: 5000000,");
print("    total: 10000000");
print("  }");
print("}");


print("\n=== 18. Index Constraints ===");

print("\nMaximum indexes per collection: 64");
print("Maximum compound index fields: 32");
print("Maximum index key size: 1024 bytes (MongoDB < 4.2)");
print("                       unlimited (MongoDB >= 4.2)");
print("");
print("Recommended: Keep index count under 10-15 per collection");


print("\n=== 19. Common Index Management Tasks ===");

print("\nCreate index:");
print("  db.collection.createIndex({ field: 1 })");
print("");
print("List indexes:");
print("  db.collection.getIndexes()");
print("");
print("Drop index:");
print("  db.collection.dropIndex('index_name')");
print("  db.collection.dropIndex({ field: 1 })");
print("");
print("Drop all indexes:");
print("  db.collection.dropIndexes()");
print("");
print("Rebuild indexes:");
print("  db.collection.reIndex()");
print("");
print("Check index usage:");
print("  db.collection.aggregate([{ $indexStats: {} }])");
print("");
print("Get collection stats:");
print("  db.collection.stats()");


print("\n=== 20. Best Practices Summary ===");

print("\n1. ✓ Create indexes for frequently queried fields");
print("2. ✓ Use compound indexes for multi-field queries");
print("3. ✓ Follow ESR rule for compound indexes");
print("4. ✓ Use unique indexes to enforce constraints");
print("5. ✓ Use partial indexes to reduce index size");
print("6. ✓ Use sparse indexes for optional fields");
print("7. ✓ Monitor index usage with $indexStats");
print("8. ✓ Drop unused indexes");
print("9. ✓ Keep index count reasonable (< 15)");
print("10. ✓ Use descriptive index names");
print("11. ✗ Avoid over-indexing (impacts write performance)");
print("12. ✗ Avoid creating redundant indexes");
print("13. ✗ Don't index fields with low cardinality (unless in compound)");


print("\n=== 21. Index Decision Matrix ===");

print("\nWhen to create index:");
print("─────────────────────────────────────────────────");
print("Query Pattern           Create Index    Type");
print("─────────────────────────────────────────────────");
print("Exact match             Yes             Single field");
print("Range query             Yes             Single field");
print("Multiple fields         Yes             Compound");
print("Sort + filter           Yes             Compound (ESR)");
print("Text search             Yes             Text");
print("Geospatial              Yes             2dsphere");
print("Unique constraint       Yes             Unique");
print("Auto-expire data        Yes             TTL");
print("Low cardinality only    No              -");
print("Rare queries            No              -");
print("Write-heavy collection  Carefully       Limit indexes");


print("\n=== Summary ===");
print("1. Use getIndexes() to list all indexes");
print("2. createIndex() with options: unique, sparse, partial, ttl");
print("3. dropIndex() or dropIndexes() to remove indexes");
print("4. reIndex() to rebuild (use with caution)");
print("5. Monitor index usage with $indexStats");
print("6. Check index sizes with stats()");
print("7. Keep index count reasonable (< 15)");
print("8. Use descriptive index names");
print("9. Drop unused indexes to improve write performance");
print("10. Test queries with explain() after index changes");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.products.drop();");
print("  db.sessions.drop();");
