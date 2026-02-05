// ============================================
// 챕터 03 - 해답 3: update 연습
// ============================================

// 데이터베이스 선택
use('ecommerce');

// ============================================
// 사전 준비: 기존 데이터 확인
// ============================================
const count = db.products.countDocuments();
print(`현재 상품 개수: ${count}개\n`);


// ============================================
// 해답 1: updateOne으로 단일 문서 수정
// ============================================

print("=== 해답 1: '무선 마우스' 가격 변경 ===");
const result1 = db.products.updateOne(
  { name: "무선 마우스" },
  { $set: { price: 25900 } }
);

print(`매칭된 문서: ${result1.matchedCount}개`);
print(`수정된 문서: ${result1.modifiedCount}개`);

// 결과 확인
const mouse = db.products.findOne({ name: "무선 마우스" });
print(`변경된 가격: ${mouse.price}원\n`);


// ============================================
// 해답 2: $inc로 재고 증가
// ============================================

print("=== 해답 2: '기계식 키보드' 재고 +10 ===");
const result2 = db.products.updateOne(
  { name: "기계식 키보드" },
  { $inc: { stock: 10 } }
);

print(`수정된 문서: ${result2.modifiedCount}개`);

// 결과 확인
const keyboard = db.products.findOne({ name: "기계식 키보드" });
print(`변경된 재고: ${keyboard.stock}개\n`);


// ============================================
// 해답 3: $inc로 재고 감소
// ============================================

print("=== 해답 3: 'USB-C 케이블' 재고 -5 ===");
const result3 = db.products.updateOne(
  { name: "USB-C 케이블" },
  { $inc: { stock: -5 } }
);

print(`수정된 문서: ${result3.modifiedCount}개`);

// 결과 확인
const cable = db.products.findOne({ name: "USB-C 케이블" });
print(`변경된 재고: ${cable.stock}개\n`);


// ============================================
// 해답 4: $push로 배열에 요소 추가
// ============================================

print("=== 해답 4: '노트북 거치대' 태그 추가 ===");
const result4 = db.products.updateOne(
  { name: "노트북 거치대" },
  { $push: { tags: "ergonomic" } }
);

print(`수정된 문서: ${result4.modifiedCount}개`);

// 결과 확인
const stand = db.products.findOne({ name: "노트북 거치대" });
print(`변경된 tags: ${stand.tags.join(", ")}\n`);


// ============================================
// 해답 5: 여러 필드 동시 수정
// ============================================

print("=== 해답 5: '블루투스 스피커' 재고 & active 변경 ===");
const result5 = db.products.updateOne(
  { name: "블루투스 스피커" },
  {
    $set: {
      stock: 20,
      active: true
    }
  }
);

print(`수정된 문서: ${result5.modifiedCount}개`);

// 결과 확인
const speaker = db.products.findOne({ name: "블루투스 스피커" });
print(`변경된 재고: ${speaker.stock}개`);
print(`변경된 active: ${speaker.active}\n`);


// ============================================
// 해답 6: updateMany로 여러 문서 일괄 수정
// ============================================

print("=== 해답 6: electronics 카테고리에 'popular' 태그 추가 ===");
const result6 = db.products.updateMany(
  { category: "electronics" },
  { $push: { tags: "popular" } }
);

print(`매칭된 문서: ${result6.matchedCount}개`);
print(`수정된 문서: ${result6.modifiedCount}개`);

// 결과 확인
print("변경된 상품들:");
db.products.find({ category: "electronics" }).forEach(doc => {
  print(`  - ${doc.name}: ${doc.tags.join(", ")}`);
});
print("");


// ============================================
// 해답 7: 조건부 업데이트
// ============================================

print("=== 해답 7: 재고 50 이상 상품 active = true ===");
const result7 = db.products.updateMany(
  { stock: { $gte: 50 } },
  { $set: { active: true } }
);

print(`매칭된 문서: ${result7.matchedCount}개`);
print(`수정된 문서: ${result7.modifiedCount}개`);

// 결과 확인
print("재고 50 이상 상품들:");
db.products.find({ stock: { $gte: 50 } }).forEach(doc => {
  print(`  - ${doc.name}: 재고 ${doc.stock}개, active: ${doc.active}`);
});
print("");


// ============================================
// 해답 8: upsert 옵션 사용 (첫 실행)
// ============================================

print("=== 해답 8: '웹캠' upsert (첫 실행 - 생성됨) ===");
const result8 = db.products.updateOne(
  { name: "웹캠" },
  {
    $set: {
      name: "웹캠",
      price: 45000,
      category: "electronics",
      stock: 20,
      active: true
    }
  },
  { upsert: true }
);

