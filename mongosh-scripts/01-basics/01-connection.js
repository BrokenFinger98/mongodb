/**
 * MongoDB Basics - Chapter 01: Connection & Database Exploration
 *
 * Learning Objectives:
 * - How to connect to MongoDB using mongosh
 * - How to check available databases
 * - How to switch to a specific database
 * - Basic database information commands
 *
 * Prerequisites:
 * - MongoDB server running on localhost:27017 (default)
 * - mongosh command-line tool installed
 *
 * Run this script with: mongosh < 01-connection.js
 * Or paste commands one by one in mongosh shell
 */

// ============================================
// 1. Check MongoDB Version
// ============================================
print("=== MongoDB Connection & Version Info ===\n");

// Display the version of MongoDB you're connected to
db.version();


// ============================================
// 2. List All Available Databases
// ============================================
print("\n=== Listing All Available Databases ===\n");

// Show all databases in the MongoDB instance
// By default, MongoDB creates these system databases:
// - admin: administrative database
// - config: configuration database
// - local: local database (doesn't replicate)
show dbs;


// ============================================
// 3. Check Current Database
// ============================================
print("\n=== Current Database ===\n");

// When you start mongosh without specifying a database,
// you're connected to the 'test' database by default
db;
print("Current database: " + db.getName());


// ============================================
// 4. Switch to a Specific Database
// ============================================
print("\n=== Switching Databases ===\n");

// Switch to a database called 'learningdb'
// If the database doesn't exist, MongoDB will create it
// when you first insert data into a collection
use learningdb;

print("Switched to database: " + db.getName());


// ============================================
// 5. Get Database Statistics
// ============================================
print("\n=== Database Statistics ===\n");

// Display statistics about the current database
// This shows:
// - Number of collections
// - Number of data files
// - Total storage size
// - Indexes information
db.stats();


// ============================================
// 6. List Collections in Current Database
// ============================================
print("\n=== Collections in Current Database ===\n");

// List all collections in the current database
// Since we just created 'learningdb', it should be empty
show collections;


// ============================================
// 7. Get Database Server Info
// ============================================
print("\n=== Server Information ===\n");

// Get detailed server status information
db.serverStatus();


// ============================================
// Summary
// ============================================
print("\n=== Key Takeaways ===");
print("1. 'show dbs' lists all databases");
print("2. 'db' shows current database");
print("3. 'use databaseName' switches to a database");
print("4. 'db.stats()' shows database statistics");
print("5. 'show collections' lists all collections in current database");
print("6. MongoDB auto-creates databases when you insert data\n");
