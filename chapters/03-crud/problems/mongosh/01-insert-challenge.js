// ============================================
// 챕터 03 - 문제 1: insertOne/insertMany 연습
// ============================================
// 📋 문제 설명:
//    products 컬렉션에 상품 데이터를 삽입하는 다양한 방법을 연습합니다.
//
// 🎯 조건:
//    1. insertOne으로 단일 상품 삽입
//    2. insertMany로 여러 상품 일괄 삽입
//    3. ordered: false 옵션 사용해보기
//    4. 중복 _id 에러 처리 확인
//
// ✅ 예상 결과:
//    - 5개 이상의 상품이 products 컬렉션에 저장됨
//    - 각 상품은 name, price, category, stock, tags 필드 포함
//    - ordered: false 옵션 사용 시 일부 실패해도 나머지 삽입됨
// ============================================

// 데이터베이스 선택
use('ecommerce');

// ============================================
// TODO 1: insertOne으로 첫 번째 상품 삽입하기
// ============================================
// 상품명: "무선 마우스"
// 가격: 29900
// 카테고리: "electronics"
// 재고: 50
// 태그: ["wireless", "computer", "accessory"]
// 활성화: true

// 여기에 코드를 작성하세요:



// ============================================
// TODO 2: insertMany로 여러 상품 일괄 삽입하기
// ============================================
// 최소 3개 이상의 상품을 배열로 작성하여 한 번에 삽입하세요.
//
// 예시 상품들:
// - 기계식 키보드 (89000원, electronics, 재고 30)
// - USB-C 케이블 (12000원, electronics, 재고 100)
// - 노트북 거치대 (35000원, accessories, 재고 25)

// 여기에 코드를 작성하세요:



// ============================================
// TODO 3: ordered 옵션 실험하기
// ============================================
// 동일한 _id를 가진 문서를 포함한 배열로 insertMany 실행
//
// ordered: true (기본값)인 경우:
//   - 중복 _id 만나면 즉시 중단, 이후 문서 삽입 안 됨
//
// ordered: false인 경우:
//   - 중복 _id 있어도 계속 진행, 유효한 문서는 모두 삽입됨
//
// 아래 배열로 두 가지 옵션을 각각 테스트해보세요:

const testProducts = [
  { _id: "test001", name: "상품A", price: 10000, category: "test", stock: 10 },
  { _id: "test002", name: "상품B", price: 20000, category: "test", stock: 20 },
  { _id: "test001", name: "상품C (중복ID)", price: 30000, category: "test", stock: 30 }, // 중복!
  { _id: "test003", name: "상품D", price: 40000, category: "test", stock: 40 }
];

// ordered: true로 시도 (기본값)
// 여기에 코드를 작성하세요:



// 결과 확인
db.products.find({ _id: { $regex: /^test/ } });

// test 데이터 정리
db.products.deleteMany({ _id: { $regex: /^test/ } });

// ordered: false로 시도
// 여기에 코드를 작성하세요:



// 결과 확인 (test001, test002, test003이 삽입되어야 함)
db.products.find({ _id: { $regex: /^test/ } });

// test 데이터 정리
db.products.deleteMany({ _id: { $regex: /^test/ } });


// ============================================
// TODO 4: 삽입 결과 확인하기
// ============================================
// 전체 상품 개수를 확인하세요:

// 여기에 코드를 작성하세요:



// 카테고리별로 그룹화하여 개수 확인:

// 여기에 코드를 작성하세요:




// ============================================
// 💡 힌트
// 👉 힌트 1: insertOne() 문법
//    db.collection.insertOne({ 필드: 값, ... })
//
// 👉 힌트 2: insertMany() 문법
//    db.collection.insertMany([
//      { 문서1 },
//      { 문서2 },
//      ...
//    ])
//
// 👉 힌트 3: ordered 옵션 사용법
//    db.collection.insertMany([...], { ordered: false })
//
// 👉 힌트 4: countDocuments()로 개수 확인
//    db.collection.countDocuments()
//
// 👉 힌트 5: 카테고리별 그룹화는 aggregate 사용
//    db.collection.aggregate([
//      { $group: { _id: "$category", count: { $sum: 1 } } }
//    ])
//
// 🔑 정답은 solutions/mongosh/01-insert-challenge.js 참고
// ============================================
