# 09. 트랜잭션과 Write Concern

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- 단일 문서 원자성(Single Document Atomicity)의 개념과 활용 방법을 이해합니다.
- Multi-Document Transaction을 사용하여 여러 문서에 걸친 ACID 트랜잭션을 구현할 수 있습니다.
- Write Concern 옵션(w, j, wtimeout)을 이해하고 데이터 일관성과 성능의 균형을 조절할 수 있습니다.
- Read Concern(local, majority, linearizable)을 활용하여 읽기 일관성 수준을 제어할 수 있습니다.
- Read Preference를 설정하여 Replica Set 환경에서 읽기 부하를 분산할 수 있습니다.
- Spring Data MongoDB에서 @Transactional 어노테이션을 사용하여 트랜잭션을 관리할 수 있습니다.

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 08: Spring Data MongoDB 심화](../08-spring-data/README.md)

---

## 학습 자료

| 유형 | 위치 | 설명 |
|------|------|------|
| **mongosh 스크립트** | `examples/mongosh/` | JavaScript 기반 트랜잭션 실습 |
| **Spring 예제** | `src/main/java/.../chapter09/` | @Transactional 트랜잭션 서비스 |
| **Spring TDD** | `src/test/java/.../practice/chapter09/` | 트랜잭션 테스트 문제 |

---

## 학습 순서

### 1단계: 개념 학습 (1시간)
이 README 문서의 핵심 개념 섹션을 읽고 이해합니다.
- Single Document Atomicity vs Multi-Document Transaction
- Write Concern 옵션 (w, j, wtimeout)
- Read Concern 레벨 (local, majority, linearizable)
- Read Preference 모드 (primary, secondary, nearest)

### 2단계: mongosh 실습 (1.5시간)
`examples/mongosh/` 디렉토리의 예제를 실행합니다.

```bash
cd /Users/yu-sun00/Desktop/mongodb
mongosh mongodb://localhost:27017

# 각 예제 파일 실행
load("examples/mongosh/09-01-single-document-atomicity.js")
load("examples/mongosh/09-02-multi-document-transaction.js")
load("examples/mongosh/09-03-write-concern.js")
load("examples/mongosh/09-04-read-concern-preference.js")
```

### 3단계: Spring 예제 분석 (1시간)
Spring Boot 프로젝트의 예제 코드를 읽고 실행합니다.

```bash
# Spring Boot 애플리케이션 실행
cd /Users/yu-sun00/Desktop/mongodb
./gradlew bootRun

# 또는 IDE에서 실행
```

주요 파일:
- `src/main/java/.../config/MongoConfig.java` - MongoDB 트랜잭션 설정
- `src/main/java/.../chapter09/service/AccountService.java` - @Transactional 서비스
- `src/test/java/.../chapter09/AccountServiceTest.java` - 트랜잭션 롤백 테스트

### 4단계: TDD 문제 풀이 (1.5시간)
`src/test/java/.../practice/chapter09/TransactionPractice.java`의 테스트를 통과시킵니다.

```bash
# 특정 테스트 실행
./gradlew test --tests "*.chapter09.TransactionPractice"

# 또는 IDE에서 테스트 실행
```

**문제:**
- 계좌 이체 트랜잭션 구현
- 재고 예약 트랜잭션 구현
- Write Concern 테스트
- 트랜잭션 롤백 시나리오

### 5단계: 확인 문제 풀이 (1시간)
README 하단의 확인 문제를 풀어봅니다.

---

## RDB 경험자를 위한 비교

MongoDB의 트랜잭션은 RDB의 ACID 트랜잭션과 동일한 개념이지만, 몇 가지 중요한 차이점이 있습니다.

| 개념 | RDB | MongoDB | 차이점 |
|------|-----|---------|--------|
| ACID 지원 | 기본 제공 | 4.0+ 지원 | MongoDB는 비교적 최근 기능 |
| 필수 구성 | 단일 서버 가능 | Replica Set 필수 | MongoDB는 복제 환경 필요 |
| 단일 레코드 원자성 | 기본 제공 | 기본 제공 | 동일 |
| 격리 수준 | 다양 (Read Uncommitted 등) | Snapshot | MongoDB는 Snapshot만 지원 |
| 성능 영향 | 보통 | 크다 (필요시에만 사용) | MongoDB는 성능 오버헤드 큼 |

---

## 핵심 개념

### 1. Single Document Atomicity (단일 문서 원자성)

MongoDB는 **단일 문서** 작업에 대해 자동으로 원자성을 보장합니다. 트랜잭션 없이도 하나의 문서에 대한 모든 작업은 원자적으로 실행됩니다.

**원자성 보장**

```mermaid
graph LR
    Start[작업 시작] --> Check{문서 작업<br/>성공?}
    Check -->|Yes| Commit[모든 변경 적용]
    Check -->|No| Rollback[모든 변경 취소]
    Commit --> End[완료]
    Rollback --> End

    style Start fill:#e3f2fd
    style Commit fill:#e8f5e9
    style Rollback fill:#ffebee
    style End fill:#f5f5f5
```

**단일 문서 업데이트 예시**

```javascript
// 계좌 정보와 거래 내역을 하나의 문서에 포함
db.accounts.updateOne(
  { _id: "account123" },
  {
    $inc: { balance: -5000 },
    $push: {
      transactions: {
        type: "withdrawal",
        amount: 5000,
        timestamp: new Date()
      }
    }
  }
)

// 위 작업은 트랜잭션 없이도 원자적으로 실행됨
// balance 감소와 transactions 추가가 모두 성공하거나 모두 실패
```

**장점**

- 트랜잭션 오버헤드 없이 원자성 보장
- 빠른 성능
- Replica Set 불필요

**단점**

