/**
 * Chapter 05: Indexes - Text Index
 *
 * Learning objectives:
 * - Create text indexes for full-text search
 * - Use $text operator for searching
 * - Apply weights to prioritize fields
 * - Search with phrases and exclusions
 * - Sort results by text score (relevance)
 */

// Switch to learning database
use learningdb;

print("\n=== 1. Prepare Test Data ===");

// Drop and recreate articles collection
db.articles.drop();

print("Inserting articles...");

db.articles.insertMany([
  {
    title: "MongoDB Index 완벽 가이드",
    content: "MongoDB에서 인덱스는 쿼리 성능을 향상시키는 핵심 기능입니다. B-tree 구조를 사용하며 단일 필드, 복합 필드, 텍스트 인덱스 등 다양한 유형이 있습니다.",
    author: "김철수",
    category: "database",
    tags: ["mongodb", "index", "performance"],
    publishedDate: new Date("2024-01-15"),
    views: 1250
  },
  {
    title: "Compound Index와 ESR Rule",
    content: "복합 인덱스를 생성할 때는 ESR Rule을 따라야 합니다. Equality, Sort, Range 순서로 필드를 배치하면 최적의 성능을 얻을 수 있습니다.",
    author: "이영희",
    category: "database",
    tags: ["mongodb", "compound-index", "optimization"],
    publishedDate: new Date("2024-01-20"),
    views: 890
  },
  {
    title: "Text Index로 검색 기능 구현하기",
    content: "MongoDB의 Text Index를 사용하면 전문 검색 기능을 쉽게 구현할 수 있습니다. 가중치를 설정하여 특정 필드의 중요도를 높일 수 있습니다.",
    author: "박민수",
    category: "tutorial",
    tags: ["mongodb", "text-search", "index"],
    publishedDate: new Date("2024-02-01"),
    views: 2100
  },
  {
    title: "Geospatial Index 활용법",
    content: "위치 기반 서비스를 개발할 때는 Geospatial Index가 필수입니다. 2dsphere 인덱스를 사용하여 반경 검색과 영역 내 검색을 구현할 수 있습니다.",
    author: "정수진",
    category: "tutorial",
    tags: ["mongodb", "geospatial", "location"],
    publishedDate: new Date("2024-02-10"),
    views: 1500
  },
  {
    title: "MongoDB Performance Tuning",
    content: "MongoDB 성능 최적화를 위해서는 적절한 인덱스 설계가 중요합니다. explain() 명령으로 쿼리 실행 계획을 분석하고 불필요한 인덱스는 제거해야 합니다.",
    author: "김철수",
    category: "optimization",
    tags: ["mongodb", "performance", "tuning"],
    publishedDate: new Date("2024-02-15"),
    views: 3200
  },
  {
    title: "Spring Data MongoDB 실전 가이드",
    content: "Spring Boot와 MongoDB를 함께 사용하는 방법을 알아봅니다. MongoRepository와 MongoTemplate을 활용한 데이터 접근 계층 구현 방법을 소개합니다.",
    author: "이영희",
    category: "spring",
    tags: ["spring", "mongodb", "java"],
    publishedDate: new Date("2024-02-20"),
    views: 2800
  },
  {
    title: "Aggregation Framework 마스터하기",
    content: "Aggregation Framework는 MongoDB의 강력한 데이터 분석 도구입니다. Pipeline을 구성하여 복잡한 데이터 변환과 집계를 수행할 수 있습니다.",
    author: "박민수",
    category: "database",
    tags: ["mongodb", "aggregation", "pipeline"],
    publishedDate: new Date("2024-02-25"),
    views: 1800
  }
]);

print("Insert completed!");
print(`Total articles: ${db.articles.countDocuments()}`);


print("\n=== 2. Create Text Index ===");

// Create text index on title and content fields
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    name: "article_text_index"
  }
);

