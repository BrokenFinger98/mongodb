# 04. Query Operators & Projection

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다:
- Comparison Operators를 사용하여 범위 조건 쿼리 작성
- Logical Operators로 복잡한 조건 조합 구현
- Element/Array Operators로 문서 구조 및 배열 필드 쿼리
- Projection을 활용하여 필요한 필드만 선택적으로 조회
- sort, limit, skip을 조합한 페이지네이션 구현

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요:
> - [Chapter 03: CRUD Operations](../03-crud/README.md)

---

## 핵심 개념

### 1. Comparison Operators (비교 연산자)

RDB의 `WHERE` 절과 동일한 역할을 하며, MongoDB에서는 JSON 형태로 표현합니다.

| Operator | 의미 | SQL 대응 | 예시 |
|----------|------|---------|------|
| `$eq` | Equal | `=` | `{ age: { $eq: 30 } }` |
| `$ne` | Not Equal | `!=` | `{ status: { $ne: "deleted" } }` |
| `$gt` | Greater Than | `>` | `{ price: { $gt: 1000 } }` |
| `$gte` | Greater Than or Equal | `>=` | `{ age: { $gte: 18 } }` |
| `$lt` | Less Than | `<` | `{ stock: { $lt: 10 } }` |
| `$lte` | Less Than or Equal | `<=` | `{ discount: { $lte: 0.5 } }` |
| `$in` | In Array | `IN` | `{ status: { $in: ["pending", "processing"] } }` |
| `$nin` | Not In Array | `NOT IN` | `{ category: { $nin: ["archived", "deleted"] } }` |

**예시:**
```javascript
// SQL: SELECT * FROM products WHERE price > 1000 AND price <= 5000
db.products.find({
    price: { $gt: 1000, $lte: 5000 }
})

// SQL: SELECT * FROM orders WHERE status IN ('pending', 'processing')
db.orders.find({
    status: { $in: ["pending", "processing"] }
})
```

**주요 포인트:**
- `$eq`는 생략 가능: `{ age: 30 }`은 `{ age: { $eq: 30 } }`과 동일
- 여러 조건을 한 필드에 조합 가능: `{ price: { $gte: 100, $lt: 1000 } }`

---

### 2. Logical Operators (논리 연산자)

복잡한 조건을 조합할 때 사용합니다.

| Operator | 의미 | SQL 대응 | 사용 시점 |
|----------|------|---------|----------|
| `$and` | 모든 조건 만족 | `AND` | 여러 필드 조건 조합 (암묵적으로 사용됨) |
| `$or` | 하나 이상 조건 만족 | `OR` | 대체 조건 제시 |
| `$not` | 조건 부정 | `NOT` | 특정 조건의 반대 |
| `$nor` | 모든 조건 불만족 | `NOT (A OR B)` | 예외 케이스 제외 |

**예시:**
```javascript
// 암묵적 $and: 같은 레벨의 조건들은 자동으로 AND
db.products.find({
    category: "electronics",
    price: { $lt: 500 }
})

// 명시적 $and: 같은 필드에 여러 조건이 필요할 때
db.inventory.find({
    $and: [
        { price: { $ne: 1.99 } },
        { price: { $exists: true } }
    ]
})

// $or: 여러 조건 중 하나라도 만족
db.orders.find({
    $or: [
        { status: "urgent" },
        { totalAmount: { $gte: 100000 } }
    ]
})

// 복합 조건: AND와 OR 조합
db.products.find({
    category: "electronics",  // AND
    $or: [                     // AND (OR ...)
        { brand: "Samsung" },
        { brand: "LG" }
    ],
    price: { $lt: 1000 }      // AND
})
```

**조건 조합 다이어그램:**

```mermaid
graph TD
    A[Query] --> B{Implicit AND}
    B --> C[category: electronics]
    B --> D{$or}
    B --> E[price < 1000]
    D --> F[brand: Samsung]
    D --> G[brand: LG]

    style B fill:#e3f2fd
    style D fill:#fff3e0
```

---

### 3. Element Operators (요소 연산자)

필드의 존재 여부나 타입을 확인합니다.

| Operator | 의미 | 사용 시점 |
|----------|------|----------|
| `$exists` | 필드 존재 여부 | 스키마리스 환경에서 필드 유무 확인 |
| `$type` | 필드 타입 확인 | 타입 검증 또는 마이그레이션 시 |

