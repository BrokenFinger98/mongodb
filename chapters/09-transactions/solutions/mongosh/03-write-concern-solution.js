/**
 * Solution: Write Concern/Read Concern 설정 실습
 *
 * 학습 포인트:
 * 1. Write Concern은 쓰기 확인 수준을 제어합니다 (w, j, wtimeout)
 * 2. Read Concern은 읽기 일관성 수준을 제어합니다 (local, majority, linearizable)
 * 3. 데이터 중요도에 따라 적절한 Concern 레벨을 선택해야 합니다
 * 4. Replica Set 환경에서 Concern의 차이가 명확하게 나타납니다
 */

// 컬렉션 초기화
db.financialTransactions.deleteMany({});
db.systemLogs.deleteMany({});

print("=== 시나리오 1: 금융 거래 데이터 저장 (최고 안전성) ===\n");

const transactionData = {
  transactionId: "TX20240205001",
  type: "withdrawal",
  accountId: "ACC001",
  amount: 1000000,
  timestamp: new Date()
};

// 해법 1: 가장 안전한 Write Concern
const result1 = db.financialTransactions.insertOne(
  transactionData,
  {
    writeConcern: {
      w: "majority",        // 과반수 노드에 복제 확인
      j: true,              // 저널 파일에 기록 확인 (디스크 보장)
      wtimeout: 5000        // 5초 내 완료되지 않으면 오류
    }
  }
);

print("금융 거래 데이터가 저장되었습니다.");
print("적용된 Write Concern: w='majority', j=true, wtimeout=5000");
print("");
print("의미:");
print("  - w='majority': Primary + 최소 1개 Secondary에 복제 확인");
print("  - j=true: 디스크 저널 파일에 기록 보장 (서버 재시작 시에도 안전)");
print("  - wtimeout=5000: 5초 내 복제 완료되지 않으면 오류 발생");
print("");
print("장점: 데이터 손실 위험 최소화, 서버 장애 시에도 안전");
print("단점: 성능 오버헤드 (복제 완료까지 대기)");
print("");

// ---

print("=== 시나리오 2: 시스템 로그 저장 (고성능) ===\n");

const logData = {
  level: "INFO",
  message: "User logged in",
  userId: "user123",
  timestamp: new Date()
};

// 해법 2: 빠른 성능의 Write Concern
const result2 = db.systemLogs.insertOne(
  logData,
  {
    writeConcern: {
      w: 1,                 // Primary만 확인 (기본값)
      j: false              // 메모리만 확인 (저널 기록 대기 안 함)
    }
  }
);

print("시스템 로그가 저장되었습니다.");
print("적용된 Write Concern: w=1, j=false");
print("");
print("의미:");
print("  - w=1: Primary 노드에만 쓰기 확인");
print("  - j=false: 메모리에 기록된 후 즉시 응답 (저널 기록 대기 안 함)");
print("");
print("장점: 가장 빠른 성능");
print("단점: Primary 장애 시 데이터 손실 가능성 (Secondary로 복제 전)");
print("");

// ---

print("=== 시나리오 3: Read Concern으로 안전한 읽기 ===\n");

// 해법 3: Read Concern "majority"로 조회
const transaction = db.financialTransactions.findOne(
  { transactionId: "TX20240205001" },
  {
    readConcern: { level: "majority" }
  }
);

print("조회된 거래:");
printjson(transaction);
print("");
print("적용된 Read Concern: majority");
print("");
print("의미:");
print("  - 과반수 노드에 복제된 데이터만 읽음");
print("  - 롤백될 가능성이 없는 안전한 데이터");
print("");
print("장점: 데이터 일관성 보장, 롤백 위험 없음");
print("단점: 약간의 지연 가능 (복제 대기)");
print("");

// ---

