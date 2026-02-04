/**
 * 03-update-examples.js
 *
 * Topic: Update Operations (updateOne, updateMany, replaceOne)
 * Learning objectives:
 * - Update single document with updateOne()
 * - Update multiple documents with updateMany()
 * - Replace entire document with replaceOne()
 * - Master Update Operators: $set, $inc, $mul, $unset, $rename
 * - Array Update Operators: $push, $pull, $addToSet, $pop
 * - Advanced operators: $currentDate, $min, $max
 *
 * RDB Comparison:
 * - updateOne() ≈ UPDATE table SET ... WHERE ... LIMIT 1
 * - updateMany() ≈ UPDATE table SET ... WHERE ...
 * - replaceOne() ≈ UPDATE table SET all_columns WHERE ...
 */

// ========================================
// Setup: Ensure sample data exists
// ========================================

use learning;

if (db.products.countDocuments() === 0) {
    print("WARNING: No sample data found. Please run 01-insert-examples.js first.");
    quit();
}

print("\n=== Update Examples Started ===\n");

// ========================================
// Example 1: updateOne() - Single Document
// ========================================

print("--- Example 1: updateOne() with $set ---");

// $set: Set field value (creates field if not exists)
const updateResult1 = db.products.updateOne(
    { name: "Laptop" },           // filter
    { $set: { price: 1400000 } }  // update
);

print("Matched: " + updateResult1.matchedCount);
print("Modified: " + updateResult1.modifiedCount);

// Verify the update
const updatedLaptop = db.products.findOne({ name: "Laptop" });
print("Updated price: " + updatedLaptop.price);

// RDB Comparison:
// UPDATE products SET price = 1400000 WHERE name = 'Laptop' LIMIT 1;

// ========================================
// Example 2: $set Multiple Fields
// ========================================

print("\n--- Example 2: $set Multiple Fields ---");

// Update multiple fields at once
db.products.updateOne(
    { name: "Mouse" },
    {
        $set: {
            price: 27000,
            stock: 45,
            updatedAt: new Date(),
            discount: 10  // new field
        }
    }
);

print("Mouse updated:");
printjson(db.products.findOne({ name: "Mouse" }));

// RDB Comparison:
// UPDATE products
// SET price = 27000, stock = 45, updated_at = NOW(), discount = 10
// WHERE name = 'Mouse';

// ========================================
// Example 3: updateMany() - Multiple Documents
// ========================================

print("\n--- Example 3: updateMany() ---");

// Update all electronics products
const updateResult3 = db.products.updateMany(
    { category: "Electronics" },
    {
        $set: {
            taxRate: 0.1,
            updatedAt: new Date()
        }
    }
);

print("Matched: " + updateResult3.matchedCount);
print("Modified: " + updateResult3.modifiedCount);

// Verify
print("Electronics with taxRate:");
db.products.find({ category: "Electronics" }, { name: 1, taxRate: 1 })
    .forEach(function(p) {
        print("  - " + p.name + ": " + (p.taxRate * 100) + "%");
    });

// RDB Comparison:
// UPDATE products SET tax_rate = 0.1 WHERE category = 'Electronics';

// ========================================
// Example 4: $inc - Increment/Decrement
// ========================================

print("\n--- Example 4: $inc Operator ---");

// Decrease stock by 3 (stock -= 3)
db.products.updateOne(
    { name: "Laptop" },
    { $inc: { stock: -3 } }
);

// Increase view count
db.products.updateOne(
    { name: "Laptop" },
    { $inc: { viewCount: 1 } }  // creates field if not exists, starts at 0
);

const laptop = db.products.findOne({ name: "Laptop" });
print("Laptop stock: " + laptop.stock);
print("Laptop views: " + laptop.viewCount);

// Simulate multiple product purchases
print("\nSimulating 5 orders...");
for (let i = 0; i < 5; i++) {
    db.products.updateOne(
        { name: "Mouse" },
        { $inc: { stock: -1, soldCount: 1 } }
    );
}

const mouse = db.products.findOne({ name: "Mouse" });
print("Mouse stock: " + mouse.stock);
print("Mouse sold: " + mouse.soldCount);

// RDB Comparison:
// UPDATE products SET stock = stock - 3 WHERE name = 'Laptop';
// UPDATE products SET view_count = view_count + 1 WHERE name = 'Laptop';

// ========================================
// Example 5: $mul - Multiply
// ========================================

print("\n--- Example 5: $mul Operator ---");

// Apply 10% price increase to all furniture (price *= 1.1)
db.products.updateMany(
    { category: "Furniture" },
    { $mul: { price: 1.1 } }
);

