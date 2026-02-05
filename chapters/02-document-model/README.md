# 02. Document Model과 BSON

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- JSON과 BSON의 차이점을 설명하고 BSON 타입을 활용할 수 있습니다
- Document 구조와 중첩(embedded) Document를 설계할 수 있습니다
- Collection과 Database의 스키마리스 특성을 이해합니다
- RDB 테이블 설계를 Document 모델로 변환하는 사고방식을 습득합니다
- _id 필드와 ObjectId 생성 규칙을 이해하고 활용합니다

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 01: MongoDB 소개 및 환경 설정](../01-introduction/README.md)

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 예시 코드 | `examples/mongosh/` | 완성된 참고용 코드 |
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |

---

## 핵심 개념

### 1. JSON vs BSON

MongoDB는 데이터를 **BSON**(Binary JSON) 형태로 저장합니다. JSON과 BSON의 차이를 이해하는 것이 중요합니다.

```mermaid
graph LR
    A[애플리케이션<br/>JSON] -->|mongosh/driver| B[MongoDB<br/>BSON 저장]
    B -->|조회| A

    style A fill:#e3f2fd
    style B fill:#fff3e0
```

**JSON (JavaScript Object Notation)**
- 텍스트 기반 데이터 교환 포맷
- 사람이 읽기 쉬움 (Human-readable)
- 타입: string, number, boolean, null, array, object

**BSON (Binary JSON)**
- 바이너리 인코딩된 JSON
- 빠른 파싱과 순회 (Traversal)
- JSON에 없는 추가 타입 지원: ObjectId, Date, Binary, Decimal128, 등

| 특성 | JSON | BSON |
|------|------|------|
| 형식 | 텍스트 | 바이너리 |
| 크기 | 작음 (압축됨) | 큰 편 (타입 정보 포함) |
| 파싱 속도 | 느림 | 빠름 |
| 타입 | 6가지 | 20+ 가지 |
| 날짜 타입 | 없음 (문자열 처리) | Date 타입 존재 |

**예시: JSON 표현**
```json
{
  "name": "홍길동",
  "age": 30,
  "createdAt": "2024-02-01T10:00:00Z"
}
```

**예시: BSON 저장 (내부)**
```javascript
// mongosh에서 확인
db.users.insertOne({
    name: "홍길동",
    age: 30,
    createdAt: new Date("2024-02-01T10:00:00Z")  // BSON Date 타입
})
```

---

### 2. BSON 주요 타입

MongoDB는 다양한 BSON 타입을 제공합니다. RDB의 데이터 타입과 비교하면서 이해하세요.

#### BSON 타입 전체 목록

| BSON 타입 | 설명 | RDB 유사 타입 | mongosh 예시 |
|-----------|------|---------------|-------------|
| **String** | UTF-8 문자열 | VARCHAR, TEXT | `"홍길동"` |
| **Int32** | 32비트 정수 | INT | `123` |
| **Int64** | 64비트 정수 (Long) | BIGINT | `NumberLong("9223372036854775807")` |
| **Double** | 64비트 부동소수점 | DOUBLE | `3.14` |
| **Decimal128** | 고정밀도 소수 (금융) | DECIMAL | `NumberDecimal("99.99")` |
| **Boolean** | true/false | BOOLEAN | `true`, `false` |
| **Date** | UTC 밀리초 타임스탬프 | DATETIME, TIMESTAMP | `new Date()`, `ISODate()` |
| **ObjectId** | 12바이트 유니크 식별자 | (PRIMARY KEY) | `ObjectId("507f1f77bcf86cd799439011")` |
| **Array** | 배열 | (JOIN 테이블로 구현) | `[1, 2, 3]` |
| **Object** | 중첩 Document | (JOIN 테이블로 구현) | `{ city: "서울" }` |
| **Null** | null 값 | NULL | `null` |
| **Binary** | 바이너리 데이터 | BLOB, BYTEA | `BinData(0, "base64==")` |
| **Regular Expression** | 정규식 | (애플리케이션 레벨) | `/pattern/i` |
| **Timestamp** | 내부용 타임스탬프 | (복제 로그용) | `Timestamp(1638360000, 1)` |

#### 가장 중요한 타입 상세 설명

**ObjectId**

MongoDB의 Primary Key 역할을 하는 12바이트 유니크 식별자입니다.

