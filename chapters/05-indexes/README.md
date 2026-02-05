# 05. 인덱스

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- Single Field Index를 생성하고 쿼리 성능을 개선할 수 있습니다.
- Compound Index의 ESR Rule을 이해하고 적절한 필드 순서를 선택할 수 있습니다.
- 배열 필드에 Multikey Index를 적용하고 제약 사항을 이해합니다.
- Text Index로 전문 검색을 구현할 수 있습니다.
- Geospatial Index로 위치 기반 쿼리를 작성할 수 있습니다.
- TTL Index로 자동 문서 만료 기능을 구현할 수 있습니다.
- explain() 명령으로 쿼리 실행 계획을 분석하고 최적화할 수 있습니다.

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 03: CRUD Operations](../03-crud/README.md)

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 예시 코드 | `examples/mongosh/` | 완성된 참고용 코드 |
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |

---

## 학습 순서

1. 이 README로 개념 학습
2. `examples/mongosh/` 예시 코드 실행해보기
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고

---

## RDB 경험자를 위한 비교

MongoDB의 인덱스는 RDB의 B-tree 인덱스와 동일한 개념을 기반으로 합니다.

| 개념 | RDB | MongoDB | 차이점 |
|------|-----|---------|--------|
| 기본 구조 | B-tree | B-tree | 동일 |
| 복합 인덱스 | 순서 중요 | 순서 중요 (ESR Rule) | MongoDB는 ESR 최적화 규칙 |
| 전문 검색 | Full-Text Index | Text Index | MongoDB는 가중치 지원 |
| 자동 만료 | Trigger/Job 필요 | TTL Index (내장) | MongoDB는 네이티브 지원 |
| 실행 계획 | EXPLAIN | explain() | 유사한 분석 방법 |

---

## 핵심 개념

### 1. 인덱스 기초

인덱스는 쿼리 성능을 향상시키기 위해 데이터를 정렬된 구조로 저장하는 특수한 데이터 구조입니다.

**인덱스 없이 검색 (Collection Scan)**

```mermaid
graph LR
    Query[Query: status = 'active'] --> DB[(Collection)]
    DB --> Doc1[Doc 1]
    DB --> Doc2[Doc 2]
    DB --> Doc3[Doc 3]
    DB --> Doc4[Doc 4]
    DB --> DocN[Doc N]

    style Doc1 fill:#ffebee
    style Doc2 fill:#ffebee
    style Doc3 fill:#e8f5e9
    style Doc4 fill:#ffebee
    style DocN fill:#e8f5e9
```

모든 문서를 순차적으로 스캔해야 합니다. (O(n))

**인덱스를 사용한 검색 (Index Scan)**

```mermaid
graph TD
    Query[Query: status = 'active'] --> Index[Index on status]
    Index --> Active[active: docs 3, N]
    Index --> Inactive[inactive: docs 1, 2, 4]
    Active --> Doc3[Doc 3]
    Active --> DocN[Doc N]

    style Active fill:#e8f5e9
    style Inactive fill:#f5f5f5
    style Doc3 fill:#e8f5e9
    style DocN fill:#e8f5e9
```

인덱스를 통해 필요한 문서만 직접 접근합니다. (O(log n))

**기본 인덱스**

모든 컬렉션은 `_id` 필드에 자동으로 고유 인덱스가 생성됩니다.

```javascript
// _id 인덱스는 자동 생성됨
db.users.getIndexes()
// 결과:
// [
//   {
//     v: 2,
//     key: { _id: 1 },
//     name: "_id_"
//   }
// ]
```

---

### 2. Single Field Index

단일 필드에 생성하는 가장 기본적인 인덱스입니다.

**생성 방법**

```javascript
// 오름차순 인덱스 (1)
db.users.createIndex({ email: 1 })

// 내림차순 인덱스 (-1)
db.orders.createIndex({ orderDate: -1 })
```

단일 필드 인덱스에서 1(오름차순)과 -1(내림차순)의 차이는 거의 없습니다. MongoDB는 양방향 탐색이 가능하기 때문입니다.

**사용 예시**

