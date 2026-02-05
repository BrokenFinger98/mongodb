# 12. 모니터링과 성능 튜닝

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- explain()의 세 가지 모드(queryPlanner, executionStats, allPlansExecution)를 활용하여 쿼리 실행 계획을 분석할 수 있습니다.
- Profiler를 활성화하여 Slow Query를 로깅하고 분석할 수 있습니다.
- serverStatus() 명령으로 서버 상태 메트릭을 수집하고 해석할 수 있습니다.
- mongostat과 mongotop을 사용하여 실시간 성능을 모니터링할 수 있습니다.
- Spring Boot 애플리케이션에서 MongoDB 커넥션 풀을 적절히 설정할 수 있습니다.
- 불필요한 인덱스를 식별하고 제거하며, 커버링 인덱스를 활용하여 성능을 최적화할 수 있습니다.
- MongoDB Atlas의 모니터링 기능을 이해하고 활용할 수 있습니다.

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 10: Replica Set 구성 및 운영](../10-replica-set/README.md)
> - [Chapter 11: 샤딩 기초](../11-sharding/README.md)

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 예시 코드 | `examples/mongosh/` | 완성된 참고용 코드 |
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |
| Spring 실습 | `src/.../practice/chapter12/` | TDD skeleton (직접 구현) |
| Spring 테스트 | `src/.../practice/chapter12/MonitoringPracticeTest.java` | 통과시켜야 할 테스트 |
| Spring 정답 | `src/.../practice/chapter12/MonitoringSolution.java` | 정답 코드 |

---

## 학습 순서

1. 이 README로 개념 학습
2. `examples/mongosh/` 예시 코드 실행해보기
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고
5. (선택) Spring 실습: `src/.../practice/chapter12/` 테스트 통과시키기

---

## RDB 경험자를 위한 비교

MongoDB의 모니터링과 성능 튜닝은 RDB의 개념과 매우 유사합니다.

| 기능 | RDB | MongoDB | 차이점 |
|------|-----|---------|--------|
| 실행 계획 | EXPLAIN | explain() | 유사한 분석 방법 |
| Slow Query | Slow Query Log | Profiler | MongoDB는 레벨별 설정 가능 |
| 서버 상태 | SHOW STATUS | serverStatus() | JSON 형식으로 반환 |
| 실시간 모니터링 | mytop, innotop | mongostat, mongotop | 유사한 도구 |
| 커넥션 풀 | HikariCP, C3P0 | MongoDB Driver Pool | 드라이버 내장 |
| 인덱스 최적화 | 인덱스 힌트, 재구성 | hint(), 커버링 인덱스 | 유사한 개념 |

**핵심 차이점**

- MongoDB는 문서 기반이므로 중첩 필드와 배열 쿼리 분석이 추가됨
- Profiler는 데이터베이스별로 설정 가능
- Replica Set과 Sharding 환경에서는 추가 메트릭 필요

---

## 핵심 개념

### 1. explain() - 쿼리 실행 계획 분석

explain()은 쿼리가 어떻게 실행되는지 분석하는 가장 중요한 도구입니다.

**세 가지 모드**

```mermaid
graph TD
    Query[Query 실행]
    Query --> Mode{explain 모드}

    Mode --> QP[queryPlanner<br/>실행 계획만]
    Mode --> ES[executionStats<br/>실행 계획 + 통계]
    Mode --> AP[allPlansExecution<br/>모든 후보 계획]

    QP --> QP1[인덱스 선택 이유<br/>스테이지 구조]
    ES --> ES1[실행 시간<br/>검사한 문서 수]
    AP --> AP1[모든 후보 비교<br/>최적 계획 선택 과정]

    style Query fill:#e3f2fd
    style QP fill:#e8f5e9
    style ES fill:#fff9c4
    style AP fill:#ffebee
```

**기본 문법**

```javascript
// 1. queryPlanner (기본) - 실행 계획만
db.orders.find({ status: "completed" }).explain()

// 2. executionStats - 실행 계획 + 실행 통계 (권장)
db.orders.find({ status: "completed" }).explain("executionStats")

// 3. allPlansExecution - 모든 후보 계획 실행
db.orders.find({ status: "completed" }).explain("allPlansExecution")
```

**주요 분석 포인트**

```javascript
// executionStats 예시
{
  "queryPlanner": {
    "winningPlan": {
      "stage": "FETCH",
      "inputStage": {
        "stage": "IXSCAN",                    // 인덱스 스캔 (좋음)
        "keyPattern": { "status": 1 },
        "indexName": "status_1"
      }
    }
  },
  "executionStats": {
    "executionSuccess": true,
    "nReturned": 150,                         // 반환된 문서 수
    "executionTimeMillis": 5,                 // 실행 시간 (ms)
    "totalKeysExamined": 150,                 // 검사한 인덱스 키 수
    "totalDocsExamined": 150,                 // 검사한 문서 수
    "executionStages": { /* ... */ }
  }
}
```

**Stage 유형**

| Stage | 의미 | 성능 평가 |
|-------|------|----------|
| `IXSCAN` | Index Scan (인덱스 사용) | 좋음 |
| `FETCH` | 인덱스로 찾은 문서 가져오기 | 보통 |
| `COLLSCAN` | Collection Scan (전체 스캔) | 나쁨 |
| `SORT` | 메모리에서 정렬 | 나쁨 (인덱스 정렬 권장) |
| `SORT_KEY_GENERATOR` | 정렬 키 생성 | 보통 |
| `PROJECTION_COVERED` | 커버링 인덱스 (문서 읽기 없음) | 매우 좋음 |

**효율성 지표 계산**

```javascript
// 좋은 쿼리: Selectivity가 높음
// Selectivity = nReturned / totalDocsExamined

// 예시 1: 효율적인 쿼리
{
  "nReturned": 100,
  "totalDocsExamined": 100         // 100% 효율 (1.0)
}

// 예시 2: 비효율적인 쿼리
{
  "nReturned": 10,
  "totalDocsExamined": 10000       // 0.1% 효율 (0.001)
}
```

