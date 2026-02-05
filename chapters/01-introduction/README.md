# 01. MongoDB 소개 및 환경 설정

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다:
- MongoDB가 등장한 배경과 NoSQL의 필요성 이해
- Document 기반 데이터베이스의 특징과 장단점 파악
- Docker를 사용하여 MongoDB 컨테이너 실행 및 관리
- mongosh를 통한 MongoDB 접속 및 기본 명령어 실행
- MongoDB Compass GUI 도구 설치 및 사용

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 예시 코드 | `examples/mongosh/` | 완성된 참고용 코드 |
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |

---

## 핵심 개념

### 1. NoSQL의 등장 배경

**전통적인 RDBMS의 한계**

RDB는 수십 년간 데이터 관리의 표준이었지만, 다음과 같은 상황에서 한계를 보입니다:

| 상황 | RDBMS의 문제 | NoSQL의 접근 |
|------|-------------|-------------|
| **대용량 데이터** | 수직 확장(Scale-up)만 가능, 비용 급증 | 수평 확장(Scale-out), 저렴한 서버 추가 |
| **스키마 변경** | ALTER TABLE 필요, 다운타임 발생 | 스키마리스, 유연한 구조 변경 |
| **비정형 데이터** | 고정된 스키마로 표현 어려움 | JSON 형태로 자유로운 표현 |
| **읽기/쓰기 속도** | JOIN이 많으면 성능 저하 | 비정규화로 단일 쿼리 최적화 |

**NoSQL의 종류**

```mermaid
graph TD
    NoSQL[NoSQL Databases]
    NoSQL --> KV[Key-Value Store]
    NoSQL --> DOC[Document Store]
    NoSQL --> COL[Column-Family]
    NoSQL --> GRAPH[Graph Database]

    KV --> Redis
    KV --> DynamoDB
    DOC --> MongoDB
    DOC --> CouchDB
    COL --> Cassandra
    COL --> HBase
    GRAPH --> Neo4j

    style MongoDB fill:#4DB33D,stroke:#3FA037,color:#fff
```

### 2. MongoDB란 무엇인가?

MongoDB는 **Document 기반 NoSQL 데이터베이스**로, JSON과 유사한 BSON 형식으로 데이터를 저장합니다.

**핵심 특징**

| 특징 | 설명 |
|------|------|
| **Document 모델** | JSON 형태의 유연한 데이터 구조 |
| **스키마리스** | 고정된 스키마 없이 동적 필드 추가 가능 |
| **확장성** | Replica Set, Sharding을 통한 수평 확장 |
| **인덱싱** | B-tree 기반 다양한 인덱스 지원 |
| **쿼리 언어** | 강력한 MQL (MongoDB Query Language) |
| **Aggregation** | 복잡한 데이터 집계 파이프라인 |

**예시: RDB vs MongoDB 데이터 표현**

```sql
-- RDB: 정규화된 테이블 구조
-- users 테이블
id | name    | email
1  | 홍길동   | hong@test.com

-- addresses 테이블
id | user_id | city | zipcode
1  | 1       | 서울 | 12345
```

```javascript
// MongoDB: 임베디드 Document
{
    _id: ObjectId("507f1f77bcf86cd799439011"),
    name: "홍길동",
    email: "hong@test.com",
    address: {
        city: "서울",
        zipcode: "12345"
    },
    createdAt: ISODate("2024-01-01T00:00:00Z")
}
```

### 3. MongoDB의 장단점

**장점**

| 항목 | 설명 | 사용 시점 |
|------|------|----------|
| **유연한 스키마** | 필드 추가/삭제가 자유로움 | 요구사항이 자주 변하는 애플리케이션 |
| **빠른 개발** | 객체 모델과 DB 구조 일치 | 프로토타입, MVP 개발 |
| **수평 확장** | 샤딩으로 무한 확장 가능 | 대용량 데이터, 높은 트래픽 |
| **고성능 읽기** | 비정규화로 JOIN 제거 | 읽기 중심 애플리케이션 |

**단점**

| 항목 | 설명 | 대안/해결책 |
|------|------|-----------|
| **JOIN 제한** | $lookup 성능이 RDB JOIN보다 느림 | 비정규화, 애플리케이션 레벨 조인 |
| **데이터 중복** | 비정규화로 인한 중복 저장 | 업데이트 패턴 고려한 설계 |
| **트랜잭션** | Multi-doc 트랜잭션은 4.0+, 성능 오버헤드 | 단일 Document 원자성 활용 |
| **메모리 사용** | 인덱스 메모리 상주 필요 | 적절한 인덱스 설계, 메모리 증설 |

