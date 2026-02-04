/**
 * Chapter 04: Query Operators - Array Operators
 *
 * Operators covered:
 * - $all: matches arrays containing all specified elements
 * - $elemMatch: matches documents with array element matching all conditions
 * - $size: matches arrays with specified number of elements
 */

// Switch to learning database
use learningdb;

// Clean up previous data
db.courses.drop();

// Insert sample course enrollment data
db.courses.insertMany([
    {
        courseId: "CS-101",
        courseName: "Introduction to Programming",
        tags: ["programming", "beginner", "python"],
        students: [
            { studentId: "S001", name: "Hong Gildong", grade: 85 },
            { studentId: "S002", name: "Kim Younghee", grade: 92 },
            { studentId: "S003", name: "Lee Cheolsu", grade: 78 }
        ],
        ratings: [4, 5, 4, 5, 3],
        capacity: 30,
        enrolled: 25
    },
    {
        courseId: "CS-201",
        courseName: "Data Structures",
        tags: ["programming", "intermediate", "algorithms"],
        students: [
            { studentId: "S002", name: "Kim Younghee", grade: 88 },
            { studentId: "S004", name: "Park Jimin", grade: 95 }
        ],
        ratings: [5, 5, 4],
        capacity: 25,
        enrolled: 20
    },
    {
        courseId: "CS-301",
        courseName: "Database Systems",
        tags: ["database", "advanced", "sql", "nosql"],
        students: [
            { studentId: "S001", name: "Hong Gildong", grade: 90 },
            { studentId: "S002", name: "Kim Younghee", grade: 87 },
            { studentId: "S005", name: "Choi Minsoo", grade: 82 }
        ],
        ratings: [4, 4, 5, 4, 5, 3, 4],
        capacity: 20,
        enrolled: 18
    },
    {
        courseId: "MATH-101",
        courseName: "Calculus I",
        tags: ["mathematics", "beginner", "calculus"],
        students: [
            { studentId: "S003", name: "Lee Cheolsu", grade: 75 },
            { studentId: "S006", name: "Jung Sora", grade: 88 }
        ],
        ratings: [3, 4, 3, 4],
        capacity: 35,
        enrolled: 30
    },
    {
        courseId: "PHYS-201",
        courseName: "Modern Physics",
        tags: ["physics", "intermediate"],
        students: [
            { studentId: "S004", name: "Park Jimin", grade: 91 }
        ],
        ratings: [5, 5],
        capacity: 20,
        enrolled: 15
    },
    {
        courseId: "ART-101",
        courseName: "Digital Art",
        tags: ["art", "beginner", "design", "digital"],
        students: [],  // No students enrolled yet
        ratings: [],
        capacity: 15,
        enrolled: 0
    }
]);

