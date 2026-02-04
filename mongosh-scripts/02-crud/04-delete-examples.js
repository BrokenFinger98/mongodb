/**
 * 04-delete-examples.js
 *
 * Topic: Delete Operations (deleteOne, deleteMany)
 * Learning objectives:
 * - Delete single document with deleteOne()
 * - Delete multiple documents with deleteMany()
 * - Understand safety implications of delete operations
 * - Best practices for safe deletions
 * - Soft delete pattern vs hard delete
 *
 * RDB Comparison:
 * - deleteOne() ≈ DELETE FROM table WHERE ... LIMIT 1
 * - deleteMany() ≈ DELETE FROM table WHERE ...
 */

// ========================================
// Setup: Ensure sample data exists
// ========================================

use learning;

if (db.products.countDocuments() === 0) {
    print("WARNING: No sample data found. Please run 01-insert-examples.js first.");
    quit();
}

print("\n=== Delete Examples Started ===\n");

// ========================================
// Example 1: deleteOne() - Single Document
// ========================================

print("--- Example 1: deleteOne() ---");

// Insert a test product to delete
db.products.insertOne({
    name: "Test Product",
    price: 10000,
    category: "Test",
    stock: 0,
    createdAt: new Date()
});

print("Before deletion: " + db.products.countDocuments({ name: "Test Product" }));

// Delete single document
const deleteResult1 = db.products.deleteOne({ name: "Test Product" });

print("Deleted count: " + deleteResult1.deletedCount);
print("After deletion: " + db.products.countDocuments({ name: "Test Product" }));

// deleteOne returns:
// {
//   acknowledged: true,
//   deletedCount: 1  // 0 if nothing matched
// }

// RDB Comparison:
// DELETE FROM products WHERE name = 'Test Product' LIMIT 1;

// ========================================
// Example 2: deleteOne() - No Match
// ========================================

print("\n--- Example 2: deleteOne() No Match ---");

// Try to delete non-existent document
const deleteResult2 = db.products.deleteOne({ name: "NonExistent" });

print("Deleted count: " + deleteResult2.deletedCount);  // 0
print("No error thrown when nothing matches");

// Safe: deleteOne() doesn't throw error if nothing found

// ========================================
// Example 3: deleteMany() - Multiple Documents
// ========================================

print("\n--- Example 3: deleteMany() ---");

// Insert some test products
db.products.insertMany([
    { name: "Expired Product 1", price: 1000, stock: 0, expired: true },
    { name: "Expired Product 2", price: 2000, stock: 0, expired: true },
    { name: "Expired Product 3", price: 3000, stock: 0, expired: true }
]);

print("Before: " + db.products.countDocuments({ expired: true }));

// Delete all expired products
const deleteResult3 = db.products.deleteMany({ expired: true });

print("Deleted count: " + deleteResult3.deletedCount);
print("After: " + db.products.countDocuments({ expired: true }));

// RDB Comparison:
// DELETE FROM products WHERE expired = true;

// ========================================
// Example 4: Delete with Complex Filter
// ========================================

print("\n--- Example 4: Complex Filter ---");

// Insert test data
db.products.insertMany([
    { name: "Out of Stock 1", price: 10000, stock: 0, category: "Test" },
    { name: "Out of Stock 2", price: 20000, stock: 0, category: "Test" },
    { name: "Low Stock", price: 30000, stock: 3, category: "Test" },
    { name: "In Stock", price: 40000, stock: 50, category: "Test" }
]);

// Delete products that are out of stock AND in Test category
const deleteResult4 = db.products.deleteMany({
    category: "Test",
    stock: 0
});

print("Deleted " + deleteResult4.deletedCount + " out-of-stock test products");
print("Remaining test products: " + db.products.countDocuments({ category: "Test" }));

// RDB Comparison:
// DELETE FROM products WHERE category = 'Test' AND stock = 0;

// ========================================
// Example 5: Delete with Query Operators
// ========================================

print("\n--- Example 5: Delete with Query Operators ---");

// Insert test orders
db.orders.insertMany([
    { orderNumber: "OLD-001", totalAmount: 10000, createdAt: new Date("2020-01-01"), status: "completed" },
    { orderNumber: "OLD-002", totalAmount: 20000, createdAt: new Date("2020-06-01"), status: "completed" },
    { orderNumber: "OLD-003", totalAmount: 30000, createdAt: new Date("2021-01-01"), status: "completed" },
    { orderNumber: "RECENT-001", totalAmount: 40000, createdAt: new Date(), status: "pending" }
]);

