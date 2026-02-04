/**
 * Chapter 04: Query Operators - Projection
 *
 * Projection concepts:
 * - Field inclusion: { field: 1 }
 * - Field exclusion: { field: 0 }
 * - Nested field projection
 * - Array projection with $slice
 * - Array projection with $elemMatch
 * - Combining multiple projection operators
 */

// Switch to learning database
use learningdb;

// Clean up previous data
db.articles.drop();

// Insert sample article data
db.articles.insertMany([
    {
        articleId: "ART-001",
        title: "Introduction to MongoDB",
        author: {
            userId: "U001",
            name: "Hong Gildong",
            email: "hong@example.com",
            bio: "Database expert with 10 years experience"
        },
        content: "MongoDB is a document-oriented NoSQL database...",
        tags: ["mongodb", "database", "nosql", "tutorial"],
        comments: [
            {
                commentId: "C001",
                userId: "U101",
                userName: "Kim Reader",
                text: "Great article!",
                likes: 15,
                createdAt: new Date("2024-01-20")
            },
            {
                commentId: "C002",
                userId: "U102",
                userName: "Lee Fan",
                text: "Very helpful, thanks!",
                likes: 8,
                createdAt: new Date("2024-01-21")
            },
            {
                commentId: "C003",
                userId: "U103",
                userName: "Park Student",
                text: "Need more examples",
                likes: 3,
                createdAt: new Date("2024-01-22")
            },
            {
                commentId: "C004",
                userId: "U104",
                userName: "Choi Dev",
                text: "Excellent tutorial",
                likes: 12,
                createdAt: new Date("2024-01-23")
            },
            {
                commentId: "C005",
                userId: "U105",
                userName: "Jung Coder",
                text: "Looking forward to more content",
                likes: 5,
                createdAt: new Date("2024-01-24")
            }
        ],
        viewCount: 1250,
        likes: 98,
        publishedAt: new Date("2024-01-15"),
        status: "published"
    },
    {
        articleId: "ART-002",
        title: "Advanced Aggregation Pipeline",
        author: {
            userId: "U002",
            name: "Kim Younghee",
            email: "kim@example.com",
            bio: "Senior developer passionate about data"
        },
        content: "Aggregation framework is one of the most powerful features...",
        tags: ["mongodb", "aggregation", "advanced"],
        comments: [
            {
                commentId: "C006",
                userId: "U101",
                userName: "Kim Reader",
                text: "Mind-blowing!",
                likes: 20,
                createdAt: new Date("2024-01-25")
            },
            {
                commentId: "C007",
                userId: "U106",
                userName: "Yoon Expert",
                text: "Best explanation I've seen",
                likes: 18,
                createdAt: new Date("2024-01-26")
            }
        ],
        viewCount: 850,
        likes: 67,
        publishedAt: new Date("2024-01-18"),
        status: "published"
    },
    {
        articleId: "ART-003",
        title: "Schema Design Patterns",
        author: {
            userId: "U001",
            name: "Hong Gildong",
            email: "hong@example.com",
            bio: "Database expert with 10 years experience"
        },
        content: "Choosing the right schema design pattern is crucial...",
        tags: ["mongodb", "schema", "design", "patterns", "best-practices"],
        comments: [
            {
                commentId: "C008",
                userId: "U107",
                userName: "Song Designer",
                text: "Very practical advice",
                likes: 10,
                createdAt: new Date("2024-01-27")
            }
        ],
        viewCount: 620,
        likes: 45,
        publishedAt: new Date("2024-01-22"),
        status: "published"
    }
]);

print("\n========================================");
print("1. Default behavior - Return all fields");
print("SQL: SELECT * FROM articles");
print("========================================");
db.articles.findOne({ articleId: "ART-001" });

print("\n========================================");
print("2. Field inclusion - Return specific fields only");
print("SQL: SELECT title, viewCount FROM articles");
print("Note: _id is always included unless explicitly excluded");
print("========================================");
db.articles.find(
    { status: "published" },
    { title: 1, viewCount: 1 }
);

print("\n========================================");
print("3. Exclude _id field");
print("SQL: SELECT title, viewCount FROM articles");
print("========================================");
db.articles.find(
    { status: "published" },
    { title: 1, viewCount: 1, _id: 0 }
);

print("\n========================================");
print("4. Field exclusion - Hide specific fields");
print("SQL: No direct equivalent");
print("Note: Cannot mix inclusion and exclusion (except for _id)");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    { content: 0, comments: 0 }
);

print("\n========================================");
print("5. Nested field projection - Include specific nested fields");
print("SQL: SELECT title, author.name FROM articles");
print("========================================");
db.articles.find(
    {},
    { title: 1, "author.name": 1, "author.email": 1, _id: 0 }
);

print("\n========================================");
print("6. Nested field exclusion");
print("Hide author's email but show everything else");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    { "author.email": 0, "author.bio": 0, comments: 0, content: 0 }
);