```mermaid
graph LR
    A[ObjectId<br/>12 bytes] --> B[4 bytes<br/>Timestamp]
    A --> C[5 bytes<br/>Random Value]
    A --> D[3 bytes<br/>Counter]

    style A fill:#e1f5fe
    style B fill:#fff3e0
    style C fill:#f3e5f5
    style D fill:#e8f5e9
```

**구조:**
- 4 bytes: Unix 타임스탬프 (생성 시간)
- 5 bytes: 랜덤 값 (프로세스 식별자 포함)
- 3 bytes: 카운터 (동일 초에 생성된 문서 구분)

**예시:**
```javascript
// ObjectId 생성
const id = ObjectId()  // ObjectId("65b5c8f4a1b2c3d4e5f6a7b8")

// ObjectId에서 생성 시간 추출
id.getTimestamp()  // ISODate("2024-02-01T10:15:00.000Z")

// 문자열로 변환
id.toString()  // "65b5c8f4a1b2c3d4e5f6a7b8"

// 특정 ObjectId로 생성
ObjectId("507f1f77bcf86cd799439011")
```

**Date vs Timestamp**

- **Date**: 애플리케이션 데이터용 (생성일, 수정일 등)
- **Timestamp**: MongoDB 내부 복제 로그용 (사용자 직접 사용 X)

```javascript
// Date 타입 (권장)
{
    createdAt: new Date(),           // 현재 시간
    updatedAt: ISODate("2024-02-01") // 특정 시간
}

// Timestamp 타입 (내부용, 사용 자제)
{
    ts: Timestamp(1638360000, 1)
}
```

**Decimal128 (금융 데이터)**

부동소수점 오차 없이 정확한 소수 계산이 필요한 경우 사용합니다.

```javascript
// Double (부동소수점 오차 발생 가능)
{ price: 19.99 }  // 19.990000000000002 같은 오차 가능

// Decimal128 (정확한 소수 표현)
{ price: NumberDecimal("19.99") }  // 금융, 통화 데이터에 필수
```

---

### 3. Document 구조

Document는 필드(field)와 값(value)의 쌍으로 구성된 JSON 형태의 데이터입니다.

#### RDB와 비교

```mermaid
graph TB
    subgraph RDB["RDB (테이블)"]
        T1[users 테이블]
        T1 --> R1[Row 1: id=1, name='홍길동', age=30]
        T1 --> R2[Row 2: id=2, name='김철수', age=25]
    end

    subgraph MongoDB["MongoDB (컬렉션)"]
        C1[users 컬렉션]
        C1 --> D1["Document 1: {_id:..., name:'홍길동', age:30}"]
        C1 --> D2["Document 2: {_id:..., name:'김철수', age:25, email:'kim@test.com'}"]
    end

    style T1 fill:#e3f2fd
    style C1 fill:#fff3e0
```

| RDB | MongoDB | 특징 |
|-----|---------|------|
| **Database** | **Database** | 동일한 개념 |
| **Table** | **Collection** | 스키마리스 (유연한 구조) |
| **Row** | **Document** | JSON/BSON 형태 |
| **Column** | **Field** | 중첩 가능, 배열 가능 |
| **Primary Key** | **_id** | 자동 생성 (ObjectId) |

#### 기본 Document 예시

```javascript
// 단순 Document
{
    _id: ObjectId("65b5c8f4a1b2c3d4e5f6a7b8"),
    name: "홍길동",
    age: 30,
    email: "hong@example.com",
    active: true,
    createdAt: ISODate("2024-02-01T10:00:00Z")
}
```

#### 중첩(Embedded) Document

MongoDB의 핵심 강점은 **중첩 구조**를 통한 비정규화입니다.

```javascript
// RDB에서는 addresses 테이블로 JOIN 필요
// MongoDB에서는 Document 안에 포함
{
    _id: ObjectId("..."),
    name: "홍길동",
    age: 30,
    address: {                    // embedded document
        city: "서울",
        district: "강남구",
        zipcode: "06000",
        coordinates: {
            lat: 37.4979,
            lng: 127.0276
        }
    },
    contacts: [                   // array of embedded documents
        { type: "email", value: "hong@example.com" },
        { type: "phone", value: "010-1234-5678" }
    ]
}
```

**중첩 Document의 장점:**
- 한 번의 쿼리로 모든 데이터 조회 (JOIN 불필요)
- 연관 데이터를 원자적으로 업데이트 가능
- 읽기 성능 최적화

