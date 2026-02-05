// ============================================
// 챕터 02 - 솔루션 1: BSON 타입 활용
// ============================================
//
// 이 솔루션은 다양한 BSON 타입을 사용하여
// 실무적인 상품 Document를 설계하고 삽입하는 방법을 보여줍니다.
// ============================================

print("========== 1. 'learning' 데이터베이스 선택 ==========");
use learning;
print(`현재 데이터베이스: ${db.getName()}`);


print("\n========== 2. 상품 문서 설계 및 삽입 ==========");

// 상품 문서 정의
const product1 = {
    name: "무선 이어폰",
    price: NumberDecimal("89000.99"),      // BSON Decimal128 (금융 데이터)
    stock: NumberInt(150),                  // BSON Int32 명시적 지정
    rating: 4.5,                            // BSON Double
    active: true,                           // BSON Boolean
    registeredAt: new Date(),               // BSON Date
    tags: ["전자제품", "오디오", "무선", "가성비"],  // BSON Array
    supplier: {                             // BSON Embedded Document
        name: "ABC Electronics",
        country: "중국",
        rating: 4.2
    },
    productId: ObjectId()                   // BSON ObjectId
};

const insertResult = db.products.insertOne(product1);
print(`✓ 첫 번째 상품 삽입 완료`);
print(`  _id: ${insertResult.insertedId}`);


print("\n========== 3. 삽입된 문서 확인 ==========");
print("저장된 상품 정보:");
db.products.findOne().pretty();


print("\n========== 4. 여러 상품 삽입 ==========");

// 여러 상품 한 번에 삽입
const products = [
    {
        name: "MacBook Pro 14인치",
        price: NumberDecimal("2490000.00"),  // 높은 가격
        stock: NumberInt(20),
        rating: 4.8,
        active: true,
        registeredAt: new Date("2024-01-10"),
        tags: ["전자제품", "컴퓨터", "노트북", "프리미엄"],
        supplier: {
            name: "Apple",
            country: "미국",
            rating: 4.9
        }
    },
    {
        name: "깨끗한 코드",
        price: NumberDecimal("45000.00"),    // 중간 가격
        stock: NumberInt(500),
        rating: 4.7,
        active: true,
        registeredAt: new Date("2023-06-15"),
        tags: ["도서", "기술", "프로그래밍"],
        supplier: {
            name: "한빛미디어",
            country: "대한민국",
            rating: 4.5
        }
    },
    {
        name: "iPhone 15 Pro",
        price: NumberDecimal("1490000.00"),  // 높은 가격
        stock: NumberInt(100),
        rating: 4.6,
        active: true,
        registeredAt: new Date("2024-02-01"),
        tags: ["전자제품", "스마트폰", "애플"],
        supplier: {
            name: "Apple",
            country: "미국",
            rating: 4.9
        }
    },
    {
        name: "유기농 녹차",
        price: NumberDecimal("12500.50"),    // 낮은 가격
        stock: NumberInt(1000),
        rating: 4.3,
        active: true,
        registeredAt: new Date("2024-01-20"),
        tags: ["식품", "음료", "유기농", "건강"],
        supplier: {
            name: "한국 차 회사",
            country: "대한민국",
            rating: 4.4
        }
    }
];

const insertManyResult = db.products.insertMany(products);
print(`✓ ${insertManyResult.insertedIds.length}개 상품 추가 삽입`);


print("\n========== 5. 모든 상품 확인 ==========");
print(`총 상품 개수: ${db.products.countDocuments()}개\n`);

db.products.find().forEach((product, index) => {
    print(`[상품 ${index + 1}]`);
    print(`  이름: ${product.name}`);
    print(`  가격: ${product.price} 원`);
    print(`  재고: ${product.stock}개`);
    print(`  평점: ${product.rating}점`);
    print(`  공급자: ${product.supplier.name} (${product.supplier.country})`);
    print(`  태그: ${product.tags.join(", ")}`);
    print();
});


print("========== 6. BSON 타입별 필드 분석 ==========");

const sample = db.products.findOne();