print("Text index created on 'title' and 'content' fields");
printjson(db.articles.getIndexes().find(idx => idx.name === "article_text_index"));


print("\n=== 3. Basic Text Search ===");

// Search for "인덱스"
print("\n1. Search for '인덱스':");
const search1 = db.articles.find({ $text: { $search: "인덱스" } });
print(`   Results: ${search1.count()}`);
search1.forEach(doc => {
  print(`   - ${doc.title}`);
});

// Search for "MongoDB 성능"
print("\n2. Search for 'MongoDB 성능':");
const search2 = db.articles.find({ $text: { $search: "MongoDB 성능" } });
print(`   Results: ${search2.count()}`);
search2.forEach(doc => {
  print(`   - ${doc.title}`);
});

// Note: Text search finds documents containing ANY of the words


print("\n=== 4. Phrase Search ===");

// Exact phrase search using double quotes
print("\n3. Phrase search: '\"Text Index\"'");
const phraseSearch = db.articles.find({ $text: { $search: "\"Text Index\"" } });
print(`   Results: ${phraseSearch.count()}`);
phraseSearch.forEach(doc => {
  print(`   - ${doc.title}`);
});

print("\nNote: Use double quotes for exact phrase matching");


print("\n=== 5. Exclude Words ===");

// Search with exclusion using minus sign
print("\n4. Search 'MongoDB -Spring' (exclude Spring):");
const excludeSearch = db.articles.find({ $text: { $search: "MongoDB -Spring" } });
print(`   Results: ${excludeSearch.count()}`);
excludeSearch.forEach(doc => {
  print(`   - ${doc.title}`);
});

print("\nNote: Use minus sign (-) to exclude words");


print("\n=== 6. Text Score (Relevance) ===");

// Get text score and sort by relevance
print("\n5. Search 'MongoDB 인덱스' sorted by relevance:");
const scoreSearch = db.articles.find(
  { $text: { $search: "MongoDB 인덱스" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });

scoreSearch.forEach(doc => {
  print(`   - [Score: ${doc.score.toFixed(2)}] ${doc.title}`);
});

print("\nNote: Higher score means more relevant");


print("\n=== 7. Combine Text Search with Other Filters ===");

// Combine $text with other query conditions
print("\n6. Search 'MongoDB' in 'database' category:");
const combinedSearch = db.articles.find({
  $text: { $search: "MongoDB" },
  category: "database"
});
print(`   Results: ${combinedSearch.count()}`);
combinedSearch.forEach(doc => {
  print(`   - ${doc.title} (${doc.category})`);
});


print("\n=== 8. Text Index with Weights ===");

// Drop existing text index
db.articles.dropIndex("article_text_index");

// Create text index with weights (title is more important)
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    weights: {
      title: 10,     // Title is 2x more important than content
      content: 5
    },
    name: "article_weighted_index"
  }
);

print("\nText index with weights created:");
print("  title:   weight 10");
print("  content: weight 5");

