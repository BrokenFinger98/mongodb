# 06. Aggregation Framework

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- Aggregation Pipeline의 동작 원리와 스테이지 연결 방식을 이해합니다.
- 기본 스테이지($match, $project, $group, $sort, $limit, $skip)를 활용하여 데이터를 집계할 수 있습니다.
- $lookup을 사용하여 MongoDB에서 JOIN 연산을 구현할 수 있습니다.
- $unwind로 배열을 전개하고, $addFields와 $bucket으로 데이터를 변환할 수 있습니다.
- Aggregation 표현식($sum, $avg, $first, $push, $cond)을 활용하여 복잡한 계산을 수행할 수 있습니다.
- Pipeline 최적화 규칙을 이해하고 인덱스를 효과적으로 활용할 수 있습니다.
- Spring Data MongoDB의 Aggregation 클래스를 사용하여 Java 코드로 집계를 작성할 수 있습니다.

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 04: Query Operators & Projection](../04-query-operators/README.md)
> - [Chapter 05: 인덱스](../05-indexes/README.md)


---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| 예시 코드 | `examples/mongosh/` | 완성된 참고용 코드 |
| 실습 문제 | `problems/mongosh/` | TODO + 힌트 (직접 풀기) |
| 정답 | `solutions/mongosh/` | 문제 정답 코드 |
| Spring 실습 | `src/.../practice/chapter06/` | TDD skeleton |
| Spring 테스트 | `src/.../practice/chapter06/*Test.java` | 통과시켜야 할 테스트 |

---

## 학습 순서

1. 이 README로 개념 학습
2. `examples/mongosh/` 예시 코드 실행해보기
3. `problems/mongosh/` 문제 직접 풀기
4. 막히면 힌트 확인 → `solutions/mongosh/` 정답 참고
5. Spring TDD 테스트 통과시키기
---

## RDB 경험자를 위한 비교

Aggregation Framework는 SQL의 GROUP BY, JOIN, 서브쿼리를 대체하는 MongoDB의 강력한 데이터 처리 도구입니다.

| 기능 | SQL | MongoDB Aggregation |
|------|-----|---------------------|
| 필터링 | WHERE | $match |
| 필드 선택 | SELECT | $project |
| 그룹화 | GROUP BY | $group |
| 정렬 | ORDER BY | $sort |
| 제한 | LIMIT | $limit |
| 조인 | JOIN | $lookup |
| 서브쿼리 | Subquery | $lookup + Pipeline |
| 계산 필드 | SELECT expr AS alias | $addFields |
| HAVING | HAVING | $match (after $group) |

**핵심 차이점**

- SQL은 선언형(Declarative), Aggregation은 파이프라인형(Pipeline)
- SQL은 쿼리 옵티마이저가 실행 순서 결정, Aggregation은 명시적으로 스테이지 순서 지정
- Aggregation은 중간 결과를 다음 스테이지로 전달하는 흐름 방식

---

## 핵심 개념

### 1. Aggregation Pipeline 개념

Aggregation Pipeline은 데이터를 여러 단계(Stage)를 거쳐 순차적으로 변환하고 집계하는 방식입니다.

**Pipeline 구조**

```mermaid
graph LR
    Input[(Collection)] --> Stage1[$match<br/>필터링]
    Stage1 --> Stage2[$group<br/>그룹화]
    Stage2 --> Stage3[$sort<br/>정렬]
    Stage3 --> Stage4[$limit<br/>제한]
    Stage4 --> Output[결과]

    style Input fill:#e3f2fd
    style Stage1 fill:#ffebee
    style Stage2 fill:#e8f5e9
    style Stage3 fill:#fff9c4
    style Stage4 fill:#f3e5f5
    style Output fill:#fce4ec
```

**기본 문법**

```javascript
db.collection.aggregate([
    { $stage1: { /* 옵션 */ } },
    { $stage2: { /* 옵션 */ } },
    { $stage3: { /* 옵션 */ } }
])
```

각 스테이지는 이전 스테이지의 출력을 입력으로 받아 처리합니다.

**간단한 예시**

```javascript
// 월별 주문 금액 집계
db.orders.aggregate([
    { $match: { status: "completed" } },              // 1. 완료된 주문만 필터링
    { $group: {                                        // 2. 월별로 그룹화
        _id: { $month: "$orderDate" },
        totalSales: { $sum: "$totalAmount" }
    }},
    { $sort: { _id: 1 } }                             // 3. 월 순서대로 정렬
])
```

**SQL 비교**

```sql
-- SQL 동등 쿼리
SELECT
    MONTH(orderDate) AS month,
    SUM(totalAmount) AS totalSales
FROM orders
WHERE status = 'completed'
GROUP BY MONTH(orderDate)
ORDER BY month ASC
```

---

### 2. $match - 필터링 스테이지

문서를 필터링합니다. SQL의 WHERE 절에 해당합니다.

**기본 사용법**

```javascript
// 상태가 'active'인 문서만 선택
db.users.aggregate([
    { $match: { status: "active" } }
])
```

**복잡한 조건**

```javascript
// 여러 조건 조합
db.orders.aggregate([
    { $match: {
        status: "completed",
        orderDate: { $gte: ISODate("2024-01-01") },
        totalAmount: { $gte: 10000 }
    }}
])
```

**최적화 포인트**

$match는 가능한 한 파이프라인의 앞쪽에 배치해야 합니다. 초기에 데이터를 줄이면 이후 스테이지의 처리량이 감소합니다.