```javascript
// 인덱스가 사용되는 쿼리
db.users.find({ email: "hong@test.com" })

// orderDate 인덱스가 사용됨
db.orders.find({ orderDate: { $gte: ISODate("2024-01-01") } })
  .sort({ orderDate: -1 })
```

**중첩 Document 필드 인덱스**

```javascript
// address.city 필드에 인덱스 생성
db.users.createIndex({ "address.city": 1 })

// 사용
db.users.find({ "address.city": "서울" })
```

---

### 3. Compound Index (복합 인덱스)

여러 필드를 조합한 인덱스입니다. **필드 순서가 매우 중요합니다.**

**생성 방법**

```javascript
// status → orderDate 순서로 복합 인덱스 생성
db.orders.createIndex({ status: 1, orderDate: -1 })
```

**인덱스 구조 이해**

```mermaid
graph TD
    Root[Compound Index<br/>status + orderDate]

    Root --> Active[status: 'active']
    Root --> Pending[status: 'pending']
    Root --> Complete[status: 'completed']

    Active --> A1[2024-02-04]
    Active --> A2[2024-02-03]
    Active --> A3[2024-02-02]

    Pending --> P1[2024-02-04]
    Pending --> P2[2024-02-01]

    Complete --> C1[2024-02-03]
    Complete --> C2[2024-01-30]

    style Root fill:#e3f2fd
    style Active fill:#e8f5e9
    style Pending fill:#fff9c4
    style Complete fill:#f3e5f5
```

---

### 4. ESR Rule (Equality, Sort, Range)

복합 인덱스의 필드 순서를 결정하는 최적화 규칙입니다.

**ESR Rule 순서**

```
1. Equality (등호 조건)
2. Sort (정렬)
3. Range (범위 조건)
```

**잘못된 순서 예시**

```javascript
// BAD: Range → Equality 순서 (ESR 위반)
db.orders.createIndex({ totalAmount: 1, status: 1 })

db.orders.find({
  status: "completed",           // Equality
  totalAmount: { $gte: 10000 }   // Range
})
```

이 경우 `status` 필드는 인덱스를 효율적으로 활용하지 못합니다.

**올바른 순서 예시**

```javascript
// GOOD: Equality → Range 순서 (ESR 준수)
db.orders.createIndex({ status: 1, totalAmount: 1 })

db.orders.find({
  status: "completed",           // Equality
  totalAmount: { $gte: 10000 }   // Range
})
```

**복잡한 ESR 예시**

```javascript
// 쿼리
db.orders.find({
  status: "completed",               // Equality
  customerId: "user123",             // Equality
  totalAmount: { $gte: 10000 }       // Range
}).sort({ orderDate: -1 })           // Sort

// 최적 인덱스: Equality → Sort → Range
db.orders.createIndex({
  status: 1,        // E
  customerId: 1,    // E
  orderDate: -1,    // S
  totalAmount: 1    // R
})
```

**ESR Rule 플로우차트**

```mermaid
graph TD
    Start[쿼리 분석 시작]
    Start --> E[Equality 필드 추출<br/>$eq, 직접 매칭]
    E --> S[Sort 필드 추출<br/>sort 메서드]
    S --> R[Range 필드 추출<br/>$gt, $gte, $lt, $lte, $in]
    R --> Build[인덱스 순서 결정<br/>E → S → R]
    Build --> Create[createIndex 실행]

    style E fill:#e8f5e9
    style S fill:#fff9c4
    style R fill:#ffebee
    style Build fill:#e3f2fd
```

---

### 5. Index Prefix (인덱스 접두사)

복합 인덱스는 왼쪽부터 시작하는 접두사 조합으로도 사용 가능합니다.

**예시**

```javascript
// 복합 인덱스 생성
db.orders.createIndex({ status: 1, customerId: 1, orderDate: -1 })

// 다음 쿼리들은 모두 이 인덱스를 활용 가능
db.orders.find({ status: "completed" })                                    // prefix: status
db.orders.find({ status: "completed", customerId: "user123" })             // prefix: status, customerId
db.orders.find({ status: "completed", customerId: "user123" })
  .sort({ orderDate: -1 })                                                 // full index

// 이 쿼리는 인덱스를 활용할 수 없음 (prefix가 아님)
db.orders.find({ customerId: "user123" })                                  // customerId만 검색
db.orders.find({ orderDate: { $gte: ISODate("2024-01-01") } })            // orderDate만 검색
```

