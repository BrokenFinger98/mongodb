# 07. 스키마 설계 패턴

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다:
- Embedding과 Referencing의 선택 기준과 트레이드오프를 이해합니다
- 관계 타입별(1:1, 1:N, N:M) 최적의 스키마 설계 전략을 선택합니다
- 실무에서 활용되는 MongoDB 설계 패턴(Subset, Computed, Bucket, Outlier)을 적용합니다
- Anti-pattern을 인식하고 회피하는 방법을 습득합니다
- 실제 도메인 요구사항을 MongoDB 스키마로 모델링합니다

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요:
> - [Chapter 06: Aggregation Framework](../06-aggregation/README.md)

**필수 개념**:
- Document 구조와 중첩 Document
- CRUD 기본 연산
- Aggregation Pipeline의 `$lookup` 스테이지

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 예시 코드 | `examples/` | Schema 설계 예시 |
| 실습 문제 | `problems/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/` | 문제 정답 코드 |

---

## 학습 순서

1. 이 README로 개념 학습
2. `examples/` 예시 스키마 분석하기
3. `problems/` 문제 직접 설계하기
4. 막히면 힌트 확인 → `solutions/` 정답 참고

---

## RDB 경험자를 위한 핵심 비교

| 개념 | RDB | MongoDB |
|------|-----|---------|
| **설계 철학** | 정규화 (중복 최소화) | 비정규화 허용 (읽기 최적화) |
| **관계 표현** | Foreign Key + JOIN | Embedding 또는 Referencing |
| **JOIN** | SQL JOIN (자동) | `$lookup` (수동) 또는 애플리케이션 레벨 |
| **데이터 중복** | 회피 대상 | 전략적 중복 허용 |
| **스키마 변경** | ALTER TABLE (비용 큼) | 스키마리스 (유연함) |

**핵심 차이점**: RDB는 "데이터를 어떻게 저장할 것인가"를 중심으로 설계하지만, MongoDB는 **"데이터를 어떻게 사용할 것인가"**를 중심으로 설계합니다.

---

## 핵심 개념

### 1. Embedding vs Referencing

MongoDB 스키마 설계의 가장 중요한 의사결정은 관련 데이터를 **임베딩(Embedding)**할 것인지, **참조(Referencing)**할 것인지 선택하는 것입니다.

#### Embedding (임베딩)

관련 데이터를 하나의 Document 안에 중첩하여 저장합니다.

```javascript
// Embedding 예시: 주문에 고객 정보 포함
{
    _id: ObjectId("..."),
    orderNumber: "ORD-2024-001",
    orderDate: ISODate("2024-02-04"),
    customer: {                          // embedded document
        name: "홍길동",
        email: "hong@example.com",
        phone: "010-1234-5678"
    },
    items: [                              // embedded array
        {
            productName: "노트북",
            price: 1500000,
            quantity: 1
        },
        {
            productName: "마우스",
            price: 30000,
            quantity: 2
        }
    ],
    totalAmount: 1560000,
    status: "pending"
}
```

**장점**:
- 단일 쿼리로 모든 데이터 조회 가능 (성능 우수)
- 데이터 지역성(locality) 확보
- 원자성 보장 (단일 Document는 항상 원자적)

**단점**:
- 데이터 중복 가능성
- Document 크기 제한 (16MB)
- 임베딩된 데이터 독립 업데이트 어려움

#### Referencing (참조)

관련 데이터를 별도 Collection에 저장하고 ID로 참조합니다.

```javascript
// Referencing 예시: 주문과 고객을 분리

// customers 컬렉션
{
    _id: ObjectId("650a1b2c3d4e5f6789012345"),
    name: "홍길동",
    email: "hong@example.com",
    phone: "010-1234-5678",
    address: "서울시 강남구"
}

// orders 컬렉션
{
    _id: ObjectId("..."),
    orderNumber: "ORD-2024-001",
    orderDate: ISODate("2024-02-04"),
    customerId: ObjectId("650a1b2c3d4e5f6789012345"),  // reference
    items: [
        { productId: ObjectId("..."), quantity: 1 },
        { productId: ObjectId("..."), quantity: 2 }
    ],
    totalAmount: 1560000,
    status: "pending"
}
```

**장점**:
- 데이터 중복 없음
- 각 엔티티 독립적 관리 가능
- Document 크기 제한 회피

**단점**:
- 여러 쿼리 필요 (또는 `$lookup` 사용)
- 참조 무결성 자동 보장 없음 (애플리케이션 책임)

#### 선택 기준

```mermaid
graph TD
    A[관련 데이터 설계 시작] --> B{데이터가 항상<br/>함께 조회되는가?}
    B -->|Yes| C{데이터 크기가<br/>작은가? 16MB 미만}
    B -->|No| D[Referencing 선택]
    C -->|Yes| E{데이터가<br/>자주 변경되는가?}
    C -->|No| D
    E -->|No| F[Embedding 선택]
    E -->|Yes| G{독립적<br/>업데이트 필요?}
    G -->|Yes| D
    G -->|No| F
```

**결정 가이드**:

| 조건 | 권장 방식 |
|------|----------|
| 데이터가 항상 함께 읽힘 | Embedding |
| 데이터가 독립적으로 읽힘 | Referencing |
| 1:1 또는 1:Few 관계 | Embedding |
| 1:Many (Many가 매우 큼) | Referencing |
| 데이터가 자주 변경됨 | Referencing |
| 데이터가 거의 불변 | Embedding |
| 읽기 성능이 최우선 | Embedding |
| 쓰기 성능이 최우선 | Referencing |

---