```javascript
// GOOD: $match를 먼저 배치
db.orders.aggregate([
    { $match: { status: "completed" } },    // 1. 먼저 필터링
    { $group: { _id: "$customerId", total: { $sum: "$totalAmount" } }},
    { $sort: { total: -1 } }
])

// BAD: $match를 뒤에 배치
db.orders.aggregate([
    { $group: { _id: "$customerId", total: { $sum: "$totalAmount" } }},
    { $match: { total: { $gte: 10000 } } },  // 2. 그룹화 후 필터링 (비효율)
    { $sort: { total: -1 } }
])
```

**인덱스 활용**

$match가 파이프라인의 첫 스테이지일 때 인덱스를 활용할 수 있습니다.

```javascript
// 인덱스 생성
db.orders.createIndex({ status: 1, orderDate: -1 })

// 인덱스를 활용하는 $match
db.orders.aggregate([
    { $match: { status: "completed", orderDate: { $gte: ISODate("2024-01-01") } }}
])
```

---

### 3. $project - 필드 선택 및 변환

필드를 선택하거나 제외하고, 계산된 필드를 추가합니다. SQL의 SELECT 절에 해당합니다.

**기본 Inclusion/Exclusion**

```javascript
// 특정 필드만 포함
db.users.aggregate([
    { $project: { name: 1, email: 1, _id: 0 } }
])

// 특정 필드 제외
db.users.aggregate([
    { $project: { password: 0, ssn: 0 } }
])
```

**계산된 필드 추가**

```javascript
// 가격에서 할인을 뺀 최종 가격 계산
db.products.aggregate([
    { $project: {
        name: 1,
        price: 1,
        discount: 1,
        finalPrice: { $subtract: ["$price", "$discount"] }
    }}
])
```

**중첩 필드 접근**

```javascript
// 중첩 Document 필드 추출
db.orders.aggregate([
    { $project: {
        orderNumber: 1,
        customerName: "$customer.name",           // 중첩 필드
        city: "$customer.address.city"            // 깊은 중첩
    }}
])
```

**문자열 조작**

```javascript
// 이름을 대문자로 변환
db.users.aggregate([
    { $project: {
        name: 1,
        upperName: { $toUpper: "$name" },
        email: { $toLower: "$email" }
    }}
])

// 문자열 결합
db.users.aggregate([
    { $project: {
        fullName: { $concat: ["$firstName", " ", "$lastName"] }
    }}
])
```

**날짜 필드 추출**

```javascript
// 날짜에서 년, 월, 일 추출
db.orders.aggregate([
    { $project: {
        orderNumber: 1,
        year: { $year: "$orderDate" },
        month: { $month: "$orderDate" },
        day: { $dayOfMonth: "$orderDate" },
        weekday: { $dayOfWeek: "$orderDate" }
    }}
])
```

---

### 4. $group - 그룹화 및 집계

데이터를 그룹화하고 집계 연산을 수행합니다. SQL의 GROUP BY에 해당합니다.

**기본 구조**

```javascript
db.collection.aggregate([
    { $group: {
        _id: "<그룹화 기준>",
        <필드명>: { <집계 연산자>: <표현식> }
    }}
])
```

**단일 필드로 그룹화**

```javascript
// 상태별 주문 수와 총액
db.orders.aggregate([
    { $group: {
        _id: "$status",                              // 그룹화 기준
        count: { $sum: 1 },                          // 문서 수 카운트
        totalAmount: { $sum: "$totalAmount" }        // 금액 합계
    }}
])

// 결과:
// [
//   { _id: "pending", count: 150, totalAmount: 3500000 },
//   { _id: "completed", count: 800, totalAmount: 45000000 },
//   { _id: "cancelled", count: 50, totalAmount: 800000 }
// ]
```

**여러 필드로 그룹화**

```javascript
// 카테고리와 브랜드별 평균 가격
db.products.aggregate([
    { $group: {
        _id: {
            category: "$category",
            brand: "$brand"
        },
        avgPrice: { $avg: "$price" },
        count: { $sum: 1 }
    }}
])

// 결과:
// [
//   { _id: { category: "electronics", brand: "Samsung" }, avgPrice: 850000, count: 25 },
//   { _id: { category: "electronics", brand: "LG" }, avgPrice: 720000, count: 18 }
// ]
```

**날짜 기반 그룹화**

```javascript
// 월별 매출 집계
db.orders.aggregate([
    { $match: { status: "completed" } },
    { $group: {
        _id: {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" }
        },
        totalSales: { $sum: "$totalAmount" },
        orderCount: { $sum: 1 }
    }},
    { $sort: { "_id.year": 1, "_id.month": 1 } }
])
```

**집계 연산자**

| 연산자 | 의미 | 예시 |
|--------|------|------|
| `$sum` | 합계 | `{ $sum: "$amount" }` 또는 `{ $sum: 1 }` (카운트) |
| `$avg` | 평균 | `{ $avg: "$price" }` |
| `$min` | 최솟값 | `{ $min: "$price" }` |
| `$max` | 최댓값 | `{ $max: "$stock" }` |
| `$first` | 그룹의 첫 번째 값 | `{ $first: "$name" }` |
| `$last` | 그룹의 마지막 값 | `{ $last: "$name" }` |
| `$push` | 배열에 값 추가 | `{ $push: "$productName" }` |
| `$addToSet` | 중복 없이 배열에 추가 | `{ $addToSet: "$category" }` |

**$push와 $addToSet 예시**

```javascript
// 고객별 주문한 상품 목록
db.orders.aggregate([
    { $group: {
        _id: "$customerId",
        products: { $push: "$productName" },         // 중복 포함
        uniqueCategories: { $addToSet: "$category" } // 중복 제거
    }}
])

// 결과:
// {
//   _id: "user123",
//   products: ["노트북", "마우스", "노트북", "키보드"],           // 중복 있음
//   uniqueCategories: ["electronics", "accessories"]          // 중복 없음
// }
```