---

### 6. Multikey Index (배열 인덱스)

배열 필드에 생성하는 인덱스입니다. MongoDB는 배열의 각 요소에 대해 인덱스 항목을 생성합니다.

**생성 방법**

```javascript
// tags 배열 필드에 인덱스 생성
db.products.createIndex({ tags: 1 })
```

**인덱스 구조**

```javascript
// Document
{
  _id: 1,
  name: "노트북",
  tags: ["electronics", "computer", "portable"]
}

// Multikey Index 구조
// "electronics" → doc 1
// "computer" → doc 1
// "portable" → doc 1
```

**사용 예시**

```javascript
// 배열 요소 검색
db.products.find({ tags: "electronics" })

// 여러 요소 검색 ($in)
db.products.find({ tags: { $in: ["electronics", "portable"] } })

// 모든 요소 포함 ($all)
db.products.find({ tags: { $all: ["electronics", "computer"] } })
```

**제약 사항**

하나의 복합 인덱스에서 최대 하나의 배열 필드만 허용됩니다.

```javascript
// BAD: 두 개의 배열 필드 (오류 발생)
db.products.createIndex({ tags: 1, categories: 1 })  // categories도 배열이면 오류

// GOOD: 하나의 배열 필드 + 일반 필드
db.products.createIndex({ tags: 1, price: 1 })       // OK
```

---

### 7. Text Index (전문 검색 인덱스)

텍스트 검색을 위한 특수 인덱스입니다. 형태소 분석과 불용어 제거를 지원합니다.

**생성 방법**

```javascript
// 단일 필드 Text Index
db.articles.createIndex({ content: "text" })

// 여러 필드 Text Index
db.articles.createIndex({
  title: "text",
  content: "text",
  tags: "text"
})

// 가중치 설정 (title이 content보다 중요)
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    weights: {
      title: 10,
      content: 5
    }
  }
)
```

**사용 예시**

```javascript
// 텍스트 검색 ($text 연산자)
db.articles.find({ $text: { $search: "mongodb index" } })

// 구문 검색 (따옴표 사용)
db.articles.find({ $text: { $search: "\"compound index\"" } })

// 특정 단어 제외 (- 사용)
db.articles.find({ $text: { $search: "mongodb -mysql" } })

// 텍스트 스코어로 정렬
db.articles.find(
  { $text: { $search: "mongodb" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })
```

**제약 사항**

- 컬렉션당 하나의 Text Index만 생성 가능
- Text Index는 대소문자를 구분하지 않음
- 한국어는 기본적으로 단어 단위로 분리 (형태소 분석 제한적)

---

### 8. Geospatial Index (위치 기반 인덱스)

지리적 좌표 데이터를 인덱싱하고 검색하는 인덱스입니다.

**2dsphere Index (구면 기하학)**

지구 표면의 실제 거리를 계산합니다. (권장 방식)

```javascript
// GeoJSON 형식 Document
db.places.insertOne({
  name: "서울시청",
  location: {
    type: "Point",
    coordinates: [126.9780, 37.5665]  // [경도, 위도]
  }
})

// 2dsphere 인덱스 생성
db.places.createIndex({ location: "2dsphere" })
```

**위치 기반 쿼리**

```javascript
// 1. 특정 지점 근처 검색 ($near)
db.places.find({
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [126.9780, 37.5665]
      },
      $maxDistance: 5000  // 5km 이내
    }
  }
})

// 2. 특정 영역 내 검색 ($geoWithin)
db.places.find({
  location: {
    $geoWithin: {
      $geometry: {
        type: "Polygon",
        coordinates: [[
          [126.90, 37.50],
          [127.00, 37.50],
          [127.00, 37.60],
          [126.90, 37.60],
          [126.90, 37.50]
        ]]
      }
    }
  }
})

// 3. 특정 지점과의 거리 계산 (Aggregation)
db.places.aggregate([
  {
    $geoNear: {
      near: { type: "Point", coordinates: [126.9780, 37.5665] },
      distanceField: "distance",
      maxDistance: 10000,  // 10km
      spherical: true
    }
  }
])
```