### 4. MongoDB 용어 매핑

**RDB 경험자를 위한 개념 비교**

```mermaid
graph LR
    subgraph RDBMS
        DB1[Database]
        TBL[Table]
        ROW[Row]
        COL[Column]
        PK[Primary Key]
    end

    subgraph MongoDB
        DB2[Database]
        COLL[Collection]
        DOC[Document]
        FLD[Field]
        ID[_id]
    end

    DB1 -.동일.-> DB2
    TBL -.유사.-> COLL
    ROW -.유사.-> DOC
    COL -.유사.-> FLD
    PK -.유사.-> ID

    style DB1 fill:#E8F5E9
    style DB2 fill:#E8F5E9
```

| RDB | MongoDB | 차이점 |
|-----|---------|--------|
| Database | Database | 동일한 개념 |
| Table | Collection | 스키마가 고정되지 않음 |
| Row | Document | JSON/BSON 형태 |
| Column | Field | 각 Document마다 다를 수 있음 |
| Primary Key | _id | 자동 생성 (ObjectId) |
| Index | Index | B-tree 기반, 개념 유사 |
| JOIN | $lookup / Embedding | 성능 특성 다름 |
| Transaction | Transaction | 4.0+, Replica Set 필요 |

---

## 실습 가이드

### Step 1: Docker로 MongoDB 실행

**프로젝트의 docker-compose.yml 확인**

이 프로젝트는 이미 MongoDB Docker 환경이 준비되어 있습니다.

파일 위치: `/Users/yu-sun00/Desktop/mongodb/docker/docker-compose.yml`

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:7.0
    container_name: mongodb-learning
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: admin123
      MONGO_INITDB_DATABASE: learning
    volumes:
      - mongodb_data:/data/db
    command: ["--auth"]

volumes:
  mongodb_data:
```

**MongoDB 컨테이너 실행**

```bash
# 프로젝트 루트 디렉토리로 이동
cd /Users/yu-sun00/Desktop/mongodb

# MongoDB 컨테이너 시작
docker-compose -f docker/docker-compose.yml up -d

# 컨테이너 상태 확인
docker ps | grep mongodb-learning
```

**예상 출력**

```
CONTAINER ID   IMAGE       COMMAND                  STATUS         PORTS
abc123def456   mongo:7.0   "docker-entrypoint.s…"   Up 2 seconds   0.0.0.0:27017->27017/tcp
```

**컨테이너 관리 명령어**

```bash
# 컨테이너 중지
docker-compose -f docker/docker-compose.yml stop

# 컨테이너 재시작
docker-compose -f docker/docker-compose.yml restart

# 컨테이너 삭제 (데이터 유지)
docker-compose -f docker/docker-compose.yml down

# 컨테이너와 볼륨 모두 삭제 (데이터 삭제)
docker-compose -f docker/docker-compose.yml down -v
```

### Step 2: mongosh 설치 및 접속

**mongosh란?**

MongoDB Shell (mongosh)은 MongoDB를 조작하는 대화형 JavaScript 인터페이스입니다.

**설치 방법**

```bash
# macOS (Homebrew)
brew install mongosh

# 설치 확인
mongosh --version
```

**MongoDB 접속**

```bash
# 기본 접속 (인증 없음)
mongosh mongodb://localhost:27017

# 인증 포함 접속 (이 프로젝트 설정)
mongosh mongodb://admin:admin123@localhost:27017
```

**접속 후 화면**

```
Current Mongosh Log ID: 65a1b2c3d4e5f6789012345
Connecting to:          mongodb://localhost:27017/?directConnection=true
Using MongoDB:          7.0.5
Using Mongosh:          2.1.1

test>
```

### Step 3: 기본 명령어 실습

**데이터베이스 관련 명령어**

```javascript
// 현재 데이터베이스 확인
db

// 모든 데이터베이스 목록 보기
show dbs

// 데이터베이스 선택 (없으면 자동 생성)
use learning

// 데이터베이스 삭제
db.dropDatabase()
```

**컬렉션 관련 명령어**

```javascript
// 현재 데이터베이스의 컬렉션 목록
show collections

// 컬렉션 생성 (명시적)
db.createCollection("users")

// 컬렉션 삭제
db.users.drop()
```

**간단한 데이터 삽입 및 조회**

```javascript
// 데이터 삽입 (컬렉션이 없으면 자동 생성)
db.users.insertOne({
    name: "홍길동",
    age: 30,
    email: "hong@test.com",
    createdAt: new Date()
})

// 모든 데이터 조회
db.users.find()

