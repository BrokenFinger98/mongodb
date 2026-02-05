# 08. Spring Data MongoDB 심화

## 학습 목표

이 챕터를 완료하면 다음을 할 수 있습니다.

- MongoRepository의 쿼리 메서드 네이밍 규칙을 이해하고 활용할 수 있습니다
- @Query 어노테이션으로 커스텀 JSON 쿼리를 작성할 수 있습니다
- MongoTemplate을 사용하여 저수준 API로 유연한 쿼리를 작성할 수 있습니다
- Criteria API로 타입 세이프한 동적 쿼리를 빌드할 수 있습니다
- Auditing 기능으로 생성/수정 시간을 자동 관리할 수 있습니다
- Document Lifecycle 이벤트를 처리할 수 있습니다
- Custom Converter로 Java 타입과 MongoDB 타입을 변환할 수 있습니다

---

## 선수 지식

> 이 챕터를 시작하기 전에 다음 챕터를 완료하세요.
> - [Chapter 03: CRUD Operations](../03-crud/README.md)
> - [Chapter 07: 스키마 설계 패턴](../07-schema-design/README.md)

---

## 학습 자료

| 자료 | 경로 | 설명 |
|------|------|------|
| Spring 실습 | `src/.../practice/chapter08/` | TDD skeleton |
| Spring 테스트 | `src/.../practice/chapter08/*Test.java` | 통과시켜야 할 테스트 |

---

## 학습 순서

1. 이 README로 개념 학습
2. Spring TDD 테스트 코드 확인
3. 테스트를 통과시키는 코드 작성
4. 실전 시나리오 구현해보기

---

## 핵심 개념

### 1. MongoRepository: 쿼리 메서드

Spring Data MongoDB는 메서드 이름으로 쿼리를 자동 생성하는 **Query Method** 기능을 제공합니다.

#### 네이밍 규칙

메서드 이름은 다음 패턴을 따릅니다.

```
find...By + 필드명 + 조건
```

**기본 패턴**

| 메서드 이름 | 생성되는 쿼리 | mongosh 쿼리 |
|------------|--------------|--------------|
| `findByName(String name)` | `{ "name": name }` | `db.users.find({ name: "홍길동" })` |
| `findByAgeGreaterThan(int age)` | `{ "age": { $gt: age } }` | `db.users.find({ age: { $gt: 30 } })` |
| `findByAgeLessThanEqual(int age)` | `{ "age": { $lte: age } }` | `db.users.find({ age: { $lte: 25 } })` |
| `findByNameAndAge(String name, int age)` | `{ "name": name, "age": age }` | `db.users.find({ name: "홍길동", age: 30 })` |
| `findByNameOrAge(String name, int age)` | `{ $or: [{"name": name}, {"age": age}] }` | `db.users.find({ $or: [...] })` |

**지원하는 키워드**

| 키워드 | 설명 | 예시 |
|--------|------|------|
| `And` | 논리 AND | `findByNameAndAge` |
| `Or` | 논리 OR | `findByNameOrEmail` |
| `Is`, `Equals` | 동등 비교 (생략 가능) | `findByName`, `findByNameIs` |
| `Between` | 범위 쿼리 | `findByAgeBetween(int from, int to)` |
| `LessThan` | < | `findByAgeLessThan(int age)` |
| `LessThanEqual` | <= | `findByAgeLessThanEqual(int age)` |
| `GreaterThan` | > | `findByAgeGreaterThan(int age)` |
| `GreaterThanEqual` | >= | `findByAgeGreaterThanEqual(int age)` |
| `After` | > (날짜용) | `findByCreatedAtAfter(LocalDateTime date)` |
| `Before` | < (날짜용) | `findByCreatedAtBefore(LocalDateTime date)` |
| `IsNull` | null 체크 | `findByEmailIsNull()` |
| `IsNotNull`, `NotNull` | not null 체크 | `findByEmailIsNotNull()` |
| `Like` | 정규식 패턴 | `findByNameLike(String pattern)` |
| `StartingWith` | 시작 패턴 | `findByNameStartingWith(String prefix)` |
| `EndingWith` | 끝 패턴 | `findByNameEndingWith(String suffix)` |
| `Containing` | 포함 패턴 | `findByNameContaining(String infix)` |
| `In` | 목록 포함 | `findByStatusIn(List<String> statuses)` |
| `NotIn` | 목록 제외 | `findByStatusNotIn(List<String> statuses)` |
| `True` | boolean true | `findByActiveTrue()` |
| `False` | boolean false | `findByActiveFalse()` |
| `IgnoreCase` | 대소문자 무시 | `findByNameIgnoreCase(String name)` |
| `OrderBy` | 정렬 | `findByAgeOrderByNameAsc()` |

**예제: User Repository**

