# 10. Replica Set 구성 및 운영

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다:
- Replica Set의 구조와 각 노드의 역할 (Primary, Secondary, Arbiter) 이해
- Election 프로세스와 Primary 선출 알고리즘 파악
- Oplog의 동작 원리와 복제 메커니즘 이해
- Read Preference를 통한 읽기 분산 전략 설정
- Failover 시나리오와 자동 복구 메커니즘 실습
- Docker Compose로 3-node Replica Set을 구성하고 운영

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요:
> - [Chapter 09: 트랜잭션과 Write Concern](../09-transactions/README.md)
>
> Replica Set은 트랜잭션과 Write Concern의 기반 인프라이며, 고가용성과 데이터 내구성을 제공합니다.

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |

---

## 학습 순서

1. 이 README로 개념 학습
2. Docker Compose로 Replica Set 환경 구성 (`docker/docker-compose.replica.yml`)
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고

---

## 핵심 개념

### 1. Replica Set이란?

**RDB 경험자를 위한 비교**

| 개념 | RDBMS | MongoDB Replica Set |
|------|-------|---------------------|
| **복제 구조** | Master-Slave / Primary-Standby | Primary-Secondary (Replica Set) |
| **장애 복구** | 수동 또는 외부 도구 필요 (예: Keepalived) | 자동 Failover (내장) |
| **읽기 분산** | Read Replica 수동 설정 | Read Preference로 간단 설정 |
| **데이터 동기화** | 로그 기반 복제 (Binary Log) | Oplog 기반 복제 |
| **최소 노드** | 2개 (Master + Slave) | 3개 권장 (투표 메커니즘) |

**Replica Set의 핵심 특징**

MongoDB Replica Set은 **동일한 데이터를 가진 여러 MongoDB 인스턴스의 그룹**입니다.

| 특징 | 설명 | 장점 |
|------|------|------|
| **고가용성 (High Availability)** | Primary 장애 시 자동 Failover | 다운타임 최소화 |
| **데이터 내구성** | 여러 노드에 데이터 복제 | 데이터 손실 방지 |
| **읽기 확장성** | Secondary에서 읽기 가능 | 읽기 부하 분산 |
| **자동 복구** | Election 프로세스로 자동 Primary 선출 | 운영 부담 감소 |
| **0 다운타임 유지보수** | Rolling 업그레이드 가능 | 서비스 중단 없음 |

**Replica Set 아키텍처**

```mermaid
graph TB
    subgraph "Replica Set (rs0)"
        Primary[Primary Node<br/>mongo1:27017<br/>읽기/쓰기]
        Secondary1[Secondary Node 1<br/>mongo2:27017<br/>읽기 전용]
        Secondary2[Secondary Node 2<br/>mongo3:27017<br/>읽기 전용]
    end

    Client[Application<br/>Client]

    Client -->|모든 쓰기 요청| Primary
    Client -.읽기 요청<br/>Read Preference.-> Secondary1
    Client -.읽기 요청<br/>Read Preference.-> Secondary2

    Primary -->|Oplog 복제| Secondary1
    Primary -->|Oplog 복제| Secondary2

    Primary -.Heartbeat.-> Secondary1
    Primary -.Heartbeat.-> Secondary2
    Secondary1 -.Heartbeat.-> Secondary2

    style Primary fill:#4DB33D,stroke:#3FA037,color:#fff
    style Secondary1 fill:#69D2E7,stroke:#4AAFE4
    style Secondary2 fill:#69D2E7,stroke:#4AAFE4
```

### 2. Replica Set 노드 유형

#### Primary Node

**역할**: 모든 쓰기 작업을 처리하고 Oplog에 기록

| 특성 | 설명 |
|------|------|
| **쓰기 처리** | 모든 Insert, Update, Delete는 Primary에서만 실행 |
| **읽기 처리** | 기본적으로 읽기도 Primary에서 처리 |
| **Oplog 생성** | 모든 변경 사항을 Oplog에 기록 |
| **개수** | Replica Set당 항상 1개만 존재 |

#### Secondary Node

**역할**: Primary의 데이터를 복제하고, 읽기 요청을 처리 (옵션)

| 특성 | 설명 |
|------|------|
| **데이터 복제** | Primary의 Oplog를 지속적으로 읽어서 동기화 |
| **읽기 처리** | Read Preference 설정 시 읽기 가능 |
| **Failover 참여** | Primary 장애 시 새로운 Primary 후보 |
| **개수** | 최소 1개 이상 (일반적으로 2개) |

#### Arbiter Node (선택 사항)

**역할**: Election에만 참여하는 경량 노드 (데이터 복제 안 함)

| 특성 | 설명 |
|------|------|
| **투표만 참여** | Primary 선출 투표에만 참여 |
| **데이터 없음** | 데이터를 저장하지 않음 (리소스 절약) |
| **사용 시점** | 노드가 짝수 개일 때 홀수로 만들기 위해 |
| **권장 사항** | 가능하면 Full Secondary 사용 권장 |

**노드 구성 예시**

```mermaid
graph LR
    subgraph "구성 A: 3-node (권장)"
        A1[Primary]
        A2[Secondary]
        A3[Secondary]
    end

    subgraph "구성 B: 2 + Arbiter"
        B1[Primary]
        B2[Secondary]
        B3[Arbiter<br/>데이터 없음]
    end

    subgraph "구성 C: 5-node (대규모)"
        C1[Primary]
        C2[Secondary]
        C3[Secondary]
        C4[Secondary]
        C5[Secondary]
    end

    style A1 fill:#4DB33D
    style B1 fill:#4DB33D
    style C1 fill:#4DB33D
    style B3 fill:#FFA500
```

