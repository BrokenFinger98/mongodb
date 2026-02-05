// ============================================
// 챕터 02 - 문제 1: BSON 타입 활용하여 문서 생성
// ============================================
//
// 📋 문제 설명:
//   다양한 BSON 타입을 포함하는 문서를 설계하고 삽입하세요.
//   금융 데이터, 날짜, 배열, 중첩 구조 등을 포함해야 합니다.
//
// 🎯 조건:
//   - 데이터베이스: 'learning'
//   - 컬렉션: 'products'
//   - 필드 구성:
//     * name (String): 상품명
//     * price (Decimal128): 가격 (금융 데이터, 정확한 소수점)
//     * stock (Int32): 재고 수량
//     * rating (Double): 평점 (실수)
//     * active (Boolean): 활성 여부
//     * registeredAt (Date): 등록일
//     * tags (Array): 태그 배열
//     * supplier (Embedded Document): 공급자 정보
//     * productId (ObjectId): 상품 ID
//
// ✅ 예상 결과:
//   - 문서가 성공적으로 삽입됨
//   - 모든 BSON 타입이 올바르게 저장됨
//   - 조회 시 각 필드의 타입이 유지됨
// ============================================

// 1. 'learning' 데이터베이스 선택
// TODO: use 명령어로 learning DB 선택


// 2. 상품 문서 설계 및 삽입
// TODO: db.products.insertOne()을 사용하여 다음을 포함하는 문서 삽입:
//   - name: "무선 이어폰"
//   - price: NumberDecimal("89000.99")  // 금융 데이터
//   - stock: NumberInt(150)              // 32비트 정수
//   - rating: 4.5                        // Double (실수)
//   - active: true                       // Boolean
//   - registeredAt: new Date()           // Date
//   - tags: ["전자제품", "오디오", "무선", "가성비"]  // Array
//   - supplier: {                        // Embedded Document
//       name: "ABC Electronics",
//       country: "중국",
//       rating: 4.2
//     }
//   - productId: ObjectId()              // ObjectId


// 3. 삽입된 문서 조회 및 확인
// TODO: find().pretty()로 삽입된 문서 확인


// 4. (심화) 여러 상품 삽입
// TODO: insertMany()를 사용하여 3개 이상의 다양한 상품 삽입:
//       - 상품 2: 노트북 (높은 가격)
//       - 상품 3: 책 (낮은 가격)
//       - 상품 4: 스마트폰 (중간 가격)
//       각 상품은 다른 태그와 공급자 정보를 포함해야 함


// ============================================
// 💡 힌트 (막히면 아래를 확인하세요)
// ============================================
//
// 👉 힌트 1:
//   금융 데이터는 반드시 Decimal128을 사용하세요.
//   MongoDB에서 NumberDecimal() 함수로 생성합니다.
//   Double(19.99)은 부동소수점 오차가 있을 수 있습니다.
//
// 👉 힌트 2:
//   Int32 명시적 지정: NumberInt(값)
//   Int64: NumberLong(값)
//   Double: 일반 숫자 (3.14) 또는 명시적으로 double 사용
//
// 👉 힌트 3:
//   Date 타입: new Date() 또는 ISODate("2024-02-01")
//   JavaScript Date 객체를 사용하면 BSON Date로 저장됩니다.
//
// 👉 힌트 4:
//   ObjectId는 자동으로 생성됩니다.
//   수동으로 ObjectId()를 호출하거나
//   명시하지 않으면 _id가 자동으로 ObjectId 생성됩니다.
//
// 👉 힌트 5:
//   Embedded Document는 { key: value } 형태입니다.
//   깊이 제한 없이 중첩 가능합니다 (16MB Document 크기 제한 있음).
//
// 👉 힌트 6:
//   Array는 [ ] 괄호로 정의합니다.
//   혼합 타입 배열도 가능합니다: [1, "문자", true, new Date()]
//
// 🔑 정답은 solutions/01-bson-types.js를 참고하세요
// ============================================