```java
// src/main/java/com/learning/mongodb/document/User.java
@Data
@Document(collection = "users")
public class User {
    @Id
    private String id;
    private String name;
    private Integer age;
    private String email;
    private String city;
    private Boolean active;
    private LocalDateTime createdAt;
}

// src/main/java/com/learning/mongodb/repository/UserRepository.java
public interface UserRepository extends MongoRepository<User, String> {

    // 단일 조건
    List<User> findByName(String name);

    // 복합 조건 (AND)
    List<User> findByNameAndAge(String name, Integer age);

    // 복합 조건 (OR)
    List<User> findByNameOrEmail(String name, String email);

    // 비교 연산자
    List<User> findByAgeGreaterThan(Integer age);
    List<User> findByAgeLessThanEqual(Integer age);
    List<User> findByAgeBetween(Integer from, Integer to);

    // 날짜 조건
    List<User> findByCreatedAtAfter(LocalDateTime date);
    List<User> findByCreatedAtBefore(LocalDateTime date);

    // Null 체크
    List<User> findByEmailIsNull();
    List<User> findByEmailIsNotNull();

    // 문자열 패턴
    List<User> findByNameStartingWith(String prefix);
    List<User> findByNameContaining(String infix);
    List<User> findByEmailEndingWith(String suffix);

    // IN 절
    List<User> findByCityIn(List<String> cities);

    // Boolean
    List<User> findByActiveTrue();
    List<User> findByActiveFalse();

    // 정렬
    List<User> findByAgeGreaterThanOrderByNameAsc(Integer age);
    List<User> findByAgeGreaterThanOrderByNameDesc(Integer age);

    // 대소문자 무시
    List<User> findByNameIgnoreCase(String name);

    // 중첩 필드 (address.city)
    List<User> findByAddress_City(String city);

    // First/Top 제한
    User findFirstByOrderByCreatedAtDesc();
    List<User> findTop3ByAgeGreaterThanOrderByCreatedAtDesc(Integer age);

    // 존재 여부
    boolean existsByEmail(String email);

    // 카운트
    long countByCity(String city);

    // 삭제
    long deleteByActiveIsFalse();
}
```

**RDB 비교**: JPA의 Query Method와 거의 동일한 네이밍 규칙을 사용합니다.

```java
// JPA Repository
public interface JpaUserRepository extends JpaRepository<User, Long> {
    List<User> findByNameAndAge(String name, Integer age);  // 동일한 패턴
}
```

---

### 2. @Query 어노테이션

복잡한 쿼리는 `@Query` 어노테이션으로 직접 JSON 쿼리를 작성할 수 있습니다.

#### 기본 사용법

```java
public interface OrderRepository extends MongoRepository<Order, String> {

    // JSON 쿼리
    @Query("{ 'status': ?0 }")
    List<Order> findByStatus(String status);

    // 복합 조건
    @Query("{ 'status': ?0, 'totalAmount': { $gte: ?1 } }")
    List<Order> findByStatusAndMinAmount(String status, BigDecimal minAmount);

    // $or 조건
    @Query("{ $or: [ { 'status': ?0 }, { 'priority': ?1 } ] }")
    List<Order> findByStatusOrPriority(String status, String priority);

    // 중첩 필드 쿼리
    @Query("{ 'customer.city': ?0, 'status': { $in: ?1 } }")
    List<Order> findByCityAndStatuses(String city, List<String> statuses);

    // 배열 필드 쿼리
    @Query("{ 'items.productId': ?0 }")
    List<Order> findByProductId(String productId);

    // 정규식
    @Query("{ 'customerName': { $regex: ?0, $options: 'i' } }")
    List<Order> findByCustomerNameRegex(String pattern);

    // 날짜 범위
    @Query("{ 'orderDate': { $gte: ?0, $lte: ?1 } }")
    List<Order> findByDateRange(LocalDateTime from, LocalDateTime to);
}
```

#### Projection 지정

`fields` 속성으로 반환할 필드를 제한할 수 있습니다.

```java
public interface OrderRepository extends MongoRepository<Order, String> {

    // 특정 필드만 반환
    @Query(value = "{ 'status': ?0 }", fields = "{ 'customerName': 1, 'totalAmount': 1 }")
    List<Order> findByStatusWithProjection(String status);

    // 필드 제외
    @Query(value = "{ 'status': ?0 }", fields = "{ 'items': 0 }")
    List<Order> findByStatusWithoutItems(String status);
}
```

**RDB 비교**: JPA의 `@Query`와 유사하지만, JSON 형식을 사용합니다.

```java
// JPA JPQL
@Query("SELECT u FROM User u WHERE u.name = ?1 AND u.age > ?2")
List<User> findByNameAndAgeGreaterThan(String name, Integer age);

// MongoDB JSON
@Query("{ 'name': ?0, 'age': { $gt: ?1 } }")
List<User> findByNameAndAgeGreaterThan(String name, Integer age);
```

---

### 3. MongoTemplate: 저수준 API

`MongoTemplate`은 Spring Data MongoDB의 핵심 클래스로, 더 유연하고 강력한 쿼리 작성이 가능합니다.

#### MongoTemplate vs MongoRepository

