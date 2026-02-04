/**
 * Chapter 04: Query Operators - Element Operators (요소 연산자)
 *
 * 다루는 연산자:
 * - $exists: 지정된 필드가 있는 문서를 매칭
 * - $type: 필드가 지정된 BSON 타입인 문서를 선택
 */

// learning 데이터베이스로 전환
use learningdb;

// 이전 데이터 정리
db.users.drop();

// 필드 존재 여부가 다른 샘플 사용자 데이터 삽입
db.users.insertMany([
    {
        userId: "USER-001",
        username: "hong123",
        email: "hong@example.com",
        age: 28,
        phoneNumber: "010-1234-5678",
        address: {
            city: "Seoul",
            zipcode: "12345"
        },
        hobbies: ["reading", "coding"],
        isPremium: true,
        registeredAt: new Date("2023-01-15")
    },
    {
        userId: "USER-002",
        username: "kim456",
        email: "kim@example.com",
        age: 35,
        // phoneNumber 필드가 없음
        address: {
            city: "Busan",
            zipcode: "67890"
        },
        hobbies: ["gaming"],
        isPremium: false,
        registeredAt: new Date("2023-03-20")
    },
    {
        userId: "USER-003",
        username: "lee789",
        email: "lee@example.com",
        age: "42",  // 참고: age가 문자열이지 숫자가 아님
        phoneNumber: "010-9876-5432",
        // address 필드가 없음
        hobbies: ["music", "sports", "travel"],
        isPremium: true,
        registeredAt: new Date("2023-05-10")
    },
    {
        userId: "USER-004",
        username: "park321",
        email: null,  // email이 존재하지만 null 값
        age: 30,
        phoneNumber: "010-5555-6666",
        address: {
            city: "Incheon"
            // zipcode가 없음
        },
        // hobbies 필드가 없음
        isPremium: true,
        registeredAt: "2023-07-22"  // 참고: Date 대신 문자열
    },
    {
        userId: "USER-005",
        username: "choi654",
        // email 필드가 완전히 없음
        age: 25,
        phoneNumber: "010-7777-8888",
        address: {
            city: "Daegu",
            zipcode: "11111"
        },
        hobbies: [],  // 빈 배열
        isPremium: false,
        registeredAt: new Date("2023-09-05")
    }
]);

print("\n========================================");
print("1. $exists: true - phoneNumber 필드가 있는 문서 찾기");
print("SQL 동등: WHERE phoneNumber IS NOT NULL");
print("========================================");
db.users.find(
    { phoneNumber: { $exists: true } },
    { userId: 1, username: 1, phoneNumber: 1, _id: 0 }
);

print("\n========================================");
print("2. $exists: false - phoneNumber가 없는 문서 찾기");
print("SQL 동등: WHERE phoneNumber IS NULL");
print("참고: 필드가 전혀 존재하지 않는 경우도 매칭됨");
print("========================================");
db.users.find(
    { phoneNumber: { $exists: false } },
    { userId: 1, username: 1, _id: 0 }
);