- 여러 문서에 걸친 작업은 보장되지 않음
- 문서 크기 제한 (16MB)

---

### 2. Multi-Document Transaction (다중 문서 트랜잭션)

여러 문서나 컬렉션에 걸친 작업에 ACID 트랜잭션을 제공합니다.

**트랜잭션 흐름**

```mermaid
sequenceDiagram
    participant Client
    participant Session
    participant MongoDB
    participant Account_A
    participant Account_B

    Client->>Session: startSession()
    Session->>MongoDB: startTransaction()

    Client->>Account_A: updateOne(A, -100)
    MongoDB->>Account_A: 임시 변경 적용

    Client->>Account_B: updateOne(B, +100)
    MongoDB->>Account_B: 임시 변경 적용

    alt 모든 작업 성공
        Client->>Session: commitTransaction()
        Session->>MongoDB: 변경사항 영구 반영
        MongoDB-->>Client: 성공
    else 작업 실패
        Client->>Session: abortTransaction()
        Session->>MongoDB: 변경사항 롤백
        MongoDB-->>Client: 롤백 완료
    end

    Client->>Session: endSession()
```

**mongosh 트랜잭션 예시**

```javascript
// 세션 시작
const session = db.getMongo().startSession();
session.startTransaction();

try {
  const accountsDB = session.getDatabase("bankdb").accounts;

  // 계좌 A에서 출금
  accountsDB.updateOne(
    { accountId: "A" },
    { $inc: { balance: -100 } }
  );

  // 계좌 B로 입금
  accountsDB.updateOne(
    { accountId: "B" },
    { $inc: { balance: 100 } }
  );

  // 거래 내역 기록
  session.getDatabase("bankdb").transactions.insertOne({
    from: "A",
    to: "B",
    amount: 100,
    timestamp: new Date()
  });

  // 커밋
  session.commitTransaction();
  print("트랜잭션 성공");

} catch (error) {
  // 오류 발생 시 롤백
  session.abortTransaction();
  print("트랜잭션 실패:", error);
} finally {
  session.endSession();
}
```

**트랜잭션 상태 다이어그램**

```mermaid
stateDiagram-v2
    [*] --> NoTransaction: 세션 시작
    NoTransaction --> InProgress: startTransaction()
    InProgress --> Committed: commitTransaction()
    InProgress --> Aborted: abortTransaction()
    InProgress --> Aborted: 오류 발생
    Committed --> [*]: endSession()
    Aborted --> [*]: endSession()

    note right of InProgress
        모든 작업은 임시로 적용되며
        다른 세션에서는 보이지 않음
    end note

    note right of Committed
        모든 변경사항이
        영구적으로 반영됨
    end note

    note right of Aborted
        모든 변경사항이
        취소됨
    end note
```

**제약 사항**

- Replica Set 또는 Sharded Cluster 환경 필수
- 단일 MongoDB 인스턴스에서는 사용 불가
- 성능 오버헤드가 있으므로 필요한 경우에만 사용
- DDL 작업(인덱스 생성 등) 트랜잭션 내 불가

---

### 3. Write Concern (쓰기 확인 수준)

데이터 쓰기 작업의 **확인 수준**을 지정하여 일관성과 성능의 균형을 조절합니다.

**Write Concern 옵션**

```mermaid
graph TD
    Write[쓰기 작업] --> W{w 옵션}
    W -->|w:0| NoAck[확인 없음<br/>가장 빠름]
    W -->|w:1| Primary[Primary 확인<br/>기본값]
    W -->|w:2| TwoNodes[2개 노드 확인]
    W -->|w:'majority'| Majority[과반수 노드 확인<br/>가장 안전]

    Primary --> J{j 옵션}
    J -->|j:true| Journal[저널 기록 확인<br/>디스크 기록 보장]
    J -->|j:false| Memory[메모리만 확인<br/>더 빠름]

    style NoAck fill:#ffebee
    style Primary fill:#fff9c4
    style Majority fill:#e8f5e9
    style Journal fill:#e8f5e9
```

**w 옵션 (Write Concern Level)**

| 옵션 | 의미 | 사용 시점 | 성능 | 안전성 |
|------|------|----------|------|--------|
| `w: 0` | 확인 없음 (fire-and-forget) | 로그 수집 등 손실 허용 가능한 경우 | ⚡⚡⚡ | ⚠️ |
| `w: 1` | Primary만 확인 (기본값) | 일반적인 경우 | ⚡⚡ | ⚠️⚠️ |
| `w: 2` | 2개 노드 확인 | 중요한 데이터 | ⚡ | ⚠️⚠️⚠️ |
| `w: "majority"` | 과반수 노드 확인 | 금융 등 매우 중요한 데이터 | ⚡ | ⚠️⚠️⚠️⚠️ |

**j 옵션 (Journal Acknowledgement)**

- `j: true`: 저널 파일에 기록된 후 확인 응답 (디스크 기록 보장)
- `j: false`: 메모리에만 기록된 후 확인 응답 (기본값, 더 빠름)

**wtimeout 옵션**

복제가 완료될 때까지 대기하는 최대 시간(밀리초)

```javascript
// Write Concern 예시

// 1. 기본값 (w: 1)
db.orders.insertOne({ orderId: "order123", amount: 10000 })

// 2. 과반수 확인 + 저널 기록 + 5초 타임아웃
db.orders.insertOne(
  { orderId: "order124", amount: 50000 },
  {
    writeConcern: {
      w: "majority",    // 과반수 노드에 복제
      j: true,          // 저널 기록 확인
      wtimeout: 5000    // 5초 내 완료되지 않으면 오류
    }
  }
)

// 3. 확인 없음 (최고 성능, 손실 가능)
db.logs.insertOne(
  { level: "info", message: "User logged in" },
  { writeConcern: { w: 0 } }
)

// 4. 2개 노드 확인
db.users.updateOne(
  { userId: "user123" },
  { $set: { email: "new@test.com" } },
  { writeConcern: { w: 2, wtimeout: 3000 } }
)
```

