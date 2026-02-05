// ============================================
// 챕터 02 - 솔루션 2: 중첩 Document 설계
// ============================================
//
// 이 솔루션은 RDB의 정규화된 구조를
// MongoDB의 비정규화된 중첩 구조로 변환하는 방법을 보여줍니다.
// ============================================

print("========== 1. 'learning' 데이터베이스 선택 ==========");
use learning;
print(`현재 데이터베이스: ${db.getName()}`);


print("\n========== 2. 사용자 프로필 Document 설계 및 삽입 ==========");

// 첫 번째 사용자: 홍길동
const user1 = {
    name: "홍길동",
    age: 30,
    email: "hong@example.com",
    address: {                          // Embedded Document
        city: "서울",
        district: "강남구",
        street: "테헤란로 123",
        zipcode: "06000",
        coordinates: {                  // 깊은 중첩도 가능
            lat: 37.4979,
            lng: 127.0276
        }
    },
    hobbies: ["독서", "영화감상", "등산", "요리"],  // Array
    contacts: [                         // Array of Embedded Documents
        {
            type: "mobile",
            value: "010-1234-5678",
            primary: true
        },
        {
            type: "email",
            value: "hong@example.com",
            primary: false
        },
        {
            type: "work",
            value: "02-1234-5678",
            primary: false
        }
    ],
    joinedAt: new Date("2024-01-15"),
    active: true
};

const insertResult1 = db.users.insertOne(user1);
print(`✓ 첫 번째 사용자 삽입 완료: ${insertResult1.insertedId}`);


print("\n========== 3. 삽입된 문서 확인 ==========");
db.users.findOne().pretty();


print("\n========== 4. 중첩된 주소 필드 조회 (dot notation) ==========");

// "address.city"가 "서울"인 사용자 찾기
print("서울에 거주하는 사용자:");
const seoulUsers = db.users.find({ "address.city": "서울" });
seoulUsers.forEach(user => {
    print(`  ${user.name} - ${user.address.district}`);
});


print("\n========== 5. 배열 내 특정 요소 조회 ==========");

// hobbies에 "독서"를 포함하는 사용자 찾기
print("'독서'를 취미로 가진 사용자:");
const bookLovers = db.users.find({ hobbies: "독서" });
bookLovers.forEach(user => {
    print(`  ${user.name}: ${user.hobbies.join(", ")}`);
});


print("\n========== 6. 중첩 배열의 특정 필드 조회 ==========");

// primary가 true인 연락처를 가진 사용자 찾기
print("주 연락처가 있는 사용자:");
const hasContact = db.users.find({ "contacts.primary": true });
hasContact.forEach(user => {
    const primaryContact = user.contacts.find(c => c.primary === true);
    print(`  ${user.name}: ${primaryContact.type} - ${primaryContact.value}`);
});


print("\n========== 7. 여러 사용자 삽입 ==========");

const users = [
    {
        name: "김철수",
        age: 28,
        email: "kim@example.com",
        address: {
            city: "부산",
            district: "해운대구",
            street: "해운대로 456",
            zipcode: "48000",
            coordinates: {
                lat: 35.1629,
                lng: 129.1604
            }
        },
        hobbies: ["수영", "음악감상", "게임"],
        contacts: [
            { type: "mobile", value: "010-9876-5432", primary: true },
            { type: "email", value: "kim@example.com", primary: false }
        ],
        joinedAt: new Date("2024-01-20"),
        active: true
    },
    {
        name: "이영희",
        age: 32,
        email: "lee@example.com",
        address: {
            city: "대구",
            district: "중구",
            street: "중앙대로 789",
            zipcode: "41900",
            coordinates: {
                lat: 35.8722,
                lng: 128.5965
            }
        },
        hobbies: ["그림", "요가", "여행"],
        contacts: [
            { type: "mobile", value: "010-5555-6666", primary: true },
            { type: "email", value: "lee@example.com", primary: false },
            { type: "work", value: "053-8888-9999", primary: false }
        ],
        joinedAt: new Date("2023-12-10"),
        active: true
    },
    {
        name: "박민준",
        age: 25,
        email: "park@example.com",
        address: {
            city: "인천",
            district: "연수구",
            street: "청송로 321",
            zipcode: "21954",
            coordinates: {
                lat: 37.3927,
                lng: 126.6316
            }
        },
        hobbies: ["프로그래밍", "영화", "운동"],
        contacts: [
            { type: "mobile", value: "010-1111-2222", primary: true },
            { type: "email", value: "park@example.com", primary: false }
        ],
        joinedAt: new Date("2024-02-01"),
        active: false  // 비활성 사용자
    }
];

