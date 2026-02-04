/**
 * Chapter 05: Indexes - Multikey Index
 *
 * 학습 목표:
 * - 배열 필드에서 multikey 인덱스가 작동하는 방식 이해하기
 * - 배열 필드를 효율적으로 쿼리하기
 * - multikey 인덱스 제약사항 학습하기
 * - multikey 인덱스 사용 전후 성능 비교하기
 */

// 학습용 데이터베이스로 전환
use learningdb;

print("\n=== 1. 테스트 데이터 준비 ===");

// products 컬렉션 삭제 후 재생성
db.products.drop();

print("배열 필드가 있는 제품 삽입 중...");

const categories = ["electronics", "clothing", "books", "toys", "sports"];
const brands = ["BrandA", "BrandB", "BrandC", "BrandD", "BrandE"];

const products = [];
for (let i = 1; i <= 10000; i++) {
  const tagCount = Math.floor(Math.random() * 5) + 1;
  const tags = [];
  const tagPool = ["new", "sale", "popular", "featured", "limited", "bestseller", "eco-friendly"];
  for (let j = 0; j < tagCount; j++) {
    tags.push(tagPool[Math.floor(Math.random() * tagPool.length)]);
  }

  products.push({
    productId: `PROD${String(i).padStart(5, '0')}`,
    name: `Product ${i}`,
    category: categories[i % categories.length],
    brand: brands[i % brands.length],
    tags: [...new Set(tags)],  // 중복 제거
    price: Math.floor(Math.random() * 500000) + 10000,
    stock: Math.floor(Math.random() * 100),
    ratings: [
      Math.floor(Math.random() * 5) + 1,
      Math.floor(Math.random() * 5) + 1,
      Math.floor(Math.random() * 5) + 1
    ]
  });

  if (products.length === 1000) {
    db.products.insertMany(products);
    products.length = 0;
  }
}
if (products.length > 0) {
  db.products.insertMany(products);
}

print("삽입 완료!");
print(`전체 제품 수: ${db.products.countDocuments()}`);

// 샘플 문서 표시
print("\n샘플 문서:");
printjson(db.products.findOne());


print("\n=== 2. 인덱스 없이 배열 필드 쿼리 ===");

print("쿼리: 'popular' 태그가 있는 제품 찾기");
const explainBefore = db.products.find({ tags: "popular" })
  .explain("executionStats");

print(`단계: ${explainBefore.executionStats.executionStages.stage}`);
print(`실행 시간: ${explainBefore.executionStats.executionTimeMillis}ms`);
print(`검사한 문서 수: ${explainBefore.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainBefore.executionStats.nReturned}`);


print("\n=== 3. Multikey 인덱스 생성 ===");

// 배열 필드에 인덱스 생성 (자동으로 multikey가 됨)
db.products.createIndex({ tags: 1 }, { name: "tags_multikey" });

print("'tags' 필드에 인덱스 생성됨");
print("MongoDB가 자동으로 배열을 감지하고 multikey 인덱스를 생성합니다");


print("\n=== 4. Multikey 인덱스 작동 방식 ===");

print("\n예제 문서:");
print("  { _id: 1, name: 'Product A', tags: ['new', 'sale', 'popular'] }");
print("");
print("Multikey 인덱스는 각 배열 요소에 대한 엔트리를 생성합니다:");
print("  인덱스 엔트리: 'new'     → 문서 1을 가리킴");
print("  인덱스 엔트리: 'sale'    → 문서 1을 가리킴");
print("  인덱스 엔트리: 'popular' → 문서 1을 가리킴");
print("");
print("{ tags: 'popular' } 쿼리 시:");
print("  → 인덱스 조회로 'popular' 엔트리 찾기");
print("  → 문서 1을 직접 반환");


print("\n=== 5. Multikey 인덱스를 사용한 배열 필드 쿼리 ===");

const explainAfter = db.products.find({ tags: "popular" })
  .explain("executionStats");