// Delete old completed orders (before 2021)
const oldOrderCount = db.orders.countDocuments({
    createdAt: { $lt: new Date("2021-01-01") },
    status: "completed"
});

print("Old completed orders: " + oldOrderCount);

const deleteResult5 = db.orders.deleteMany({
    createdAt: { $lt: new Date("2021-01-01") },
    status: "completed"
});

print("Deleted: " + deleteResult5.deletedCount);

// RDB Comparison:
// DELETE FROM orders
// WHERE created_at < '2021-01-01' AND status = 'completed';

// ========================================
// Example 6: DANGEROUS - deleteMany({})
// ========================================

print("\n--- Example 6: DANGEROUS deleteMany({}) ---");

// Create test collection
db.tempCollection.insertMany([
    { item: "a" },
    { item: "b" },
    { item: "c" }
]);

print("Temp collection count: " + db.tempCollection.countDocuments());

// WARNING: Empty filter deletes ALL documents
const deleteAll = db.tempCollection.deleteMany({});

print("Deleted ALL documents: " + deleteAll.deletedCount);
print("Remaining: " + db.tempCollection.countDocuments());

// RDB Comparison:
// DELETE FROM temp_collection;  -- Deletes everything!
// TRUNCATE TABLE temp_collection;  -- Faster but similar effect

// SAFETY TIP: Always use a filter!
// Best practice: Test filter with find() first

// ========================================
// Example 7: Safe Delete Pattern
// ========================================

print("\n--- Example 7: Safe Delete Pattern ---");

// Step 1: Find what will be deleted (DRY RUN)
print("Documents to be deleted:");
db.products.find({ category: "Test" }, { name: 1, _id: 0 }).forEach(function(p) {
    print("  - " + p.name);
});

// Step 2: Ask for confirmation (in real app)
// const confirmed = confirm("Delete these products?");

// Step 3: Perform deletion
const safeDelete = db.products.deleteMany({ category: "Test" });
print("\nDeleted: " + safeDelete.deletedCount + " products");

// Best Practice:
// 1. Always test filter with find() first
// 2. Use deleteOne() when you expect single document
// 3. Double-check filter before deleteMany()
// 4. Consider soft delete for important data

// ========================================
// Example 8: Soft Delete Pattern
// ========================================

print("\n--- Example 8: Soft Delete Pattern ---");

// Soft delete: Mark as deleted instead of removing
// Allows data recovery and audit trail

// Insert test product
db.products.insertOne({
    name: "Important Product",
    price: 100000,
    category: "Important",
    stock: 10,
    deleted: false,
    createdAt: new Date()
});

// Soft delete: Update instead of delete
db.products.updateOne(
    { name: "Important Product" },
    {
        $set: {
            deleted: true,
            deletedAt: new Date(),
            deletedBy: "admin"
        }
    }
);

print("Soft deleted product:");
printjson(db.products.findOne({ name: "Important Product" }));

// Query active products (exclude soft-deleted)
print("\nActive products count: " +
    db.products.countDocuments({ deleted: { $ne: true } }));

// Query deleted products
print("Deleted products count: " +
    db.products.countDocuments({ deleted: true }));

// Restore soft-deleted product
db.products.updateOne(
    { name: "Important Product" },
    {
        $set: { deleted: false },
        $unset: { deletedAt: "", deletedBy: "" }
    }
);

print("Product restored!");

// Hard delete soft-deleted items after retention period
const retentionDate = new Date();
retentionDate.setDate(retentionDate.getDate() - 90);  // 90 days ago

db.products.deleteMany({
    deleted: true,
    deletedAt: { $lt: retentionDate }
});

// Soft Delete Pros:
// - Data recovery possible
// - Audit trail maintained
// - Safer for critical data
//
// Soft Delete Cons:
// - Increased storage
// - Must filter deleted items in queries
// - Unique constraints include deleted items

// ========================================
// Example 9: Delete with Nested Fields
// ========================================

print("\n--- Example 9: Delete Nested Fields ---");