### 2. 관계 타입별 설계 전략

#### One-to-One (1:1)

**권장**: Embedding

```javascript
// 사용자와 프로필 (1:1)
{
    _id: ObjectId("..."),
    username: "hong",
    email: "hong@example.com",
    profile: {                    // embedded 1:1
        firstName: "길동",
        lastName: "홍",
        birthDate: ISODate("1990-01-01"),
        bio: "안녕하세요"
    },
    createdAt: ISODate("...")
}
```

**예외**: 프로필 데이터가 매우 크거나 선택적으로 로드되어야 하는 경우 Referencing 사용

#### One-to-Few (1:N, N이 작음)

**권장**: Embedding with Array

```javascript
// 블로그 포스트와 댓글 (1:Few, 댓글이 100개 이하)
{
    _id: ObjectId("..."),
    title: "MongoDB 스키마 설계",
    content: "...",
    author: "홍길동",
    comments: [                   // embedded array (few)
        {
            _id: ObjectId("..."),
            author: "김철수",
            content: "좋은 글입니다",
            createdAt: ISODate("...")
        },
        {
            _id: ObjectId("..."),
            author: "이영희",
            content: "감사합니다",
            createdAt: ISODate("...")
        }
    ],
    createdAt: ISODate("...")
}
```

**최대 배열 크기 가이드**: 일반적으로 100-1000개 정도까지 Embedding 권장

#### One-to-Many (1:N, N이 큼)

**권장**: Referencing with Array

```javascript
// 사용자와 주문 (1:Many, 주문이 수천 개 이상)

// users 컬렉션
{
    _id: ObjectId("650a1b2c3d4e5f6789012345"),
    name: "홍길동",
    email: "hong@example.com"
}

// orders 컬렉션 (Parent Reference Pattern)
{
    _id: ObjectId("..."),
    orderNumber: "ORD-001",
    customerId: ObjectId("650a1b2c3d4e5f6789012345"),  // reference to parent
    totalAmount: 100000,
    orderDate: ISODate("...")
}

// 조회 시
db.orders.find({ customerId: ObjectId("650a1b2c3d4e5f6789012345") })
```

**패턴 비교**:

| 패턴 | 저장 위치 | 사용 시점 |
|------|----------|----------|
| **Child Referencing** | Parent에 자식 ID 배열 | 자식이 적을 때 |
| **Parent Referencing** | Child에 부모 ID | 자식이 많을 때 (권장) |
| **Two-Way Referencing** | 양쪽 모두 저장 | 양방향 조회가 빈번할 때 |

#### One-to-Squillions (1:매우 많음)

**권장**: Parent Referencing + Subset Pattern

```javascript
// 제품과 리뷰 (1:Squillions, 리뷰가 수백만 개)

// products 컬렉션 (최신 리뷰 일부만 임베딩)
{
    _id: ObjectId("..."),
    name: "아이폰 15 Pro",
    price: 1500000,
    reviewStats: {
        averageRating: 4.5,
        totalCount: 1500000
    },
    recentReviews: [              // Subset Pattern: 최근 10개만
        {
            author: "김철수",
            rating: 5,
            comment: "최고입니다",
            createdAt: ISODate("...")
        }
        // ... 9개 더
    ]
}

// reviews 컬렉션 (전체 리뷰)
{
    _id: ObjectId("..."),
    productId: ObjectId("..."),   // reference to parent
    author: "김철수",
    rating: 5,
    comment: "최고입니다",
    createdAt: ISODate("...")
}
```

#### Many-to-Many (N:M)

**방법 1**: 참조 배열 (양방향 또는 단방향)

```javascript
// 학생과 수업 (N:M)

// students 컬렉션
{
    _id: ObjectId("..."),
    name: "홍길동",
    courseIds: [                  // array of references
        ObjectId("course1"),
        ObjectId("course2"),
        ObjectId("course3")
    ]
}

// courses 컬렉션
{
    _id: ObjectId("course1"),
    title: "MongoDB 기초",
    studentIds: [                 // array of references (양방향)
        ObjectId("..."),
        ObjectId("...")
    ]
}
```

**방법 2**: 중간 컬렉션 (추가 속성이 필요한 경우)

```javascript
// 학생-수업 등록 정보에 등록일, 성적 등이 필요한 경우

// enrollments 컬렉션 (중간 컬렉션)
{
    _id: ObjectId("..."),
    studentId: ObjectId("..."),
    courseId: ObjectId("..."),
    enrolledAt: ISODate("..."),
    grade: "A+",
    completed: true
}
```

---

### 3. MongoDB 설계 패턴

#### Subset Pattern (부분 집합 패턴)

**문제**: 관련 데이터가 너무 많아서 전부 임베딩할 수 없는 경우

**해결**: 자주 접근하는 데이터만 임베딩하고, 나머지는 별도 컬렉션에 저장

```javascript
// 영화와 리뷰 예시

// movies 컬렉션
{
    _id: ObjectId("..."),
    title: "인터스텔라",
    year: 2014,
    director: "크리스토퍼 놀란",
    reviewStats: {
        averageRating: 4.8,
        totalCount: 250000
    },
    topReviews: [                 // Subset: 평점 높은 상위 5개만
        {
            author: "김영화",
            rating: 5,
            comment: "인생 영화",
            likes: 1520
        }
        // ... 4개 더
    ]
}

// reviews 컬렉션 (전체 리뷰)
{
    _id: ObjectId("..."),
    movieId: ObjectId("..."),
    author: "김영화",
    rating: 5,
    comment: "인생 영화",
    likes: 1520,
    createdAt: ISODate("...")
}
```