print(`단계: ${explainAfter.executionStats.executionStages.stage}`);
print(`사용된 인덱스: ${explainAfter.executionStats.executionStages.inputStage.indexName}`);
print(`Multikey 여부: ${explainAfter.executionStats.executionStages.inputStage.isMultiKey}`);
print(`실행 시간: ${explainAfter.executionStats.executionTimeMillis}ms`);
print(`검사한 인덱스 키 수: ${explainAfter.executionStats.totalKeysExamined}`);
print(`검사한 문서 수: ${explainAfter.executionStats.totalDocsExamined}`);
print(`반환된 문서 수: ${explainAfter.executionStats.nReturned}`);


print("\n=== 6. 성능 비교 ===");

const timeBefore = explainBefore.executionStats.executionTimeMillis;
const timeAfter = explainAfter.executionStats.executionTimeMillis;

print(`인덱스 없이: ${timeBefore}ms (${explainBefore.executionStats.totalDocsExamined}개 문서 검사)`);
print(`인덱스 사용: ${timeAfter}ms (${explainAfter.executionStats.totalDocsExamined}개 문서 검사)`);
if (timeBefore > 0) {
  print(`성능 향상:   ${((timeBefore - timeAfter) / timeBefore * 100).toFixed(2)}% 더 빠름`);
}


print("\n=== 7. 배열 쿼리 연산자 ===");

// $in 연산자
print("\n1. $in을 사용한 쿼리 (여러 값):");
const inQuery = db.products.find({ tags: { $in: ["new", "sale"] } });
print("   쿼리: { tags: { $in: ['new', 'sale'] } }");
print(`   개수: ${inQuery.count()}`);
printjson(inQuery.explain("executionStats").executionStats.executionStages.inputStage.indexName);

// $all 연산자
print("\n2. $all을 사용한 쿼리 (모든 값을 포함해야 함):");
const allQuery = db.products.find({ tags: { $all: ["new", "popular"] } });
print("   쿼리: { tags: { $all: ['new', 'popular'] } }");
print(`   개수: ${allQuery.count()}`);
// 참고: $all은 첫 번째 요소에 대해 인덱스를 사용하고, 메모리에서 필터링합니다

// 배열 정확히 일치
print("\n3. 배열 정확히 일치 쿼리:");
const exactQuery = db.products.find({ tags: ["new", "sale", "popular"] });
print("   쿼리: { tags: ['new', 'sale', 'popular'] }");
print(`   개수: ${exactQuery.count()}`);
print("   참고: 순서와 모든 요소가 정확히 일치해야 함");


print("\n=== 8. 배열 필드가 있는 복합 인덱스 ===");

// 복합 인덱스 생성: 비배열 + 배열
db.products.createIndex({ category: 1, tags: 1 }, { name: "category_tags" });

print("\n복합 인덱스: { category: 1, tags: 1 }");

const compoundQuery = db.products.find({
  category: "electronics",
  tags: "popular"
}).explain("executionStats");

print("쿼리: { category: 'electronics', tags: 'popular' }");
print(`사용된 인덱스: ${compoundQuery.executionStats.executionStages.inputStage.indexName}`);
print(`Multikey 여부: ${compoundQuery.executionStats.executionStages.inputStage.isMultiKey}`);


print("\n=== 9. Multikey 인덱스 제약사항 ===");

print("\n중요한 제약사항:");
print("두 개 이상의 배열 필드를 가진 복합 인덱스를 생성할 수 없습니다");
print("");

// 잘못된 복합 인덱스 생성 시도
db.constraintTest.drop();
db.constraintTest.insertOne({
  tags: ["tag1", "tag2"],
  categories: ["cat1", "cat2"]
});

print("두 개의 배열이 있는 문서에 { tags: 1, categories: 1 } 인덱스 생성 시도...");

try {
  db.constraintTest.createIndex({ tags: 1, categories: 1 });
  print("오류: 실패했어야 합니다!");
} catch (e) {
  print(`✓ 예상된 오류: ${e.message}`);
}

