# 11. 샤딩 기초

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다:
- 샤딩 아키텍처와 각 컴포넌트 (mongos, Config Server, Shard)의 역할 이해
- Shard Key 선택 기준 (카디널리티, 쓰기 분산, 쿼리 패턴) 파악
- Hashed Sharding과 Ranged Sharding의 차이점과 장단점 비교
- Chunk 개념과 자동 분할 메커니즘 이해
- Balancer의 동작 원리와 데이터 균형 조정 과정 파악
- Zone Sharding을 통한 지역 기반 데이터 배치 전략 수립
- Docker Compose로 샤딩 클러스터를 구성하고 운영

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요:
> - [Chapter 10: Replica Set 구성 및 운영](../10-replica-set/README.md)
>
> 샤딩의 각 Shard는 Replica Set으로 구성되며, Config Server도 Replica Set입니다. Replica Set 개념을 먼저 이해해야 샤딩 클러스터를 효과적으로 운영할 수 있습니다.

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |

---

## 학습 순서

1. 이 README로 개념 학습
2. Docker Compose로 샤딩 클러스터 환경 구성 (`docker/docker-compose.sharding.yml`)
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고

---

## 핵심 개념

### 1. 샤딩이란?

**RDB 경험자를 위한 비교**

| 개념 | RDBMS | MongoDB Sharding |
|------|-------|------------------|
| **수평 확장 방법** | 파티셔닝 (수동 샤딩) | 자동 샤딩 (Auto-Sharding) |
| **데이터 분산** | 애플리케이션 레벨에서 분산 로직 구현 | 샤딩 클러스터가 자동 분산 |
| **라우팅** | 애플리케이션이 직접 샤드 선택 | mongos가 자동 라우팅 |
| **리밸런싱** | 수동 작업 (DBA) | Balancer가 자동 조정 |
| **조인** | 단일 샤드 내에서만 효율적 | $lookup은 가능하지만 비효율적 |

**샤딩의 핵심 특징**

MongoDB 샤딩은 **데이터를 여러 서버(Shard)에 자동으로 분산**하여 저장하는 수평 확장 솔루션입니다.

| 특징 | 설명 | 장점 |
|------|------|------|
| **수평 확장** | 서버를 추가하여 용량과 처리량 증가 | 무제한 확장 가능 |
| **자동 분산** | Chunk 단위로 데이터 자동 분산 | 운영 부담 감소 |
| **투명한 라우팅** | 애플리케이션은 단일 DB처럼 사용 | 코드 변경 최소화 |
| **고가용성** | 각 Shard가 Replica Set | 장애 허용 |
| **대용량 처리** | TB~PB 급 데이터 저장 가능 | 빅데이터 대응 |

**샤딩이 필요한 경우**

| 상황 | 설명 | 예시 |
|------|------|------|
| **데이터 크기** | 단일 서버 용량 초과 (수백 GB ~ TB) | 로그, 이벤트 데이터 |
| **쓰기 부하** | 단일 Primary의 쓰기 처리량 한계 | IoT 센서 데이터 |
| **읽기 부하** | Replica Set의 읽기 분산으로 부족 | 글로벌 서비스 |
| **지리적 분산** | 지역별 데이터 배치 (낮은 지연) | 멀티 리전 서비스 |

**샤딩 아키텍처 전체 구조**

```mermaid
graph TB
    subgraph "Application Layer"
        App1[Application 1]
        App2[Application 2]
        App3[Application 3]
    end

    subgraph "Routing Layer"
        Mongos1[mongos Router 1<br/>27017]
        Mongos2[mongos Router 2<br/>27017]
    end

    subgraph "Config Servers (Replica Set)"
        CS1[Config Server 1]
        CS2[Config Server 2]
        CS3[Config Server 3]
    end

    subgraph "Shard 1 (Replica Set)"
        S1P[Shard1 Primary]
        S1S1[Shard1 Secondary 1]
        S1S2[Shard1 Secondary 2]
    end

    subgraph "Shard 2 (Replica Set)"
        S2P[Shard2 Primary]
        S2S1[Shard2 Secondary 1]
        S2S2[Shard2 Secondary 2]
    end

    App1 --> Mongos1
    App2 --> Mongos1
    App3 --> Mongos2

    Mongos1 --> CS1
    Mongos2 --> CS1

    Mongos1 --> S1P
    Mongos1 --> S2P
    Mongos2 --> S1P
    Mongos2 --> S2P

    CS1 -.Metadata Sync.-> CS2
    CS2 -.Metadata Sync.-> CS3

    S1P -.Replication.-> S1S1
    S1P -.Replication.-> S1S2

    S2P -.Replication.-> S2S1
    S2P -.Replication.-> S2S2

    style Mongos1 fill:#FFA500,stroke:#FF8C00,color:#fff
    style Mongos2 fill:#FFA500,stroke:#FF8C00,color:#fff
    style CS1 fill:#9370DB,stroke:#8A2BE2,color:#fff
    style CS2 fill:#9370DB,stroke:#8A2BE2,color:#fff
    style CS3 fill:#9370DB,stroke:#8A2BE2,color:#fff
    style S1P fill:#4DB33D,stroke:#3FA037,color:#fff
    style S2P fill:#4DB33D,stroke:#3FA037,color:#fff
    style S1S1 fill:#69D2E7,stroke:#4AAFE4
    style S1S2 fill:#69D2E7,stroke:#4AAFE4
    style S2S1 fill:#69D2E7,stroke:#4AAFE4
    style S2S2 fill:#69D2E7,stroke:#4AAFE4
```

### 2. 샤딩 컴포넌트

#### mongos (Query Router)

**역할**: 클라이언트 요청을 받아 적절한 Shard로 라우팅

| 특성 | 설명 |
|------|------|
| **프로세스 타입** | 라우터 (데이터 저장 안 함) |
| **연결 대상** | Config Server (메타데이터), Shard (실제 데이터) |
| **주요 기능** | 쿼리 라우팅, 결과 병합 (merge) |
| **개수** | 1개 이상 (고가용성을 위해 복수 권장) |
| **클라이언트 접속** | 애플리케이션은 mongos로만 접속 |

**mongos의 쿼리 라우팅**

```mermaid
sequenceDiagram
    participant App as Application
    participant Mongos as mongos Router
    participant Config as Config Server
    participant S1 as Shard 1
    participant S2 as Shard 2

    App->>Mongos: find({ userId: 12345 })

    Mongos->>Config: Shard Key 범위 조회
    Config-->>Mongos: userId:12345는 Shard 1에 있음

    Mongos->>S1: find({ userId: 12345 })
    S1-->>Mongos: 결과 반환

    Mongos-->>App: 결과 반환

    Note over Mongos: Targeted Query<br/>(단일 Shard만 조회)
```

**Broadcast Query vs Targeted Query**

```mermaid
graph LR
    subgraph "Targeted Query (효율적)"
        TQ[Query with Shard Key<br/>find userId: 123]
        TQ --> Shard1[Shard 1만 조회]
    end

    subgraph "Broadcast Query (비효율적)"
        BQ[Query without Shard Key<br/>find name: Hong]
        BQ --> AllS1[Shard 1 조회]
        BQ --> AllS2[Shard 2 조회]
        BQ --> AllS3[Shard 3 조회]
    end

    style Shard1 fill:#4DB33D,color:#fff
    style AllS1 fill:#FF6B6B,color:#fff
    style AllS2 fill:#FF6B6B,color:#fff
    style AllS3 fill:#FF6B6B,color:#fff
```

#### Config Server (Metadata 저장소)

**역할**: 샤딩 클러스터의 메타데이터와 Chunk 분포 정보 저장