| 특징 | MongoRepository | MongoTemplate |
|------|----------------|---------------|
| **추상화 수준** | 높음 (선언적) | 낮음 (명령적) |
| **사용 편의성** | 메서드 이름만으로 쿼리 생성 | 직접 쿼리 빌드 |
| **유연성** | 제한적 | 매우 유연함 |
| **동적 쿼리** | 어려움 | 쉬움 |
| **복잡한 쿼리** | @Query 필요 | 직접 작성 |
| **Aggregation** | 제한적 지원 | 완벽 지원 |
| **사용 시점** | 단순 CRUD, 정적 쿼리 | 동적 쿼리, 복잡한 로직 |

**RDB 비교**: JPA의 `EntityManager`와 유사한 역할

```java
// JPA EntityManager
EntityManager em;
em.createQuery("SELECT u FROM User u WHERE ...", User.class);

// MongoDB MongoTemplate
MongoTemplate mongoTemplate;
mongoTemplate.find(Query.query(Criteria.where(...)), User.class);
```

#### 기본 사용법

```java
@Service
@RequiredArgsConstructor
public class UserService {

    private final MongoTemplate mongoTemplate;

    // 단순 조회
    public List<User> findByCity(String city) {
        Query query = new Query(Criteria.where("city").is(city));
        return mongoTemplate.find(query, User.class);
    }

    // 복합 조건
    public List<User> findByCityAndAgeRange(String city, int minAge, int maxAge) {
        Query query = new Query(
            Criteria.where("city").is(city)
                .and("age").gte(minAge).lte(maxAge)
        );
        return mongoTemplate.find(query, User.class);
    }

    // OR 조건
    public List<User> findByNameOrEmail(String name, String email) {
        Query query = new Query(
            new Criteria().orOperator(
                Criteria.where("name").is(name),
                Criteria.where("email").is(email)
            )
        );
        return mongoTemplate.find(query, User.class);
    }

    // 정렬, 페이징
    public List<User> findActiveUsersWithPaging(int page, int size) {
        Query query = new Query(Criteria.where("active").is(true))
            .with(Sort.by(Sort.Direction.DESC, "createdAt"))
            .skip((long) page * size)
            .limit(size);
        return mongoTemplate.find(query, User.class);
    }

    // Projection
    public List<User> findNamesOnly() {
        Query query = new Query();
        query.fields().include("name").exclude("_id");
        return mongoTemplate.find(query, User.class);
    }

    // 카운트
    public long countByCity(String city) {
        Query query = new Query(Criteria.where("city").is(city));
        return mongoTemplate.count(query, User.class);
    }

    // 존재 여부
    public boolean existsByEmail(String email) {
        Query query = new Query(Criteria.where("email").is(email));
        return mongoTemplate.exists(query, User.class);
    }

    // Update
    public void updateUserAge(String id, int newAge) {
        Query query = new Query(Criteria.where("id").is(id));
        Update update = new Update().set("age", newAge);
        mongoTemplate.updateFirst(query, update, User.class);
    }

    // Update Multiple
    public void activateUsersByCity(String city) {
        Query query = new Query(Criteria.where("city").is(city));
        Update update = new Update().set("active", true);
        mongoTemplate.updateMulti(query, update, User.class);
    }

    // Upsert (Insert or Update)
    public void upsertUser(String email, String name) {
        Query query = new Query(Criteria.where("email").is(email));
        Update update = new Update().set("name", name).set("email", email);
        mongoTemplate.upsert(query, update, User.class);
    }

    // Delete
    public void deleteInactiveUsers() {
        Query query = new Query(Criteria.where("active").is(false));
        mongoTemplate.remove(query, User.class);
    }

    // Find and Modify (원자적 작업)
    public User findAndUpdateAge(String id, int newAge) {
        Query query = new Query(Criteria.where("id").is(id));
        Update update = new Update().set("age", newAge);
        return mongoTemplate.findAndModify(query, update, User.class);
    }
}
```

#### MongoTemplate 주요 메서드

| 메서드 | 설명 | mongosh 대응 |
|--------|------|-------------|
| `insert(entity)` | 문서 삽입 | `insertOne()` |
| `insertAll(list)` | 다중 삽입 | `insertMany()` |
| `find(query, class)` | 쿼리 조회 | `find()` |
| `findOne(query, class)` | 단일 조회 | `findOne()` |
| `findById(id, class)` | ID로 조회 | `findOne({ _id: ... })` |
| `findAll(class)` | 전체 조회 | `find({})` |
| `updateFirst(query, update, class)` | 첫 문서 수정 | `updateOne()` |
| `updateMulti(query, update, class)` | 다중 수정 | `updateMany()` |
| `upsert(query, update, class)` | 없으면 삽입, 있으면 수정 | `updateOne(..., { upsert: true })` |
| `remove(query, class)` | 문서 삭제 | `deleteMany()` |
| `findAndModify(query, update, class)` | 조회 후 수정 (원자적) | `findOneAndUpdate()` |
| `count(query, class)` | 문서 개수 | `countDocuments()` |
| `exists(query, class)` | 존재 여부 | `countDocuments() > 0` |

---

### 4. Criteria API: 타입 세이프 동적 쿼리

`Criteria` API는 타입 안전하게 쿼리를 빌드할 수 있는 API입니다.