---

### 5. $sort, $limit, $skip - 정렬 및 페이지네이션

결과를 정렬하고 제한합니다.

**$sort**

```javascript
// 가격 내림차순 정렬
db.products.aggregate([
    { $sort: { price: -1 } }
])

// 복합 정렬: 카테고리 오름차순, 가격 내림차순
db.products.aggregate([
    { $sort: { category: 1, price: -1 } }
])
```

**$limit**

```javascript
// 상위 10개만 반환
db.orders.aggregate([
    { $sort: { totalAmount: -1 } },
    { $limit: 10 }
])
```

**$skip**

```javascript
// 처음 20개를 건너뛰고 다음 10개 반환 (페이지네이션)
db.products.aggregate([
    { $sort: { name: 1 } },
    { $skip: 20 },
    { $limit: 10 }
])
```

**메모리 제한**

$sort는 기본적으로 100MB 메모리 제한이 있습니다. 대용량 데이터는 인덱스를 활용하거나 `allowDiskUse: true` 옵션을 사용합니다.

```javascript
// 디스크 사용 허용
db.orders.aggregate(
    [
        { $sort: { orderDate: -1 } }
    ],
    { allowDiskUse: true }
)
```

---

### 6. $lookup - JOIN 연산

다른 컬렉션의 문서를 조인합니다. SQL의 LEFT OUTER JOIN에 해당합니다.

**기본 문법**

```javascript
{
    $lookup: {
        from: "<조인할 컬렉션>",
        localField: "<현재 컬렉션의 필드>",
        foreignField: "<조인할 컬렉션의 필드>",
        as: "<결과 배열 필드명>"
    }
}
```

**예시: 주문과 고객 조인**

```javascript
// orders 컬렉션
{
    _id: ObjectId("..."),
    orderNumber: "ORD001",
    customerId: ObjectId("abc123"),
    totalAmount: 50000
}

// customers 컬렉션
{
    _id: ObjectId("abc123"),
    name: "홍길동",
    email: "hong@test.com"
}

// 조인 쿼리
db.orders.aggregate([
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    }
])

// 결과:
// {
//     _id: ObjectId("..."),
//     orderNumber: "ORD001",
//     customerId: ObjectId("abc123"),
//     totalAmount: 50000,
//     customer: [                        // 배열로 반환됨
//         {
//             _id: ObjectId("abc123"),
//             name: "홍길동",
//             email: "hong@test.com"
//         }
//     ]
// }
```

**$unwind로 배열 평탄화**

$lookup은 결과를 배열로 반환하므로, 단일 객체로 만들려면 $unwind를 사용합니다.

```javascript
db.orders.aggregate([
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" }  // 배열을 객체로 변환
])

// 결과:
// {
//     _id: ObjectId("..."),
//     orderNumber: "ORD001",
//     customerId: ObjectId("abc123"),
//     totalAmount: 50000,
//     customer: {                        // 객체로 변환됨
//         _id: ObjectId("abc123"),
//         name: "홍길동",
//         email: "hong@test.com"
//     }
// }
```

**Pipeline을 사용한 복잡한 조인**

조인 시 추가 조건이나 변환을 적용할 수 있습니다.

```javascript
db.orders.aggregate([
    {
        $lookup: {
            from: "products",
            let: { orderItems: "$items" },  // 변수 정의
            pipeline: [
                {
                    $match: {
                        $expr: {
                            $in: ["$_id", "$$orderItems.productId"]  // 조건
                        }
                    }
                },
                { $project: { name: 1, price: 1 } }  // 필요한 필드만
            ],
            as: "productDetails"
        }
    }
])
```

**SQL JOIN 비교**

```sql
-- SQL LEFT JOIN
SELECT
    o.orderNumber,
    o.totalAmount,
    c.name,
    c.email
FROM orders o
LEFT JOIN customers c ON o.customerId = c._id
```

```javascript
// MongoDB $lookup
db.orders.aggregate([
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            "customer.name": 1,
            "customer.email": 1
        }
    }
])
```

---

### 7. $unwind - 배열 전개

배열 필드를 전개하여 각 요소마다 문서를 생성합니다.

**기본 사용법**

```javascript
// 원본 Document
{
    _id: 1,
    product: "노트북",
    tags: ["electronics", "computer", "portable"]
}

// $unwind 적용
db.products.aggregate([
    { $unwind: "$tags" }
])

// 결과: 배열의 각 요소마다 별도 문서 생성
// [
//   { _id: 1, product: "노트북", tags: "electronics" },
//   { _id: 1, product: "노트북", tags: "computer" },
//   { _id: 1, product: "노트북", tags: "portable" }
// ]
```

**주문 항목 분석 예시**

```javascript
// 주문 Document
{
    _id: ObjectId("..."),
    orderNumber: "ORD001",
    items: [
        { productId: "P001", quantity: 2, price: 10000 },
        { productId: "P002", quantity: 1, price: 25000 }
    ]
}

// 각 항목을 별도 문서로 전개
db.orders.aggregate([
    { $unwind: "$items" },
    {
        $project: {
            orderNumber: 1,
            productId: "$items.productId",
            quantity: "$items.quantity",
            price: "$items.price"
        }
    }
])

// 결과:
// [
//   { orderNumber: "ORD001", productId: "P001", quantity: 2, price: 10000 },
//   { orderNumber: "ORD001", productId: "P002", quantity: 1, price: 25000 }
// ]
```

**빈 배열 처리**

```javascript
// preserveNullAndEmptyArrays: true - 빈 배열도 결과에 포함
db.products.aggregate([
    {
        $unwind: {
            path: "$tags",
            preserveNullAndEmptyArrays: true  // 빈 배열이나 null도 포함
        }
    }
])
```

