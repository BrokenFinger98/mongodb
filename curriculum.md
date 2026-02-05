# 커리큘럼: MongoDB with Spring Boot

## 프로젝트 정보

| 항목 | 내용 |
|------|------|
| 주제 유형 | database |
| 대상 레벨 | Beginner to Intermediate |
| 선수 지식 | RDB 경험, SQL 문법, 인덱스/트랜잭션 개념 |
| 학습 목표 | MongoDB 기본 문법, Spring Data MongoDB 실무, 운영 지식 |
| 언어/버전 | Java 17 + Spring Boot 3.x + MongoDB 7.x |
| 예상 챕터 | 12개 |
| 예상 학습 시간 | 40-50시간 |

---

## 학습 목표

1. **MongoDB 기본 문법과 이론** - mongosh를 통한 CRUD, 쿼리, Aggregation 숙달
2. **Spring Data MongoDB 실무** - Repository, MongoTemplate 활용한 애플리케이션 개발
3. **운영 지식** - Replica Set, 샤딩, 모니터링 이해
4. **Full Coverage** - NoSQL 패러다임과 MongoDB 생태계 전반 이해

---

## 프로젝트 구조

> 이 학습 프로젝트는 **Spring Boot Gradle + Docker Compose** 구조로 생성됩니다.

```
mongodb-learning/
├── curriculum.md                    # 커리큘럼 문서
├── docker/
│   ├── docker-compose.yml           # 단일 MongoDB 인스턴스
│   ├── docker-compose.replica.yml   # Replica Set (3 nodes)
│   └── docker-compose.sharding.yml  # Sharding 클러스터
├── chapters/                        # 챕터별 학습 자료 (12개)
│   └── 03-crud/                     # (예시: Chapter 03)
│       ├── README.md                # 개념 설명
│       ├── examples/mongosh/        # 예시 코드 (참고용)
│       ├── problems/mongosh/        # 문제 (직접 풀기, TODO + 힌트)
│       └── solutions/mongosh/       # 정답
├── src/
│   ├── main/
│   │   ├── java/com/example/mongolearning/
│   │   │   ├── MongoLearningApplication.java
│   │   │   ├── config/              # MongoDB 설정
│   │   │   ├── document/            # Document 클래스 (@Document)
│   │   │   ├── repository/          # MongoRepository 인터페이스
│   │   │   ├── service/             # 비즈니스 로직
│   │   │   └── practice/            # TDD 실습
│   │   │       └── chapter03/       # (예시: Chapter 03)
│   │   │           ├── CrudPractice.java    # skeleton (직접 구현)
│   │   │           └── CrudSolution.java    # 정답
│   │   └── resources/
│   │       ├── application.yml
│   │       └── application-test.yml
│   └── test/java/com/example/mongolearning/
│       └── practice/
│           └── chapter03/
│               └── CrudPracticeTest.java    # TDD 테스트
├── build.gradle
└── settings.gradle
```

### 구조 설명

| 디렉토리 | 용도 |
|----------|------|
| `docker/` | MongoDB 환경 구성 (단일, Replica Set, Sharding) |
| `chapters/XX/examples/mongosh/` | mongosh 예시 코드 (챕터별) |
| `chapters/XX/problems/mongosh/` | mongosh 문제 (TODO + 힌트 제공) |
| `chapters/XX/solutions/mongosh/` | mongosh 정답 코드 |
| `src/.../practice/chapterXX/` | Spring TDD 실습 (skeleton + solution) |
| `src/.../document/` | MongoDB Document 클래스 (@Document) |
| `src/.../repository/` | MongoRepository 인터페이스 |
| `chapters/` | 챕터별 이론 설명과 실습 가이드 |

---

## 학습 로드맵