**2d Index (평면 기하학)**

평면 좌표계를 사용합니다. (레거시, 특수한 경우만 사용)

```javascript
// 2d 인덱스 생성
db.locations.createIndex({ position: "2d" })

// 레거시 좌표 형식 [x, y]
db.locations.insertOne({
  name: "Location A",
  position: [126.9780, 37.5665]
})
```

---

### 9. TTL Index (자동 만료 인덱스)

지정된 시간이 지나면 문서를 자동으로 삭제하는 인덱스입니다.

**생성 방법**

```javascript
// 30일 후 자동 삭제 (expireAfterSeconds)
db.sessions.createIndex(
  { createdAt: 1 },
  { expireAfterSeconds: 2592000 }  // 30 * 24 * 60 * 60
)
```

**사용 예시**

```javascript
// 세션 문서 생성
db.sessions.insertOne({
  userId: "user123",
  token: "abc123",
  createdAt: new Date()  // 현재 시간
})

// 30일 후 자동 삭제됨
```

**동작 원리**

```mermaid
graph LR
    Doc[Document 생성<br/>createdAt: 2024-02-04] --> TTL[TTL Index<br/>expireAfterSeconds: 2592000]
    TTL --> Check[Background Thread<br/>60초마다 확인]
    Check --> Delete{만료 시간<br/>초과?}
    Delete -->|Yes| Remove[문서 삭제]
    Delete -->|No| Wait[대기]

    style Doc fill:#e8f5e9
    style TTL fill:#e3f2fd
    style Check fill:#fff9c4
    style Remove fill:#ffebee
```

**제약 사항**

- Date 타입 필드에만 사용 가능
- 복합 인덱스에서는 TTL 기능 작동하지 않음
- 백그라운드 스레드가 60초마다 실행되므로 정확한 시간 보장 안 됨

---

### 10. Index Properties (인덱스 속성)

**Unique Index (고유 인덱스)**

필드 값의 중복을 방지합니다.

```javascript
// 이메일 중복 방지
db.users.createIndex({ email: 1 }, { unique: true })

// 복합 필드 고유 인덱스
db.users.createIndex({ firstName: 1, lastName: 1 }, { unique: true })
```

**Sparse Index (희소 인덱스)**

필드가 존재하는 문서만 인덱싱합니다.

```javascript
// phoneNumber가 있는 문서만 인덱싱
db.users.createIndex({ phoneNumber: 1 }, { sparse: true })

// 일반 인덱스는 null 값도 인덱싱하지만, sparse는 제외
```

**Partial Index (부분 인덱스)**

조건에 맞는 문서만 인덱싱합니다. (더 세밀한 제어)

```javascript
// status가 'active'인 문서만 인덱싱
db.users.createIndex(
  { email: 1 },
  {
    partialFilterExpression: {
      status: "active"
    }
  }
)

// 특정 금액 이상 주문만 인덱싱
db.orders.createIndex(
  { customerId: 1, orderDate: -1 },
  {
    partialFilterExpression: {
      totalAmount: { $gte: 10000 }
    }
  }
)
```

**Background Index (백그라운드 인덱스)**

MongoDB 5.0 이전 버전에서 사용되던 옵션입니다. 5.0 이후부터는 모든 인덱스가 자동으로 백그라운드로 생성됩니다.

```javascript
// MongoDB 5.0 이전
db.users.createIndex({ email: 1 }, { background: true })

// MongoDB 5.0 이후는 불필요 (자동으로 백그라운드)
db.users.createIndex({ email: 1 })
```

---

### 11. explain() - 쿼리 실행 계획 분석

쿼리가 인덱스를 사용하는지, 얼마나 효율적인지 분석하는 도구입니다.

**explain() 모드**

```javascript
// 1. queryPlanner (기본): 실행 계획만 출력
db.orders.find({ status: "completed" }).explain()

// 2. executionStats: 실행 계획 + 실행 통계
db.orders.find({ status: "completed" }).explain("executionStats")

// 3. allPlansExecution: 모든 후보 계획 실행 결과
db.orders.find({ status: "completed" }).explain("allPlansExecution")
```

