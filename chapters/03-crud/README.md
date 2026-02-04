# 03. CRUD Operations

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- MongoDB의 Create, Read, Update, Delete 작업을 mongosh로 수행할 수 있습니다
- insertOne/insertMany의 차이와 ordered/unordered 옵션을 이해합니다
- find()와 cursor 개념을 이해하고 다양한 조회 패턴을 구사할 수 있습니다
- Update Operators($set, $inc, $push 등)를 활용한 문서 수정을 수행할 수 있습니다
- Spring Data MongoDB의 MongoRepository 기본 메서드를 사용할 수 있습니다
- RDB의 SQL과 MongoDB MQL의 차이점을 이해합니다

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 02: Document Model과 BSON](../02-document-model/README.md)

---

## 핵심 개념

### 1. Create: 문서 삽입

MongoDB는 단일 문서 삽입(`insertOne`)과 다중 문서 삽입(`insertMany`)을 지원합니다.

#### insertOne()

단일 문서를 삽입할 때 사용하며, 삽입된 문서의 `_id`를 반환합니다.

```javascript
// mongosh
db.products.insertOne({
    name: "Laptop",
    price: 1500000,
    category: "Electronics",
    stock: 10,
    createdAt: new Date()
})
```

**RDB 비교**: `INSERT INTO products (name, price, category, stock, created_at) VALUES (...)`

#### insertMany()

여러 문서를 한 번에 삽입할 때 사용합니다. 배열로 여러 문서를 전달합니다.

```javascript
// mongosh
db.products.insertMany([
    { name: "Mouse", price: 25000, stock: 50 },
    { name: "Keyboard", price: 80000, stock: 30 },
    { name: "Monitor", price: 350000, stock: 15 }
])
```

**ordered vs unordered**

```javascript
// ordered: true (기본값) - 순차 삽입, 중간에 오류 발생 시 중단
db.products.insertMany([
    { _id: 1, name: "A" },
    { _id: 2, name: "B" },
    { _id: 1, name: "C" }  // 중복 _id 오류 → 여기서 중단, _id:3 삽입 안됨
    { _id: 3, name: "D" }
], { ordered: true })

// ordered: false - 병렬 삽입, 오류 발생해도 계속 진행
db.products.insertMany([
    { _id: 1, name: "A" },
    { _id: 2, name: "B" },
    { _id: 1, name: "C" }  // 오류 발생하지만 계속 진행
    { _id: 3, name: "D" }  // 이 문서는 삽입됨
], { ordered: false })
```

**RDB 비교**: `INSERT INTO ... VALUES (...), (...), (...)` (일괄 삽입)

---

### 2. Read: 문서 조회

#### findOne()

조건에 일치하는 첫 번째 문서 하나만 반환합니다.

```javascript
// mongosh
db.products.findOne({ name: "Laptop" })

// _id로 조회
db.products.findOne({ _id: ObjectId("...") })
```

**RDB 비교**: `SELECT * FROM products WHERE name = 'Laptop' LIMIT 1`

#### find()

조건에 일치하는 모든 문서를 반환합니다. 결과는 **cursor** 객체입니다.

```javascript
// 모든 문서 조회
db.products.find()

// 조건 조회
db.products.find({ category: "Electronics" })

// 복합 조건
db.products.find({
    category: "Electronics",
    price: { $gte: 100000 }
})
```

**RDB 비교**: `SELECT * FROM products WHERE category = 'Electronics' AND price >= 100000`

#### Cursor 개념

`find()`는 cursor를 반환하며, cursor는 결과 집합을 순회하는 포인터입니다.

```mermaid
graph LR
    A[find() 실행] --> B[Cursor 생성]
    B --> C[첫 배치 로드]
    C --> D[순회하며 추가 배치 로드]
    D --> E[모든 문서 반환]
```

