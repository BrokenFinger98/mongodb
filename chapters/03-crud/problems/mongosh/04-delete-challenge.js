// ============================================
// 챕터 03 - 문제 4: delete 연습
// ============================================
// 📋 문제 설명:
//    deleteOne, deleteMany를 사용하여 문서를 삭제하고,
//    soft delete 패턴을 구현합니다.
//
// 🎯 조건:
//    1. deleteOne으로 단일 문서 삭제
//    2. deleteMany로 여러 문서 일괄 삭제
//    3. 조건부 삭제 (필터 사용)
//    4. soft delete 구현 (실제 삭제 대신 상태 변경)
//
// ✅ 예상 결과:
//    - 조건에 맞는 문서만 정확하게 삭제됨
//    - soft delete 시 문서는 유지되고 상태만 변경됨
// ============================================

// 데이터베이스 선택
use('ecommerce');

// ============================================
// 사전 준비: 현재 상품 개수 확인
// ============================================
print("현재 상품 개수:");
db.products.countDocuments();


// ============================================
// TODO 1: deleteOne으로 단일 문서 삭제
// ============================================
// name이 "웹캠"인 상품을 삭제하세요.
// (이전 update 문제에서 upsert로 생성한 상품)

// 삭제 전 확인
db.products.findOne({ name: "웹캠" });

// 여기에 코드를 작성하세요:



// 삭제 후 확인 (null이 반환되어야 함)
db.products.findOne({ name: "웹캠" });


// ============================================
// TODO 2: 조건부 삭제
// ============================================
// stock이 0인 상품을 모두 삭제하세요.

// 삭제 전 확인
db.products.find({ stock: 0 });

// 여기에 코드를 작성하세요:



// 삭제 후 확인 (빈 결과가 반환되어야 함)
db.products.find({ stock: 0 });


// ============================================
// TODO 3: 복합 조건으로 삭제
// ============================================
// 먼저 테스트용 상품을 추가합니다:

db.products.insertMany([
  { name: "구형 마우스", price: 5000, category: "electronics", stock: 3, active: false, tags: ["old"] },
  { name: "구형 키보드", price: 8000, category: "electronics", stock: 2, active: false, tags: ["old"] },
  { name: "낡은 케이블", price: 1000, category: "electronics", stock: 1, active: false, tags: ["old"] }
]);

// category가 "electronics"이면서 active가 false인 상품을 모두 삭제하세요.

// 삭제 전 확인
db.products.find({ category: "electronics", active: false });

// 여기에 코드를 작성하세요:



// 삭제 후 확인 (빈 결과가 반환되어야 함)
db.products.find({ category: "electronics", active: false });


// ============================================
// TODO 4: Soft Delete 구현하기
// ============================================
// 실제 삭제 대신 deleted 필드를 추가하여 삭제 표시만 합니다.
// 이 방법은 데이터를 복구해야 하거나 감사 로그가 필요할 때 유용합니다.

// 테스트용 상품 추가
db.products.insertOne({
  name: "테스트 상품",
  price: 10000,
  category: "test",
  stock: 10,
  active: true,
  deleted: false
});

// "테스트 상품"을 soft delete 하세요:
// - deleted 필드를 true로 설정
// - deletedAt 필드에 현재 시간 추가
// (updateOne 사용)

// 여기에 코드를 작성하세요:



// 결과 확인 (deleted: true, deletedAt이 설정되어야 함)
db.products.findOne({ name: "테스트 상품" });


// ============================================
// TODO 5: Soft Delete된 상품 제외하고 조회
// ============================================
// 일반적인 조회 시 deleted가 true인 상품은 제외합니다.
// deleted가 false이거나 deleted 필드가 존재하지 않는 상품만 조회하세요.
// ($ne 연산자 사용)

// 여기에 코드를 작성하세요:



// ============================================
// TODO 6: Soft Delete된 상품만 조회
// ============================================
// deleted가 true인 상품만 조회하세요. (휴지통 기능)

// 여기에 코드를 작성하세요:



// ============================================
// TODO 7: Soft Delete 복구하기
// ============================================
// "테스트 상품"을 복구하세요:
// - deleted를 false로 설정
// - deletedAt 필드 제거 ($unset 사용)