// 특정 조건 조회
db.users.find({ name: "홍길동" })

// 보기 좋게 포맷팅
db.users.find().pretty()
```

**헬퍼 명령어**

```javascript
// 서버 상태 확인
db.serverStatus()

// 서버 버전 확인
db.version()

// 현재 연결 정보
db.getMongo()

// 도움말
help
db.help()
db.users.help()
```

### Step 4: MongoDB Compass 설치 및 사용

**MongoDB Compass란?**

MongoDB의 공식 GUI 도구로, 시각적으로 데이터를 탐색하고 관리할 수 있습니다.

**설치**

1. [MongoDB Compass 다운로드](https://www.mongodb.com/try/download/compass)
2. 운영체제에 맞는 버전 선택 (macOS/Windows/Linux)
3. 설치 후 실행

**연결 설정**

```
Connection String: mongodb://admin:admin123@localhost:27017
```

**주요 기능**

| 기능 | 설명 |
|------|------|
| **데이터 탐색** | 컬렉션 데이터를 테이블/JSON으로 확인 |
| **쿼리 작성** | GUI로 필터 조건 설정, 실시간 결과 확인 |
| **인덱스 관리** | 인덱스 생성/삭제, 성능 분석 |
| **Aggregation Builder** | 파이프라인 시각적 구성 |
| **스키마 분석** | 컬렉션의 필드 타입 자동 분석 |
| **Explain Plan** | 쿼리 실행 계획 시각화 |

**Compass 사용 예시**

1. 왼쪽 패널에서 `learning` 데이터베이스 선택
2. `users` 컬렉션 클릭
3. Documents 탭에서 데이터 확인
4. Filter 입력: `{ age: { $gte: 30 } }`
5. Schema 탭에서 필드 분석 결과 확인

---

## 실습 문제

이 챕터의 mongosh 실습 문제와 솔루션은 다음 위치에 있습니다:

### 문제

1. **01-environment-check.js** - MongoDB 환경 확인
   - 파일: `problems/mongosh/01-environment-check.js`
   - 목표: MongoDB 버전, 데이터베이스 목록, 컬렉션 확인

2. **02-database-setup.js** - 학습용 데이터베이스 생성
   - 파일: `problems/mongosh/02-database-setup.js`
   - 목표: learning DB 생성 및 첫 문서 삽입

### 솔루션

1. **01-environment-check.js** - 솔루션
   - 파일: `solutions/mongosh/01-environment-check.js`
   - MongoDB 버전 확인, DB 나열, 연결 정보 조회

2. **02-database-setup.js** - 솔루션
   - 파일: `solutions/mongosh/02-database-setup.js`
   - insertOne(), insertMany() 사용법, _id 자동 생성

---

## 학습 순서

1. 이 README로 개념 학습
2. `examples/mongosh/` 예시 코드 실행해보기
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고

---

## 핵심 정리

### RDB 경험자를 위한 핵심 비교

| 관점 | RDBMS | MongoDB | 선택 기준 |
|------|-------|---------|----------|
| **데이터 모델** | 정규화된 테이블 | 비정규화된 Document | 읽기 패턴 중심 설계 |
| **스키마** | 고정, 엄격 | 유연, 동적 | 요구사항 변경 빈도 |
| **JOIN** | 강력, 효율적 | 제한적 ($lookup) | JOIN 빈도와 복잡도 |
| **트랜잭션** | 완벽 지원 | 4.0+, 제한적 | 트랜잭션 요구사항 |
| **확장성** | 수직 확장 | 수평 확장 | 데이터 규모와 비용 |
| **쿼리** | SQL | MQL (JSON) | 팀의 학습 곡선 |

### 환경 구성 체크리스트

- [ ] Docker 설치 및 MongoDB 컨테이너 실행
- [ ] mongosh 설치 및 접속 성공
- [ ] 기본 명령어 (`show dbs`, `use`, `show collections`) 실습
- [ ] 간단한 데이터 삽입 및 조회 테스트
- [ ] MongoDB Compass 설치 및 GUI 연결 확인

---

## 확인 문제

### 1. 개념 이해

**Q1. MongoDB가 RDBMS보다 유리한 상황을 3가지 이상 설명하세요.**

<details>
<summary>정답 확인</summary>

1. **스키마가 자주 변경되는 경우**: ALTER TABLE 없이 즉시 필드 추가 가능
2. **대용량 데이터 처리**: 수평 확장(샤딩)으로 저렴하게 용량 증설
3. **읽기 성능 최적화**: 비정규화로 JOIN 없이 단일 쿼리로 데이터 조회
4. **비정형 데이터**: JSON 형태로 자유로운 구조 표현 (예: 다양한 속성의 상품)
5. **빠른 개발**: 객체 모델과 DB 구조가 일치하여 ORM 불필요

</details>

**Q2. 다음 상황에 MongoDB와 RDBMS 중 어느 것이 적합한지 판단하고 이유를 설명하세요.**

- 상황 1: 은행 계좌 이체 시스템
- 상황 2: 소셜 미디어 게시물 저장
- 상황 3: 전자상거래 주문 이력

<details>
<summary>정답 확인</summary>

**상황 1 (은행 계좌 이체)**: **RDBMS** 추천
- 이유: 강력한 ACID 트랜잭션이 필수적이며, 데이터 일관성이 최우선
- MongoDB도 트랜잭션을 지원하지만, 금융 도메인은 성숙한 RDBMS가 안전

**상황 2 (소셜 미디어 게시물)**: **MongoDB** 추천
- 이유: 스키마가 유동적 (텍스트/이미지/동영상/링크 등), 읽기 성능 중요, 대용량 확장 필요

**상황 3 (전자상거래 주문)**: **상황에 따라 다름**
- MongoDB: 주문 Document에 상품 정보를 임베딩하면 조회 성능 우수
- RDBMS: 재고 관리, 복잡한 쿼리(매출 분석)가 중요하면 적합

</details>

### 2. 실습 확인

**Q3. mongosh에서 다음 작업을 수행하세요.**

```javascript
// 1. 'test_db' 데이터베이스 생성 및 선택
// 2. 'products' 컬렉션에 2개의 상품 데이터 삽입
//    - 상품명, 가격, 재고, 등록일 포함
// 3. 모든 상품 조회
// 4. 가격이 10000 이상인 상품만 조회
```

<details>
<summary>정답 확인</summary>

```javascript
// 1. 데이터베이스 선택
use test_db