**Replica Set 환경에서의 Write Concern**

```mermaid
graph TB
    Client[Client]

    subgraph ReplicaSet["Replica Set (3 nodes)"]
        Primary[Primary<br/>Node 1]
        Secondary1[Secondary<br/>Node 2]
        Secondary2[Secondary<br/>Node 3]
    end

    Client -->|1. Write| Primary
    Primary -.->|2. Replicate| Secondary1
    Primary -.->|2. Replicate| Secondary2

    Primary -->|3a. w:1 응답| Client
    Secondary1 -.->|3b. w:majority 응답| Client
    Secondary2 -.->|3b. w:majority 응답| Client

    style Client fill:#e3f2fd
    style Primary fill:#e8f5e9
    style Secondary1 fill:#fff9c4
    style Secondary2 fill:#fff9c4
```

---

### 4. Read Concern (읽기 확인 수준)

읽기 작업에서 **어느 정도 확정된 데이터**를 읽을지 지정합니다.

**Read Concern 레벨**

| 레벨 | 설명 | 사용 시점 |
|------|------|----------|
| `local` | 현재 노드의 최신 데이터 (기본값) | 일반적인 읽기 |
| `available` | 샤딩 환경에서 가장 빠른 읽기 | 샤딩 환경, 고성능 읽기 |
| `majority` | 과반수 노드에 복제된 데이터만 읽기 | 일관성 중요 |
| `linearizable` | 가장 강력한 일관성 보장 | 단일 문서, 실시간 일관성 필수 |
| `snapshot` | 트랜잭션 내에서 일관된 스냅샷 읽기 | 트랜잭션 내부 |

**Read Concern 비교**

```mermaid
graph TD
    Start[읽기 요청]
    Start --> Local[local<br/>현재 노드 최신 데이터<br/>가장 빠름]
    Start --> Majority[majority<br/>과반수 복제 확인 데이터<br/>일관성 보장]
    Start --> Linear[linearizable<br/>가장 최신 데이터<br/>실시간 일관성]

    Local --> Fast[빠른 응답<br/>롤백 가능성 있음]
    Majority --> Safe[안전한 데이터<br/>롤백 없음]
    Linear --> Slowest[가장 느림<br/>완벽한 일관성]

    style Local fill:#e8f5e9
    style Majority fill:#fff9c4
    style Linear fill:#ffebee
```

**예시**

```javascript
// 1. local (기본값)
db.orders.find({ status: "pending" })

// 2. majority (과반수 노드에 복제된 데이터만)
db.orders.find(
  { status: "pending" },
  { readConcern: { level: "majority" } }
)

// 3. linearizable (단일 문서, 가장 강력한 일관성)
db.orders.findOne(
  { orderId: "order123" },
  { readConcern: { level: "linearizable" } }
)

// 4. snapshot (트랜잭션 내)
const session = db.getMongo().startSession();
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
});
```

**Read Concern과 Write Concern 조합**

```mermaid
graph LR
    subgraph Strong["강한 일관성"]
        W1[Write: majority]
        R1[Read: majority]
        W1 --- R1
    end

    subgraph Balanced["균형"]
        W2[Write: 1]
        R2[Read: local]
        W2 --- R2
    end

    subgraph Performance["고성능"]
        W3[Write: 0]
        R3[Read: available]
        W3 --- R3
    end

    style Strong fill:#e8f5e9
    style Balanced fill:#fff9c4
    style Performance fill:#ffebee
```

---

### 5. Read Preference (읽기 선호도)

Replica Set 환경에서 **어느 노드**에서 읽을지 지정합니다.

**Read Preference 모드**

```mermaid
graph TB
    Client[Client Application]

    subgraph ReplicaSet["Replica Set"]
        Primary[Primary<br/>읽기/쓰기]
        Secondary1[Secondary 1<br/>읽기 전용]
        Secondary2[Secondary 2<br/>읽기 전용]
    end

    Client -->|primary| Primary
    Client -.->|secondary| Secondary1
    Client -.->|secondary| Secondary2
    Client -.->|primaryPreferred| Primary
    Client -.->|primaryPreferred<br/>Primary 장애시| Secondary1
    Client -.->|nearest| Secondary2

    style Primary fill:#e8f5e9
    style Secondary1 fill:#e3f2fd
    style Secondary2 fill:#e3f2fd
```

**모드별 특징**

| 모드 | 읽기 노드 | 사용 시점 | 일관성 | 성능 |
|------|----------|----------|--------|------|
| `primary` | Primary만 (기본값) | 강력한 일관성 필요 | ⭐⭐⭐⭐ | ⚡⚡ |
| `primaryPreferred` | Primary 우선, 장애시 Secondary | 일관성 중요, 고가용성 | ⭐⭐⭐ | ⚡⚡⚡ |
| `secondary` | Secondary만 | 분석 쿼리, Primary 부하 분산 | ⭐⭐ | ⚡⚡⚡ |
| `secondaryPreferred` | Secondary 우선, 없으면 Primary | 읽기 부하 분산 | ⭐⭐ | ⚡⚡⚡⚡ |
| `nearest` | 가장 가까운 노드 (지연 시간 기준) | 지리적 분산 환경 | ⭐ | ⚡⚡⚡⚡ |

**예시**

