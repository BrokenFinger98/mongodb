/**
 * Chapter 04: Query Operators - Sort, Limit, Skip
 *
 * Query modifiers covered:
 * - sort(): order results by field(s)
 * - limit(): restrict number of documents returned
 * - skip(): skip specified number of documents
 * - Pagination patterns
 * - Performance considerations
 */

// Switch to learning database
use learningdb;

// Clean up previous data
db.employees.drop();

// Insert sample employee data
db.employees.insertMany([
    {
        employeeId: "E001",
        name: "Hong Gildong",
        department: "Engineering",
        position: "Senior Developer",
        salary: 85000000,
        joinDate: new Date("2020-03-15"),
        performance: { rating: 4.5, reviewDate: new Date("2023-12-01") },
        skills: ["Java", "Spring", "MongoDB"],
        age: 32
    },
    {
        employeeId: "E002",
        name: "Kim Younghee",
        department: "Engineering",
        position: "Tech Lead",
        salary: 95000000,
        joinDate: new Date("2018-07-01"),
        performance: { rating: 4.8, reviewDate: new Date("2023-12-01") },
        skills: ["Python", "Machine Learning", "AWS"],
        age: 35
    },
    {
        employeeId: "E003",
        name: "Lee Cheolsu",
        department: "Engineering",
        position: "Junior Developer",
        salary: 50000000,
        joinDate: new Date("2023-01-10"),
        performance: { rating: 4.0, reviewDate: new Date("2023-12-01") },
        skills: ["JavaScript", "React", "Node.js"],
        age: 26
    },
    {
        employeeId: "E004",
        name: "Park Jimin",
        department: "Marketing",
        position: "Marketing Manager",
        salary: 72000000,
        joinDate: new Date("2019-05-20"),
        performance: { rating: 4.6, reviewDate: new Date("2023-12-01") },
        skills: ["Marketing", "Analytics", "SEO"],
        age: 31
    },
    {
        employeeId: "E005",
        name: "Choi Minsoo",
        department: "Engineering",
        position: "Senior Developer",
        salary: 88000000,
        joinDate: new Date("2019-11-01"),
        performance: { rating: 4.7, reviewDate: new Date("2023-12-01") },
        skills: ["Go", "Kubernetes", "Docker"],
        age: 33
    },
    {
        employeeId: "E006",
        name: "Jung Sora",
        department: "Sales",
        position: "Sales Director",
        salary: 105000000,
        joinDate: new Date("2017-02-15"),
        performance: { rating: 4.9, reviewDate: new Date("2023-12-01") },
        skills: ["Sales", "Negotiation", "Leadership"],
        age: 38
    },
    {
        employeeId: "E007",
        name: "Yoon Taehyun",
        department: "Engineering",
        position: "DevOps Engineer",
        salary: 78000000,
        joinDate: new Date("2021-08-10"),
        performance: { rating: 4.4, reviewDate: new Date("2023-12-01") },
        skills: ["Linux", "CI/CD", "Terraform"],
        age: 29
    },
    {
        employeeId: "E008",
        name: "Song Jihye",
        department: "HR",
        position: "HR Manager",
        salary: 68000000,
        joinDate: new Date("2020-06-01"),
        performance: { rating: 4.5, reviewDate: new Date("2023-12-01") },
        skills: ["HR", "Recruiting", "Training"],
        age: 30
    },
    {
        employeeId: "E009",
        name: "Kang Minho",
        department: "Engineering",
        position: "Junior Developer",
        salary: 52000000,
        joinDate: new Date("2023-03-15"),
        performance: { rating: 3.8, reviewDate: new Date("2023-12-01") },
        skills: ["Java", "Spring Boot", "MySQL"],
        age: 25
    },
    {
        employeeId: "E010",
        name: "Lim Soyeon",
        department: "Marketing",
        position: "Content Creator",
        salary: 55000000,
        joinDate: new Date("2022-04-20"),
        performance: { rating: 4.3, reviewDate: new Date("2023-12-01") },
        skills: ["Writing", "Social Media", "Design"],
        age: 27
    }
]);

