/**
 * Chapter 04: Query Operators - Element Operators
 *
 * Operators covered:
 * - $exists: matches documents that have the specified field
 * - $type: selects documents if a field is of the specified BSON type
 */

// Switch to learning database
use learningdb;

// Clean up previous data
db.users.drop();

// Insert sample user data with varying field presence
db.users.insertMany([
    {
        userId: "USER-001",
        username: "hong123",
        email: "hong@example.com",
        age: 28,
        phoneNumber: "010-1234-5678",
        address: {
            city: "Seoul",
            zipcode: "12345"
        },
        hobbies: ["reading", "coding"],
        isPremium: true,
        registeredAt: new Date("2023-01-15")
    },
    {
        userId: "USER-002",
        username: "kim456",
        email: "kim@example.com",
        age: 35,
        // phoneNumber field is missing
        address: {
            city: "Busan",
            zipcode: "67890"
        },
        hobbies: ["gaming"],
        isPremium: false,
        registeredAt: new Date("2023-03-20")
    },
    {
        userId: "USER-003",
        username: "lee789",
        email: "lee@example.com",
        age: "42",  // Note: age is string, not number
        phoneNumber: "010-9876-5432",
        // address field is missing
        hobbies: ["music", "sports", "travel"],
        isPremium: true,
        registeredAt: new Date("2023-05-10")
    },
    {
        userId: "USER-004",
        username: "park321",
        email: null,  // email exists but is null
        age: 30,
        phoneNumber: "010-5555-6666",
        address: {
            city: "Incheon"
            // zipcode is missing
        },
        // hobbies field is missing
        isPremium: true,
        registeredAt: "2023-07-22"  // Note: string instead of Date
    },
    {
        userId: "USER-005",
        username: "choi654",
        // email field is completely missing
        age: 25,
        phoneNumber: "010-7777-8888",
        address: {
            city: "Daegu",
            zipcode: "11111"
        },
        hobbies: [],  // empty array
        isPremium: false,
        registeredAt: new Date("2023-09-05")
    }
]);

print("\n========================================");
print("1. $exists: true - Find documents with phoneNumber field");
print("SQL equivalent: WHERE phoneNumber IS NOT NULL");
print("========================================");
db.users.find(
    { phoneNumber: { $exists: true } },
    { userId: 1, username: 1, phoneNumber: 1, _id: 0 }
);

print("\n========================================");
print("2. $exists: false - Find documents without phoneNumber");
print("SQL equivalent: WHERE phoneNumber IS NULL");
print("Note: Also matches if field doesn't exist at all");
print("========================================");
db.users.find(
    { phoneNumber: { $exists: false } },
    { userId: 1, username: 1, _id: 0 }
);

print("\n========================================");
print("3. $exists with nested fields");
print("Find users with address.zipcode field");
print("========================================");
db.users.find(
    { "address.zipcode": { $exists: true } },
    { userId: 1, username: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("4. $exists: false with nested fields");
print("Find users without address.zipcode");
print("========================================");
db.users.find(
    { "address.zipcode": { $exists: false } },
    { userId: 1, username: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("5. Difference between null and $exists");
print("Find documents where email is null (includes missing fields)");
print("========================================");
db.users.find(
    { email: null },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n[Using $exists: true AND null value]");
print("Find documents where email field exists but is null");
db.users.find(
    { email: { $exists: true, $eq: null } },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n========================================");
print("6. $type with numeric code - Find string ages");
print("BSON type 2 = string");
print("========================================");
db.users.find(
    { age: { $type: 2 } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("7. $type with string alias - Find numeric ages");
print("More readable than numeric codes");
print("========================================");
db.users.find(
    { age: { $type: "number" } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("8. $type: 'int' vs 'double'");
print("Find 32-bit integers");
print("========================================");
db.users.find(
    { age: { $type: "int" } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("9. $type: 'date' - Find proper Date objects");
print("========================================");
db.users.find(
    { registeredAt: { $type: "date" } },
    { userId: 1, username: 1, registeredAt: 1, _id: 0 }
);

print("\n========================================");
print("10. $type with multiple types (array)");
print("Find documents where age is either string or number");
print("========================================");
db.users.find(
    { age: { $type: ["string", "number"] } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("11. $type: 'array' - Check if field is an array");
print("========================================");
db.users.find(
    { hobbies: { $type: "array" } },
    { userId: 1, username: 1, hobbies: 1, _id: 0 }
);

print("\n========================================");
print("12. $type: 'object' - Check nested documents");
print("========================================");
db.users.find(
    { address: { $type: "object" } },
    { userId: 1, username: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("13. $type: 'null' - Explicitly find null values");
print("========================================");
db.users.find(
    { email: { $type: "null" } },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n========================================");
print("14. Combining $exists and $type");
print("Find users with email that is a string (not null, not missing)");
print("========================================");
db.users.find(
    {
        email: {
            $exists: true,
            $type: "string"
        }
    },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n========================================");
print("15. Real-world: Data quality check");
print("Find documents with incorrect data types");
print("age should be number, registeredAt should be Date");
print("========================================");
print("\n[Ages that are not numbers]");
db.users.find(
    { age: { $exists: true, $not: { $type: "number" } } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n[Registration dates that are not Date objects]");
db.users.find(
    { registeredAt: { $exists: true, $not: { $type: "date" } } },
    { userId: 1, username: 1, registeredAt: 1, _id: 0 }
);

print("\n========================================");
print("16. Real-world: Find incomplete profiles");
print("Users missing required fields: email or address");
print("========================================");
db.users.find(
    {
        $or: [
            { email: { $exists: false } },
            { email: null },
            { address: { $exists: false } }
        ]
    },
    { userId: 1, username: 1, email: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("Common BSON Types Reference:");
print("========================================");
print("1 = double (64-bit floating point)");
print("2 = string");
print("3 = object (embedded document)");
print("4 = array");
print("7 = objectId");
print("8 = bool");
print("9 = date");
print("10 = null");
print("16 = int (32-bit integer)");
print("18 = long (64-bit integer)");
print("");
print("Use string aliases for better readability:");
print("'double', 'string', 'object', 'array', 'objectId', 'bool', 'date', 'null', 'int', 'long'");

print("\n========================================");
print("Expected Output Summary:");
print("========================================");
print("- Total users: 5");
print("- Users with phoneNumber: 4");
print("- Users without phoneNumber: 1 (USER-002)");
print("- Users with email field but null value: 1 (USER-004)");
print("- Users with string age: 1 (USER-003)");
print("- Users with numeric age: 4");
print("- Users with Date type registeredAt: 4");
print("- Users with string type registeredAt: 1 (USER-004)");