### 3. Election 프로세스 (Primary 선출)

**Election이 발생하는 경우**

1. **Replica Set 초기화**: 처음 구성할 때
2. **Primary 장애**: Primary 노드가 다운되거나 네트워크 단절
3. **수동 Step Down**: `rs.stepDown()` 명령어로 Primary를 내림
4. **우선순위 변경**: Priority 설정 변경 후 재선출

**Election 알고리즘 흐름도**

```mermaid
sequenceDiagram
    participant P as Primary Node
    participant S1 as Secondary 1
    participant S2 as Secondary 2

    Note over P,S2: 정상 상태 - Primary 동작 중
    P->>S1: Heartbeat (2초마다)
    P->>S2: Heartbeat (2초마다)

    Note over P: Primary 장애 발생!

    S1->>S1: 10초간 Heartbeat 없음<br/>Election 시작
    S2->>S2: 10초간 Heartbeat 없음<br/>Election 시작

    S1->>S2: 나에게 투표해줘<br/>(term: 2, priority: 1)
    S2->>S1: 투표 승인

    S1->>S1: 과반수 획득 (2/3)

    Note over S1: S1이 새로운 Primary가 됨

    S1->>S2: 나는 이제 Primary
    S2->>S1: 승인 및 복제 시작
```

**Election 메커니즘**

| 단계 | 설명 | 시간 |
|------|------|------|
| 1. **장애 감지** | Secondary가 Primary의 Heartbeat 누락 감지 | 10초 기본값 |
| 2. **후보 선언** | Priority가 높은 Secondary가 후보로 나섬 | - |
| 3. **투표 요청** | 다른 멤버들에게 투표 요청 | - |
| 4. **과반수 확인** | (투표 수 / 전체 멤버 수) > 50% | - |
| 5. **Primary 승격** | 과반수를 받은 노드가 Primary가 됨 | 평균 12초 |

**Priority (우선순위)**

```javascript
// 우선순위 설정 예시
{
    _id: "rs0",
    members: [
        { _id: 0, host: "mongo1:27017", priority: 2 },  // 최우선 후보
        { _id: 1, host: "mongo2:27017", priority: 1 },  // 일반 후보
        { _id: 2, host: "mongo3:27017", priority: 0.5 } // 낮은 우선순위
    ]
}
```

| Priority 값 | 의미 | 사용 시점 |
|------------|------|----------|
| **0** | Primary가 될 수 없음 (투표권은 있음) | Analytics 전용 노드 |
| **0.5 ~ 1** | 낮은/일반 우선순위 | 백업용 노드 |
| **2 ~ 1000** | 높은 우선순위 | Primary 선호 노드 (고성능 서버) |

### 4. Oplog (Operations Log)

**Oplog란?**

Oplog는 Primary에서 발생한 모든 변경 사항을 기록하는 **Capped Collection**입니다. Secondary는 이 Oplog를 읽어서 데이터를 복제합니다.

**Oplog의 특징**

| 특성 | 설명 |
|------|------|
| **위치** | `local.oplog.rs` 컬렉션 |
| **타입** | Capped Collection (고정 크기) |
| **기본 크기** | 사용 가능한 디스크의 5% (최소 1GB) |
| **저장 내용** | 각 쓰기 작업의 변경 사항 (멱등성 보장) |
| **보존 기간** | 크기가 가득 차면 오래된 항목 삭제 (FIFO) |

**Oplog 복제 흐름**

```mermaid
sequenceDiagram
    participant Client
    participant Primary
    participant Oplog
    participant Sec1 as Secondary 1
    participant Sec2 as Secondary 2

    Client->>Primary: insert({ name: "홍길동" })

    Primary->>Primary: 데이터 저장
    Primary->>Oplog: Oplog에 작업 기록<br/>{ ts: ..., op: "i", ns: "db.users", o: {...} }
    Primary->>Client: ack (Write Concern에 따라)

    par 비동기 복제
        Sec1->>Oplog: Oplog 읽기 (tail)
        Oplog-->>Sec1: 새로운 작업 반환
        Sec1->>Sec1: 작업 재실행
    and
        Sec2->>Oplog: Oplog 읽기 (tail)
        Oplog-->>Sec2: 새로운 작업 반환
        Sec2->>Sec2: 작업 재실행
    end
```

**Oplog 항목 구조**

```javascript
// Oplog 예시
{
    "ts": Timestamp(1706518234, 1),  // 타임스탬프
    "t": NumberLong(2),               // Election term
    "h": NumberLong("1234567890"),   // 작업 해시
    "v": 2,                           // Oplog 버전
    "op": "i",                        // 작업 타입: i=insert, u=update, d=delete
    "ns": "mydb.users",               // 네임스페이스 (db.collection)
    "o": {                            // 작업 내용 (멱등성 보장)
        "_id": ObjectId("..."),
        "name": "홍길동",
        "age": 30
    }
}
```

**Oplog 작업 타입**