print("=== Write Concern 비교 ===\n");
print("┌─────────────────┬──────────┬──────────┬──────────────────┐");
print("│ 데이터 유형     │ w        │ j        │ 사용 사유        │");
print("├─────────────────┼──────────┼──────────┼──────────────────┤");
print("│ 금융 거래       │ majority │ true     │ 안전성 최우선    │");
print("│ 일반 데이터     │ 1        │ false    │ 성능과 안전성균형│");
print("│ 로그/통계       │ 1        │ false    │ 고성능           │");
print("│ 임시 데이터     │ 0        │ false    │ 최고 성능        │");
print("└─────────────────┴──────────┴──────────┴──────────────────┘");

print("\n=== Read Concern 레벨 ===\n");
print("1. local (기본값)");
print("   - 현재 노드의 최신 데이터 읽기");
print("   - 가장 빠르지만 롤백 가능성 있음");
print("   - 사용 예: 일반적인 조회");
print("");
print("2. majority");
print("   - 과반수 노드에 복제된 데이터만 읽기");
print("   - 롤백 위험 없음");
print("   - 사용 예: 중요한 데이터 조회");
print("");
print("3. linearizable");
print("   - 가장 강력한 일관성 보장");
print("   - 단일 문서 조회에만 사용 가능");
print("   - 사용 예: 실시간 일관성이 필수인 경우");
print("");
print("4. snapshot");
print("   - 트랜잭션 내에서 일관된 스냅샷 읽기");
print("   - 사용 예: Multi-Document Transaction");

print("\n=== 실전 예시: Write/Read Concern 조합 ===\n");

// 예시 1: 강한 일관성 (금융 시스템)
print("1. 금융 시스템 (강한 일관성)");
print("   Write: { w: 'majority', j: true }");
print("   Read: { level: 'majority' }");
print("   → 데이터 손실/롤백 위험 최소화");
print("");

// 예시 2: 균형 잡힌 설정 (일반 애플리케이션)
print("2. 일반 애플리케이션 (균형)");
print("   Write: { w: 1, j: false }");
print("   Read: { level: 'local' }");
print("   → 적절한 성능과 안전성");
print("");

// 예시 3: 고성능 (분석/로그 시스템)
print("3. 분석/로그 시스템 (고성능)");
print("   Write: { w: 1, j: false }");
print("   Read: { level: 'local' } + Read Preference: secondary");
print("   → 최고 성능, 약간의 손실 허용");

print("\n=== wtimeout 테스트 (타임아웃) ===\n");

// wtimeout 동작 확인 (실제로는 Replica Set 환경 필요)
try {
  const result = db.financialTransactions.insertOne(
    {
      transactionId: "TX20240205002",
      amount: 500000,
      timestamp: new Date()
    },
    {
      writeConcern: {
        w: "majority",
        wtimeout: 1  // 1ms 타임아웃 (매우 짧음, 테스트용)
      }
    }
  );
  print("✓ 쓰기 성공 (복제가 1ms 내 완료됨)");
} catch (error) {
  if (error.code === 64) {  // WriteConcernError
    print("✗ wtimeout 초과: 지정된 시간 내 복제 완료되지 않음");
    print("   실제 운영 환경에서는 wtimeout을 충분히 설정해야 합니다");
  } else {
    print("오류:", error.message);
  }
}

print("\n💡 언제 사용하나요?");
print("");
print("Write Concern 'majority' + Journal:");
print("  - 금융 거래, 결제 정보");
print("  - 사용자 인증 정보");
print("  - 중요한 비즈니스 데이터");
print("");
print("Write Concern 기본값 (w: 1):");
print("  - 일반 게시글, 댓글");
print("  - 사용자 활동 로그");
print("  - 캐시 데이터");
print("");
print("Read Concern 'majority':");
print("  - 재고 수량 조회");
print("  - 잔액 조회");
print("  - 중요한 설정 값 읽기");

print("\n⚠️ 주의사항:");
print("- 단일 인스턴스에서는 w: 'majority'가 w: 1과 동일하게 동작");
print("- Replica Set 환경에서만 Concern의 차이가 명확히 나타남");
print("- wtimeout을 너무 짧게 설정하면 불필요한 오류 발생");
print("- 모든 데이터에 'majority'를 사용하면 성능 저하");