| 특성 | 설명 |
|------|------|
| **데이터 타입** | 메타데이터만 저장 (실제 데이터 없음) |
| **저장 내용** | Chunk 범위, Shard 목록, Zone 설정 |
| **구성** | 반드시 Replica Set (CSRS: Config Server Replica Set) |
| **개수** | 3개 권장 (Replica Set) |
| **중요도** | Config Server 장애 시 샤딩 클러스터 전체 정지 |

**Config Server가 저장하는 메타데이터**

```javascript
// config.databases - 데이터베이스 정보
{
    _id: "mydb",
    primary: "shard1",  // Primary Shard (샤딩 안 된 컬렉션 저장)
    partitioned: true
}

// config.collections - 컬렉션 샤딩 정보
{
    _id: "mydb.orders",
    key: { customerId: "hashed" },  // Shard Key
    unique: false,
    dropped: false
}

// config.chunks - Chunk 분포 정보
{
    _id: "mydb.orders-...",
    ns: "mydb.orders",
    min: { customerId: MinKey },
    max: { customerId: 100 },
    shard: "shard1"
}

// config.shards - Shard 목록
{
    _id: "shard1",
    host: "shard1ReplSet/shard1-server1:27017,shard1-server2:27017"
}
```

#### Shard (데이터 저장소)

**역할**: 실제 데이터를 저장하는 Replica Set

| 특성 | 설명 |
|------|------|
| **구성** | 각 Shard는 Replica Set (권장) |
| **데이터 분산** | Chunk 단위로 데이터 분산 저장 |
| **개수** | 최소 2개 이상 (확장 가능) |
| **독립성** | 각 Shard는 독립적으로 동작 |

**Shard 확장 시나리오**

```mermaid
graph TB
    subgraph "초기: 2 Shards"
        S1[Shard 1<br/>50% 데이터]
        S2[Shard 2<br/>50% 데이터]
    end

    subgraph "확장 후: 4 Shards"
        S1N[Shard 1<br/>25% 데이터]
        S2N[Shard 2<br/>25% 데이터]
        S3N[Shard 3<br/>25% 데이터]
        S4N[Shard 4<br/>25% 데이터]
    end

    S1 --> S1N
    S1 --> S3N
    S2 --> S2N
    S2 --> S4N

    Note1[Balancer가 자동으로<br/>Chunk 재분배]

    style S1 fill:#4DB33D,color:#fff
    style S2 fill:#4DB33D,color:#fff
    style S1N fill:#4DB33D,color:#fff
    style S2N fill:#4DB33D,color:#fff
    style S3N fill:#4DB33D,color:#fff
    style S4N fill:#4DB33D,color:#fff
```

### 3. Shard Key 선택

**Shard Key란?**

Shard Key는 데이터를 어떤 Shard에 저장할지 결정하는 **필드 또는 필드 조합**입니다.

**Shard Key의 중요성**

```mermaid
graph TD
    Start[Shard Key 선택]

    Start --> Good{좋은 Shard Key?}

    Good -->|Yes| Balance[균등한 분산]
    Good -->|No| Hotspot[핫스팟 발생]

    Balance --> FastWrite[빠른 쓰기]
    Balance --> ScaleOut[확장 가능]
    Balance --> GoodPerf[좋은 성능]

    Hotspot --> SlowWrite[느린 쓰기]
    Hotspot --> Imbalance[불균형]
    Hotspot --> LimitScale[확장 제한]

    style Good fill:#FFA500
    style Balance fill:#4DB33D,color:#fff
    style Hotspot fill:#FF6B6B,color:#fff
    style GoodPerf fill:#4DB33D,color:#fff
    style LimitScale fill:#FF6B6B,color:#fff
```

**Shard Key 선택 기준**

| 기준 | 설명 | 평가 방법 |
|------|------|----------|
| **카디널리티 (Cardinality)** | Shard Key 값의 고유성 | 높을수록 좋음 (예: userId > status) |
| **쓰기 분산 (Write Distribution)** | 쓰기가 여러 Shard에 고르게 분산 | 단조 증가 키는 나쁨 (예: _id, timestamp) |
| **쿼리 패턴 (Query Pattern)** | 자주 사용하는 쿼리에 Shard Key 포함 | Targeted Query 가능 여부 |
| **변경 불가 (Immutable)** | Shard Key 값은 변경 불가 | 변경 가능한 필드는 피해야 함 |

**좋은 Shard Key vs 나쁜 Shard Key**

```javascript
// 나쁜 Shard Key 예시 1: 단조 증가 (Monotonically Increasing)
{
    _id: ObjectId(...),  // 시간순으로 증가
    timestamp: ISODate(...),
    data: "..."
}
// 문제점: 모든 새 데이터가 마지막 Shard로 몰림 (핫스팟)

// 나쁜 Shard Key 예시 2: 낮은 카디널리티
{
    status: "active",  // 값이 3~5개만 존재 (active, pending, completed...)
    userId: 12345,
    data: "..."
}
// 문제점: 소수의 Chunk만 생성, 분산 불가능

// 좋은 Shard Key 예시 1: 높은 카디널리티 + 랜덤 분산
{
    userId: 12345,  // 고유값 많음, 랜덤 분산
    timestamp: ISODate(...),
    data: "..."
}
// Shard Key: { userId: "hashed" }
// 장점: 쓰기가 모든 Shard에 고르게 분산

// 좋은 Shard Key 예시 2: Compound Key (복합 키)
{
    country: "KR",  // 쿼리에 자주 사용
    userId: 12345,  // 높은 카디널리티
    data: "..."
}
// Shard Key: { country: 1, userId: 1 }
// 장점: country별 쿼리가 Targeted Query로 실행
```

**Shard Key 선택 가이드**

```mermaid
flowchart TD
    Start[Shard Key 선택]

    Start --> Q1{쿼리 패턴<br/>명확한가?}

    Q1 -->|Yes| Q2{특정 필드로<br/>자주 조회?}
    Q1 -->|No| Hash[Hashed Sharding<br/>userId: hashed]

    Q2 -->|Yes| Compound[Compound Key<br/>country + userId]
    Q2 -->|No| Hash

    Compound --> Check1{쓰기 분산<br/>충분한가?}
    Check1 -->|Yes| Good1[채택]
    Check1 -->|No| Adjust[카디널리티 높은<br/>필드 추가]

    Hash --> Check2{쿼리 성능<br/>허용 가능?}
    Check2 -->|Yes| Good2[채택]
    Check2 -->|No| Reconsider[Ranged로 재고려]

    style Good1 fill:#4DB33D,color:#fff
    style Good2 fill:#4DB33D,color:#fff
    style Hash fill:#FFA500,color:#fff
    style Compound fill:#FFA500,color:#fff
```

### 4. Hashed Sharding vs Ranged Sharding

#### Hashed Sharding

**개념**: Shard Key 값을 해시 함수로 변환하여 분산

```mermaid
graph LR
    subgraph "데이터"
        D1[userId: 1001]
        D2[userId: 1002]
        D3[userId: 1003]
        D4[userId: 2001]
        D5[userId: 3001]
    end

    subgraph "해시 함수"
        H1[hash 1001 = A]
        H2[hash 1002 = C]
        H3[hash 1003 = B]
        H4[hash 2001 = C]
        H5[hash 3001 = A]
    end

    subgraph "Shard 분산"
        S1[Shard 1<br/>1001, 3001]
        S2[Shard 2<br/>1003]
        S3[Shard 3<br/>1002, 2001]
    end

    D1 --> H1 --> S1
    D2 --> H2 --> S3
    D3 --> H3 --> S2
    D4 --> H4 --> S3
    D5 --> H5 --> S1

    style S1 fill:#4DB33D,color:#fff
    style S2 fill:#4DB33D,color:#fff
    style S3 fill:#4DB33D,color:#fff
```