**실전 예시: COLLSCAN → IXSCAN 최적화**

```javascript
// 1. 인덱스 없이 실행 (느림)
db.orders.find({ status: "completed", totalAmount: { $gte: 50000 } })
  .explain("executionStats")

// 결과:
// {
//   "executionStats": {
//     "nReturned": 50,
//     "executionTimeMillis": 450,
//     "totalKeysExamined": 0,
//     "totalDocsExamined": 10000,
//     "executionStages": {
//       "stage": "COLLSCAN"           // 전체 스캔 (나쁨)
//     }
//   }
// }

// 2. 인덱스 생성
db.orders.createIndex({ status: 1, totalAmount: 1 })

// 3. 인덱스 적용 후 실행 (빠름)
db.orders.find({ status: "completed", totalAmount: { $gte: 50000 } })
  .explain("executionStats")

// 결과:
// {
//   "executionStats": {
//     "nReturned": 50,
//     "executionTimeMillis": 5,      // 450ms → 5ms (90배 개선)
//     "totalKeysExamined": 50,
//     "totalDocsExamined": 50,       // 10000 → 50 (200배 감소)
//     "executionStages": {
//       "stage": "FETCH",
//       "inputStage": {
//         "stage": "IXSCAN"            // 인덱스 스캔 (좋음)
//       }
//     }
//   }
// }
```

**Aggregation Pipeline explain()**

```javascript
// Aggregation도 explain 가능
db.orders.explain("executionStats").aggregate([
  { $match: { status: "completed" } },
  { $group: { _id: "$customerId", total: { $sum: "$totalAmount" } }},
  { $sort: { total: -1 } },
  { $limit: 10 }
])

// 각 스테이지별 실행 통계 확인 가능
```

---

### 2. Profiler - Slow Query 로깅 및 분석

Profiler는 느린 쿼리를 자동으로 기록하는 기능입니다.

**Profiler 레벨**

```javascript
// 레벨 확인
db.getProfilingStatus()

// 레벨 설정
// 0: 프로파일링 비활성화 (기본값)
// 1: slowms 이상의 쿼리만 기록 (권장)
// 2: 모든 쿼리 기록 (개발 환경에만 사용)
```

**Profiler 활성화**

```javascript
// 100ms 이상 쿼리만 기록
db.setProfilingLevel(1, { slowms: 100 })

// 50ms 이상 쿼리 기록 + 샘플링 (50% 확률)
db.setProfilingLevel(1, { slowms: 50, sampleRate: 0.5 })

// 모든 쿼리 기록 (운영 환경 비권장)
db.setProfilingLevel(2)

// 프로파일링 비활성화
db.setProfilingLevel(0)
```

**Profiling 데이터 구조**

```mermaid
graph LR
    Query[느린 쿼리 발생] --> Profiler[Profiler]
    Profiler --> Collection[system.profile<br/>컬렉션]
    Collection --> Doc1[쿼리 1<br/>실행 시간: 350ms]
    Collection --> Doc2[쿼리 2<br/>실행 시간: 520ms]
    Collection --> Doc3[쿼리 3<br/>실행 시간: 180ms]

    style Query fill:#ffebee
    style Profiler fill:#fff9c4
    style Collection fill:#e3f2fd
    style Doc1 fill:#ffcdd2
    style Doc2 fill:#ef9a9a
    style Doc3 fill:#ffcdd2
```

**Slow Query 조회 및 분석**

```javascript
// 1. 최근 5개 느린 쿼리 조회
db.system.profile.find()
  .sort({ ts: -1 })
  .limit(5)
  .pretty()

// 2. 실행 시간 200ms 이상 쿼리만 조회
db.system.profile.find({
  millis: { $gte: 200 }
})
  .sort({ millis: -1 })
  .limit(10)

// 3. 특정 컬렉션의 느린 쿼리
db.system.profile.find({
  ns: "mydb.orders",
  millis: { $gte: 100 }
})
  .sort({ ts: -1 })

// 4. COLLSCAN을 사용한 쿼리 찾기
db.system.profile.find({
  "execStats.stage": "COLLSCAN"
})
```

**Profiler 결과 필드**

```javascript
// system.profile 문서 예시
{
  "op": "query",                             // 작업 유형 (query, insert, update, delete)
  "ns": "mydb.orders",                       // 네임스페이스 (db.collection)
  "command": {
    "find": "orders",
    "filter": { "status": "completed" },
    "sort": { "orderDate": -1 }
  },
  "keysExamined": 1000,                      // 검사한 인덱스 키 수
  "docsExamined": 1000,                      // 검사한 문서 수
  "nreturned": 10,                           // 반환된 문서 수
  "millis": 350,                             // 실행 시간 (ms)
  "planSummary": "COLLSCAN",                 // 실행 계획 요약
  "ts": ISODate("2024-02-04T10:30:00Z"),    // 실행 시각
  "client": "127.0.0.1:54321",               // 클라이언트 IP
  "user": "admin"                            // 사용자
}
```

**Profiler 데이터 분석 쿼리**

```javascript
// 가장 느린 쿼리 Top 10
db.system.profile.aggregate([
  { $match: { op: "query" } },
  { $sort: { millis: -1 } },
  { $limit: 10 },
  {
    $project: {
      ns: 1,
      millis: 1,
      docsExamined: 1,
      nreturned: 1,
      planSummary: 1,
      ts: 1
    }
  }
])

// 컬렉션별 평균 쿼리 시간
db.system.profile.aggregate([
  { $match: { op: "query" } },
  {
    $group: {
      _id: "$ns",
      avgMillis: { $avg: "$millis" },
      maxMillis: { $max: "$millis" },
      queryCount: { $sum: 1 }
    }
  },
  { $sort: { avgMillis: -1 } }
])

// COLLSCAN 사용 빈도
db.system.profile.aggregate([
  {
    $group: {
      _id: "$planSummary",
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } }
])
```

