/**
 * Chapter 05: Indexes - TTL Index (Time To Live)
 *
 * 학습 목표:
 * - 자동 문서 만료를 위한 TTL 인덱스 생성
 * - TTL 인덱스 동작 및 타이밍 이해
 * - 사용 사례: 세션, 로그, 임시 데이터
 * - TTL 인덱스 성능 모니터링 및 관리
 */

// learning 데이터베이스로 전환
use learningdb;

print("\n=== 1. TTL 인덱스란? ===");

print("TTL (Time To Live) 인덱스:");
print("  - 지정된 시간 후 자동으로 문서 삭제");
print("  - 백그라운드 스레드가 60초마다 실행됨");
print("  - Date 타입 필드에만 작동");
print("  - 복합 인덱스가 될 수 없음");
print("  - 세션, 로그, 캐시 데이터에 완벽");


print("\n=== 2. TTL 인덱스로 세션 컬렉션 생성 ===");

// sessions 컬렉션 삭제 및 재생성
db.sessions.drop();

print("\nsessions 컬렉션에 TTL 인덱스 생성 중...");
print("  필드: createdAt");
print("  TTL: 1800초 (30분)");

// TTL 인덱스 생성
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 1800, name: "session_ttl" }
);

print("\nTTL 인덱스 생성됨!");
printjson(db.sessions.getIndexes().find(idx => idx.name === "session_ttl"));


print("\n=== 3. 테스트 세션 삽입 ===");

print("\n테스트 세션 삽입 중...");

const now = new Date();
const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
const twentyMinutesAgo = new Date(now.getTime() - 20 * 60 * 1000);

db.sessions.insertMany([
  {
    userId: "user1",
    token: "token_abc123",
    createdAt: now,  // 30분 후 만료됨
    lastActivity: now
  },
  {
    userId: "user2",
    token: "token_def456",
    createdAt: twentyMinutesAgo,  // 10분 후 만료됨
    lastActivity: twentyMinutesAgo
  },
  {
    userId: "user3",
    token: "token_ghi789",
    createdAt: oneHourAgo,  // 만료되어야 함 (TTL 스레드가 실행된 경우)
    lastActivity: oneHourAgo
  },
  {
    userId: "user4",
    token: "token_jkl012",
    createdAt: twoHoursAgo,  // 만료되어야 함 (TTL 스레드가 실행된 경우)
    lastActivity: twoHoursAgo
  }
]);

print("삽입 완료!");
print(`전체 세션 수: ${db.sessions.countDocuments()}`);

// 모든 세션 표시
print("\n현재 세션:");
db.sessions.find().forEach(session => {
  const ageMinutes = Math.floor((now - session.createdAt) / 1000 / 60);
  const expiresIn = 30 - ageMinutes;
  const status = expiresIn > 0 ? `${expiresIn}분 후 만료` : "삭제되어야 함";
  print(`  - ${session.userId}: ${ageMinutes}분 전 생성 (${status})`);
});


print("\n=== 4. TTL 인덱스 동작 ===");

print("\nTTL 삭제에 대한 중요 사항:");
print("1. 백그라운드 스레드가 60초마다 실행됨");
print("2. TTL 만료 시 즉시 삭제되지 않음");
print("3. 만료 후 최대 60초의 지연이 있을 수 있음");
print("4. null이거나 날짜 필드가 없는 문서는 삭제되지 않음");
print("5. TTL 인덱스는 Date 타입에만 작동 (타임스탬프 숫자 아님)");


print("\n=== 5. 사용 사례: 애플리케이션 로그 ===");

// logs 컬렉션 삭제 및 재생성
db.logs.drop();

print("\n7일 TTL로 로그 컬렉션 생성 중...");

// 7일 TTL 인덱스 생성
db.logs.createIndex(
  { timestamp: 1 },
  { expireAfterSeconds: 7 * 24 * 60 * 60, name: "log_ttl" }  // 7일
);

// 샘플 로그 삽입
const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

db.logs.insertMany([
  {
    level: "INFO",
    message: "User logged in",
    userId: "user1",
    timestamp: now
  },
  {
    level: "ERROR",
    message: "Database connection failed",
    timestamp: threeDaysAgo
  },
  {
    level: "WARN",
    message: "Slow query detected",
    timestamp: sevenDaysAgo  // 만료되어야 함
  }
]);

