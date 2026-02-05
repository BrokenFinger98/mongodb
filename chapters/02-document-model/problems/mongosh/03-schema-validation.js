// ============================================
// 챕터 02 - 문제 3: Schema Validation 적용
// ============================================
//
// 📋 문제 설명:
//   JSON Schema를 사용하여 'orders' 컬렉션에 데이터 검증 규칙을 적용하세요.
//   필수 필드, 데이터 타입, 범위 검증 등을 포함해야 합니다.
//
// 🎯 조건:
//   - 데이터베이스: 'learning'
//   - 컬렉션: 'orders' (스키마 검증 적용)
//   - 검증 규칙:
//     * 필수 필드: customerId, items, totalAmount, status
//     * customerId: ObjectId
//     * items: 배열 (최소 1개 이상)
//       - productId: ObjectId
//       - quantity: 정수 (최소 1)
//       - price: Decimal128
//     * totalAmount: Decimal128 (0 이상)
//     * status: enum (pending, processing, completed, cancelled)
//     * orderDate: Date (선택사항)
//     * notes: String (선택사항)
//   - validationLevel: "strict" (모든 insert/update 검증)
//   - validationAction: "error" (위반 시 오류)
//
// ✅ 예상 결과:
//   - 검증 규칙을 만족하는 주문 문서 삽입 성공
//   - 검증 규칙 위반 시 삽입 실패 (에러 메시지 표시)
// ============================================

// 1. 'learning' 데이터베이스 선택
// TODO: use 명령어로 learning DB 선택


// 2. Schema Validation이 적용된 'orders' 컬렉션 생성
// TODO: db.createCollection()을 사용하여 검증 규칙이 있는 컬렉션 생성:
//   - bsonType: "object"
//   - required: ["customerId", "items", "totalAmount", "status"]
//   - customerId: { bsonType: "objectId" }
//   - items: {
//       bsonType: "array",
//       minItems: 1,
//       items: {
//         bsonType: "object",
//         required: ["productId", "quantity", "price"],
//         properties: {
//           productId: { bsonType: "objectId" },
//           quantity: { bsonType: "int", minimum: 1 },
//           price: { bsonType: "decimal" }
//         }
//       }
//     }
//   - totalAmount: { bsonType: "decimal", minimum: 0 }
//   - status: { enum: ["pending", "processing", "completed", "cancelled"] }
//   - orderDate: { bsonType: "date" }
//   - notes: { bsonType: "string" }


// 3. 유효한 주문 문서 삽입 (성공 예상)
// TODO: insertOne()을 사용하여 검증을 만족하는 주문 삽입:
//   {
//     customerId: ObjectId(),
//     items: [
//       { productId: ObjectId(), quantity: 2, price: NumberDecimal("50000") },
//       { productId: ObjectId(), quantity: 1, price: NumberDecimal("30000") }
//     ],
//     totalAmount: NumberDecimal("130000"),
//     status: "pending",
//     orderDate: new Date(),
//     notes: "빠른 배송 부탁드립니다"
//   }
//   결과 확인: "acknowledged: true"인지 확인


// 4. 검증 실패 테스트 1 - 필수 필드 누락
// TODO: items 필드를 빈 배열로 설정하여 삽입 시도:
//   {
//     customerId: ObjectId(),
//     items: [],  // minItems: 1 위반
//     totalAmount: NumberDecimal("100000"),
//     status: "pending"
//   }
//   예상: "Document failed validation" 에러


// 5. 검증 실패 테스트 2 - 잘못된 enum 값
// TODO: status에 "invalid_status" 값으로 삽입 시도:
//   {
//     customerId: ObjectId(),
//     items: [
//       { productId: ObjectId(), quantity: 1, price: NumberDecimal("10000") }
//     ],
//     totalAmount: NumberDecimal("10000"),
//     status: "invalid_status"  // enum 위반
//   }
//   예상: "Document failed validation" 에러


// 6. 검증 실패 테스트 3 - 잘못된 데이터 타입
// TODO: quantity를 정수 대신 실수로 설정하여 삽입 시도:
//   {
//     customerId: ObjectId(),
//     items: [
//       { productId: ObjectId(), quantity: 2.5, price: NumberDecimal("10000") }  // 실수 사용
//     ],
//     totalAmount: NumberDecimal("25000"),
//     status: "pending"
//   }
//   예상: "Document failed validation" 에러


// 7. (심화) 현재 검증 규칙 확인
// TODO: db.getCollectionInfos()를 사용하여 orders 컬렉션의 검증 규칙 확인


// ============================================
// 💡 힌트 (막히면 아래를 확인하세요)
// ============================================
//
// 👉 힌트 1:
//   db.createCollection(name, options) 문법입니다.
//   name: "orders"
//   options에 validator, validationLevel, validationAction 포함
//
// 👉 힌트 2:
//   JSON Schema 기본 구조:
//   {
//       $jsonSchema: {
//           bsonType: "object",
//           required: [...],
//           properties: {...},
//           additionalProperties: false  // 추가 필드 거부 (선택)
//       }
//   }
//
// 👉 힌트 3:
//   validationLevel: "strict" 또는 "moderate"
//   - "strict": insert와 update 모두 검증
//   - "moderate": insert만 검증 (update는 스키마 없는 문서도 가능)
//
// 👉 힌트 4:
//   validationAction: "error" 또는 "warn"
//   - "error": 위반 시 삽입 실패 (에러 발생)
//   - "warn": 위반 시 경고만 표시, 삽입 진행
//
// 👉 힌트 5:
//   Array 검증:
//   - minItems: 최소 요소 개수
//   - maxItems: 최대 요소 개수
//   - items: 각 요소의 스키마 정의
//
// 👉 힌트 6:
//   Enum 검증:
//   enum: ["value1", "value2", ...]
//   지정된 값만 허용됩니다.
//
// 👉 힌트 7:
//   숫자 범위 검증:
//   - minimum: 최솟값 (포함)
//   - maximum: 최댓값 (포함)
//   - exclusiveMinimum/exclusiveMaximum: 포함 안 함
//
// 👉 힌트 8:
//   검증 규칙 수정/제거:
//   db.runCommand({
//       collMod: "orders",
//       validator: { ... }  // 새 규칙
//   })
//   또는 전체 제거:
//   db.runCommand({ collMod: "orders", validator: {} })
//
// 🔑 정답은 solutions/03-schema-validation.js를 참고하세요
// ============================================