**Profiler 크기 관리**

```javascript
// system.profile 크기 확인
db.system.profile.stats().size

// Capped Collection 크기 변경 (재생성 필요)
db.setProfilingLevel(0)
db.system.profile.drop()
db.createCollection("system.profile", { capped: true, size: 10485760 })  // 10MB
db.setProfilingLevel(1, { slowms: 100 })
```

---

### 3. serverStatus() - 서버 상태 메트릭

serverStatus()는 MongoDB 서버의 전반적인 상태를 확인하는 명령입니다.

**기본 사용법**

```javascript
// 전체 서버 상태
db.serverStatus()

// 특정 섹션만 조회
db.serverStatus({ repl: 1, metrics: 1 })
```

**주요 메트릭 섹션**

```mermaid
graph TD
    Status[serverStatus]
    Status --> Conn[connections<br/>커넥션 수]
    Status --> Ops[opcounters<br/>작업 카운터]
    Status --> Mem[mem<br/>메모리 사용량]
    Status --> Lock[locks<br/>락 통계]
    Status --> Net[network<br/>네트워크 트래픽]
    Status --> Repl[repl<br/>복제 상태]

    Conn --> Conn1[current: 활성 커넥션<br/>available: 사용 가능]
    Ops --> Ops1[insert/query/update<br/>delete 카운트]
    Mem --> Mem1[resident: 물리 메모리<br/>virtual: 가상 메모리]

    style Status fill:#e3f2fd
    style Conn fill:#e8f5e9
    style Ops fill:#fff9c4
    style Mem fill:#ffebee
    style Lock fill:#f3e5f5
    style Net fill:#e1bee7
    style Repl fill:#ffccbc
```

**주요 필드 해석**

```javascript
// 1. 커넥션 상태
db.serverStatus().connections
// {
//   "current": 52,         // 현재 활성 커넥션 수
//   "available": 51148,    // 사용 가능한 커넥션 수
//   "totalCreated": 1203   // 누적 생성된 커넥션 수
// }
// 분석: current가 지속적으로 높으면 커넥션 풀 조정 필요

// 2. 작업 카운터
db.serverStatus().opcounters
// {
//   "insert": 125403,
//   "query": 987654,
//   "update": 54321,
//   "delete": 12345,
//   "getmore": 45678,
//   "command": 234567
// }
// 분석: 시간 경과에 따른 증가율로 TPS 계산 가능

// 3. 메모리 사용량
db.serverStatus().mem
// {
//   "bits": 64,
//   "resident": 2048,      // 물리 메모리 사용량 (MB)
//   "virtual": 4096,       // 가상 메모리 사용량 (MB)
//   "supported": true
// }
// 분석: resident가 RAM 크기에 근접하면 성능 저하

// 4. WiredTiger 캐시
db.serverStatus().wiredTiger.cache
// {
//   "bytes currently in the cache": 1073741824,     // 현재 캐시 크기
//   "maximum bytes configured": 2147483648,         // 최대 캐시 크기
//   "pages evicted by application threads": 1234,   // 캐시 퇴출 횟수
//   "pages read into cache": 98765,
//   "pages written from cache": 54321
// }
// 분석: 캐시 퇴출이 빈번하면 캐시 크기 증가 필요

// 5. 네트워크 트래픽
db.serverStatus().network
// {
//   "bytesIn": 123456789,
//   "bytesOut": 987654321,
//   "numRequests": 567890
// }

// 6. Replica Set 상태 (Replica Set 환경)
db.serverStatus().repl
// {
//   "setName": "rs0",
//   "ismaster": true,
//   "secondary": false,
//   "hosts": ["mongo1:27017", "mongo2:27017", "mongo3:27017"],
//   "primary": "mongo1:27017"
// }
```

**성능 모니터링 스크립트**

```javascript
// 1초마다 주요 메트릭 출력
while (true) {
    var status = db.serverStatus();
    var conn = status.connections;
    var ops = status.opcounters;
    var mem = status.mem;

    print("===== " + new Date() + " =====");
    print("Connections: " + conn.current + " / " + conn.available);
    print("Operations: Q=" + ops.query + " I=" + ops.insert + " U=" + ops.update);
    print("Memory: Resident=" + mem.resident + "MB, Virtual=" + mem.virtual + "MB");
    print("");

    sleep(1000);
}
```

---

### 4. mongostat / mongotop - 실시간 모니터링 도구

mongostat과 mongotop은 서버 상태를 실시간으로 모니터링하는 CLI 도구입니다.

**mongostat - 전체 서버 통계**

```bash
# 기본 사용법 (1초마다 갱신)
mongostat --uri="mongodb://localhost:27017"

# 5초마다 갱신
mongostat --uri="mongodb://localhost:27017" 5

# 특정 행 수만큼만 출력
mongostat --uri="mongodb://localhost:27017" --rowcount=20

# JSON 형식으로 출력
mongostat --uri="mongodb://localhost:27017" --json
```

**mongostat 출력 필드**

```
insert  query  update  delete  getmore  command  dirty  used  flushes  vsize   res  qrw  arw  net_in  net_out  conn     time
   150    980      54      12      456      234   3.2%  45%        0  4.0G  2.0G  0|0  1|0    5m     150m    52   10:30:05
```

