/**
 * Chapter 05: Indexes - Text Index
 *
 * 학습 목표:
 * - 전문 검색을 위한 텍스트 인덱스 생성
 * - 검색을 위한 $text 연산자 사용
 * - 필드 우선순위를 위한 가중치 적용
 * - 구문 및 제외 검색
 * - 텍스트 점수(관련성)로 결과 정렬
 */

// learning 데이터베이스로 전환
use learningdb;

print("\n=== 1. 테스트 데이터 준비 ===");

// articles 컬렉션 삭제 및 재생성
db.articles.drop();

print("기사 삽입 중...");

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

print("삽입 완료!");
print(`전체 기사 수: ${db.articles.countDocuments()}`);


print("\n=== 2. 텍스트 인덱스 생성 ===");

// title과 content 필드에 텍스트 인덱스 생성
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    name: "article_text_index"
  }
);

print("'title'과 'content' 필드에 텍스트 인덱스 생성됨");
printjson(db.articles.getIndexes().find(idx => idx.name === "article_text_index"));


print("\n=== 3. 기본 텍스트 검색 ===");

// "인덱스" 검색
print("\n1. '인덱스' 검색:");
const search1 = db.articles.find({ $text: { $search: "인덱스" } });
print(`   결과: ${search1.count()}`);
search1.forEach(doc => {
  print(`   - ${doc.title}`);
});

// "MongoDB 성능" 검색
print("\n2. 'MongoDB 성능' 검색:");
const search2 = db.articles.find({ $text: { $search: "MongoDB 성능" } });
print(`   결과: ${search2.count()}`);
search2.forEach(doc => {
  print(`   - ${doc.title}`);
});

// 참고: 텍스트 검색은 단어 중 하나라도 포함된 문서를 찾음


print("\n=== 4. 구문 검색 ===");

// 큰따옴표를 사용한 정확한 구문 검색
print("\n3. 구문 검색: '\"Text Index\"'");
const phraseSearch = db.articles.find({ $text: { $search: "\"Text Index\"" } });
print(`   결과: ${phraseSearch.count()}`);
phraseSearch.forEach(doc => {
  print(`   - ${doc.title}`);
});

print("\n참고: 정확한 구문 매칭을 위해 큰따옴표 사용");


print("\n=== 5. 단어 제외 ===");

// 빼기 기호를 사용한 제외 검색
print("\n4. 'MongoDB -Spring' 검색 (Spring 제외):");
const excludeSearch = db.articles.find({ $text: { $search: "MongoDB -Spring" } });
print(`   결과: ${excludeSearch.count()}`);
excludeSearch.forEach(doc => {
  print(`   - ${doc.title}`);
});

print("\n참고: 단어를 제외하려면 빼기 기호(-) 사용");


print("\n=== 6. 텍스트 점수 (관련성) ===");

// 텍스트 점수 가져오기 및 관련성으로 정렬
print("\n5. 'MongoDB 인덱스' 검색 후 관련성으로 정렬:");
const scoreSearch = db.articles.find(
  { $text: { $search: "MongoDB 인덱스" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });

scoreSearch.forEach(doc => {
  print(`   - [점수: ${doc.score.toFixed(2)}] ${doc.title}`);
});

print("\n참고: 점수가 높을수록 더 관련성이 높음");


print("\n=== 7. 텍스트 검색과 다른 필터 결합 ===");

// $text를 다른 쿼리 조건과 결합
print("\n6. 'database' 카테고리에서 'MongoDB' 검색:");
const combinedSearch = db.articles.find({
  $text: { $search: "MongoDB" },
  category: "database"
});
print(`   결과: ${combinedSearch.count()}`);
combinedSearch.forEach(doc => {
  print(`   - ${doc.title} (${doc.category})`);
});


print("\n=== 8. 가중치가 있는 텍스트 인덱스 ===");

// 기존 텍스트 인덱스 삭제
db.articles.dropIndex("article_text_index");

// 가중치가 있는 텍스트 인덱스 생성 (title이 더 중요함)
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    weights: {
      title: 10,     // title이 content보다 2배 더 중요
      content: 5
    },
    name: "article_weighted_index"
  }
);

print("\n가중치가 있는 텍스트 인덱스 생성됨:");
print("  title:   가중치 10");
print("  content: 가중치 5");