print(`전체 로그 수: ${db.logs.countDocuments()}`);


print("\n=== 6. 사용 사례: 인증 코드 ===");

// verificationCodes 컬렉션 삭제 및 재생성
db.verificationCodes.drop();

print("\n5분 TTL로 인증 코드 컬렉션 생성 중...");

// 5분 TTL 인덱스 생성
db.verificationCodes.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 300, name: "code_ttl" }  // 5분
);

// 샘플 코드 삽입
db.verificationCodes.insertMany([
  {
    email: "user1@test.com",
    code: "123456",
    createdAt: now,
    used: false
  },
  {
    email: "user2@test.com",
    code: "789012",
    createdAt: new Date(now.getTime() - 6 * 60 * 1000),  // 6분 전 (만료되어야 함)
    used: false
  }
]);

print(`전체 코드 수: ${db.verificationCodes.countDocuments()}`);


print("\n=== 7. 사용 사례: 장바구니 ===");

// carts 컬렉션 삭제 및 재생성
db.carts.drop();

print("\n24시간 TTL로 장바구니 컬렉션 생성 중...");

// 24시간 TTL 인덱스 생성
db.carts.createIndex(
  { lastModified: 1 },
  { expireAfterSeconds: 24 * 60 * 60, name: "cart_ttl" }
);

// 샘플 장바구니 삽입
db.carts.insertMany([
  {
    userId: "user1",
    items: [
      { productId: "prod1", quantity: 2, price: 10000 }
    ],
    lastModified: now
  },
  {
    userId: "user2",
    items: [
      { productId: "prod2", quantity: 1, price: 50000 }
    ],
    lastModified: new Date(now.getTime() - 25 * 60 * 60 * 1000)  // 25시간 전 (만료되어야 함)
  }
]);

print(`전체 장바구니 수: ${db.carts.countDocuments()}`);


print("\n=== 8. 만료되지 않는 문서 ===");

print("\n날짜 필드가 없거나 null인 문서 테스트:");

db.sessions.insertMany([
  {
    userId: "user5",
    token: "token_no_date"
    // createdAt 필드 누락 - 삭제되지 않음
  },
  {
    userId: "user6",
    token: "token_null_date",
    createdAt: null  // null 날짜 - 삭제되지 않음
  }
]);

print("\n날짜가 없거나 null인 문서는 TTL에 의해 삭제되지 않음");
print("TTL 필드에 항상 유효한 Date 값이 있는지 확인하세요");


print("\n=== 9. TTL 기간 업데이트 ===");

print("\n현재 sessions TTL 인덱스:");
const currentIndex = db.sessions.getIndexes().find(idx => idx.name === "session_ttl");
print(`  expireAfterSeconds: ${currentIndex.expireAfterSeconds} (${currentIndex.expireAfterSeconds / 60}분)`);

print("\nTTL을 3600초(1시간)로 변경 중...");

// collMod 명령을 사용하여 TTL 업데이트
db.runCommand({
  collMod: "sessions",
  index: {
    keyPattern: { createdAt: 1 },
    expireAfterSeconds: 3600  // 1시간으로 변경
  }
});

print("\nTTL 업데이트됨!");
const updatedIndex = db.sessions.getIndexes().find(idx => idx.name === "session_ttl");
print(`  expireAfterSeconds: ${updatedIndex.expireAfterSeconds} (${updatedIndex.expireAfterSeconds / 60}분)`);


print("\n=== 10. TTL 삭제 모니터링 ===");

print("\nTTL 작업 모니터링:");
print("serverStatus를 사용하여 TTL 패스 및 삭제 확인");

const serverStatus = db.serverStatus();
if (serverStatus.metrics && serverStatus.metrics.ttl) {
  print(`  TTL 패스: ${serverStatus.metrics.ttl.passes}`);
  print(`  TTL 삭제됨: ${serverStatus.metrics.ttl.deletedDocuments}`);
} else {
  print("  이 MongoDB 버전에서는 TTL 메트릭을 사용할 수 없음");
}


print("\n=== 11. 시간 기반 만료가 있는 TTL ===");

print("\n예제: 특정 시간에 만료되는 문서 (기간 기반이 아님)");

// offers 컬렉션 삭제 및 재생성
db.offers.drop();