```javascript
// 1. primary (기본값)
db.orders.find({ status: "pending" })

// 2. secondary (Secondary 노드에서 읽기)
db.orders.find({ status: "pending" }).readPref("secondary")

// 3. primaryPreferred
db.orders.find({ status: "pending" }).readPref("primaryPreferred")

// 4. nearest (가장 가까운 노드)
db.orders.find({ status: "pending" }).readPref("nearest")

// 5. Tag 기반 선택 (특정 데이터센터)
db.orders.find({ status: "pending" }).readPref(
  "secondary",
  [{ datacenter: "us-east" }]
)
```

**Read Preference 선택 가이드**

```mermaid
graph TD
    Start[읽기 요청 분석]
    Start --> Consistency{일관성<br/>중요?}

    Consistency -->|매우 중요| Primary[primary]
    Consistency -->|보통| Analytics{분석/대량<br/>쿼리?}

    Analytics -->|Yes| Secondary[secondary<br/>Primary 부하 감소]
    Analytics -->|No| Location{지리적<br/>분산?}

    Location -->|Yes| Nearest[nearest<br/>지연 시간 최소화]
    Location -->|No| PrimaryPref[primaryPreferred<br/>기본 선택]

    style Primary fill:#e8f5e9
    style Secondary fill:#e3f2fd
    style Nearest fill:#fff9c4
    style PrimaryPref fill:#e8f5e9
```

---

### 6. Spring Data MongoDB 트랜잭션

Spring의 `@Transactional` 어노테이션으로 MongoDB 트랜잭션을 관리할 수 있습니다.

**설정 (application.yml)**

```yaml
spring:
  data:
    mongodb:
      # Replica Set URI (트랜잭션 필수)
      uri: mongodb://localhost:27017,localhost:27018,localhost:27019/bankdb?replicaSet=rs0

      # Write Concern 설정
      write-concern: majority

      # Read Concern 설정
      read-concern: majority

      # Read Preference 설정
      read-preference: primary
```

**MongoDB Configuration**

```java
@Configuration
@EnableMongoRepositories(basePackages = "com.learning.mongodb.repository")
@EnableTransactionManagement
public class MongoConfig {

    @Bean
    public MongoTransactionManager transactionManager(MongoDatabaseFactory dbFactory) {
        // TransactionManager Bean 등록
        return new MongoTransactionManager(dbFactory);
    }

    @Bean
    public MongoTemplate mongoTemplate(MongoDatabaseFactory mongoDbFactory) {
        MongoTemplate mongoTemplate = new MongoTemplate(mongoDbFactory);

        // Write Concern 설정
        mongoTemplate.setWriteConcern(WriteConcern.MAJORITY);

        // Read Concern 설정
        mongoTemplate.setReadConcern(ReadConcern.MAJORITY);

        return mongoTemplate;
    }
}
```

**Document 클래스**

```java
@Document(collection = "accounts")
public class Account {

    @Id
    private String id;

    private String accountId;
    private BigDecimal balance;
    private String owner;
    private LocalDateTime createdAt;

    // getters, setters, constructors
}

@Document(collection = "transactions")
public class Transaction {

    @Id
    private String id;

    private String fromAccount;
    private String toAccount;
    private BigDecimal amount;
    private TransactionStatus status;
    private LocalDateTime timestamp;

    // getters, setters, constructors
}
```

**Service Layer - @Transactional 사용**

```java
@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;

    /**
     * 계좌 이체 (트랜잭션 적용)
     */
    @Transactional(rollbackFor = Exception.class)
    public void transfer(String fromAccountId, String toAccountId, BigDecimal amount) {
        // 1. 출금 계좌 조회 및 검증
        Account fromAccount = accountRepository.findByAccountId(fromAccountId)
            .orElseThrow(() -> new IllegalArgumentException("출금 계좌를 찾을 수 없습니다"));

        if (fromAccount.getBalance().compareTo(amount) < 0) {
            throw new IllegalArgumentException("잔액이 부족합니다");
        }

        // 2. 입금 계좌 조회
        Account toAccount = accountRepository.findByAccountId(toAccountId)
            .orElseThrow(() -> new IllegalArgumentException("입금 계좌를 찾을 수 없습니다"));

        // 3. 출금
        fromAccount.setBalance(fromAccount.getBalance().subtract(amount));
        accountRepository.save(fromAccount);

        // 4. 입금
        toAccount.setBalance(toAccount.getBalance().add(amount));
        accountRepository.save(toAccount);

        // 5. 거래 내역 기록
        Transaction transaction = Transaction.builder()
            .fromAccount(fromAccountId)
            .toAccount(toAccountId)
            .amount(amount)
            .status(TransactionStatus.COMPLETED)
            .timestamp(LocalDateTime.now())
            .build();
        transactionRepository.save(transaction);

        // 예외 발생 시 자동 롤백
        // 모든 작업이 성공하면 자동 커밋
    }

    /**
     * 특정 Write Concern으로 업데이트
     */
    public void updateBalanceWithWriteConcern(String accountId, BigDecimal newBalance) {
        Account account = accountRepository.findByAccountId(accountId)
            .orElseThrow(() -> new IllegalArgumentException("계좌를 찾을 수 없습니다"));

        account.setBalance(newBalance);

        // Repository의 save는 기본 Write Concern 사용
        // 커스텀 Write Concern이 필요하면 MongoTemplate 사용
        accountRepository.save(account);
    }
}
```

**MongoTemplate으로 세밀한 제어**