**중첩 Document의 단점:**
- Document 크기 제한 (16MB)
- 중복 데이터 발생 가능
- 깊은 중첩은 쿼리 복잡도 증가

---

### 4. Collection과 Database

#### Database

여러 Collection을 담는 논리적 컨테이너입니다.

```javascript
// Database 생성 (명시적 생성 불필요, 사용 시 자동 생성)
use mydb

// 현재 Database 확인
db

// Database 목록 조회
show dbs  // 데이터가 있는 DB만 표시됨
```

#### Collection

Document를 담는 컨테이너입니다. RDB의 테이블과 유사하지만 **스키마리스** 특성이 있습니다.

```javascript
// Collection 생성 (명시적 생성 불필요, insertOne 시 자동 생성)
db.createCollection("users")

// Collection 목록 조회
show collections

// Collection 삭제
db.users.drop()
```

#### 스키마리스 (Schema-less) 특성

MongoDB Collection은 고정된 스키마가 없습니다. 동일 Collection 내 Document들이 다른 필드를 가질 수 있습니다.

```javascript
// users 컬렉션에 다양한 구조의 Document 삽입 가능
db.users.insertMany([
    {
        _id: 1,
        name: "홍길동",
        age: 30
    },
    {
        _id: 2,
        name: "김철수",
        age: 25,
        email: "kim@test.com",  // 추가 필드
        hobbies: ["독서", "운동"]  // 배열 필드
    },
    {
        _id: 3,
        username: "이영희",  // 다른 필드명 (name 대신 username)
        level: "gold",       // 전혀 다른 필드
        address: { city: "부산" }  // 중첩 Document
    }
])
```

**스키마리스의 장점:**
- 애플리케이션 변경에 유연하게 대응 (필드 추가/제거 자유)
- 다형성(Polymorphism) 데이터 저장 가능
- 마이그레이션 부담 감소

**스키마리스의 단점:**
- 데이터 무결성 보장 어려움 (애플리케이션 레벨에서 검증 필요)
- 예상치 못한 필드로 인한 버그 발생 가능

**해결책: 스키마 검증 (Schema Validation)**

```javascript
// Collection 생성 시 JSON Schema 기반 검증 규칙 지정
db.createCollection("users", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "email", "age"],
            properties: {
                name: {
                    bsonType: "string",
                    description: "must be a string and is required"
                },
                email: {
                    bsonType: "string",
                    pattern: "^.+@.+\..+$",
                    description: "must be a valid email"
                },
                age: {
                    bsonType: "int",
                    minimum: 0,
                    maximum: 120,
                    description: "must be an integer between 0 and 120"
                }
            }
        }
    },
    validationLevel: "moderate",  // strict (모든 insert/update) 또는 moderate (insert만)
    validationAction: "error"     // error (거부) 또는 warn (경고만)
})
```

---

### 5. RDB 설계를 Document로 변환하는 사고방식

MongoDB를 효과적으로 사용하려면 RDB 설계 패러다임에서 벗어나야 합니다.

#### 패러다임 전환

```mermaid
graph TB
    subgraph RDB["RDB 설계 사고방식"]
        R1[정규화]
        R2[테이블 분리]
        R3[JOIN으로 조회]
        R1 --> R2 --> R3
    end

    subgraph MongoDB["MongoDB 설계 사고방식"]
        M1[접근 패턴 우선]
        M2[비정규화 고려]
        M3[한 번에 조회]
        M1 --> M2 --> M3
    end

    style RDB fill:#e3f2fd
    style MongoDB fill:#fff3e0
```

| 설계 원칙 | RDB | MongoDB |
|----------|-----|---------|
| **시작점** | 데이터 정규화 (3NF) | 애플리케이션 접근 패턴 |
| **데이터 중복** | 최소화 (정규화) | 허용 (읽기 최적화) |
| **관계 표현** | Foreign Key + JOIN | Embedding 또는 Referencing |
| **스키마 변경** | ALTER TABLE (비용 큼) | 필드 추가/제거 (유연) |
| **읽기 vs 쓰기** | 균형 | 읽기 패턴 최적화 우선 |

#### 예제: 블로그 시스템 설계

**RDB 설계 (정규화)**

