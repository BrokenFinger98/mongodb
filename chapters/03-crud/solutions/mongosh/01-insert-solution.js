// ============================================
// 챕터 03 - 해답 1: insertOne/insertMany 연습
// ============================================

// 데이터베이스 선택
use('ecommerce');

// ============================================
// 해답 1: insertOne으로 첫 번째 상품 삽입하기
// ============================================

db.products.insertOne({
  name: "무선 마우스",
  price: 29900,
  category: "electronics",
  stock: 50,
  tags: ["wireless", "computer", "accessory"],
  active: true
});

print("✅ 해답 1: 무선 마우스 삽입 완료");


// ============================================
// 해답 2: insertMany로 여러 상품 일괄 삽입하기
// ============================================

db.products.insertMany([
  {
    name: "기계식 키보드",
    price: 89000,
    category: "electronics",
    stock: 30,
    tags: ["mechanical", "computer"],
    active: true
  },
  {
    name: "USB-C 케이블",
    price: 12000,
    category: "electronics",
    stock: 100,
    tags: ["cable", "usb"],
    active: true
  },
  {
    name: "노트북 거치대",
    price: 35000,
    category: "accessories",
    stock: 25,
    tags: ["stand", "laptop"],
    active: true
  }
]);

print("✅ 해답 2: 3개 상품 일괄 삽입 완료");


// ============================================
// 해답 3: ordered 옵션 실험하기
// ============================================

const testProducts = [
  { _id: "test001", name: "상품A", price: 10000, category: "test", stock: 10 },
  { _id: "test002", name: "상품B", price: 20000, category: "test", stock: 20 },
  { _id: "test001", name: "상품C (중복ID)", price: 30000, category: "test", stock: 30 },
  { _id: "test003", name: "상품D", price: 40000, category: "test", stock: 40 }
];

// ordered: true로 시도 (기본값)
try {
  db.products.insertMany(testProducts, { ordered: true });
} catch (e) {
  print("❌ ordered: true - 중복 _id 에러 발생 (예상됨)");
  print("   에러 메시지:", e.message);
}

// 결과 확인 (test001, test002만 삽입되고 test003은 삽입 안 됨)
print("\nordered: true 결과 (test001, test002만 삽입됨):");
db.products.find({ _id: { $regex: /^test/ } }).toArray();

// test 데이터 정리
db.products.deleteMany({ _id: { $regex: /^test/ } });

print("\n--- 데이터 정리 후 ordered: false 테스트 ---\n");

// ordered: false로 시도
try {
  db.products.insertMany(testProducts, { ordered: false });
} catch (e) {
  print("⚠️  ordered: false - 일부 에러 발생했지만 계속 진행됨");
  print("   에러 메시지:", e.message);
}

// 결과 확인 (test001, test002, test003이 모두 삽입됨)
print("\nordered: false 결과 (test001, test002, test003 모두 삽입됨):");
db.products.find({ _id: { $regex: /^test/ } }).toArray();

print("\n✅ 해답 3: ordered 옵션 테스트 완료");
print("   - ordered: true는 에러 발생 시 즉시 중단");
print("   - ordered: false는 에러가 있어도 유효한 문서는 계속 삽입");

// test 데이터 정리
db.products.deleteMany({ _id: { $regex: /^test/ } });


// ============================================
// 해답 4: 삽입 결과 확인하기
// ============================================

// 전체 상품 개수 확인
const totalCount = db.products.countDocuments();
print("\n전체 상품 개수:", totalCount);

// 카테고리별로 그룹화하여 개수 확인
print("\n카테고리별 상품 개수:");
db.products.aggregate([
  {
    $group: {
      _id: "$category",
      count: { $sum: 1 }
    }
  },
  {
    $sort: { count: -1 }
  }
]).forEach(doc => {
  print(`  - ${doc._id}: ${doc.count}개`);
});

print("\n✅ 해답 4: 삽입 결과 확인 완료");


// ============================================
// 📚 학습 정리
// ============================================
print("\n" + "=".repeat(50));
print("📚 학습한 내용 정리");
print("=".repeat(50));
print("\n1. insertOne():");
print("   - 단일 문서 삽입");
print("   - 반환값: { acknowledged: true, insertedId: ObjectId(...) }");

print("\n2. insertMany():");
print("   - 여러 문서 일괄 삽입");
print("   - 배열 형태로 전달");
print("   - 반환값: { acknowledged: true, insertedIds: {...} }");

print("\n3. ordered 옵션:");
print("   - ordered: true (기본값)");
print("     → 순차 삽입, 에러 시 즉시 중단");
print("   - ordered: false");
print("     → 병렬 삽입, 에러 있어도 유효한 문서는 계속 삽입");

print("\n4. _id 필드:");
print("   - 명시하지 않으면 자동으로 ObjectId 생성");
print("   - 명시적으로 지정 가능 (문자열, 숫자 등)");
print("   - 중복 _id는 에러 발생");

print("\n5. 실무 활용:");
print("   - 대량 데이터 삽입 시 insertMany() 사용 (성능 향상)");
print("   - 일부 실패해도 계속 진행해야 한다면 ordered: false");
print("   - 트랜잭션이 필요하다면 ordered: true 사용");