```java
@Service
@RequiredArgsConstructor
public class AdvancedAccountService {

    private final MongoTemplate mongoTemplate;

    /**
     * Write Concern을 직접 지정한 업데이트
     */
    public void updateWithCustomWriteConcern(String accountId, BigDecimal amount) {
        Query query = new Query(Criteria.where("accountId").is(accountId));
        Update update = new Update().inc("balance", amount);

        // Write Concern 설정: 과반수 확인 + 저널 기록
        mongoTemplate.updateFirst(
            query,
            update,
            Account.class
        );
        // MongoTemplate의 기본 Write Concern 사용
    }

    /**
     * Read Concern을 지정한 조회
     */
    public Account findWithMajorityReadConcern(String accountId) {
        Query query = new Query(Criteria.where("accountId").is(accountId));

        // Read Concern은 MongoTemplate 설정 따름
        return mongoTemplate.findOne(query, Account.class);
    }

    /**
     * 수동 트랜잭션 관리 (세밀한 제어 필요시)
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void manualTransactionControl(String fromAccountId, String toAccountId, BigDecimal amount) {
        // Spring이 자동으로 트랜잭션 시작

        try {
            // 비즈니스 로직
            Query fromQuery = new Query(Criteria.where("accountId").is(fromAccountId));
            Update fromUpdate = new Update().inc("balance", amount.negate());
            mongoTemplate.updateFirst(fromQuery, fromUpdate, Account.class);

            Query toQuery = new Query(Criteria.where("accountId").is(toAccountId));
            Update toUpdate = new Update().inc("balance", amount);
            mongoTemplate.updateFirst(toQuery, toUpdate, Account.class);

            // 성공 시 자동 커밋
        } catch (Exception e) {
            // 예외 발생 시 자동 롤백
            throw new RuntimeException("트랜잭션 실패", e);
        }
    }
}
```

**통합 테스트 예시**

```java
@SpringBootTest
@Testcontainers
class AccountServiceTransactionTest {

    @Container
    static MongoDBContainer mongoDBContainer = new MongoDBContainer("mongo:7")
        .withExposedPorts(27017);

    @DynamicPropertySource
    static void setProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.data.mongodb.uri", mongoDBContainer::getReplicaSetUrl);
    }

    @Autowired
    private AccountService accountService;

    @Autowired
    private AccountRepository accountRepository;

    @Test
    void transfer_success() {
        // Given
        Account accountA = new Account("A", new BigDecimal("1000"), "Alice");
        Account accountB = new Account("B", new BigDecimal("500"), "Bob");
        accountRepository.saveAll(List.of(accountA, accountB));

        // When
        accountService.transfer("A", "B", new BigDecimal("200"));

        // Then
        Account updatedA = accountRepository.findByAccountId("A").get();
        Account updatedB = accountRepository.findByAccountId("B").get();

        assertThat(updatedA.getBalance()).isEqualByComparingTo("800");
        assertThat(updatedB.getBalance()).isEqualByComparingTo("700");
    }

    @Test
    void transfer_rollback_when_insufficient_balance() {
        // Given
        Account accountA = new Account("A", new BigDecimal("100"), "Alice");
        Account accountB = new Account("B", new BigDecimal("500"), "Bob");
        accountRepository.saveAll(List.of(accountA, accountB));

        // When & Then
        assertThatThrownBy(() ->
            accountService.transfer("A", "B", new BigDecimal("200"))
        ).isInstanceOf(IllegalArgumentException.class);

        // 롤백 확인: 잔액 변경 없음
        Account unchangedA = accountRepository.findByAccountId("A").get();
        Account unchangedB = accountRepository.findByAccountId("B").get();

        assertThat(unchangedA.getBalance()).isEqualByComparingTo("100");
        assertThat(unchangedB.getBalance()).isEqualByComparingTo("500");
    }
}
```

---

## 핵심 정리

| 개념 | 설명 | 사용 시점 |
|------|------|----------|
| **Single Document Atomicity** | 단일 문서 작업 자동 원자성 보장 | 임베딩 설계, 일반적인 업데이트 |
| **Multi-Document Transaction** | 여러 문서/컬렉션 ACID 트랜잭션 | 계좌 이체, 재고 감소 등 |
| **Write Concern** | 쓰기 확인 수준 (w, j, wtimeout) | 데이터 중요도에 따라 설정 |
| **Read Concern** | 읽기 일관성 수준 | 일관성 요구사항에 따라 설정 |
| **Read Preference** | 읽기 노드 선택 | 부하 분산, 지리적 최적화 |
| **@Transactional** | Spring 트랜잭션 관리 | 선언적 트랜잭션 처리 |

**트랜잭션 사용 가이드**

```mermaid
graph TD
    Start[작업 분석]
    Start --> SingleDoc{단일 문서<br/>작업?}

    SingleDoc -->|Yes| Embed[Embedding 설계<br/>트랜잭션 불필요]
    SingleDoc -->|No| MultiDoc{여러 문서<br/>원자성 필요?}

    MultiDoc -->|Yes| ReplicaSet{Replica Set<br/>환경?}
    MultiDoc -->|No| EventualConsistency[최종 일관성 패턴<br/>비동기 처리]

    ReplicaSet -->|Yes| UseTx[Multi-Document<br/>Transaction 사용]
    ReplicaSet -->|No| SetupReplica[Replica Set 구성<br/>필요]

    UseTx --> WriteConcern[Write Concern 설정<br/>majority 권장]

    style Embed fill:#e8f5e9
    style UseTx fill:#fff9c4
    style EventualConsistency fill:#e3f2fd
    style SetupReplica fill:#ffebee
```

**Write Concern vs Read Concern vs Read Preference**

| 항목 | 대상 | 목적 | 예시 |
|------|------|------|------|
| **Write Concern** | 쓰기 작업 | 복제 확인 수준 | w: "majority" |
| **Read Concern** | 읽기 작업 | 데이터 안정성 수준 | majority, local |
| **Read Preference** | 읽기 작업 | 읽기 노드 선택 | primary, secondary |

---

## 실습 코드