```sql
-- 테이블 1: posts
CREATE TABLE posts (
    id INT PRIMARY KEY,
    title VARCHAR(255),
    content TEXT,
    author_id INT,
    created_at TIMESTAMP
);

-- 테이블 2: comments
CREATE TABLE comments (
    id INT PRIMARY KEY,
    post_id INT,
    user_id INT,
    text TEXT,
    created_at TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts(id)
);

-- 테이블 3: tags
CREATE TABLE tags (
    id INT PRIMARY KEY,
    name VARCHAR(50)
);

-- 테이블 4: post_tags (Many-to-Many)
CREATE TABLE post_tags (
    post_id INT,
    tag_id INT,
    PRIMARY KEY (post_id, tag_id)
);

-- 조회: 3개 테이블 JOIN 필요
SELECT p.*, c.*, t.name
FROM posts p
LEFT JOIN comments c ON p.id = c.post_id
LEFT JOIN post_tags pt ON p.id = pt.post_id
LEFT JOIN tags t ON pt.tag_id = t.id
WHERE p.id = 1;
```

**MongoDB 설계 (비정규화 - Embedding)**

```javascript
// 단일 Document에 모든 연관 데이터 포함
{
    _id: ObjectId("..."),
    title: "MongoDB 설계 가이드",
    content: "MongoDB를 사용할 때는...",
    author: {                        // embedded document
        _id: ObjectId("..."),
        name: "홍길동",
        email: "hong@example.com"
    },
    tags: ["MongoDB", "NoSQL", "Database"],  // array
    comments: [                      // array of embedded documents
        {
            _id: ObjectId("..."),
            userId: ObjectId("..."),
            username: "김철수",
            text: "좋은 글입니다!",
            createdAt: ISODate("2024-02-01T10:00:00Z")
        },
        {
            _id: ObjectId("..."),
            userId: ObjectId("..."),
            username: "이영희",
            text: "많은 도움이 되었습니다.",
            createdAt: ISODate("2024-02-01T11:00:00Z")
        }
    ],
    createdAt: ISODate("2024-02-01T09:00:00Z"),
    viewCount: 150
}

// 조회: 한 번의 쿼리로 모든 데이터 획득
db.posts.findOne({ _id: ObjectId("...") })
```

#### Embedding vs Referencing 선택 기준

| 기준 | Embedding (중첩) | Referencing (참조) |
|------|------------------|-------------------|
| **관계 타입** | One-to-Few (1:적음) | One-to-Many (1:많음), Many-to-Many |
| **데이터 크기** | 작음 (16MB 이내) | 크거나 무제한 |
| **접근 패턴** | 함께 읽음 | 독립적으로 읽음 |
| **업데이트 빈도** | 낮음 | 높음 (독립적 업데이트) |
| **데이터 중복** | 허용 가능 | 중복 최소화 필요 |

**예시: Referencing 방식**

```javascript
// posts 컬렉션
{
    _id: ObjectId("post1"),
    title: "MongoDB 설계 가이드",
    authorId: ObjectId("author1"),  // 참조
    tagIds: [                        // 참조 배열
        ObjectId("tag1"),
        ObjectId("tag2")
    ]
}

// users 컬렉션
{
    _id: ObjectId("author1"),
    name: "홍길동",
    email: "hong@example.com"
}

// tags 컬렉션
{
    _id: ObjectId("tag1"),
    name: "MongoDB"
}

// 조회: 애플리케이션에서 여러 번 쿼리 또는 $lookup 사용
const post = db.posts.findOne({ _id: ObjectId("post1") })
const author = db.users.findOne({ _id: post.authorId })
```

---

### 6. _id 필드와 ObjectId

모든 MongoDB Document는 **_id** 필드를 필수로 가져야 합니다.

#### _id 필드 특성

- **유니크**: Collection 내에서 고유해야 함
- **불변(Immutable)**: 생성 후 변경 불가 (업데이트 시도하면 에러)
- **인덱스**: 자동으로 Primary Index 생성
- **타입**: 모든 BSON 타입 가능 (주로 ObjectId 사용)

#### _id 생성 방식

```javascript
// 1. 자동 생성 (권장)
db.users.insertOne({
    name: "홍길동",
    age: 30
})
// 결과: { _id: ObjectId("65b5c8f4a1b2c3d4e5f6a7b8"), name: "홍길동", age: 30 }

// 2. 수동 지정 (ObjectId)
db.users.insertOne({
    _id: ObjectId("507f1f77bcf86cd799439011"),
    name: "김철수",
    age: 25
})

// 3. 수동 지정 (다른 타입)
db.users.insertOne({
    _id: 1,  // Int
    name: "이영희"
})

db.users.insertOne({
    _id: "user_12345",  // String
    name: "박민수"
})

db.users.insertOne({
    _id: UUID(),  // UUID
    name: "최지훈"
})
```