```javascript
// cursor 메서드
var cursor = db.products.find({ price: { $lt: 100000 } })
cursor.limit(10)      // 최대 10개
cursor.skip(5)        // 처음 5개 건너뛰기
cursor.sort({ price: -1 })  // 가격 내림차순 정렬

// 메서드 체이닝
db.products.find({ category: "Electronics" })
    .sort({ price: -1 })
    .limit(10)
    .skip(0)
```

**RDB 비교**: `SELECT * FROM products WHERE category = 'Electronics' ORDER BY price DESC LIMIT 10 OFFSET 0`

---

### 3. Update: 문서 수정

MongoDB는 세 가지 주요 Update 작업을 제공합니다.

#### updateOne()

조건에 일치하는 첫 번째 문서만 수정합니다.

```javascript
// mongosh
db.products.updateOne(
    { name: "Laptop" },           // filter (조건)
    { $set: { price: 1400000 } }  // update (수정 내용)
)
```

**RDB 비교**: `UPDATE products SET price = 1400000 WHERE name = 'Laptop' LIMIT 1`

#### updateMany()

조건에 일치하는 모든 문서를 수정합니다.

```javascript
// mongosh
db.products.updateMany(
    { category: "Electronics" },
    { $set: { discount: 10 } }
)
```

**RDB 비교**: `UPDATE products SET discount = 10 WHERE category = 'Electronics'`

#### replaceOne()

문서 전체를 새 문서로 교체합니다. `_id`는 유지됩니다.

```javascript
// mongosh
db.products.replaceOne(
    { _id: ObjectId("...") },
    {
        name: "New Laptop",
        price: 2000000,
        category: "Electronics"
        // 기존의 다른 필드들은 모두 사라짐
    }
)
```

**주의**: `replaceOne`은 Update Operators를 사용하지 않습니다.

#### Update Operators

MongoDB는 다양한 Update Operators를 제공하여 문서를 정교하게 수정할 수 있습니다.

| Operator | 용도 | 예시 |
|----------|------|------|
| `$set` | 필드 값 설정 | `{ $set: { price: 1000 } }` |
| `$unset` | 필드 제거 | `{ $unset: { discount: "" } }` |
| `$inc` | 숫자 증감 | `{ $inc: { stock: -1 } }` |
| `$mul` | 숫자 곱하기 | `{ $mul: { price: 1.1 } }` |
| `$min` | 최소값으로 설정 | `{ $min: { lowestPrice: 500 } }` |
| `$max` | 최대값으로 설정 | `{ $max: { highestPrice: 2000 } }` |
| `$rename` | 필드명 변경 | `{ $rename: { "qty": "stock" } }` |
| `$currentDate` | 현재 날짜/시간 | `{ $currentDate: { lastModified: true } }` |

**배열 Update Operators**

| Operator | 용도 | 예시 |
|----------|------|------|
| `$push` | 배열에 요소 추가 | `{ $push: { tags: "sale" } }` |
| `$pull` | 배열에서 요소 제거 | `{ $pull: { tags: "old" } }` |
| `$addToSet` | 중복 없이 배열에 추가 | `{ $addToSet: { tags: "new" } }` |
| `$pop` | 배열 첫/마지막 요소 제거 | `{ $pop: { tags: -1 } }` |
| `$` | 배열 요소 위치 지정자 | `{ $set: { "items.$.qty": 5 } }` |

**실습 예제**

```javascript
// $set: 필드 값 설정
db.products.updateOne(
    { name: "Laptop" },
    { $set: { stock: 20, updatedAt: new Date() } }
)

// $inc: 재고 감소
db.products.updateOne(
    { name: "Mouse" },
    { $inc: { stock: -1 } }  // stock을 1 감소
)

// $push: 태그 배열에 요소 추가
db.products.updateOne(
    { name: "Keyboard" },
    { $push: { tags: "bestseller" } }
)

// $pull: 태그 배열에서 요소 제거
db.products.updateOne(
    { name: "Monitor" },
    { $pull: { tags: "discontinued" } }
)

// 복합 Update Operators
db.products.updateOne(
    { name: "Laptop" },
    {
        $set: { category: "Computers" },
        $inc: { viewCount: 1 },
        $push: { reviews: { user: "홍길동", rating: 5 } },
        $currentDate: { lastModified: true }
    }
)
```