**Hashed Sharding 특징**

| 항목 | 설명 |
|------|------|
| **분산 방식** | 해시 함수로 균등 분산 |
| **쓰기 성능** | 매우 좋음 (모든 Shard에 골고루 분산) |
| **범위 쿼리** | 비효율적 (Broadcast Query) |
| **단점** | Shard Key 기반 정렬 불가 |

```javascript
// Hashed Sharding 설정
sh.shardCollection("mydb.orders", { customerId: "hashed" })

// 쓰기 (모든 Shard에 골고루 분산)
db.orders.insertOne({ customerId: 1001, amount: 1000 })  // Shard 1
db.orders.insertOne({ customerId: 1002, amount: 2000 })  // Shard 3
db.orders.insertOne({ customerId: 1003, amount: 3000 })  // Shard 2

// 점 쿼리 (Targeted Query, 효율적)
db.orders.find({ customerId: 1001 })

// 범위 쿼리 (Broadcast Query, 비효율적)
db.orders.find({ customerId: { $gte: 1001, $lte: 1100 } })
// → 모든 Shard를 조회해야 함 (해시 값이 연속되지 않음)
```

#### Ranged Sharding

**개념**: Shard Key 값의 범위로 데이터 분산

```mermaid
graph LR
    subgraph "데이터"
        D1[userId: 1001]
        D2[userId: 1002]
        D3[userId: 1003]
        D4[userId: 2001]
        D5[userId: 3001]
    end

    subgraph "범위 분할"
        R1[1 ~ 1500]
        R2[1501 ~ 2500]
        R3[2501 ~ 4000]
    end

    subgraph "Shard 분산"
        S1[Shard 1<br/>1001-1003]
        S2[Shard 2<br/>2001]
        S3[Shard 3<br/>3001]
    end

    D1 --> R1 --> S1
    D2 --> R1 --> S1
    D3 --> R1 --> S1
    D4 --> R2 --> S2
    D5 --> R3 --> S3

    style S1 fill:#4DB33D,color:#fff
    style S2 fill:#4DB33D,color:#fff
    style S3 fill:#4DB33D,color:#fff
```

**Ranged Sharding 특징**

| 항목 | 설명 |
|------|------|
| **분산 방식** | Shard Key 범위로 분할 |
| **쓰기 성능** | 단조 증가 키는 핫스팟 발생 위험 |
| **범위 쿼리** | 효율적 (Targeted Query 가능) |
| **장점** | Shard Key 기반 정렬 가능 |

```javascript
// Ranged Sharding 설정
sh.shardCollection("mydb.logs", { timestamp: 1 })

// 쓰기 (최근 데이터는 마지막 Shard로 몰림 - 핫스팟!)
db.logs.insertOne({ timestamp: ISODate("2024-01-29T10:00:00Z"), msg: "log1" })
db.logs.insertOne({ timestamp: ISODate("2024-01-29T10:00:01Z"), msg: "log2" })
db.logs.insertOne({ timestamp: ISODate("2024-01-29T10:00:02Z"), msg: "log3" })
// → 모두 마지막 Shard에 저장됨

// 범위 쿼리 (Targeted Query, 효율적)
db.logs.find({
    timestamp: {
        $gte: ISODate("2024-01-29T00:00:00Z"),
        $lt: ISODate("2024-01-30T00:00:00Z")
    }
})
// → 해당 범위의 Shard만 조회

// Compound Key로 핫스팟 해결
sh.shardCollection("mydb.logs", { category: 1, timestamp: 1 })
// category로 먼저 분산 → 핫스팟 완화
```

**Hashed vs Ranged 비교표**

| 항목 | Hashed Sharding | Ranged Sharding |
|------|-----------------|-----------------|
| **쓰기 분산** | 매우 우수 (균등 분산) | 주의 필요 (단조 증가 키는 핫스팟) |
| **범위 쿼리** | 비효율적 (Broadcast) | 효율적 (Targeted) |
| **정렬** | 불가능 | 가능 |
| **Chunk 분할** | 자동 균등 분할 | 데이터 분포에 따라 불균등 가능 |
| **사용 사례** | 균등 분산 우선 (IoT, 로그) | 범위 쿼리 많음 (시계열, 지역별) |

### 5. Chunk (청크)

**Chunk란?**

Chunk는 샤딩의 **데이터 분할 단위**로, Shard Key 범위로 정의됩니다.

**Chunk 구조**

```javascript
// Chunk 예시 (config.chunks 컬렉션)
{
    _id: "mydb.orders-customerId_MinKey",
    ns: "mydb.orders",
    min: { customerId: MinKey },      // Chunk 시작 범위
    max: { customerId: ObjectId("...") },  // Chunk 끝 범위
    shard: "shard1",                  // 저장된 Shard
    history: [
        {
            validAfter: Timestamp(...),
            shard: "shard1"
        }
    ]
}
```

**Chunk 크기와 분할**

| 속성 | 기본값 | 설명 |
|------|--------|------|
| **기본 크기** | 128MB | Chunk 최대 크기 (변경 가능) |
| **자동 분할** | 자동 | Chunk가 128MB 초과 시 자동으로 2개로 분할 |
| **수동 분할** | 가능 | `sh.splitAt()`, `sh.splitFind()` |

**Chunk 분할 과정**

```mermaid
sequenceDiagram
    participant App as Application
    participant Shard as Shard
    participant Config as Config Server

    Note over Shard: Chunk 크기: 120MB

    App->>Shard: 데이터 계속 삽입

    Note over Shard: Chunk 크기: 130MB (임계값 초과!)

    Shard->>Shard: Chunk를 2개로 분할<br/>[MinKey~500], [500~MaxKey]

    Shard->>Config: Chunk 분할 정보 업데이트
    Config-->>Shard: 확인

    Note over Config,Shard: Balancer가 나중에<br/>Chunk 이동 고려
```

**Chunk 분할 예시**

```javascript
// 초기 상태: 1개 Chunk
// Chunk 1: [MinKey, MaxKey] → Shard 1

// 데이터 삽입 후 자동 분할
// Chunk 1: [MinKey, 500]    → Shard 1
// Chunk 2: [500, MaxKey]     → Shard 1 (아직 이동 안 됨)

// Balancer가 Chunk 이동 (균형 조정)
// Chunk 1: [MinKey, 500]    → Shard 1
// Chunk 2: [500, MaxKey]     → Shard 2 (이동됨)

// 계속 성장하면 추가 분할
// Chunk 1: [MinKey, 250]    → Shard 1
// Chunk 2: [250, 500]        → Shard 1
// Chunk 3: [500, 750]        → Shard 2
// Chunk 4: [750, MaxKey]     → Shard 2
```

**Jumbo Chunk (점보 청크)**

**문제점**: 분할 불가능한 거대 Chunk

```javascript
// 나쁜 Shard Key 예시: 낮은 카디널리티
{ country: "KR" }  // Shard Key

// "KR" 값의 문서가 1억 개 → 1개 Chunk에 모두 저장
// Chunk 크기: 10GB (분할 불가능 - 같은 Shard Key 값)
// → Jumbo Chunk 발생!

// Jumbo Chunk 확인
sh.status()
// chunks:
//   shard1  1
//     { "country": "KR" } -->> { "country": "US" }  on: shard1  Timestamp(...) jumbo
```

**Jumbo Chunk 해결 방법**

| 방법 | 설명 |
|------|------|
| **Shard Key 재설계** | 카디널리티 높은 필드 추가 (country + userId) |
| **수동 분할** | `sh.splitAt()` 사용 (가능한 경우) |
| **refineCollectionShardKey** | Shard Key에 필드 추가 (MongoDB 4.4+) |

### 6. Balancer (밸런서)

**Balancer란?**