```mermaid
graph TD
    A[Criteria API] --> B[Query 생성]
    B --> C[MongoTemplate 실행]
    C --> D[MongoDB 쿼리]

    style A fill:#e1f5fe
    style B fill:#fff3e0
    style C fill:#f3e5f5
    style D fill:#e8f5e9
```

#### 동적 쿼리 빌더

```java
@Service
@RequiredArgsConstructor
public class UserSearchService {

    private final MongoTemplate mongoTemplate;

    // 동적 쿼리: 조건이 있을 때만 추가
    public List<User> searchUsers(String name, Integer minAge, Integer maxAge, String city) {
        Criteria criteria = new Criteria();
        List<Criteria> conditions = new ArrayList<>();

        if (name != null && !name.isEmpty()) {
            conditions.add(Criteria.where("name").regex(name, "i"));
        }

        if (minAge != null) {
            conditions.add(Criteria.where("age").gte(minAge));
        }

        if (maxAge != null) {
            conditions.add(Criteria.where("age").lte(maxAge));
        }

        if (city != null && !city.isEmpty()) {
            conditions.add(Criteria.where("city").is(city));
        }

        if (!conditions.isEmpty()) {
            criteria = new Criteria().andOperator(conditions.toArray(new Criteria[0]));
        }

        Query query = new Query(criteria);
        return mongoTemplate.find(query, User.class);
    }
}
```

#### Criteria 주요 메서드

| 메서드 | 설명 | mongosh 대응 |
|--------|------|-------------|
| `is(value)` | 동등 비교 | `{ field: value }` |
| `ne(value)` | 같지 않음 | `{ field: { $ne: value } }` |
| `gt(value)` | 크다 | `{ field: { $gt: value } }` |
| `gte(value)` | 크거나 같다 | `{ field: { $gte: value } }` |
| `lt(value)` | 작다 | `{ field: { $lt: value } }` |
| `lte(value)` | 작거나 같다 | `{ field: { $lte: value } }` |
| `in(values)` | 목록 포함 | `{ field: { $in: [...] } }` |
| `nin(values)` | 목록 제외 | `{ field: { $nin: [...] } }` |
| `regex(pattern)` | 정규식 | `{ field: { $regex: pattern } }` |
| `exists(boolean)` | 필드 존재 | `{ field: { $exists: true } }` |
| `and(key)` | AND 조건 추가 | 체이닝 |
| `orOperator(criteria...)` | OR 연산자 | `{ $or: [...] }` |
| `andOperator(criteria...)` | AND 연산자 | `{ $and: [...] }` |
| `norOperator(criteria...)` | NOR 연산자 | `{ $nor: [...] }` |

---

### 5. Auditing: 자동 시간 관리

Spring Data MongoDB는 생성/수정 시간을 자동으로 기록하는 Auditing 기능을 제공합니다.

#### Auditing 설정

```java
// src/main/java/com/learning/mongodb/config/MongoConfig.java
@Configuration
@EnableMongoAuditing
public class MongoConfig {
    // @EnableMongoAuditing 어노테이션으로 Auditing 활성화
}
```

#### Document에 Auditing 필드 추가

```java
@Data
@Document(collection = "orders")
public class Order {

    @Id
    private String id;

    private String customerName;
    private BigDecimal totalAmount;
    private String status;

    // Auditing 필드
    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @CreatedBy
    private String createdBy;

    @LastModifiedBy
    private String updatedBy;
}
```

#### AuditorAware 구현 (생성자/수정자 자동 설정)

```java
// src/main/java/com/learning/mongodb/config/AuditorAwareImpl.java
@Component
public class AuditorAwareImpl implements AuditorAware<String> {

    @Override
    public Optional<String> getCurrentAuditor() {
        // 실무에서는 Spring Security의 인증 정보에서 가져옴
        // Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        // return Optional.of(auth.getName());

        // 예제에서는 하드코딩
        return Optional.of("system");
    }
}
```

**RDB 비교**: JPA의 `@EntityListeners(AuditingEntityListener.class)`와 동일한 기능

```java
// JPA Auditing
@EntityListeners(AuditingEntityListener.class)
@Entity
public class Order {
    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
```

---

### 6. Document Lifecycle 이벤트

MongoDB는 Document의 생명주기 이벤트를 처리할 수 있는 콜백을 제공합니다.

#### @PrePersist, @PreUpdate 등 어노테이션

```java
@Data
@Document(collection = "products")
public class Product {

    @Id
    private String id;

    private String name;
    private BigDecimal price;
    private Integer stock;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // 삽입 전 실행
    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        System.out.println("Before insert: " + this.name);
    }

    // 수정 전 실행
    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
        System.out.println("Before update: " + this.name);
    }

    // 삭제 전 실행
    @PreRemove
    public void preRemove() {
        System.out.println("Before delete: " + this.name);
    }
}
```

#### AbstractMongoEventListener 사용

더 강력한 이벤트 처리가 필요하면 `AbstractMongoEventListener`를 확장합니다.