```mermaid
flowchart TB
    subgraph Foundation["기초"]
        C01[01. MongoDB 소개<br/>환경 설정]
        C02[02. Document Model<br/>BSON]
    end

    subgraph Core["핵심 기능"]
        C03[03. CRUD<br/>Operations]
        C04[04. Query Operators<br/>Projection]
        C05[05. 인덱스]
        C06[06. Aggregation<br/>Framework]
    end

    subgraph Design["설계"]
        C07[07. 스키마 설계<br/>패턴]
    end

    subgraph SpringData["Spring 통합"]
        C08[08. Spring Data<br/>MongoDB 심화]
        C09[09. 트랜잭션<br/>Write Concern]
    end

    subgraph Operations["운영"]
        C10[10. Replica Set]
        C11[11. 샤딩]
        C12[12. 모니터링<br/>성능 튜닝]
    end

    C01 --> C02
    C02 --> C03
    C03 --> C04
    C03 --> C05
    C04 --> C06
    C05 --> C06
    C06 --> C07
    C03 --> C08
    C07 --> C08
    C08 --> C09
    C09 --> C10
    C10 --> C11
    C10 --> C12
    C11 --> C12

    style C01 fill:#e1f5fe
    style C02 fill:#e1f5fe
    style C03 fill:#fff3e0
    style C04 fill:#fff3e0
    style C05 fill:#fff3e0
    style C06 fill:#fff3e0
    style C07 fill:#e8f5e9
    style C08 fill:#fce4ec
    style C09 fill:#fce4ec
    style C10 fill:#f3e5f5
    style C11 fill:#f3e5f5
    style C12 fill:#f3e5f5
```

### 학습 경로 안내

| 경로 | 설명 | 대상 |
|------|------|------|
| **빠른 시작** | 01 → 02 → 03 → 08 | Spring Data 중심 개발자 |
| **Shell 마스터** | 01 → 02 → 03 → 04 → 05 → 06 | mongosh 숙달 목표 |
| **전체 과정** | 01 → ... → 12 순차 진행 | Full Coverage 목표 |

---

## 챕터 구성

| 순서 | 토픽 | 핵심 개념 | 선수 챕터 | 복잡도 | 실습 유형 | 코드 위치 |
|------|------|----------|----------|--------|----------|----------|
| 01 | MongoDB 소개 및 환경 설정 | NoSQL 개념, Docker, mongosh 설치 | - | simple | Shell | `chapters/01-introduction/` |
| 02 | Document Model과 BSON | Document 구조, BSON 타입, RDB 비교 | 01 | simple | Shell | `chapters/02-document-model/` |
| 03 | CRUD Operations | insertOne/Many, find, update, delete | 02 | simple | Both | `chapters/03-crud/`, `src/.../practice/chapter03/` |
| 04 | Query Operators & Projection | $eq, $gt, $in, $and, $or, projection | 03 | medium | Shell | `chapters/04-query-operators/` |
| 05 | 인덱스 | B-tree, Compound, Text, Geospatial, TTL | 03 | medium | Both | `chapters/05-indexes/`, `src/.../practice/chapter05/` |
| 06 | Aggregation Framework | $match, $group, $lookup, $unwind, pipeline | 04, 05 | complex | Both | `chapters/06-aggregation/`, `src/.../practice/chapter06/` |
| 07 | 스키마 설계 패턴 | Embedding vs Referencing, 패턴들 | 06 | complex | Both | `chapters/07-schema-design/`, `src/.../practice/chapter07/` |
| 08 | Spring Data MongoDB 심화 | Repository, MongoTemplate, Criteria | 03, 07 | medium | Spring | `src/.../practice/chapter08/` |
| 09 | 트랜잭션과 Write Concern | Multi-doc 트랜잭션, Write/Read Concern | 08 | medium | Both | `chapters/09-transactions/`, `src/.../practice/chapter09/` |
| 10 | Replica Set 구성 및 운영 | Primary/Secondary, Election, Failover | 09 | complex | Shell + Docker | `chapters/10-replica-set/`, `docker/docker-compose.replica.yml` |
| 11 | 샤딩 기초 | Shard Key, Chunk, Balancer, Hashed vs Range | 10 | complex | Shell + Docker | `chapters/11-sharding/`, `docker/docker-compose.sharding.yml` |
| 12 | 모니터링과 성능 튜닝 | explain, profiler, Atlas, slow query | 10, 11 | complex | Both | `chapters/12-monitoring/`, `src/.../practice/chapter12/` |

---

## 챕터별 학습 목표

### Chapter 01: MongoDB 소개 및 환경 설정
> **복잡도**: simple | **예상 시간**: 2시간 | **실습**: Shell

**RDB 경험자를 위한 비교 포인트**: RDBMS vs NoSQL 패러다임 차이

- MongoDB가 등장한 배경과 NoSQL의 필요성 이해
- Document 기반 데이터베이스의 특징과 장단점 파악
- Docker로 MongoDB 컨테이너 실행 및 관리
- mongosh 접속 및 기본 명령어 (`show dbs`, `use`, `show collections`)
- MongoDB Compass GUI 도구 설치 및 사용

