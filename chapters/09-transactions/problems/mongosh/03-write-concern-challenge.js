/**
 * Challenge: Write Concern/Read Concern 설정 실습
 *
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. 금융 거래 데이터를 가장 안전한 Write Concern으로 저장합니다.
 * 2. 로그 데이터를 빠른 성능의 Write Concern으로 저장합니다.
 * 3. Read Concern "majority"로 데이터를 조회합니다.
 *
 * 힌트:
 * - writeConcern 옵션: { w, j, wtimeout }
 *   - w: "majority" (과반수 노드 확인)
 *   - j: true (저널 기록 확인)
 *   - wtimeout: 5000 (타임아웃 5초)
 * - readConcern 옵션: { level: "majority" }
 *
 * Write Concern 레벨:
 * - w: 0 (확인 없음, 가장 빠름)
 * - w: 1 (Primary만 확인, 기본값)
 * - w: "majority" (과반수 노드 확인, 가장 안전)
 *
 * 주의사항:
 * - Write Concern "majority"는 Replica Set 환경에서만 의미가 있습니다
 * - 단일 인스턴스에서는 w: 1과 동일하게 동작합니다
 */

// 컬렉션 초기화
db.financialTransactions.deleteMany({});
db.systemLogs.deleteMany({});

print("=== 시나리오 1: 금융 거래 데이터 저장 (최고 안전성) ===\n");

// TODO: 가장 안전한 Write Concern으로 금융 거래 데이터를 저장하세요
// 요구사항:
// - w: "majority" (과반수 노드 복제 확인)
// - j: true (저널 기록 확인)
// - wtimeout: 5000 (5초 타임아웃)
//
// 힌트:
// db.financialTransactions.insertOne(
//   { ... },
//   { writeConcern: { w: "majority", j: true, wtimeout: 5000 } }
// );

const transactionData = {
  transactionId: "TX20240205001",
  type: "withdrawal",
  accountId: "ACC001",
  amount: 1000000,
  timestamp: new Date()
};

// 여기에 코드 작성

print("금융 거래 데이터가 저장되었습니다.");
print("적용된 Write Concern: w='majority', j=true, wtimeout=5000");
print("의미: 과반수 노드에 복제되고 저널에 기록된 후 확인 응답\n");

// ---

print("=== 시나리오 2: 시스템 로그 저장 (고성능) ===\n");

// TODO: 빠른 성능의 Write Concern으로 로그 데이터를 저장하세요
// 요구사항:
// - w: 1 (Primary만 확인, 기본값)
// - j: false (메모리만 확인, 더 빠름)
//
// 힌트:
// db.systemLogs.insertOne(
//   { ... },
//   { writeConcern: { w: 1, j: false } }
// );

const logData = {
  level: "INFO",
  message: "User logged in",
  userId: "user123",
  timestamp: new Date()
};

// 여기에 코드 작성

print("시스템 로그가 저장되었습니다.");
print("적용된 Write Concern: w=1, j=false");
print("의미: Primary 메모리에 기록된 후 즉시 응답 (가장 빠름)\n");

// ---

print("=== 시나리오 3: Read Concern으로 안전한 읽기 ===\n");

// TODO: Read Concern "majority"로 금융 거래 데이터를 조회하세요
// 요구사항:
// - readConcern: { level: "majority" }
//
// 힌트:
// db.financialTransactions.find(
//   { ... },
//   { readConcern: { level: "majority" } }
// );

// 여기에 코드 작성
// const transaction = db.financialTransactions.findOne(
//   { transactionId: "TX20240205001" },
//   { readConcern: { level: "majority" } }
// );

print("Read Concern 'majority' 적용");
print("의미: 과반수 노드에 복제된 데이터만 읽음 (롤백 위험 없음)\n");

// ---

print("=== Write Concern 비교 ===\n");
print("┌─────────────────┬──────────┬──────────┬──────────┐");
print("│ 데이터 유형     │ w        │ j        │ 사용 사유│");
print("├─────────────────┼──────────┼──────────┼──────────┤");
print("│ 금융 거래       │ majority │ true     │ 안전성   │");
print("│ 일반 데이터     │ 1        │ false    │ 균형     │");
print("│ 로그/통계       │ 1        │ false    │ 성능     │");
print("└─────────────────┴──────────┴──────────┴──────────┘");

print("\n=== Read Concern 레벨 ===\n");
print("- local: 현재 노드 최신 데이터 (기본값, 가장 빠름)");
print("- majority: 과반수 복제 확인 데이터 (안전, 롤백 없음)");
print("- linearizable: 가장 강력한 일관성 (단일 문서, 가장 느림)");

print("\n💡 참고:");
print("- 단일 인스턴스 환경에서는 w: 'majority'가 w: 1과 동일하게 동작합니다");
print("- Replica Set 환경에서만 Write/Read Concern의 차이가 명확합니다");

// 정답은 solutions/mongosh/03-write-concern-solution.js 참조