#### ObjectId 활용

```javascript
// 특정 시간 이후 생성된 Document 조회
const targetTime = new Date("2024-02-01T00:00:00Z")
const targetObjectId = ObjectId(Math.floor(targetTime.getTime() / 1000).toString(16) + "0000000000000000")

db.users.find({ _id: { $gte: targetObjectId } })

// ObjectId에서 생성 시간 추출
const doc = db.users.findOne()
doc._id.getTimestamp()  // ISODate("2024-02-01T10:15:00.000Z")
```

---

## 핵심 정리

| 개념 | 설명 | 사용 시점 |
|------|------|----------|
| **BSON** | JSON의 바이너리 인코딩, 추가 타입 지원 | MongoDB 내부 저장 형식 |
| **ObjectId** | 12바이트 유니크 식별자, 타임스탬프 포함 | _id 기본값, 분산 환경에서 충돌 없이 생성 |
| **Embedded Document** | Document 안에 중첩된 Document | 1:Few 관계, 함께 조회되는 데이터 |
| **Array** | 배열 타입 필드 | 다중 값, 중첩 Document 목록 |
| **스키마리스** | 고정 스키마 없이 유연한 구조 | 빠른 프로토타이핑, 다형성 데이터 |
| **Schema Validation** | JSON Schema 기반 검증 | 데이터 무결성 필요 시 |
| **Embedding vs Referencing** | 비정규화 vs 정규화 | 읽기 패턴에 따라 선택 |

---

## 실습 가이드

### 실습 환경 준비

```bash
# MongoDB 컨테이너 실행 (Chapter 01에서 이미 실행했다면 생략)
cd /Users/yu-sun00/Desktop/mongodb
docker-compose -f docker/docker-compose.yml up -d

# mongosh 접속
mongosh mongodb://localhost:27017

# 실습용 Database 생성
use learning
```

### 실습 1: BSON 타입 탐구

다양한 BSON 타입을 직접 삽입하고 확인해봅니다.

```javascript
// learning.bson_types 컬렉션 생성 및 데이터 삽입
db.bson_types.insertOne({
    // 문자열
    stringField: "안녕하세요",

    // 숫자
    int32Field: 123,
    int64Field: NumberLong("9223372036854775807"),
    doubleField: 3.14159,
    decimalField: NumberDecimal("99.99"),

    // 날짜
    dateField: new Date(),
    isoDateField: ISODate("2024-02-01T10:00:00Z"),

    // 불리언
    booleanField: true,

    // ObjectId
    objectIdField: ObjectId(),

    // 배열
    arrayField: [1, 2, 3, 4, 5],
    mixedArrayField: ["문자열", 123, true, new Date()],

    // 중첩 Document
    embeddedField: {
        nestedString: "중첩된 값",
        nestedNumber: 42
    },

    // null
    nullField: null,

    // 정규식
    regexField: /pattern/i
})

// 삽입된 Document 조회
db.bson_types.findOne()

// 특정 필드 타입 확인
db.bson_types.findOne({}, { int64Field: 1, decimalField: 1 })
```

**확인 문제:**
1. Double과 Decimal128의 차이는 무엇인가요?
2. Date와 Timestamp의 차이는 무엇인가요?
3. ObjectId는 몇 바이트이고 어떤 정보를 포함하나요?

### 실습 2: Embedded Document 설계

사용자와 주소 정보를 중첩 구조로 설계합니다.

```javascript
// RDB 방식 (정규화)
// users 테이블: id, name, email
// addresses 테이블: id, user_id, city, zipcode (FK 참조)

// MongoDB 방식 (비정규화 - Embedding)
db.users.insertMany([
    {
        name: "홍길동",
        email: "hong@example.com",
        age: 30,
        address: {                // embedded document
            city: "서울",
            district: "강남구",
            street: "테헤란로 123",
            zipcode: "06000",
            coordinates: {
                lat: 37.4979,
                lng: 127.0276
            }
        },
        contacts: [               // array of embedded documents
            { type: "mobile", value: "010-1234-5678" },
            { type: "email", value: "hong@example.com" },
            { type: "work", value: "02-1234-5678" }
        ],
        createdAt: new Date()
    },
    {
        name: "김철수",
        email: "kim@example.com",
        age: 25,
        address: {
            city: "부산",
            district: "해운대구",
            street: "해운대로 456",
            zipcode: "48000"
        },
        contacts: [
            { type: "mobile", value: "010-9876-5432" }
        ],
        createdAt: new Date()
    }
])

// 조회: 한 번의 쿼리로 모든 데이터 획득
db.users.findOne({ name: "홍길동" })

// 중첩 필드 쿼리 (dot notation)
db.users.find({ "address.city": "서울" })

// 배열 요소 쿼리
db.users.find({ "contacts.type": "mobile" })
```