```java
// src/main/java/com/learning/mongodb/config/ProductEventListener.java
@Component
public class ProductEventListener extends AbstractMongoEventListener<Product> {

    @Override
    public void onBeforeConvert(BeforeConvertEvent<Product> event) {
        Product product = event.getSource();
        System.out.println("Before convert: " + product.getName());
    }

    @Override
    public void onBeforeSave(BeforeSaveEvent<Product> event) {
        Document document = event.getDocument();
        System.out.println("Before save: " + document);

        // Document 조작 가능
        document.put("processedAt", LocalDateTime.now());
    }

    @Override
    public void onAfterSave(AfterSaveEvent<Product> event) {
        Product product = event.getSource();
        System.out.println("After save: " + product.getName());
    }

    @Override
    public void onAfterLoad(AfterLoadEvent<Product> event) {
        Document document = event.getDocument();
        System.out.println("After load from DB: " + document.get("name"));
    }

    @Override
    public void onAfterConvert(AfterConvertEvent<Product> event) {
        Product product = event.getSource();
        System.out.println("After convert to entity: " + product.getName());
    }
}
```

#### Lifecycle 이벤트 순서

```mermaid
graph TD
    A[save 호출] --> B[onBeforeConvert]
    B --> C[@PrePersist]
    C --> D[onBeforeSave]
    D --> E[MongoDB에 저장]
    E --> F[onAfterSave]

    G[find 호출] --> H[MongoDB 조회]
    H --> I[onAfterLoad]
    I --> J[onAfterConvert]
    J --> K[Entity 반환]

    style A fill:#e1f5fe
    style E fill:#e8f5e9
    style K fill:#e8f5e9
```

---

### 7. Custom Converter: 타입 변환

MongoDB와 Java 간의 커스텀 타입 변환이 필요할 때 `Converter`를 구현합니다.

#### 사용 사례

- Enum을 특정 형식으로 저장
- Java 8 Time API (LocalDate, LocalDateTime 등)
- 복잡한 Value Object 변환
- 암호화/복호화

#### Enum Converter 예제

```java
// Enum 정의
public enum OrderStatus {
    PENDING("pending"),
    PROCESSING("processing"),
    COMPLETED("completed"),
    CANCELLED("cancelled");

    private final String code;

    OrderStatus(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    public static OrderStatus fromCode(String code) {
        for (OrderStatus status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Unknown code: " + code);
    }
}

// Write Converter: Java -> MongoDB
@Component
@WritingConverter
public class OrderStatusToStringConverter implements Converter<OrderStatus, String> {
    @Override
    public String convert(OrderStatus source) {
        return source.getCode();
    }
}

// Read Converter: MongoDB -> Java
@Component
@ReadingConverter
public class StringToOrderStatusConverter implements Converter<String, OrderStatus> {
    @Override
    public OrderStatus convert(String source) {
        return OrderStatus.fromCode(source);
    }
}
```

#### Money Value Object Converter

```java
// Value Object
@Data
@AllArgsConstructor
public class Money {
    private BigDecimal amount;
    private String currency;
}

// Write Converter: Money -> Document
@Component
@WritingConverter
public class MoneyToDocumentConverter implements Converter<Money, Document> {
    @Override
    public Document convert(Money source) {
        Document document = new Document();
        document.put("amount", source.getAmount().doubleValue());
        document.put("currency", source.getCurrency());
        return document;
    }
}

// Read Converter: Document -> Money
@Component
@ReadingConverter
public class DocumentToMoneyConverter implements Converter<Document, Money> {
    @Override
    public Money convert(Document source) {
        Double amount = source.getDouble("amount");
        String currency = source.getString("currency");
        return new Money(BigDecimal.valueOf(amount), currency);
    }
}
```

#### Converter 등록

```java
@Configuration
public class MongoConfig extends AbstractMongoClientConfiguration {

    @Override
    protected String getDatabaseName() {
        return "learning";
    }

    @Override
    protected void configureConverters(MongoConverterConfigurer configurer) {
        configurer.registerConverter(new OrderStatusToStringConverter());
        configurer.registerConverter(new StringToOrderStatusConverter());
        configurer.registerConverter(new MoneyToDocumentConverter());
        configurer.registerConverter(new DocumentToMoneyConverter());
    }
}
```

---

## Repository vs Template 비교표

| 기능 | MongoRepository | MongoTemplate | 추천 시점 |
|------|----------------|---------------|----------|
| **기본 CRUD** | `save()`, `findById()` | `insert()`, `findById()` | Repository |
| **쿼리 메서드** | 메서드 이름으로 자동 생성 | Criteria로 직접 빌드 | Repository |
| **정적 쿼리** | Query Method 또는 @Query | Query + Criteria | Repository |
| **동적 쿼리** | 어려움 (Specification 필요) | Criteria 빌더로 쉬움 | Template |
| **복잡한 조건** | @Query로 JSON 작성 | Criteria 체이닝 | Template |
| **Aggregation** | 제한적 | 완벽 지원 | Template |
| **Bulk 작업** | 미지원 | 지원 | Template |
| **트랜잭션** | 지원 | 지원 | 동일 |
| **타입 안전성** | 높음 (컴파일 타임) | 중간 (런타임) | Repository |
| **학습 곡선** | 낮음 | 중간 | Repository |

