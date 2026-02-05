// ============================================
// 챕터 02 - 솔루션 3: Schema Validation 적용
// ============================================
//
// 이 솔루션은 JSON Schema를 사용하여
// MongoDB 컬렉션에 데이터 검증 규칙을 적용하는 방법을 보여줍니다.
// ============================================

print("========== 1. 'learning' 데이터베이스 선택 ==========");
use learning;
print(`현재 데이터베이스: ${db.getName()}`);


// 기존 orders 컬렉션 삭제 (재실행 시)
if (db.getCollectionNames().includes("orders")) {
    print("\n기존 orders 컬렉션 삭제...");
    db.orders.drop();
}


print("\n========== 2. Schema Validation이 적용된 'orders' 컬렉션 생성 ==========");

db.createCollection("orders", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            title: "Order Schema",
            required: ["customerId", "items", "totalAmount", "status"],
            properties: {
                _id: {
                    bsonType: "objectId",
                    description: "주문 ID (자동 생성)"
                },
                customerId: {
                    bsonType: "objectId",
                    description: "고객 ID (필수, ObjectId)"
                },
                items: {
                    bsonType: "array",
                    minItems: 1,
                    description: "주문 항목 (최소 1개)",
                    items: {
                        bsonType: "object",
                        required: ["productId", "quantity", "price"],
                        properties: {
                            productId: {
                                bsonType: "objectId",
                                description: "상품 ID"
                            },
                            quantity: {
                                bsonType: "int",
                                minimum: 1,
                                description: "수량 (최소 1)"
                            },
                            price: {
                                bsonType: "decimal",
                                description: "단가"
                            }
                        }
                    }
                },
                totalAmount: {
                    bsonType: "decimal",
                    minimum: 0,
                    description: "총 금액 (0 이상)"
                },
                status: {
                    enum: ["pending", "processing", "completed", "cancelled"],
                    description: "주문 상태"
                },
                orderDate: {
                    bsonType: "date",
                    description: "주문일 (선택사항)"
                },
                notes: {
                    bsonType: "string",
                    description: "특수 요청사항 (선택사항)"
                }
            },
            additionalProperties: false
        }
    },
    validationLevel: "strict",
    validationAction: "error"
});

print("✓ orders 컬렉션이 검증 규칙과 함께 생성되었습니다.");
print("  - validationLevel: strict (insert/update 모두 검증)");
print("  - validationAction: error (위반 시 오류 발생)");


print("\n========== 3. 유효한 주문 문서 삽입 (성공 예상) ==========");

const validOrder = {
    customerId: ObjectId(),
    items: [
        {
            productId: ObjectId(),
            quantity: 2,
            price: NumberDecimal("50000")
        },
        {
            productId: ObjectId(),
            quantity: 1,
            price: NumberDecimal("30000")
        }
    ],
    totalAmount: NumberDecimal("130000"),
    status: "pending",
    orderDate: new Date(),
    notes: "빠른 배송 부탁드립니다"
};

try {
    const result = db.orders.insertOne(validOrder);
    print("✓ 주문이 성공적으로 삽입되었습니다.");
    print(`  OrderId: ${result.insertedId}`);
} catch (e) {
    print("✗ 오류 발생:");
    print(`  ${e.message}`);
}


print("\n========== 4. 추가 유효한 주문들 삽입 ==========");

const validOrders = [
    {
        customerId: ObjectId(),
        items: [
            { productId: ObjectId(), quantity: 5, price: NumberDecimal("10000") }
        ],
        totalAmount: NumberDecimal("50000"),
        status: "processing",
        orderDate: new Date("2024-02-01")
        // notes는 생략 (선택 필드)
    },
    {
        customerId: ObjectId(),
        items: [
            { productId: ObjectId(), quantity: 1, price: NumberDecimal("100000") },
            { productId: ObjectId(), quantity: 3, price: NumberDecimal("25000") },
            { productId: ObjectId(), quantity: 2, price: NumberDecimal("15000") }
        ],
        totalAmount: NumberDecimal("170000"),
        status: "completed",
        orderDate: new Date("2024-01-15"),
        notes: "선물용으로 포장해주세요"
    },
    {
        customerId: ObjectId(),
        items: [
            { productId: ObjectId(), quantity: 10, price: NumberDecimal("5000") }
        ],
        totalAmount: NumberDecimal("50000"),
        status: "cancelled",
        orderDate: new Date("2024-01-20"),
        notes: "고객 요청으로 취소"
    }
];