> 이 챕터의 코드는 `src/main/java/.../service/`와 `examples/mongosh/`에 위치합니다.

### mongosh 예제 코드

| 파일 | 위치 | 설명 |
|------|------|------|
| `09-01-single-document-atomicity.js` | `examples/mongosh/` | 단일 문서 원자성 예시 |
| `09-02-multi-document-transaction.js` | `examples/mongosh/` | 다중 문서 트랜잭션 실습 |
| `09-03-write-concern.js` | `examples/mongosh/` | Write Concern 옵션 테스트 |
| `09-04-read-concern-preference.js` | `examples/mongosh/` | Read Concern/Preference 실습 |

### Spring 예제 코드

| 파일 | 위치 | 설명 |
|------|------|------|
| `MongoConfig.java` | `src/.../config/` | MongoDB 트랜잭션 설정 |
| `Account.java` | `src/.../document/` | 계좌 Document 클래스 |
| `Transaction.java` | `src/.../document/` | 거래 내역 Document |
| `AccountService.java` | `src/.../service/` | @Transactional 트랜잭션 서비스 |
| `AccountServiceTest.java` | `src/test/.../service/` | 트랜잭션 롤백 테스트 |

### TDD 실습 문제

| 파일 | 위치 | 설명 |
|------|------|------|
| `TransactionPractice.java` | `src/test/.../practice/chapter09/` | 트랜잭션 구현 문제 (TDD) |

**실습 문제 목록:**

| 문제 | 난이도 | 설명 |
|------|--------|------|
| **Account Transfer** | ⭐⭐ | mongosh로 계좌 이체 트랜잭션 구현 |
| **Inventory Reservation** | ⭐⭐ | Spring에서 재고 예약 트랜잭션 구현 |
| **Write Concern Test** | ⭐⭐ | 다양한 Write Concern 성능 비교 |
| **Rollback Scenario** | ⭐⭐⭐ | 트랜잭션 롤백 시나리오 테스트 |

---

## 확인 문제

### 문제 1: 단일 문서 원자성 활용 (⭐)

다음 요구사항을 단일 문서 업데이트로 원자적으로 처리하세요.

```
요구사항:
- 상품 재고를 5개 감소
- 판매 이력에 거래 기록 추가
- 마지막 판매 날짜 업데이트
```

<details>
<summary>해답 보기</summary>

```javascript
// Document 구조
{
  _id: ObjectId(...),
  productId: "prod123",
  name: "노트북",
  stock: 50,
  lastSoldAt: ISODate("2024-02-01"),
  salesHistory: [
    { quantity: 3, soldAt: ISODate("2024-02-01") },
    { quantity: 2, soldAt: ISODate("2024-02-02") }
  ]
}

// 단일 문서 원자적 업데이트
db.products.updateOne(
  { productId: "prod123" },
  {
    $inc: { stock: -5 },
    $set: { lastSoldAt: new Date() },
    $push: {
      salesHistory: {
        quantity: 5,
        soldAt: new Date()
      }
    }
  }
)

// 모든 작업이 원자적으로 실행됨 (트랜잭션 불필요)
```
</details>

---

### 문제 2: Multi-Document Transaction (⭐⭐)

mongosh에서 계좌 이체 트랜잭션을 구현하세요. 출금 계좌 잔액이 부족하면 롤백해야 합니다.

```javascript
// 초기 데이터
db.accounts.insertMany([
  { accountId: "A", balance: 1000, owner: "Alice" },
  { accountId: "B", balance: 500, owner: "Bob" }
])

// A에서 B로 300원 이체하는 트랜잭션 작성
```

<details>
<summary>해답 보기</summary>

```javascript
const session = db.getMongo().startSession();
session.startTransaction({
  readConcern: { level: "snapshot" },
  writeConcern: { w: "majority" }
});

try {
  const accountsDB = session.getDatabase("bankdb").accounts;

  // 출금 계좌 조회
  const fromAccount = accountsDB.findOne({ accountId: "A" });
  if (!fromAccount || fromAccount.balance < 300) {
    throw new Error("잔액 부족");
  }

  // 출금
  accountsDB.updateOne(
    { accountId: "A" },
    { $inc: { balance: -300 } }
  );

  // 입금
  accountsDB.updateOne(
    { accountId: "B" },
    { $inc: { balance: 300 } }
  );

  // 거래 내역 기록
  session.getDatabase("bankdb").transactions.insertOne({
    from: "A",
    to: "B",
    amount: 300,
    timestamp: new Date()
  });

  // 커밋
  session.commitTransaction();
  print("이체 성공");

} catch (error) {
  // 롤백
  session.abortTransaction();
  print("이체 실패:", error.message);
} finally {
  session.endSession();
}

// 결과 확인
db.accounts.find()
// A: 700, B: 800
```
</details>

---

### 문제 3: Write Concern 설정 (⭐⭐)

금융 거래 데이터를 저장할 때 적절한 Write Concern을 설정하세요. (안전성 최우선)

```javascript
// 거래 데이터
{
  transactionId: "tx12345",
  type: "withdrawal",
  amount: 1000000,
  accountId: "user123",
  timestamp: new Date()
}

// Write Concern을 설정하여 삽입하는 코드 작성
```

<details>
<summary>해답 보기</summary>

```javascript
// 금융 거래는 안전성이 최우선이므로:
// - w: "majority" (과반수 노드 복제 확인)
// - j: true (저널 파일에 기록 확인)
// - wtimeout: 5000 (5초 내 완료)

db.transactions.insertOne(
  {
    transactionId: "tx12345",
    type: "withdrawal",
    amount: 1000000,
    accountId: "user123",
    timestamp: new Date()
  },
  {
    writeConcern: {
      w: "majority",      // 과반수 노드에 복제
      j: true,            // 저널 기록 확인 (디스크 보장)
      wtimeout: 5000      // 5초 타임아웃
    }
  }
)

// 이 설정은:
// - Primary + 최소 1개 Secondary에 복제 보장
// - 디스크에 기록 보장 (서버 재시작 시에도 안전)
// - 5초 내 복제 완료되지 않으면 오류 발생
```
</details>