**실습 내용**:
```bash
# Docker로 MongoDB 실행
docker-compose up -d

# mongosh 접속
mongosh mongodb://localhost:27017
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/01-introduction/`

---

### Chapter 02: Document Model과 BSON
> **복잡도**: simple | **예상 시간**: 3시간 | **실습**: Shell

**RDB 경험자를 위한 비교 포인트**: Table/Row/Column vs Collection/Document/Field

- JSON과 BSON의 차이점 및 BSON 타입 (ObjectId, Date, Binary 등)
- Document 구조와 중첩 Document 이해
- Collection과 Database 개념 (스키마리스 특성)
- RDB 테이블 설계를 Document로 변환하는 사고방식
- _id 필드와 ObjectId 생성 규칙

**실습 내용**:
```javascript
// Document 생성 및 BSON 타입 확인
db.users.insertOne({
    name: "홍길동",
    age: 30,
    createdAt: new Date(),
    address: { city: "서울", zipcode: "12345" }  // embedded document
})
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/02-document-model/`

---

### Chapter 03: CRUD Operations
> **복잡도**: simple | **예상 시간**: 4시간 | **실습**: Shell + Spring

**RDB 경험자를 위한 비교 포인트**: INSERT/SELECT/UPDATE/DELETE vs insertOne/find/updateOne/deleteOne

- **Create**: `insertOne()`, `insertMany()`, ordered vs unordered
- **Read**: `find()`, `findOne()`, cursor 개념
- **Update**: `updateOne()`, `updateMany()`, `replaceOne()`, Update Operators ($set, $inc, $push)
- **Delete**: `deleteOne()`, `deleteMany()`
- Spring Data MongoDB의 `MongoRepository` 기본 메서드

**실습 내용**:
```javascript
// mongosh CRUD
db.products.insertMany([...])
db.products.find({ price: { $gt: 1000 } })
db.products.updateOne({ _id: id }, { $set: { stock: 50 } })
```

```java
// Spring Data MongoDB
@Document(collection = "products")
public class Product { ... }

public interface ProductRepository extends MongoRepository<Product, String> { }
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/03-crud/`

---

### Chapter 04: Query Operators & Projection
> **복잡도**: medium | **예상 시간**: 4시간 | **실습**: Shell

**RDB 경험자를 위한 비교 포인트**: WHERE 절 vs Query Operators

- **Comparison**: `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`
- **Logical**: `$and`, `$or`, `$not`, `$nor`
- **Element**: `$exists`, `$type`
- **Array**: `$all`, `$elemMatch`, `$size`
- **Projection**: 필드 선택/제외, `$slice`, `$elemMatch` (projection)
- 정렬(`sort`), 제한(`limit`), 건너뛰기(`skip`)

**실습 내용**:
```javascript
// 복합 조건 쿼리
db.orders.find({
    status: { $in: ["pending", "processing"] },
    totalAmount: { $gte: 10000 },
    "items.quantity": { $gt: 5 }
}, {
    customerName: 1,
    totalAmount: 1,
    _id: 0
}).sort({ totalAmount: -1 }).limit(10)
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/04-query-operators/`

---

### Chapter 05: 인덱스
> **복잡도**: medium | **예상 시간**: 5시간 | **실습**: Shell + Spring

**RDB 경험자를 위한 비교 포인트**: B-tree 인덱스 개념은 동일, 복합 인덱스 순서 중요성

- **Single Field Index**: 기본 인덱스 생성 및 사용
- **Compound Index**: 복합 인덱스와 ESR Rule (Equality, Sort, Range)
- **Multikey Index**: 배열 필드 인덱싱
- **Text Index**: 전문 검색 인덱스
- **Geospatial Index**: 2dsphere, 위치 기반 쿼리
- **TTL Index**: 자동 문서 만료
- `explain()` 으로 쿼리 실행 계획 분석

**실습 내용**:
```javascript
// 복합 인덱스 생성
db.orders.createIndex({ status: 1, createdAt: -1 })

// 실행 계획 분석
db.orders.find({ status: "completed" }).explain("executionStats")
```

```java
// Spring Data MongoDB 인덱스
@Document
@CompoundIndex(name = "status_date", def = "{'status': 1, 'createdAt': -1}")
public class Order { ... }
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/05-indexes/`

---

