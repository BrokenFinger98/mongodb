/**
 * MongoDB 기초 - Chapter 01: 컬렉션 및 데이터베이스 작업
 *
 * 학습 목표:
 * - 컬렉션이 무엇인지 이해 (SQL의 테이블과 유사)
 * - 명시적으로 컬렉션을 생성하는 방법
 * - 컬렉션 정보를 확인하는 방법
 * - 데이터베이스 통계를 조회하는 방법
 * - 암시적 vs 명시적 컬렉션 생성 이해
 *
 * 준비사항:
 * - 01-connection.js를 먼저 실행하거나
 * - MongoDB에 연결: mongosh
 *
 * 실행 방법: mongosh < 02-collection-basics.js
 */

// ============================================
// 1. 학습 데이터베이스로 전환
// ============================================
print("=== Setting Up Learning Database ===\n");

// 학습 데이터베이스로 작업 중임을 확인합니다
use learningdb;

print("Connected to: " + db.getName() + "\n");


// ============================================
// 2. 현재 컬렉션 확인
// ============================================
print("=== Current Collections ===\n");

// 데이터베이스의 모든 컬렉션 나열
// 새로운 데이터베이스는 비어있을 것입니다
show collections;


// ============================================
// 3. 컬렉션 명시적으로 생성
// ============================================
print("\n=== Creating Collections Explicitly ===\n");

// 방법 1: 간단한 컬렉션 생성
// db.createCollection(collectionName)
db.createCollection("users");
print("Created collection: users");

// 방법 2: 옵션과 함께 컬렉션 생성
// 검증 규칙, 크기 제한 등을 지정할 수 있습니다
db.createCollection("products", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["name", "price"],
      properties: {
        name: {
          bsonType: "string",
          description: "상품 이름 (필수)"
        },
        price: {
          bsonType: ["double", "int"],
          description: "상품 가격 (필수)"
        }
      }
    }
  }
});
print("Created collection: products (with schema validation)");

// 방법 3: 또 다른 간단한 컬렉션 생성
db.createCollection("orders");
print("Created collection: orders");


// ============================================
// 4. 생성 후 컬렉션 나열
// ============================================
print("\n=== Collections After Creation ===\n");

show collections;


// ============================================
// 5. 특정 컬렉션의 정보 조회
// ============================================
print("\n=== Collection Information ===\n");

// 컬렉션의 상세 정보 조회
print("--- Users Collection Stats ---");
db.users.stats();

print("\n--- Products Collection Stats ---");
db.products.stats();


// ============================================
// 6. 데이터베이스 통계 조회
// ============================================
print("\n=== Full Database Statistics ===\n");

// 전체 데이터베이스에 대한 통계 조회
// 전체 크기, 컬렉션 수, 인덱스 등을 표시합니다
db.stats();


// ============================================
// 7. 컬렉션 삭제
// ============================================
print("\n=== Dropping a Collection ===\n");

// 'orders' 컬렉션 제거
// 모든 문서와 메타데이터를 삭제합니다
db.orders.drop();
print("Dropped collection: orders");

// 제거되었는지 확인합니다
print("Collections after dropping orders:");
show collections;


// ============================================
// 8. 모든 컬렉션 이름 조회
// ============================================
print("\n=== All Collection Names ===\n");

// 모든 컬렉션 이름의 배열 조회
var collectionNames = db.getCollectionNames();
print("Collection names: " + JSON.stringify(collectionNames));


// ============================================
// 9. 컬렉션 이름 변경
// ============================================
print("\n=== Renaming a Collection ===\n");

// 이름 변경을 시연하기 위해 임시 컬렉션 생성
db.createCollection("tempCollection");
print("Created: tempCollection");

// 다른 이름으로 변경합니다
db.tempCollection.renameCollection("renamedCollection");
print("Renamed tempCollection to renamedCollection");

show collections;


// ============================================
// 요약
// ============================================
print("\n=== Key Takeaways ===");
print("1. 'show collections' 데이터베이스의 모든 컬렉션 나열");
print("2. 'db.createCollection(name)' 명시적으로 컬렉션 생성");
print("3. 데이터를 삽입할 때 컬렉션이 자동 생성됩니다");
print("4. 'db.collectionName.stats()' 컬렉션 통계 표시");
print("5. 'db.stats()' 데이터베이스 전체 통계 표시");
print("6. 'db.collectionName.drop()' 컬렉션 삭제");
print("7. 'db.getCollectionNames()' 컬렉션 이름의 배열 반환\n");