Balancer는 Shard 간 Chunk를 **자동으로 이동하여 데이터를 균등하게 분배**하는 백그라운드 프로세스입니다.

**Balancer 동작 원리**

```mermaid
graph TB
    subgraph "밸런싱 전"
        S1B[Shard 1<br/>10 Chunks<br/>불균형!]
        S2B[Shard 2<br/>2 Chunks]
    end

    Balancer[Balancer<br/>Chunk 이동 결정]

    subgraph "밸런싱 후"
        S1A[Shard 1<br/>6 Chunks<br/>균형]
        S2A[Shard 2<br/>6 Chunks<br/>균형]
    end

    S1B --> Balancer
    S2B --> Balancer
    Balancer --> S1A
    Balancer --> S2A

    Note1[4 Chunks 이동<br/>Shard 1 → Shard 2]

    style S1B fill:#FF6B6B,color:#fff
    style S2B fill:#FFA500,color:#fff
    style Balancer fill:#9370DB,color:#fff
    style S1A fill:#4DB33D,color:#fff
    style S2A fill:#4DB33D,color:#fff
```

**Balancer 동작 조건**

| 조건 | 설명 |
|------|------|
| **불균형 감지** | Shard 간 Chunk 개수 차이가 임계값 초과 |
| **마이그레이션 윈도우** | 설정된 시간대에만 동작 (기본: 항상 활성화) |
| **Chunk 크기** | Jumbo Chunk는 이동 불가 |
| **동시 마이그레이션** | 최대 동시 이동 개수 제한 (성능 보호) |

**Chunk 개수 차이 임계값**

| 총 Chunk 수 | 임계값 (차이) |
|-------------|---------------|
| < 20        | 2 |
| 20 ~ 79     | 4 |
| 80+         | 8 |

```javascript
// 예시:
// Shard 1: 10 Chunks
// Shard 2: 2 Chunks
// 차이: 8개 (총 12 Chunks → 임계값 2)
// → Balancer가 4 Chunks를 Shard 1에서 Shard 2로 이동
```

**Balancer 마이그레이션 과정**

```mermaid
sequenceDiagram
    participant Balancer
    participant Shard1 as Shard 1 (Source)
    participant Shard2 as Shard 2 (Destination)
    participant Config as Config Server

    Balancer->>Config: 불균형 확인
    Config-->>Balancer: Shard 1 → Shard 2로<br/>Chunk A 이동 필요

    Balancer->>Shard2: Chunk A 복사 시작
    Shard1-->>Shard2: 데이터 복사 (백그라운드)

    Note over Shard1,Shard2: 복사 중에도<br/>읽기/쓰기 계속 가능

    Shard2-->>Balancer: 복사 완료

    Balancer->>Shard1: 짧은 잠금 후 삭제
    Balancer->>Config: Chunk A 위치 업데이트<br/>Shard 1 → Shard 2

    Config-->>Balancer: 완료
```

**Balancer 운영 명령어**

```javascript
// Balancer 상태 확인
sh.getBalancerState()  // true or false

// Balancer 중지 (유지보수 시)
sh.stopBalancer()

// Balancer 시작
sh.startBalancer()

// 현재 마이그레이션 진행 상황
sh.isBalancerRunning()

// Balancer 설정 확인
use config
db.settings.find({ _id: "balancer" })

// Balancer 윈도우 설정 (특정 시간대만 동작)
db.settings.updateOne(
    { _id: "balancer" },
    {
        $set: {
            activeWindow: {
                start: "23:00",  // 오후 11시
                stop: "06:00"    // 오전 6시
            }
        }
    },
    { upsert: true }
)
```

### 7. Zone Sharding (지역 기반 샤딩)

**Zone Sharding이란?**

특정 Shard Key 범위를 특정 Shard(Zone)에 **고정 배치**하는 기능입니다.

**사용 사례**

| 사례 | 설명 |
|------|------|
| **지리적 데이터 지역성** | 한국 데이터는 한국 리전 Shard에 저장 |
| **핫/콜드 데이터 분리** | 최신 데이터는 SSD Shard, 오래된 데이터는 HDD Shard |
| **규정 준수** | EU 사용자 데이터는 EU 내 서버에만 저장 (GDPR) |

**Zone Sharding 아키텍처**

```mermaid
graph TB
    subgraph "Zone: Korea (SSD)"
        SK1[Shard KR-1]
        SK2[Shard KR-2]
    end

    subgraph "Zone: US (SSD)"
        SU1[Shard US-1]
        SU2[Shard US-2]
    end

    subgraph "Zone: Archive (HDD)"
        SA1[Shard Archive-1]
    end

    Data1[country: KR<br/>데이터] --> SK1
    Data2[country: US<br/>데이터] --> SU1
    Data3[year: 2020<br/>오래된 데이터] --> SA1

    style SK1 fill:#4DB33D,color:#fff
    style SK2 fill:#4DB33D,color:#fff
    style SU1 fill:#69D2E7
    style SU2 fill:#69D2E7
    style SA1 fill:#FFA500,color:#fff
```

**Zone Sharding 설정 예시**

```javascript
// 1. Shard에 Zone 태그 추가
sh.addShardTag("shard1", "KR")
sh.addShardTag("shard2", "US")

// 2. Shard Key 범위를 Zone에 할당
sh.addTagRange(
    "mydb.users",                     // 컬렉션
    { country: "KR", userId: MinKey }, // 범위 시작
    { country: "KR", userId: MaxKey }, // 범위 끝
    "KR"                              // Zone 태그
)

sh.addTagRange(
    "mydb.users",
    { country: "US", userId: MinKey },
    { country: "US", userId: MaxKey },
    "US"
)

// 3. Zone 설정 확인
sh.status()

// 결과:
// zones:
//   KR { "country": "KR", "userId": MinKey } -->> { "country": "KR", "userId": MaxKey }
//   US { "country": "US", "userId": MinKey } -->> { "country": "US", "userId": MaxKey }
```

---

## 실습 가이드

### 실습 환경 구성

이 실습에서는 Docker Compose를 사용하여 샤딩 클러스터를 구성합니다.

**실습 구조**

```
docker/
└── docker-compose.sharding.yml

샤딩 클러스터 구성:
- Config Server Replica Set (3 nodes)
  - config-server1:27017
  - config-server2:27017
  - config-server3:27017

- Shard 1 Replica Set (2 nodes)
  - shard1-server1:27017
  - shard1-server2:27017

- Shard 2 Replica Set (2 nodes)
  - shard2-server1:27017
  - shard2-server2:27017

- mongos Router
  - mongos:27017 (클라이언트 접속 포트)
```

**아키텍처 다이어그램**

```mermaid
graph TB
    subgraph "Client"
        App[mongosh Client]
    end

    subgraph "Router"
        Mongos[mongos:27017]
    end

    subgraph "Config Servers (configReplSet)"
        CS1[config-server1]
        CS2[config-server2]
        CS3[config-server3]
    end

    subgraph "Shard 1 (shard1ReplSet)"
        S1P[shard1-server1<br/>Primary]
        S1S[shard1-server2<br/>Secondary]
    end

    subgraph "Shard 2 (shard2ReplSet)"
        S2P[shard2-server1<br/>Primary]
        S2S[shard2-server2<br/>Secondary]
    end

    App --> Mongos
    Mongos --> CS1
    Mongos --> S1P
    Mongos --> S2P

    CS1 -.Replication.-> CS2
    CS2 -.Replication.-> CS3

    S1P -.Replication.-> S1S
    S2P -.Replication.-> S2S

    style Mongos fill:#FFA500,color:#fff
    style CS1 fill:#9370DB,color:#fff
    style CS2 fill:#9370DB,color:#fff
    style CS3 fill:#9370DB,color:#fff
    style S1P fill:#4DB33D,color:#fff
    style S2P fill:#4DB33D,color:#fff
```