print("BSON 타입 확인:");
print(`  name: ${typeof sample.name} -> String`);
print(`  price: ${typeof sample.price} -> Decimal128`);
print(`  stock: ${typeof sample.stock} -> Int32`);
print(`  rating: ${typeof sample.rating} -> Double`);
print(`  active: ${typeof sample.active} -> Boolean`);
print(`  registeredAt: ${typeof sample.registeredAt} -> Date (${sample.registeredAt})`);
print(`  tags: ${Array.isArray(sample.tags) ? "Array" : "Not an array"}`);
print(`  supplier: ${typeof sample.supplier} -> Embedded Document`);
print(`  _id: ${sample._id.constructor.name}`);


print("\n========== 7. 특정 필드만 조회 ==========");

// Projection을 사용하여 특정 필드만 조회
print("상품명과 가격만 조회:");
db.products.find(
    {},
    { name: 1, price: 1, _id: 0 }
).forEach(product => {
    print(`  ${product.name}: ${product.price}원`);
});


print("\n========== 8. 조건 조회 ==========");

// 가격이 100000 이상인 상품
print("\n가격이 100000원 이상인 상품:");
db.products.find(
    { price: { $gte: NumberDecimal("100000") } },
    { name: 1, price: 1, _id: 0 }
).forEach(product => {
    print(`  ${product.name}: ${product.price}원`);
});

// 특정 태그를 가진 상품
print("\n'전자제품' 태그를 가진 상품:");
db.products.find(
    { tags: "전자제품" },
    { name: 1, tags: 1, _id: 0 }
).forEach(product => {
    print(`  ${product.name}: ${product.tags.join(", ")}`);
});

// 공급자가 Apple인 상품
print("\nApple에서 공급하는 상품:");
db.products.find(
    { "supplier.name": "Apple" },
    { name: 1, "supplier.name": 1, _id: 0 }
).forEach(product => {
    print(`  ${product.name}`);
});


// ============================================
// 📝 BSON 타입 요약
// ============================================
/*
주요 BSON 타입:

1. String (문자열)
   - 예: "무선 이어폰"
   - 사용: 텍스트 데이터

2. Decimal128 (고정밀 소수)
   - 예: NumberDecimal("89000.99")
   - 사용: 금융 데이터, 통화, 정확한 소수점 필요

3. Int32 (32비트 정수)
   - 예: NumberInt(150)
   - 사용: 재고, 수량, 작은 정수값

4. Int64 (64비트 정수)
   - 예: NumberLong("9223372036854775807")
   - 사용: 매우 큰 정수값

5. Double (64비트 실수)
   - 예: 4.5, 3.14159
   - 사용: 평점, 온도, 일반 실수값
   - 주의: 부동소수점 오차 가능

6. Boolean (불리언)
   - 예: true, false
   - 사용: 활성 여부, 플래그

7. Date (날짜/시간)
   - 예: new Date(), ISODate("2024-02-01")
   - 사용: 생성일, 수정일, 이벤트 시간

8. ObjectId (유니크 식별자)
   - 예: ObjectId("507f1f77bcf86cd799439011")
   - 사용: Document의 _id, 참조 ID
   - 특징: 12바이트, 타임스탬프 포함, 분산 환경에 최적

9. Array (배열)
   - 예: ["전자제품", "오디오", "무선"]
   - 사용: 다중 값, 태그, 카테고리

10. Embedded Document (객체)
    - 예: { name: "ABC", country: "중국" }
    - 사용: 중첩 구조, 관련 데이터 그룹화

11. Null (널값)
    - 예: null
    - 사용: 필드 없음 표현

12. Binary (바이너리)
    - 예: BinData(0, "base64==")
    - 사용: 이미지, 파일, 바이너리 데이터

13. Regular Expression (정규식)
    - 예: /pattern/i
    - 사용: 문자열 패턴 매칭

14. Timestamp (타임스탬프)
    - 예: Timestamp(1638360000, 1)
    - 사용: 내부 복제 로그 (사용 자제)

주의사항:
- Double은 부동소수점 오차가 있을 수 있으므로
  금융 데이터는 반드시 Decimal128 사용
- 날짜는 Date 타입 사용 (문자열 금지)
- 큰 정수는 NumberLong 또는 NumberInt 명시 권장
*/

print("\n=== BSON 타입 실습 완료 ===");