**확인 문제:**
1. Embedding 방식의 장단점은 무엇인가요?
2. 중첩 Document에서 특정 필드만 조회하려면 어떻게 해야 하나요?

### 실습 3: 스키마리스 특성 체험

동일 Collection에 다른 구조의 Document를 삽입합니다.

```javascript
// products 컬렉션: 다양한 상품 타입
db.products.insertMany([
    // 전자제품
    {
        type: "electronics",
        name: "노트북",
        brand: "Apple",
        model: "MacBook Pro 14",
        price: NumberDecimal("2490000"),
        specs: {
            cpu: "M3 Pro",
            ram: "18GB",
            storage: "512GB SSD"
        },
        warranty: 12  // months
    },
    // 의류
    {
        type: "clothing",
        name: "티셔츠",
        brand: "Nike",
        price: NumberDecimal("39000"),
        sizes: ["S", "M", "L", "XL"],
        colors: ["black", "white", "navy"],
        material: "cotton 100%"
        // specs, warranty 필드 없음
    },
    // 식품
    {
        type: "food",
        name: "유기농 사과",
        price: NumberDecimal("15000"),
        weight: "1kg",
        origin: "국산",
        expiryDate: ISODate("2024-03-01"),
        organic: true
        // brand, specs 필드 없음
    }
])

// 모든 상품 조회
db.products.find()

// 특정 필드가 존재하는 Document만 조회
db.products.find({ specs: { $exists: true } })

// 특정 타입만 조회
db.products.find({ type: "electronics" })
```

**확인 문제:**
1. 스키마리스의 장점은 무엇인가요?
2. 스키마리스 환경에서 데이터 일관성을 어떻게 보장하나요?

### 실습 4: Schema Validation 적용

주문(orders) 컬렉션에 스키마 검증 규칙을 적용합니다.

```javascript
// 스키마 검증 규칙이 있는 컬렉션 생성
db.createCollection("orders", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["customerId", "items", "totalAmount", "status"],
            properties: {
                customerId: {
                    bsonType: "objectId",
                    description: "customerId is required and must be an ObjectId"
                },
                items: {
                    bsonType: "array",
                    minItems: 1,
                    items: {
                        bsonType: "object",
                        required: ["productId", "quantity", "price"],
                        properties: {
                            productId: { bsonType: "objectId" },
                            quantity: { bsonType: "int", minimum: 1 },
                            price: { bsonType: "decimal" }
                        }
                    }
                },
                totalAmount: {
                    bsonType: "decimal",
                    minimum: 0,
                    description: "totalAmount must be a non-negative decimal"
                },
                status: {
                    enum: ["pending", "processing", "completed", "cancelled"],
                    description: "status must be one of the enum values"
                },
                orderDate: {
                    bsonType: "date"
                }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
})

// 유효한 Document 삽입 (성공)
db.orders.insertOne({
    customerId: ObjectId(),
    items: [
        { productId: ObjectId(), quantity: 2, price: NumberDecimal("50000") },
        { productId: ObjectId(), quantity: 1, price: NumberDecimal("30000") }
    ],
    totalAmount: NumberDecimal("130000"),
    status: "pending",
    orderDate: new Date()
})

// 유효하지 않은 Document 삽입 시도 (실패 - 필수 필드 누락)
db.orders.insertOne({
    customerId: ObjectId(),
    items: []  // minItems 위반
})
// 에러: Document failed validation

// 유효하지 않은 Document 삽입 시도 (실패 - enum 위반)
db.orders.insertOne({
    customerId: ObjectId(),
    items: [
        { productId: ObjectId(), quantity: 1, price: NumberDecimal("10000") }
    ],
    totalAmount: NumberDecimal("10000"),
    status: "invalid_status"  // enum 위반
})
// 에러: Document failed validation
```

**확인 문제:**
1. Schema Validation을 언제 사용하면 좋을까요?
2. validationLevel의 "strict"와 "moderate"의 차이는 무엇인가요?