**RDB 비교**: SQL에서는 배열이나 중첩 객체 수정이 어렵지만, MongoDB는 Update Operators로 간단히 처리합니다.

---

### 4. Delete: 문서 삭제

#### deleteOne()

조건에 일치하는 첫 번째 문서만 삭제합니다.

```javascript
// mongosh
db.products.deleteOne({ name: "Old Mouse" })
```

**RDB 비교**: `DELETE FROM products WHERE name = 'Old Mouse' LIMIT 1`

#### deleteMany()

조건에 일치하는 모든 문서를 삭제합니다.

```javascript
// mongosh
db.products.deleteMany({ stock: 0 })

// 모든 문서 삭제 (주의!)
db.products.deleteMany({})
```

**RDB 비교**: `DELETE FROM products WHERE stock = 0`

---

### 5. Spring Data MongoDB 통합

Spring Data MongoDB는 `MongoRepository`를 통해 CRUD 작업을 쉽게 수행할 수 있습니다.

#### Document 클래스 정의

```java
// src/main/java/com/example/mongolearning/document/Product.java
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Document(collection = "products")  // RDB의 @Entity와 유사
public class Product {

    @Id  // RDB의 @Id와 동일
    private String id;  // MongoDB는 String 타입으로 ObjectId 관리

    private String name;
    private Integer price;
    private String category;
    private Integer stock;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
```

#### Repository 인터페이스

```java
// src/main/java/com/example/mongolearning/repository/ProductRepository.java
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductRepository extends MongoRepository<Product, String> {
    // MongoRepository가 기본 CRUD 메서드 제공
    // - save(entity)
    // - findById(id)
    // - findAll()
    // - deleteById(id)
    // - count()
    // - existsById(id)
}
```

**RDB 비교**: JPA의 `JpaRepository<Entity, ID>`와 거의 동일한 인터페이스

#### CRUD 작업 예제

```java
// Service Layer
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;

    // Create
    public Product createProduct(Product product) {
        product.setCreatedAt(LocalDateTime.now());
        return productRepository.save(product);  // insertOne과 유사
    }

    // Create Multiple
    public List<Product> createProducts(List<Product> products) {
        products.forEach(p -> p.setCreatedAt(LocalDateTime.now()));
        return productRepository.saveAll(products);  // insertMany와 유사
    }

    // Read
    public Optional<Product> getProduct(String id) {
        return productRepository.findById(id);  // findOne과 유사
    }

    public List<Product> getAllProducts() {
        return productRepository.findAll();  // find()와 유사
    }

    // Update
    public Product updateProduct(String id, Product updatedProduct) {
        return productRepository.findById(id)
            .map(product -> {
                product.setName(updatedProduct.getName());
                product.setPrice(updatedProduct.getPrice());
                product.setUpdatedAt(LocalDateTime.now());
                return productRepository.save(product);  // updateOne과 유사
            })
            .orElseThrow(() -> new RuntimeException("Product not found"));
    }

    // Delete
    public void deleteProduct(String id) {
        productRepository.deleteById(id);  // deleteOne과 유사
    }

    public long deleteByCategory(String category) {
        // 커스텀 메서드 필요 (다음 섹션 참조)
        return 0;
    }
}
```

---

## CRUD 작업 플로우