### Step 1: 샤딩 클러스터 실행

```bash
# 프로젝트 루트로 이동
cd /Users/yu-sun00/Desktop/mongodb

# 샤딩 클러스터 시작
docker-compose -f docker/docker-compose.sharding.yml up -d

# 컨테이너 상태 확인 (9개 컨테이너)
docker ps

# 예상 출력:
# - 3개 Config Server (config-server1~3)
# - 2개 Shard 1 (shard1-server1~2)
# - 2개 Shard 2 (shard2-server1~2)
# - 1개 mongos Router
```

### Step 2: Config Server Replica Set 초기화

```bash
# config-server1 접속
docker exec -it config-server1 mongosh --port 27017
```

```javascript
// Config Server Replica Set 초기화
rs.initiate({
    _id: "configReplSet",
    configsvr: true,
    members: [
        { _id: 0, host: "config-server1:27017" },
        { _id: 1, host: "config-server2:27017" },
        { _id: 2, host: "config-server3:27017" }
    ]
})

// 상태 확인
rs.status()

// 프롬프트가 변경됨: configReplSet:PRIMARY>
```

### Step 3: Shard Replica Set 초기화

**Shard 1 초기화**

```bash
# 새 터미널에서 shard1-server1 접속
docker exec -it shard1-server1 mongosh --port 27017
```

```javascript
// Shard 1 Replica Set 초기화
rs.initiate({
    _id: "shard1ReplSet",
    members: [
        { _id: 0, host: "shard1-server1:27017" },
        { _id: 1, host: "shard1-server2:27017" }
    ]
})

// 상태 확인
rs.status()

// 프롬프트: shard1ReplSet:PRIMARY>
```

**Shard 2 초기화**

```bash
# 새 터미널에서 shard2-server1 접속
docker exec -it shard2-server1 mongosh --port 27017
```

```javascript
// Shard 2 Replica Set 초기화
rs.initiate({
    _id: "shard2ReplSet",
    members: [
        { _id: 0, host: "shard2-server1:27017" },
        { _id: 1, host: "shard2-server2:27017" }
    ]
})

// 상태 확인
rs.status()
```

### Step 4: mongos에 Shard 추가

```bash
# mongos 접속
docker exec -it mongos-router mongosh --port 27017
```

```javascript
// Shard 1 추가
sh.addShard("shard1ReplSet/shard1-server1:27017,shard1-server2:27017")

// 예상 출력:
// {
//   shardAdded: 'shard1ReplSet',
//   ok: 1
// }

// Shard 2 추가
sh.addShard("shard2ReplSet/shard2-server1:27017,shard2-server2:27017")

// Shard 목록 확인
sh.status()

// 출력 예시:
// shards:
//   shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   shard2ReplSet/shard2-server1:27017,shard2-server2:27017
```

### Step 5: 데이터베이스 샤딩 활성화

```javascript
// mongos에 접속된 상태에서

// 데이터베이스 샤딩 활성화
sh.enableSharding("testdb")

// 확인
sh.status()

// 출력:
// databases:
//   testdb
//     primary: shard1ReplSet  (샤딩 안 된 컬렉션은 여기 저장)
//     partitioned: true
```

### Step 6: Hashed Sharding 실습

**컬렉션 샤딩 설정**

```javascript
// users 컬렉션을 userId 필드로 Hashed Sharding
sh.shardCollection("testdb.users", { userId: "hashed" })

// 확인
sh.status()

// 출력:
// testdb.users
//   shard key: { "userId": "hashed" }
//   chunks:
//     shard1ReplSet  1
//     shard2ReplSet  1
```

**대량 데이터 삽입**

```javascript
use testdb

// 10,000개 데이터 삽입
for (let i = 1; i <= 10000; i++) {
    db.users.insertOne({
        userId: i,
        name: `User-${i}`,
        email: `user${i}@test.com`,
        createdAt: new Date()
    })
}

// 데이터 확인
db.users.countDocuments()  // 10000
```

**Shard 분산 확인**

```javascript
// Chunk 분포 확인
sh.status()

// 출력 예시:
// testdb.users
//   chunks:
//     shard1ReplSet  4  (약 5000개 문서)
//     shard2ReplSet  4  (약 5000개 문서)

// 각 Shard의 문서 개수 확인
db.users.getShardDistribution()

// 출력 예시:
// Shard shard1ReplSet at shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   data: 0.5MB   docs: 4987   chunks: 4
// Shard shard2ReplSet at shard2ReplSet/shard2-server1:27017,shard2-server2:27017
//   data: 0.5MB   docs: 5013   chunks: 4
//
// Totals
//   data: 1MB     docs: 10000  chunks: 8
```

**Targeted Query vs Broadcast Query**

```javascript
// Targeted Query (Shard Key 사용, 효율적)
db.users.find({ userId: 5000 }).explain("executionStats")

// 출력 확인:
// - shards: 1개 Shard만 조회
// - nReturned: 1
// - totalDocsExamined: 1

// Broadcast Query (Shard Key 없음, 비효율적)
db.users.find({ name: "User-5000" }).explain("executionStats")

// 출력 확인:
// - shards: 2개 Shard 모두 조회
// - 각 Shard에서 전체 문서 스캔
```

### Step 7: Ranged Sharding 실습

**컬렉션 샤딩 설정 (Compound Key)**

```javascript
// orders 컬렉션을 country + timestamp로 Ranged Sharding
sh.shardCollection("testdb.orders", { country: 1, timestamp: 1 })

// 확인
sh.status()
```

**데이터 삽입**

```javascript
// 국가별 데이터 삽입
const countries = ["KR", "US", "JP", "CN", "EU"]

for (let i = 1; i <= 5000; i++) {
    const country = countries[i % countries.length]
    db.orders.insertOne({
        orderId: i,
        country: country,
        customerId: Math.floor(Math.random() * 1000),
        amount: Math.floor(Math.random() * 100000),
        timestamp: new Date(Date.now() - Math.random() * 86400000 * 30)  // 최근 30일
    })
}

db.orders.countDocuments()  // 5000
```

**범위 쿼리 성능 확인**

```javascript
// 국가별 범위 쿼리 (Targeted Query)
db.orders.find({
    country: "KR",
    timestamp: {
        $gte: new Date("2024-01-01"),
        $lt: new Date("2024-02-01")
    }
}).explain("executionStats")

// 출력:
// - 특정 Shard만 조회 (Targeted Query)
// - 효율적인 범위 스캔

// Shard 분산 확인
db.orders.getShardDistribution()
```

### Step 8: Zone Sharding 실습

**Zone 설정**

```javascript
// Shard에 Zone 태그 추가
sh.addShardTag("shard1ReplSet", "ASIA")
sh.addShardTag("shard2ReplSet", "AMERICAS")

// Zone 범위 설정
sh.addTagRange(
    "testdb.orders",
    { country: "KR", timestamp: MinKey },
    { country: "KR", timestamp: MaxKey },
    "ASIA"
)

sh.addTagRange(
    "testdb.orders",
    { country: "JP", timestamp: MinKey },
    { country: "JP", timestamp: MaxKey },
    "ASIA"
)

sh.addTagRange(
    "testdb.orders",
    { country: "US", timestamp: MinKey },
    { country: "US", timestamp: MaxKey },
    "AMERICAS"
)

// Zone 확인
sh.status()

// 출력:
// shard1ReplSet
//   tags: [ "ASIA" ]
// shard2ReplSet
//   tags: [ "AMERICAS" ]
//
// testdb.orders
//   tag ranges:
//     ASIA { "country": "KR", "timestamp": MinKey } -->> { "country": "KR", "timestamp": MaxKey }
//     ASIA { "country": "JP", "timestamp": MinKey } -->> { "country": "JP", "timestamp": MaxKey }
//     AMERICAS { "country": "US", "timestamp": MinKey } -->> { "country": "US", "timestamp": MaxKey }
```