### 실습 5: ObjectId 활용

ObjectId의 특성을 활용한 쿼리를 작성합니다.

```javascript
// 테스트 데이터 생성
db.logs.insertMany([
    { message: "서버 시작", level: "info", timestamp: new Date("2024-02-01T09:00:00Z") },
    { message: "사용자 로그인", level: "info", timestamp: new Date("2024-02-01T10:00:00Z") },
    { message: "에러 발생", level: "error", timestamp: new Date("2024-02-01T11:00:00Z") },
    { message: "사용자 로그아웃", level: "info", timestamp: new Date("2024-02-01T12:00:00Z") }
])

// ObjectId에서 생성 시간 추출
const doc = db.logs.findOne()
print("Document created at:", doc._id.getTimestamp())

// 특정 시간 이후 생성된 Document 조회
// 2024-02-01 10:00:00 이후 생성된 로그만 조회
const targetDate = new Date("2024-02-01T10:00:00Z")
const targetObjectId = ObjectId(Math.floor(targetDate.getTime() / 1000).toString(16) + "0000000000000000")

db.logs.find({ _id: { $gte: targetObjectId } })

// 커스텀 _id 사용 (자연 키)
db.countries.insertMany([
    { _id: "KR", name: "대한민국", capital: "서울" },
    { _id: "US", name: "미국", capital: "워싱턴 D.C." },
    { _id: "JP", name: "일본", capital: "도쿄" }
])

// _id로 직접 조회 (매우 빠름)
db.countries.findOne({ _id: "KR" })
```

**확인 문제:**
1. ObjectId가 분산 환경에서 유리한 이유는 무엇인가요?
2. 언제 커스텀 _id를 사용하면 좋을까요?

---

## 실습 문제

이 챕터의 mongosh 실습 문제와 솔루션은 다음 위치에 있습니다:

### 문제

1. **01-bson-types.js** - BSON 타입 활용
   - 파일: `problems/mongosh/01-bson-types.js`
   - 목표: 다양한 BSON 타입을 포함하는 상품 Document 작성

2. **02-nested-document.js** - 중첩 Document 설계
   - 파일: `problems/mongosh/02-nested-document.js`
   - 목표: 사용자 프로필의 중첩 구조 설계

3. **03-schema-validation.js** - Schema Validation 적용
   - 파일: `problems/mongosh/03-schema-validation.js`
   - 목표: JSON Schema로 주문 컬렉션 검증

### 솔루션

1. **01-bson-types.js** - BSON 타입 해답
   - 파일: `solutions/mongosh/01-bson-types.js`
   - 금융 데이터(Decimal128), 날짜, 배열, 중첩 구조

2. **02-nested-document.js** - 중첩 Document 해답
   - 파일: `solutions/mongosh/02-nested-document.js`
   - 주소, 취미, 연락처를 중첩한 사용자 프로필

3. **03-schema-validation.js** - Schema Validation 해답
   - 파일: `solutions/mongosh/03-schema-validation.js`
   - 주문 스키마 검증 및 테스트 케이스

---

## 학습 순서

1. 이 README로 개념 학습
2. `examples/mongosh/` 예시 코드 실행해보기
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고

---

## 확인 문제

다음 질문에 답해보세요. (답변은 실습을 통해 직접 확인하세요)

### 이론 문제

1. **JSON과 BSON의 차이점을 3가지 이상 설명하세요.**

2. **다음 BSON 타입을 설명하세요.**
   - ObjectId
   - Decimal128
   - Date vs Timestamp

3. **Embedded Document의 장단점을 각각 2가지 이상 설명하세요.**

4. **스키마리스의 장점을 3가지, 단점을 2가지 설명하세요.**

5. **RDB 설계와 MongoDB 설계의 시작점 차이를 설명하세요.**

### 실습 문제

**문제 1: BSON 타입 활용**

다음 요구사항을 만족하는 `products` Document를 설계하고 삽입하세요.

- 상품명 (문자열)
- 가격 (금융 데이터 - 정확한 소수점 필요)
- 재고 수량 (32비트 정수)
- 등록일 (날짜)
- 태그 배열 (문자열 배열)

<details>
<summary>해답 보기</summary>

```javascript
db.products.insertOne({
    name: "무선 이어폰",
    price: NumberDecimal("89000.99"),  // Decimal128 사용
    stock: NumberInt(150),              // Int32 명시적 지정
    registeredAt: new Date(),           // Date 타입
    tags: ["전자제품", "오디오", "무선"]  // Array
})
```
</details>