| 필드 | 설명 | 주의사항 |
|------|------|----------|
| `insert` | 초당 INSERT 작업 수 | 급증 시 쓰기 병목 가능성 |
| `query` | 초당 QUERY 작업 수 | 읽기 부하 확인 |
| `update` | 초당 UPDATE 작업 수 | 쓰기 부하 확인 |
| `dirty` | WiredTiger 캐시의 더티 페이지 비율 | 80% 이상 시 쓰기 지연 |
| `used` | WiredTiger 캐시 사용률 | 100% 근접 시 캐시 부족 |
| `res` | 물리 메모리 사용량 (Resident) | RAM 크기와 비교 |
| `qrw` | 읽기/쓰기 대기 큐 | 대기 발생 시 병목 |
| `arw` | 활성 읽기/쓰기 클라이언트 | 처리 중인 작업 수 |
| `conn` | 현재 커넥션 수 | 제한값과 비교 |

**mongotop - 컬렉션별 시간 소비**

```bash
# 기본 사용법 (컬렉션별 읽기/쓰기 시간)
mongotop --uri="mongodb://localhost:27017"

# 5초마다 갱신
mongotop --uri="mongodb://localhost:27017" 5

# 특정 컬렉션만 출력
mongotop --uri="mongodb://localhost:27017" --locks
```

**mongotop 출력 예시**

```
                    ns    total    read    write
    mydb.orders      1250ms   850ms    400ms
    mydb.products     450ms   350ms    100ms
    mydb.customers    320ms   280ms     40ms
```

| 필드 | 설명 |
|------|------|
| `ns` | 네임스페이스 (db.collection) |
| `total` | 총 소비 시간 |
| `read` | 읽기 작업 소비 시간 |
| `write` | 쓰기 작업 소비 시간 |

**분석**: total이 높은 컬렉션은 인덱스 최적화 대상

---

### 5. Connection Pool - Spring Boot 설정

Spring Boot에서 MongoDB 커넥션 풀을 최적화하는 방법입니다.

**기본 설정 (application.yml)**

```yaml
spring:
  data:
    mongodb:
      uri: mongodb://localhost:27017/mydb
      # 또는 개별 설정
      host: localhost
      port: 27017
      database: mydb
      username: admin
      password: secret
      authentication-database: admin
```

**커넥션 풀 세부 설정**

```yaml
spring:
  data:
    mongodb:
      uri: mongodb://localhost:27017/mydb?maxPoolSize=100&minPoolSize=10&maxIdleTimeMS=60000&waitQueueTimeoutMS=5000
```

**URI 파라미터 설명**

```mermaid
graph TD
    Pool[Connection Pool]
    Pool --> Max[maxPoolSize<br/>최대 커넥션 수]
    Pool --> Min[minPoolSize<br/>최소 커넥션 수]
    Pool --> Idle[maxIdleTimeMS<br/>유휴 시간 제한]
    Pool --> Wait[waitQueueTimeoutMS<br/>대기 시간 초과]

    Max --> Max1[기본값: 100<br/>권장: 트래픽에 따라 조정]
    Min --> Min1[기본값: 0<br/>권장: 10-20]
    Idle --> Idle1[기본값: 0<br/>권장: 60000ms = 1분]
    Wait --> Wait1[기본값: 120000ms<br/>권장: 5000ms = 5초]

    style Pool fill:#e3f2fd
    style Max fill:#e8f5e9
    style Min fill:#fff9c4
    style Idle fill:#ffebee
    style Wait fill:#f3e5f5
```

| 파라미터 | 설명 | 기본값 | 권장값 |
|----------|------|--------|--------|
| `maxPoolSize` | 최대 커넥션 수 | 100 | 트래픽에 따라 조정 (50-200) |
| `minPoolSize` | 최소 커넥션 수 | 0 | 10-20 (초기 연결 유지) |
| `maxIdleTimeMS` | 유휴 커넥션 유지 시간 | 0 (무제한) | 60000 (1분) |
| `waitQueueTimeoutMS` | 커넥션 대기 시간 초과 | 120000 (2분) | 5000 (5초) |
| `connectTimeoutMS` | 연결 시간 초과 | 10000 (10초) | 5000 (5초) |
| `socketTimeoutMS` | 소켓 읽기 시간 초과 | 0 (무제한) | 30000 (30초) |

**권장 설정 (운영 환경)**

```yaml
spring:
  data:
    mongodb:
      uri: mongodb://localhost:27017/mydb?maxPoolSize=100&minPoolSize=20&maxIdleTimeMS=60000&waitQueueTimeoutMS=5000&connectTimeoutMS=5000&socketTimeoutMS=30000&retryWrites=true&retryReads=true

      # 인덱스 자동 생성 비활성화 (운영 환경 권장)
      auto-index-creation: false
```

**Java Config로 설정**

```java
@Configuration
public class MongoConfig {

    @Bean
    public MongoClient mongoClient() {
        ConnectionString connectionString = new ConnectionString(
            "mongodb://localhost:27017/mydb"
        );

        MongoClientSettings settings = MongoClientSettings.builder()
            .applyConnectionString(connectionString)
            .applyToConnectionPoolSettings(builder -> builder
                .maxSize(100)                           // 최대 커넥션 수
                .minSize(20)                            // 최소 커넥션 수
                .maxWaitTime(5, TimeUnit.SECONDS)       // 대기 시간 초과
                .maxConnectionIdleTime(60, TimeUnit.SECONDS)  // 유휴 시간 제한
            )
            .applyToSocketSettings(builder -> builder
                .connectTimeout(5, TimeUnit.SECONDS)    // 연결 시간 초과
                .readTimeout(30, TimeUnit.SECONDS)      // 읽기 시간 초과
            )
            .retryWrites(true)                          // 쓰기 재시도
            .retryReads(true)                           // 읽기 재시도
            .build();

        return MongoClients.create(settings);
    }
}
```

**커넥션 풀 모니터링**

```java
@Component
public class ConnectionPoolMonitor {

    private final MongoClient mongoClient;

    @Scheduled(fixedRate = 60000)  // 1분마다
    public void monitorConnectionPool() {
        // MongoClient 내부 통계는 직접 접근 불가
        // serverStatus()로 확인하거나 로그 분석 필요

        // 또는 Actuator + Micrometer 사용
    }
}
```