### Chapter 06: Aggregation Framework
> **복잡도**: complex | **예상 시간**: 6시간 | **실습**: Shell + Spring

**RDB 경험자를 위한 비교 포인트**: GROUP BY, JOIN, 서브쿼리 vs Aggregation Pipeline

- **Pipeline 개념**: 스테이지 연결, 데이터 흐름
- **기본 스테이지**: `$match`, `$project`, `$group`, `$sort`, `$limit`, `$skip`
- **고급 스테이지**: `$lookup` (JOIN), `$unwind`, `$addFields`, `$bucket`
- **표현식**: `$sum`, `$avg`, `$first`, `$push`, `$cond`
- **최적화**: Pipeline 최적화 규칙, 인덱스 활용
- Spring Data의 `Aggregation` 클래스 사용

**실습 내용**:
```javascript
// 월별 매출 집계 (SQL GROUP BY와 유사)
db.orders.aggregate([
    { $match: { status: "completed" } },
    { $group: {
        _id: { $month: "$orderDate" },
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { _id: 1 } }
])

// $lookup (SQL JOIN과 유사)
db.orders.aggregate([
    { $lookup: {
        from: "customers",
        localField: "customerId",
        foreignField: "_id",
        as: "customer"
    }}
])
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/06-aggregation/`

---

### Chapter 07: 스키마 설계 패턴
> **복잡도**: complex | **예상 시간**: 5시간 | **실습**: Shell + Spring

**RDB 경험자를 위한 비교 포인트**: 정규화 vs 비정규화 (Embedding), FK vs Referencing

- **Embedding vs Referencing**: 선택 기준과 트레이드오프
- **One-to-One**: 임베딩 권장
- **One-to-Many**: 배열 임베딩 vs 참조 (데이터 크기/접근 패턴 기준)
- **Many-to-Many**: 참조 배열 또는 중간 컬렉션
- **설계 패턴들**:
  - Subset Pattern (자주 접근하는 데이터만 임베딩)
  - Computed Pattern (미리 계산된 값 저장)
  - Bucket Pattern (시계열 데이터)
  - Outlier Pattern (예외 케이스 처리)
- Anti-patterns와 회피 방법

**실습 내용**:
```javascript
// Embedding: 주문에 상품 정보 포함
{
    _id: ObjectId(...),
    orderDate: ISODate(...),
    customer: { name: "홍길동", email: "hong@test.com" },  // embedded
    items: [
        { productId: ..., name: "상품A", price: 1000, quantity: 2 }
    ]
}

// Referencing: 별도 컬렉션 참조
{
    _id: ObjectId(...),
    orderDate: ISODate(...),
    customerId: ObjectId(...),  // reference
    itemIds: [ObjectId(...), ObjectId(...)]  // reference array
}
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/07-schema-design/`

---

### Chapter 08: Spring Data MongoDB 심화
> **복잡도**: medium | **예상 시간**: 5시간 | **실습**: Spring

**RDB 경험자를 위한 비교 포인트**: JPA Repository vs MongoRepository, JPQL vs Query Methods

- **MongoRepository**: 쿼리 메서드 네이밍 규칙, `@Query` 어노테이션
- **MongoTemplate**: 저수준 API, 유연한 쿼리 작성
- **Criteria API**: 타입 세이프한 동적 쿼리 빌드
- **Auditing**: `@CreatedDate`, `@LastModifiedDate`
- **Document Lifecycle**: `@PrePersist`, `AbstractMongoEventListener`
- **Converter**: Custom Type 변환

**실습 내용**:
```java
// Query Method
public interface OrderRepository extends MongoRepository<Order, String> {
    List<Order> findByStatusAndTotalAmountGreaterThan(String status, BigDecimal amount);

    @Query("{ 'customer.city': ?0, 'status': { $in: ?1 } }")
    List<Order> findByCityAndStatuses(String city, List<String> statuses);
}

// MongoTemplate + Criteria
Query query = new Query(Criteria.where("status").is("pending")
    .and("totalAmount").gte(10000));
List<Order> orders = mongoTemplate.find(query, Order.class);

// Aggregation
Aggregation agg = Aggregation.newAggregation(
    match(Criteria.where("status").is("completed")),
    group("customerId").sum("totalAmount").as("total"),
    sort(Sort.Direction.DESC, "total")
);
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/08-spring-data/`

---