**주요 분석 포인트**

```javascript
// 예시 출력
{
  "executionStats": {
    "executionSuccess": true,
    "nReturned": 150,              // 반환된 문서 수
    "executionTimeMillis": 5,      // 실행 시간 (ms)
    "totalKeysExamined": 150,      // 검사한 인덱스 키 수
    "totalDocsExamined": 150,      // 검사한 문서 수
    "executionStages": {
      "stage": "FETCH",
      "inputStage": {
        "stage": "IXSCAN",         // Index Scan (좋음)
        "keyPattern": { "status": 1 },
        "indexName": "status_1"
      }
    }
  }
}
```

**Stage 유형**

| Stage | 의미 | 성능 |
|-------|------|------|
| `IXSCAN` | Index Scan (인덱스 사용) | 좋음 |
| `FETCH` | 인덱스로 찾은 문서 가져오기 | 보통 |
| `COLLSCAN` | Collection Scan (전체 스캔) | 나쁨 |
| `SORT` | 메모리에서 정렬 | 나쁨 (인덱스 정렬 권장) |

**효율성 지표**

```javascript
// 좋은 쿼리: nReturned ≈ totalDocsExamined
{
  "nReturned": 100,
  "totalDocsExamined": 100      // 검사한 문서 모두 반환 (효율적)
}

// 나쁜 쿼리: nReturned << totalDocsExamined
{
  "nReturned": 10,
  "totalDocsExamined": 10000    // 10,000개 검사해서 10개만 반환 (비효율적)
}
```

**실전 예시**

```javascript
// COLLSCAN (나쁨)
db.orders.find({ status: "completed" }).explain("executionStats")
// stage: "COLLSCAN", totalDocsExamined: 10000

// 인덱스 생성
db.orders.createIndex({ status: 1 })

// IXSCAN (좋음)
db.orders.find({ status: "completed" }).explain("executionStats")
// stage: "IXSCAN", totalKeysExamined: 150, totalDocsExamined: 150
```

---

### 12. 인덱스 관리 명령어

**인덱스 조회**

```javascript
// 모든 인덱스 조회
db.orders.getIndexes()

// 인덱스 통계
db.orders.stats().indexSizes
```

**인덱스 삭제**

```javascript
// 이름으로 삭제
db.orders.dropIndex("status_1")

// 필드로 삭제
db.orders.dropIndex({ status: 1, orderDate: -1 })

// _id를 제외한 모든 인덱스 삭제
db.orders.dropIndexes()
```

**인덱스 재구성**

```javascript
// 인덱스 재구성 (디스크 공간 최적화)
db.orders.reIndex()
```

---

## 핵심 정리

| 개념 | 설명 | 사용 시점 |
|------|------|----------|
| **Single Field Index** | 단일 필드 인덱스 | 단순 검색/정렬 쿼리 |
| **Compound Index** | 복합 필드 인덱스 | 여러 필드 조합 쿼리, ESR Rule 적용 |
| **ESR Rule** | Equality → Sort → Range 순서 | 복합 인덱스 필드 순서 결정 |
| **Multikey Index** | 배열 필드 인덱스 | 배열 요소 검색 |
| **Text Index** | 전문 검색 인덱스 | 텍스트 검색 기능 |
| **Geospatial Index** | 위치 기반 인덱스 | 지리적 검색 (근처, 영역 내) |
| **TTL Index** | 자동 만료 인덱스 | 세션, 로그 등 임시 데이터 |
| **Unique Index** | 고유 인덱스 | 중복 방지 (이메일, 사용자명) |
| **Partial Index** | 부분 인덱스 | 특정 조건 문서만 인덱싱 |
| **explain()** | 실행 계획 분석 | 쿼리 최적화, 성능 튜닝 |

**인덱스 선택 가이드**