**Balancer가 Zone에 따라 Chunk 이동**

```javascript
// 잠시 대기 (Balancer가 Chunk 이동)
// 1~2분 후 확인

sh.status()

// KR, JP 데이터는 shard1 (ASIA)로 이동
// US 데이터는 shard2 (AMERICAS)로 이동

// 실시간 마이그레이션 확인
sh.isBalancerRunning()
```

### Step 9: Balancer 관리

**Balancer 제어**

```javascript
// Balancer 상태 확인
sh.getBalancerState()  // true

// Balancer 중지 (유지보수 시)
sh.stopBalancer()

// 중지 확인
sh.getBalancerState()  // false

// 다시 시작
sh.startBalancer()

// 현재 진행 중인 마이그레이션 확인
sh.isBalancerRunning()
```

**Balancer 윈도우 설정 (야간에만 동작)**

```javascript
use config

db.settings.updateOne(
    { _id: "balancer" },
    {
        $set: {
            activeWindow: {
                start: "22:00",  // 오후 10시
                stop: "06:00"    // 오전 6시
            }
        }
    },
    { upsert: true }
)

// 설정 확인
db.settings.find({ _id: "balancer" })
```

### Step 10: 성능 분석

**쿼리 실행 계획 분석**

```javascript
use testdb

// Hashed Sharding: 점 쿼리
db.users.find({ userId: 1234 }).explain("executionStats")

// 확인 포인트:
// - winningPlan.stage: "SINGLE_SHARD" (Targeted Query)
// - nReturned: 1
// - totalDocsExamined: 1

// Hashed Sharding: 범위 쿼리
db.users.find({ userId: { $gte: 1000, $lte: 2000 } }).explain("executionStats")

// 확인 포인트:
// - shards: 모든 Shard 조회 (Broadcast Query)
// - 성능 저하

// Ranged Sharding: 범위 쿼리
db.orders.find({
    country: "KR",
    timestamp: { $gte: new Date("2024-01-01") }
}).explain("executionStats")

// 확인 포인트:
// - winningPlan.stage: "SINGLE_SHARD" (Targeted Query)
// - 효율적인 범위 스캔
```

**Shard별 통계**

```javascript
// 전체 샤딩 상태
sh.status()

// 컬렉션별 분산 확인
db.users.getShardDistribution()
db.orders.getShardDistribution()

// Config Server에서 Chunk 정보 조회
use config
db.chunks.find({ ns: "testdb.users" }).count()
db.chunks.find({ ns: "testdb.orders" }).count()
```

---

## 핵심 정리

### 샤딩 핵심 개념

| 개념 | 설명 | 운영 포인트 |
|------|------|------------|
| **mongos** | 쿼리 라우터 | 애플리케이션은 mongos로만 접속 |
| **Config Server** | 메타데이터 저장소 | 반드시 Replica Set (3개 권장) |
| **Shard** | 실제 데이터 저장소 | 각 Shard는 Replica Set 권장 |
| **Shard Key** | 데이터 분산 기준 | 선택이 가장 중요 (변경 불가) |
| **Chunk** | 데이터 분할 단위 | 기본 128MB, 자동 분할 |
| **Balancer** | 자동 균형 조정 | 야간에만 동작하도록 설정 권장 |

### Shard Key 선택 체크리스트

| 기준 | 좋은 예 | 나쁜 예 |
|------|---------|---------|
| **카디널리티** | userId (고유값 많음) | status (3~5개 값) |
| **쓰기 분산** | userId (랜덤) | _id (단조 증가) |
| **쿼리 패턴** | 자주 쿼리하는 필드 | 쿼리에 없는 필드 |
| **변경 가능성** | userId (불변) | status (자주 변경) |

### Hashed vs Ranged 선택 가이드

| 상황 | 추천 | Shard Key 예시 |
|------|------|----------------|
| **균등 분산 우선** | Hashed | { userId: "hashed" } |
| **범위 쿼리 많음** | Ranged | { timestamp: 1 } |
| **지역별 분산** | Ranged + Zone | { country: 1, userId: 1 } |
| **핫스팟 회피** | Hashed 또는 Compound | { category: 1, timestamp: 1 } |

### 운영 베스트 프랙티스

| 항목 | 권장 사항 | 이유 |
|------|-----------|------|
| **Shard Key** | 신중히 선택 (변경 불가) | 잘못된 선택 시 성능 저하 |
| **Config Server** | 3-node Replica Set | 고가용성 필수 |
| **각 Shard** | 3-node Replica Set | 데이터 내구성 |
| **mongos** | 2개 이상 배포 | 라우터 장애 대비 |
| **Balancer** | 야간 윈도우 설정 | 운영 시간 성능 보호 |
| **Chunk 크기** | 기본값 유지 (128MB) | 특별한 이유 없이 변경 금지 |
| **Jumbo Chunk** | Shard Key 재설계 | 카디널리티 높은 필드 사용 |

---

## 확인 문제

### 1. 개념 이해

**Q1. 샤딩 클러스터의 3가지 주요 컴포넌트 (mongos, Config Server, Shard)의 역할과 각각의 권장 구성을 설명하세요.**

<details>
<summary>정답 확인</summary>

**1. mongos (Query Router)**

**역할:**
- 클라이언트 요청을 받아 적절한 Shard로 라우팅
- Config Server에서 메타데이터 조회
- 여러 Shard의 결과를 병합 (merge)하여 클라이언트에 반환
- 데이터를 저장하지 않음 (라우터 역할만)

**권장 구성:**
- 최소 2개 이상 배포 (고가용성)
- 애플리케이션 서버와 같은 위치 배치 (네트워크 지연 최소화)
- 로드밸런서 뒤에 여러 mongos 배치

**2. Config Server**

**역할:**
- 샤딩 클러스터의 메타데이터 저장
  - Chunk 범위와 Shard 매핑
  - Shard 목록
  - Zone 설정
- mongos가 라우팅할 때 참조하는 정보 제공

**권장 구성:**
- **반드시** Replica Set (CSRS: Config Server Replica Set)
- 3-node Replica Set (고가용성)
- Config Server 장애 시 샤딩 클러스터 전체 정지하므로 중요도 매우 높음

**3. Shard**

**역할:**
- 실제 데이터 저장
- Chunk 단위로 데이터 분산 저장
- 각 Shard는 독립적으로 동작

**권장 구성:**
- 각 Shard는 Replica Set으로 구성 (데이터 내구성)
- 3-node Replica Set (Primary 1개 + Secondary 2개)
- 최소 2개 Shard 이상 (수평 확장 가능)

</details>

**Q2. Hashed Sharding과 Ranged Sharding의 차이점을 설명하고, 각각 어떤 상황에 적합한지 예시와 함께 설명하세요.**

<details>
<summary>정답 확인</summary>

**Hashed Sharding**

**개념:**
- Shard Key 값을 해시 함수로 변환하여 균등 분산
- 연속된 값도 서로 다른 Shard에 분산됨

**장점:**
- 쓰기가 모든 Shard에 균등하게 분산 (핫스팟 없음)
- 자동으로 균형 잡힌 Chunk 생성

**단점:**
- 범위 쿼리가 비효율적 (모든 Shard 조회 필요)
- Shard Key 기반 정렬 불가능

**적합한 상황:**
- 균등한 쓰기 분산이 중요한 경우
- 점 쿼리가 주된 패턴 (범위 쿼리 적음)