---

### 8. $addFields - 필드 추가

기존 필드를 유지하면서 새 필드를 추가합니다. $project와 달리 모든 필드를 유지합니다.

**기본 사용법**

```javascript
// 할인 후 가격 계산
db.products.aggregate([
    {
        $addFields: {
            discountedPrice: {
                $multiply: ["$price", { $subtract: [1, "$discountRate"] }]
            }
        }
    }
])

// 결과: 기존 필드 + discountedPrice 필드
// {
//     _id: 1,
//     name: "노트북",
//     price: 1000000,
//     discountRate: 0.1,
//     discountedPrice: 900000        // 추가됨
// }
```

**$project vs $addFields**

```javascript
// $project: 명시한 필드만 반환
db.products.aggregate([
    { $project: { name: 1, finalPrice: { $subtract: ["$price", "$discount"] } }}
])
// 결과: { _id: 1, name: "노트북", finalPrice: 900000 }  (price, discount 제외됨)

// $addFields: 모든 필드 유지 + 새 필드 추가
db.products.aggregate([
    { $addFields: { finalPrice: { $subtract: ["$price", "$discount"] } }}
])
// 결과: { _id: 1, name: "노트북", price: 1000000, discount: 100000, finalPrice: 900000 }
```

---

### 9. $bucket - 버킷 그룹화

데이터를 범위별로 그룹화합니다. 히스토그램 생성에 유용합니다.

**기본 사용법**

```javascript
// 가격대별 상품 분류
db.products.aggregate([
    {
        $bucket: {
            groupBy: "$price",
            boundaries: [0, 10000, 50000, 100000, 1000000],  // 경계값
            default: "기타",                                  // 범위 밖 값
            output: {
                count: { $sum: 1 },
                products: { $push: "$name" }
            }
        }
    }
])

// 결과:
// [
//   { _id: 0, count: 25, products: ["마우스", "키보드", ...] },          // 0 ~ 10,000
//   { _id: 10000, count: 50, products: ["모니터", "스피커", ...] },      // 10,000 ~ 50,000
//   { _id: 50000, count: 30, products: ["노트북", "태블릿", ...] },      // 50,000 ~ 100,000
//   { _id: 100000, count: 15, products: ["고급 노트북", ...] }           // 100,000 ~ 1,000,000
// ]
```

**$bucketAuto - 자동 버킷 생성**

```javascript
// 가격을 4개 버킷으로 자동 분류
db.products.aggregate([
    {
        $bucketAuto: {
            groupBy: "$price",
            buckets: 4,  // 버킷 개수
            output: {
                count: { $sum: 1 },
                avgPrice: { $avg: "$price" }
            }
        }
    }
])
```

---

### 10. 표현식 (Expressions)

Aggregation에서 사용할 수 있는 강력한 표현식입니다.

**산술 연산**

```javascript
db.orders.aggregate([
    {
        $addFields: {
            taxAmount: { $multiply: ["$totalAmount", 0.1] },           // 곱셈
            finalAmount: { $add: ["$totalAmount", "$shippingFee"] }    // 덧셈
        }
    }
])
```

**조건 표현식 ($cond)**

```javascript
// 상태에 따라 라벨 부여
db.orders.aggregate([
    {
        $addFields: {
            statusLabel: {
                $cond: {
                    if: { $eq: ["$status", "completed"] },
                    then: "완료",
                    else: "진행중"
                }
            }
        }
    }
])

// 단축 형식
db.orders.aggregate([
    {
        $addFields: {
            statusLabel: {
                $cond: [
                    { $eq: ["$status", "completed"] },
                    "완료",
                    "진행중"
                ]
            }
        }
    }
])
```

**$switch - 다중 조건**

```javascript
// 주문 금액에 따른 등급 부여
db.orders.aggregate([
    {
        $addFields: {
            customerGrade: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalAmount", 1000000] }, then: "VIP" },
                        { case: { $gte: ["$totalAmount", 500000] }, then: "Gold" },
                        { case: { $gte: ["$totalAmount", 100000] }, then: "Silver" }
                    ],
                    default: "Bronze"
                }
            }
        }
    }
])
```

**$ifNull - Null 처리**

```javascript
// 할인이 없으면 0으로 처리
db.products.aggregate([
    {
        $addFields: {
            discount: { $ifNull: ["$discount", 0] }
        }
    }
])
```

**배열 연산**

```javascript
// 배열 크기 계산
db.orders.aggregate([
    {
        $addFields: {
            itemCount: { $size: "$items" }  // 배열 길이
        }
    }
])

// 배열 필터링
db.orders.aggregate([
    {
        $addFields: {
            highValueItems: {
                $filter: {
                    input: "$items",
                    as: "item",
                    cond: { $gte: ["$$item.price", 10000] }
                }
            }
        }
    }
])
```

---

### 11. Pipeline 최적화

Aggregation 성능을 향상시키기 위한 최적화 규칙입니다.

**최적화 규칙**

```mermaid
graph TD
    A[최적화 원칙]
    A --> B[1. $match를 앞으로]
    A --> C[2. $project를 일찍]
    A --> D[3. $sort + $limit 조합]
    A --> E[4. 인덱스 활용]

    B --> B1[데이터를 조기에 줄임]
    C --> C1[불필요한 필드 제거]
    D --> D1[Top-K 최적화]
    E --> E1[$match, $sort에 인덱스]

    style A fill:#e3f2fd
    style B fill:#ffebee
    style C fill:#e8f5e9
    style D fill:#fff9c4
    style E fill:#f3e5f5
```