**장점**:
- 빠른 읽기 (대부분의 경우 단일 쿼리)
- 전체 데이터 접근 가능
- Document 크기 제한 회피

```mermaid
graph LR
    A[전체 데이터] --> B[자주 사용되는 Subset]
    A --> C[나머지 전체 데이터]
    B --> D[Parent Document에 임베딩]
    C --> E[별도 Collection에 저장]
```

#### Computed Pattern (계산된 값 패턴)

**문제**: 집계 계산이 매번 필요하고 비용이 큰 경우

**해결**: 미리 계산된 값을 Document에 저장

```javascript
// 주문 집계 정보를 고객 Document에 저장

// customers 컬렉션
{
    _id: ObjectId("..."),
    name: "홍길동",
    email: "hong@example.com",
    orderStats: {                 // Computed Pattern
        totalOrders: 45,
        totalSpent: 5670000,
        averageOrderValue: 126000,
        lastOrderDate: ISODate("2024-02-01"),
        lastUpdated: ISODate("2024-02-04")
    }
}

// orders 컬렉션에는 개별 주문 저장
```

**업데이트 전략**:

```javascript
// 주문 생성 시 고객 통계 업데이트
db.customers.updateOne(
    { _id: customerId },
    {
        $inc: {
            "orderStats.totalOrders": 1,
            "orderStats.totalSpent": orderAmount
        },
        $set: {
            "orderStats.lastOrderDate": new Date(),
            "orderStats.lastUpdated": new Date()
        }
    }
)

// 평균값은 주기적으로 재계산
db.customers.updateOne(
    { _id: customerId },
    [{
        $set: {
            "orderStats.averageOrderValue": {
                $divide: ["$orderStats.totalSpent", "$orderStats.totalOrders"]
            }
        }
    }]
)
```

**장점**:
- 읽기 성능 대폭 향상
- Aggregation 부하 감소

**단점**:
- 쓰기 시 추가 작업 필요
- 일관성 관리 필요

#### Bucket Pattern (버킷 패턴)

**문제**: 시계열 데이터나 IoT 센서 데이터처럼 작은 Document가 대량 생성되는 경우

**해결**: 시간 단위로 여러 데이터를 하나의 Document에 묶음

```javascript
// IoT 온도 센서 데이터

// 일반적인 방식 (비효율적)
{
    _id: ObjectId("..."),
    sensorId: "sensor-001",
    temperature: 23.5,
    timestamp: ISODate("2024-02-04T10:00:00Z")
}
// 1분마다 1개씩 저장 → 하루 1440개 Document

// Bucket Pattern (효율적)
{
    _id: ObjectId("..."),
    sensorId: "sensor-001",
    date: ISODate("2024-02-04"),
    hour: 10,                     // 10시 버킷
    measurements: [               // 1시간 동안의 데이터를 배열로
        { minute: 0, temperature: 23.5 },
        { minute: 1, temperature: 23.6 },
        { minute: 2, temperature: 23.4 }
        // ... 60개
    ],
    stats: {                      // 버킷 내 통계
        count: 60,
        avgTemp: 23.5,
        minTemp: 22.8,
        maxTemp: 24.2
    }
}
// 1시간마다 1개 저장 → 하루 24개 Document
```

**장점**:
- Document 수 대폭 감소 (저장 효율)
- 인덱스 크기 감소
- 시간 범위 쿼리 성능 향상

**업데이트 전략**:

```javascript
// 새 측정값 추가
db.sensorData.updateOne(
    {
        sensorId: "sensor-001",
        date: ISODate("2024-02-04"),
        hour: 10
    },
    {
        $push: {
            measurements: { minute: 3, temperature: 23.7 }
        },
        $inc: { "stats.count": 1 }
    },
    { upsert: true }
)
```

**적용 사례**:
- IoT 센서 데이터
- 로그 데이터
- 주식 시세 데이터
- 웹 분석 이벤트

```mermaid
graph TD
    A[시계열 데이터] --> B[시간 단위 그룹화]
    B --> C[1시간 버킷]
    B --> D[1일 버킷]
    B --> E[1개월 버킷]
    C --> F[배열로 저장]
    D --> F
    E --> F
```

#### Outlier Pattern (이상치 패턴)

**문제**: 대부분 정상이지만 일부 극단적인 케이스가 있는 경우

**해결**: 일반 케이스는 Embedding, 극단 케이스는 Referencing

```javascript
// 영화 배우 정보

// 일반적인 배우 (출연작 10개 이하)
{
    _id: ObjectId("..."),
    name: "김배우",
    movies: [                     // 직접 임베딩
        { title: "영화1", year: 2020, role: "주연" },
        { title: "영화2", year: 2021, role: "조연" }
        // ... 총 8개
    ],
    hasOverflow: false
}

// 이상치 배우 (출연작 수백 개 - 송강호, 유해진 등)
{
    _id: ObjectId("..."),
    name: "송강호",
    movies: [                     // 최근 20개만 임베딩
        { title: "기생충", year: 2019, role: "주연" },
        // ... 19개 더
    ],
    hasOverflow: true             // 추가 데이터 있음을 표시
}

// actor_movies 컬렉션 (이상치의 전체 데이터)
{
    _id: ObjectId("..."),
    actorId: ObjectId("..."),
    movies: [
        // 전체 출연작 리스트
    ]
}
```

**조회 로직**:

```javascript
// 애플리케이션 코드
const actor = db.actors.findOne({ name: "송강호" })

if (actor.hasOverflow) {
    // 이상치인 경우 추가 쿼리
    const allMovies = db.actor_movies.findOne({ actorId: actor._id })
    actor.allMovies = allMovies.movies
}
```