print("Furniture prices after 10% increase:");
db.products.find({ category: "Furniture" }, { name: 1, price: 1 })
    .forEach(function(p) {
        print("  - " + p.name + ": " + Math.round(p.price) + "원");
    });

// RDB Comparison:
// UPDATE products SET price = price * 1.1 WHERE category = 'Furniture';

// ========================================
// Example 6: $unset - Remove Fields
// ========================================

print("\n--- Example 6: $unset Operator ---");

// Remove discount field from Mouse
db.products.updateOne(
    { name: "Mouse" },
    { $unset: { discount: "" } }  // value doesn't matter
);

print("Mouse after removing discount:");
const mouseAfterUnset = db.products.findOne({ name: "Mouse" });
print("Has discount field: " + ("discount" in mouseAfterUnset));

// RDB Comparison:
// ALTER TABLE products DROP COLUMN discount; (schema change)
// OR UPDATE products SET discount = NULL; (but field still exists)

// ========================================
// Example 7: $rename - Rename Field
// ========================================

print("\n--- Example 7: $rename Operator ---");

// Add viewCount field to products without it
db.products.updateMany(
    { viewCount: { $exists: false } },
    { $set: { views: 0 } }
);

// Rename views to viewCount
db.products.updateMany(
    {},
    { $rename: { "views": "viewCount" } }
);

print("Field renamed successfully");

// RDB Comparison:
// ALTER TABLE products RENAME COLUMN views TO view_count;

// ========================================
// Example 8: $min and $max
// ========================================

print("\n--- Example 8: $min and $max Operators ---");

// $min: Update only if new value is LESS than current
db.products.updateOne(
    { name: "Laptop" },
    { $min: { lowestPrice: 1400000 } }
);

db.products.updateOne(
    { name: "Laptop" },
    { $min: { lowestPrice: 1350000 } }  // This will update (smaller)
);

// $max: Update only if new value is GREATER than current
db.products.updateOne(
    { name: "Laptop" },
    { $max: { highestPrice: 1500000 } }
);

const laptopPrices = db.products.findOne(
    { name: "Laptop" },
    { lowestPrice: 1, highestPrice: 1, _id: 0 }
);
print("Laptop price tracking:");
printjson(laptopPrices);

// Use case: Track min/max without conditional logic

// ========================================
// Example 9: $currentDate
// ========================================

print("\n--- Example 9: $currentDate Operator ---");

// Set lastModified to current timestamp
db.products.updateOne(
    { name: "Monitor" },
    { $currentDate: { lastModified: true } }
);

// Set with specific type
db.products.updateOne(
    { name: "Monitor" },
    {
        $currentDate: {
            lastModified: { $type: "timestamp" },
            lastModifiedDate: { $type: "date" }
        }
    }
);

const monitor = db.products.findOne({ name: "Monitor" });
print("Monitor lastModified: " + monitor.lastModified);

// RDB Comparison:
// UPDATE products SET last_modified = NOW() WHERE name = 'Monitor';

// ========================================
// Example 10: $push - Add to Array
// ========================================

print("\n--- Example 10: $push Operator ---");

// Add single tag to array
db.products.updateOne(
    { name: "Laptop" },
    { $push: { tags: "bestseller" } }
);

// Add multiple tags with $each
db.products.updateOne(
    { name: "Laptop" },
    { $push: { tags: { $each: ["premium", "recommended"] } } }
);

const laptopTags = db.products.findOne({ name: "Laptop" }, { tags: 1 });
print("Laptop tags: " + laptopTags.tags.join(", "));

// Add review to product
db.products.updateOne(
    { name: "Mouse" },
    {
        $push: {
            reviews: {
                user: "김철수",
                rating: 5,
                comment: "가성비 좋아요!",
                date: new Date()
            }
        }
    }
);

print("\nMouse reviews:");
const mouseReviews = db.products.findOne({ name: "Mouse" }, { reviews: 1 });
if (mouseReviews.reviews) {
    mouseReviews.reviews.forEach(function(review) {
        print("  - " + review.user + ": " + review.rating + "⭐ - " + review.comment);
    });
}

// RDB Comparison: Requires separate reviews table with FK
// INSERT INTO reviews (product_id, user, rating, comment) VALUES (...);

// ========================================
// Example 11: $pull - Remove from Array
// ========================================

print("\n--- Example 11: $pull Operator ---");

// Remove specific tag
db.products.updateOne(
    { name: "Laptop" },
    { $pull: { tags: "portable" } }
);