| op 값 | 의미 | 설명 |
|-------|------|------|
| **i** | Insert | 새 문서 삽입 |
| **u** | Update | 문서 업데이트 (멱등성 보장) |
| **d** | Delete | 문서 삭제 |
| **c** | Command | DB 명령어 (createCollection 등) |
| **n** | No-op | Heartbeat 용도 |

**Oplog 크기 관리**

```javascript
// Oplog 상태 확인
rs.printReplicationInfo()

// 출력 예시:
// configured oplog size:   990.366MB
// log length start to end: 86400 secs (24 hrs)
// oplog first event time:  Mon Jan 29 2024 09:00:00
// oplog last event time:   Tue Jan 30 2024 09:00:00
// now:                     Tue Jan 30 2024 09:00:00
```

**Oplog 크기 계산 가이드**

```javascript
// 필요한 Oplog 크기 = 시간당 쓰기량 × 복제 지연 허용 시간

// 예시:
// - 시간당 쓰기: 100MB
// - 허용 지연: 48시간 (유지보수 시간)
// 필요 크기 = 100MB × 48 = 4800MB (약 5GB)
```

### 5. Read Preference (읽기 전략)

**Read Preference란?**

애플리케이션이 Replica Set에서 **어디에서 데이터를 읽을지** 결정하는 설정입니다.

**Read Preference 모드**

| 모드 | 읽기 대상 | 사용 시점 | 일관성 |
|------|----------|----------|--------|
| **primary** | Primary만 | 강력한 일관성 필요 (기본값) | 최신 데이터 보장 |
| **primaryPreferred** | Primary 우선, 없으면 Secondary | Primary 선호하지만 가용성도 중요 | 대부분 최신 |
| **secondary** | Secondary만 | 읽기 부하 분산, Analytics | 약간 지연 가능 |
| **secondaryPreferred** | Secondary 우선, 없으면 Primary | 읽기 분산 선호 | 약간 지연 가능 |
| **nearest** | 네트워크 지연 가장 낮은 노드 | 지리적 분산, 최저 지연 | 지연 가능 |

**Read Preference 흐름도**

```mermaid
graph TD
    Client[Client Application]

    Client -->|primary| Primary[Primary Node만]
    Client -->|primaryPreferred| PP{Primary<br/>사용 가능?}
    Client -->|secondary| Secondary[Secondary만]
    Client -->|secondaryPreferred| SP{Secondary<br/>사용 가능?}
    Client -->|nearest| Nearest[가장 가까운 노드]

    PP -->|Yes| Primary
    PP -->|No| Secondary

    SP -->|Yes| Secondary
    SP -->|No| Primary

    style Primary fill:#4DB33D,color:#fff
    style Secondary fill:#69D2E7
    style Nearest fill:#FFA500
```

**mongosh에서 Read Preference 설정**

```javascript
// Primary에서만 읽기 (기본값)
db.users.find().readPref("primary")

// Secondary에서 읽기
db.users.find().readPref("secondary")

// 가장 가까운 노드에서 읽기
db.users.find().readPref("nearest")

// Read Preference 확인
db.getMongo().getReadPref()
```

**Spring Data MongoDB에서 설정**

```java
// application.yml
spring:
  data:
    mongodb:
      uri: mongodb://mongo1:27017,mongo2:27017,mongo3:27017/mydb?replicaSet=rs0&readPreference=secondaryPreferred

// Java 코드
@Bean
public MongoClient mongoClient() {
    ConnectionString connectionString = new ConnectionString(
        "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/mydb?replicaSet=rs0"
    );

    MongoClientSettings settings = MongoClientSettings.builder()
        .applyConnectionString(connectionString)
        .readPreference(ReadPreference.secondaryPreferred())
        .build();

    return MongoClients.create(settings);
}
```

**Read Concern과 Read Preference 조합**

| Read Concern | Read Preference | 일관성 | 성능 | 사용 사례 |
|--------------|-----------------|--------|------|----------|
| **local** | primary | 강한 일관성 | 높음 | 일반적인 읽기 |
| **local** | secondary | 약한 일관성 | 매우 높음 | Analytics, 대시보드 |
| **majority** | primary | 최강 일관성 | 중간 | 금융 거래 조회 |
| **majority** | secondary | 강한 일관성 | 낮음 | 사용 비권장 (지연 큼) |

### 6. Failover 시나리오

**시나리오 1: Primary 장애**

```mermaid
sequenceDiagram
    participant App as Application
    participant P as Primary (mongo1)
    participant S1 as Secondary 1 (mongo2)
    participant S2 as Secondary 2 (mongo3)

    Note over P,S2: 정상 상태
    App->>P: 쓰기/읽기 요청
    P->>S1: Oplog 복제
    P->>S2: Oplog 복제

    Note over P: Primary 장애 발생!
    P--xS1: Heartbeat 없음
    P--xS2: Heartbeat 없음

    Note over S1,S2: 10초 후 Election 시작
    S1->>S2: 투표 요청
    S2->>S1: 투표 승인

    Note over S1: S1이 새 Primary가 됨

    App->>S1: 재연결 및 쓰기 재개
    S1->>S2: Oplog 복제

    Note over P: Primary 복구
    P->>S1: Replica Set 재가입
    Note over P: P는 Secondary로 전환
    S1->>P: Oplog 복제
```

**시나리오 2: Network Partition (Split Brain 방지)**