print("\n========================================");
print("3. 중첩 필드에서 $exists 사용");
print("address.zipcode 필드가 있는 사용자 찾기");
print("========================================");
db.users.find(
    { "address.zipcode": { $exists: true } },
    { userId: 1, username: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("4. 중첩 필드에서 $exists: false 사용");
print("address.zipcode가 없는 사용자 찾기");
print("========================================");
db.users.find(
    { "address.zipcode": { $exists: false } },
    { userId: 1, username: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("5. null과 $exists의 차이");
print("email이 null인 문서 찾기 (누락된 필드 포함)");
print("========================================");
db.users.find(
    { email: null },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n[$exists: true AND null 값 사용]");
print("email 필드가 존재하지만 null인 문서 찾기");
db.users.find(
    { email: { $exists: true, $eq: null } },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n========================================");
print("6. 숫자 코드로 $type 사용 - 문자열 age 찾기");
print("BSON 타입 2 = string");
print("========================================");
db.users.find(
    { age: { $type: 2 } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("7. 문자열 별칭으로 $type 사용 - 숫자 age 찾기");
print("숫자 코드보다 가독성이 좋음");
print("========================================");
db.users.find(
    { age: { $type: "number" } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("8. $type: 'int' vs 'double'");
print("32비트 정수 찾기");
print("========================================");
db.users.find(
    { age: { $type: "int" } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("9. $type: 'date' - 올바른 Date 객체 찾기");
print("========================================");
db.users.find(
    { registeredAt: { $type: "date" } },
    { userId: 1, username: 1, registeredAt: 1, _id: 0 }
);

print("\n========================================");
print("10. 여러 타입과 함께 $type 사용 (배열)");
print("age가 문자열 또는 숫자인 문서 찾기");
print("========================================");
db.users.find(
    { age: { $type: ["string", "number"] } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n========================================");
print("11. $type: 'array' - 필드가 배열인지 확인");
print("========================================");
db.users.find(
    { hobbies: { $type: "array" } },
    { userId: 1, username: 1, hobbies: 1, _id: 0 }
);

print("\n========================================");
print("12. $type: 'object' - 중첩 문서 확인");
print("========================================");
db.users.find(
    { address: { $type: "object" } },
    { userId: 1, username: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("13. $type: 'null' - 명시적으로 null 값 찾기");
print("========================================");
db.users.find(
    { email: { $type: "null" } },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n========================================");
print("14. $exists와 $type 결합");
print("문자열인 email을 가진 사용자 찾기 (null이 아니고 누락되지 않음)");
print("========================================");
db.users.find(
    {
        email: {
            $exists: true,
            $type: "string"
        }
    },
    { userId: 1, username: 1, email: 1, _id: 0 }
);

print("\n========================================");
print("15. 실전: 데이터 품질 검사");
print("잘못된 데이터 타입을 가진 문서 찾기");
print("age는 숫자여야 하고, registeredAt은 Date여야 함");
print("========================================");
print("\n[숫자가 아닌 Age]");
db.users.find(
    { age: { $exists: true, $not: { $type: "number" } } },
    { userId: 1, username: 1, age: 1, _id: 0 }
);

print("\n[Date 객체가 아닌 등록일]");
db.users.find(
    { registeredAt: { $exists: true, $not: { $type: "date" } } },
    { userId: 1, username: 1, registeredAt: 1, _id: 0 }
);

print("\n========================================");
print("16. 실전: 불완전한 프로필 찾기");
print("필수 필드가 누락된 사용자: email 또는 address");
print("========================================");
db.users.find(
    {
        $or: [
            { email: { $exists: false } },
            { email: null },
            { address: { $exists: false } }
        ]
    },
    { userId: 1, username: 1, email: 1, address: 1, _id: 0 }
);

print("\n========================================");
print("일반적인 BSON 타입 참조:");
print("========================================");
print("1 = double (64비트 부동소수점)");
print("2 = string");
print("3 = object (내장 문서)");
print("4 = array");
print("7 = objectId");
print("8 = bool");
print("9 = date");
print("10 = null");
print("16 = int (32비트 정수)");
print("18 = long (64비트 정수)");
print("");
print("가독성을 위해 문자열 별칭 사용:");
print("'double', 'string', 'object', 'array', 'objectId', 'bool', 'date', 'null', 'int', 'long'");

print("\n========================================");
print("예상 출력 요약:");
print("========================================");
print("- 총 사용자: 5명");
print("- phoneNumber가 있는 사용자: 4명");
print("- phoneNumber가 없는 사용자: 1명 (USER-002)");
print("- email 필드는 있지만 null 값: 1명 (USER-004)");
print("- 문자열 age: 1명 (USER-003)");
print("- 숫자 age: 4명");
print("- Date 타입 registeredAt: 4명");
print("- 문자열 타입 registeredAt: 1명 (USER-004)");