**실무 권장 패턴**

```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;  // 단순 CRUD
    private final MongoTemplate mongoTemplate;      // 복잡한 쿼리

    // 간단한 조회: Repository 사용
    public Optional<Order> findById(String id) {
        return orderRepository.findById(id);
    }

    // 동적 쿼리: MongoTemplate 사용
    public List<Order> searchOrders(OrderSearchCriteria criteria) {
        Query query = buildDynamicQuery(criteria);
        return mongoTemplate.find(query, Order.class);
    }

    private Query buildDynamicQuery(OrderSearchCriteria criteria) {
        // Criteria API로 동적 쿼리 빌드
        // ...
        return query;
    }
}
```

---

## Query Method 네이밍 규칙 완전 정리

| 조건 | Query Method | mongosh 쿼리 |
|------|--------------|--------------|
| 동등 | `findByName(String name)` | `{ name: "..." }` |
| 크다 | `findByAgeGreaterThan(int age)` | `{ age: { $gt: ... } }` |
| 크거나 같다 | `findByAgeGreaterThanEqual(int age)` | `{ age: { $gte: ... } }` |
| 작다 | `findByAgeLessThan(int age)` | `{ age: { $lt: ... } }` |
| 작거나 같다 | `findByAgeLessThanEqual(int age)` | `{ age: { $lte: ... } }` |
| 범위 | `findByAgeBetween(int from, int to)` | `{ age: { $gte: from, $lte: to } }` |
| IN | `findByCityIn(List<String> cities)` | `{ city: { $in: [...] } }` |
| NOT IN | `findByCityNotIn(List<String> cities)` | `{ city: { $nin: [...] } }` |
| NULL | `findByEmailIsNull()` | `{ email: null }` |
| NOT NULL | `findByEmailIsNotNull()` | `{ email: { $ne: null } }` |
| AND | `findByNameAndAge(String name, int age)` | `{ name: "...", age: ... }` |
| OR | `findByNameOrEmail(String name, String email)` | `{ $or: [{ name: "..." }, { email: "..." }] }` |
| LIKE | `findByNameLike(String pattern)` | `{ name: { $regex: pattern } }` |
| 시작 | `findByNameStartingWith(String prefix)` | `{ name: { $regex: "^prefix" } }` |
| 끝 | `findByNameEndingWith(String suffix)` | `{ name: { $regex: "suffix$" } }` |
| 포함 | `findByNameContaining(String infix)` | `{ name: { $regex: ".*infix.*" } }` |
| 정렬 (ASC) | `findByAgeOrderByNameAsc(int age)` | `find({ age: ... }).sort({ name: 1 })` |
| 정렬 (DESC) | `findByAgeOrderByNameDesc(int age)` | `find({ age: ... }).sort({ name: -1 })` |
| 제한 | `findFirst10ByAge(int age)` | `find({ age: ... }).limit(10)` |
| 존재 | `existsByEmail(String email)` | `countDocuments({ email: "..." }) > 0` |
| 카운트 | `countByCity(String city)` | `countDocuments({ city: "..." })` |
| 삭제 | `deleteByActiveIsFalse()` | `deleteMany({ active: false })` |

---

## 실습 코드

> 이 챕터의 코드는 `src/main/java/com/learning/mongodb/` 에 위치합니다.

### 예제 코드

| 파일 | 위치 | 설명 |
|------|------|------|
| `OrderRepository.java` | `repository/` | Query Method와 @Query 예제 |
| `UserRepository.java` | `repository/` | 다양한 Query Method 예제 |
| `UserSearchService.java` | `service/` | MongoTemplate + Criteria 동적 쿼리 |
| `OrderService.java` | `service/` | Repository + Template 조합 패턴 |
| `MongoConfig.java` | `config/` | Auditing, Converter 설정 |
| `AuditorAwareImpl.java` | `config/` | AuditorAware 구현 |
| `ProductEventListener.java` | `config/` | Document Lifecycle 이벤트 |
| `OrderStatusConverter.java` | `converter/` | Enum Converter |
| `MoneyConverter.java` | `converter/` | Value Object Converter |

### 실습 문제

#### Level 1: Query Method (⭐)

**문제**: `Product` 엔티티에 대한 `ProductRepository`를 작성하고 다음 Query Method를 구현하세요.

1. 이름으로 조회: `findByName(String name)`
2. 가격 범위 조회: `findByPriceBetween(BigDecimal min, BigDecimal max)`
3. 카테고리별 조회 (정렬): `findByCategoryOrderByPriceAsc(String category)`
4. 재고 있는 상품: `findByStockGreaterThan(int stock)`
5. Top 3 최신 상품: `findTop3ByOrderByCreatedAtDesc()`

<details>
<summary>정답 보기</summary>

```java
public interface ProductRepository extends MongoRepository<Product, String> {

    List<Product> findByName(String name);

    List<Product> findByPriceBetween(BigDecimal min, BigDecimal max);

    List<Product> findByCategoryOrderByPriceAsc(String category);

    List<Product> findByStockGreaterThan(int stock);

    List<Product> findTop3ByOrderByCreatedAtDesc();
}
```
</details>