print("\n========================================");
print("1. sort() - Single field ascending");
print("SQL: SELECT * FROM employees ORDER BY salary ASC");
print("Note: 1 = ascending, -1 = descending");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: 1 });

print("\n========================================");
print("2. sort() - Single field descending");
print("SQL: SELECT * FROM employees ORDER BY salary DESC");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 });

print("\n========================================");
print("3. sort() - Multiple fields");
print("SQL: SELECT * FROM employees ORDER BY department ASC, salary DESC");
print("First by department (ascending), then by salary (descending)");
print("========================================");
db.employees.find(
    {},
    { name: 1, department: 1, salary: 1, _id: 0 }
).sort({ department: 1, salary: -1 });

print("\n========================================");
print("4. sort() - Nested field");
print("SQL: SELECT * FROM employees ORDER BY performance.rating DESC");
print("========================================");
db.employees.find(
    {},
    { name: 1, "performance.rating": 1, _id: 0 }
).sort({ "performance.rating": -1 });

print("\n========================================");
print("5. sort() - Date field");
print("SQL: SELECT * FROM employees ORDER BY joinDate DESC");
print("Newest employees first");
print("========================================");
db.employees.find(
    {},
    { name: 1, joinDate: 1, _id: 0 }
).sort({ joinDate: -1 });

print("\n========================================");
print("6. limit() - Restrict number of results");
print("SQL: SELECT * FROM employees LIMIT 3");
print("Get first 3 documents");
print("========================================");
db.employees.find(
    {},
    { name: 1, department: 1, _id: 0 }
).limit(3);

print("\n========================================");
print("7. sort() + limit() - Top N pattern");
print("SQL: SELECT * FROM employees ORDER BY salary DESC LIMIT 3");
print("Get top 3 highest-paid employees");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(3);

print("\n========================================");
print("8. skip() - Skip first N documents");
print("SQL: SELECT * FROM employees OFFSET 5");
print("Skip first 5 documents");
print("========================================");
db.employees.find(
    {},
    { name: 1, department: 1, _id: 0 }
).skip(5);

print("\n========================================");
print("9. Pagination pattern: skip() + limit()");
print("SQL: SELECT * FROM employees LIMIT 3 OFFSET 3");
print("Page 2: Skip first 3, take next 3");
print("========================================");
const pageSize = 3;
const page = 2;  // 0-based: page 0, 1, 2, ...
db.employees.find(
    {},
    { name: 1, department: 1, salary: 1, _id: 0 }
).sort({ name: 1 })
 .skip((page - 1) * pageSize)
 .limit(pageSize);

print("\n========================================");
print("10. Pagination with sorting");
print("Get page 2 of employees sorted by salary (descending)");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 })
 .skip(3)
 .limit(3);