**Actuator로 모니터링**

```yaml
# build.gradle
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-actuator'
    implementation 'io.micrometer:micrometer-registry-prometheus'  // 선택
}

# application.yml
management:
  endpoints:
    web:
      exposure:
        include: health,metrics,info
  metrics:
    enable:
      mongodb: true
```

```bash
# 메트릭 조회
curl http://localhost:8080/actuator/metrics/mongodb.driver.pool.size
curl http://localhost:8080/actuator/metrics/mongodb.driver.pool.checkedout
```

---

### 6. 인덱스 최적화

인덱스는 성능의 핵심이지만, 과도하거나 부적절한 인덱스는 오히려 성능을 저하시킵니다.

**불필요한 인덱스 찾기**

```javascript
// 1. 모든 인덱스 조회
db.orders.getIndexes()

// 2. 인덱스 사용 통계
db.orders.aggregate([
  { $indexStats: {} }
])

// 결과:
// [
//   {
//     name: "status_1",
//     key: { status: 1 },
//     host: "mongo1:27017",
//     accesses: {
//       ops: 125000,              // 사용 횟수
//       since: ISODate("...")     // 마지막 재시작 이후
//     }
//   },
//   {
//     name: "category_1_brand_1",
//     key: { category: 1, brand: 1 },
//     accesses: {
//       ops: 0,                   // 사용 안 됨 (제거 대상)
//       since: ISODate("...")
//     }
//   }
// ]
```

**인덱스 삭제**

```javascript
// 사용하지 않는 인덱스 삭제
db.orders.dropIndex("category_1_brand_1")

// 또는 필드로 삭제
db.orders.dropIndex({ category: 1, brand: 1 })

// 주의: _id 인덱스는 삭제 불가
```

**커버링 인덱스 (Covering Index)**

인덱스만으로 쿼리를 처리하여 문서를 읽지 않는 최적화 기법입니다.

```javascript
// 1. 인덱스 생성
db.users.createIndex({ email: 1, name: 1, status: 1 })

// 2. 커버링 쿼리 (문서를 읽지 않음)
db.users.find(
  { email: "hong@test.com" },
  { _id: 0, email: 1, name: 1, status: 1 }  // _id: 0 필수
)

// 3. explain으로 확인
db.users.find(
  { email: "hong@test.com" },
  { _id: 0, email: 1, name: 1, status: 1 }
).explain("executionStats")

// 결과: totalDocsExamined: 0 (문서를 읽지 않음)
// stage: "PROJECTION_COVERED" (커버링 인덱스)
```

**커버링 인덱스 조건**

```mermaid
graph TD
    Start[커버링 인덱스 가능?]
    Start --> C1{쿼리 필드가<br/>인덱스에 있는가?}
    C1 -->|No| Fail1[불가능]
    C1 -->|Yes| C2{Projection 필드가<br/>인덱스에 있는가?}
    C2 -->|No| Fail2[불가능]
    C2 -->|Yes| C3{_id를<br/>제외했는가?}
    C3 -->|No| Fail3[불가능<br/>_id: 0 필요]
    C3 -->|Yes| C4{배열 필드나<br/>중첩 Document?}
    C4 -->|Yes| Fail4[불가능]
    C4 -->|No| Success[커버링 인덱스<br/>가능]

    style Start fill:#e3f2fd
    style Success fill:#e8f5e9
    style Fail1 fill:#ffebee
    style Fail2 fill:#ffebee
    style Fail3 fill:#ffebee
    style Fail4 fill:#ffebee
```

**중복 인덱스 제거**

```javascript
// 중복 인덱스 예시
db.orders.createIndex({ status: 1 })
db.orders.createIndex({ status: 1, orderDate: -1 })

// 두 번째 인덱스는 첫 번째를 포함하므로, 첫 번째 제거 가능
db.orders.dropIndex({ status: 1 })

// 단, 복합 인덱스는 prefix만 활용 가능
// status만 검색하는 쿼리도 복합 인덱스 사용 가능
```

**인덱스 크기 확인**

```javascript
// 컬렉션 통계 (인덱스 크기 포함)
db.orders.stats()

// 인덱스별 크기
db.orders.stats().indexSizes
// {
//   "_id_": 524288,                    // 512KB
//   "status_1_orderDate_-1": 1048576  // 1MB
// }

// 인덱스 크기가 RAM을 초과하면 성능 저하
// 불필요한 인덱스 제거 권장
```

**hint() - 인덱스 강제 지정**

```javascript
// 특정 인덱스 강제 사용
db.orders.find({ status: "completed", customerId: "user123" })
  .hint({ status: 1, orderDate: -1 })

// 인덱스 사용 안 함 (전체 스캔)
db.orders.find({ status: "completed" })
  .hint({ $natural: 1 })

// 주의: hint()는 MongoDB의 최적화를 무시하므로 신중히 사용
```

---

### 7. MongoDB Atlas 모니터링 (참고)

MongoDB Atlas는 클라우드 관리형 MongoDB 서비스로, 강력한 모니터링 기능을 제공합니다.

**Atlas 모니터링 기능**

```mermaid
graph TD
    Atlas[MongoDB Atlas]
    Atlas --> Metrics[Real-time Metrics<br/>실시간 메트릭]
    Atlas --> Alerts[Custom Alerts<br/>알림 설정]
    Atlas --> Profiler[Query Profiler<br/>쿼리 분석]
    Atlas --> Index[Index Suggestions<br/>인덱스 추천]
    Atlas --> Perf[Performance Advisor<br/>성능 조언]

    Metrics --> M1[CPU/Memory<br/>Disk I/O<br/>Network]
    Alerts --> A1[임계값 초과 시<br/>이메일/Slack 알림]
    Profiler --> P1[Slow Query<br/>자동 수집/분석]
    Index --> I1[AI 기반<br/>인덱스 추천]
    Perf --> PE1[Anti-pattern<br/>탐지/개선안]

    style Atlas fill:#e3f2fd
    style Metrics fill:#e8f5e9
    style Alerts fill:#fff9c4
    style Profiler fill:#ffebee
    style Index fill:#f3e5f5
    style Perf fill:#e1bee7
```