**1. $match를 파이프라인 앞쪽에 배치**

```javascript
// GOOD: $match를 먼저
db.orders.aggregate([
    { $match: { status: "completed" } },    // 1. 데이터 줄이기
    { $group: { _id: "$customerId", total: { $sum: "$totalAmount" } }},
    { $sort: { total: -1 } }
])

// BAD: $match를 뒤에
db.orders.aggregate([
    { $group: { _id: "$customerId", total: { $sum: "$totalAmount" } }},
    { $sort: { total: -1 } },
    { $match: { total: { $gte: 100000 } }}  // 2. 늦게 필터링
])
```

**2. $project로 불필요한 필드 제거**

```javascript
// GOOD: 필요한 필드만 선택
db.orders.aggregate([
    { $match: { status: "completed" } },
    { $project: { customerId: 1, totalAmount: 1, orderDate: 1 }},  // 필드 제한
    { $group: { _id: "$customerId", total: { $sum: "$totalAmount" } }}
])
```

**3. $sort + $limit 조합**

MongoDB는 $sort와 $limit이 연속으로 있을 때 Top-K 알고리즘을 사용하여 최적화합니다.

```javascript
// 최적화됨: Top-10만 메모리에 유지
db.orders.aggregate([
    { $match: { status: "completed" } },
    { $sort: { totalAmount: -1 } },
    { $limit: 10 }                        // $sort와 함께 최적화
])
```

**4. 인덱스 활용**

첫 번째 $match와 $sort는 인덱스를 활용할 수 있습니다.

```javascript
// 인덱스 생성
db.orders.createIndex({ status: 1, orderDate: -1 })

// 인덱스를 활용하는 Aggregation
db.orders.aggregate([
    { $match: { status: "completed" } },     // 인덱스 활용
    { $sort: { orderDate: -1 } },            // 인덱스 활용 (정렬 생략 가능)
    { $limit: 100 }
])

// explain으로 확인
db.orders.explain("executionStats").aggregate([
    { $match: { status: "completed" } },
    { $sort: { orderDate: -1 } }
])
// IXSCAN 확인
```

**5. $lookup 최적화**

```javascript
// GOOD: $match로 데이터 줄인 후 $lookup
db.orders.aggregate([
    { $match: { status: "completed" } },    // 1. 데이터 줄이기
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    }
])

// BAD: 모든 데이터 조인 후 필터링
db.orders.aggregate([
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $match: { status: "completed" } }     // 2. 조인 후 필터링 (비효율)
])
```

---

## 실전 시나리오

### 시나리오 1: 월별 매출 리포트

**요구사항**: 2024년 완료된 주문의 월별 총 매출액과 주문 수를 계산하고, 매출액 내림차순으로 정렬하세요.

```javascript
db.orders.aggregate([
    // 1. 2024년 완료된 주문만 필터링
    {
        $match: {
            status: "completed",
            orderDate: {
                $gte: ISODate("2024-01-01"),
                $lt: ISODate("2025-01-01")
            }
        }
    },
    // 2. 월별로 그룹화
    {
        $group: {
            _id: { $month: "$orderDate" },
            totalSales: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    // 3. 매출액 내림차순 정렬
    { $sort: { totalSales: -1 } },
    // 4. 가독성을 위한 필드 재구성
    {
        $project: {
            _id: 0,
            month: "$_id",
            totalSales: 1,
            orderCount: 1,
            avgOrderAmount: { $divide: ["$totalSales", "$orderCount"] }
        }
    }
])
```

**SQL 동등 쿼리**

```sql
SELECT
    MONTH(orderDate) AS month,
    SUM(totalAmount) AS totalSales,
    COUNT(*) AS orderCount,
    AVG(totalAmount) AS avgOrderAmount
FROM orders
WHERE status = 'completed'
  AND orderDate >= '2024-01-01'
  AND orderDate < '2025-01-01'
GROUP BY MONTH(orderDate)
ORDER BY totalSales DESC
```

---

### 시나리오 2: 고객별 구매 패턴 분석

**요구사항**: 각 고객이 구매한 상품 카테고리 목록과 총 구매 금액, 주문 횟수를 조회하세요. 고객 정보(이름, 이메일)도 포함합니다.

```javascript
db.orders.aggregate([
    // 1. 완료된 주문만
    { $match: { status: "completed" } },
    // 2. 고객별로 그룹화
    {
        $group: {
            _id: "$customerId",
            totalPurchase: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
            categories: { $addToSet: "$category" }  // 중복 제거된 카테고리 목록
        }
    },
    // 3. 고객 정보 조인
    {
        $lookup: {
            from: "customers",
            localField: "_id",
            foreignField: "_id",
            as: "customerInfo"
        }
    },
    { $unwind: "$customerInfo" },
    // 4. 결과 정리
    {
        $project: {
            _id: 0,
            customerId: "$_id",
            customerName: "$customerInfo.name",
            email: "$customerInfo.email",
            totalPurchase: 1,
            orderCount: 1,
            categories: 1,
            avgOrderAmount: { $divide: ["$totalPurchase", "$orderCount"] }
        }
    },
    // 5. 총 구매 금액 내림차순
    { $sort: { totalPurchase: -1 } },
    { $limit: 100 }
])
```

---

### 시나리오 3: 상품별 판매 순위

**요구사항**: 각 상품의 총 판매 수량과 매출액을 계산하고, 상품 정보와 함께 매출액 상위 10개를 조회하세요.