print("\n========================================");
print("11. Query + Sort + Limit");
print("SQL: SELECT * FROM employees WHERE department = 'Engineering' ORDER BY salary DESC LIMIT 3");
print("Top 3 engineers by salary");
print("========================================");
db.employees.find(
    { department: "Engineering" },
    { name: 1, position: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(3);

print("\n========================================");
print("12. Method chaining order (logical vs execution)");
print("Note: MongoDB optimizes the order internally");
print("All three are equivalent:");
print("========================================");
print("\n[Version 1: sort → limit → skip]");
db.employees.find({}, { name: 1, _id: 0 })
    .sort({ name: 1 })
    .limit(2)
    .skip(2);

print("\n[Version 2: limit → skip → sort (same result)]");
db.employees.find({}, { name: 1, _id: 0 })
    .limit(2)
    .skip(2)
    .sort({ name: 1 });

print("\nNote: MongoDB internally executes in optimal order: sort → skip → limit");

print("\n========================================");
print("13. Real-world: Employee leaderboard");
print("Top 5 performers by rating");
print("========================================");
db.employees.find(
    {},
    {
        name: 1,
        department: 1,
        "performance.rating": 1,
        _id: 0
    }
).sort({ "performance.rating": -1 }).limit(5);

print("\n========================================");
print("14. Real-world: Recent hires");
print("5 most recently joined employees");
print("========================================");
db.employees.find(
    {},
    {
        name: 1,
        department: 1,
        joinDate: 1,
        _id: 0
    }
).sort({ joinDate: -1 }).limit(5);

print("\n========================================");
print("15. Real-world: Department salary analysis");
print("Top 2 earners in Engineering department");
print("========================================");
db.employees.find(
    { department: "Engineering" },
    {
        name: 1,
        position: 1,
        salary: 1,
        _id: 0
    }
).sort({ salary: -1 }).limit(2);

print("\n========================================");
print("16. Real-world: Pagination helper function");
print("========================================");
function getPage(collection, query, projection, sortField, page, pageSize) {
    const skip = (page - 1) * pageSize;
    return collection.find(query, projection)
        .sort(sortField)
        .skip(skip)
        .limit(pageSize)
        .toArray();
}

print("Getting page 2 of Engineering employees:");
const engineeringPage2 = getPage(
    db.employees,
    { department: "Engineering" },
    { name: 1, salary: 1, _id: 0 },
    { salary: -1 },
    2,
    2
);
printjson(engineeringPage2);

print("\n========================================");
print("17. Performance consideration: Using indexes");
print("Create index on commonly sorted field");
print("========================================");
db.employees.createIndex({ salary: -1 });
print("Index created on salary (descending)");

// Now queries sorting by salary will be faster
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(5);

print("\n========================================");
print("18. Performance: Compound index for sort + filter");
print("When filtering and sorting, create compound index");
print("========================================");
db.employees.createIndex({ department: 1, salary: -1 });
print("Compound index created: department (asc) + salary (desc)");

// Optimized query
db.employees.find(
    { department: "Engineering" },
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(3);

print("\n========================================");
print("19. Count with pagination");
print("Total count + paginated results");
print("========================================");
const query = { department: "Engineering" };
const totalCount = db.employees.countDocuments(query);
const results = db.employees.find(
    query,
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).skip(0).limit(3).toArray();

print(`Total Engineering employees: ${totalCount}`);
print(`Showing page 1 (${results.length} results):`);
printjson(results);

print("\n========================================");
print("20. Pagination best practices");
print("========================================");
print("DO:");
print("  - Always use sort() with skip() for consistent pagination");
print("  - Create indexes on sort fields for performance");
print("  - Use compound indexes for filter + sort queries");
print("  - Consider cursor-based pagination for large datasets");
print("  - Return total count separately for UI pagination");
print("");
print("DON'T:");
print("  - Use skip() with large offsets (slow for deep pagination)");
print("  - Skip creating indexes on frequently sorted fields");
print("  - Forget to sort when using skip() (results may vary)");
print("");
print("For large datasets (skip > 1000), consider:");
print("  - Cursor-based pagination using _id or indexed field");
print("  - Example: find({ _id: { $gt: lastSeenId } }).limit(pageSize)");

print("\n========================================");
print("21. Alternative: Cursor-based pagination");
print("Better for large datasets");
print("========================================");
print("\n[First page]");
const firstPage = db.employees.find(
    {},
    { employeeId: 1, name: 1, salary: 1, _id: 1 }
).sort({ _id: 1 }).limit(3).toArray();
printjson(firstPage);

if (firstPage.length > 0) {
    const lastId = firstPage[firstPage.length - 1]._id;
    print(`\n[Next page - using cursor after ${lastId}]`);
    const nextPage = db.employees.find(
        { _id: { $gt: lastId } },
        { employeeId: 1, name: 1, salary: 1, _id: 1 }
    ).sort({ _id: 1 }).limit(3).toArray();
    printjson(nextPage);
}

print("\n========================================");
print("Expected Output Summary:");
print("========================================");
print("- Total employees: 10");
print("- Highest salary: Jung Sora (105M)");
print("- Top 3 performers: Jung (4.9), Kim (4.8), Choi (4.7)");
print("- Engineering employees: 6");
print("- Page size 3 gives 4 total pages");
print("- Always use indexes for sort operations on large collections");
print("- Use cursor-based pagination for better performance at scale");