// Compare scores
print("\n7. Search '인덱스' with weighted index:");
const weightedSearch = db.articles.find(
  { $text: { $search: "인덱스" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });

weightedSearch.forEach(doc => {
  const inTitle = doc.title.includes("인덱스") ? "✓" : "✗";
  print(`   - [Score: ${doc.score.toFixed(2)}] ${doc.title} (in title: ${inTitle})`);
});

print("\nNote: Articles with '인덱스' in title have higher scores");


print("\n=== 9. Multi-field Text Index ===");

// Drop existing text index
db.articles.dropIndex("article_weighted_index");

// Create text index on multiple fields including tags
db.articles.createIndex(
  {
    title: "text",
    content: "text",
    tags: "text"
  },
  {
    weights: {
      title: 10,
      tags: 5,
      content: 3
    },
    name: "article_multi_index"
  }
);

print("\nMulti-field text index created:");
print("  title:   weight 10");
print("  tags:    weight 5");
print("  content: weight 3");

print("\n8. Search 'performance' (in tags):");
const tagsSearch = db.articles.find(
  { $text: { $search: "performance" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });

tagsSearch.forEach(doc => {
  print(`   - [Score: ${doc.score.toFixed(2)}] ${doc.title}`);
  print(`     Tags: ${doc.tags.join(", ")}`);
});


print("\n=== 10. Text Index Limitations ===");

print("\nImportant limitations:");
print("1. Only ONE text index per collection");
print("2. Case-insensitive search");
print("3. Language-specific stemming (limited for Korean)");
print("4. Cannot combine with other special index types (geo, etc.)");
print("5. Cannot use text search with $or operator efficiently");

// Verify only one text index allowed
print("\nTrying to create second text index...");
try {
  db.articles.createIndex({ author: "text" });
  print("ERROR: Should have failed!");
} catch (e) {
  print(`✓ Expected error: ${e.message}`);
}


print("\n=== 11. Text Search Performance ===");

// Create large collection for performance test
db.largeArticles.drop();
print("\nCreating 10,000 articles for performance test...");

const largeArticles = [];
const keywords = ["MongoDB", "인덱스", "성능", "최적화", "데이터베이스", "쿼리", "검색"];

for (let i = 1; i <= 10000; i++) {
  const randomKeywords = [];
  for (let j = 0; j < 3; j++) {
    randomKeywords.push(keywords[Math.floor(Math.random() * keywords.length)]);
  }

  largeArticles.push({
    title: `Article ${i} - ${randomKeywords.join(" ")}`,
    content: `This is article content ${i}. Keywords: ${randomKeywords.join(", ")}. MongoDB is a NoSQL database.`,
    author: `Author ${(i % 100) + 1}`,
    publishedDate: new Date(2024, 0, 1 + (i % 365))
  });

  if (largeArticles.length === 1000) {
    db.largeArticles.insertMany(largeArticles);
    largeArticles.length = 0;
  }
}
if (largeArticles.length > 0) {
  db.largeArticles.insertMany(largeArticles);
}

// Search WITHOUT text index
print("\nSearch WITHOUT text index:");
const beforeIndex = db.largeArticles.find({ title: /MongoDB/i })
  .explain("executionStats");
print(`  Stage: ${beforeIndex.executionStats.executionStages.stage}`);
print(`  Time: ${beforeIndex.executionStats.executionTimeMillis}ms`);
print(`  Docs Examined: ${beforeIndex.executionStats.totalDocsExamined}`);

// Create text index
db.largeArticles.createIndex({ title: "text", content: "text" });

// Search WITH text index
print("\nSearch WITH text index:");
const afterIndex = db.largeArticles.find({ $text: { $search: "MongoDB" } })
  .explain("executionStats");
print(`  Stage: ${afterIndex.executionStats.executionStages.stage}`);
print(`  Time: ${afterIndex.executionStats.executionTimeMillis}ms`);
print(`  Docs Examined: ${afterIndex.executionStats.totalDocsExamined}`);


print("\n=== 12. Best Practices ===");

print("\n1. Use text index for full-text search functionality");
print("2. Set appropriate weights for different fields");
print("3. Combine with regular indexes for filtered searches");
print("4. Use phrase search (\"\") for exact matches");
print("5. Sort by textScore for relevance ranking");
print("6. Consider external search engines (Elasticsearch) for complex needs");
print("7. Korean language support is limited (word-based, not morpheme-based)");


print("\n=== Summary ===");
print("1. Text Index enables full-text search on text fields");
print("2. Use $text operator with $search for queries");
print("3. Only ONE text index per collection");
print("4. Set weights to prioritize important fields");
print("5. Phrase search: \"exact phrase\"");
print("6. Exclude words: -word");
print("7. Sort by textScore for relevance");
print("8. Combine with other query filters");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.articles.drop();");
print("  db.largeArticles.drop();");