**예시:**
```javascript
// 이메일 필드가 있는 사용자만 조회
db.users.find({
    email: { $exists: true }
})

// 이메일 필드가 없거나 null인 사용자
db.users.find({
    $or: [
        { email: { $exists: false } },
        { email: null }
    ]
})

// 가격이 숫자 타입인 상품만 조회
db.products.find({
    price: { $type: "number" }
})

// 여러 타입 허용 (타입 번호 또는 별칭 사용)
db.inventory.find({
    qty: { $type: ["int", "long", "double"] }
})
```

**BSON 타입 별칭:**

| 타입 | 별칭 | 번호 |
|------|------|------|
| Double | "double" | 1 |
| String | "string" | 2 |
| Object | "object" | 3 |
| Array | "array" | 4 |
| ObjectId | "objectId" | 7 |
| Boolean | "bool" | 8 |
| Date | "date" | 9 |
| Null | "null" | 10 |
| 32-bit integer | "int" | 16 |
| 64-bit integer | "long" | 18 |

---

### 4. Array Operators (배열 연산자)

배열 필드를 쿼리할 때 사용하는 연산자입니다.

| Operator | 의미 | 사용 시점 |
|----------|------|----------|
| `$all` | 모든 요소 포함 | 배열에 특정 값들이 모두 있어야 함 |
| `$elemMatch` | 배열 요소가 여러 조건 만족 | 복잡한 배열 문서 쿼리 |
| `$size` | 배열 크기 | 정확한 배열 길이 조건 |

**예시:**
```javascript
// 태그가 ["mongodb", "database"]를 모두 포함
db.articles.find({
    tags: { $all: ["mongodb", "database"] }
})

// 배열 요소 중 quantity > 10이고 price < 5인 항목이 있는 주문
db.orders.find({
    items: {
        $elemMatch: {
            quantity: { $gt: 10 },
            price: { $lt: 5 }
        }
    }
})

// 정확히 3개의 태그가 있는 문서
db.articles.find({
    tags: { $size: 3 }
})
```

**배열 쿼리 주의사항:**

```javascript
// ❌ 잘못된 예: 서로 다른 요소가 조건을 만족할 수 있음
db.orders.find({
    "items.quantity": { $gt: 10 },
    "items.price": { $lt: 5 }
})
// items: [{quantity: 20, price: 100}, {quantity: 1, price: 3}] 도 매칭됨!

// ✅ 올바른 예: 같은 요소가 모든 조건을 만족해야 함
db.orders.find({
    items: {
        $elemMatch: {
            quantity: { $gt: 10 },
            price: { $lt: 5 }
        }
    }
})
```

---

### 5. Projection (프로젝션)

조회 시 필요한 필드만 선택하거나 제외합니다. RDB의 `SELECT` 절에 해당합니다.

**기본 문법:**

```javascript
db.collection.find(
    { /* query */ },
    { /* projection */ }
)
```

| 방식 | 의미 | 예시 |
|------|------|------|
| Inclusion | 특정 필드만 포함 | `{ name: 1, price: 1 }` |
| Exclusion | 특정 필드 제외 | `{ password: 0, internalId: 0 }` |
| 혼합 불가 | `_id` 제외는 예외 | `{ name: 1, _id: 0 }` (가능) |

**예시:**

```javascript
// SQL: SELECT name, price FROM products
db.products.find({}, { name: 1, price: 1 })
// 결과: { _id: ..., name: "...", price: ... }

// _id 제외하고 특정 필드만
db.products.find({}, { name: 1, price: 1, _id: 0 })
// 결과: { name: "...", price: ... }

// 특정 필드 제외 (나머지 모두 포함)
db.users.find({}, { password: 0, ssn: 0 })

// 중첩 필드 선택
db.orders.find({}, { "customer.name": 1, "customer.email": 1 })

// 배열 슬라이스: 처음 5개 항목만
db.articles.find({}, { comments: { $slice: 5 } })

// 배열 슬라이스: 마지막 3개
db.articles.find({}, { comments: { $slice: -3 } })

// 배열 슬라이스: skip 10, limit 5
db.articles.find({}, { comments: { $slice: [10, 5] } })

// $elemMatch (projection): 조건 만족하는 첫 번째 배열 요소만
db.students.find(
    { grades: { $gte: 90 } },
    { grades: { $elemMatch: { $gte: 90 } } }
)
```