try {
    const result = db.orders.insertMany(validOrders);
    print(`✓ ${result.insertedIds.length}개의 추가 주문이 삽입되었습니다.`);
} catch (e) {
    print("✗ 오류 발생:");
    print(`  ${e.message}`);
}


print("\n========== 5. 검증 실패 테스트 1 - 필수 필드 누락 ==========");

const invalidOrder1 = {
    customerId: ObjectId(),
    items: [],  // minItems: 1 위반 (빈 배열)
    totalAmount: NumberDecimal("100000"),
    status: "pending"
};

print("삽입 시도: items를 빈 배열로 설정");
try {
    db.orders.insertOne(invalidOrder1);
    print("✗ 검증이 작동하지 않음");
} catch (e) {
    print("✓ 예상대로 검증 실패:");
    print(`  에러: ${e.message.substring(0, 100)}...`);
}


print("\n========== 6. 검증 실패 테스트 2 - 잘못된 Enum 값 ==========");

const invalidOrder2 = {
    customerId: ObjectId(),
    items: [
        { productId: ObjectId(), quantity: 1, price: NumberDecimal("10000") }
    ],
    totalAmount: NumberDecimal("10000"),
    status: "invalid_status"  // enum 위반
};

print("삽입 시도: status를 \"invalid_status\"로 설정");
try {
    db.orders.insertOne(invalidOrder2);
    print("✗ 검증이 작동하지 않음");
} catch (e) {
    print("✓ 예상대로 검증 실패:");
    print(`  에러: ${e.message.substring(0, 100)}...`);
}


print("\n========== 7. 검증 실패 테스트 3 - 잘못된 데이터 타입 ==========");

const invalidOrder3 = {
    customerId: ObjectId(),
    items: [
        {
            productId: ObjectId(),
            quantity: 2.5,  // 정수 대신 실수 사용
            price: NumberDecimal("10000")
        }
    ],
    totalAmount: NumberDecimal("25000"),
    status: "pending"
};

print("삽입 시도: quantity를 실수(2.5)로 설정");
try {
    db.orders.insertOne(invalidOrder3);
    print("✗ 검증이 작동하지 않음");
} catch (e) {
    print("✓ 예상대로 검증 실패:");
    print(`  에러: ${e.message.substring(0, 100)}...`);
}


print("\n========== 8. 검증 실패 테스트 4 - 음수 금액 ==========");

const invalidOrder4 = {
    customerId: ObjectId(),
    items: [
        { productId: ObjectId(), quantity: 1, price: NumberDecimal("10000") }
    ],
    totalAmount: NumberDecimal("-1000"),  // 음수 (minimum: 0 위반)
    status: "pending"
};

print("삽입 시도: totalAmount를 음수로 설정");
try {
    db.orders.insertOne(invalidOrder4);
    print("✗ 검증이 작동하지 않음");
} catch (e) {
    print("✓ 예상대로 검증 실패:");
    print(`  에러: ${e.message.substring(0, 100)}...`);
}


print("\n========== 9. 검증 실패 테스트 5 - 잘못된 필드 타입 ==========");

const invalidOrder5 = {
    customerId: "not_an_objectid",  // 문자열 대신 ObjectId 필요
    items: [
        { productId: ObjectId(), quantity: 1, price: NumberDecimal("10000") }
    ],
    totalAmount: NumberDecimal("10000"),
    status: "pending"
};

print("삽입 시도: customerId를 문자열로 설정");
try {
    db.orders.insertOne(invalidOrder5);
    print("✗ 검증이 작동하지 않음");
} catch (e) {
    print("✓ 예상대로 검증 실패:");
    print(`  에러: ${e.message.substring(0, 100)}...`);
}


print("\n========== 10. 현재 검증 규칙 확인 ==========");

const collectionInfo = db.getCollectionInfos().find(c => c.name === "orders");
print("orders 컬렉션 검증 설정:");
print(`  validationLevel: ${collectionInfo.options.validationLevel}`);
print(`  validationAction: ${collectionInfo.options.validationAction}`);
print("\nJSON Schema (일부):");
print(`  필수 필드: ${collectionInfo.options.validator.$jsonSchema.required.join(", ")}`);
print(`  status 허용값: ${collectionInfo.options.validator.$jsonSchema.properties.status.enum.join(", ")}`);