print("Laptop tags after pull:");
const laptopAfterPull = db.products.findOne({ name: "Laptop" }, { tags: 1 });
print("  " + laptopAfterPull.tags.join(", "));

// Remove all tags matching condition
db.products.updateOne(
    { name: "Laptop" },
    { $pull: { tags: { $in: ["computer", "portable"] } } }
);

// RDB Comparison: DELETE FROM product_tags WHERE tag IN ('computer', 'portable');

// ========================================
// Example 12: $addToSet - Add Unique to Array
// ========================================

print("\n--- Example 12: $addToSet Operator ---");

// Add tag only if not already present
db.products.updateOne(
    { name: "Keyboard" },
    { $addToSet: { tags: "wireless" } }
);

// Try to add again (won't duplicate)
db.products.updateOne(
    { name: "Keyboard" },
    { $addToSet: { tags: "wireless" } }
);

// Add multiple unique values
db.products.updateOne(
    { name: "Keyboard" },
    { $addToSet: { tags: { $each: ["wireless", "ergonomic", "RGB"] } } }
);

const keyboardTags = db.products.findOne({ name: "Keyboard" }, { tags: 1 });
print("Keyboard tags (no duplicates): " + keyboardTags.tags.join(", "));

// $push vs $addToSet
// $push: Always adds (allows duplicates)
// $addToSet: Adds only if not exists (ensures uniqueness)

// ========================================
// Example 13: $pop - Remove First/Last from Array
// ========================================

print("\n--- Example 13: $pop Operator ---");

// Add some tags first
db.products.updateOne(
    { name: "Monitor" },
    { $push: { tags: { $each: ["display", "4K", "HDR", "curved"] } } }
);

print("Monitor tags before pop:");
let monitorTags = db.products.findOne({ name: "Monitor" }, { tags: 1 });
print("  " + monitorTags.tags.join(", "));

// Remove last element ($pop: 1)
db.products.updateOne(
    { name: "Monitor" },
    { $pop: { tags: 1 } }
);

print("After removing last tag:");
monitorTags = db.products.findOne({ name: "Monitor" }, { tags: 1 });
print("  " + monitorTags.tags.join(", "));

// Remove first element ($pop: -1)
db.products.updateOne(
    { name: "Monitor" },
    { $pop: { tags: -1 } }
);

print("After removing first tag:");
monitorTags = db.products.findOne({ name: "Monitor" }, { tags: 1 });
print("  " + monitorTags.tags.join(", "));

// ========================================
// Example 14: replaceOne() - Replace Entire Document
// ========================================

print("\n--- Example 14: replaceOne() ---");

// Get current document _id
const deskId = db.products.findOne({ name: "Desk" })._id;

// Replace entire document (keeps _id)
db.products.replaceOne(
    { _id: deskId },
    {
        name: "Standing Desk",
        price: 450000,
        category: "Furniture",
        stock: 8,
        features: ["height-adjustable", "electric", "memory-preset"],
        createdAt: new Date()
    }
);

print("Replaced document:");
printjson(db.products.findOne({ _id: deskId }));

// WARNING: All old fields are gone except _id!
// Notice: tags, dimensions, updatedAt, etc. are removed

// RDB Comparison:
// UPDATE products SET
//   name='Standing Desk', price=450000, category='Furniture',
//   stock=8, features='...'  -- Must specify ALL columns
// WHERE id = <desk_id>;

// ========================================
// Example 15: Upsert - Update or Insert
// ========================================

print("\n--- Example 15: Upsert Option ---");

// upsert: true - Insert if not found, update if found
const upsertResult = db.products.updateOne(
    { name: "Webcam" },  // doesn't exist
    {
        $set: {
            price: 120000,
            category: "Electronics",
            stock: 20,
            createdAt: new Date()
        }
    },
    { upsert: true }  // CREATE if not found
);

print("Upserted: " + upsertResult.upsertedCount);
print("Upserted ID: " + upsertResult.upsertedId);

// Try again (will update this time)
const upsertResult2 = db.products.updateOne(
    { name: "Webcam" },
    { $set: { stock: 25 } },
    { upsert: true }
);

print("Matched: " + upsertResult2.matchedCount);
print("Modified: " + upsertResult2.modifiedCount);

// RDB Comparison:
// INSERT INTO products (...) VALUES (...)
// ON DUPLICATE KEY UPDATE ...  (MySQL)
// ON CONFLICT (...) DO UPDATE  (PostgreSQL)

// ========================================
// Example 16: Complex Update - Multiple Operators
// ========================================

print("\n--- Example 16: Multiple Operators ---");