// 여기에 코드를 작성하세요:



// 결과 확인 (deleted: false, deletedAt 필드 없어야 함)
db.products.findOne({ name: "테스트 상품" });


// ============================================
// TODO 8: 영구 삭제 (Hard Delete)
// ============================================
// soft delete된 상품 중 30일이 지난 것을 실제로 삭제하는 시나리오입니다.
//
// 테스트를 위해 오래된 삭제 날짜를 가진 상품을 추가합니다:

const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 31);

db.products.insertMany([
  {
    name: "오래된 삭제 상품1",
    price: 10000,
    category: "test",
    stock: 0,
    deleted: true,
    deletedAt: thirtyDaysAgo
  },
  {
    name: "오래된 삭제 상품2",
    price: 20000,
    category: "test",
    stock: 0,
    deleted: true,
    deletedAt: thirtyDaysAgo
  },
  {
    name: "최근 삭제 상품",
    price: 30000,
    category: "test",
    stock: 0,
    deleted: true,
    deletedAt: new Date()  // 오늘 삭제
  }
]);

// deleted가 true이고 deletedAt이 30일 이전인 상품을 실제로 삭제하세요.
// ($lt 연산자 사용)

const cutoffDate = new Date();
cutoffDate.setDate(cutoffDate.getDate() - 30);

// 여기에 코드를 작성하세요:



// 결과 확인
// "오래된 삭제 상품1, 2"는 삭제되고 "최근 삭제 상품"만 남아야 함
db.products.find({ deleted: true });


// ============================================
// TODO 9: 테스트 데이터 정리
// ============================================
// category가 "test"인 모든 상품을 삭제하세요.

// 여기에 코드를 작성하세요:



// 정리 확인
db.products.find({ category: "test" });


// ============================================
// TODO 10: 최종 상품 개수 확인
// ============================================
print("최종 상품 개수:");
db.products.countDocuments();

// 카테고리별 상품 개수 확인
db.products.aggregate([
  { $group: { _id: "$category", count: { $sum: 1 } } },
  { $sort: { count: -1 } }
]);


// ============================================
// 💡 힌트
// 👉 힌트 1: deleteOne 기본 문법
//    db.collection.deleteOne({ 필터조건 })
//
// 👉 힌트 2: deleteMany 기본 문법
//    db.collection.deleteMany({ 필터조건 })
//
// 👉 힌트 3: 복합 조건 삭제
//    db.collection.deleteMany({ 필드1: 값1, 필드2: 값2 })
//
// 👉 힌트 4: Soft Delete 구현
//    db.collection.updateOne(
//      { 필터 },
//      { $set: { deleted: true, deletedAt: new Date() } }
//    )
//
// 👉 힌트 5: Soft Delete 제외 조회
//    db.collection.find({ deleted: { $ne: true } })
//    또는
//    db.collection.find({ $or: [
//      { deleted: false },
//      { deleted: { $exists: false } }
//    ]})
//
// 👉 힌트 6: Soft Delete 복구
//    db.collection.updateOne(
//      { 필터 },
//      {
//        $set: { deleted: false },
//        $unset: { deletedAt: "" }
//      }
//    )
//
// 👉 힌트 7: 날짜 비교
//    const cutoffDate = new Date();
//    cutoffDate.setDate(cutoffDate.getDate() - 30);
//    db.collection.deleteMany({
//      deletedAt: { $lt: cutoffDate }
//    })
//
// 👉 힌트 8: 삭제 결과 객체
//    deleteOne/deleteMany는 다음 정보를 반환합니다:
//    - deletedCount: 삭제된 문서 수
//
// 🔍 실무 팁:
//    - Hard Delete: 로그성 데이터, 테스트 데이터
//    - Soft Delete: 사용자 데이터, 주문 데이터 등 복구 가능성이 있는 데이터
//    - TTL 인덱스: 특정 시간 후 자동 삭제 (로그 데이터 관리)
//
// 🔑 정답은 solutions/mongosh/04-delete-challenge.js 참고
// ============================================