**Projection 흐름:**

```mermaid
graph LR
    A[Full Document] --> B{Projection}
    B -->|Inclusion| C[Selected Fields Only]
    B -->|Exclusion| D[All Except Specified]
    B -->|$slice| E[Array Subset]
    B -->|$elemMatch| F[Matching Array Element]

    style B fill:#e1f5fe
```

---

### 6. 정렬, 제한, 건너뛰기

쿼리 결과를 정렬하고 페이지네이션을 구현합니다.

| 메서드 | 의미 | SQL 대응 | 예시 |
|--------|------|---------|------|
| `sort()` | 정렬 | `ORDER BY` | `sort({ price: -1 })` |
| `limit()` | 결과 제한 | `LIMIT` | `limit(10)` |
| `skip()` | 건너뛰기 | `OFFSET` | `skip(20)` |

**예시:**

```javascript
// 가격 내림차순 정렬
db.products.find().sort({ price: -1 })

// 복합 정렬: 카테고리 오름차순, 가격 내림차순
db.products.find().sort({ category: 1, price: -1 })

// 최신 10개 주문
db.orders.find().sort({ createdAt: -1 }).limit(10)

// 페이지네이션: 2페이지 (페이지당 20개)
const pageSize = 20
const pageNumber = 2
db.products.find()
    .sort({ name: 1 })
    .skip((pageNumber - 1) * pageSize)
    .limit(pageSize)

// 조합 예시: 조건 + 정렬 + 제한 + 프로젝션
db.orders.find(
    { status: "completed", totalAmount: { $gte: 10000 } },
    { customerName: 1, totalAmount: 1, orderDate: 1, _id: 0 }
)
.sort({ totalAmount: -1 })
.limit(10)
```

**정렬 값:**
- `1`: 오름차순 (ascending)
- `-1`: 내림차순 (descending)

**쿼리 실행 순서:**

```mermaid
graph LR
    A[find<br/>필터링] --> B[sort<br/>정렬]
    B --> C[skip<br/>건너뛰기]
    C --> D[limit<br/>제한]
    D --> E[projection<br/>필드 선택]
    E --> F[결과 반환]

    style A fill:#ffebee
    style B fill:#fff3e0
    style C fill:#e8f5e9
    style D fill:#e3f2fd
    style E fill:#f3e5f5
    style F fill:#fce4ec
```

**주의사항:**
- `skip()`은 많은 문서를 건너뛸 때 비효율적 (모든 문서를 읽어야 함)
- 대규모 페이지네이션은 range-based pagination 권장

---

## RDB vs MongoDB 쿼리 비교

### WHERE 절 대응

| SQL | MongoDB |
|-----|---------|
| `WHERE age = 30` | `{ age: 30 }` |
| `WHERE age > 18 AND age < 65` | `{ age: { $gt: 18, $lt: 65 } }` |
| `WHERE status IN ('A', 'B')` | `{ status: { $in: ['A', 'B'] } }` |
| `WHERE name LIKE '%mongoDB%'` | `{ name: /mongodb/i }` (정규식) |
| `WHERE price > 100 OR discount > 0.5` | `{ $or: [{ price: { $gt: 100 } }, { discount: { $gt: 0.5 } }] }` |
| `WHERE email IS NOT NULL` | `{ email: { $exists: true, $ne: null } }` |

### SELECT 절 대응

| SQL | MongoDB |
|-----|---------|
| `SELECT name, price FROM products` | `db.products.find({}, { name: 1, price: 1, _id: 0 })` |
| `SELECT * FROM products WHERE price > 100` | `db.products.find({ price: { $gt: 100 } })` |
| `SELECT name FROM products ORDER BY price DESC LIMIT 10` | `db.products.find({}, { name: 1 }).sort({ price: -1 }).limit(10)` |
| `SELECT * FROM products LIMIT 10 OFFSET 20` | `db.products.find().skip(20).limit(10)` |

---

## 실습 코드

> 이 챕터의 코드는 `mongosh-scripts/03-queries/`에 위치합니다.

### 실습 스크립트