**장점**:
- 일반 케이스의 성능 최적화
- 극단 케이스 처리 가능
- Document 크기 제한 회피

#### Attribute Pattern (속성 패턴)

**문제**: 제품 스펙처럼 필드가 동적이고 검색이 필요한 경우

**해결**: Key-Value 배열로 저장하여 유연성과 인덱싱 확보

```javascript
// 일반적인 방식 (인덱스 비효율적)
{
    _id: ObjectId("..."),
    name: "노트북 A",
    category: "전자제품",
    spec_cpu: "Intel i7",
    spec_ram: "16GB",
    spec_storage: "512GB SSD",
    spec_screen: "15.6인치"
    // 제품마다 다른 spec 필드들...
}

// Attribute Pattern
{
    _id: ObjectId("..."),
    name: "노트북 A",
    category: "전자제품",
    specs: [                      // key-value 배열
        { k: "cpu", v: "Intel i7" },
        { k: "ram", v: "16GB" },
        { k: "storage", v: "512GB SSD" },
        { k: "screen", v: "15.6인치" }
    ]
}

// 인덱스 생성
db.products.createIndex({ "specs.k": 1, "specs.v": 1 })

// 검색
db.products.find({
    "specs": { $elemMatch: { k: "cpu", v: /Intel/ } }
})
```

**장점**:
- 동적 필드 처리 용이
- 공통 인덱스 생성 가능
- 검색 쿼리 일관성

---

### 4. Anti-patterns와 회피 방법

#### Anti-pattern 1: Massive Arrays

**문제**: 배열이 무한정 증가하는 설계

```javascript
// BAD: 배열이 계속 증가
{
    _id: ObjectId("..."),
    userId: "user123",
    loginHistory: [
        { timestamp: ISODate("..."), ip: "1.2.3.4" }
        // 수년간 쌓이면 수만 개...
    ]
}
```

**해결책**:
- Parent Referencing 사용
- Bucket Pattern 적용
- 오래된 데이터 아카이빙

```javascript
// GOOD: Bucket Pattern
{
    _id: ObjectId("..."),
    userId: "user123",
    month: "2024-02",
    loginHistory: [
        // 이번 달 로그인 기록만
    ]
}
```

#### Anti-pattern 2: Massive Number of Collections

**문제**: Collection을 너무 많이 생성 (사용자별, 날짜별 등)

```javascript
// BAD: 사용자마다 Collection 생성
db.user_hong_orders
db.user_kim_orders
db.user_lee_orders
// 수십만 개의 Collection...
```

**해결책**: 단일 Collection에 필터 필드 추가

```javascript
// GOOD: 단일 Collection + 인덱스
db.orders.find({ userId: "hong" })
db.orders.createIndex({ userId: 1 })
```

#### Anti-pattern 3: Unnecessary Indexes

**문제**: 모든 필드에 인덱스 생성

```javascript
// BAD: 과도한 인덱스
db.users.createIndex({ email: 1 })
db.users.createIndex({ name: 1 })
db.users.createIndex({ phone: 1 })
db.users.createIndex({ address: 1 })
db.users.createIndex({ age: 1 })
// 쓰기 성능 저하, 저장 공간 낭비
```

**해결책**: 실제 쿼리 패턴 분석 후 필요한 인덱스만 생성

```javascript
// GOOD: 필수 인덱스만
db.users.createIndex({ email: 1 }, { unique: true })  // 로그인용
db.users.createIndex({ name: 1 })                     // 검색용
```

#### Anti-pattern 4: Bloated Documents

**문제**: Document에 너무 많은 데이터 포함

```javascript
// BAD: 모든 것을 임베딩
{
    _id: ObjectId("..."),
    username: "hong",
    profile: { /* 큰 데이터 */ },
    preferences: { /* 수백 개 설정 */ },
    friends: [ /* 수천 명 */ ],
    posts: [ /* 모든 게시글 */ ],
    comments: [ /* 모든 댓글 */ ]
    // Document 크기 폭발...
}
```

**해결책**: 접근 패턴에 따라 분리

```javascript
// GOOD: 필요한 것만 임베딩, 나머지는 별도 Collection
{
    _id: ObjectId("..."),
    username: "hong",
    profile: { /* 기본 정보만 */ },
    friendCount: 1234,           // 통계만 저장
    postCount: 567
}

// 별도 Collection들
db.friends.find({ userId: ObjectId("...") })
db.posts.find({ authorId: ObjectId("...") })
```

#### Anti-pattern 5: Separation Anxiety

**문제**: RDB 사고방식으로 과도하게 정규화

```javascript
// BAD: 불필요한 정규화
// addresses 컬렉션
{
    _id: ObjectId("..."),
    street: "강남대로 123",
    city: "서울",
    zipcode: "12345"
}

// users 컬렉션
{
    _id: ObjectId("..."),
    name: "홍길동",
    addressId: ObjectId("...")   // 항상 함께 조회되는데 분리
}
```

**해결책**: 함께 사용되는 데이터는 임베딩

```javascript
// GOOD: Embedding
{
    _id: ObjectId("..."),
    name: "홍길동",
    address: {
        street: "강남대로 123",
        city: "서울",
        zipcode: "12345"
    }
}
```

---

## 실전 스키마 설계 프로세스

### 1. 요구사항 분석

```mermaid
graph TD
    A[비즈니스 요구사항] --> B[도메인 엔티티 식별]
    B --> C[관계 파악]
    C --> D[접근 패턴 분석]
    D --> E[읽기/쓰기 비율 측정]
    E --> F[데이터 크기 예측]
    F --> G[스키마 설계 결정]
```