```mermaid
graph TB
    subgraph "네트워크 A (2개 노드)"
        P[Primary<br/>mongo1]
        S1[Secondary<br/>mongo2]
    end

    subgraph "네트워크 B (1개 노드)"
        S2[Secondary<br/>mongo3]
    end

    P -.X 네트워크 단절 X.-> S2
    S1 -.X 네트워크 단절 X.-> S2

    P -->|Heartbeat OK| S1

    Note1[네트워크 A: 과반수 유지<br/>Primary 계속 동작]
    Note2[네트워크 B: 과반수 없음<br/>읽기만 가능 Read-Only]

    style P fill:#4DB33D,color:#fff
    style S2 fill:#FF6B6B
```

**Failover 타임라인**

| 시간 | 이벤트 | 상태 |
|------|--------|------|
| **T+0s** | Primary 장애 발생 | Secondary들은 아직 인지 못함 |
| **T+10s** | Heartbeat 타임아웃 | Secondary들이 장애 감지 |
| **T+10s** | Election 시작 | 후보 선출 및 투표 진행 |
| **T+12s** | 새 Primary 선출 | 과반수 투표로 결정 |
| **T+12s** | 애플리케이션 재연결 | 자동 재연결 및 쓰기 재개 |

---

## 실습 가이드

### 실습 환경 구성

이 실습에서는 Docker Compose를 사용하여 3-node Replica Set을 구성합니다.

**실습 구조**

```
docker/
└── docker-compose.replica.yml  (이 파일을 생성)

Replica Set 구성:
- mongo1:27017  → Primary (우선순위 2)
- mongo2:27017  → Secondary (우선순위 1)
- mongo3:27017  → Secondary (우선순위 1)
```

### Step 1: docker-compose.replica.yml 생성

파일 위치: `/Users/yu-sun00/Desktop/mongodb/docker/docker-compose.replica.yml`

```yaml
version: '3.8'

services:
  mongo1:
    image: mongo:7.0
    container_name: mongo1
    hostname: mongo1
    command: mongod --replSet rs0 --bind_ip_all --port 27017
    ports:
      - "27017:27017"
    networks:
      - mongo-replica-network
    volumes:
      - mongo1_data:/data/db
    restart: unless-stopped

  mongo2:
    image: mongo:7.0
    container_name: mongo2
    hostname: mongo2
    command: mongod --replSet rs0 --bind_ip_all --port 27017
    ports:
      - "27018:27017"
    networks:
      - mongo-replica-network
    volumes:
      - mongo2_data:/data/db
    restart: unless-stopped

  mongo3:
    image: mongo:7.0
    container_name: mongo3
    hostname: mongo3
    command: mongod --replSet rs0 --bind_ip_all --port 27017
    networks:
      - mongo-replica-network
    volumes:
      - mongo3_data:/data/db
    restart: unless-stopped

networks:
  mongo-replica-network:
    driver: bridge

volumes:
  mongo1_data:
  mongo2_data:
  mongo3_data:
```

**설정 설명**

| 옵션 | 설명 |
|------|------|
| `--replSet rs0` | Replica Set 이름을 "rs0"로 설정 |
| `--bind_ip_all` | 모든 네트워크 인터페이스에서 연결 허용 |
| `hostname` | 각 컨테이너의 호스트명 (Replica Set 설정에 사용) |
| `networks` | 동일 네트워크로 통신 가능하게 설정 |

### Step 2: Replica Set 컨테이너 실행

```bash
# 프로젝트 루트로 이동
cd /Users/yu-sun00/Desktop/mongodb

# Replica Set 컨테이너 시작
docker-compose -f docker/docker-compose.replica.yml up -d

# 컨테이너 상태 확인
docker ps
```

**예상 출력**

```
CONTAINER ID   IMAGE       PORTS                      NAMES
abc123...      mongo:7.0   0.0.0.0:27017->27017/tcp   mongo1
def456...      mongo:7.0   0.0.0.0:27018->27017/tcp   mongo2
ghi789...      mongo:7.0   27017/tcp                  mongo3
```

### Step 3: Replica Set 초기화

```bash
# mongo1 컨테이너에 접속
mongosh mongodb://localhost:27017
```

**Replica Set 초기화 명령어**

```javascript
// Replica Set 설정
rs.initiate({
    _id: "rs0",
    members: [
        { _id: 0, host: "mongo1:27017", priority: 2 },
        { _id: 1, host: "mongo2:27017", priority: 1 },
        { _id: 2, host: "mongo3:27017", priority: 1 }
    ]
})

// 예상 출력:
// { ok: 1 }
```

**초기화 후 프롬프트 변화**

```
rs0:PRIMARY>   // mongo1이 Primary가 됨
```

### Step 4: Replica Set 상태 확인

```javascript
// 상태 확인 (상세)
rs.status()

// 간단한 상태 확인
rs.isMaster()

// 설정 확인
rs.conf()

// Primary 확인
db.isMaster().primary
```

**rs.status() 주요 출력 항목**

```javascript
{
    set: "rs0",
    members: [
        {
            _id: 0,
            name: "mongo1:27017",
            stateStr: "PRIMARY",        // 현재 역할
            health: 1,                   // 1=정상, 0=장애
            uptime: 120,                 // 가동 시간 (초)
            optime: { ts: Timestamp(...), t: 1 },  // 최신 Oplog 타임스탬프
            syncSourceHost: "",          // 복제 소스 (Primary는 빈 값)
        },
        {
            _id: 1,
            name: "mongo2:27017",
            stateStr: "SECONDARY",
            health: 1,
            syncSourceHost: "mongo1:27017"
        },
        {
            _id: 2,
            name: "mongo3:27017",
            stateStr: "SECONDARY",
            health: 1,
            syncSourceHost: "mongo1:27017"
        }
    ],
    ok: 1
}
```

