// ============================================
// 챕터 01 - 솔루션 2: 학습용 데이터베이스 생성 및 첫 문서 삽입
// ============================================
//
// 이 솔루션은 다음을 보여줍니다:
// - 데이터베이스 생성 및 선택
// - insertOne() 메서드로 문서 삽입
// - 삽입된 문서 조회 및 확인
// - _id 필드의 자동 생성 이해
// ============================================

print("========== 1. 'learning' 데이터베이스 선택 ==========");
use learning;
print(`현재 데이터베이스: ${db.getName()}`);


print("\n========== 2. 첫 번째 사용자 문서 삽입 ==========");
const insertResult = db.users.insertOne({
    name: "홍길동",
    age: 30,
    email: "hong@example.com",
    createdAt: new Date()
});

print("삽입 결과:");
print(`  - 성공 여부: ${insertResult.acknowledged}`);
print(`  - 생성된 _id: ${insertResult.insertedId}`);


print("\n========== 3. 삽입된 문서 확인 (모두 보기) ==========");
print("모든 문서 조회:");
const allUsers = db.users.find();
allUsers.forEach(user => {
    print(`\n{`);
    print(`  _id: ${user._id}`);
    print(`  name: "${user.name}"`);
    print(`  age: ${user.age}`);
    print(`  email: "${user.email}"`);
    print(`  createdAt: ${user.createdAt}`);
    print(`}`);
});


print("\n========== 4. 삽입된 문서 보기 좋게 포맷팅 ==========");
db.users.find().pretty();


print("\n========== 5. 데이터베이스 목록 확인 ==========");
print("모든 데이터베이스:");
show dbs;

print("\nJavaScript로 확인:");
const databases = db.adminCommand("listDatabases").databases;
const learningDB = databases.find(d => d.name === "learning");
if (learningDB) {
    print(`✓ 'learning' 데이터베이스가 생성되었습니다.`);
    print(`  크기: ${learningDB.sizeOnDisk} bytes`);
} else {
    print("✗ 'learning' 데이터베이스가 아직 생성되지 않았습니다.");
    print("  (데이터가 삽입된 후 생성됨)");
}


print("\n========== 6. (심화) 삽입된 문서의 _id 확인 ==========");
const user = db.users.findOne();

print(`_id 값: ${user._id}`);
print(`_id 타입: ObjectId`);
print(`_id 생성 시간: ${user._id.getTimestamp()}`);

// ObjectId의 구조 설명
print("\nObjectId 구조 (12 bytes):");
print("  - 4 bytes: Unix 타임스탐프 (생성 시간)");
print("  - 5 bytes: 랜덤 값 (프로세스 ID 포함)");
print("  - 3 bytes: 카운터 (동일 초에 생성된 문서 구분)");


print("\n========== 7. (심화) 추가 사용자 삽입 ==========");
print("두 번째, 세 번째 사용자 추가:");

const users = [
    {
        name: "김철수",
        age: 25,
        email: "kim@example.com",
        createdAt: new Date()
    },
    {
        name: "이영희",
        age: 28,
        email: "lee@example.com",
        createdAt: new Date()
    }
];

// insertMany()를 사용하여 여러 문서 삽입
const insertManyResult = db.users.insertMany(users);
print(`삽입된 문서 개수: ${insertManyResult.insertedIds.length}`);
print("삽입된 _id 목록:");
insertManyResult.insertedIds.forEach((id, index) => {
    print(`  ${index + 2}. ${id}`);  // 2번부터 시작 (1번은 홍길동)
});


print("\n========== 8. 최종 결과 확인 ==========");
print("전체 사용자 수:");
const totalCount = db.users.countDocuments();
print(`  총 ${totalCount}명의 사용자가 저장되었습니다.`);

print("\n전체 사용자 목록:");
db.users.find().forEach(user => {
    print(`  - ${user.name} (${user.age}세, ${user.email})`);
});


// ============================================
// 📝 key 개념 설명
// ============================================
/*
1. 데이터베이스 선택/생성
   - use <database_name> 명령어 사용
   - 존재하지 않는 DB도 선택 가능
   - 데이터 삽입 시점에 정식 생성됨
   - show dbs로 보려면 데이터가 있어야 함

2. insertOne() 메서드
   - 하나의 Document를 삽입
   - 반환: { acknowledged: true, insertedId: ... }
   - _id가 없으면 자동으로 ObjectId 생성
   - _id가 중복이면 에러 발생

3. insertMany() 메서드
   - 여러 개의 Document를 한 번에 삽입
   - 반환: { acknowledged: true, insertedIds: [...] }
   - 옵션: { ordered: true/false }
     * true (기본): 삽입 순서 보장, 오류 시 중단
     * false: 순서 무관, 오류 무시하고 계속 진행

4. ObjectId의 특징
   - 12바이트의 유니크한 식별자
   - 분산 환경에서 충돌 없이 생성 가능
   - 생성 시간 정보 포함
   - getTimestamp()로 생성 시간 추출 가능

5. find() 메서드
   - 커서(Cursor) 객체 반환
   - forEach()로 순회 가능
   - pretty()로 보기 좋게 포맷팅
   - findOne()은 첫 번째 문서만 반환

6. countDocuments() 메서드
   - 컬렉션의 문서 개수 반환
   - 필터 조건 지정 가능: db.users.countDocuments({ age: 30 })
*/

print("\n=== 데이터베이스 설정 완료 ===");