---

#### Level 2: @Query와 MongoTemplate (⭐⭐)

**문제 1**: `OrderRepository`에 다음 @Query 메서드를 작성하세요.

- 특정 도시의 특정 상태 주문 조회
- 날짜 범위와 최소 금액 조건

<details>
<summary>정답 보기</summary>

```java
public interface OrderRepository extends MongoRepository<Order, String> {

    @Query("{ 'customer.city': ?0, 'status': ?1 }")
    List<Order> findByCityAndStatus(String city, String status);

    @Query("{ 'orderDate': { $gte: ?0, $lte: ?1 }, 'totalAmount': { $gte: ?2 } }")
    List<Order> findByDateRangeAndMinAmount(
        LocalDateTime from,
        LocalDateTime to,
        BigDecimal minAmount
    );
}
```
</details>

**문제 2**: `MongoTemplate`을 사용하여 동적 검색 기능을 구현하세요.

조건: name(포함 검색), minPrice, maxPrice, category (모두 선택적)

<details>
<summary>정답 보기</summary>

```java
@Service
@RequiredArgsConstructor
public class ProductSearchService {

    private final MongoTemplate mongoTemplate;

    public List<Product> searchProducts(String name, BigDecimal minPrice,
                                        BigDecimal maxPrice, String category) {
        List<Criteria> conditions = new ArrayList<>();

        if (name != null && !name.isEmpty()) {
            conditions.add(Criteria.where("name").regex(name, "i"));
        }

        if (minPrice != null) {
            conditions.add(Criteria.where("price").gte(minPrice));
        }

        if (maxPrice != null) {
            conditions.add(Criteria.where("price").lte(maxPrice));
        }

        if (category != null && !category.isEmpty()) {
            conditions.add(Criteria.where("category").is(category));
        }

        Criteria criteria = conditions.isEmpty()
            ? new Criteria()
            : new Criteria().andOperator(conditions.toArray(new Criteria[0]));

        Query query = new Query(criteria)
            .with(Sort.by(Sort.Direction.ASC, "price"));

        return mongoTemplate.find(query, Product.class);
    }
}
```
</details>

---

#### Level 3: Auditing + Lifecycle (⭐⭐⭐)

**문제**: 다음 요구사항을 만족하는 `Article` 엔티티를 구현하세요.

1. Auditing 필드 추가 (createdAt, updatedAt, createdBy, updatedBy)
2. Lifecycle 콜백으로 slug 자동 생성 (title -> slug)
3. EventListener로 조회수(viewCount) 증가 로깅

<details>
<summary>정답 보기</summary>

```java
// Article.java
@Data
@Document(collection = "articles")
public class Article {

    @Id
    private String id;

    private String title;
    private String slug;  // URL-friendly title
    private String content;
    private Integer viewCount = 0;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @CreatedBy
    private String createdBy;

    @LastModifiedBy
    private String updatedBy;

    @PrePersist
    public void generateSlug() {
        if (this.slug == null && this.title != null) {
            this.slug = this.title
                .toLowerCase()
                .replaceAll("\\s+", "-")
                .replaceAll("[^a-z0-9-]", "");
        }
    }
}

// ArticleEventListener.java
@Component
public class ArticleEventListener extends AbstractMongoEventListener<Article> {

    private static final Logger log = LoggerFactory.getLogger(ArticleEventListener.class);

    @Override
    public void onAfterSave(AfterSaveEvent<Article> event) {
        Article article = event.getSource();
        log.info("Article saved: id={}, title={}", article.getId(), article.getTitle());
    }

    @Override
    public void onAfterConvert(AfterConvertEvent<Article> event) {
        Article article = event.getSource();
        log.info("Article converted: id={}, viewCount={}",
            article.getId(), article.getViewCount());
    }
}

// MongoConfig.java
@Configuration
@EnableMongoAuditing
public class MongoConfig {

    @Bean
    public AuditorAware<String> auditorProvider() {
        return () -> Optional.of("system");
    }
}
```
</details>

---

## 확인 문제

### 개념 확인

1. Query Method `findByNameAndAgeGreaterThan(String name, int age)`는 어떤 MongoDB 쿼리로 변환되나요?

2. `MongoRepository`와 `MongoTemplate`의 주요 차이점 3가지를 설명하세요.

3. `@CreatedDate`와 `@PrePersist`의 차이점은 무엇인가요?

4. Criteria API에서 OR 조건을 만들려면 어떤 메서드를 사용해야 하나요?

5. Custom Converter는 언제 사용해야 하나요?

<details>
<summary>정답 확인</summary>

1. `{ "name": "...", "age": { $gt: ... } }`

2.
   - Repository: 높은 추상화, 선언적 쿼리, 메서드 이름으로 자동 생성
   - Template: 낮은 추상화, 명령적 쿼리, 동적 쿼리 작성 용이
   - Repository: 단순 CRUD 적합 / Template: 복잡한 쿼리 적합