**질문 리스트**:
1. 어떤 데이터를 저장하는가?
2. 데이터 간 관계는?
3. 주요 쿼리 패턴은?
4. 읽기와 쓰기 비율은?
5. 데이터 증가 속도는?
6. 응답 시간 요구사항은?

### 2. 설계 의사결정 트리

```mermaid
graph TD
    A[관련 데이터 설계] --> B{함께 조회되는가?}
    B -->|Yes| C{데이터 크기<br/>16MB 이하?}
    B -->|No| D[Referencing]

    C -->|Yes| E{관계 타입은?}
    C -->|No| F[Subset Pattern 고려]

    E -->|1:1| G[Embedding]
    E -->|1:Few| G
    E -->|1:Many| H{Many가<br/>얼마나 큰가?}
    E -->|N:M| I[Reference Array<br/>또는 중간 Collection]

    H -->|< 1000| G
    H -->|> 1000| J{자주 접근하는<br/>일부만 필요?}

    J -->|Yes| K[Subset Pattern]
    J -->|No| D

    F --> L[자주 사용 데이터만<br/>임베딩]
```

### 3. 실습 예제: 블로그 플랫폼 설계

**요구사항**:
- 사용자는 여러 게시글 작성 가능
- 게시글은 여러 댓글 보유 (평균 10개, 최대 1000개)
- 게시글은 여러 태그 보유 (평균 3-5개)
- 사용자는 다른 사용자를 팔로우 (평균 100명, 최대 10000명)

**설계 결정**:

```javascript
// users 컬렉션
{
    _id: ObjectId("..."),
    username: "hong",
    email: "hong@example.com",
    profile: {                    // 1:1 → Embedding
        bio: "개발자입니다",
        avatar: "avatar.jpg",
        website: "https://..."
    },
    stats: {                      // Computed Pattern
        postCount: 45,
        followerCount: 230,
        followingCount: 180
    },
    createdAt: ISODate("...")
}

// posts 컬렉션
{
    _id: ObjectId("..."),
    authorId: ObjectId("..."),    // 1:Many → Parent Reference
    title: "MongoDB 스키마 설계",
    content: "...",
    tags: ["mongodb", "database", "nosql"],  // 1:Few → Embedding
    comments: [                   // 1:Many → Embedding (Few일 때)
        {
            _id: ObjectId("..."),
            author: "kim",
            content: "좋은 글입니다",
            createdAt: ISODate("...")
        }
        // 최대 100개까지만 임베딩
    ],
    commentCount: 95,
    hasMoreComments: false,       // Outlier Pattern 플래그
    stats: {                      // Computed Pattern
        views: 1520,
        likes: 85
    },
    createdAt: ISODate("...")
}

// post_comments 컬렉션 (댓글이 100개 초과 시)
{
    _id: ObjectId("..."),
    postId: ObjectId("..."),      // Outlier Pattern
    comments: [
        // 추가 댓글들
    ]
}

// follows 컬렉션 (N:M)
{
    _id: ObjectId("..."),
    followerId: ObjectId("..."),
    followingId: ObjectId("..."),
    createdAt: ISODate("...")
}

// 인덱스 설계
db.posts.createIndex({ authorId: 1, createdAt: -1 })  // 사용자별 최신 글
db.posts.createIndex({ tags: 1 })                       // 태그 검색
db.follows.createIndex({ followerId: 1 })               // 팔로잉 목록
db.follows.createIndex({ followingId: 1 })              // 팔로워 목록
```

---

## 핵심 정리

| 패턴/개념 | 사용 시점 | 주요 이점 |
|----------|----------|----------|
| **Embedding** | 데이터가 함께 조회, 1:1, 1:Few | 단일 쿼리, 높은 읽기 성능 |
| **Referencing** | 데이터가 독립 조회, 1:Many, N:M | 데이터 중복 없음, 독립 관리 |
| **Subset Pattern** | 관련 데이터가 매우 많음 | 빠른 접근 + 전체 데이터 보존 |
| **Computed Pattern** | 집계 계산이 빈번함 | 읽기 성능 향상 |
| **Bucket Pattern** | 시계열/IoT 데이터 | Document 수 감소, 효율성 |
| **Outlier Pattern** | 극단적 케이스 존재 | 일반 케이스 최적화 |
| **Attribute Pattern** | 동적 필드 필요 | 유연성 + 인덱싱 |

---

## 실습 가이드

### 실습 1: Embedding vs Referencing 비교

**목표**: 두 방식의 성능 차이 체험

**시나리오**: 전자상거래 주문 시스템

**실습 코드**: `/Users/yu-sun00/Desktop/mongodb/chapters/07-schema-design/`

| 파일 | 위치 | 설명 |
|------|------|------|
| `01-embedding-example.js` | `chapters/07-schema-design/` | Embedding 방식 구현 |
| `02-referencing-example.js` | `chapters/07-schema-design/` | Referencing 방식 구현 |
| `03-performance-test.js` | `chapters/07-schema-design/` | 성능 비교 테스트 |

**단계**:

1. **Embedding 방식 구현**

```javascript
// 01-embedding-example.js

// 주문에 모든 정보 임베딩
db.orders_embedded.insertOne({
    orderNumber: "ORD-001",
    orderDate: new Date(),
    customer: {
        name: "홍길동",
        email: "hong@example.com",
        phone: "010-1234-5678"
    },
    items: [
        {
            productName: "노트북",
            price: 1500000,
            quantity: 1
        },
        {
            productName: "마우스",
            price: 30000,
            quantity: 2
        }
    ],
    totalAmount: 1560000,
    status: "pending"
})

// 조회 (단일 쿼리)
const order = db.orders_embedded.findOne({ orderNumber: "ORD-001" })
print("Order:", order)
print("Customer Name:", order.customer.name)
print("Items:", order.items.length)
```