// Use multiple operators in one update
db.products.updateOne(
    { name: "Laptop" },
    {
        $set: { category: "Computers", featured: true },
        $inc: { viewCount: 10 },
        $push: { tags: "hot-deal" },
        $currentDate: { lastModified: true },
        $max: { peakPrice: 1500000 }
    }
);

print("Laptop after complex update:");
printjson(db.products.findOne({ name: "Laptop" }));

// You can combine multiple update operators!
// But you CANNOT use same operator twice in one update

// ========================================
// Example 17: Update Order Status
// ========================================

print("\n--- Example 17: Real-world Example - Order Status ---");

// Find pending order and update to processing
const pendingOrder = db.orders.findOne({ status: "pending" });
if (pendingOrder) {
    db.orders.updateOne(
        { _id: pendingOrder._id },
        {
            $set: {
                status: "processing",
                processedAt: new Date()
            },
            $push: {
                statusHistory: {
                    status: "processing",
                    timestamp: new Date(),
                    note: "Order is being processed"
                }
            }
        }
    );

    print("Order " + pendingOrder.orderNumber + " updated to processing");
}

// Complete an order
if (pendingOrder) {
    db.orders.updateOne(
        { _id: pendingOrder._id },
        {
            $set: {
                status: "completed",
                completedAt: new Date()
            },
            $push: {
                statusHistory: {
                    status: "completed",
                    timestamp: new Date(),
                    note: "Order delivered successfully"
                }
            }
        }
    );

    print("Order " + pendingOrder.orderNumber + " completed");
    print("Status history:");
    const order = db.orders.findOne({ _id: pendingOrder._id });
    if (order.statusHistory) {
        order.statusHistory.forEach(function(h) {
            print("  - " + h.status + " at " + h.timestamp);
        });
    }
}

// ========================================
// Verification
// ========================================

print("\n=== Update Summary ===");
print("Total products: " + db.products.countDocuments());
print("Products with reviews: " + db.products.countDocuments({ reviews: { $exists: true } }));
print("Featured products: " + db.products.countDocuments({ featured: true }));

print("\n=== Update Examples Completed ===\n");

// ========================================
// Key Takeaways
// ========================================

/*
Update Operators Summary:

Field Operators:
- $set: Set field value (creates if not exists)
- $unset: Remove field from document
- $inc: Increment/decrement numeric value
- $mul: Multiply numeric value
- $min: Update only if new value is less
- $max: Update only if new value is greater
- $rename: Rename field name
- $currentDate: Set to current date/timestamp

Array Operators:
- $push: Add element to array (allows duplicates)
- $pull: Remove all matching elements from array
- $addToSet: Add element only if not exists (unique)
- $pop: Remove first (-1) or last (1) element
- $: Positional operator (for matched array element)

Update Methods:
- updateOne(): Update first matching document
- updateMany(): Update all matching documents
- replaceOne(): Replace entire document (keeps _id)
- Options: { upsert: true } - Insert if not found

RDB vs MongoDB Update:
┌─────────────────────┬──────────────────────┬───────────────────────┐
│ Operation           │ RDB                  │ MongoDB               │
├─────────────────────┼──────────────────────┼───────────────────────┤
│ Update one          │ UPDATE ... LIMIT 1   │ updateOne()           │
│ Update many         │ UPDATE ...           │ updateMany()          │
│ Set field           │ SET col = val        │ {$set: {field: val}}  │
│ Increment           │ SET col = col + 1    │ {$inc: {field: 1}}    │
│ Multiply            │ SET col = col * 1.1  │ {$mul: {field: 1.1}}  │
│ Remove field        │ SET col = NULL       │ {$unset: {field: ""}} │
│ Current timestamp   │ SET col = NOW()      │ {$currentDate: ...}   │
│ Array append        │ Separate table+FK    │ {$push: {arr: val}}   │
│ Array remove        │ DELETE FROM ...      │ {$pull: {arr: val}}   │
│ Replace all columns │ UPDATE SET all cols  │ replaceOne()          │
│ Upsert              │ ON DUPLICATE KEY...  │ {upsert: true}        │
└─────────────────────┴──────────────────────┴───────────────────────┘

Best Practices:
1. Use $set for specific field updates (not replaceOne)
2. Use $inc for counters (atomic operation)
3. Use $addToSet for unique arrays
4. Use $push for ordered arrays (logs, history)
5. Use updateOne for single document updates
6. Use updateMany for bulk updates (be careful!)
7. Always check matchedCount and modifiedCount
8. Use upsert for "create or update" patterns
*/
