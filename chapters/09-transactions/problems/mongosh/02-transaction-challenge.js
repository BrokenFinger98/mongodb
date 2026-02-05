/**
 * Challenge: 다중 문서 트랜잭션으로 계좌 이체 구현
 *
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 1. 계좌 A에서 B로 20000원을 이체합니다.
 * 2. 출금 계좌 잔액이 부족하면 트랜잭션을 롤백합니다.
 * 3. 거래 내역을 별도 컬렉션(transactionHistory)에 기록합니다.
 * 4. 트랜잭션이 성공하면 모든 변경사항이 반영되어야 합니다.
 * 5. 트랜잭션이 실패하면 모든 변경사항이 롤백되어야 합니다.
 *
 * 힌트:
 * - db.getMongo().startSession()으로 세션을 시작합니다
 * - session.startTransaction()으로 트랜잭션을 시작합니다
 * - session.getDatabase()로 트랜잭션 내 DB에 접근합니다
 * - 성공 시 session.commitTransaction(), 실패 시 session.abortTransaction()
 * - try-catch-finally 블록을 사용하여 예외 처리합니다
 *
 * 주의사항:
 * - 이 코드는 Replica Set 환경에서만 실행 가능합니다
 * - 단일 MongoDB 인스턴스에서는 트랜잭션을 지원하지 않습니다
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

// TODO: 여기에 트랜잭션 코드를 작성하세요
//
// 단계별 구현:
// 1. 세션 생성 및 트랜잭션 시작
//    const session = db.getMongo().startSession();
//    session.startTransaction();
//
// 2. 트랜잭션 내에서 DB 접근
//    const accountsDB = session.getDatabase("test").accounts;
//    const historyDB = session.getDatabase("test").transactionHistory;
//
// 3. 출금 계좌 조회 및 잔액 확인
//    const fromAccount = accountsDB.findOne({ accountId: "A" });
//    if (fromAccount.balance < 20000) { throw new Error("잔액 부족"); }
//
// 4. 출금 처리 (balance - 20000)
//    accountsDB.updateOne({ accountId: "A" }, { $inc: { balance: -20000 } });
//
// 5. 입금 처리 (balance + 20000)
//    accountsDB.updateOne({ accountId: "B" }, { $inc: { balance: 20000 } });
//
// 6. 거래 내역 기록
//    historyDB.insertOne({
//      from: "A",
//      to: "B",
//      amount: 20000,
//      timestamp: new Date()
//    });
//
// 7. 커밋 또는 롤백
//    session.commitTransaction();  // 성공 시
//    session.abortTransaction();   // 실패 시
//
// 8. 세션 종료
//    session.endSession();

// 예상 결과 확인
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
  print("✓ 계좌 A 잔액이 정확합니다: 30000원");
} else {
  print("✗ 계좌 A 잔액이 올바르지 않습니다:", accountA?.balance);
}

if (accountB && accountB.balance === 50000) {
  print("✓ 계좌 B 잔액이 정확합니다: 50000원");
} else {
  print("✗ 계좌 B 잔액이 올바르지 않습니다:", accountB?.balance);
}

if (txHistory && txHistory.amount === 20000) {
  print("✓ 거래 내역이 정확하게 기록되었습니다");
} else {
  print("✗ 거래 내역이 기록되지 않았습니다");
}

print("\n💡 참고: Replica Set이 아닌 환경에서는 아래와 같은 오류가 발생합니다:");
print("   MongoServerError: Transaction numbers are only allowed on a replica set member or mongos");

// 정답은 solutions/mongosh/02-transaction-solution.js 참조
