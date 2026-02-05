/**
 * Solution: 다중 문서 트랜잭션으로 계좌 이체 구현
 *
 * 학습 포인트:
 * 1. Multi-Document Transaction은 여러 문서/컬렉션에 걸친 ACID 트랜잭션을 제공합니다
 * 2. Replica Set 환경에서만 사용 가능합니다
 * 3. 성공 시 commitTransaction(), 실패 시 abortTransaction()으로 제어합니다
 * 4. try-catch-finally로 예외 처리와 세션 정리를 수행합니다
 *
 * 주의:
 * - 이 코드는 Replica Set 환경에서만 실행됩니다
 * - 단일 인스턴스에서는 오류가 발생합니다
 */

// 초기 데이터 생성
db.accounts.deleteMany({});
db.transactionHistory.deleteMany({});

db.accounts.insertMany([
  {
    accountId: "A",
    owner: "Alice",
    balance: 50000
  },
  {
    accountId: "B",
    owner: "Bob",
    balance: 30000
  }
]);

print("=== 초기 계좌 상태 ===");
db.accounts.find().forEach(printjson);

// 해법: Multi-Document Transaction
const session = db.getMongo().startSession();

// 트랜잭션 옵션 설정
session.startTransaction({
  readConcern: { level: "snapshot" },      // 일관된 스냅샷 읽기
  writeConcern: { w: "majority" }          // 과반수 노드 확인
});

try {
  // 트랜잭션 내에서 DB 접근
  const accountsDB = session.getDatabase("test").accounts;
  const historyDB = session.getDatabase("test").transactionHistory;

  // 1. 출금 계좌 조회 및 잔액 확인
  const fromAccount = accountsDB.findOne({ accountId: "A" });

  if (!fromAccount) {
    throw new Error("출금 계좌를 찾을 수 없습니다");
  }

  if (fromAccount.balance < 20000) {
    throw new Error("잔액 부족: 현재 " + fromAccount.balance + "원");
  }

  // 2. 입금 계좌 조회
  const toAccount = accountsDB.findOne({ accountId: "B" });

  if (!toAccount) {
    throw new Error("입금 계좌를 찾을 수 없습니다");
  }

  // 3. 출금 처리
  accountsDB.updateOne(
    { accountId: "A" },
    { $inc: { balance: -20000 } }
  );

  // 4. 입금 처리
  accountsDB.updateOne(
    { accountId: "B" },
    { $inc: { balance: 20000 } }
  );

  // 5. 거래 내역 기록
  historyDB.insertOne({
    from: "A",
    to: "B",
    amount: 20000,
    timestamp: new Date(),
    status: "completed"
  });

  // 6. 커밋 (모든 변경사항 영구 반영)
  session.commitTransaction();
  print("\n✓ 트랜잭션 성공: 이체 완료");

} catch (error) {
  // 오류 발생 시 롤백 (모든 변경사항 취소)
  session.abortTransaction();
  print("\n✗ 트랜잭션 실패:", error.message);
  print("모든 변경사항이 롤백되었습니다");

} finally {
  // 세션 종료 (자원 정리)
  session.endSession();
}

// 결과 확인
print("\n=== 이체 후 계좌 상태 ===");
db.accounts.find().forEach(printjson);

print("\n=== 거래 내역 ===");
db.transactionHistory.find().forEach(printjson);

// 검증
const accountA = db.accounts.findOne({ accountId: "A" });
const accountB = db.accounts.findOne({ accountId: "B" });
const txHistory = db.transactionHistory.findOne({ from: "A", to: "B" });

print("\n=== 검증 ===");
if (accountA && accountA.balance === 30000) {
  print("✓ 계좌 A 잔액이 정확합니다: 30000원 (50000 - 20000)");
} else {
  print("✗ 계좌 A 잔액이 올바르지 않습니다:", accountA?.balance);
}

if (accountB && accountB.balance === 50000) {
  print("✓ 계좌 B 잔액이 정확합니다: 50000원 (30000 + 20000)");
} else {
  print("✗ 계좌 B 잔액이 올바르지 않습니다:", accountB?.balance);
}

if (txHistory && txHistory.amount === 20000) {
  print("✓ 거래 내역이 정확하게 기록되었습니다");
} else {
  print("✗ 거래 내역이 기록되지 않았습니다");
}

print("\n=== 핵심 개념 ===");
print("1. Multi-Document Transaction");
print("   - 여러 문서/컬렉션에 걸친 ACID 트랜잭션 보장");
print("   - 모든 작업이 성공하거나 모든 작업이 실패 (All or Nothing)");
print("");
print("2. 트랜잭션 흐름");
print("   - startSession(): 세션 생성");
print("   - startTransaction(): 트랜잭션 시작");
print("   - 비즈니스 로직 실행");
print("   - commitTransaction(): 성공 시 커밋");
print("   - abortTransaction(): 실패 시 롤백");
print("   - endSession(): 세션 종료");
print("");
print("3. 트랜잭션 옵션");
print("   - readConcern: snapshot (일관된 읽기)");
print("   - writeConcern: majority (과반수 확인)");

print("\n=== 잔액 부족 시 롤백 테스트 ===");

// 잔액 부족 케이스 테스트
const failSession = db.getMongo().startSession();
failSession.startTransaction();

try {
  const accountsDB = failSession.getDatabase("test").accounts;

  const fromAccount = accountsDB.findOne({ accountId: "A" });

  // 현재 잔액(30000원)보다 많은 금액(50000원) 이체 시도
  if (fromAccount.balance < 50000) {
    throw new Error("잔액 부족: 현재 " + fromAccount.balance + "원, 요청 50000원");
  }

  accountsDB.updateOne({ accountId: "A" }, { $inc: { balance: -50000 } });
  accountsDB.updateOne({ accountId: "B" }, { $inc: { balance: 50000 } });

  failSession.commitTransaction();

} catch (error) {
  failSession.abortTransaction();
  print("\n✓ 예상대로 트랜잭션이 롤백되었습니다:", error.message);

} finally {
  failSession.endSession();
}

// 롤백 확인
const unchangedA = db.accounts.findOne({ accountId: "A" });
const unchangedB = db.accounts.findOne({ accountId: "B" });

if (unchangedA.balance === 30000 && unchangedB.balance === 50000) {
  print("✓ 잔액이 변경되지 않았습니다 (롤백 성공)");
  print("  - 계좌 A: 30000원 (변경 없음)");
  print("  - 계좌 B: 50000원 (변경 없음)");
}

print("\n💡 언제 사용하나요?");
print("- 계좌 이체 (두 개의 계좌 문서 업데이트)");
print("- 주문 생성 + 재고 감소 (여러 컬렉션 업데이트)");
print("- 포인트 차감 + 쿠폰 발급 (다중 문서 작업)");

print("\n⚠️ 주의사항:");
print("- Replica Set 환경 필수 (단일 인스턴스에서는 오류 발생)");
print("- 성능 오버헤드가 있으므로 필요한 경우에만 사용");
print("- 트랜잭션 범위를 최소화하여 Lock 시간 단축");