```mermaid
sequenceDiagram
    participant Client
    participant mongosh
    participant MongoDB

    Note over Client,MongoDB: Create Operation
    Client->>mongosh: insertOne(document)
    mongosh->>MongoDB: 문서 삽입 요청
    MongoDB-->>mongosh: 삽입된 _id 반환
    mongosh-->>Client: acknowledged: true

    Note over Client,MongoDB: Read Operation
    Client->>mongosh: find(filter)
    mongosh->>MongoDB: 쿼리 실행
    MongoDB-->>mongosh: Cursor 반환
    mongosh-->>Client: 문서 배열 반환

    Note over Client,MongoDB: Update Operation
    Client->>mongosh: updateOne(filter, update)
    mongosh->>MongoDB: 문서 수정 요청
    MongoDB-->>mongosh: matchedCount, modifiedCount
    mongosh-->>Client: 수정 결과 반환

    Note over Client,MongoDB: Delete Operation
    Client->>mongosh: deleteOne(filter)
    mongosh->>MongoDB: 문서 삭제 요청
    MongoDB-->>mongosh: deletedCount
    mongosh-->>Client: 삭제 결과 반환
```

---

## 핵심 정리

| 작업 | mongosh | Spring Data MongoDB | RDB SQL |
|------|---------|---------------------|---------|
| **단일 삽입** | `insertOne(doc)` | `repository.save(entity)` | `INSERT INTO ... VALUES (...)` |
| **다중 삽입** | `insertMany([docs])` | `repository.saveAll(list)` | `INSERT INTO ... VALUES (...), (...)` |
| **단일 조회** | `findOne(filter)` | `repository.findById(id)` | `SELECT * ... WHERE ... LIMIT 1` |
| **다중 조회** | `find(filter)` | `repository.findAll()` | `SELECT * ... WHERE ...` |
| **단일 수정** | `updateOne(filter, update)` | `repository.save(entity)` | `UPDATE ... SET ... WHERE ... LIMIT 1` |
| **다중 수정** | `updateMany(filter, update)` | 커스텀 메서드 필요 | `UPDATE ... SET ... WHERE ...` |
| **문서 교체** | `replaceOne(filter, doc)` | `repository.save(entity)` | `UPDATE ... SET 모든컬럼 WHERE ...` |
| **단일 삭제** | `deleteOne(filter)` | `repository.deleteById(id)` | `DELETE FROM ... WHERE ... LIMIT 1` |
| **다중 삭제** | `deleteMany(filter)` | 커스텀 메서드 필요 | `DELETE FROM ... WHERE ...` |

**주요 차이점**

| 구분 | MongoDB | RDB |
|------|---------|-----|
| **스키마** | 스키마리스 (유연) | 엄격한 스키마 |
| **삽입** | 즉시 삽입, 자동 _id 생성 | 제약조건 검증 필요 |
| **조회** | Cursor 기반, 중첩 필드 쿼리 가능 | 결과 집합, JOIN 필요 |
| **수정** | Update Operators로 부분 수정 | SET절로 컬럼 수정 |
| **배열 처리** | $push, $pull 등으로 직접 수정 | 별도 테이블 필요 |
| **트랜잭션** | 단일 문서는 자동 원자성 | BEGIN/COMMIT 필요 |

---

## 실습 코드

> 이 챕터의 코드는 아래 두 위치에 있습니다.

### mongosh 스크립트

**위치**: `/Users/yu-sun00/Desktop/mongodb/mongosh-scripts/02-crud/`

| 파일 | 설명 |
|------|------|
| `01-insert-examples.js` | insertOne/insertMany 예제 |
| `02-find-examples.js` | find/findOne 및 cursor 예제 |
| `03-update-examples.js` | updateOne/updateMany 및 Update Operators |
| `04-delete-examples.js` | deleteOne/deleteMany 예제 |
| `05-practice.js` | 종합 실습 문제 |

**실행 방법**

```bash
# MongoDB 컨테이너 접속
docker exec -it mongodb-learning mongosh -u admin -p admin123 --authenticationDatabase admin

# 스크립트 로드 및 실행
load('/scripts/02-crud/01-insert-examples.js')
```

### Spring Boot 코드

**위치**: `/Users/yu-sun00/Desktop/mongodb/src/main/java/com/example/mongolearning/`