**주요 기능**

1. **Real-time Metrics Dashboard**
   - CPU, Memory, Disk I/O, Network 실시간 그래프
   - Operation Execution Time (읽기/쓰기 지연 시간)
   - Connection 수, Queue Depth

2. **Query Profiler**
   - Slow Query 자동 수집 (설정한 threshold 이상)
   - 쿼리 패턴 분석 및 시각화
   - Explain Plan 통합

3. **Performance Advisor**
   - AI 기반 인덱스 추천
   - Anti-pattern 탐지 (예: COLLSCAN, 비효율적 정렬)
   - 자동 인덱스 생성 기능

4. **Custom Alerts**
   - CPU 사용률 80% 이상
   - Connection 수 임계값 초과
   - Replication Lag 증가
   - Disk 사용률 90% 이상

**Atlas 접속 문자열**

```yaml
# application.yml
spring:
  data:
    mongodb:
      uri: mongodb+srv://username:password@cluster0.mongodb.net/mydb?retryWrites=true&w=majority
```

**Atlas CLI로 메트릭 조회**

```bash
# Atlas CLI 설치
brew install mongodb-atlas

# 로그인
atlas auth login

# 메트릭 조회
atlas metrics processes list --projectId <project-id>
```

---

## 실전 시나리오

### 시나리오 1: Slow Query 최적화

**상황**: 주문 목록 조회 API가 느림 (응답 시간 2초)

**1단계: Profiler 활성화 및 Slow Query 확인**

```javascript
// Profiler 활성화 (100ms 이상 쿼리 기록)
db.setProfilingLevel(1, { slowms: 100 })

// API 호출 후 Slow Query 확인
db.system.profile.find({
  ns: "mydb.orders",
  millis: { $gte: 100 }
})
  .sort({ ts: -1 })
  .limit(5)

// 결과:
// {
//   "op": "query",
//   "ns": "mydb.orders",
//   "command": {
//     "find": "orders",
//     "filter": { "status": "pending", "customerId": "user123" },
//     "sort": { "orderDate": -1 }
//   },
//   "docsExamined": 50000,
//   "nreturned": 50,
//   "millis": 2150,
//   "planSummary": "COLLSCAN"     // 문제: 전체 스캔
// }
```

**2단계: explain()으로 상세 분석**

```javascript
db.orders.find({
  status: "pending",
  customerId: "user123"
})
  .sort({ orderDate: -1 })
  .explain("executionStats")

// 결과:
// - stage: COLLSCAN (인덱스 없음)
// - totalDocsExamined: 50000 (전체 문서 스캔)
// - nReturned: 50
// - executionTimeMillis: 2150
```

**3단계: 인덱스 생성 (ESR Rule 적용)**

```javascript
// ESR: Equality (status, customerId) → Sort (orderDate)
db.orders.createIndex({
  status: 1,
  customerId: 1,
  orderDate: -1
})
```

**4단계: 최적화 확인**

```javascript
db.orders.find({
  status: "pending",
  customerId: "user123"
})
  .sort({ orderDate: -1 })
  .explain("executionStats")

// 결과:
// - stage: IXSCAN (인덱스 사용)
// - totalDocsExamined: 50
// - nReturned: 50
// - executionTimeMillis: 5 (430배 개선)
```

---

### 시나리오 2: 커버링 인덱스 적용

**상황**: 사용자 검색 API에서 이메일과 이름만 반환

**현재 쿼리 (비효율)**

```javascript
db.users.find(
  { email: "hong@test.com" },
  { email: 1, name: 1 }
)
  .explain("executionStats")

// 결과:
// - stage: FETCH (문서 읽기 발생)
// - totalDocsExamined: 1
```

**최적화: 커버링 인덱스**

```javascript
// 1. 인덱스 생성 (쿼리와 Projection 필드 모두 포함)
db.users.createIndex({ email: 1, name: 1 })

// 2. 쿼리 수정 (_id 제외 필수)
db.users.find(
  { email: "hong@test.com" },
  { _id: 0, email: 1, name: 1 }
)
  .explain("executionStats")

// 결과:
// - stage: PROJECTION_COVERED (커버링 인덱스)
// - totalDocsExamined: 0 (문서를 읽지 않음)
// - 성능 향상: 문서 읽기 I/O 제거
```

---

### 시나리오 3: 불필요한 인덱스 제거

**상황**: 컬렉션에 인덱스가 10개 이상 있어 쓰기 성능 저하

**1단계: 인덱스 사용 통계 확인**

```javascript
db.products.aggregate([
  { $indexStats: {} },
  { $sort: { "accesses.ops": 1 } }  // 사용 횟수 오름차순
])

// 결과:
// [
//   { name: "brand_1_price_1", accesses: { ops: 0 } },           // 미사용
//   { name: "category_1_stock_1", accesses: { ops: 5 } },        // 거의 미사용
//   { name: "name_1", accesses: { ops: 125000 } },               // 많이 사용
//   { name: "category_1_price_1", accesses: { ops: 98000 } }     // 많이 사용
// ]
```

**2단계: 미사용 인덱스 제거**

```javascript
// 미사용 인덱스 제거
db.products.dropIndex("brand_1_price_1")
db.products.dropIndex("category_1_stock_1")

// 쓰기 성능 개선 확인
// INSERT/UPDATE 시간이 단축됨
```

---

### 시나리오 4: Aggregation Pipeline 최적화

**상황**: 월별 매출 리포트가 느림 (10초 이상)

**최적화 전**