---

### 문제 4: Spring @Transactional (⭐⭐⭐)

주문 생성 시 재고를 감소시키는 트랜잭션을 구현하세요. 재고가 부족하면 롤백되어야 합니다.

```java
// 요구사항:
// 1. 주문(Order) 생성
// 2. 상품(Product) 재고 감소
// 3. 재고 부족 시 예외 발생 및 롤백

// Service 메서드 작성
```

<details>
<summary>해답 보기</summary>

```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    @Transactional(rollbackFor = Exception.class)
    public Order createOrder(String productId, int quantity, String customerId) {
        // 1. 상품 조회
        Product product = productRepository.findByProductId(productId)
            .orElseThrow(() -> new IllegalArgumentException("상품을 찾을 수 없습니다"));

        // 2. 재고 확인
        if (product.getStock() < quantity) {
            throw new IllegalArgumentException(
                String.format("재고 부족: 현재 %d개, 요청 %d개",
                    product.getStock(), quantity)
            );
        }

        // 3. 재고 감소
        product.setStock(product.getStock() - quantity);
        productRepository.save(product);

        // 4. 주문 생성
        Order order = Order.builder()
            .orderId(UUID.randomUUID().toString())
            .productId(productId)
            .quantity(quantity)
            .customerId(customerId)
            .totalAmount(product.getPrice().multiply(new BigDecimal(quantity)))
            .status(OrderStatus.CREATED)
            .createdAt(LocalDateTime.now())
            .build();

        return orderRepository.save(order);

        // 예외 발생 시 자동 롤백:
        // - 재고 감소 취소
        // - 주문 생성 취소
    }
}

// 테스트
@Test
void createOrder_rollback_when_insufficient_stock() {
    // Given
    Product product = new Product("prod1", "노트북", 5, new BigDecimal("1000000"));
    productRepository.save(product);

    // When & Then
    assertThatThrownBy(() ->
        orderService.createOrder("prod1", 10, "user123")
    ).isInstanceOf(IllegalArgumentException.class)
     .hasMessageContaining("재고 부족");

    // 롤백 확인: 재고 변경 없음
    Product unchanged = productRepository.findByProductId("prod1").get();
    assertThat(unchanged.getStock()).isEqualTo(5);

    // 주문이 생성되지 않음
    List<Order> orders = orderRepository.findAll();
    assertThat(orders).isEmpty();
}
```
</details>

---

### 문제 5: Read Preference 설정 (⭐⭐⭐)

다음 시나리오에 적절한 Read Preference를 선택하고 이유를 설명하세요.

```
시나리오 A: 실시간 주문 상태 조회 (고객용)
시나리오 B: 대용량 분석 쿼리 (관리자용)
시나리오 C: 글로벌 서비스의 사용자 프로필 조회
```

<details>
<summary>해답 보기</summary>

**시나리오 A: 실시간 주문 상태 조회**

```javascript
// Read Preference: primary
db.orders.find({ orderId: "order123" }).readPref("primary")

// 이유:
// - 고객은 최신 주문 상태를 봐야 함
// - Secondary는 복제 지연(replication lag)이 있을 수 있음
// - 일관성이 성능보다 중요
```

```java
// Spring
@Service
public class CustomerOrderService {

    public Order getOrderStatus(String orderId) {
        // 기본적으로 primary에서 읽음
        return orderRepository.findByOrderId(orderId)
            .orElseThrow(() -> new OrderNotFoundException(orderId));
    }
}
```

---

**시나리오 B: 대용량 분석 쿼리**

```javascript
// Read Preference: secondary
db.orders.aggregate([
  { $match: { createdAt: { $gte: ISODate("2024-01-01") } } },
  { $group: {
      _id: "$productId",
      totalSales: { $sum: "$totalAmount" }
  }}
]).readPref("secondary")

// 이유:
// - 분석 쿼리는 Primary에 부하를 줄 수 있음
// - 약간의 지연된 데이터도 허용 가능
// - Secondary에서 읽어서 Primary 부하 분산
```

```java
// Spring - MongoTemplate 사용
@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final MongoTemplate mongoTemplate;

    public List<SalesReport> generateSalesReport() {
        // Secondary에서 읽기 위해 MongoTemplate에 설정 필요
        // application.yml에서 read-preference: secondaryPreferred 설정

        Aggregation agg = Aggregation.newAggregation(
            match(Criteria.where("createdAt")
                .gte(LocalDateTime.now().minusMonths(1))),
            group("productId")
                .sum("totalAmount").as("totalSales"),
            sort(Sort.Direction.DESC, "totalSales")
        );

        return mongoTemplate.aggregate(agg, "orders", SalesReport.class)
            .getMappedResults();
    }
}
```

---

**시나리오 C: 글로벌 서비스 사용자 프로필 조회**

```javascript
// Read Preference: nearest
db.users.find({ userId: "user123" }).readPref("nearest")

// 이유:
// - 지리적으로 분산된 Replica Set 환경
// - 가장 가까운 노드에서 읽어 지연 시간 최소화
// - 사용자 프로필은 약간의 지연 허용 가능
```

```yaml
# application.yml
spring:
  data:
    mongodb:
      uri: mongodb://us-east:27017,eu-west:27017,ap-south:27017/mydb?replicaSet=rs0
      read-preference: nearest
```