### Step 5: 데이터 복제 테스트

**Primary에서 데이터 삽입**

```javascript
// Primary에 연결 (mongo1)
use testdb

db.users.insertOne({
    name: "홍길동",
    age: 30,
    createdAt: new Date()
})

db.users.insertMany([
    { name: "김철수", age: 25 },
    { name: "이영희", age: 28 }
])

// 데이터 확인
db.users.find()
```

**Secondary에서 데이터 확인**

```bash
# 새 터미널에서 mongo2에 접속
mongosh mongodb://localhost:27018
```

```javascript
// Secondary에서 읽기 활성화 (필수!)
rs.secondaryOk()
// 또는
db.getMongo().setReadPref("secondary")

// 데이터 확인
use testdb
db.users.find()

// Primary와 동일한 데이터가 보여야 함
```

**Secondary에서 쓰기 시도 (실패 예상)**

```javascript
// Secondary에서 쓰기 시도
db.users.insertOne({ name: "박영수" })

// 에러 메시지:
// MongoServerError: not master
```

### Step 6: Failover 테스트

**시나리오: Primary 노드 장애 시뮬레이션**

```bash
# 터미널 1: Primary (mongo1) 중지
docker stop mongo1

# 터미널 2: mongo2에서 상태 확인
mongosh mongodb://localhost:27018
```

```javascript
// Election 진행 확인 (10~12초 소요)
rs.status()

// mongo2 또는 mongo3이 PRIMARY로 승격됨
// 예상 출력:
// {
//     ...
//     members: [
//         { name: "mongo1:27017", stateStr: "(not reachable/healthy)" },
//         { name: "mongo2:27017", stateStr: "PRIMARY" },  // 승격!
//         { name: "mongo3:27017", stateStr: "SECONDARY" }
//     ]
// }
```

**새 Primary에서 쓰기 테스트**

```javascript
// 이제 mongo2가 Primary이므로 쓰기 가능
db.users.insertOne({ name: "자동 Failover 테스트" })

db.users.find()
```

**Primary 복구**

```bash
# mongo1 재시작
docker start mongo1

# 1~2분 후 mongosh에서 확인
mongosh mongodb://localhost:27017
```

```javascript
rs.status()

// mongo1은 SECONDARY로 재가입
// mongo2는 계속 PRIMARY (priority가 낮아도 이미 Primary이므로 유지)
```

**강제로 mongo1을 다시 Primary로 만들기**

```javascript
// mongo2에 접속하여
rs.stepDown()  // Primary를 자발적으로 내려놓음

// 몇 초 후 mongo1이 PRIMARY로 재선출됨 (priority가 2로 더 높음)
```

### Step 7: Oplog 분석

```javascript
// Primary에 접속
use local

// Oplog 크기 확인
db.oplog.rs.stats().maxSize  // 바이트 단위

// 최근 Oplog 항목 조회
db.oplog.rs.find().sort({ $natural: -1 }).limit(5).pretty()

// Oplog 통계 확인
rs.printReplicationInfo()
```

**Oplog 항목 예시**

```javascript
{
    "ts": Timestamp(1706518234, 1),
    "t": NumberLong(2),
    "h": NumberLong("-1234567890123456789"),
    "v": 2,
    "op": "i",
    "ns": "testdb.users",
    "o": {
        "_id": ObjectId("65b8a1b2c3d4e5f678901234"),
        "name": "홍길동",
        "age": 30,
        "createdAt": ISODate("2024-01-29T12:30:34.567Z")
    }
}
```

### Step 8: Read Preference 테스트

**mongosh에서 Read Preference 설정**

```javascript
// Primary에만 접속하는 URI
mongosh "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/testdb?replicaSet=rs0&readPreference=primary"

// Secondary 선호 URI
mongosh "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/testdb?replicaSet=rs0&readPreference=secondaryPreferred"

// 현재 읽기 대상 확인
db.users.find().explain().queryPlanner.namespace
```

**Read Preference 성능 비교**

```javascript
// Primary에서 읽기
db.users.find().readPref("primary").explain("executionStats")

// Secondary에서 읽기
db.users.find().readPref("secondary").explain("executionStats")

// executionTimeMillis 비교
```

### Step 9: Write Concern과 Replica Set

**Write Concern 테스트**

```javascript
// w:1 (Primary만 확인) - 빠름
db.users.insertOne(
    { name: "빠른 쓰기" },
    { writeConcern: { w: 1 } }
)

// w:"majority" (과반수 확인) - 안전
db.users.insertOne(
    { name: "안전한 쓰기" },
    { writeConcern: { w: "majority" } }
)

// w:3 (모든 노드 확인) - 가장 안전
db.users.insertOne(
    { name: "매우 안전한 쓰기" },
    { writeConcern: { w: 3, wtimeout: 5000 } }
)
```

**Write Concern 비교**

| Write Concern | 확인 범위 | 속도 | 안정성 | 사용 시점 |
|---------------|----------|------|--------|----------|
| `w: 1` | Primary만 | 매우 빠름 | 낮음 | 로그, 임시 데이터 |
| `w: "majority"` | 과반수 노드 | 보통 | 높음 | 일반적인 운영 (권장) |
| `w: 3` | 모든 노드 | 느림 | 매우 높음 | 중요 금융 데이터 |