3.
   - `@CreatedDate`: Spring Data의 Auditing 기능, @EnableMongoAuditing 필요, 자동으로 현재 시간 설정
   - `@PrePersist`: MongoDB 자체 Lifecycle 콜백, 삽입 전 실행, 커스텀 로직 작성 가능

4. `Criteria.orOperator(Criteria... criteria)`

5.
   - MongoDB와 Java 간의 기본 타입 매핑이 부족할 때
   - Enum을 특정 형식으로 저장하고 싶을 때
   - Value Object를 Document로 변환할 때
   - 암호화/복호화 등 특수 변환 로직이 필요할 때

</details>

---

### 코드 문제

다음 mongosh 쿼리를 Spring Data MongoDB 코드로 변환하세요.

```javascript
// 1. Query Method로
db.orders.find({
    status: "completed",
    totalAmount: { $gte: 100000 }
})

// 2. @Query로
db.orders.find({
    "customer.city": "서울",
    orderDate: { $gte: ISODate("2024-01-01") }
})

// 3. MongoTemplate로
db.orders.updateMany(
    { status: "pending", createdAt: { $lt: ISODate("2024-01-01") } },
    { $set: { status: "cancelled" } }
)
```

<details>
<summary>정답 확인</summary>

```java
// 1. Query Method
public interface OrderRepository extends MongoRepository<Order, String> {
    List<Order> findByStatusAndTotalAmountGreaterThanEqual(
        String status,
        BigDecimal totalAmount
    );
}

// 2. @Query
public interface OrderRepository extends MongoRepository<Order, String> {
    @Query("{ 'customer.city': ?0, 'orderDate': { $gte: ?1 } }")
    List<Order> findByCityAndOrderDateAfter(String city, LocalDateTime date);
}

// 3. MongoTemplate
@Service
@RequiredArgsConstructor
public class OrderService {

    private final MongoTemplate mongoTemplate;

    public void cancelOldPendingOrders(LocalDateTime cutoffDate) {
        Query query = new Query(
            Criteria.where("status").is("pending")
                .and("createdAt").lt(cutoffDate)
        );
        Update update = new Update().set("status", "cancelled");
        mongoTemplate.updateMulti(query, update, Order.class);
    }
}
```
</details>

---

## 다음 단계

이제 Spring Data MongoDB의 고급 기능을 마스터했습니다. 다음 챕터에서는 **트랜잭션과 Write Concern**을 학습하여 데이터 일관성을 보장하는 방법을 익힙니다.

→ [Chapter 09: 트랜잭션과 Write Concern](../09-transactions/README.md)

**다음 챕터 미리보기**
- Multi-Document Transaction: 여러 문서를 원자적으로 수정
- Write Concern: 쓰기 확인 수준 제어
- Read Concern: 읽기 일관성 수준 제어
- Spring의 @Transactional with MongoDB
- Replica Set 환경에서의 트랜잭션

---

## Spring 관련 참고

### 주요 어노테이션

| 어노테이션 | 용도 | 적용 대상 |
|----------|------|----------|
| `@Document` | MongoDB 컬렉션 매핑 | 클래스 |
| `@Id` | Primary Key | 필드 |
| `@Field` | 필드명 커스터마이징 | 필드 |
| `@DBRef` | Reference 관계 | 필드 |
| `@Indexed` | 인덱스 생성 | 필드 |
| `@CompoundIndex` | 복합 인덱스 | 클래스 |
| `@Query` | JSON 쿼리 작성 | 메서드 |
| `@CreatedDate` | 생성 시간 자동 기록 | 필드 |
| `@LastModifiedDate` | 수정 시간 자동 기록 | 필드 |
| `@CreatedBy` | 생성자 자동 기록 | 필드 |
| `@LastModifiedBy` | 수정자 자동 기록 | 필드 |
| `@PrePersist` | 삽입 전 콜백 | 메서드 |
| `@PreUpdate` | 수정 전 콜백 | 메서드 |
| `@WritingConverter` | Write Converter 지정 | 클래스 |
| `@ReadingConverter` | Read Converter 지정 | 클래스 |

### MongoRepository 계층 구조

```mermaid
graph BT
    A[MongoRepository] --> B[PagingAndSortingRepository]
    B --> C[CrudRepository]
    C --> D[Repository]

    A -.-> E[QueryByExampleExecutor]

    style A fill:#fce4ec
    style B fill:#e1f5fe
    style C fill:#e8f5e9
    style D fill:#fff3e0
    style E fill:#f3e5f5
```

---

## 참고 자료

- [Spring Data MongoDB Reference](https://docs.spring.io/spring-data/mongodb/reference/)
- [Query Methods](https://docs.spring.io/spring-data/mongodb/reference/mongodb/repositories/query-methods.html)
- [MongoTemplate API](https://docs.spring.io/spring-data/mongodb/docs/current/api/org/springframework/data/mongodb/core/MongoTemplate.html)
- [Auditing](https://docs.spring.io/spring-data/mongodb/reference/auditing.html)
- [Custom Conversions](https://docs.spring.io/spring-data/mongodb/reference/mongodb/mapping/custom-conversions.html)