const insertManyResult = db.users.insertMany(users);
print(`✓ ${insertManyResult.insertedIds.length}명의 추가 사용자 삽입`);


print("\n========== 8. 모든 사용자 확인 ==========");
print(`총 사용자 수: ${db.users.countDocuments()}명\n`);

db.users.find({}, { name: 1, "address.city": 1, hobbies: 1, active: 1, _id: 0 })
    .forEach(user => {
        print(`${user.name} - ${user.address.city} (활성: ${user.active})`);
        print(`  취미: ${user.hobbies.join(", ")}`);
    });


print("\n========== 9. 도시별 사용자 조회 ==========");

// 각 도시의 사용자 그룹화
const cities = ["서울", "부산", "대구", "인천"];
cities.forEach(city => {
    const count = db.users.countDocuments({ "address.city": city });
    if (count > 0) {
        print(`\n${city} (${count}명):`);
        db.users.find(
            { "address.city": city },
            { name: 1, age: 1, email: 1, _id: 0 }
        ).forEach(user => {
            print(`  - ${user.name} (${user.age}세) ${user.email}`);
        });
    }
});


print("\n========== 10. 특정 취미를 가진 사용자 찾기 ==========");

const hobbies = ["독서", "영화", "운동"];
hobbies.forEach(hobby => {
    const users = db.users.find({ hobbies: hobby });
    if (users.count() > 0) {
        print(`\n'${hobby}'를 좋아하는 사용자:`);
        users.forEach(user => {
            print(`  - ${user.name}: ${user.hobbies.join(", ")}`);
        });
    }
});


print("\n========== 11. 좌표로 근처 사용자 찾기 (심화) ==========");

// 서울의 사용자 찾기 (좌표 활용)
print("서울 주변 사용자 (latitude 37도 부근):");
db.users.find({
    "address.coordinates.lat": { $gte: 37, $lte: 38 }
}, { name: 1, "address.city": 1, "address.coordinates": 1, _id: 0 })
    .forEach(user => {
        print(`  ${user.name} (${user.address.city})`);
        print(`    위도: ${user.address.coordinates.lat}, 경도: ${user.address.coordinates.lng}`);
    });


print("\n========== 12. 활성 사용자만 조회 ==========");

print("활성 사용자:");
db.users.find(
    { active: true },
    { name: 1, "address.city": 1, joinedAt: 1, _id: 0 }
).forEach(user => {
    const joinDate = user.joinedAt.toISOString().split('T')[0];
    print(`  - ${user.name} (${user.address.city}, 가입: ${joinDate})`);
});


// ============================================
// 📝 Embedding vs Referencing 비교
// ============================================
/*
RDB 방식 (정규화):
- users 테이블: id, name, age, email
- addresses 테이블: id, user_id (FK), city, district, street, zipcode
- hobbies 테이블: id, hobby (취미 카테고리)
- user_hobbies 테이블: user_id (FK), hobby_id (FK) (M2M)
- contacts 테이블: id, user_id (FK), type, value, primary

조회: 5개 테이블 JOIN 필요 (성능 저하, 복잡한 SQL)

MongoDB 방식 (비정규화 - Embedding):
- users 컬렉션: 모든 정보가 하나의 Document에 포함

조회: 한 번의 쿼리 (높은 성능)

장점:
1. 한 번의 쿼리로 모든 관련 데이터 조회
2. 데이터 일관성 보장 용이 (원자성)
3. 읽기 성능 최적화
4. 코드 간결성

단점:
1. 데이터 중복 가능성
2. 데이터 크기 증가 (16MB 제한)
3. 부분 업데이트 복잡 (전체 Document 수정)
4. 저장 공간 증가

언제 사용?
- 1:1 또는 1:Few 관계
- 함께 조회되는 데이터
- 업데이트가 적은 데이터
- 읽기가 많은 애플리케이션
*/

print("\n========== 13. Document 크기 확인 ==========");

const user = db.users.findOne();
const docSize = Object.bsonsize ? Object.bsonsize(user) : "미지원";
print(`Document 크기: ${docSize} bytes`);
print(`MongoDB Document 크기 제한: 16MB (16,777,216 bytes)`);


print("\n=== 중첩 Document 설계 완료 ===");