### Chapter 09: 트랜잭션과 Write Concern
> **복잡도**: medium | **예상 시간**: 4시간 | **실습**: Shell + Spring

**RDB 경험자를 위한 비교 포인트**: ACID 트랜잭션 동일, 단 Replica Set 필수

- **Single Document Atomicity**: 단일 문서 원자성 (기본 제공)
- **Multi-Document Transaction**: 4.0+ 지원, Replica Set 필요
- **Write Concern**: `w`, `j`, `wtimeout` 옵션
- **Read Concern**: `local`, `majority`, `linearizable`
- **Read Preference**: `primary`, `secondary`, `nearest`
- Spring의 `@Transactional` with MongoDB

**실습 내용**:
```javascript
// mongosh 트랜잭션
session = db.getMongo().startSession()
session.startTransaction()
try {
    db.accounts.updateOne({ _id: "A" }, { $inc: { balance: -100 } })
    db.accounts.updateOne({ _id: "B" }, { $inc: { balance: 100 } })
    session.commitTransaction()
} catch (e) {
    session.abortTransaction()
}
```

```java
// Spring @Transactional
@Transactional
public void transfer(String from, String to, BigDecimal amount) {
    accountRepository.decreaseBalance(from, amount);
    accountRepository.increaseBalance(to, amount);
}
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/09-transactions/`

---

### Chapter 10: Replica Set 구성 및 운영
> **복잡도**: complex | **예상 시간**: 5시간 | **실습**: Shell + Docker

**RDB 경험자를 위한 비교 포인트**: Master-Slave/Primary-Standby vs Replica Set (자동 Failover)

- **Replica Set 구조**: Primary, Secondary, Arbiter
- **Election 프로세스**: Primary 선출 알고리즘, Priority, Votes
- **Oplog**: 복제 로그 이해, oplog 크기 관리
- **Read Preference**: Secondary에서 읽기, 지연 읽기
- **Failover 시나리오**: Primary 장애 시 자동 복구
- Docker Compose로 3-node Replica Set 구성

**실습 내용**:
```yaml
# docker-compose.replica.yml
services:
  mongo1:
    image: mongo:7
    command: mongod --replSet rs0 --bind_ip_all
    ports:
      - "27017:27017"
  mongo2:
    image: mongo:7
    command: mongod --replSet rs0 --bind_ip_all
  mongo3:
    image: mongo:7
    command: mongod --replSet rs0 --bind_ip_all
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

// 상태 확인
rs.status()
rs.conf()
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/10-replica-set/`

---

### Chapter 11: 샤딩 기초
> **복잡도**: complex | **예상 시간**: 5시간 | **실습**: Shell + Docker

**RDB 경험자를 위한 비교 포인트**: 파티셔닝/샤딩 개념은 유사, MongoDB는 자동 밸런싱

- **샤딩 아키텍처**: mongos, Config Server, Shard
- **Shard Key 선택**: 카디널리티, 쓰기 분산, 쿼리 패턴
- **Hashed vs Ranged Sharding**: 각각의 장단점
- **Chunk**: 분할 단위, 마이그레이션
- **Balancer**: 자동 데이터 균형 조정
- Zone Sharding: 지역 기반 데이터 배치

**실습 내용**:
```javascript
// 샤딩 활성화
sh.enableSharding("mydb")

// Shard Key 설정 (Hashed)
sh.shardCollection("mydb.orders", { customerId: "hashed" })

// Shard Key 설정 (Ranged)
sh.shardCollection("mydb.logs", { timestamp: 1 })

// 샤딩 상태 확인
sh.status()
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/11-sharding/`

---

### Chapter 12: 모니터링과 성능 튜닝
> **복잡도**: complex | **예상 시간**: 4시간 | **실습**: Shell + Spring

**RDB 경험자를 위한 비교 포인트**: EXPLAIN, Slow Query Log, 실행 계획 분석 유사

- **explain()**: `queryPlanner`, `executionStats`, `allPlansExecution`
- **Profiler**: Slow Query 로깅, 분석
- **serverStatus()**: 서버 상태 메트릭
- **mongostat/mongotop**: 실시간 모니터링 도구
- **Connection Pool**: Spring Boot 커넥션 풀 설정
- **인덱스 최적화**: 불필요한 인덱스 제거, 커버링 인덱스
- MongoDB Atlas 모니터링 (참고)