print("\n========== 11. 모든 유효한 주문 확인 ==========");

const totalOrders = db.orders.countDocuments();
print(`총 저장된 주문: ${totalOrders}개\n`);

db.orders.find({}, { customerId: 1, status: 1, totalAmount: 1, _id: 0 })
    .forEach((order, index) => {
        print(`${index + 1}. 상태: ${order.status}, 금액: ${order.totalAmount}원`);
    });


print("\n========== 12. 주문 상태별 통계 ==========");

const statuses = ["pending", "processing", "completed", "cancelled"];
statuses.forEach(status => {
    const count = db.orders.countDocuments({ status: status });
    if (count > 0) {
        const total = db.orders.aggregate([
            { $match: { status: status } },
            { $group: { _id: null, totalAmount: { $sum: { $toDecimal: "$totalAmount" } } } }
        ]).toArray();

        print(`${status}: ${count}건, 총액: ${total[0]?.totalAmount || 0}원`);
    }
});


print("\n========== 13. 검증 규칙 수정 (심화) ==========");

print("검증 규칙 변경: items 최소 개수를 2개로 변경");

db.runCommand({
    collMod: "orders",
    validator: {
        $jsonSchema: {
            bsonType: "object",
            title: "Order Schema (Modified)",
            required: ["customerId", "items", "totalAmount", "status"],
            properties: {
                _id: { bsonType: "objectId" },
                customerId: { bsonType: "objectId" },
                items: {
                    bsonType: "array",
                    minItems: 2,  // 변경: 1 -> 2
                    items: {
                        bsonType: "object",
                        required: ["productId", "quantity", "price"],
                        properties: {
                            productId: { bsonType: "objectId" },
                            quantity: { bsonType: "int", minimum: 1 },
                            price: { bsonType: "decimal" }
                        }
                    }
                },
                totalAmount: { bsonType: "decimal", minimum: 0 },
                status: { enum: ["pending", "processing", "completed", "cancelled"] },
                orderDate: { bsonType: "date" },
                notes: { bsonType: "string" }
            }
        }
    }
});

print("✓ 검증 규칙이 업데이트되었습니다.");


// ============================================
// 📝 Schema Validation 요약
// ============================================
/*
Schema Validation의 목적:
1. 데이터 무결성 보장 (스키마리스 환경에서)
2. 잘못된 데이터 삽입 방지
3. 애플리케이션 레벨 검증 감소

주요 옵션:
1. validationLevel
   - "strict" (기본): insert와 update 모두 검증
   - "moderate": insert만 검증, update는 스키마 없는 문서 허용

2. validationAction
   - "error" (기본): 위반 시 삽입/업데이트 실패
   - "warn": 위반 시 경고만 표시, 계속 진행

JSON Schema 주요 키워드:
- bsonType: 데이터 타입 (object, array, string, int, decimal, date, objectId 등)
- required: 필수 필드 배열
- properties: 필드별 스키마 정의
- minimum/maximum: 숫자 범위
- minItems/maxItems: 배열 크기
- enum: 허용 값 목록
- pattern: 정규식 (문자열 패턴)
- additionalProperties: 추가 필드 허용 여부

타입 검증:
- bsonType: "object" - 객체
- bsonType: "array" - 배열
- bsonType: "string" - 문자열
- bsonType: "int" - 32비트 정수
- bsonType: "long" - 64비트 정수
- bsonType: "decimal" - Decimal128
- bsonType: "double" - 실수
- bsonType: "bool" - 불리언
- bsonType: "date" - 날짜
- bsonType: "objectId" - ObjectId
- bsonType: "null" - null

검증 규칙 생성:
db.createCollection(name, { validator: {...} })

검증 규칙 수정:
db.runCommand({ collMod: "collectionName", validator: {...} })

검증 규칙 제거:
db.runCommand({ collMod: "collectionName", validator: {} })

검증 규칙 조회:
db.getCollectionInfos().find(c => c.name === "collectionName")
*/

print("\n=== Schema Validation 완료 ===");