```javascript
db.orders.aggregate([
    // 1. 완료된 주문만
    { $match: { status: "completed" } },
    // 2. items 배열 전개
    { $unwind: "$items" },
    // 3. 상품별로 그룹화
    {
        $group: {
            _id: "$items.productId",
            totalQuantity: { $sum: "$items.quantity" },
            totalSales: { $sum: { $multiply: ["$items.quantity", "$items.price"] } }
        }
    },
    // 4. 상품 정보 조인
    {
        $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product"
        }
    },
    { $unwind: "$product" },
    // 5. 결과 정리
    {
        $project: {
            _id: 0,
            productId: "$_id",
            productName: "$product.name",
            category: "$product.category",
            totalQuantity: 1,
            totalSales: 1
        }
    },
    // 6. 매출액 내림차순 정렬
    { $sort: { totalSales: -1 } },
    { $limit: 10 }
])
```

---

### 시나리오 4: 시간대별 주문 분석

**요구사항**: 시간대별(0-6시, 6-12시, 12-18시, 18-24시) 주문 수와 평균 주문 금액을 계산하세요.

```javascript
db.orders.aggregate([
    { $match: { status: "completed" } },
    // 1. 시간대 계산
    {
        $addFields: {
            hourOfDay: { $hour: "$orderDate" }
        }
    },
    // 2. 시간대 구간 계산
    {
        $addFields: {
            timeSlot: {
                $switch: {
                    branches: [
                        { case: { $lt: ["$hourOfDay", 6] }, then: "00-06시" },
                        { case: { $lt: ["$hourOfDay", 12] }, then: "06-12시" },
                        { case: { $lt: ["$hourOfDay", 18] }, then: "12-18시" }
                    ],
                    default: "18-24시"
                }
            }
        }
    },
    // 3. 시간대별 그룹화
    {
        $group: {
            _id: "$timeSlot",
            orderCount: { $sum: 1 },
            avgAmount: { $avg: "$totalAmount" },
            totalSales: { $sum: "$totalAmount" }
        }
    },
    { $sort: { _id: 1 } }
])
```

---

### 시나리오 5: 고객 세그먼테이션

**요구사항**: 고객을 총 구매 금액에 따라 VIP(100만원 이상), Gold(50만원 이상), Silver(10만원 이상), Bronze(그 외)로 분류하고 각 등급별 고객 수를 집계하세요.

```javascript
db.orders.aggregate([
    { $match: { status: "completed" } },
    // 1. 고객별 총 구매 금액 계산
    {
        $group: {
            _id: "$customerId",
            totalPurchase: { $sum: "$totalAmount" }
        }
    },
    // 2. 등급 부여
    {
        $addFields: {
            grade: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalPurchase", 1000000] }, then: "VIP" },
                        { case: { $gte: ["$totalPurchase", 500000] }, then: "Gold" },
                        { case: { $gte: ["$totalPurchase", 100000] }, then: "Silver" }
                    ],
                    default: "Bronze"
                }
            }
        }
    },
    // 3. 등급별 그룹화
    {
        $group: {
            _id: "$grade",
            customerCount: { $sum: 1 },
            avgPurchase: { $avg: "$totalPurchase" },
            totalSales: { $sum: "$totalPurchase" }
        }
    },
    // 4. 등급 순서로 정렬
    {
        $addFields: {
            sortOrder: {
                $switch: {
                    branches: [
                        { case: { $eq: ["$_id", "VIP"] }, then: 1 },
                        { case: { $eq: ["$_id", "Gold"] }, then: 2 },
                        { case: { $eq: ["$_id", "Silver"] }, then: 3 }
                    ],
                    default: 4
                }
            }
        }
    },
    { $sort: { sortOrder: 1 } },
    { $project: { sortOrder: 0 } }
])
```

---

## Spring Data MongoDB Aggregation

Spring Data MongoDB에서 Aggregation을 Java 코드로 작성하는 방법입니다.

### 기본 사용법

```java
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.*;
import org.springframework.data.mongodb.core.query.Criteria;

@Service
public class OrderService {

    private final MongoTemplate mongoTemplate;

    // 월별 매출 집계
    public List<MonthlySalesDto> getMonthlySales(int year) {
        Aggregation aggregation = Aggregation.newAggregation(
            // $match
            Aggregation.match(Criteria
                .where("status").is("completed")
                .and("orderDate").gte(LocalDate.of(year, 1, 1))
                                 .lt(LocalDate.of(year + 1, 1, 1))
            ),
            // $group
            Aggregation.group(Fields.from(
                Fields.field("month", DateOperators.Month.monthOf("orderDate"))
            ))
                .sum("totalAmount").as("totalSales")
                .count().as("orderCount"),
            // $sort
            Aggregation.sort(Sort.Direction.DESC, "totalSales"),
            // $project
            Aggregation.project()
                .andExpression("_id.month").as("month")
                .and("totalSales").as("totalSales")
                .and("orderCount").as("orderCount")
        );

        AggregationResults<MonthlySalesDto> results =
            mongoTemplate.aggregate(aggregation, "orders", MonthlySalesDto.class);

        return results.getMappedResults();
    }
}
```

### DTO 클래스

```java
@Data
public class MonthlySalesDto {
    private int month;
    private BigDecimal totalSales;
    private long orderCount;
}
```

### $lookup 사용 예시

```java
// 주문과 고객 정보 조인
public List<OrderWithCustomerDto> getOrdersWithCustomers() {
    LookupOperation lookupOperation = LookupOperation.newLookup()
        .from("customers")
        .localField("customerId")
        .foreignField("_id")
        .as("customer");

    UnwindOperation unwindOperation = Aggregation.unwind("customer");

    Aggregation aggregation = Aggregation.newAggregation(
        Aggregation.match(Criteria.where("status").is("completed")),
        lookupOperation,
        unwindOperation,
        Aggregation.project()
            .and("orderNumber").as("orderNumber")
            .and("totalAmount").as("totalAmount")
            .and("customer.name").as("customerName")
            .and("customer.email").as("email")
    );

    AggregationResults<OrderWithCustomerDto> results =
        mongoTemplate.aggregate(aggregation, "orders", OrderWithCustomerDto.class);

    return results.getMappedResults();
}
```