| 파일 | 설명 |
|------|------|
| `01-comparison-operators.js` | 비교 연산자 예제 |
| `02-logical-operators.js` | 논리 연산자 예제 |
| `03-element-array-operators.js` | Element/Array 연산자 예제 |
| `04-projection-examples.js` | Projection 다양한 예제 |
| `05-sort-limit-skip.js` | 정렬 및 페이지네이션 |
| `06-complex-queries.js` | 종합 실습: 복잡한 쿼리 조합 |

### 실습 준비

```bash
# MongoDB 시작
docker-compose -f docker/docker-compose.yml up -d

# mongosh 접속
mongosh mongodb://localhost:27017

# 실습 데이터 준비 (products, orders 컬렉션)
load("mongosh-scripts/03-queries/setup-data.js")
```

### 실습 예제

#### 예제 1: 전자제품 중 가격대별 필터링

```javascript
// 10만원 이상 50만원 이하 전자제품
db.products.find({
    category: "electronics",
    price: { $gte: 100000, $lte: 500000 }
})

// Projection: 이름과 가격만 표시, 가격 내림차순
db.products.find(
    {
        category: "electronics",
        price: { $gte: 100000, $lte: 500000 }
    },
    { name: 1, price: 1, _id: 0 }
).sort({ price: -1 })
```

#### 예제 2: 주문 상태별 조회 및 금액 정렬

```javascript
// 진행 중이거나 완료된 주문 중 5만원 이상
db.orders.find({
    status: { $in: ["processing", "completed"] },
    totalAmount: { $gte: 50000 }
})

// 고액 주문 상위 10건
db.orders.find(
    { totalAmount: { $gte: 50000 } },
    { orderNumber: 1, customerName: 1, totalAmount: 1, orderDate: 1 }
)
.sort({ totalAmount: -1 })
.limit(10)
```

#### 예제 3: 배열 필드 쿼리

```javascript
// "mongodb"와 "nosql" 태그를 모두 가진 문서
db.articles.find({
    tags: { $all: ["mongodb", "nosql"] }
})

// 좋아요 10개 이상인 댓글이 있는 게시글
db.posts.find({
    comments: {
        $elemMatch: {
            likes: { $gte: 10 }
        }
    }
})
```

#### 예제 4: 페이지네이션 구현

```javascript
// 페이지 크기와 번호 설정
const pageSize = 20
const pageNumber = 3

// 3페이지 조회 (이름 순 정렬)
db.products.find()
    .sort({ name: 1 })
    .skip((pageNumber - 1) * pageSize)
    .limit(pageSize)

// 전체 개수 확인 (페이지 수 계산용)
db.products.countDocuments()
```

---

## 확인 문제

### 문제 1: 비교 연산자 (난이도: ⭐)

**요구사항**: `inventory` 컬렉션에서 재고(`stock`)가 10개 미만이고, 가격(`price`)이 1,000원 이상인 상품을 조회하세요.

<details>
<summary>정답 보기</summary>

```javascript
db.inventory.find({
    stock: { $lt: 10 },
    price: { $gte: 1000 }
})
```
</details>

---

### 문제 2: 논리 연산자 (난이도: ⭐⭐)

**요구사항**: `orders` 컬렉션에서 다음 조건을 만족하는 주문을 조회하세요:
- 상태가 "urgent"이거나
- (상태가 "pending"이고 금액이 100,000원 이상)

<details>
<summary>정답 보기</summary>

```javascript
db.orders.find({
    $or: [
        { status: "urgent" },
        {
            $and: [
                { status: "pending" },
                { totalAmount: { $gte: 100000 } }
            ]
        }
    ]
})

// 또는 암묵적 AND 활용
db.orders.find({
    $or: [
        { status: "urgent" },
        {
            status: "pending",
            totalAmount: { $gte: 100000 }
        }
    ]
})
```
</details>

---

### 문제 3: Projection (난이도: ⭐⭐)

**요구사항**: `users` 컬렉션에서 이메일이 존재하는 사용자의 이름과 이메일만 조회하세요 (_id 제외).

<details>
<summary>정답 보기</summary>

```javascript
db.users.find(
    { email: { $exists: true, $ne: null } },
    { name: 1, email: 1, _id: 0 }
)
```
</details>

---

### 문제 4: 배열 연산자 (난이도: ⭐⭐⭐)