2. **Referencing 방식 구현**

```javascript
// 02-referencing-example.js

// 고객 정보 별도 저장
const customerId = db.customers.insertOne({
    name: "홍길동",
    email: "hong@example.com",
    phone: "010-1234-5678"
}).insertedId

// 제품 정보 별도 저장
const laptop = db.products.insertOne({
    name: "노트북",
    price: 1500000
}).insertedId

const mouse = db.products.insertOne({
    name: "마우스",
    price: 30000
}).insertedId

// 주문은 참조만 저장
db.orders_referenced.insertOne({
    orderNumber: "ORD-001",
    orderDate: new Date(),
    customerId: customerId,
    items: [
        { productId: laptop, quantity: 1 },
        { productId: mouse, quantity: 2 }
    ],
    totalAmount: 1560000,
    status: "pending"
})

// 조회 (여러 쿼리 또는 $lookup)
const order = db.orders_referenced.findOne({ orderNumber: "ORD-001" })
const customer = db.customers.findOne({ _id: order.customerId })
const products = db.products.find({
    _id: { $in: order.items.map(item => item.productId) }
}).toArray()

print("Order:", order)
print("Customer:", customer)
print("Products:", products)
```

3. **성능 비교**

```javascript
// 03-performance-test.js

// 1000개 주문 생성 (Embedding)
const embeddingStart = Date.now()
for (let i = 0; i < 1000; i++) {
    db.orders_embedded.insertOne({
        orderNumber: `ORD-E-${i}`,
        customer: { name: `Customer${i}`, email: `customer${i}@test.com` },
        items: [
            { productName: "Product1", price: 10000, quantity: 1 },
            { productName: "Product2", price: 20000, quantity: 2 }
        ],
        totalAmount: 50000
    })
}
const embeddingEnd = Date.now()
print(`Embedding 삽입 시간: ${embeddingEnd - embeddingStart}ms`)

// 1000개 주문 조회 (Embedding)
const embeddingQueryStart = Date.now()
db.orders_embedded.find({}).forEach(order => {
    // 모든 정보 접근 가능
    const customerName = order.customer.name
    const itemCount = order.items.length
})
const embeddingQueryEnd = Date.now()
print(`Embedding 조회 시간: ${embeddingQueryEnd - embeddingQueryStart}ms`)

// Referencing 방식 동일 테스트 후 비교
```

### 실습 2: Subset Pattern 구현

**시나리오**: 제품 리뷰 시스템 (리뷰가 수만 개 이상)

```javascript
// 제품에 최신 리뷰 10개만 임베딩
db.products.insertOne({
    _id: ObjectId("..."),
    name: "아이폰 15 Pro",
    price: 1500000,
    reviewStats: {
        averageRating: 4.5,
        totalCount: 15230
    },
    recentReviews: [
        {
            author: "김철수",
            rating: 5,
            comment: "최고입니다",
            createdAt: new Date("2024-02-04")
        }
        // ... 9개 더
    ]
})

// 전체 리뷰는 별도 컬렉션
for (let i = 0; i < 15230; i++) {
    db.reviews.insertOne({
        productId: ObjectId("..."),
        author: `User${i}`,
        rating: Math.floor(Math.random() * 5) + 1,
        comment: `리뷰 내용 ${i}`,
        createdAt: new Date()
    })
}

// 쿼리: 대부분의 경우 제품 정보 + 최신 리뷰만 필요
const product = db.products.findOne({ name: "아이폰 15 Pro" })
print("Recent Reviews:", product.recentReviews)

// 전체 리뷰가 필요한 경우에만 추가 쿼리
const allReviews = db.reviews.find({ productId: product._id })
    .sort({ createdAt: -1 })
    .toArray()
```

### 실습 3: Bucket Pattern 구현

**시나리오**: IoT 온도 센서 데이터

```javascript
// 센서 데이터 수집 시뮬레이션
function recordTemperature(sensorId, temperature, timestamp) {
    const date = new Date(timestamp)
    const dateOnly = new Date(date.toISOString().split('T')[0])
    const hour = date.getHours()

    // 시간별 버킷에 데이터 추가
    db.sensorData.updateOne(
        {
            sensorId: sensorId,
            date: dateOnly,
            hour: hour
        },
        {
            $push: {
                measurements: {
                    minute: date.getMinutes(),
                    temperature: temperature,
                    timestamp: timestamp
                }
            },
            $inc: { "stats.count": 1 },
            $min: { "stats.minTemp": temperature },
            $max: { "stats.maxTemp": temperature }
        },
        { upsert: true }
    )
}

// 1시간 동안의 데이터 수집
for (let minute = 0; minute < 60; minute++) {
    const timestamp = new Date(2024, 1, 4, 10, minute)
    const temperature = 23 + Math.random() * 2  // 23-25도
    recordTemperature("sensor-001", temperature, timestamp)
}

// 조회: 특정 시간의 모든 데이터
const hourlyData = db.sensorData.findOne({
    sensorId: "sensor-001",
    date: new Date("2024-02-04"),
    hour: 10
})

print("측정 횟수:", hourlyData.stats.count)
print("평균 온도:", hourlyData.stats.avgTemp)
print("최저/최고:", hourlyData.stats.minTemp, hourlyData.stats.maxTemp)
```