```mermaid
graph TD
    Start[쿼리 패턴 분석]
    Start --> Single{단일 필드<br/>쿼리?}
    Single -->|Yes| SingleIdx[Single Field Index]
    Single -->|No| Multi{여러 필드<br/>조합?}

    Multi -->|Yes| ESR[ESR Rule 적용<br/>Compound Index]
    Multi -->|No| Special{특수 기능<br/>필요?}

    Special -->|텍스트 검색| Text[Text Index]
    Special -->|위치 검색| Geo[Geospatial Index]
    Special -->|자동 만료| TTL[TTL Index]
    Special -->|배열 검색| Multikey[Multikey Index]

    SingleIdx --> Verify[explain으로 검증]
    ESR --> Verify
    Text --> Verify
    Geo --> Verify
    TTL --> Verify
    Multikey --> Verify

    style Start fill:#e3f2fd
    style ESR fill:#fff9c4
    style Verify fill:#e8f5e9
```

---

## 실습 코드

### 예제 코드

| 파일 | 위치 | 설명 |
|------|------|------|
| `01-single-field-index.js` | `examples/mongosh/` | Single Field Index 생성 및 테스트 |
| `02-compound-index-esr.js` | `examples/mongosh/` | Compound Index와 ESR Rule 실습 |
| `03-multikey-index.js` | `examples/mongosh/` | 배열 필드 인덱싱 |
| `04-text-index.js` | `examples/mongosh/` | Text Index 전문 검색 |
| `05-geospatial-index.js` | `examples/mongosh/` | 2dsphere Index 위치 기반 쿼리 |
| `06-ttl-index.js` | `examples/mongosh/` | TTL Index 자동 만료 |
| `07-index-properties.js` | `examples/mongosh/` | Unique, Sparse, Partial Index |
| `08-explain-analysis.js` | `examples/mongosh/` | explain() 분석 실습 |

### Spring Data MongoDB 인덱스

```java
// Document 클래스에서 인덱스 선언
@Document(collection = "orders")
@CompoundIndex(name = "status_date", def = "{'status': 1, 'orderDate': -1}")
@CompoundIndex(name = "customer_status", def = "{'customerId': 1, 'status': 1}")
public class Order {

    @Id
    private String id;

    @Indexed(unique = true)  // 고유 인덱스
    private String orderNumber;

    private String status;
    private String customerId;
    private LocalDateTime orderDate;
    private BigDecimal totalAmount;
}

// TTL Index 예시
@Document(collection = "sessions")
public class Session {

    @Id
    private String id;

    @Indexed(expireAfterSeconds = 1800)  // 30분 후 자동 삭제
    private LocalDateTime createdAt;

    private String userId;
    private String token;
}
```

### 실습 문제

| 문제 | 난이도 | 설명 |
|------|--------|------|
| **Basic Index** | ⭐ | 단일 필드 인덱스 생성 및 explain() 비교 |
| **ESR Compound** | ⭐⭐ | ESR Rule에 따른 복합 인덱스 설계 |
| **Text Search** | ⭐⭐ | Text Index로 블로그 검색 기능 구현 |
| **Geospatial Query** | ⭐⭐⭐ | 2dsphere Index로 반경 내 매장 검색 |
| **Index Optimization** | ⭐⭐⭐ | explain() 분석 후 느린 쿼리 최적화 |

---

## 확인 문제

### 문제 1: 인덱스 기초 (⭐)

다음 쿼리의 성능을 개선하기 위한 적절한 인덱스를 생성하세요.

```javascript
// 쿼리
db.products.find({ category: "electronics", price: { $gte: 100000 } })

// 인덱스 생성 (여기에 작성)
```

<details>
<summary>해답 보기</summary>

```javascript
// ESR Rule: Equality (category) → Range (price)
db.products.createIndex({ category: 1, price: 1 })

// 검증
db.products.find({ category: "electronics", price: { $gte: 100000 } })
  .explain("executionStats")
// stage: "IXSCAN" 확인
```
</details>

---

### 문제 2: ESR Rule 적용 (⭐⭐)

다음 쿼리에 최적화된 복합 인덱스를 ESR Rule에 따라 설계하세요.

```javascript
// 쿼리
db.orders.find({
  status: "completed",
  customerId: "user123",
  totalAmount: { $gte: 50000 }
}).sort({ orderDate: -1 })

// 인덱스 생성 (여기에 작성)
```

<details>
<summary>해답 보기</summary>