**실습 내용**:
```javascript
// Profiler 활성화 (100ms 이상 쿼리 기록)
db.setProfilingLevel(1, { slowms: 100 })

// Slow Query 조회
db.system.profile.find().sort({ ts: -1 }).limit(5)

// explain으로 쿼리 분석
db.orders.find({ status: "pending" }).explain("executionStats")
// 확인 포인트: COLLSCAN vs IXSCAN, docsExamined vs nReturned
```

```yaml
# application.yml - Connection Pool 설정
spring:
  data:
    mongodb:
      uri: mongodb://localhost:27017/mydb
      auto-index-creation: false  # 운영 환경에서는 false 권장
```

**학습 자료 위치**: `/Users/yu-sun00/Desktop/mongodb/mongodb-learning/chapters/12-monitoring/`

---

## 코드 배치 가이드

### MongoDB Learning Project

| 코드 유형 | 위치 | 설명 |
|----------|------|------|
| mongosh 스크립트 | `chapters/{nn}-{topic}/examples,problems,solutions/mongosh/` | Shell 학습용 .js 파일 |
| Document 클래스 | `src/main/java/.../document/` | @Document 엔티티 |
| Repository | `src/main/java/.../repository/` | MongoRepository 인터페이스 |
| 서비스 | `src/main/java/.../service/` | 비즈니스 로직, 트랜잭션 |
| 테스트 | `src/test/java/.../` | 단위/통합 테스트 |
| Docker 설정 | `docker/` | MongoDB 환경 구성 |
| 챕터 문서 | `chapters/{nn}-{topic}/README.md` | 이론 설명 및 실습 가이드 |

### 파일 명명 규칙

```
# mongosh 스크립트
chapters/03-crud/examples/mongosh/01-insert-examples.js
chapters/03-crud/problems/mongosh/01-insert-challenge.js
chapters/03-crud/solutions/mongosh/01-insert-solution.js

# Document 클래스
document/Product.java
document/Order.java
document/embedded/Address.java

# Repository
repository/ProductRepository.java
repository/OrderRepository.java
repository/custom/OrderRepositoryCustom.java

# 챕터 문서
chapters/03-crud/README.md
chapters/03-crud/exercises/01-basic-crud.md
```

---

## 복잡도별 학습 모델 가이드

| 복잡도 | 챕터 | 권장 학습 방식 |
|--------|------|---------------|
| **simple** | 01, 02, 03 | 빠른 실습 중심, 기본 개념 확립 |
| **medium** | 04, 05, 08, 09 | 이론 + 실습 균형, 다양한 예제 |
| **complex** | 06, 07, 10, 11, 12 | 깊이 있는 이론, 시나리오 기반 실습 |

---

## RDB 경험자를 위한 용어 매핑

| RDB | MongoDB | 비고 |
|-----|---------|------|
| Database | Database | 동일 |
| Table | Collection | 스키마리스 |
| Row | Document | JSON/BSON 형태 |
| Column | Field | 중첩 가능 |
| Primary Key | _id | 자동 생성 (ObjectId) |
| Foreign Key | Reference (Manual) | 자동 JOIN 없음 |
| JOIN | $lookup / Embedding | Aggregation 또는 비정규화 |
| Index | Index | B-tree 기반 동일 |
| Transaction | Transaction | 4.0+, Replica Set 필요 |
| SQL | MQL (MongoDB Query Language) | JSON 기반 쿼리 |

---

## 시작하기

### 1. 환경 설정 (Chapter 01 미리보기)

```bash
# 프로젝트 디렉토리 이동
cd /Users/yu-sun00/Desktop/mongodb/mongodb-learning

# Docker로 MongoDB 실행
docker-compose -f docker/docker-compose.yml up -d

# mongosh 접속
mongosh mongodb://localhost:27017

# 또는 MongoDB Compass 사용
# Connection String: mongodb://localhost:27017
```

### 2. Spring Boot 프로젝트 실행

```bash
./gradlew bootRun
```

### 3. 테스트 실행

```bash
./gradlew test
```

---

## 참고 자료

- [MongoDB Manual](https://www.mongodb.com/docs/manual/)
- [Spring Data MongoDB Reference](https://docs.spring.io/spring-data/mongodb/reference/)
- [MongoDB University (무료 강의)](https://learn.mongodb.com/)
- [MongoDB Aggregation Pipeline Builder](https://www.mongodb.com/docs/compass/current/aggregation-pipeline-builder/)