| 파일 | 위치 | 설명 |
|------|------|------|
| `Product.java` | `document/` | Product Document 클래스 |
| `ProductRepository.java` | `repository/` | MongoRepository 인터페이스 |
| `ProductService.java` | `service/` | CRUD 비즈니스 로직 |
| `ProductController.java` | `controller/` | REST API (선택) |
| `ProductRepositoryTest.java` | `test/java/.../repository/` | Repository 테스트 |

**실행 방법**

```bash
# 애플리케이션 실행
./gradlew bootRun

# 테스트 실행
./gradlew test --tests ProductRepositoryTest
```

---

## 실습 문제

### Level 1: 기본 CRUD (⭐)

**mongosh 실습**

1. `users` 컬렉션에 다음 사용자를 삽입하세요.
   - name: "김철수", age: 28, email: "kim@example.com", city: "서울"

2. `users` 컬렉션에서 이름이 "김철수"인 사용자를 조회하세요.

3. "김철수"의 나이를 30으로 수정하세요.

4. "김철수" 사용자를 삭제하세요.

<details>
<summary>정답 보기</summary>

```javascript
// 1. 삽입
db.users.insertOne({
    name: "김철수",
    age: 28,
    email: "kim@example.com",
    city: "서울"
})

// 2. 조회
db.users.findOne({ name: "김철수" })

// 3. 수정
db.users.updateOne(
    { name: "김철수" },
    { $set: { age: 30 } }
)

// 4. 삭제
db.users.deleteOne({ name: "김철수" })
```
</details>

---

### Level 2: Update Operators (⭐⭐)

**mongosh 실습**

1. `products` 컬렉션을 생성하고 다음 상품들을 삽입하세요.
```javascript
[
    { name: "Laptop", price: 1500000, stock: 10, tags: ["electronics"] },
    { name: "Mouse", price: 25000, stock: 50, tags: ["electronics", "accessories"] },
    { name: "Desk", price: 300000, stock: 5, tags: ["furniture"] }
]
```

2. "Laptop"의 재고를 3개 감소시키세요. ($inc 사용)

3. "Mouse"의 tags 배열에 "bestseller"를 추가하세요. ($push 사용)

4. "Desk"의 가격을 10% 인상하세요. ($mul 사용)

5. 모든 상품에 `updatedAt` 필드를 현재 날짜로 추가하세요. ($currentDate 사용)

<details>
<summary>정답 보기</summary>

```javascript
// 1. 삽입
db.products.insertMany([
    { name: "Laptop", price: 1500000, stock: 10, tags: ["electronics"] },
    { name: "Mouse", price: 25000, stock: 50, tags: ["electronics", "accessories"] },
    { name: "Desk", price: 300000, stock: 5, tags: ["furniture"] }
])

// 2. 재고 감소
db.products.updateOne(
    { name: "Laptop" },
    { $inc: { stock: -3 } }
)

// 3. 태그 추가
db.products.updateOne(
    { name: "Mouse" },
    { $push: { tags: "bestseller" } }
)

// 4. 가격 10% 인상
db.products.updateOne(
    { name: "Desk" },
    { $mul: { price: 1.1 } }
)

// 5. 모든 상품에 updatedAt 추가
db.products.updateMany(
    {},
    { $currentDate: { updatedAt: true } }
)
```
</details>

---

### Level 3: Spring Data MongoDB (⭐⭐⭐)

**Spring Boot 실습**

1. `Order` Document 클래스를 생성하세요.
   - 필드: id, customerName, items (배열), totalAmount, status, createdAt

2. `OrderRepository` 인터페이스를 생성하세요.

3. `OrderService`에 다음 메서드를 구현하세요.
   - `createOrder(Order order)`: 주문 생성
   - `findOrderById(String id)`: 주문 조회
   - `updateOrderStatus(String id, String status)`: 주문 상태 변경
   - `deleteOrder(String id)`: 주문 삭제

4. 테스트 클래스를 작성하여 CRUD 작업을 검증하세요.

<details>
<summary>힌트 보기</summary>