print("\n========================================");
print("7. $slice - Limit array elements (first N)");
print("Get only first 2 comments");
print("SQL: No direct equivalent (would need subquery with LIMIT)");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        comments: { $slice: 2 },  // First 2 comments
        _id: 0
    }
);

print("\n========================================");
print("8. $slice - Get last N elements (negative value)");
print("Get only last 2 comments");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        comments: { $slice: -2 },  // Last 2 comments
        _id: 0
    }
);

print("\n========================================");
print("9. $slice - Skip and limit [skip, limit]");
print("Skip first 1 comment, then get next 2");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        comments: { $slice: [1, 2] },  // Skip 1, take 2
        _id: 0
    }
);

print("\n========================================");
print("10. $slice - Pagination pattern");
print("Get comments page 2 (skip 2, limit 2)");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        comments: { $slice: [2, 2] },  // Page 2: skip 2, take 2
        _id: 0
    }
);

print("\n========================================");
print("11. $elemMatch in projection");
print("Get only comments with more than 10 likes");
print("Note: Different from query $elemMatch - this is in projection");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        comments: { $elemMatch: { likes: { $gt: 10 } } },
        _id: 0
    }
);

print("\n========================================");
print("12. $elemMatch projection with multiple conditions");
print("Get first comment by user 'U101' with likes > 10");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        comments: {
            $elemMatch: {
                userId: "U101",
                likes: { $gte: 10 }
            }
        },
        _id: 0
    }
);

print("\n========================================");
print("13. Combine $slice with other projections");
print("Get article summary with first 3 tags and 2 comments");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        "author.name": 1,
        tags: { $slice: 3 },
        comments: { $slice: 2 },
        viewCount: 1,
        likes: 1,
        _id: 0
    }
);

print("\n========================================");
print("14. Projection with specific array fields");
print("Get only comment text and userName (not full comment objects)");
print("Note: This is NOT possible with projection alone");
print("Need aggregation for this - showing what doesn't work:");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        "comments.userName": 1,  // This returns full comments, not just userName
        "comments.text": 1,
        _id: 0
    }
);
print("\nNote: Above shows full comment objects. Use aggregation $project for field selection within arrays.");

print("\n========================================");
print("15. Real-world: Article list view");
print("Return minimal data for listing page");
print("========================================");
db.articles.find(
    { status: "published" },
    {
        articleId: 1,
        title: 1,
        "author.name": 1,
        tags: { $slice: 3 },  // First 3 tags only
        viewCount: 1,
        likes: 1,
        publishedAt: 1,
        _id: 0
    }
).sort({ publishedAt: -1 });

print("\n========================================");
print("16. Real-world: Article detail view");
print("Return full article but limit comments to first 5");
print("========================================");
db.articles.findOne(
    { articleId: "ART-001" },
    {
        content: 1,
        title: 1,
        author: 1,
        tags: 1,
        comments: { $slice: 5 },  // Initial comments load
        viewCount: 1,
        likes: 1,
        publishedAt: 1,
        _id: 0
    }
);

print("\n========================================");
print("17. Real-world: Comments pagination");
print("Load next batch of comments (items 5-7)");
print("========================================");
db.articles.findOne(
    { articleId: "ART-001" },
    {
        articleId: 1,
        comments: { $slice: [5, 2] },  // Skip 5, take 2
        _id: 0
    }
);

print("\n========================================");
print("18. Real-world: Author profile data");
print("Get articles by author but hide email");
print("========================================");
db.articles.find(
    { "author.userId": "U001" },
    {
        articleId: 1,
        title: 1,
        "author.name": 1,
        publishedAt: 1,
        viewCount: 1,
        _id: 0
    }
).sort({ publishedAt: -1 });

print("\n========================================");
print("19. Real-world: Search results");
print("Minimal data for search result cards");
print("========================================");
db.articles.find(
    { tags: "mongodb" },
    {
        title: 1,
        "author.name": 1,
        tags: { $slice: 4 },
        viewCount: 1,
        publishedAt: 1,
        _id: 0
    }
).limit(10);

print("\n========================================");
print("20. Projection best practices");
print("========================================");
print("DO:");
print("  - Always project only fields you need");
print("  - Exclude large fields (content, binary data) when listing");
print("  - Use $slice for arrays to reduce payload size");
print("  - Exclude _id when not needed");
print("");
print("DON'T:");
print("  - Mix inclusion and exclusion (except _id)");
print("  - Return full documents for list views");
print("  - Forget to project when dealing with large documents");
print("");
print("For complex array field selection, use Aggregation $project instead");

print("\n========================================");
print("Expected Output Summary:");
print("========================================");
print("- Projection reduces network payload");
print("- Use $slice for array pagination");
print("- Use $elemMatch to filter array to first matching element");
print("- Nested field projection: 'field.nested' syntax");
print("- Cannot mix include/exclude (except _id)");
print("- For complex array transformations, use aggregation");