```java
// Spring
@Service
public class UserProfileService {

    // nearest Read Preference로 자동 설정됨
    public UserProfile getUserProfile(String userId) {
        return userRepository.findByUserId(userId)
            .orElseThrow(() -> new UserNotFoundException(userId));
    }
}
```

---

**요약**

| 시나리오 | Read Preference | 이유 |
|----------|-----------------|------|
| A: 실시간 주문 상태 | `primary` | 최신 데이터 필수, 일관성 최우선 |
| B: 대용량 분석 | `secondary` | Primary 부하 분산, 약간의 지연 허용 |
| C: 글로벌 프로필 | `nearest` | 지연 시간 최소화, 지리적 최적화 |

</details>

---

## 모범 사례 (Best Practices)

### 1. 트랜잭션은 필요한 경우에만 사용

```java
// BAD: 단일 문서 업데이트에 트랜잭션 사용 (불필요한 오버헤드)
@Transactional
public void updateUserEmail(String userId, String newEmail) {
    User user = userRepository.findById(userId).orElseThrow();
    user.setEmail(newEmail);
    userRepository.save(user);
}

// GOOD: 단일 문서는 트랜잭션 없이도 원자성 보장
public void updateUserEmail(String userId, String newEmail) {
    User user = userRepository.findById(userId).orElseThrow();
    user.setEmail(newEmail);
    userRepository.save(user);  // 자동으로 원자적
}

// GOOD: 여러 문서에 걸친 작업만 트랜잭션 사용
@Transactional
public void transferPoints(String fromUserId, String toUserId, int points) {
    User fromUser = userRepository.findById(fromUserId).orElseThrow();
    User toUser = userRepository.findById(toUserId).orElseThrow();

    fromUser.setPoints(fromUser.getPoints() - points);
    toUser.setPoints(toUser.getPoints() + points);

    userRepository.saveAll(List.of(fromUser, toUser));
}
```

### 2. Write Concern은 데이터 중요도에 따라 설정

```java
// 금융 거래: 가장 안전한 설정
@Configuration
public class MongoConfig {

    @Bean
    public MongoTemplate financialMongoTemplate(MongoDatabaseFactory dbFactory) {
        MongoTemplate template = new MongoTemplate(dbFactory);
        template.setWriteConcern(WriteConcern.MAJORITY.withJournal(true));
        return template;
    }

    @Bean
    public MongoTemplate loggingMongoTemplate(MongoDatabaseFactory dbFactory) {
        MongoTemplate template = new MongoTemplate(dbFactory);
        template.setWriteConcern(WriteConcern.W1);  // 로그는 덜 엄격
        return template;
    }
}
```

### 3. 트랜잭션 범위 최소화

```java
// BAD: 트랜잭션 범위에 불필요한 작업 포함
@Transactional
public void processOrder(OrderRequest request) {
    // 외부 API 호출 (느림, 트랜잭션 시간 증가)
    PaymentResult payment = paymentService.processPayment(request);

    // DB 작업
    Order order = createOrder(request);
    updateInventory(request.getProductId(), request.getQuantity());
}

// GOOD: 트랜잭션 범위를 DB 작업만으로 제한
public void processOrder(OrderRequest request) {
    // 트랜잭션 외부에서 외부 API 호출
    PaymentResult payment = paymentService.processPayment(request);

    if (payment.isSuccess()) {
        // 트랜잭션은 DB 작업만
        createOrderWithTransaction(request);
    }
}

@Transactional
private void createOrderWithTransaction(OrderRequest request) {
    Order order = createOrder(request);
    updateInventory(request.getProductId(), request.getQuantity());
}
```

### 4. 트랜잭션 재시도 로직 구현

```java
@Service
@RequiredArgsConstructor
public class ResilientAccountService {

    private final AccountService accountService;
    private static final int MAX_RETRIES = 3;

    public void transferWithRetry(String from, String to, BigDecimal amount) {
        int attempts = 0;

        while (attempts < MAX_RETRIES) {
            try {
                accountService.transfer(from, to, amount);
                return;  // 성공

            } catch (MongoException e) {
                if (e.hasErrorLabel(MongoException.TRANSIENT_TRANSACTION_ERROR_LABEL)) {
                    // 일시적 오류 (네트워크 등) -> 재시도
                    attempts++;
                    if (attempts >= MAX_RETRIES) {
                        throw new RuntimeException("트랜잭션 재시도 초과", e);
                    }
                    // 백오프 대기
                    try {
                        Thread.sleep(100 * attempts);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new RuntimeException("재시도 중단", ie);
                    }
                } else {
                    // 복구 불가능한 오류
                    throw e;
                }
            }
        }
    }
}
```

---

## 다음 단계

다음 챕터에서는 **Replica Set 구성 및 운영**을 학습합니다. 고가용성을 위한 복제 구조와 자동 장애 조치(Failover)를 배웁니다.

→ [Chapter 10: Replica Set 구성 및 운영](../10-replica-set/README.md)

**Preview**

- Replica Set 아키텍처 (Primary, Secondary, Arbiter)
- Election 프로세스와 자동 Failover
- Oplog와 복제 메커니즘
- Docker Compose로 3-node Replica Set 구성
- 장애 시나리오 테스트

---

## 참고 자료

- [MongoDB Transactions 공식 문서](https://www.mongodb.com/docs/manual/core/transactions/)
- [Write Concern 가이드](https://www.mongodb.com/docs/manual/reference/write-concern/)
- [Read Concern 가이드](https://www.mongodb.com/docs/manual/reference/read-concern/)
- [Read Preference 가이드](https://www.mongodb.com/docs/manual/core/read-preference/)
- [Spring Data MongoDB Transactions](https://docs.spring.io/spring-data/mongodb/reference/mongodb/transactions.html)