### Step 10: Replica Set 운영 명령어

**멤버 추가**

```javascript
// 4번째 노드 추가
rs.add({ host: "mongo4:27017", priority: 0.5 })
```

**멤버 제거**

```javascript
rs.remove("mongo3:27017")
```

**Priority 변경**

```javascript
cfg = rs.conf()
cfg.members[0].priority = 3  // mongo1의 우선순위를 3으로 변경
rs.reconfig(cfg)
```

**Arbiter 추가**

```javascript
rs.addArb("arbiter:27017")
```

**멤버를 Hidden으로 설정 (Analytics 전용)**

```javascript
cfg = rs.conf()
cfg.members[2].priority = 0
cfg.members[2].hidden = true
rs.reconfig(cfg)
```

---

## 핵심 정리

### Replica Set 핵심 개념

| 개념 | 설명 | 운영 포인트 |
|------|------|------------|
| **Primary** | 모든 쓰기 처리 노드 | 항상 1개만 존재 |
| **Secondary** | 복제 및 읽기 처리 노드 | 최소 1개 이상 (2개 권장) |
| **Election** | Primary 자동 선출 메커니즘 | 평균 12초 소요 |
| **Oplog** | 복제 로그 (Capped Collection) | 크기 관리 중요 (최소 24시간 분량) |
| **Read Preference** | 읽기 노드 선택 전략 | 성능과 일관성 트레이드오프 |
| **Write Concern** | 쓰기 확인 수준 | `majority` 권장 |

### RDB vs MongoDB Replica Set 비교

| 항목 | RDBMS | MongoDB Replica Set |
|------|-------|---------------------|
| **Failover** | 수동 또는 외부 도구 (Keepalived, MHA) | 자동 (내장 Election) |
| **복제 지연** | 동기/비동기 선택 가능 | 비동기 (Write Concern으로 제어) |
| **읽기 분산** | 수동 로드밸런서 설정 | Read Preference로 간단 설정 |
| **최소 노드** | 2개 (Master + Slave) | 3개 (과반수 투표 필요) |
| **Split Brain 방지** | 외부 도구 필요 (VIP, Fencing) | 과반수 메커니즘으로 자동 방지 |

### 운영 베스트 프랙티스

| 항목 | 권장 사항 | 이유 |
|------|-----------|------|
| **노드 수** | 3개 또는 5개 (홀수) | 과반수 투표 메커니즘 |
| **Arbiter** | 가능하면 사용하지 않음 | Full Secondary가 데이터 복제 제공 |
| **Oplog 크기** | 최소 24시간, 권장 48시간 | 유지보수 시간 확보 |
| **Write Concern** | `majority` | 데이터 내구성과 성능 균형 |
| **Read Preference** | 일반: `primary`, 분산: `secondaryPreferred` | 일관성과 성능 트레이드오프 |
| **지리적 분산** | 각 노드를 다른 AZ/Region에 배치 | 재해 복구 (DR) |
| **모니터링** | `rs.status()`, `rs.printReplicationInfo()` | 복제 지연 주기적 확인 |

---

## 확인 문제

### 1. 개념 이해

**Q1. Replica Set의 Election 프로세스를 설명하고, 과반수 투표가 왜 필요한지 설명하세요.**

<details>
<summary>정답 확인</summary>

**Election 프로세스:**

1. **장애 감지**: Secondary들이 10초 동안 Primary의 Heartbeat를 받지 못함
2. **후보 선언**: Priority가 높은 Secondary가 후보로 나섬
3. **투표 요청**: 다른 멤버들에게 투표 요청 (term 번호 포함)
4. **과반수 확인**: (투표 수 / 전체 멤버) > 50%
5. **Primary 승격**: 과반수를 받은 후보가 Primary가 됨

**과반수 투표가 필요한 이유:**

- **Split Brain 방지**: 네트워크 단절 시 여러 Primary가 동시에 존재하는 것을 방지
- 예시: 3-node Replica Set에서 네트워크가 2개 그룹으로 나뉜 경우
  - 그룹 A (2개 노드): 과반수 유지, Primary 계속 동작
  - 그룹 B (1개 노드): 과반수 없음, 읽기만 가능
- **데이터 일관성 보장**: 하나의 Primary만 존재하므로 쓰기 충돌 없음

**3개 이상 홀수 노드가 권장되는 이유:**
- 3-node: 1개 장애 허용 (2/3 과반수)
- 5-node: 2개 장애 허용 (3/5 과반수)
- 짝수 개는 과반수 확보가 어려움 (2-node는 1개 장애 시 과반수 없음)

</details>

**Q2. Oplog의 역할과 크기 관리 전략을 설명하세요. 만약 Oplog가 24시간 분량만 보관한다면 어떤 문제가 발생할 수 있나요?**

<details>
<summary>정답 확인</summary>

**Oplog의 역할:**

1. **복제 로그**: Primary의 모든 변경 사항을 시간순으로 기록
2. **멱등성 보장**: Update를 전체 문서 교체로 변환하여 재실행 시 동일한 결과
3. **Secondary 동기화**: Secondary가 Oplog를 읽어서 데이터 복제
4. **Capped Collection**: 고정 크기, FIFO 방식으로 오래된 항목 삭제