```java
// Order.java
@Data
@Document(collection = "orders")
public class Order {
    @Id
    private String id;
    private String customerName;
    private List<String> items;
    private BigDecimal totalAmount;
    private String status;  // "pending", "completed", "cancelled"
    private LocalDateTime createdAt;
}

// OrderRepository.java
public interface OrderRepository extends MongoRepository<Order, String> {
    // 기본 CRUD 메서드 자동 제공
}

// OrderService.java
@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepository;

    public Order createOrder(Order order) {
        order.setCreatedAt(LocalDateTime.now());
        order.setStatus("pending");
        return orderRepository.save(order);
    }

    // 나머지 메서드 구현...
}
```
</details>

---

## 확인 문제

### 개념 확인

1. `insertOne()`과 `insertMany()`의 차이는 무엇인가요?

2. `find()` 메서드가 반환하는 cursor란 무엇인가요?

3. `updateOne()`과 `replaceOne()`의 차이점을 설명하세요.

4. Update Operator `$set`과 `$inc`의 차이는 무엇인가요?

5. Spring Data MongoDB의 `MongoRepository`가 제공하는 기본 메서드 5가지를 나열하세요.

<details>
<summary>정답 확인</summary>

1. `insertOne()`은 단일 문서를, `insertMany()`는 여러 문서를 배열로 받아 삽입합니다. `insertMany()`는 ordered/unordered 옵션으로 삽입 방식을 제어할 수 있습니다.

2. Cursor는 쿼리 결과 집합을 순회하는 포인터입니다. 모든 결과를 한 번에 메모리에 로드하지 않고, 필요할 때 배치 단위로 가져옵니다.

3. `updateOne()`은 Update Operators($set, $inc 등)를 사용해 문서의 일부 필드만 수정하지만, `replaceOne()`은 _id를 제외한 문서 전체를 새 문서로 교체합니다.

4. `$set`은 필드 값을 특정 값으로 설정하고, `$inc`는 숫자 필드를 증가 또는 감소시킵니다.

5. `save()`, `findById()`, `findAll()`, `deleteById()`, `existsById()`, `count()` 등

</details>

---

### RDB 비교 문제

다음 SQL을 MongoDB 쿼리로 변환하세요.

```sql
-- 1. INSERT
INSERT INTO products (name, price, stock) VALUES ('Laptop', 1500000, 10);

-- 2. SELECT
SELECT * FROM products WHERE price > 100000;

-- 3. UPDATE
UPDATE products SET stock = stock - 1 WHERE name = 'Laptop';

-- 4. DELETE
DELETE FROM products WHERE stock = 0;
```

<details>
<summary>정답 확인</summary>

```javascript
// 1. INSERT
db.products.insertOne({ name: "Laptop", price: 1500000, stock: 10 })

// 2. SELECT
db.products.find({ price: { $gt: 100000 } })

// 3. UPDATE
db.products.updateOne({ name: "Laptop" }, { $inc: { stock: -1 } })

// 4. DELETE
db.products.deleteMany({ stock: 0 })
```
</details>

---

## 다음 단계

이제 CRUD의 기본을 마스터했습니다. 다음 챕터에서는 **Query Operators와 Projection**을 학습하여 더 정교한 조회 쿼리를 작성하는 방법을 익힙니다.

→ [Chapter 04: Query Operators & Projection](../04-query-operators/README.md)

**다음 챕터 미리보기**
- Comparison Operators: $eq, $gt, $gte, $lt, $lte, $in, $nin
- Logical Operators: $and, $or, $not, $nor
- Element Operators: $exists, $type
- Array Operators: $all, $elemMatch, $size
- Projection: 필요한 필드만 선택하여 조회

---

## 참고 자료

- [MongoDB CRUD Operations](https://www.mongodb.com/docs/manual/crud/)
- [Update Operators](https://www.mongodb.com/docs/manual/reference/operator/update/)
- [Spring Data MongoDB Reference - Repositories](https://docs.spring.io/spring-data/mongodb/reference/mongodb/repositories.html)
- [Cursor Methods](https://www.mongodb.com/docs/manual/reference/method/js-cursor/)