### $group 예시

```java
// 상태별 주문 통계
public List<OrderStatsByStatusDto> getOrderStatsByStatus() {
    Aggregation aggregation = Aggregation.newAggregation(
        Aggregation.group("status")
            .count().as("orderCount")
            .sum("totalAmount").as("totalAmount")
            .avg("totalAmount").as("avgAmount")
    );

    AggregationResults<OrderStatsByStatusDto> results =
        mongoTemplate.aggregate(aggregation, "orders", OrderStatsByStatusDto.class);

    return results.getMappedResults();
}
```

### 조건식 ($cond) 사용

```java
// 고객 등급 부여
public List<CustomerGradeDto> getCustomerGrades() {
    ConditionalOperators.Cond gradeCondition = ConditionalOperators
        .when(Criteria.where("totalPurchase").gte(1000000))
        .then("VIP")
        .otherwise(
            ConditionalOperators
                .when(Criteria.where("totalPurchase").gte(500000))
                .then("Gold")
                .otherwise("Silver")
        );

    Aggregation aggregation = Aggregation.newAggregation(
        Aggregation.match(Criteria.where("status").is("completed")),
        Aggregation.group("customerId")
            .sum("totalAmount").as("totalPurchase"),
        Aggregation.project()
            .and("_id").as("customerId")
            .and("totalPurchase").as("totalPurchase")
            .and(gradeCondition).as("grade")
    );

    AggregationResults<CustomerGradeDto> results =
        mongoTemplate.aggregate(aggregation, "orders", CustomerGradeDto.class);

    return results.getMappedResults();
}
```

---

## 실습 코드

> 이 챕터의 코드는 `examples/mongosh/`에 위치합니다.

### 예제 코드

| 파일 | 위치 | 설명 |
|------|------|------|
| `01-basic-stages.js` | `examples/mongosh/` | $match, $group, $sort 기본 예제 |
| `02-project-addfields.js` | `examples/mongosh/` | $project, $addFields 필드 변환 |
| `03-lookup-join.js` | `examples/mongosh/` | $lookup으로 컬렉션 조인 |
| `04-unwind-arrays.js` | `examples/mongosh/` | $unwind 배열 전개 |
| `05-bucket-grouping.js` | `examples/mongosh/` | $bucket, $bucketAuto 범위 그룹화 |
| `06-expressions.js` | `examples/mongosh/` | $cond, $switch, $ifNull 표현식 |
| `07-business-scenarios.js` | `examples/mongosh/` | 실전 비즈니스 시나리오 |
| `08-optimization.js` | `examples/mongosh/` | Pipeline 최적화 기법 |

### Spring Data MongoDB

```java
// Service 예제
@Service
public class AggregationExampleService {
    private final MongoTemplate mongoTemplate;

    // 예제: 월별 매출 리포트
    public List<MonthlySalesDto> getMonthlySales(int year) { /* ... */ }

    // 예제: 고객별 구매 패턴
    public List<CustomerPurchaseDto> getCustomerPurchasePattern() { /* ... */ }

    // 예제: 상품별 판매 순위
    public List<ProductRankingDto> getProductRanking(int limit) { /* ... */ }
}
```

### 실습 문제

| 문제 | 난이도 | 설명 |
|------|--------|------|
| **Monthly Report** | ⭐ | 월별 매출 집계 및 정렬 |
| **Customer JOIN** | ⭐⭐ | $lookup으로 주문-고객 조인 |
| **Array Unwind** | ⭐⭐ | $unwind로 주문 항목 분석 |
| **Complex Pipeline** | ⭐⭐⭐ | 여러 스테이지 조합한 복잡한 분석 |
| **Optimization** | ⭐⭐⭐ | explain()으로 Pipeline 최적화 |

---

## 확인 문제

### 문제 1: 기본 집계 (⭐)

카테고리별 상품 수와 평균 가격을 계산하세요. 가격 내림차순으로 정렬합니다.

```javascript
// 컬렉션: products
// 필드: { name, category, price, stock }

// 여기에 작성
```

<details>
<summary>해답 보기</summary>

```javascript
db.products.aggregate([
    {
        $group: {
            _id: "$category",
            count: { $sum: 1 },
            avgPrice: { $avg: "$price" }
        }
    },
    { $sort: { avgPrice: -1 } }
])
```
</details>

---

### 문제 2: $lookup JOIN (⭐⭐)

주문과 고객 정보를 조인하여 고객 이름, 주문 번호, 주문 금액을 조회하세요. (완료된 주문만)

```javascript
// 컬렉션: orders { orderNumber, customerId, status, totalAmount }
// 컬렉션: customers { _id, name, email }

// 여기에 작성
```

<details>
<summary>해답 보기</summary>

```javascript
db.orders.aggregate([
    { $match: { status: "completed" } },
    {
        $lookup: {
            from: "customers",
            localField: "customerId",
            foreignField: "_id",
            as: "customer"
        }
    },
    { $unwind: "$customer" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            customerName: "$customer.name"
        }
    }
])
```
</details>

---

### 문제 3: $unwind와 $group (⭐⭐)

주문 항목을 전개하고, 각 상품별 총 판매 수량을 계산하세요.

```javascript
// 컬렉션: orders
// 필드: {
//   orderNumber,
//   items: [
//     { productId, productName, quantity, price }
//   ]
// }

// 여기에 작성
```

