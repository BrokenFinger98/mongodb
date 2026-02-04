/**
 * MongoDB 기초 - Chapter 01: 첫 번째 문서
 *
 * 학습 목표:
 * - MongoDB에 첫 번째 문서 삽입
 * - MongoDB 문서 구조 이해 (JSON 형식)
 * - 삽입된 문서 확인
 * - ObjectId (_id 필드) 이해
 * - 기본 CRUD 작업 (생성 및 읽기) 수행
 *
 * 준비사항:
 * - 01-connection.js 및 02-collection-basics.js를 먼저 실행하거나
 * - MongoDB에 연결: mongosh
 *
 * 실행 방법: mongosh < 03-first-document.js
 *
 * 핵심 개념:
 * MongoDB의 문서는 JSON 객체 또는 SQL 테이블의 행과 유사합니다.
 * 문서는 중첩된 객체와 배열을 가질 수 있어 유연성을 제공합니다.
 */

// ============================================
// 1. 설정 - 학습 데이터베이스 사용
// ============================================
print("=== MongoDB First Document Experience ===\n");

use learningdb;
print("Connected to: " + db.getName() + "\n");


// ============================================
// 2. 첫 번째 문서 삽입
// ============================================
print("=== Inserting Your First Document ===\n");

// 문서는 키-값 쌍을 가진 JSON 형식 객체입니다
var firstUser = {
  name: "Alice Johnson",
  email: "alice@example.com",
  age: 28,
  city: "Seoul",
  isActive: true
};

// 문서를 'users' 컬렉션에 삽입합니다
// MongoDB는 컬렉션이 없으면 자동으로 생성합니다
var insertResult = db.users.insertOne(firstUser);

print("Document inserted successfully!");
print("Inserted ID: " + insertResult.insertedId);


// ============================================
// 3. 여러 문서 한 번에 삽입
// ============================================
print("\n=== Inserting Multiple Documents ===\n");

// 한 번의 작업으로 여러 문서 삽입
var multipleUsers = [
  {
    name: "Bob Smith",
    email: "bob@example.com",
    age: 35,
    city: "Busan",
    isActive: true
  },
  {
    name: "Charlie Brown",
    email: "charlie@example.com",
    age: 22,
    city: "Daegu",
    isActive: false
  },
  {
    name: "Diana Prince",
    email: "diana@example.com",
    age: 30,
    city: "Incheon",
    isActive: true
  }
];

var insertManyResult = db.users.insertMany(multipleUsers);

print("Inserted " + insertManyResult.insertedIds.length + " documents");
print("Inserted IDs: " + JSON.stringify(insertManyResult.insertedIds));


// ============================================
// 4. 모든 문서 찾기
// ============================================
print("\n=== Finding All Documents ===\n");

// 컬렉션의 모든 문서 조회
// .find()는 커서를 반환하며, 반복 처리하거나 배열로 변환할 수 있습니다
var allUsers = db.users.find();

print("All users in collection:");
allUsers.forEach(function(user) {
  print("  - " + user.name + " (" + user.email + ") from " + user.city);
});


// ============================================
// 5. 문서 개수 세기
// ============================================
print("\n=== Counting Documents ===\n");

// 전체 문서 개수 세기
var totalUsers = db.users.countDocuments();
print("Total users in collection: " + totalUsers);


// ============================================
// 6. 특정 문서 찾기
// ============================================
print("\n=== Finding a Specific Document ===\n");

// 쿼리와 일치하는 첫 번째 문서 찾기
var specificUser = db.users.findOne({ name: "Alice Johnson" });

if (specificUser) {
  print("Found user:");
  print("  Name: " + specificUser.name);
  print("  Email: " + specificUser.email);
  print("  Age: " + specificUser.age);
  print("  City: " + specificUser.city);
  print("  Active: " + specificUser.isActive);
  print("  MongoDB ID: " + specificUser._id);
} else {
  print("User not found");
}


// ============================================
// 7. _id 필드 이해
// ============================================
print("\n=== Understanding the _id Field ===\n");

print("MongoDB는 각 문서에 '_id' 필드를 자동으로 생성합니다.");
print("이는 기본 키(고유 식별자) 역할을 합니다.\n");

// ID와 함께 모든 문서 표시
print("All documents with their IDs:");
db.users.find().forEach(function(user) {
  print("  _id: " + user._id + " | Name: " + user.name);
});


// ============================================
// 8. 특정 조건을 가진 문서 찾기
// ============================================
print("\n=== Finding Documents with Conditions ===\n");

// 25세 이상의 모든 사용자 찾기
var olderUsers = db.users.find({ age: { $gt: 25 } });

print("Users older than 25:");
olderUsers.forEach(function(user) {
  print("  - " + user.name + " (Age: " + user.age + ")");
});


// ============================================
// 9. 문서 찾기 및 형식화된 JSON으로 표시
// ============================================
print("\n=== Full Document Details (Pretty Print) ===\n");

// 하나의 문서를 찾아 모든 세부사항 표시
var detailedUser = db.users.findOne({ city: "Seoul" });

print("Full details of user from Seoul:");
print(JSON.stringify(detailedUser, null, 2));


// ============================================
// 10. 컬렉션 통계
// ============================================
print("\n=== Collection Statistics ===\n");

var stats = db.users.stats();
print("Total documents: " + stats.count);
print("Average document size: " + Math.round(stats.avgObjSize) + " bytes");
print("Total storage size: " + stats.size + " bytes");


// ============================================
// 11. 문서 업데이트
// ============================================
print("\n=== Updating a Document ===\n");

// Alice의 정보 업데이트
db.users.updateOne(
  { name: "Alice Johnson" },  // 조건 찾기
  { $set: { age: 29, city: "Seoul" } }  // 업데이트 작업
);

print("Updated Alice's age to 29");

// 업데이트된 문서 표시
var updatedAlice = db.users.findOne({ name: "Alice Johnson" });
print("Updated document: " + JSON.stringify(updatedAlice, null, 2));


// ============================================
// 12. 문서 삭제
// ============================================
print("\n=== Deleting a Document ===\n");

print("Before deletion - Total users: " + db.users.countDocuments());

// Charlie의 문서 삭제
db.users.deleteOne({ name: "Charlie Brown" });

print("Deleted Charlie Brown's document");
print("After deletion - Total users: " + db.users.countDocuments());


// ============================================
// 요약 및 핵심 개념
// ============================================
print("\n=== Key Takeaways ===");
print("1. 문서는 유연한 구조를 가진 JSON 형식 객체입니다");
print("2. insertOne()은 단일 문서를 추가합니다");
print("3. insertMany()는 여러 문서를 한 번에 추가합니다");
print("4. find()는 문서를 조회합니다; findOne()은 첫 번째 일치 항목을 가져옵니다");
print("5. 모든 문서는 '_id' 필드를 가집니다 (기본 키)");
print("6. _id는 제공되지 않으면 자동으로 ObjectId로 생성됩니다");
print("7. countDocuments()는 문서 개수를 반환합니다");
print("8. updateOne()은 문서를 수정합니다");
print("9. deleteOne()은 문서를 제거합니다");
print("10. 쿼리는 $gt, $set 등의 연산자와 함께 JSON 문법을 사용합니다\n");

print("=== What's Next ===");
print("- Learn about more query operators in 03-queries");
print("- Master CRUD operations in 02-crud");
print("- Explore aggregation pipeline in 05-aggregation\n");