print(`매칭된 문서: ${result8.matchedCount}개`);
print(`수정된 문서: ${result8.modifiedCount}개`);
print(`Upserted ID: ${result8.upsertedId || "없음 (기존 문서 수정)"}`);

// 결과 확인
const webcam = db.products.findOne({ name: "웹캠" });
print(`생성된 상품: ${webcam.name} - ${webcam.price}원\n`);


// ============================================
// 해답 9: upsert 재실행 (업데이트)
// ============================================

print("=== 해답 9: '웹캠' upsert (두 번째 실행 - 수정됨) ===");
const result9 = db.products.updateOne(
  { name: "웹캠" },
  {
    $set: {
      price: 48000
    }
  },
  { upsert: true }
);

print(`매칭된 문서: ${result9.matchedCount}개`);
print(`수정된 문서: ${result9.modifiedCount}개`);
print(`Upserted ID: ${result9.upsertedId || "없음 (기존 문서 수정)"}`);

// 결과 확인
const webcam2 = db.products.findOne({ name: "웹캠" });
print(`수정된 가격: ${webcam2.price}원\n`);


// ============================================
// 해답 10: 복합 연산자 사용
// ============================================

print("=== 해답 10: accessories 카테고리 재고 +5 & 'bestseller' 태그 추가 ===");
const result10 = db.products.updateMany(
  { category: "accessories" },
  {
    $inc: { stock: 5 },
    $push: { tags: "bestseller" }
  }
);

print(`매칭된 문서: ${result10.matchedCount}개`);
print(`수정된 문서: ${result10.modifiedCount}개`);

// 결과 확인
print("변경된 상품들:");
db.products.find({ category: "accessories" }).forEach(doc => {
  print(`  - ${doc.name}: 재고 ${doc.stock}개, tags: ${doc.tags.join(", ")}`);
});
print("");


// ============================================
// 해답 11: 업데이트 결과 통계 확인
// ============================================

print("=== 해답 11: active가 true인 상품 개수 ===");
const activeCount = db.products.countDocuments({ active: true });
print(`Active 상품: ${activeCount}개\n`);


// ============================================
// 📚 학습 정리
// ============================================
print("=".repeat(50));
print("📚 학습한 내용 정리");
print("=".repeat(50));

print("\n1. updateOne:");
print("   - 조건에 맞는 첫 번째 문서만 수정");
print("   - 문법: db.collection.updateOne(필터, 업데이트연산자, 옵션)");

print("\n2. updateMany:");
print("   - 조건에 맞는 모든 문서 수정");
print("   - 대량 업데이트 시 사용");

print("\n3. 주요 업데이트 연산자:");
print("   - $set: 필드 값 설정 (없으면 추가)");
print("   - $unset: 필드 제거");
print("   - $inc: 숫자 필드 증감");
print("   - $mul: 숫자 필드 곱하기");
print("   - $rename: 필드명 변경");
print("   - $min: 현재 값보다 작으면 업데이트");
print("   - $max: 현재 값보다 크면 업데이트");
print("   - $currentDate: 현재 날짜/시간으로 설정");

print("\n4. 배열 업데이트 연산자:");
print("   - $push: 배열에 요소 추가");
print("   - $pop: 배열 첫/마지막 요소 제거");
print("   - $pull: 조건에 맞는 요소 제거");
print("   - $addToSet: 중복 없이 배열에 추가");
print("   - $each: $push/$addToSet과 함께 여러 요소 추가");

print("\n5. upsert 옵션:");
print("   - 조건에 맞는 문서가 없으면 새로 생성");
print("   - 있으면 업데이트");
print("   - 멱등성(idempotency) 보장에 유용");

print("\n6. 반환값:");
print("   - matchedCount: 조건에 맞는 문서 수");
print("   - modifiedCount: 실제 수정된 문서 수");
print("   - upsertedId: upsert로 생성된 문서의 _id");
print("   - acknowledged: 작업 승인 여부");

print("\n7. 실무 활용:");
print("   - 재고 관리: $inc로 증감");
print("   - 상태 변경: $set으로 필드 업데이트");
print("   - 태그/카테고리 추가: $push, $addToSet");
print("   - 조회수/좋아요: $inc로 카운터 증가");
print("   - 캐시 업데이트: upsert로 없으면 생성, 있으면 갱신");

print("\n8. 주의사항:");
print("   - updateOne/updateMany는 반드시 업데이트 연산자 사용");
print("   - 잘못된 예: updateOne(필터, { name: '값' }) ❌");
print("   - 올바른 예: updateOne(필터, { $set: { name: '값' } }) ✅");
print("   - 연산자 없이 사용하면 문서 전체가 교체됨 (replaceOne)");