print("\n허용되는 조합:");
print("  ✓ { arrayField: 1 }");
print("  ✓ { regularField: 1, arrayField: 1 }");
print("  ✓ { arrayField: 1, regularField: 1 }");
print("  ✗ { arrayField1: 1, arrayField2: 1 }  (허용되지 않음)");


print("\n=== 10. 중첩된 배열 인덱스 ===");

// 배열 내 중첩된 문서가 있는 컬렉션 생성
db.orders.drop();
db.orders.insertMany([
  {
    orderId: "ORD001",
    items: [
      { productId: "PROD001", name: "Laptop", quantity: 1, price: 1500000 },
      { productId: "PROD002", name: "Mouse", quantity: 2, price: 30000 }
    ]
  },
  {
    orderId: "ORD002",
    items: [
      { productId: "PROD003", name: "Keyboard", quantity: 1, price: 80000 }
    ]
  },
  {
    orderId: "ORD003",
    items: [
      { productId: "PROD001", name: "Laptop", quantity: 1, price: 1500000 }
    ]
  }
]);

// 중첩된 배열 필드에 인덱스 생성
db.orders.createIndex({ "items.productId": 1 }, { name: "items_productId" });

print("\n중첩된 배열 인덱스 생성됨: { 'items.productId': 1 }");

const nestedQuery = db.orders.find({ "items.productId": "PROD001" });
print("\n쿼리: { 'items.productId': 'PROD001' }");
print(`개수: ${nestedQuery.count()}`);
printjson(nestedQuery.explain("executionStats").executionStats.executionStages.inputStage);


print("\n=== 11. 숫자 배열 인덱스 ===");

// ratings 배열에 인덱스 생성 (숫자)
db.products.createIndex({ ratings: 1 }, { name: "ratings_multikey" });

print("\n숫자 배열 인덱스: { ratings: 1 }");

// 평점이 5인 제품 찾기
const ratingsQuery = db.products.find({ ratings: 5 });
print("\n쿼리: { ratings: 5 }");
print(`개수: ${ratingsQuery.count()}`);

// 평점이 4 이상인 제품 찾기
const ratingsRangeQuery = db.products.find({ ratings: { $gte: 4 } });
print("\n쿼리: { ratings: { $gte: 4 } }");
print(`개수: ${ratingsRangeQuery.count()}`);


print("\n=== 12. 인덱스 크기와 성능 ===");

print("\n인덱스 크기:");
const stats = db.products.stats();
printjson(stats.indexSizes);

print("\n참고: Multikey 인덱스는 일반 인덱스보다 크기가 큽니다");
print("각 배열 요소에 대한 인덱스 엔트리를 생성하기 때문입니다");


print("\n=== 13. 모범 사례 ===");

print("\n1. 배열 쿼리에는 multikey 인덱스를 사용하세요");
print("2. 배열의 깊은 중첩을 피하세요 (쿼리 성능)");
print("3. 배열 크기를 고려하세요 (매우 큰 배열 → 큰 인덱스)");
print("4. 복합 인덱스에서 일반 필드와 결합 가능 (허용됨)");
print("5. 동일한 복합 인덱스에 두 개의 배열 필드를 가질 수 없음");
print("6. '모두 포함' 쿼리에는 $all 사용");
print("7. '하나라도 포함' 쿼리에는 $in 사용");


print("\n=== 요약 ===");
print("1. Multikey 인덱스는 배열 필드에 자동으로 생성됩니다");
print("2. 각 배열 요소에 대한 인덱스 엔트리를 생성합니다");
print("3. 배열 쿼리 성능을 크게 향상시킵니다");
print("4. 제약사항: 복합 인덱스당 하나의 배열 필드만 허용");
print("5. 배열 내 중첩된 문서에서 작동합니다");
print("6. $in, $all 연산자를 효율적으로 지원합니다");
print("7. 복합 인덱스에서 비배열 필드와 결합 가능");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 다음을 실행하세요:");
print("  db.products.drop();");
print("  db.orders.drop();");
print("  db.constraintTest.drop();");
