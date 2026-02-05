/**
 * Solution: 단일 문서 원자적 업데이트 (계좌 잔액 변경)
 *
 * 학습 포인트:
 * 1. 단일 문서 작업은 MongoDB가 자동으로 원자성을 보장합니다
 * 2. 하나의 updateOne() 호출로 여러 필드를 동시에 업데이트할 수 있습니다
 * 3. $inc, $push, $set을 조합하여 복잡한 업데이트를 수행할 수 있습니다
 * 4. 트랜잭션 없이도 원자적 업데이트가 가능합니다
 */

// 초기 데이터 생성
db.accounts.deleteMany({});
db.accounts.insertOne({
  accountId: "ACC001",
  owner: "홍길동",
  balance: 100000,
  lastTransactionAt: new Date("2024-02-01"),
  transactions: [
    {
      type: "deposit",
      amount: 50000,
      timestamp: new Date("2024-02-01T10:00:00Z")
    }
  ]
});

print("=== 초기 계좌 정보 ===");
printjson(db.accounts.findOne({ accountId: "ACC001" }));

// 해법: 하나의 updateOne()으로 모든 작업을 원자적으로 수행
const result = db.accounts.updateOne(
  { accountId: "ACC001" },
  {
    // $inc: 숫자 필드 증감 (음수로 감소)
    $inc: { balance: -5000 },

    // $push: 배열에 항목 추가
    $push: {
      transactions: {
        type: "withdrawal",
        amount: 5000,
        timestamp: new Date()
      }
    },

    // $set: 필드 값 설정
    $set: {
      lastTransactionAt: new Date()
    }
  }
);

print("\n=== 업데이트 결과 ===");
print("매칭된 문서 수:", result.matchedCount);
print("수정된 문서 수:", result.modifiedCount);

print("\n=== 업데이트 후 계좌 정보 ===");
const updatedAccount = db.accounts.findOne({ accountId: "ACC001" });
printjson(updatedAccount);

// 검증
print("\n=== 검증 ===");
if (updatedAccount.balance === 95000) {
  print("✓ 잔액이 정확하게 감소했습니다: 95000원");
} else {
  print("✗ 잔액이 올바르지 않습니다:", updatedAccount.balance);
}

if (updatedAccount.transactions.length === 2) {
  print("✓ 거래 내역이 추가되었습니다");
  const lastTx = updatedAccount.transactions[updatedAccount.transactions.length - 1];
  if (lastTx.type === "withdrawal" && lastTx.amount === 5000) {
    print("✓ 거래 내역 정보가 정확합니다");
  }
} else {
  print("✗ 거래 내역 개수가 올바르지 않습니다");
}

print("\n=== 핵심 개념 ===");
print("1. Single Document Atomicity");
print("   - 단일 문서에 대한 모든 작업은 원자적으로 실행됩니다");
print("   - balance 감소, transactions 추가, lastTransactionAt 업데이트가");
print("     모두 성공하거나 모두 실패합니다 (부분 업데이트 없음)");
print("");
print("2. Update Operators 조합");
print("   - $inc: 숫자 증감 (balance: -5000)");
print("   - $push: 배열에 항목 추가 (transactions)");
print("   - $set: 필드 값 설정 (lastTransactionAt)");
print("");
print("3. 트랜잭션 불필요");
print("   - 단일 문서 작업은 트랜잭션 없이도 원자성이 보장됩니다");
print("   - 성능 오버헤드가 없어 더 빠릅니다");

print("\n💡 언제 사용하나요?");
print("- 계좌 잔액 + 거래 내역을 하나의 문서에 임베딩한 경우");
print("- 주문 정보 + 주문 항목을 하나의 문서로 관리하는 경우");
print("- 사용자 프로필 + 활동 로그를 함께 저장하는 경우");