// 점수 비교
print("\n7. 가중치가 적용된 인덱스로 '인덱스' 검색:");
const weightedSearch = db.articles.find(
  { $text: { $search: "인덱스" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });

weightedSearch.forEach(doc => {
  const inTitle = doc.title.includes("인덱스") ? "✓" : "✗";
  print(`   - [점수: ${doc.score.toFixed(2)}] ${doc.title} (제목에 포함: ${inTitle})`);
});

print("\n참고: 제목에 '인덱스'가 있는 기사가 더 높은 점수를 가짐");


print("\n=== 9. 다중 필드 텍스트 인덱스 ===");

// 기존 텍스트 인덱스 삭제
db.articles.dropIndex("article_weighted_index");

// tags를 포함한 여러 필드에 텍스트 인덱스 생성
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

print("\n다중 필드 텍스트 인덱스 생성됨:");
print("  title:   가중치 10");
print("  tags:    가중치 5");
print("  content: 가중치 3");

print("\n8. 'performance' 검색 (태그에서):");
const tagsSearch = db.articles.find(
  { $text: { $search: "performance" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } });

tagsSearch.forEach(doc => {
  print(`   - [점수: ${doc.score.toFixed(2)}] ${doc.title}`);
  print(`     태그: ${doc.tags.join(", ")}`);
});


print("\n=== 10. 텍스트 인덱스 제한사항 ===");

print("\n중요한 제한사항:");
print("1. 컬렉션당 텍스트 인덱스는 하나만 가능");
print("2. 대소문자 구분 없는 검색");
print("3. 언어별 형태소 분석 (한국어는 제한적)");
print("4. 다른 특수 인덱스 타입(geo 등)과 결합 불가");
print("5. $or 연산자와 텍스트 검색을 효율적으로 결합할 수 없음");

// 텍스트 인덱스는 하나만 허용되는지 확인
print("\n두 번째 텍스트 인덱스 생성 시도 중...");
try {
  db.articles.createIndex({ author: "text" });
  print("ERROR: 실패해야 함!");
} catch (e) {
  print(`✓ 예상된 오류: ${e.message}`);
}


print("\n=== 11. 텍스트 검색 성능 ===");

// 성능 테스트를 위한 대규모 컬렉션 생성
db.largeArticles.drop();
print("\n성능 테스트를 위해 10,000개의 기사 생성 중...");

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

// 텍스트 인덱스 없이 검색
print("\n텍스트 인덱스 없이 검색:");
const beforeIndex = db.largeArticles.find({ title: /MongoDB/i })
  .explain("executionStats");
print(`  단계: ${beforeIndex.executionStats.executionStages.stage}`);
print(`  시간: ${beforeIndex.executionStats.executionTimeMillis}ms`);
print(`  검사한 문서: ${beforeIndex.executionStats.totalDocsExamined}`);

// 텍스트 인덱스 생성
db.largeArticles.createIndex({ title: "text", content: "text" });

// 텍스트 인덱스와 함께 검색
print("\n텍스트 인덱스와 함께 검색:");
const afterIndex = db.largeArticles.find({ $text: { $search: "MongoDB" } })
  .explain("executionStats");
print(`  단계: ${afterIndex.executionStats.executionStages.stage}`);
print(`  시간: ${afterIndex.executionStats.executionTimeMillis}ms`);
print(`  검사한 문서: ${afterIndex.executionStats.totalDocsExamined}`);


print("\n=== 12. 모범 사례 ===");

print("\n1. 전문 검색 기능을 위해 텍스트 인덱스 사용");
print("2. 다른 필드에 적절한 가중치 설정");
print("3. 필터링된 검색을 위해 일반 인덱스와 결합");
print("4. 정확한 매칭을 위해 구문 검색(\"\") 사용");
print("5. 관련성 순위를 위해 textScore로 정렬");
print("6. 복잡한 요구사항에는 외부 검색 엔진(Elasticsearch) 고려");
print("7. 한국어 지원은 제한적 (단어 기반, 형태소 기반 아님)");


print("\n=== 요약 ===");
print("1. 텍스트 인덱스는 텍스트 필드에 대한 전문 검색을 가능하게 함");
print("2. 쿼리에는 $search와 함께 $text 연산자 사용");
print("3. 컬렉션당 텍스트 인덱스는 하나만 가능");
print("4. 중요한 필드의 우선순위를 위해 가중치 설정");
print("5. 구문 검색: \"정확한 구문\"");
print("6. 단어 제외: -단어");
print("7. 관련성을 위해 textScore로 정렬");
print("8. 다른 쿼리 필터와 결합");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 실행:");
print("  db.articles.drop();");
print("  db.largeArticles.drop();");