**크기 관리 전략:**

```javascript
// 필요 Oplog 크기 = 시간당 쓰기량 × 허용 지연 시간

// 예시 계산:
// - 시간당 쓰기: 200MB
// - 유지보수 시간: 48시간 (주말 포함)
// 필요 크기 = 200MB × 48 = 9600MB (약 10GB)

// 권장 크기:
// - 최소: 24시간 분량
// - 권장: 48~72시간 분량
// - 대규모: 1주일 분량
```

**24시간만 보관 시 문제:**

1. **Secondary 복구 불가**:
   - Secondary가 24시간 이상 다운되면 Oplog 범위를 벗어남
   - Initial Sync 필요 (전체 데이터 재복사, 수 시간 소요)

2. **유지보수 시간 부족**:
   - 주말에 장애 발생 시 48시간 이상 소요 가능
   - Oplog가 가득 차면 복제 불가

3. **백업 복원 불가**:
   - Point-in-Time Recovery 시 Oplog가 필요
   - 24시간 이전 백업은 Oplog로 복원 불가

**모니터링 명령어:**

```javascript
rs.printReplicationInfo()
// log length start to end: 86400 secs (24 hrs)  // 위험!
// log length start to end: 172800 secs (48 hrs) // 적정
```

</details>

**Q3. Read Preference 모드 중 `secondaryPreferred`와 `nearest`의 차이점을 설명하고, 각각 어떤 상황에 적합한지 설명하세요.**

<details>
<summary>정답 확인</summary>

**`secondaryPreferred` 모드:**

- **동작**: Secondary 우선, Secondary가 없으면 Primary에서 읽기
- **장점**: 읽기 부하를 Secondary로 분산, Primary는 쓰기에 집중
- **단점**: 약간의 복제 지연 발생 가능 (수백 ms ~ 수 초)

**적합한 상황:**
- 대시보드, 통계 조회 (약간의 지연 허용)
- 읽기가 많은 애플리케이션 (읽기 분산 목적)
- Primary 성능 보호 (Primary는 쓰기만)

**`nearest` 모드:**

- **동작**: 네트워크 지연이 가장 낮은 노드 (Primary/Secondary 구분 없음)
- **장점**: 최저 지연으로 빠른 응답
- **단점**: Primary에서 읽을 수 있어 부하 분산 안 됨

**적합한 상황:**
- 지리적으로 분산된 Replica Set (Multi-Region)
- 최저 지연이 중요한 실시간 애플리케이션
- 사용자와 가까운 노드에서 읽기 (예: CDN과 유사)

**비교표:**

| 모드 | Primary 읽기 | Secondary 읽기 | 선택 기준 | 지연 |
|------|-------------|---------------|----------|------|
| `secondaryPreferred` | 마지막 수단 | 우선 | 역할 기반 | 약간 지연 |
| `nearest` | 가능 | 가능 | 네트워크 지연 기반 | 최저 지연 |

**예시 코드:**

```javascript
// secondaryPreferred (읽기 분산)
db.orders.find().readPref("secondaryPreferred")

// nearest (지역 기반, 글로벌 서비스)
db.users.find({ country: "KR" }).readPref("nearest")
```

</details>

### 2. 실습 확인

**Q4. Docker Compose로 3-node Replica Set을 구성하고, 다음을 수행하세요.**

1. Replica Set 초기화 및 Primary/Secondary 역할 확인
2. Primary에 데이터 100개 삽입
3. Secondary에서 데이터 확인 (읽기 활성화 필요)
4. Primary를 중지하고 Failover 발생 확인 (새 Primary 선출)
5. 원래 Primary를 재시작하여 Secondary로 재가입 확인

<details>
<summary>정답 확인</summary>

```bash
# 1. Replica Set 시작
cd /Users/yu-sun00/Desktop/mongodb
docker-compose -f docker/docker-compose.replica.yml up -d

# Primary (mongo1) 접속
mongosh mongodb://localhost:27017
```

```javascript
// Replica Set 초기화
rs.initiate({
    _id: "rs0",
    members: [
        { _id: 0, host: "mongo1:27017", priority: 2 },
        { _id: 1, host: "mongo2:27017", priority: 1 },
        { _id: 2, host: "mongo3:27017", priority: 1 }
    ]
})

// 역할 확인
rs.status().members.forEach(m => {
    print(m.name + " -> " + m.stateStr)
})
// 출력:
// mongo1:27017 -> PRIMARY
// mongo2:27017 -> SECONDARY
// mongo3:27017 -> SECONDARY

// 2. 데이터 100개 삽입
use testdb
for (let i = 1; i <= 100; i++) {
    db.items.insertOne({ id: i, name: `상품-${i}`, price: i * 1000 })
}

db.items.countDocuments()  // 100
```

```bash
# 3. Secondary (mongo2) 접속
mongosh mongodb://localhost:27018
```

```javascript
// Secondary 읽기 활성화
rs.secondaryOk()

use testdb
db.items.countDocuments()  // 100 (복제 확인)
db.items.find().limit(5)
```

```bash
# 4. Primary 중지
docker stop mongo1

# mongo2에서 확인 (10~12초 후)
mongosh mongodb://localhost:27018
```