**요구사항**: `orders` 컬렉션에서 주문 항목(`items` 배열) 중 수량(`quantity`)이 5개 이상이고 가격(`price`)이 10,000원 미만인 항목이 포함된 주문을 조회하세요. 결과는 주문번호, 고객명, 해당 항목만 표시하세요.

<details>
<summary>정답 보기</summary>

```javascript
db.orders.find(
    {
        items: {
            $elemMatch: {
                quantity: { $gte: 5 },
                price: { $lt: 10000 }
            }
        }
    },
    {
        orderNumber: 1,
        customerName: 1,
        items: {
            $elemMatch: {
                quantity: { $gte: 5 },
                price: { $lt: 10000 }
            }
        }
    }
)
```
</details>

---

### 문제 5: 복합 쿼리 (난이도: ⭐⭐⭐)

**요구사항**: `products` 컬렉션에서 다음 조건을 모두 만족하는 상품을 가격 내림차순으로 상위 5개만 조회하세요:
- 카테고리가 "electronics" 또는 "computers"
- 재고가 0보다 큼
- 할인율(`discount` 필드)이 존재하지 않거나 0.3 이하
- 이름, 가격, 재고만 표시 (_id 제외)

<details>
<summary>정답 보기</summary>

```javascript
db.products.find(
    {
        category: { $in: ["electronics", "computers"] },
        stock: { $gt: 0 },
        $or: [
            { discount: { $exists: false } },
            { discount: { $lte: 0.3 } }
        ]
    },
    { name: 1, price: 1, stock: 1, _id: 0 }
)
.sort({ price: -1 })
.limit(5)
```
</details>

---

## 성능 최적화 팁

### 1. Projection 활용

```javascript
// ❌ 나쁜 예: 전체 문서 조회 후 애플리케이션에서 필터링
db.products.find({})  // 모든 필드 반환

// ✅ 좋은 예: 필요한 필드만 조회
db.products.find({}, { name: 1, price: 1 })
```

### 2. 인덱스 활용 쿼리 패턴

```javascript
// 다음 챕터(Chapter 05)에서 인덱스를 배우면 더 효율적
// 자주 쿼리하는 필드는 인덱스 생성 필수

// 예: status 필드에 인덱스가 있다면
db.orders.find({ status: "pending" })  // 빠름

// 정규식은 인덱스 활용 제한적
db.products.find({ name: /^Samsung/ })  // 접두사 매칭은 인덱스 활용 가능
db.products.find({ name: /Samsung/ })   // 부분 매칭은 전체 스캔
```

### 3. Skip 제한

```javascript
// ❌ 나쁜 예: 큰 offset은 성능 저하
db.products.find().skip(100000).limit(20)

// ✅ 좋은 예: Range-based pagination
db.products.find({
    _id: { $gt: lastSeenId }  // 마지막 조회 ID 기준
}).limit(20)
```

---

## 핵심 정리

| 개념 | 설명 | 사용 시점 |
|------|------|----------|
| Comparison Operators | 범위 조건 ($gt, $gte, $lt, $lte, $in 등) | 숫자/날짜 범위 쿼리 |
| Logical Operators | 조건 조합 ($and, $or, $not, $nor) | 복잡한 비즈니스 로직 |
| Element Operators | 필드 존재/타입 ($exists, $type) | 스키마 유연성 활용 |
| Array Operators | 배열 쿼리 ($all, $elemMatch, $size) | 배열 필드 포함 문서 |
| Projection | 필드 선택/제외 | 네트워크 트래픽 최소화 |
| sort/limit/skip | 정렬/페이지네이션 | 결과 집합 제어 |

---

## 다음 단계

다음 챕터에서는 **인덱스**를 학습합니다. 쿼리 성능을 극대화하기 위한 인덱스 전략과 `explain()`을 통한 쿼리 분석 방법을 배웁니다.

→ [Chapter 05: 인덱스](../05-indexes/README.md)

---

## 참고 자료

- [MongoDB Query and Projection Operators](https://www.mongodb.com/docs/manual/reference/operator/query/)
- [Query Documents](https://www.mongodb.com/docs/manual/tutorial/query-documents/)
- [Project Fields](https://www.mongodb.com/docs/manual/tutorial/project-fields-from-query-results/)
- [Cursor Methods](https://www.mongodb.com/docs/manual/reference/method/js-cursor/)