// 0초 TTL 인덱스 생성 (필드에 지정된 날짜에 만료)
db.offers.createIndex(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: "offer_expiry" }
);

// 절대 만료 시간으로 오퍼 삽입
const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

db.offers.insertMany([
  {
    code: "SUMMER2024",
    discount: 20,
    expiresAt: tomorrow  // 내일 만료
  },
  {
    code: "WINTER2023",
    discount: 15,
    expiresAt: yesterday  // 만료되어야 함
  }
]);

print("\n생성된 오퍼:");
db.offers.find().forEach(offer => {
  const isExpired = offer.expiresAt < now;
  print(`  - ${offer.code}: ${offer.expiresAt.toISOString()}에 만료 (${isExpired ? "만료됨" : "활성"})`);
});


print("\n=== 12. 성능 고려사항 ===");

print("\nTTL 인덱스 성능:");
print("1. 삭제는 백그라운드에서 실행됨 (낮은 영향)");
print("2. 삭제 작업은 즉시 실행되지 않음");
print("3. 대량 삭제는 일시적인 부하를 발생시킬 수 있음");
print("4. db.serverStatus().metrics.ttl로 모니터링");
print("5. 즉시 삭제가 필요한 경우 수동 정리 고려");


print("\n=== 13. 제한사항 ===");

print("\nTTL 인덱스 제한사항:");
print("✗ 복합 인덱스가 될 수 없음");
print("✗ Date 타입 필드에만 작동");
print("✗ 캡드 컬렉션에서 사용 불가");
print("✗ _id 필드에서 사용 불가");
print("✗ 삭제가 즉시 실행되지 않음 (최대 60초 지연)");
print("✗ 컬렉션당 하나의 TTL 인덱스만 가능 (하지만 다른 필드에 생성 가능)");


print("\n=== 14. 모범 사례 ===");

print("\n1. 임시 데이터에 사용 (세션, 로그, 캐시)");
print("2. 합리적인 TTL 값 설정 (너무 짧지 않게)");
print("3. 항상 Date 타입 사용 (숫자나 문자열 아님)");
print("4. 모든 문서에 날짜 필드가 설정되어 있는지 확인");
print("5. 프로덕션에서 TTL 메트릭 모니터링");
print("6. 중요한 데이터의 경우 즉시 정리 고려");
print("7. 팀 구성원을 위해 TTL 동작 문서화");


print("\n=== 15. 즉시 정리 (대안) ===");

print("\n즉시 삭제 (TTL 스레드를 기다리지 않음):");
print("수동 삭제 쿼리 사용:");
print("");
print("db.sessions.deleteMany({");
print("  createdAt: { $lt: new Date(Date.now() - 30 * 60 * 1000) }");
print("});");
print("");
print("이것은 TTL 스레드를 우회하고 즉시 삭제합니다");


print("\n=== 16. 모든 TTL 인덱스 나열 ===");

print("\n현재 데이터베이스의 TTL 인덱스:");
db.getCollectionNames().forEach(collName => {
  const ttlIndexes = db.getCollection(collName).getIndexes().filter(idx =>
    idx.hasOwnProperty("expireAfterSeconds")
  );

  if (ttlIndexes.length > 0) {
    print(`\n  컬렉션: ${collName}`);
    ttlIndexes.forEach(idx => {
      print(`    - ${idx.name}: ${JSON.stringify(idx.key)}, ${idx.expireAfterSeconds}초 후 만료`);
    });
  }
});


print("\n=== 요약 ===");
print("1. TTL 인덱스는 만료된 문서를 자동으로 삭제");
print("2. 백그라운드 스레드가 60초마다 실행");
print("3. Date 타입 필드에만 작동");
print("4. 복합 인덱스가 될 수 없음");
print("5. 기간 기반 만료에는 expireAfterSeconds 사용");
print("6. 절대 시간 만료에는 expireAfterSeconds: 0 설정");
print("7. null/누락된 날짜 필드를 가진 문서는 만료되지 않음");
print("8. 사용 사례: 세션, 로그, 인증 코드, 장바구니");
print("9. collMod 명령을 사용하여 TTL 업데이트");
print("10. serverStatus().metrics.ttl로 모니터링");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 실행:");
print("  db.sessions.drop();");
print("  db.logs.drop();");
print("  db.verificationCodes.drop();");
print("  db.carts.drop();");
print("  db.offers.drop();");