```javascript
rs.status().members.forEach(m => {
    print(m.name + " -> " + m.stateStr)
})
// 출력:
// mongo1:27017 -> (not reachable/healthy)
// mongo2:27017 -> PRIMARY  // 승격!
// mongo3:27017 -> SECONDARY

// 새 Primary에서 쓰기 테스트
db.items.insertOne({ id: 101, name: "Failover 테스트" })
```

```bash
# 5. mongo1 재시작
docker start mongo1

# 1~2분 후 mongo1 접속
mongosh mongodb://localhost:27017
```

```javascript
rs.status().members.forEach(m => {
    print(m.name + " -> " + m.stateStr)
})
// 출력:
// mongo1:27017 -> SECONDARY  // Secondary로 재가입
// mongo2:27017 -> PRIMARY
// mongo3:27017 -> SECONDARY

// mongo1에서 데이터 확인
rs.secondaryOk()
db.items.countDocuments()  // 101 (Failover 중 삽입된 데이터 포함)
```

</details>

**Q5. Write Concern을 다르게 설정하여 성능 차이를 측정하세요.**

- `w: 1` (Primary만)
- `w: "majority"` (과반수)
- `w: 3` (모든 노드)

<details>
<summary>정답 확인</summary>

```javascript
// Primary 접속
use testdb

// w:1 성능 측정
let start = Date.now()
for (let i = 0; i < 100; i++) {
    db.test_w1.insertOne(
        { value: i },
        { writeConcern: { w: 1 } }
    )
}
let time_w1 = Date.now() - start
print(`w:1 시간: ${time_w1}ms`)

// w:"majority" 성능 측정
start = Date.now()
for (let i = 0; i < 100; i++) {
    db.test_majority.insertOne(
        { value: i },
        { writeConcern: { w: "majority" } }
    )
}
let time_majority = Date.now() - start
print(`w:"majority" 시간: ${time_majority}ms`)

// w:3 성능 측정
start = Date.now()
for (let i = 0; i < 100; i++) {
    db.test_w3.insertOne(
        { value: i },
        { writeConcern: { w: 3, wtimeout: 5000 } }
    )
}
let time_w3 = Date.now() - start
print(`w:3 시간: ${time_w3}ms`)

// 결과 비교
print("\n성능 비교:")
print(`w:1          ${time_w1}ms (기준)`)
print(`w:"majority" ${time_majority}ms (${(time_majority/time_w1*100).toFixed(0)}%)`)
print(`w:3          ${time_w3}ms (${(time_w3/time_w1*100).toFixed(0)}%)`)

// 예상 결과:
// w:1          300ms (기준)
// w:"majority" 450ms (150%)
// w:3          600ms (200%)
```

**결론:**
- `w:1`: 가장 빠르지만 Primary 장애 시 데이터 손실 가능
- `w:"majority"`: 성능과 안정성 균형, 운영 환경 권장
- `w:3`: 가장 안전하지만 느림, 중요 데이터에만 사용

</details>

---

## 다음 단계

다음 챕터에서는 **샤딩 (Sharding)**을 학습합니다.

Replica Set이 고가용성을 제공한다면, 샤딩은 **수평 확장**을 통해 대용량 데이터와 높은 처리량을 지원합니다. 샤딩의 아키텍처, Shard Key 선택 전략, Chunk 분산 메커니즘을 이해하고 Docker로 샤딩 클러스터를 구성합니다.

**다음 챕터 주요 내용:**
- 샤딩 아키텍처 (mongos, Config Server, Shard)
- Shard Key 선택 기준 (카디널리티, 분산, 쿼리 패턴)
- Hashed vs Ranged Sharding
- Chunk 분할 및 Balancer

→ [Chapter 11: 샤딩 기초](../11-sharding/README.md)

---

## 추가 학습 자료

### 공식 문서

- [MongoDB Replication](https://www.mongodb.com/docs/manual/replication/)
- [Replica Set Elections](https://www.mongodb.com/docs/manual/core/replica-set-elections/)
- [Oplog 관리](https://www.mongodb.com/docs/manual/core/replica-set-oplog/)
- [Read Preference](https://www.mongodb.com/docs/manual/core/read-preference/)
- [Write Concern](https://www.mongodb.com/docs/manual/reference/write-concern/)

### 추천 강의

- [MongoDB University - M103: Basic Cluster Administration](https://learn.mongodb.com/courses/m103-basic-cluster-administration)
- [Replica Set 배포 가이드](https://www.mongodb.com/docs/manual/tutorial/deploy-replica-set/)

### 운영 가이드

- [Production Notes](https://www.mongodb.com/docs/manual/administration/production-notes/)
- [Replica Set Maintenance](https://www.mongodb.com/docs/manual/tutorial/perform-maintence-on-replica-set-members/)
- [Change Oplog Size](https://www.mongodb.com/docs/manual/tutorial/change-oplog-size/)

### 모니터링

```javascript
// 복제 지연 확인
rs.printSecondaryReplicationInfo()

// Oplog 상태 확인
rs.printReplicationInfo()

// 멤버 상태 확인
rs.status().members.forEach(m => {
    print(`${m.name}: ${m.stateStr}, health: ${m.health}, lag: ${m.optimeDate}`)
})
```

---

**학습 시간**: 약 5시간
**난이도**: ⭐⭐⭐ (Complex)
**실습 유형**: Shell + Docker

**핵심 실습 파일**:
- Docker 설정: `/Users/yu-sun00/Desktop/mongodb/docker/docker-compose.replica.yml`