### 실습 4: Spring Data MongoDB 적용

**Entity 설계**:

```java
// Product.java - Subset Pattern
@Document(collection = "products")
public class Product {
    @Id
    private String id;

    private String name;
    private BigDecimal price;

    // Computed Pattern
    @Field("reviewStats")
    private ReviewStats reviewStats;

    // Subset Pattern
    @Field("recentReviews")
    private List<Review> recentReviews;

    @Data
    public static class ReviewStats {
        private Double averageRating;
        private Integer totalCount;
    }

    @Data
    public static class Review {
        private String author;
        private Integer rating;
        private String comment;
        private LocalDateTime createdAt;
    }
}

// Review.java - 전체 리뷰
@Document(collection = "reviews")
public class Review {
    @Id
    private String id;

    @Indexed
    private String productId;

    private String author;
    private Integer rating;
    private String comment;

    @CreatedDate
    private LocalDateTime createdAt;
}
```

**Repository**:

```java
public interface ProductRepository extends MongoRepository<Product, String> {
    // 기본 CRUD
}

public interface ReviewRepository extends MongoRepository<Review, String> {
    List<Review> findByProductIdOrderByCreatedAtDesc(String productId);

    @Aggregation(pipeline = {
        "{ $match: { productId: ?0 } }",
        "{ $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }"
    })
    ReviewAggregation getReviewStats(String productId);
}
```

**Service 로직**:

```java
@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository productRepository;
    private final ReviewRepository reviewRepository;

    // 리뷰 추가 시 제품 통계 및 최신 리뷰 업데이트
    @Transactional
    public void addReview(String productId, Review review) {
        // 1. 리뷰 저장
        review.setProductId(productId);
        reviewRepository.save(review);

        // 2. 제품의 recentReviews 업데이트 (Subset Pattern)
        List<Review> recentReviews = reviewRepository
            .findByProductIdOrderByCreatedAtDesc(productId)
            .stream()
            .limit(10)
            .collect(Collectors.toList());

        // 3. 통계 재계산 (Computed Pattern)
        ReviewAggregation stats = reviewRepository.getReviewStats(productId);

        // 4. 제품 Document 업데이트
        Product product = productRepository.findById(productId)
            .orElseThrow();

        product.setRecentReviews(recentReviews);
        product.getReviewStats().setAverageRating(stats.getAvgRating());
        product.getReviewStats().setTotalCount(stats.getCount());

        productRepository.save(product);
    }
}
```

---

## 확인 문제

### 문제 1: 설계 선택

다음 시나리오에 적합한 스키마 설계 방식을 선택하고 이유를 설명하세요.

**시나리오 A**: 사용자 프로필 (이름, 이메일, 전화번호, 주소)
- [ ] Embedding
- [ ] Referencing
- **이유**: _______________

**시나리오 B**: 전자책 플랫폼의 책과 장 (1권에 평균 20장)
- [ ] Embedding
- [ ] Referencing
- **이유**: _______________

**시나리오 C**: 소셜 미디어의 사용자와 팔로워 (평균 500명, 최대 100만 명)
- [ ] Embedding
- [ ] Referencing
- [ ] Subset Pattern
- **이유**: _______________

<details>
<summary>정답 보기</summary>

**A**: Embedding
- 프로필 정보는 항상 사용자와 함께 조회됨
- 데이터 크기 작고 1:1 관계
- 독립적으로 조회될 필요 없음

**B**: Embedding
- 평균 20장은 적은 수 (Few)
- 책과 장은 항상 함께 조회됨
- Document 크기 제한 문제 없음

**C**: Subset Pattern 또는 Referencing
- 팔로워 수가 매우 많음 (Many to Squillions)
- 전체 팔로워를 임베딩하면 Document 크기 초과 가능
- 최근 팔로워 일부만 임베딩하고 나머지는 별도 컬렉션 (Subset)
- 또는 전체를 별도 컬렉션으로 관리 (Referencing)

</details>

### 문제 2: 패턴 식별

다음 코드가 사용하는 설계 패턴을 식별하세요.

```javascript
// 코드 A
{
    userId: "user123",
    date: ISODate("2024-02-04"),
    activities: [
        { time: "10:00", action: "login" },
        { time: "10:05", action: "view_page" },
        { time: "10:10", action: "click_button" }
        // ... 수백 개
    ]
}
```

**패턴**: _______________

```javascript
// 코드 B
{
    productId: "prod-001",
    salesMetrics: {
        totalSold: 1520,
        revenue: 15200000,
        lastSaleDate: ISODate("2024-02-04"),
        lastUpdated: ISODate("2024-02-04")
    }
}
```

**패턴**: _______________

<details>
<summary>정답 보기</summary>

**코드 A**: Bucket Pattern
- 시간별로 여러 활동을 하나의 Document에 묶음
- 작은 이벤트들을 버킷으로 그룹화

**코드 B**: Computed Pattern
- 미리 계산된 집계 값 저장
- 매번 Aggregation하지 않고 사전 계산

</details>

### 문제 3: Anti-pattern 찾기

다음 스키마 설계에서 문제점을 찾고 개선 방안을 제시하세요.

```javascript
// 사용자 Collection
{
    _id: ObjectId("..."),
    username: "hong",
    email: "hong@example.com",
    posts: [
        { title: "Post 1", content: "...", comments: [...], likes: [...] },
        { title: "Post 2", content: "...", comments: [...], likes: [...] },
        // ... 수천 개 게시글
    ],
    followers: [ ObjectId("..."), ObjectId("..."), /* 수만 개 */ ],
    following: [ ObjectId("..."), ObjectId("..."), /* 수만 개 */ ]
}
```