// 2. 상품 데이터 삽입
db.products.insertMany([
    {
        name: "노트북",
        price: 1500000,
        stock: 10,
        registeredAt: new Date()
    },
    {
        name: "마우스",
        price: 25000,
        stock: 50,
        registeredAt: new Date()
    }
])

// 3. 모든 상품 조회
db.products.find()

// 4. 가격 필터 조회
db.products.find({ price: { $gte: 10000 } })
```

</details>

**Q4. docker-compose 명령어를 사용하여 MongoDB 컨테이너를 중지하고 다시 시작하세요. 데이터가 유지되는지 확인하세요.**

<details>
<summary>정답 확인</summary>

```bash
# 컨테이너 중지
docker-compose -f docker/docker-compose.yml stop

# 컨테이너 재시작
docker-compose -f docker/docker-compose.yml start

# mongosh 접속 후 데이터 확인
mongosh mongodb://admin:admin123@localhost:27017
use test_db
db.products.find()
# 이전에 삽입한 데이터가 그대로 있어야 함

# 이유: docker-compose.yml에 볼륨이 설정되어 있어 데이터가 영속화됨
# volumes:
#   - mongodb_data:/data/db
```

</details>

---

## 다음 단계

다음 챕터에서는 **Document Model과 BSON**을 학습합니다.

MongoDB의 핵심인 Document 구조와 BSON 타입을 깊이 이해하고, RDB의 테이블 설계를 Document로 변환하는 방법을 배웁니다.

**다음 챕터 주요 내용**
- JSON vs BSON 차이점
- ObjectId 생성 규칙
- Embedded Document vs Reference
- 스키마리스 특성의 장단점

→ [Chapter 02: Document Model과 BSON](../02-document-model/README.md)

---

## 추가 학습 자료

### 공식 문서
- [MongoDB Manual - Introduction](https://www.mongodb.com/docs/manual/introduction/)
- [MongoDB Architecture Guide](https://www.mongodb.com/docs/manual/core/databases-and-collections/)
- [mongosh Reference](https://www.mongodb.com/docs/mongodb-shell/)

### 추천 강의
- [MongoDB University - M001: MongoDB Basics](https://learn.mongodb.com/courses/m001-mongodb-basics)
- [MongoDB University - M121: The MongoDB Aggregation Framework](https://learn.mongodb.com/learning-paths/introduction-to-mongodb)

### 커뮤니티
- [MongoDB Community Forums](https://www.mongodb.com/community/forums/)
- [Stack Overflow - mongodb tag](https://stackoverflow.com/questions/tagged/mongodb)

---

**학습 시간**: 약 2시간
**난이도**: ⭐ (Simple)
**실습 유형**: Shell (mongosh + Docker)