```javascript
// ESR 분석:
// E (Equality): status, customerId
// S (Sort): orderDate
// R (Range): totalAmount

db.orders.createIndex({
  status: 1,
  customerId: 1,
  orderDate: -1,
  totalAmount: 1
})

// 또는 Equality 순서 변경 가능
db.orders.createIndex({
  customerId: 1,
  status: 1,
  orderDate: -1,
  totalAmount: 1
})
```
</details>

---

### 문제 3: Text Index 활용 (⭐⭐)

블로그 아티클 검색 기능을 구현하세요. 제목(title)이 본문(content)보다 2배 중요합니다.

```javascript
// 문서 구조
{
  title: "MongoDB 인덱스 완벽 가이드",
  content: "인덱스는 쿼리 성능을 향상시킵니다...",
  author: "홍길동",
  publishedDate: ISODate("2024-02-04")
}

// Text Index 생성 (여기에 작성)

// "인덱스" 검색 쿼리 작성 (관련도순 정렬)
```

<details>
<summary>해답 보기</summary>

```javascript
// Text Index 생성 (가중치 설정)
db.articles.createIndex(
  {
    title: "text",
    content: "text"
  },
  {
    weights: {
      title: 10,    // title이 content보다 2배 중요
      content: 5
    },
    name: "article_text_index"
  }
)

// 검색 쿼리 (관련도순 정렬)
db.articles.find(
  { $text: { $search: "인덱스" } },
  { score: { $meta: "textScore" } }
).sort({ score: { $meta: "textScore" } })
```
</details>

---

### 문제 4: Geospatial Query (⭐⭐⭐)

현재 위치(강남역: 127.0276, 37.4979)에서 5km 이내의 카페를 찾고, 거리순으로 정렬하세요.

```javascript
// 문서 구조
{
  name: "스타벅스 강남점",
  location: {
    type: "Point",
    coordinates: [127.0280, 37.4980]
  },
  category: "cafe"
}

// 2dsphere 인덱스 생성 (여기에 작성)

// 5km 이내 카페 검색 쿼리 (거리순 정렬)
```

<details>
<summary>해답 보기</summary>

```javascript
// 2dsphere 인덱스 생성
db.places.createIndex({ location: "2dsphere" })

// 방법 1: $near 사용 (자동 거리순 정렬)
db.places.find({
  category: "cafe",
  location: {
    $near: {
      $geometry: {
        type: "Point",
        coordinates: [127.0276, 37.4979]  // [경도, 위도]
      },
      $maxDistance: 5000  // 5km = 5000m
    }
  }
})

// 방법 2: $geoNear Aggregation (거리 필드 포함)
db.places.aggregate([
  {
    $geoNear: {
      near: { type: "Point", coordinates: [127.0276, 37.4979] },
      distanceField: "distance",
      maxDistance: 5000,
      query: { category: "cafe" },
      spherical: true
    }
  }
])
```
</details>

---

### 문제 5: explain() 분석 (⭐⭐⭐)

다음 쿼리의 explain() 결과를 분석하고 최적화하세요.

```javascript
// 쿼리
db.orders.find({
  status: "pending",
  totalAmount: { $gte: 10000 }
}).sort({ orderDate: -1 })

// explain() 결과
{
  "executionStats": {
    "nReturned": 50,
    "executionTimeMillis": 450,
    "totalKeysExamined": 0,
    "totalDocsExamined": 10000,
    "executionStages": {
      "stage": "SORT",
      "inputStage": {
        "stage": "COLLSCAN"  // Collection Scan
      }
    }
  }
}

// 문제점 분석 및 최적화 방안 작성
```

<details>
<summary>해답 보기</summary>

**문제점 분석**

1. `COLLSCAN`: 인덱스를 사용하지 않음 (전체 컬렉션 스캔)
2. `totalDocsExamined: 10000`: 10,000개 문서를 검사해서 50개만 반환 (비효율)
3. `SORT` stage: 메모리에서 정렬 (느림)
4. `executionTimeMillis: 450`: 450ms 소요 (개선 필요)

**최적화 방안**