**문제점**:
1. _______________
2. _______________
3. _______________

**개선 방안**:
_______________

<details>
<summary>정답 보기</summary>

**문제점**:
1. Massive Arrays: posts, followers, following 배열이 무한정 증가
2. Bloated Documents: Document 크기가 16MB 제한 초과 가능
3. 성능 저하: 사용자 기본 정보 조회 시에도 모든 게시글/팔로워 데이터 로드

**개선 방안**:
```javascript
// users 컬렉션 (기본 정보만)
{
    _id: ObjectId("..."),
    username: "hong",
    email: "hong@example.com",
    stats: {
        postCount: 1520,
        followerCount: 25000,
        followingCount: 1200
    }
}

// posts 컬렉션 (별도 관리)
{
    _id: ObjectId("..."),
    authorId: ObjectId("..."),  // Parent Reference
    title: "Post 1",
    content: "...",
    commentCount: 45
}

// follows 컬렉션 (N:M)
{
    _id: ObjectId("..."),
    followerId: ObjectId("..."),
    followingId: ObjectId("...")
}

// comments 컬렉션 (별도 관리)
{
    _id: ObjectId("..."),
    postId: ObjectId("..."),
    author: "kim",
    content: "..."
}
```

</details>

### 문제 4: 실전 설계

**요구사항**: 온라인 강의 플랫폼 설계

- 강사는 여러 강의 개설 가능
- 강의는 여러 섹션으로 구성 (평균 10개, 최대 50개)
- 각 섹션은 여러 강의 영상 포함 (평균 5개, 최대 20개)
- 수강생은 여러 강의 등록 가능
- 수강생의 진도 추적 필요 (어느 영상까지 봤는지)

**설계 과제**:
1. Collection 구조 설계
2. Embedding vs Referencing 선택 및 이유
3. 주요 쿼리 패턴 3가지 작성

<details>
<summary>예시 답안 보기</summary>

```javascript
// 1. Collection 구조

// instructors 컬렉션
{
    _id: ObjectId("..."),
    name: "김강사",
    email: "kim@example.com",
    bio: "10년 경력",
    courseCount: 5
}

// courses 컬렉션
{
    _id: ObjectId("..."),
    instructorId: ObjectId("..."),  // Referencing (강사는 독립 엔티티)
    title: "MongoDB 마스터 클래스",
    description: "...",
    price: 99000,
    sections: [                      // Embedding (Few, 함께 조회)
        {
            _id: ObjectId("..."),
            title: "Section 1: 시작하기",
            order: 1,
            videos: [                // Embedding (Few, 함께 조회)
                {
                    _id: ObjectId("..."),
                    title: "강의 소개",
                    duration: 300,
                    url: "https://...",
                    order: 1
                }
            ]
        }
    ],
    stats: {                         // Computed Pattern
        totalVideos: 50,
        totalDuration: 18000,
        enrollmentCount: 1520
    }
}

// enrollments 컬렉션 (N:M)
{
    _id: ObjectId("..."),
    studentId: ObjectId("..."),
    courseId: ObjectId("..."),
    enrolledAt: ISODate("..."),
    progress: {                      // 진도 추적
        completedVideos: [
            ObjectId("video1"),
            ObjectId("video2")
        ],
        lastWatchedVideo: ObjectId("..."),
        lastWatchedAt: ISODate("..."),
        completionRate: 40
    }
}

// 2. 설계 이유
// - sections/videos: 강의와 항상 함께 조회, 크기 제한 내, 1:Few → Embedding
// - instructor: 독립적 관리 필요, 여러 강의에서 참조 → Referencing
// - enrollments: N:M 관계, 진도 정보 추가 필요 → 중간 컬렉션

// 3. 주요 쿼리 패턴

// Q1: 강의 상세 정보 조회 (섹션, 영상 포함)
db.courses.findOne({ _id: courseId })

// Q2: 수강생의 등록 강의 목록
db.enrollments.aggregate([
    { $match: { studentId: studentId } },
    { $lookup: {
        from: "courses",
        localField: "courseId",
        foreignField: "_id",
        as: "course"
    }},
    { $unwind: "$course" },
    { $project: {
        courseTitle: "$course.title",
        progress: 1,
        enrolledAt: 1
    }}
])

// Q3: 특정 영상의 완료율 계산
db.enrollments.aggregate([
    { $match: {
        courseId: courseId,
        "progress.completedVideos": videoId
    }},
    { $count: "completedCount" }
])
```

</details>

---

## 다음 단계

다음 챕터에서는 **Spring Data MongoDB 심화**를 학습합니다.
이번 챕터에서 설계한 스키마를 Spring Boot 애플리케이션에서 구현하는 방법을 배웁니다.

→ [Chapter 08: Spring Data MongoDB 심화](../08-spring-data/README.md)

**학습 내용 미리보기**:
- MongoRepository와 Query Methods
- MongoTemplate과 Criteria API
- Aggregation을 Spring에서 실행
- Document Lifecycle과 Auditing
- Custom Converter와 타입 변환

---

## 참고 자료

- [MongoDB Schema Design Best Practices](https://www.mongodb.com/docs/manual/data-modeling/)
- [6 Rules of Thumb for MongoDB Schema Design](https://www.mongodb.com/developer/products/mongodb/6-rules-of-thumb-for-mongodb-schema-design/)
- [MongoDB Schema Design Patterns](https://www.mongodb.com/blog/post/building-with-patterns-a-summary)
- [Data Model Design (MongoDB Manual)](https://www.mongodb.com/docs/manual/core/data-model-design/)
