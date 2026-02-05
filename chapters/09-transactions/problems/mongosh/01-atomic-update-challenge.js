/**
 * Challenge: 단일 문서 원자적 업데이트 (계좌 잔액 변경)
 *
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. 계좌 잔액을 5000원 감소시킵니다.
 * 2. 거래 내역(transactions 배열)에 출금 기록을 추가합니다.
 * 3. 마지막 거래 일시(lastTransactionAt)를 업데이트합니다.
 * 4. 모든 작업이 원자적으로 실행되어야 합니다 (트랜잭션 불필요)
 *
 * 힌트:
 * - $inc 연산자로 balance를 감소시킬 수 있습니다
 * - $push 연산자로 배열에 항목을 추가할 수 있습니다
 * - $set 연산자로 필드 값을 설정할 수 있습니다
 * - 하나의 updateOne() 호출로 모든 작업을 수행해야 합니다
 */

// 초기 데이터 생성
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

// TODO: 여기에 원자적 업데이트 코드를 작성하세요
// 요구사항:
// - balance: 5000원 감소
// - transactions 배열에 출금 기록 추가
// - lastTransactionAt: 현재 시간으로 업데이트

// 예상 결과 확인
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

// 정답은 solutions/mongosh/01-atomic-update-solution.js 참조