```javascript
// ESR Rule: Equality (status) → Sort (orderDate) → Range (totalAmount)
db.orders.createIndex({
  status: 1,
  orderDate: -1,
  totalAmount: 1
})

// 최적화 후 explain() 결과 예상
{
  "executionStats": {
    "nReturned": 50,
    "executionTimeMillis": 5,       // 450ms → 5ms (90배 개선)
    "totalKeysExamined": 50,        // 인덱스 키 50개만 검사
    "totalDocsExamined": 50,        // 문서 50개만 검사
    "executionStages": {
      "stage": "FETCH",
      "inputStage": {
        "stage": "IXSCAN",           // Index Scan (개선됨)
        "indexName": "status_1_orderDate_-1_totalAmount_1"
      }
    }
  }
}

// SORT stage 사라짐 (인덱스에서 정렬된 순서로 반환)
```

**개선 효과**

- 실행 시간: 450ms → 5ms (90배 개선)
- 검사 문서 수: 10,000 → 50 (200배 감소)
- 메모리 정렬 제거
</details>

---

## 모범 사례 (Best Practices)

### 1. 인덱스 설계 원칙

```javascript
// GOOD: 자주 사용하는 쿼리 패턴 분석 후 인덱스 생성
// 실제 사용 쿼리
db.orders.find({ status: "pending", customerId: "user123" }).sort({ orderDate: -1 })

// 해당 쿼리에 최적화된 인덱스
db.orders.createIndex({ status: 1, customerId: 1, orderDate: -1 })

// BAD: 사용하지 않는 인덱스 생성 (리소스 낭비)
db.orders.createIndex({ shippingAddress: 1 })  // 실제로는 사용 안 함
```

### 2. 인덱스 개수 제한

```javascript
// BAD: 너무 많은 인덱스 (쓰기 성능 저하)
db.products.createIndex({ name: 1 })
db.products.createIndex({ category: 1 })
db.products.createIndex({ price: 1 })
db.products.createIndex({ brand: 1 })
db.products.createIndex({ stock: 1 })

// GOOD: 복합 인덱스로 통합 (쓰기 성능 개선)
db.products.createIndex({ category: 1, price: 1 })  // 주요 쿼리 패턴
db.products.createIndex({ name: 1 })                 // 이름 검색용
```

컬렉션당 인덱스 개수는 일반적으로 5-10개 이내 권장

### 3. Covered Query 활용

인덱스만으로 쿼리를 처리하면 문서를 읽지 않아 성능이 향상됩니다.

```javascript
// 인덱스 생성
db.users.createIndex({ email: 1, name: 1 })

// Covered Query (문서 읽기 없이 인덱스만 사용)
db.users.find(
  { email: "hong@test.com" },
  { _id: 0, email: 1, name: 1 }  // _id: 0 필수 (projection에서 인덱스 필드만)
)

// explain() 확인: totalDocsExamined: 0 (문서를 읽지 않음)
```

### 4. 인덱스 크기 모니터링

```javascript
// 인덱스 크기 확인
db.orders.stats().indexSizes

// 결과:
// {
//   "_id_": 524288,                        // 512KB
//   "status_1_orderDate_-1": 1048576      // 1MB
// }

// 인덱스 크기가 RAM을 초과하면 성능 저하
// 불필요한 인덱스 삭제 권장
```

---

## 다음 단계

다음 챕터에서는 **Aggregation Framework**를 학습합니다. 복잡한 데이터 분석과 변환을 위한 강력한 파이프라인 기능을 배웁니다.

→ [Chapter 06: Aggregation Framework](../06-aggregation/README.md)

**Preview**

- Pipeline 개념과 스테이지 연결
- `$match`, `$group`, `$project`, `$sort`
- `$lookup` (JOIN 연산)
- `$unwind` (배열 전개)
- Aggregation에서 인덱스 활용

---

## 참고 자료

- [MongoDB Index 공식 문서](https://www.mongodb.com/docs/manual/indexes/)
- [ESR Rule 가이드](https://www.mongodb.com/docs/manual/tutorial/equality-sort-range-rule/)
- [explain() 분석 가이드](https://www.mongodb.com/docs/manual/reference/explain-results/)
- [Text Index 언어 지원](https://www.mongodb.com/docs/manual/reference/text-search-languages/)
- [Geospatial Queries](https://www.mongodb.com/docs/manual/geospatial-queries/)