print("\n========================================");
print("1. Basic array query - Match single element");
print("Find courses with 'programming' tag");
print("SQL equivalent: WHERE tags LIKE '%programming%'");
print("========================================");
db.courses.find(
    { tags: "programming" },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("2. $all - Match multiple elements (order doesn't matter)");
print("Find courses with BOTH 'programming' AND 'beginner' tags");
print("SQL equivalent: No direct equivalent (complex WHERE with subqueries)");
print("========================================");
db.courses.find(
    { tags: { $all: ["programming", "beginner"] } },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("3. $all with multiple elements");
print("Find courses with 'database', 'advanced', and 'sql' tags");
print("========================================");
db.courses.find(
    { tags: { $all: ["database", "advanced", "sql"] } },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("4. $all with single element (same as simple match)");
print("========================================");
db.courses.find(
    { tags: { $all: ["intermediate"] } },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("5. $size - Exact array length");
print("Find courses with exactly 3 students");
print("SQL equivalent: WHERE array_length(students) = 3");
print("========================================");
db.courses.find(
    { students: { $size: 3 } },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("6. $size - Find empty arrays");
print("Find courses with no students enrolled");
print("========================================");
db.courses.find(
    { students: { $size: 0 } },
    { courseId: 1, courseName: 1, enrolled: 1, _id: 0 }
);

print("\n========================================");
print("7. $size - Find arrays with specific length");
print("Find courses with exactly 2 ratings");
print("========================================");
db.courses.find(
    { ratings: { $size: 2 } },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("8. Range query on array size (workaround)");
print("Find courses with MORE than 2 students (no direct $size > operator)");
print("Workaround: Use array index access");
print("========================================");
db.courses.find(
    { "students.2": { $exists: true } },  // If index 2 exists, array has 3+ elements
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("9. $elemMatch - Array contains element matching ALL conditions");
print("Find courses with at least one student scoring > 90");
print("SQL equivalent: WHERE EXISTS (SELECT * FROM students WHERE grade > 90)");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: { grade: { $gt: 90 } }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("10. $elemMatch with multiple conditions");
print("Find courses where student 'Kim Younghee' scored >= 88");
print("Note: Both conditions must match the SAME array element");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: {
                name: "Kim Younghee",
                grade: { $gte: 88 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("11. $elemMatch vs Multiple Conditions");
print("Difference between $elemMatch and separate conditions");
print("========================================");
print("\n[Using $elemMatch - same element must match both]");
db.courses.find(
    {
        students: {
            $elemMatch: {
                grade: { $gte: 85 },
                grade: { $lte: 90 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n[Without $elemMatch - different elements can match]");
db.courses.find(
    {
        "students.grade": { $gte: 85, $lte: 90 }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("12. $elemMatch with complex conditions");
print("Find courses with student scoring between 80-90");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: {
                grade: { $gte: 80, $lte: 90 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("13. Combine array operators");
print("Find 'beginner' courses with exactly 3 students");
print("========================================");
db.courses.find(
    {
        tags: "beginner",
        students: { $size: 3 }
    },
    { courseId: 1, courseName: 1, tags: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("14. $all + $elemMatch");
print("Find 'programming' AND 'intermediate' courses with high-performing students");
print("========================================");
db.courses.find(
    {
        tags: { $all: ["programming", "intermediate"] },
        students: { $elemMatch: { grade: { $gte: 90 } } }
    },
    { courseId: 1, courseName: 1, tags: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("15. Query on scalar array (ratings)");
print("Find courses with at least one rating of 5");
print("========================================");
db.courses.find(
    { ratings: 5 },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("16. $all on scalar array");
print("Find courses with ratings containing both 4 and 5");
print("========================================");
db.courses.find(
    { ratings: { $all: [4, 5] } },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("17. Real-world: Popular beginner courses");
print("Find beginner courses with 2+ students enrolled");
print("========================================");
db.courses.find(
    {
        tags: "beginner",
        "students.1": { $exists: true }  // At least 2 students (index 0 and 1)
    },
    { courseId: 1, courseName: 1, tags: 1, enrolled: 1, _id: 0 }
);

print("\n========================================");
print("18. Real-world: Find excellent performers");
print("Find student 'Kim Younghee' with grade >= 85 in any course");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: {
                studentId: "S002",
                name: "Kim Younghee",
                grade: { $gte: 85 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("19. Real-world: Quality courses");
print("Find courses with 'programming' tag and all high ratings (4 or 5)");
print("Note: This is complex - need to check no rating < 4");
print("========================================");
db.courses.find(
    {
        tags: "programming",
        ratings: { $not: { $elemMatch: { $lt: 4 } } },
        ratings: { $ne: [] }  // Exclude empty ratings
    },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("20. Count documents with array conditions");
print("========================================");
const withStudents = db.courses.countDocuments({ students: { $ne: [] } });
const noStudents = db.courses.countDocuments({ students: { $size: 0 } });
print(`Courses with students: ${withStudents}`);
print(`Courses without students: ${noStudents}`);

print("\n========================================");
print("Expected Output Summary:");
print("========================================");
print("- Total courses: 6");
print("- Programming courses: 2");
print("- Courses with 'programming' AND 'beginner': 1 (CS-101)");
print("- Courses with exactly 3 students: 2 (CS-101, CS-301)");
print("- Courses with no students: 1 (ART-101)");
print("- Courses with student grade > 90: 3");
print("- Kim Younghee with grade >= 88: 2 courses");
