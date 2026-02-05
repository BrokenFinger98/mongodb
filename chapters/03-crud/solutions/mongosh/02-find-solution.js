// ============================================
// 챕터 03 - 해답 2: find/findOne 연습
// ============================================

// 데이터베이스 선택
use('ecommerce');

// ============================================
// 사전 준비: 테스트 데이터 삽입
// ============================================

db.products.insertMany([
  { name: "무선 마우스", price: 29900, category: "electronics", stock: 50, tags: ["wireless", "computer"], active: true },
  { name: "기계식 키보드", price: 89000, category: "electronics", stock: 30, tags: ["mechanical", "computer"], active: true },
  { name: "USB-C 케이블", price: 12000, category: "electronics", stock: 100, tags: ["cable", "usb"], active: true },
  { name: "노트북 거치대", price: 35000, category: "accessories", stock: 25, tags: ["stand", "laptop"], active: true },
  { name: "블루투스 스피커", price: 55000, category: "electronics", stock: 0, tags: ["bluetooth", "audio"], active: false },
  { name: "휴대폰 케이스", price: 15000, category: "accessories", stock: 80, tags: ["phone", "case"], active: true },
  { name: "모니터 암", price: 120000, category: "accessories", stock: 15, tags: ["monitor", "arm"], active: true }
]);

print("테스트 데이터 삽입 완료!\n");


// ============================================
// 해답 1: 단일 조건 검색
// ============================================

print("=== 해답 1: category가 'electronics'인 상품 ===");
db.products.find({ category: "electronics" }).forEach(doc => {
  print(`${doc.name} - ${doc.price}원`);
});


// ============================================
// 해답 2: 복합 조건 검색 (AND)
// ============================================

print("\n=== 해답 2: electronics & 가격 50000 이상 ===");
db.products.find({
  category: "electronics",
  price: { $gte: 50000 }
}).forEach(doc => {
  print(`${doc.name} - ${doc.price}원`);
});


// ============================================
// 해답 3: 비교 연산자 사용
// ============================================

print("\n=== 해답 3: 가격 20000~60000원 상품 ===");
db.products.find({
  price: {
    $gte: 20000,
    $lte: 60000
  }
}).forEach(doc => {
  print(`${doc.name} - ${doc.price}원`);
});


// ============================================
// 해답 4: $in 연산자 사용
// ============================================

print("\n=== 해답 4: tags에 'computer' 또는 'audio' 포함 ===");
db.products.find({
  tags: { $in: ["computer", "audio"] }
}).forEach(doc => {
  print(`${doc.name} - tags: ${doc.tags.join(", ")}`);
});


// ============================================
// 해답 5: projection 사용
// ============================================

print("\n=== 해답 5: 이름과 가격만 조회 (_id 제외) ===");
db.products.find(
  {},
  { name: 1, price: 1, _id: 0 }
).forEach(doc => {
  print(`${doc.name}: ${doc.price}원`);
});


// ============================================
// 해답 6: 정렬 (sort)
// ============================================

print("\n=== 해답 6: 가격 내림차순 정렬 ===");
db.products.find().sort({ price: -1 }).forEach(doc => {
  print(`${doc.name} - ${doc.price}원`);
});


// ============================================
// 해답 7: 정렬 + limit
// ============================================

print("\n=== 해답 7: 가장 비싼 상위 3개 상품 ===");
db.products.find()
  .sort({ price: -1 })
  .limit(3)
  .forEach(doc => {
    print(`${doc.name} - ${doc.price}원`);
  });


// ============================================
// 해답 8: 재고가 없는 상품 찾기
// ============================================

print("\n=== 해답 8: stock이 0이거나 active가 false ===");
db.products.find({
  $or: [
    { stock: 0 },
    { active: false }
  ]
}).forEach(doc => {
  print(`${doc.name} - stock: ${doc.stock}, active: ${doc.active}`);
});


// ============================================
// 해답 9: findOne 사용
// ============================================

print("\n=== 해답 9: 가장 저렴한 상품 1개 ===");
const cheapest = db.products.findOne({}, { sort: { price: 1 } });
print(`${cheapest.name} - ${cheapest.price}원`);


// ============================================
// 해답 10: 정규표현식 검색
// ============================================

print("\n=== 해답 10: 상품명에 '케이블' 또는 '케이스' 포함 ===");
db.products.find({
  name: { $regex: /케이블|케이스/ }
}).forEach(doc => {
  print(`${doc.name} - ${doc.price}원`);
});


// ============================================
// 📚 학습 정리
// ============================================
print("\n" + "=".repeat(50));
print("📚 학습한 내용 정리");
print("=".repeat(50));

print("\n1. 기본 조회:");
print("   db.collection.find({ 필드: 값 })");
print("   - 모든 문서 조회: find({})");
print("   - 조건부 조회: find({ category: 'electronics' })");

print("\n2. 비교 연산자:");
print("   - $gt: 초과 (greater than)");
print("   - $gte: 이상 (greater than or equal)");
print("   - $lt: 미만 (less than)");
print("   - $lte: 이하 (less than or equal)");
print("   - $eq: 같음 (equal)");
print("   - $ne: 다름 (not equal)");

print("\n3. 논리 연산자:");
print("   - $and: 모든 조건 만족 (기본값, 생략 가능)");
print("   - $or: 하나 이상 조건 만족");
print("   - $not: 조건 부정");
print("   - $nor: 모든 조건 불만족");

print("\n4. 배열 연산자:");
print("   - $in: 배열에 포함된 값 중 하나와 일치");
print("   - $nin: 배열에 포함되지 않은 값");
print("   - $all: 배열의 모든 값 포함");

print("\n5. Projection:");
print("   - 필요한 필드만 조회하여 네트워크 부하 감소");
print("   - { 필드: 1 }은 포함, { 필드: 0 }은 제외");
print("   - _id는 기본적으로 포함됨 (명시적으로 0 설정 가능)");

print("\n6. 정렬 (sort):");
print("   - 1: 오름차순 (ascending)");
print("   - -1: 내림차순 (descending)");
print("   - 여러 필드 정렬: { 필드1: -1, 필드2: 1 }");

print("\n7. limit & skip:");
print("   - limit(n): 최대 n개 문서만 반환");
print("   - skip(n): 처음 n개 문서 건너뜀");
print("   - 페이지네이션: skip((page-1) * pageSize).limit(pageSize)");

print("\n8. findOne:");
print("   - 조건에 맞는 첫 번째 문서만 반환");
print("   - sort와 함께 사용 가능");
print("   - 결과가 없으면 null 반환");

print("\n9. 정규표현식:");
print("   - { 필드: { $regex: /패턴/ } }");
print("   - 대소문자 구분 없이: { $regex: /패턴/i }");
print("   - 시작: { $regex: /^패턴/ }");
print("   - 끝: { $regex: /패턴$/ }");

print("\n10. 실무 활용:");
print("   - 검색 기능: $regex, $in, $or");
print("   - 목록 조회: find, sort, limit, skip");
print("   - 상세 조회: findOne");
print("   - 성능 최적화: projection으로 필요한 필드만 조회");
print("   - 인덱스 활용: 자주 조회하는 필드에 인덱스 생성");