```javascript
db.orders.aggregate([
  {
    $group: {
      _id: { $month: "$orderDate" },
      totalSales: { $sum: "$totalAmount" }
    }
  },
  { $match: { _id: { $gte: 1, $lte: 12 } } },     // $match가 뒤에
  { $sort: { totalSales: -1 } }
])

// 문제: 모든 문서를 그룹화한 후 필터링
```

**최적화 후**

```javascript
// 인덱스 생성
db.orders.createIndex({ orderDate: -1, totalAmount: 1 })

// Pipeline 재구성 ($match를 앞으로)
db.orders.aggregate([
  {
    $match: {
      orderDate: {
        $gte: ISODate("2024-01-01"),
        $lt: ISODate("2025-01-01")
      }
    }
  },
  {
    $group: {
      _id: { $month: "$orderDate" },
      totalSales: { $sum: "$totalAmount" }
    }
  },
  { $sort: { totalSales: -1 } }
])

// explain으로 확인
db.orders.explain("executionStats").aggregate([...])
// - IXSCAN 사용 확인
// - 처리 문서 수 대폭 감소
```

---

## Spring Boot 실습 예제

### MonitoringService

```java
@Service
@Slf4j
public class MonitoringService {

    private final MongoTemplate mongoTemplate;

    public MonitoringService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Slow Query 조회
     */
    public List<Document> getSlowQueries(int thresholdMs, int limit) {
        Query query = new Query(Criteria.where("millis").gte(thresholdMs))
                .with(Sort.by(Sort.Direction.DESC, "ts"))
                .limit(limit);

        return mongoTemplate.find(query, Document.class, "system.profile");
    }

    /**
     * 서버 상태 조회
     */
    public Document getServerStatus() {
        return mongoTemplate.executeCommand("{ serverStatus: 1 }");
    }

    /**
     * 커넥션 상태 조회
     */
    public Map<String, Object> getConnectionStatus() {
        Document status = getServerStatus();
        Document connections = status.get("connections", Document.class);

        Map<String, Object> result = new HashMap<>();
        result.put("current", connections.getInteger("current"));
        result.put("available", connections.getInteger("available"));
        result.put("totalCreated", connections.getLong("totalCreated"));

        return result;
    }

    /**
     * 인덱스 사용 통계
     */
    public List<Document> getIndexStats(String collectionName) {
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.indexStats(),
                Aggregation.sort(Sort.Direction.DESC, "accesses.ops")
        );

        return mongoTemplate.aggregate(aggregation, collectionName, Document.class)
                .getMappedResults();
    }

    /**
     * Profiler 레벨 설정
     */
    public void setProfilingLevel(int level, int slowMs) {
        Document command = new Document()
                .append("profile", level)
                .append("slowms", slowMs);

        mongoTemplate.executeCommand(command);

        log.info("Profiling level set to {} with slowms={}", level, slowMs);
    }
}
```

### REST Controller

```java
@RestController
@RequestMapping("/api/monitoring")
public class MonitoringController {

    private final MonitoringService monitoringService;

    public MonitoringController(MonitoringService monitoringService) {
        this.monitoringService = monitoringService;
    }

    @GetMapping("/slow-queries")
    public List<Document> getSlowQueries(
            @RequestParam(defaultValue = "100") int thresholdMs,
            @RequestParam(defaultValue = "10") int limit
    ) {
        return monitoringService.getSlowQueries(thresholdMs, limit);
    }

    @GetMapping("/server-status")
    public Document getServerStatus() {
        return monitoringService.getServerStatus();
    }

    @GetMapping("/connections")
    public Map<String, Object> getConnectionStatus() {
        return monitoringService.getConnectionStatus();
    }

    @GetMapping("/index-stats/{collection}")
    public List<Document> getIndexStats(@PathVariable String collection) {
        return monitoringService.getIndexStats(collection);
    }

    @PostMapping("/profiling")
    public void setProfilingLevel(
            @RequestParam int level,
            @RequestParam(defaultValue = "100") int slowMs
    ) {
        monitoringService.setProfilingLevel(level, slowMs);
    }
}
```

---

## 실습 코드

> 이 챕터의 코드는 `chapters/12-monitoring/examples/mongosh/`에 위치합니다.

### 예제 코드

| 파일 | 위치 | 설명 |
|------|------|------|
| `01-explain-analysis.js` | `chapters/12-monitoring/examples/mongosh/` | explain() 모드별 분석 실습 |
| `02-profiler-setup.js` | `chapters/12-monitoring/examples/mongosh/` | Profiler 활성화 및 Slow Query 분석 |
| `03-server-status.js` | `chapters/12-monitoring/examples/mongosh/` | serverStatus() 주요 메트릭 조회 |
| `04-index-optimization.js` | `chapters/12-monitoring/examples/mongosh/` | 인덱스 사용 통계 및 최적화 |
| `05-covering-index.js` | `chapters/12-monitoring/examples/mongosh/` | 커버링 인덱스 실습 |
| `06-performance-scenarios.js` | `chapters/12-monitoring/examples/mongosh/` | 실전 성능 튜닝 시나리오 |

### Spring Boot 예제

```java
// src/main/java/.../service/MonitoringService.java
@Service
public class MonitoringService {
    // Slow Query 조회
    public List<Document> getSlowQueries(int thresholdMs, int limit) { /* ... */ }

    // 서버 상태 조회
    public Document getServerStatus() { /* ... */ }

    // 인덱스 통계
    public List<Document> getIndexStats(String collectionName) { /* ... */ }
}

// src/main/java/.../controller/MonitoringController.java
@RestController
@RequestMapping("/api/monitoring")
public class MonitoringController {
    // REST API 엔드포인트
}
```

### 실습 문제

| 문제 | 난이도 | 설명 |
|------|--------|------|
| **Explain Analysis** | ⭐ | explain()으로 COLLSCAN을 IXSCAN으로 개선 |
| **Profiler Setup** | ⭐⭐ | Profiler로 Slow Query 수집 및 분석 |
| **Covering Index** | ⭐⭐ | 커버링 인덱스 적용하여 성능 개선 |
| **Index Cleanup** | ⭐⭐ | 미사용 인덱스 찾아서 제거 |
| **Full Optimization** | ⭐⭐⭐ | 실전 시나리오 전체 최적화 |