**예시:**
```javascript
// Hashed Sharding
sh.shardCollection("mydb.logs", { userId: "hashed" })

// 적합한 쿼리
db.logs.find({ userId: 12345 })  // Targeted Query, 효율적

// 비효율적인 쿼리
db.logs.find({ userId: { $gte: 1000, $lte: 2000 } })  // Broadcast Query
```

**사용 사례:**
- IoT 센서 데이터 (센서 ID로 분산)
- 사용자 활동 로그 (userId로 분산)
- 균등 분산이 중요한 대용량 데이터

---

**Ranged Sharding**

**개념:**
- Shard Key 값의 범위로 Chunk 분할
- 연속된 값은 동일 Shard에 저장됨

**장점:**
- 범위 쿼리가 효율적 (특정 Shard만 조회)
- Shard Key 기반 정렬 가능

**단점:**
- 단조 증가 키는 핫스팟 발생 위험 (_id, timestamp)
- Chunk 크기가 불균등할 수 있음

**적합한 상황:**
- 범위 쿼리가 자주 발생
- 시계열 데이터 + Compound Key 사용
- 지역별 데이터 분산

**예시:**
```javascript
// Ranged Sharding (Compound Key로 핫스팟 회피)
sh.shardCollection("mydb.orders", { country: 1, timestamp: 1 })

// 효율적인 쿼리
db.orders.find({
    country: "KR",
    timestamp: { $gte: ISODate("2024-01-01"), $lt: ISODate("2024-02-01") }
})  // Targeted Query, 특정 Shard만 조회

// 범위 쿼리 효율적
db.orders.find({ country: "KR" }).sort({ timestamp: -1 })
```

**사용 사례:**
- 지역별 주문 데이터 (country + timestamp)
- 시계열 로그 (category + timestamp)
- Zone Sharding (지역별 데이터 배치)

---

**비교표**

| 항목 | Hashed | Ranged |
|------|--------|--------|
| **쓰기 분산** | 매우 우수 | 주의 필요 |
| **범위 쿼리** | 비효율적 | 효율적 |
| **핫스팟** | 없음 | 단조 증가 키는 발생 |
| **사용 사례** | 균등 분산 우선 | 범위 쿼리 많음 |

</details>

**Q3. Shard Key 선택 시 고려해야 할 3가지 주요 기준 (카디널리티, 쓰기 분산, 쿼리 패턴)을 설명하고, 각각 나쁜 예시와 좋은 예시를 제시하세요.**

<details>
<summary>정답 확인</summary>

**1. 카디널리티 (Cardinality)**

**정의:** Shard Key 값의 고유성 (서로 다른 값의 개수)

**중요성:**
- 카디널리티가 낮으면 Chunk 개수가 제한됨
- Shard 개수보다 적은 카디널리티는 일부 Shard 미사용

**나쁜 예시:**
```javascript
// status: 3~5개 값만 존재 (active, pending, completed, failed)
{ status: "active" }

// 문제점:
// - 최대 5개 Chunk만 생성 가능
// - Shard가 10개여도 5개만 사용됨
// - Jumbo Chunk 발생 위험 (같은 status 값이 수억 개)
```

**좋은 예시:**
```javascript
// userId: 수백만~수억 개 고유값
{ userId: 12345 }

// 장점:
// - Chunk 무한정 분할 가능
// - 모든 Shard 활용 가능
```

---

**2. 쓰기 분산 (Write Distribution)**

**정의:** 쓰기 작업이 여러 Shard에 고르게 분산되는지 여부

**중요성:**
- 단조 증가 키는 모든 쓰기가 마지막 Shard로 몰림 (핫스팟)
- 핫스팟은 성능 저하와 불균형 초래

**나쁜 예시:**
```javascript
// _id (ObjectId): 시간순으로 단조 증가
{ _id: ObjectId("...") }

// timestamp: 현재 시간 (단조 증가)
{ timestamp: ISODate("2024-01-29T10:00:00Z") }

// 문제점:
// - 새 데이터는 항상 마지막 Chunk에 삽입
// - 마지막 Shard에만 쓰기 부하 집중
// - 나머지 Shard는 유휴 상태
```

**좋은 예시:**
```javascript
// Hashed Sharding으로 해결
{ userId: "hashed" }

// Compound Key로 해결
{ category: 1, timestamp: 1 }
// category로 먼저 분산 → timestamp의 단조 증가 문제 완화

// 장점:
// - 쓰기가 모든 Shard에 고르게 분산
// - 모든 Shard의 리소스 활용
```

---

**3. 쿼리 패턴 (Query Pattern)**

**정의:** 자주 실행하는 쿼리에 Shard Key가 포함되어 있는지 여부

**중요성:**
- Shard Key가 쿼리에 포함되면 Targeted Query (효율적)
- Shard Key가 없으면 Broadcast Query (비효율적, 모든 Shard 조회)

**나쁜 예시:**
```javascript
// Shard Key: { userId: "hashed" }

// 자주 사용하는 쿼리: email로 조회
db.users.find({ email: "test@example.com" })

// 문제점:
// - Shard Key (userId)가 쿼리에 없음
// - 모든 Shard를 조회해야 함 (Broadcast Query)
// - 인덱스가 있어도 모든 Shard에서 스캔
```

**좋은 예시:**
```javascript
// Shard Key: { country: 1, userId: 1 }

// 자주 사용하는 쿼리: country별 조회
db.users.find({ country: "KR" })

// 자주 사용하는 쿼리: country + userId 조회
db.users.find({ country: "KR", userId: 12345 })

// 장점:
// - Shard Key가 쿼리에 포함됨
// - 특정 Shard만 조회 (Targeted Query)
// - 빠른 응답 시간
```

---

**종합 평가 체크리스트**

| 기준 | 나쁜 예 | 좋은 예 |
|------|---------|---------|
| **카디널리티** | status (3~5개) | userId (수백만 개) |
| **쓰기 분산** | _id, timestamp (단조 증가) | userId (hashed), category+timestamp |
| **쿼리 패턴** | 쿼리에 없는 필드 | 자주 쿼리하는 필드 |

**실전 Shard Key 선택 과정:**

```javascript
// 1. 쿼리 패턴 분석
// - 80% 쿼리: country별 조회
// - 20% 쿼리: userId별 조회

// 2. 후보 선택
// Option A: { country: 1 }  → 카디널리티 낮음 (200개국)
// Option B: { userId: "hashed" }  → 쿼리 패턴 불일치
// Option C: { country: 1, userId: 1 }  → 최적!

// 3. 최종 선택
sh.shardCollection("mydb.users", { country: 1, userId: 1 })

// 결과:
// - 카디널리티: 매우 높음 (country × userId)
// - 쓰기 분산: country로 분산
// - 쿼리 패턴: country 쿼리 Targeted Query
```

</details>

### 2. 실습 확인

**Q4. Docker Compose로 샤딩 클러스터를 구성하고 다음을 수행하세요.**

1. Config Server, Shard 1, Shard 2 Replica Set 초기화
2. mongos에 Shard 추가
3. testdb 데이터베이스에 샤딩 활성화
4. users 컬렉션을 userId로 Hashed Sharding 설정
5. 10,000개 데이터 삽입 후 Shard 분산 확인

<details>
<summary>정답 확인</summary>

```bash
# 1. 샤딩 클러스터 시작
cd /Users/yu-sun00/Desktop/mongodb
docker-compose -f docker/docker-compose.sharding.yml up -d

# Config Server 초기화
docker exec -it config-server1 mongosh --port 27017
```

```javascript
// Config Server Replica Set 초기화
rs.initiate({
    _id: "configReplSet",
    configsvr: true,
    members: [
        { _id: 0, host: "config-server1:27017" },
        { _id: 1, host: "config-server2:27017" },
        { _id: 2, host: "config-server3:27017" }
    ]
})

exit
```