<details>
<summary>해답 보기</summary>

```javascript
db.orders.aggregate([
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.productId",
            productName: { $first: "$items.productName" },
            totalQuantity: { $sum: "$items.quantity" }
        }
    },
    { $sort: { totalQuantity: -1 } }
])
```
</details>

---

### 문제 4: 조건식 활용 (⭐⭐⭐)

주문 금액에 따라 등급을 부여하고, 등급별 주문 수와 평균 금액을 계산하세요.
- 100만원 이상: Premium
- 50만원 이상: Standard
- 그 외: Basic

```javascript
// 여기에 작성
```

<details>
<summary>해답 보기</summary>

```javascript
db.orders.aggregate([
    {
        $addFields: {
            orderGrade: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalAmount", 1000000] }, then: "Premium" },
                        { case: { $gte: ["$totalAmount", 500000] }, then: "Standard" }
                    ],
                    default: "Basic"
                }
            }
        }
    },
    {
        $group: {
            _id: "$orderGrade",
            orderCount: { $sum: 1 },
            avgAmount: { $avg: "$totalAmount" }
        }
    },
    { $sort: { avgAmount: -1 } }
])
```
</details>

---

### 문제 5: 복합 시나리오 (⭐⭐⭐)

2024년 각 월의 신규 고객 수, 총 주문 수, 총 매출을 계산하세요. 고객은 해당 월에 첫 주문을 한 경우 신규 고객으로 간주합니다.

```javascript
// 여기에 작성
```

<details>
<summary>해답 보기</summary>

```javascript
db.orders.aggregate([
    // 1. 2024년 주문만
    {
        $match: {
            orderDate: {
                $gte: ISODate("2024-01-01"),
                $lt: ISODate("2025-01-01")
            }
        }
    },
    // 2. 고객별 첫 주문 날짜 계산
    {
        $group: {
            _id: "$customerId",
            firstOrderDate: { $min: "$orderDate" },
            orders: { $push: "$$ROOT" }  // 전체 문서 저장
        }
    },
    // 3. 다시 전개
    { $unwind: "$orders" },
    // 4. 월별 그룹화
    {
        $group: {
            _id: { $month: "$orders.orderDate" },
            totalOrders: { $sum: 1 },
            totalSales: { $sum: "$orders.totalAmount" },
            newCustomers: {
                $sum: {
                    $cond: [
                        { $eq: [
                            { $month: "$firstOrderDate" },
                            { $month: "$orders.orderDate" }
                        ]},
                        1,
                        0
                    ]
                }
            }
        }
    },
    { $sort: { _id: 1 } },
    {
        $project: {
            _id: 0,
            month: "$_id",
            totalOrders: 1,
            totalSales: 1,
            newCustomers: 1
        }
    }
])
```
</details>

---

## 핵심 정리

| 스테이지 | 설명 | SQL 대응 | 사용 시점 |
|---------|------|----------|----------|
| **$match** | 문서 필터링 | WHERE | 데이터 조기 필터링 |
| **$project** | 필드 선택/변환 | SELECT | 필드 선택, 계산 필드 |
| **$group** | 그룹화 및 집계 | GROUP BY | 집계 연산 |
| **$sort** | 정렬 | ORDER BY | 결과 정렬 |
| **$limit** | 결과 제한 | LIMIT | Top-N 조회 |
| **$skip** | 건너뛰기 | OFFSET | 페이지네이션 |
| **$lookup** | 조인 | JOIN | 컬렉션 간 연결 |
| **$unwind** | 배열 전개 | - | 배열 요소 분석 |
| **$addFields** | 필드 추가 | - | 계산 필드 추가 |
| **$bucket** | 범위 그룹화 | - | 히스토그램 생성 |

**Aggregation 표현식**

| 표현식 | 설명 | 예시 |
|--------|------|------|
| **$sum** | 합계 | `{ $sum: "$amount" }` |
| **$avg** | 평균 | `{ $avg: "$price" }` |
| **$min** | 최솟값 | `{ $min: "$stock" }` |
| **$max** | 최댓값 | `{ $max: "$score" }` |
| **$push** | 배열에 추가 | `{ $push: "$name" }` |
| **$addToSet** | 중복 제거 배열 | `{ $addToSet: "$category" }` |
| **$cond** | 조건 표현식 | `{ $cond: [조건, true값, false값] }` |
| **$switch** | 다중 조건 | 여러 case 분기 |
| **$ifNull** | Null 처리 | `{ $ifNull: ["$field", 기본값] }` |

---

## 다음 단계

다음 챕터에서는 **스키마 설계 패턴**을 학습합니다. Embedding vs Referencing 선택 기준과 MongoDB의 다양한 설계 패턴을 배웁니다.

→ [Chapter 07: 스키마 설계 패턴](../07-schema-design/README.md)

**Preview**

- Embedding vs Referencing 선택 기준
- One-to-One, One-to-Many, Many-to-Many 관계 설계
- Subset Pattern, Computed Pattern, Bucket Pattern
- Anti-patterns 회피 방법

---

## 참고 자료

- [MongoDB Aggregation Pipeline](https://www.mongodb.com/docs/manual/aggregation/)
- [Aggregation Pipeline Stages](https://www.mongodb.com/docs/manual/reference/operator/aggregation-pipeline/)
- [Aggregation Pipeline Optimization](https://www.mongodb.com/docs/manual/core/aggregation-pipeline-optimization/)
- [Spring Data MongoDB Aggregation](https://docs.spring.io/spring-data/mongodb/reference/mongodb/aggregation-framework.html)
- [Aggregation Pipeline Builder (Compass)](https://www.mongodb.com/docs/compass/current/aggregation-pipeline-builder/)