---

## 핵심 정리

| 개념 | 설명 | 사용 시점 |
|------|------|----------|
| **explain()** | 쿼리 실행 계획 분석 | 쿼리 최적화 시작점 |
| **queryPlanner** | 실행 계획만 출력 | 인덱스 선택 확인 |
| **executionStats** | 실행 계획 + 통계 | 성능 측정 및 비교 (권장) |
| **allPlansExecution** | 모든 후보 계획 | 복잡한 쿼리 디버깅 |
| **Profiler** | Slow Query 자동 로깅 | 운영 환경 모니터링 |
| **serverStatus()** | 서버 상태 메트릭 | 전체 시스템 상태 확인 |
| **mongostat** | 실시간 서버 통계 | 실시간 모니터링 |
| **mongotop** | 컬렉션별 시간 소비 | 핫스팟 컬렉션 찾기 |
| **Connection Pool** | 커넥션 재사용 | 애플리케이션 성능 |
| **커버링 인덱스** | 인덱스만으로 쿼리 처리 | 읽기 성능 극대화 |

**성능 최적화 체크리스트**

```mermaid
graph TD
    Start[성능 문제 발생]
    Start --> Step1[1. Profiler 활성화<br/>Slow Query 수집]
    Step1 --> Step2[2. explain 분석<br/>COLLSCAN 확인]
    Step2 --> Step3{COLLSCAN<br/>발견?}

    Step3 -->|Yes| Step4[3. 인덱스 생성<br/>ESR Rule 적용]
    Step4 --> Step5[4. explain 재확인<br/>IXSCAN 확인]

    Step3 -->|No| Step6[5. 커버링 인덱스<br/>검토]
    Step6 --> Step7[6. 불필요한 인덱스<br/>제거]

    Step5 --> Step8[7. serverStatus<br/>시스템 상태 확인]
    Step7 --> Step8
    Step8 --> Step9[8. 커넥션 풀<br/>설정 최적화]
    Step9 --> End[성능 개선 완료]

    style Start fill:#ffebee
    style Step4 fill:#fff9c4
    style Step5 fill:#e8f5e9
    style End fill:#e8f5e9
```

---

## 모범 사례 (Best Practices)

### 1. 쿼리 최적화

```javascript
// GOOD: 인덱스 활용 + 효율적인 필터
db.orders.find({
  status: "completed",                  // Equality (인덱스 활용)
  orderDate: { $gte: ISODate("2024-01-01") }
})
  .sort({ orderDate: -1 })
  .limit(100)
  .explain("executionStats")

// BAD: 인덱스 없음 + 비효율적 정렬
db.orders.find({ totalAmount: { $gt: 10000 } })  // 인덱스 없음
  .sort({ orderDate: -1 })              // 메모리 정렬
```

### 2. Profiler 운영

```javascript
// GOOD: 레벨 1 + 적절한 threshold
db.setProfilingLevel(1, { slowms: 100 })

// BAD: 레벨 2 (모든 쿼리 기록, 오버헤드 큼)
db.setProfilingLevel(2)  // 운영 환경 비권장
```

### 3. 인덱스 관리

```javascript
// GOOD: 정기적으로 미사용 인덱스 확인 및 제거
db.collection.aggregate([
  { $indexStats: {} },
  { $match: { "accesses.ops": { $lt: 100 } }}  // 사용 빈도 낮음
])

// GOOD: 커버링 인덱스 활용
db.users.createIndex({ email: 1, name: 1, status: 1 })
db.users.find({ email: "test@test.com" }, { _id: 0, name: 1, status: 1 })
```

### 4. 모니터링 자동화

```bash
# cron으로 정기 모니터링
*/5 * * * * mongostat --uri="mongodb://localhost:27017" --rowcount=1 >> /var/log/mongodb/stats.log
```

---

## 다음 단계

이 챕터로 MongoDB 학습을 완료하셨습니다!

**학습한 내용 복습**

- 기초: Document Model, CRUD, Query Operators
- 핵심: 인덱스, Aggregation Framework
- 설계: 스키마 설계 패턴
- Spring 통합: Spring Data MongoDB
- 운영: Replica Set, 샤딩, 모니터링 및 성능 튜닝

**추가 학습 추천**

1. **MongoDB University** - 무료 온라인 강의
   - M001: MongoDB Basics
   - M121: Aggregation Framework
   - M201: Performance

2. **실전 프로젝트 구축**
   - Replica Set 환경 구성
   - Sharding 클러스터 구축
   - 실제 서비스 모니터링 대시보드 구축

3. **고급 주제**
   - Change Streams (실시간 데이터 변경 감지)
   - Time Series Collections (시계열 데이터)
   - MongoDB Atlas Search (전문 검색)

---

## 참고 자료

- [MongoDB Explain Results](https://www.mongodb.com/docs/manual/reference/explain-results/)
- [Database Profiler](https://www.mongodb.com/docs/manual/tutorial/manage-the-database-profiler/)
- [serverStatus 명령](https://www.mongodb.com/docs/manual/reference/command/serverStatus/)
- [mongostat 도구](https://www.mongodb.com/docs/database-tools/mongostat/)
- [mongotop 도구](https://www.mongodb.com/docs/database-tools/mongotop/)
- [MongoDB Performance Best Practices](https://www.mongodb.com/docs/manual/administration/analyzing-mongodb-performance/)
- [Spring Data MongoDB Connection Pool](https://docs.spring.io/spring-data/mongodb/reference/mongodb/client-configuration.html)
- [MongoDB Atlas Monitoring](https://www.mongodb.com/docs/atlas/monitoring-overview/)