**문제 2: Embedded vs Referencing**

블로그 포스트와 댓글 관계를 다음 두 가지 방식으로 설계하세요.

1. Embedding 방식
2. Referencing 방식

각 방식의 장단점을 비교하세요.

<details>
<summary>해답 보기</summary>

```javascript
// 1. Embedding 방식
db.posts_embedded.insertOne({
    title: "MongoDB 학습기",
    content: "오늘은 MongoDB를...",
    author: "홍길동",
    comments: [
        { username: "김철수", text: "좋은 글입니다", createdAt: new Date() },
        { username: "이영희", text: "도움이 되었어요", createdAt: new Date() }
    ],
    createdAt: new Date()
})

// 장점: 한 번의 쿼리로 포스트와 댓글 모두 조회
// 단점: 댓글이 많으면 Document 크기 증가, 댓글 독립 업데이트 어려움

// 2. Referencing 방식
const postId = ObjectId()
db.posts_referenced.insertOne({
    _id: postId,
    title: "MongoDB 학습기",
    content: "오늘은 MongoDB를...",
    author: "홍길동",
    createdAt: new Date()
})

db.comments.insertMany([
    { postId: postId, username: "김철수", text: "좋은 글입니다", createdAt: new Date() },
    { postId: postId, username: "이영희", text: "도움이 되었어요", createdAt: new Date() }
])

// 장점: 댓글이 많아도 Document 크기 제한 없음, 댓글 독립 관리
// 단점: 포스트와 댓글 조회 시 여러 번 쿼리 또는 $lookup 필요
```
</details>

**문제 3: Schema Validation**

다음 요구사항을 만족하는 `users` 컬렉션을 Schema Validation과 함께 생성하세요.

- 필수 필드: name (문자열), email (이메일 형식), age (18-100 사이 정수)
- 선택 필드: address (객체), phoneNumber (문자열)

<details>
<summary>해답 보기</summary>

```javascript
db.createCollection("users", {
    validator: {
        $jsonSchema: {
            bsonType: "object",
            required: ["name", "email", "age"],
            properties: {
                name: {
                    bsonType: "string",
                    minLength: 1,
                    description: "name is required and must be a non-empty string"
                },
                email: {
                    bsonType: "string",
                    pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
                    description: "email must be a valid email address"
                },
                age: {
                    bsonType: "int",
                    minimum: 18,
                    maximum: 100,
                    description: "age must be an integer between 18 and 100"
                },
                address: {
                    bsonType: "object",
                    properties: {
                        city: { bsonType: "string" },
                        zipcode: { bsonType: "string" }
                    }
                },
                phoneNumber: {
                    bsonType: "string",
                    pattern: "^01[0-9]-[0-9]{4}-[0-9]{4}$"
                }
            }
        }
    },
    validationLevel: "strict",
    validationAction: "error"
})

// 테스트
db.users.insertOne({
    name: "홍길동",
    email: "hong@example.com",
    age: 30,
    address: { city: "서울", zipcode: "06000" }
})  // 성공

db.users.insertOne({
    name: "김철수",
    email: "invalid-email",  // 잘못된 이메일 형식
    age: 25
})  // 실패
```
</details>

---

## 추가 학습 자료

### 공식 문서

- [BSON Types](https://www.mongodb.com/docs/manual/reference/bson-types/)
- [Documents](https://www.mongodb.com/docs/manual/core/document/)
- [Schema Validation](https://www.mongodb.com/docs/manual/core/schema-validation/)

### 비교 아티클

- [SQL to MongoDB Mapping Chart](https://www.mongodb.com/docs/manual/reference/sql-comparison/)
- [Data Modeling Introduction](https://www.mongodb.com/docs/manual/core/data-modeling-introduction/)

---

## 다음 단계

다음 챕터에서는 **CRUD Operations**를 학습합니다.

- insertOne/insertMany로 Document 삽입
- find/findOne으로 Document 조회
- updateOne/updateMany로 Document 업데이트
- deleteOne/deleteMany로 Document 삭제

**준비 사항:**
- 이번 챕터에서 학습한 Document 구조를 복습하세요
- RDB의 INSERT/SELECT/UPDATE/DELETE 문법과 비교하면서 학습하세요

→ [Chapter 03: CRUD Operations](../03-crud/README.md)