// Insert test orders
db.orders.insertMany([
    {
        orderNumber: "CANCEL-001",
        customer: { name: "김철수", email: "kim@test.com" },
        status: "cancelled",
        totalAmount: 10000
    },
    {
        orderNumber: "CANCEL-002",
        customer: { name: "이영희", email: "lee@test.com" },
        status: "cancelled",
        totalAmount: 20000
    }
]);

// Delete orders by nested field
const cancelledByKim = db.orders.deleteMany({
    "customer.name": "김철수",
    status: "cancelled"
});

print("Deleted orders by 김철수: " + cancelledByKim.deletedCount);

// RDB Comparison: Requires JOIN
// DELETE o FROM orders o
// JOIN customers c ON o.customer_id = c.id
// WHERE c.name = '김철수' AND o.status = 'cancelled';

// ========================================
// Example 10: Delete from Array
// ========================================

print("\n--- Example 10: Delete Array Elements ---");

// Note: Use $pull to remove array elements, not deleteOne/deleteMany
// deleteOne/deleteMany remove entire documents

// Wrong: This deletes the entire product
// db.products.deleteOne({ tags: "accessories" });

// Right: Use $pull to remove array element
db.products.updateMany(
    {},
    { $pull: { tags: "accessories" } }
);

print("Removed 'accessories' tag from all products");

// Delete document where array is empty
db.products.deleteMany({ tags: { $size: 0 } });

print("Deleted products with no tags");

// RDB Comparison:
// DELETE FROM product_tags WHERE tag = 'accessories';

// ========================================
// Example 11: Cascading Delete Pattern
// ========================================

print("\n--- Example 11: Cascading Delete ---");

// MongoDB doesn't have foreign key cascade
// Must manually delete related documents

// Insert test data
const testCustomerId = new ObjectId();
db.customers.insertOne({
    _id: testCustomerId,
    name: "Test Customer",
    email: "test@example.com"
});

db.orders.insertMany([
    { customerId: testCustomerId, orderNumber: "TEST-001", totalAmount: 10000 },
    { customerId: testCustomerId, orderNumber: "TEST-002", totalAmount: 20000 }
]);

// Cascading delete: Delete customer AND their orders
const deletedOrders = db.orders.deleteMany({ customerId: testCustomerId });
const deletedCustomer = db.customers.deleteOne({ _id: testCustomerId });

print("Deleted customer: " + deletedCustomer.deletedCount);
print("Deleted orders: " + deletedOrders.deletedCount);

// Best Practice: Use transactions for cascading deletes
// session.startTransaction();
// try {
//   db.orders.deleteMany({ customerId: ... });
//   db.customers.deleteOne({ _id: ... });
//   session.commitTransaction();
// } catch (error) {
//   session.abortTransaction();
// }

// RDB Comparison:
// DELETE FROM customers WHERE id = ... CASCADE;
// (Automatically deletes related orders via FK constraint)

// ========================================
// Example 12: Bulk Delete with Limit Pattern
// ========================================

print("\n--- Example 12: Bulk Delete with Batching ---");

// Insert many test documents
const testDocs = [];
for (let i = 1; i <= 50; i++) {
    testDocs.push({ testId: i, batch: "cleanup" });
}
db.tempData.insertMany(testDocs);

// Delete in batches (safer for large datasets)
const batchSize = 10;
let totalDeleted = 0;

while (true) {
    // Find IDs to delete in this batch
    const idsToDelete = db.tempData
        .find({ batch: "cleanup" }, { _id: 1 })
        .limit(batchSize)
        .toArray()
        .map(doc => doc._id);

    if (idsToDelete.length === 0) break;

    // Delete this batch
    const result = db.tempData.deleteMany({
        _id: { $in: idsToDelete }
    });

    totalDeleted += result.deletedCount;
    print("Batch deleted: " + result.deletedCount);
}

print("Total deleted: " + totalDeleted);

// Why batch deletes?
// - Prevents long-running locks
// - Allows progress tracking
// - Can pause/resume operation
// - Reduces memory pressure

// ========================================
// Example 13: Delete vs Drop
// ========================================

print("\n--- Example 13: Delete vs Drop ---");

// Create test collection
db.testCollection.insertMany([
    { item: "a" },
    { item: "b" },
    { item: "c" }
]);

// deleteMany({}) - Removes all documents, keeps collection and indexes
db.testCollection.deleteMany({});
print("After deleteMany: collection exists = " +
    db.getCollectionNames().includes("testCollection"));

