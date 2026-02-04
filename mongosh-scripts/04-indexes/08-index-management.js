/**
 * Chapter 05: Indexes - Index Management
 *
 * 학습 목표:
 * - 인덱스 나열 및 검사
 * - 다양한 옵션으로 인덱스 생성
 * - 인덱스 삭제 및 재구축
 * - 인덱스 속성 이해 (unique, sparse, partial)
 * - 인덱스 사용량 및 크기 모니터링
 * - 인덱스 성능 관리
 */

// learning 데이터베이스로 전환
use learningdb;

print("\n=== 1. 테스트 데이터 준비 ===");

// 컬렉션 삭제 및 재생성
db.products.drop();

print("제품 삽입 중...");

const products = [];
for (let i = 1; i <= 10000; i++) {
  products.push({
    productId: `PROD${String(i).padStart(5, '0')}`,
    name: `Product ${i}`,
    category: ["electronics", "clothing", "books", "toys", "sports"][i % 5],
    price: Math.floor(Math.random() * 500000) + 10000,
    stock: Math.floor(Math.random() * 100),
    active: i % 10 !== 0,  // 90% 활성, 10% 비활성
    email: i % 2 === 0 ? `product${i}@test.com` : null,  // 50%가 이메일 보유
    createdAt: new Date(2024, 0, 1 + (i % 365))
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


print("\n=== 2. 모든 인덱스 나열 ===");

print("\n방법 1: getIndexes()");
const indexes = db.products.getIndexes();
printjson(indexes);

print("\n방법 2: 사용자 정의 형식");
print("인덱스 이름              키 패턴                              Unique  Sparse");
print("───────────────────────  ───────────────────────────────────  ──────  ──────");
indexes.forEach(idx => {
  const name = (idx.name + " ".repeat(24)).substring(0, 24);
  const key = (JSON.stringify(idx.key) + " ".repeat(36)).substring(0, 36);
  const unique = idx.unique ? "예" : "아니오";
  const sparse = idx.sparse ? "예" : "아니오";
  print(`${name} ${key} ${unique}     ${sparse}`);
});


print("\n=== 3. 기본 인덱스 생성 ===");

// 단일 필드 인덱스
db.products.createIndex({ category: 1 }, { name: "category_idx" });
print("✓ 생성됨: category_idx");

// 복합 인덱스
db.products.createIndex({ category: 1, price: -1 }, { name: "category_price_idx" });
print("✓ 생성됨: category_price_idx");

// 내림차순 인덱스
db.products.createIndex({ createdAt: -1 }, { name: "created_desc_idx" });
print("✓ 생성됨: created_desc_idx");

print("\n현재 인덱스:");
db.products.getIndexes().forEach(idx => {
  print(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
});


print("\n=== 4. 유니크 인덱스 ===");

print("\nproductId에 유니크 인덱스 생성 중...");
db.products.createIndex({ productId: 1 }, { unique: true, name: "productId_unique" });

print("✓ 유니크 인덱스 생성됨");

// 중복 삽입 시도
print("\n중복된 productId 삽입 시도 중...");
try {
  db.products.insertOne({
    productId: "PROD00001",  // 중복
    name: "Duplicate Product"
  });
  print("ERROR: 실패해야 함!");
} catch (e) {
  print(`✓ 예상된 오류: ${e.message}`);
  print("  유니크 제약이 중복을 방지함");
}


print("\n=== 5. 스파스 인덱스 ===");

print("\n스파스 인덱스: 필드가 존재하는 문서만 인덱싱");

// 스파스 인덱스 생성
db.products.createIndex({ email: 1 }, { sparse: true, name: "email_sparse" });

print("✓ 'email'에 스파스 인덱스 생성됨");

// 문서 카운트
const totalDocs = db.products.countDocuments();
const docsWithEmail = db.products.countDocuments({ email: { $exists: true, $ne: null } });

print(`\n전체 문서:              ${totalDocs}`);
print(`이메일이 있는 문서:     ${docsWithEmail}`);
print(`이메일이 없는 문서:     ${totalDocs - docsWithEmail}`);
print("");
print("스파스 인덱스는 이메일 필드가 있는 문서의 항목만 포함");


print("\n=== 6. 부분 인덱스 ===");

print("\n부분 인덱스: 필터 표현식과 일치하는 문서만 인덱싱");

// 부분 인덱스 생성 (활성 제품만)
db.products.createIndex(
  { name: 1 },
  {
    partialFilterExpression: { active: true },
    name: "active_products_idx"
  }
);

print("✓ 부분 인덱스 생성됨 (활성 제품만)");

const activeDocs = db.products.countDocuments({ active: true });
const inactiveDocs = db.products.countDocuments({ active: false });

print(`\n활성 제품:    ${activeDocs} (인덱싱됨)`);
print(`비활성 제품:  ${inactiveDocs} (인덱싱 안됨)`);

// 활성 제품 쿼리 (부분 인덱스 사용)
print("\n활성 제품 쿼리:");
const activeQuery = db.products.find({ name: "Product 100", active: true })
  .explain("executionStats");
print(`  단계: ${activeQuery.executionStats.executionStages.stage}`);
if (activeQuery.executionStats.executionStages.inputStage) {
  print(`  인덱스: ${activeQuery.executionStats.executionStages.inputStage.indexName}`);
}

// 비활성 제품 쿼리 (부분 인덱스를 사용할 수 없음)
print("\n비활성 제품 쿼리 (부분 인덱스를 사용할 수 없음):");
const inactiveQuery = db.products.find({ name: "Product 100", active: false })
  .explain("executionStats");
print(`  단계: ${inactiveQuery.executionStats.executionStages.stage}`);


print("\n=== 7. TTL 인덱스 ===");

// TTL 인덱스로 세션 컬렉션 생성
db.sessions.drop();
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 3600, name: "session_ttl" }  // 1시간
);

print("✓ sessions 컬렉션에 TTL 인덱스 생성됨");
print("  문서는 3600초(1시간) 후 만료됨");


print("\n=== 8. 텍스트 인덱스 ===");

// 텍스트 인덱스 생성
db.products.createIndex(
  { name: "text", category: "text" },
  { name: "product_text_idx" }
);

print("✓ name과 category에 텍스트 인덱스 생성됨");

// 텍스트 검색 테스트
const textSearchResults = db.products.find({ $text: { $search: "Product 100" } }).limit(5);
print(`\n텍스트 검색 결과: ${textSearchResults.count()}`);


print("\n=== 9. 백그라운드 인덱스 (과거) ===");

print("\n백그라운드 인덱스 빌드:");
print("  MongoDB < 5.0: { background: true } 지정");
print("  MongoDB >= 5.0: 모든 인덱스 빌드는 기본적으로 논블로킹");
print("");
print("예제 (MongoDB < 5.0):");
print("  db.collection.createIndex({ field: 1 }, { background: true })");
print("");
print("MongoDB 5.0+: 백그라운드 옵션 지정 불필요");


print("\n=== 10. 인덱스 통계 ===");

print("\n컬렉션 통계:");
const stats = db.products.stats();

print(`  문서 수:        ${stats.count}`);
print(`  저장 크기:      ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
print(`  인덱스 수:      ${stats.nindexes}`);
print(`  전체 인덱스 크기: ${(stats.totalIndexSize / 1024 / 1024).toFixed(2)} MB`);

print("\n인덱스 크기:");
Object.keys(stats.indexSizes).forEach(indexName => {
  const sizeKB = (stats.indexSizes[indexName] / 1024).toFixed(2);
  print(`  ${indexName}: ${sizeKB} KB`);
});


print("\n=== 11. 인덱스 삭제 ===");

print("\n인덱스 삭제 중...");

// 방법 1: 이름으로 삭제
db.products.dropIndex("category_idx");
print("✓ 인덱스 삭제됨: category_idx");

// 방법 2: 키 패턴으로 삭제
db.products.dropIndex({ createdAt: -1 });
print("✓ 인덱스 삭제됨: created_desc_idx");

// 확인
print("\n남은 인덱스:");
db.products.getIndexes().forEach(idx => {
  print(`  - ${idx.name}`);
});


print("\n=== 12. 모든 인덱스 삭제 ===");

print("\ndropIndexes() 전:");
print(`  인덱스 수: ${db.products.getIndexes().length}`);

// _id를 제외한 모든 인덱스 삭제
db.products.dropIndexes();

print("\ndropIndexes() 후:");
print(`  인덱스 수: ${db.products.getIndexes().length} (_id만 남음)`);
print("");
print("참고: _id 인덱스는 삭제할 수 없음");


print("\n=== 13. 인덱스 재구축 ===");

// 인덱스 재생성
db.products.createIndex({ category: 1 }, { name: "category_idx" });
db.products.createIndex({ price: 1 }, { name: "price_idx" });
db.products.createIndex({ category: 1, price: -1 }, { name: "category_price_idx" });

print("✓ 테스트 인덱스 재생성됨");

print("\nreIndex()로 모든 인덱스 재구축:");
print("참고: reIndex()는 컬렉션의 모든 인덱스를 재구축함");
print("사용 사례: 인덱스 조각 모음, 디스크 공간 회수");

const reindexResult = db.products.reIndex();
printjson(reindexResult);

print("\n⚠️  경고: reIndex()는 재구축 중 모든 작업을 차단함");
print("   유지보수 기간 동안만 사용");


print("\n=== 14. 인덱스 숨기기/숨김 해제 (MongoDB 4.4+) ===");

print("\n인덱스 숨기기 (쿼리 플래너에 보이지 않게 만듦):");
print("인덱스를 삭제하기 전에 테스트하는 데 유용");

try {
  db.products.hideIndex("price_idx");
  print("✓ 인덱스 숨김: price_idx");

  // 인덱스는 숨겨졌지만 여전히 유지됨
  const hiddenIdx = db.products.getIndexes().find(idx => idx.name === "price_idx");
  print(`  숨김 상태: ${hiddenIdx.hidden || false}`);

  // 인덱스 숨김 해제
  db.products.unhideIndex("price_idx");
  print("✓ 인덱스 숨김 해제: price_idx");
} catch (e) {
  print(`참고: 인덱스 숨기기/숨김 해제는 MongoDB 4.4+ 필요 (${e.message})`);
}


print("\n=== 15. 인덱스 명명 모범 사례 ===");

print("\n인덱스 명명 규칙:");
print("1. 설명적인 이름 (자동 생성 아님)");
print("   좋음: 'user_email_unique'");
print("   나쁨: 'email_1'");
print("");
print("2. 필드 이름과 목적 포함");
print("   'status_date_idx'  (복합: status + date)");
print("   'email_unique'     (유니크 제약)");
print("   'session_ttl'      (TTL 인덱스)");
print("");
print("3. 일관된 명명 패턴 사용");
print("   '{field}_idx'      (일반 인덱스)");
print("   '{field}_unique'   (유니크 인덱스)");
print("   '{field}_text'     (텍스트 인덱스)");
print("   '{field}_ttl'      (TTL 인덱스)");


print("\n=== 16. 인덱스 사용량 모니터링 ===");

print("\n인덱스 사용 통계 확인:");
print("참고: MongoDB 3.2+ 필요");

try {
  const indexStats = db.products.aggregate([{ $indexStats: {} }]).toArray();

  print("\n인덱스 사용 통계:");
  print("인덱스 이름                  작업 수    시작");
  print("───────────────────────────  ─────────  ─────");

  indexStats.forEach(stat => {
    const name = (stat.name + " ".repeat(28)).substring(0, 28);
    const ops = String(stat.accesses.ops).padStart(9, " ");
    const since = stat.accesses.since.toISOString().substring(0, 10);
    print(`${name} ${ops}  ${since}`);
  });

  print("\n참고: 낮은 작업 수는 사용되지 않는 인덱스를 나타낼 수 있음 (삭제 고려)");
} catch (e) {
  print(`$indexStats 사용 불가: ${e.message}`);
}


print("\n=== 17. 인덱스 빌드 진행 상황 ===");

print("\n인덱스 빌드 진행 상황 모니터링:");
print("db.currentOp()는 진행 중인 인덱스 빌드를 표시함");
print("");
print("예제 출력:");
print("{");
print("  op: 'command',");
print("  desc: 'IndexBuilder',");
print("  msg: 'Index Build (background)',");
print("  progress: {");
print("    done: 5000000,");
print("    total: 10000000");
print("  }");
print("}");


print("\n=== 18. 인덱스 제약 ===");

print("\n컬렉션당 최대 인덱스: 64");
print("최대 복합 인덱스 필드: 32");
print("최대 인덱스 키 크기: 1024바이트 (MongoDB < 4.2)");
print("                   무제한 (MongoDB >= 4.2)");
print("");
print("권장: 컬렉션당 인덱스 수를 10-15개 미만으로 유지");


print("\n=== 19. 일반적인 인덱스 관리 작업 ===");

print("\n인덱스 생성:");
print("  db.collection.createIndex({ field: 1 })");
print("");
print("인덱스 나열:");
print("  db.collection.getIndexes()");
print("");
print("인덱스 삭제:");
print("  db.collection.dropIndex('index_name')");
print("  db.collection.dropIndex({ field: 1 })");
print("");
print("모든 인덱스 삭제:");
print("  db.collection.dropIndexes()");
print("");
print("인덱스 재구축:");
print("  db.collection.reIndex()");
print("");
print("인덱스 사용량 확인:");
print("  db.collection.aggregate([{ $indexStats: {} }])");
print("");
print("컬렉션 통계 가져오기:");
print("  db.collection.stats()");


print("\n=== 20. 모범 사례 요약 ===");

print("\n1. ✓ 자주 쿼리하는 필드에 인덱스 생성");
print("2. ✓ 다중 필드 쿼리에는 복합 인덱스 사용");
print("3. ✓ 복합 인덱스에 ESR 규칙 따르기");
print("4. ✓ 제약 조건을 강제하기 위해 유니크 인덱스 사용");
print("5. ✓ 인덱스 크기를 줄이기 위해 부분 인덱스 사용");
print("6. ✓ 선택적 필드에는 스파스 인덱스 사용");
print("7. ✓ $indexStats로 인덱스 사용량 모니터링");
print("8. ✓ 사용하지 않는 인덱스 삭제");
print("9. ✓ 인덱스 수를 합리적으로 유지 (< 15)");
print("10. ✓ 설명적인 인덱스 이름 사용");
print("11. ✗ 과도한 인덱싱 피하기 (쓰기 성능 영향)");
print("12. ✗ 중복 인덱스 생성 피하기");
print("13. ✗ 카디널리티가 낮은 필드에 인덱싱 안 함 (복합 인덱스 제외)");


print("\n=== 21. 인덱스 결정 매트릭스 ===");

print("\n인덱스를 생성해야 하는 경우:");
print("─────────────────────────────────────────────────");
print("쿼리 패턴              인덱스 생성  타입");
print("─────────────────────────────────────────────────");
print("정확히 일치             예          단일 필드");
print("범위 쿼리               예          단일 필드");
print("다중 필드               예          복합");
print("정렬 + 필터             예          복합 (ESR)");
print("텍스트 검색             예          텍스트");
print("지리공간                예          2dsphere");
print("유니크 제약             예          유니크");
print("자동 만료 데이터        예          TTL");
print("낮은 카디널리티만       아니오      -");
print("드문 쿼리               아니오      -");
print("쓰기가 많은 컬렉션      신중히      인덱스 제한");


print("\n=== 요약 ===");
print("1. 모든 인덱스를 나열하려면 getIndexes() 사용");
print("2. unique, sparse, partial, ttl 옵션으로 createIndex()");
print("3. 인덱스를 제거하려면 dropIndex() 또는 dropIndexes()");
print("4. 재구축하려면 reIndex() (주의해서 사용)");
print("5. $indexStats로 인덱스 사용량 모니터링");
print("6. stats()로 인덱스 크기 확인");
print("7. 인덱스 수를 합리적으로 유지 (< 15)");
print("8. 설명적인 인덱스 이름 사용");
print("9. 쓰기 성능을 개선하기 위해 사용하지 않는 인덱스 삭제");
print("10. 인덱스 변경 후 explain()로 쿼리 테스트");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 실행:");
print("  db.products.drop();");
print("  db.sessions.drop();");
