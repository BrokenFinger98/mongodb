/**
 * MongoDB Basics - Chapter 01: Your First Document
 *
 * Learning Objectives:
 * - Insert your first document into MongoDB
 * - Understand MongoDB document structure (JSON-like)
 * - View inserted documents
 * - Understand ObjectId (_id field)
 * - Work with basic CRUD operations (Create & Read)
 *
 * Prerequisites:
 * - Run 01-connection.js and 02-collection-basics.js first, OR
 * - Connect to MongoDB: mongosh
 *
 * Run this script with: mongosh < 03-first-document.js
 *
 * Key Concept:
 * A document in MongoDB is similar to a JSON object or a row in a SQL table.
 * Documents can have nested objects and arrays, giving them flexibility.
 */

// ============================================
// 1. Setup - Use Learning Database
// ============================================
print("=== MongoDB First Document Experience ===\n");

use learningdb;
print("Connected to: " + db.getName() + "\n");


// ============================================
// 2. Insert Your First Document
// ============================================
print("=== Inserting Your First Document ===\n");

// A document is a JSON-like object with key-value pairs
var firstUser = {
  name: "Alice Johnson",
  email: "alice@example.com",
  age: 28,
  city: "Seoul",
  isActive: true
};

// Insert the document into 'users' collection
// MongoDB will automatically create the collection if it doesn't exist
var insertResult = db.users.insertOne(firstUser);

print("Document inserted successfully!");
print("Inserted ID: " + insertResult.insertedId);


// ============================================
// 3. Insert Multiple Documents at Once
// ============================================
print("\n=== Inserting Multiple Documents ===\n");

// Insert multiple documents in one operation
var multipleUsers = [
  {
    name: "Bob Smith",
    email: "bob@example.com",
    age: 35,
    city: "Busan",
    isActive: true
  },
  {
    name: "Charlie Brown",
    email: "charlie@example.com",
    age: 22,
    city: "Daegu",
    isActive: false
  },
  {
    name: "Diana Prince",
    email: "diana@example.com",
    age: 30,
    city: "Incheon",
    isActive: true
  }
];

var insertManyResult = db.users.insertMany(multipleUsers);

print("Inserted " + insertManyResult.insertedIds.length + " documents");
print("Inserted IDs: " + JSON.stringify(insertManyResult.insertedIds));


// ============================================
// 4. Find All Documents
// ============================================
print("\n=== Finding All Documents ===\n");

// Retrieve all documents from the collection
// .find() returns a cursor; we can iterate or convert to array
var allUsers = db.users.find();

print("All users in collection:");
allUsers.forEach(function(user) {
  print("  - " + user.name + " (" + user.email + ") from " + user.city);
});


// ============================================
// 5. Count Documents
// ============================================
print("\n=== Counting Documents ===\n");

// Count the total number of documents
var totalUsers = db.users.countDocuments();
print("Total users in collection: " + totalUsers);


// ============================================
// 6. Find a Specific Document
// ============================================
print("\n=== Finding a Specific Document ===\n");

// Find the first document that matches the query
var specificUser = db.users.findOne({ name: "Alice Johnson" });

if (specificUser) {
  print("Found user:");
  print("  Name: " + specificUser.name);
  print("  Email: " + specificUser.email);
  print("  Age: " + specificUser.age);
  print("  City: " + specificUser.city);
  print("  Active: " + specificUser.isActive);
  print("  MongoDB ID: " + specificUser._id);
} else {
  print("User not found");
}


// ============================================
// 7. Understand the _id Field
// ============================================
print("\n=== Understanding the _id Field ===\n");

print("MongoDB automatically creates an '_id' field for each document.");
print("This serves as the primary key (unique identifier).\n");

// Show all documents with their IDs
print("All documents with their IDs:");
db.users.find().forEach(function(user) {
  print("  _id: " + user._id + " | Name: " + user.name);
});


// ============================================
// 8. Find Documents with Specific Criteria
// ============================================
print("\n=== Finding Documents with Conditions ===\n");

// Find all users older than 25
var olderUsers = db.users.find({ age: { $gt: 25 } });

print("Users older than 25:");
olderUsers.forEach(function(user) {
  print("  - " + user.name + " (Age: " + user.age + ")");
});


// ============================================
// 9. Find and Display as Formatted JSON
// ============================================
print("\n=== Full Document Details (Pretty Print) ===\n");

// Find one document and display all its details
var detailedUser = db.users.findOne({ city: "Seoul" });

print("Full details of user from Seoul:");
print(JSON.stringify(detailedUser, null, 2));


// ============================================
// 10. Collection Statistics
// ============================================
print("\n=== Collection Statistics ===\n");

var stats = db.users.stats();
print("Total documents: " + stats.count);
print("Average document size: " + Math.round(stats.avgObjSize) + " bytes");
print("Total storage size: " + stats.size + " bytes");


// ============================================
// 11. Update a Document
// ============================================
print("\n=== Updating a Document ===\n");

// Update Alice's information
db.users.updateOne(
  { name: "Alice Johnson" },  // find condition
  { $set: { age: 29, city: "Seoul" } }  // update operation
);

print("Updated Alice's age to 29");

// Show the updated document
var updatedAlice = db.users.findOne({ name: "Alice Johnson" });
print("Updated document: " + JSON.stringify(updatedAlice, null, 2));


// ============================================
// 12. Delete a Document
// ============================================
print("\n=== Deleting a Document ===\n");

print("Before deletion - Total users: " + db.users.countDocuments());

// Delete Charlie's document
db.users.deleteOne({ name: "Charlie Brown" });

print("Deleted Charlie Brown's document");
print("After deletion - Total users: " + db.users.countDocuments());


// ============================================
// Summary & Key Concepts
// ============================================
print("\n=== Key Takeaways ===");
print("1. Documents are JSON-like objects with flexible structure");
print("2. insertOne() adds a single document");
print("3. insertMany() adds multiple documents at once");
print("4. find() retrieves documents; findOne() gets the first match");
print("5. Every document has an '_id' field (primary key)");
print("6. _id is automatically generated as ObjectId if not provided");
print("7. countDocuments() returns the number of documents");
print("8. updateOne() modifies a document");
print("9. deleteOne() removes a document");
print("10. Queries use JSON syntax with operators like $gt, $set, etc.\n");

print("=== What's Next ===");
print("- Learn about more query operators in 03-queries");
print("- Master CRUD operations in 02-crud");
print("- Explore aggregation pipeline in 05-aggregation\n");