// Restore data
db.testCollection.insertMany([{ item: "a" }, { item: "b" }]);

// drop() - Removes collection entirely (documents + indexes + metadata)
db.testCollection.drop();
print("After drop: collection exists = " +
    db.getCollectionNames().includes("testCollection"));

// Use Cases:
// - deleteMany({}) - Clear data, keep structure (rare in production)
// - drop() - Remove entire collection (schema change, cleanup)

// RDB Comparison:
// DELETE FROM table;       -- deleteMany({})
// DROP TABLE table;        -- drop()
// TRUNCATE TABLE table;    -- Faster than DELETE, similar effect

// ========================================
// Verification and Cleanup
// ========================================

print("\n=== Cleanup and Verification ===");

// Clean up test data
db.products.deleteMany({ category: { $in: ["Test", "Important"] } });
db.orders.deleteMany({ orderNumber: { $regex: /^(TEST|OLD|CANCEL|RECENT)/ } });
db.tempData.drop();
db.customers.deleteMany({ email: "test@example.com" });

print("Test data cleaned up");

// Final counts
print("\n=== Final Statistics ===");
print("Products: " + db.products.countDocuments());
print("Orders: " + db.orders.countDocuments());
print("Users: " + db.users.countDocuments());

print("\n=== Delete Examples Completed ===\n");

// ========================================
// Key Takeaways
// ========================================

/*
Delete Operations Summary:

Methods:
- deleteOne(filter): Delete first matching document
- deleteMany(filter): Delete all matching documents
- drop(): Remove entire collection

Safety Guidelines:
1. ALWAYS test filter with find() first
2. Use deleteOne() when expecting single document
3. Double-check before deleteMany()
4. NEVER use deleteMany({}) in production (empty filter)
5. Consider soft delete for critical data
6. Use transactions for cascading deletes
7. Batch large delete operations

Soft Delete Pattern:
- Mark as deleted instead of removing
- Allows data recovery and audit trail
- Filter deleted items in queries: { deleted: { $ne: true } }
- Hard delete after retention period

Delete vs Drop:
- deleteMany({}): Remove all documents, keep collection
- drop(): Remove entire collection (faster)

RDB vs MongoDB Delete:
┌──────────────────────┬───────────────────────┬────────────────────┐
│ Operation            │ RDB                   │ MongoDB            │
├──────────────────────┼───────────────────────┼────────────────────┤
│ Delete one           │ DELETE ... LIMIT 1    │ deleteOne()        │
│ Delete many          │ DELETE ... WHERE ...  │ deleteMany()       │
│ Delete all           │ DELETE FROM table     │ deleteMany({})     │
│ Truncate             │ TRUNCATE TABLE        │ deleteMany({})     │
│ Drop table           │ DROP TABLE            │ drop()             │
│ Cascade delete       │ ON DELETE CASCADE     │ Manual/Transaction │
│ Soft delete          │ UPDATE SET deleted    │ $set: {deleted}    │
│ Array element        │ DELETE FROM tags...   │ $pull              │
└──────────────────────┴───────────────────────┴────────────────────┘

Delete Return Value:
{
  acknowledged: true,
  deletedCount: 2  // Number of documents deleted
}

Common Patterns:

1. Safe Delete:
   const docs = db.collection.find(filter);
   // Review docs...
   db.collection.deleteMany(filter);

2. Soft Delete:
   db.collection.updateOne(filter, {
     $set: { deleted: true, deletedAt: new Date() }
   });

3. Cascading Delete:
   session.startTransaction();
   db.orders.deleteMany({ customerId: id });
   db.customers.deleteOne({ _id: id });
   session.commitTransaction();

4. Batch Delete:
   while (db.collection.countDocuments(filter) > 0) {
     db.collection.deleteMany(filter).limit(1000);
   }

Performance Considerations:
- Delete operations acquire locks
- Large deleteMany() can be slow
- Consider batching for large datasets
- drop() is faster than deleteMany({})
- Indexes impact delete performance

Best Practices:
✓ Test filter with find() before delete
✓ Use transactions for multi-collection deletes
✓ Implement soft delete for critical data
✓ Batch large delete operations
✓ Monitor deletedCount return value
✓ Set up data retention policies

✗ Never use deleteMany({}) without confirmation
✗ Don't delete without testing filter first
✗ Avoid large single-batch deletes
✗ Don't forget to delete related documents
*/