```bash
# Shard 1 초기화
docker exec -it shard1-server1 mongosh --port 27017
```

```javascript
rs.initiate({
    _id: "shard1ReplSet",
    members: [
        { _id: 0, host: "shard1-server1:27017" },
        { _id: 1, host: "shard1-server2:27017" }
    ]
})

exit
```

```bash
# Shard 2 초기화
docker exec -it shard2-server1 mongosh --port 27017
```

```javascript
rs.initiate({
    _id: "shard2ReplSet",
    members: [
        { _id: 0, host: "shard2-server1:27017" },
        { _id: 1, host: "shard2-server2:27017" }
    ]
})

exit
```

```bash
# mongos 접속
docker exec -it mongos-router mongosh --port 27017
```

```javascript
// 2. Shard 추가
sh.addShard("shard1ReplSet/shard1-server1:27017,shard1-server2:27017")
sh.addShard("shard2ReplSet/shard2-server1:27017,shard2-server2:27017")

// 확인
sh.status()

// 3. 데이터베이스 샤딩 활성화
sh.enableSharding("testdb")

// 4. 컬렉션 Hashed Sharding 설정
sh.shardCollection("testdb.users", { userId: "hashed" })

// 5. 데이터 삽입
use testdb

for (let i = 1; i <= 10000; i++) {
    db.users.insertOne({
        userId: i,
        name: `User-${i}`,
        email: `user${i}@test.com`,
        age: 20 + (i % 50),
        createdAt: new Date()
    })
}

// 데이터 개수 확인
db.users.countDocuments()  // 10000

// Shard 분산 확인
db.users.getShardDistribution()

// 출력 예시:
// Shard shard1ReplSet at shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   data: 0.5MB   docs: 4987   chunks: 4
// Shard shard2ReplSet at shard2ReplSet/shard2-server1:27017,shard2-server2:27017
//   data: 0.5MB   docs: 5013   chunks: 4

// Chunk 분포 확인
sh.status()

// 쿼리 성능 확인 (Targeted Query)
db.users.find({ userId: 5000 }).explain("executionStats")

// - shards: 1개 Shard만 조회 (Targeted Query)
// - nReturned: 1
// - totalDocsExamined: 1
```

</details>

**Q5. Zone Sharding을 사용하여 KR 데이터는 shard1에, US 데이터는 shard2에 배치하세요.**

1. Shard에 Zone 태그 추가
2. orders 컬렉션을 country + timestamp로 Ranged Sharding 설정
3. KR, US Zone 범위 설정
4. 데이터 삽입 후 Zone별 분산 확인

<details>
<summary>정답 확인</summary>

```javascript
// mongos 접속 상태에서

// 1. Zone 태그 추가
sh.addShardTag("shard1ReplSet", "ASIA")
sh.addShardTag("shard2ReplSet", "AMERICAS")

// 2. 컬렉션 Ranged Sharding 설정
sh.shardCollection("testdb.orders", { country: 1, timestamp: 1 })

// 3. Zone 범위 설정
sh.addTagRange(
    "testdb.orders",
    { country: "KR", timestamp: MinKey },
    { country: "KR", timestamp: MaxKey },
    "ASIA"
)

sh.addTagRange(
    "testdb.orders",
    { country: "US", timestamp: MinKey },
    { country: "US", timestamp: MaxKey },
    "AMERICAS"
)

// Zone 확인
sh.status()

// 4. 데이터 삽입
use testdb

// KR 데이터 삽입
for (let i = 1; i <= 1000; i++) {
    db.orders.insertOne({
        orderId: `KR-${i}`,
        country: "KR",
        amount: Math.floor(Math.random() * 100000),
        timestamp: new Date(Date.now() - Math.random() * 86400000 * 30)
    })
}

// US 데이터 삽입
for (let i = 1; i <= 1000; i++) {
    db.orders.insertOne({
        orderId: `US-${i}`,
        country: "US",
        amount: Math.floor(Math.random() * 100000),
        timestamp: new Date(Date.now() - Math.random() * 86400000 * 30)
    })
}

// 1~2분 대기 (Balancer가 Zone에 따라 Chunk 이동)

// Zone별 분산 확인
sh.status()

// 출력:
// shard1ReplSet (ASIA): KR 데이터 Chunk
// shard2ReplSet (AMERICAS): US 데이터 Chunk

// 각 Shard의 데이터 확인
db.orders.getShardDistribution()

// KR 쿼리 (shard1만 조회)
db.orders.find({ country: "KR" }).explain("executionStats")

// US 쿼리 (shard2만 조회)
db.orders.find({ country: "US" }).explain("executionStats")
```

</details>

---

## 다음 단계

다음 챕터에서는 **모니터링과 성능 튜닝**을 학습합니다.

샤딩 클러스터를 효과적으로 운영하려면 지속적인 모니터링과 성능 분석이 필수입니다. explain(), Profiler, serverStatus() 등을 사용하여 쿼리 성능을 분석하고, 인덱스를 최적화하며, 샤딩 클러스터의 건강 상태를 확인하는 방법을 배웁니다.

**다음 챕터 주요 내용:**
- explain() 상세 분석 (queryPlanner, executionStats)
- Profiler로 Slow Query 분석
- serverStatus()와 모니터링 메트릭
- 인덱스 최적화 전략
- 샤딩 클러스터 모니터링

→ [Chapter 12: 모니터링과 성능 튜닝](../12-monitoring/README.md)

---

## 추가 학습 자료

### 공식 문서

- [MongoDB Sharding](https://www.mongodb.com/docs/manual/sharding/)
- [Shard Keys](https://www.mongodb.com/docs/manual/core/sharding-shard-key/)
- [Hashed Sharding](https://www.mongodb.com/docs/manual/core/hashed-sharding/)
- [Ranged Sharding](https://www.mongodb.com/docs/manual/core/ranged-sharding/)
- [Zones](https://www.mongodb.com/docs/manual/core/zone-sharding/)
- [Balancer](https://www.mongodb.com/docs/manual/core/sharding-balancer-administration/)

### 추천 강의

- [MongoDB University - M103: Basic Cluster Administration](https://learn.mongodb.com/courses/m103-basic-cluster-administration)
- [MongoDB Sharding 배포 가이드](https://www.mongodb.com/docs/manual/tutorial/deploy-shard-cluster/)

### 운영 가이드

- [Shard Key 선택 가이드](https://www.mongodb.com/docs/manual/core/sharding-choose-a-shard-key/)
- [Chunk Migration](https://www.mongodb.com/docs/manual/core/sharding-chunk-migration/)
- [Jumbo Chunks 해결](https://www.mongodb.com/docs/manual/tutorial/manage-sharded-cluster-balancer/#clear-jumbo-flag)

### 성능 최적화

- [Sharding 성능 고려사항](https://www.mongodb.com/docs/manual/core/sharding-balancer-administration/#balancing-performance-considerations)
- [Targeted vs Broadcast Queries](https://www.mongodb.com/docs/manual/core/sharded-cluster-query-router/)

### 모니터링

```javascript
// 샤딩 클러스터 전체 상태
sh.status()

// Chunk 분포 확인
use config
db.chunks.aggregate([
    { $group: { _id: "$shard", count: { $sum: 1 } } }
])

// Balancer 진행 상황
sh.isBalancerRunning()

// 마이그레이션 로그
use config
db.changelog.find({ what: "moveChunk.commit" }).sort({ time: -1 }).limit(10)
```

---

**학습 시간**: 약 5시간
**난이도**: ⭐⭐⭐ (Complex)
**실습 유형**: Shell + Docker

**핵심 실습 파일**:
- Docker 설정: `/Users/yu-sun00/Desktop/mongodb/docker/docker-compose.sharding.yml`
