/**
 * MongoDB Basics - Chapter 01: Collections & Database Operations
 *
 * Learning Objectives:
 * - Understand what collections are (analogous to tables in SQL)
 * - How to create collections explicitly
 * - How to view collection information
 * - How to get database statistics
 * - Understanding implicit vs explicit collection creation
 *
 * Prerequisites:
 * - Run 01-connection.js first OR
 * - Connect to MongoDB with: mongosh
 *
 * Run this script with: mongosh < 02-collection-basics.js
 */

// ============================================
// 1. Switch to Learning Database
// ============================================
print("=== Setting Up Learning Database ===\n");

// Ensure we're working with the learning database
use learningdb;

print("Connected to: " + db.getName() + "\n");


// ============================================
// 2. View Current Collections
// ============================================
print("=== Current Collections ===\n");

// List all collections in the database
// If database is new, it should be empty
show collections;


// ============================================
// 3. Create a Collection Explicitly
// ============================================
print("\n=== Creating Collections Explicitly ===\n");

// Method 1: Create a simple collection
// db.createCollection(collectionName)
db.createCollection("users");
print("Created collection: users");

// Method 2: Create a collection with options
// You can specify validation rules, size limits, etc.
db.createCollection("products", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "price"],
      properties: {
        name: {
          bsonType: "string",
          description: "Product name (required)"
        },
        price: {
          bsonType: ["double", "int"],
          description: "Product price in currency (required)"
        }
      }
    }
  }
});
print("Created collection: products (with schema validation)");

// Method 3: Create another simple collection
db.createCollection("orders");
print("Created collection: orders");


// ============================================
// 4. List Collections Again
// ============================================
print("\n=== Collections After Creation ===\n");

show collections;


// ============================================
// 5. Get Information About a Specific Collection
// ============================================
print("\n=== Collection Information ===\n");

// Get detailed information about a collection
print("--- Users Collection Stats ---");
db.users.stats();

print("\n--- Products Collection Stats ---");
db.products.stats();


// ============================================
// 6. Get Database Statistics
// ============================================
print("\n=== Full Database Statistics ===\n");

// Get overall statistics for the entire database
// Shows total size, number of collections, indexes, etc.
db.stats();


// ============================================
// 7. Drop/Delete a Collection
// ============================================
print("\n=== Dropping a Collection ===\n");

// Remove the 'orders' collection
// This deletes all documents and metadata
db.orders.drop();
print("Dropped collection: orders");

// Verify it's gone
print("Collections after dropping orders:");
show collections;


// ============================================
// 8. Get All Collection Names
// ============================================
print("\n=== All Collection Names ===\n");

// Get an array of all collection names
var collectionNames = db.getCollectionNames();
print("Collection names: " + JSON.stringify(collectionNames));


// ============================================
// 9. Rename a Collection
// ============================================
print("\n=== Renaming a Collection ===\n");

// Create a temporary collection to demonstrate rename
db.createCollection("tempCollection");
print("Created: tempCollection");

// Rename it to something else
db.tempCollection.renameCollection("renamedCollection");
print("Renamed tempCollection to renamedCollection");

show collections;


// ============================================
// Summary
// ============================================
print("\n=== Key Takeaways ===");
print("1. 'show collections' lists all collections in the database");
print("2. 'db.createCollection(name)' explicitly creates a collection");
print("3. Collections are auto-created when you insert data");
print("4. 'db.collectionName.stats()' shows collection statistics");
print("5. 'db.stats()' shows database-wide statistics");
print("6. 'db.collectionName.drop()' deletes a collection");
print("7. 'db.getCollectionNames()' returns array of collection names\n");
