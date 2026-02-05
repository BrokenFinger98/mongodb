/**
 * 02-find-examples.js
 *
 * 주제: Read 작업 (find, findOne, cursor)
 * 학습 목표:
 * - find()와 findOne()으로 문서 조회
 * - 커서 개념과 반복 이해
 * - 커서 메서드 사용: limit(), skip(), sort()
 * - 중첩 문서와 배열 쿼리
 * - 기본 쿼리 연산자 ($eq, $gt, $lt, $gte, $lte)
 *
 * RDB 비교:
 * - find() ≈ SELECT * FROM table WHERE ...
 * - findOne() ≈ SELECT * FROM table WHERE ... LIMIT 1
 * - cursor methods ≈ LIMIT, OFFSET, ORDER BY
 */

// ========================================
// 설정: 샘플 데이터 존재 확인
// ========================================

use learning;

// 컬렉션이 비어있으면 01-insert-examples.js를 먼저 실행하세요
if (db.products.countDocuments() === 0) {
    print("경고: 샘플 데이터가 없습니다. 먼저 01-insert-examples.js를 실행하세요.");
    quit();
}

print("\n=== Find 예제 시작 ===\n");

// ========================================
// 예제 1: findOne() - 단일 문서
// ========================================

print("--- 예제 1: findOne() ---");

// 필터와 일치하는 하나의 문서 찾기
const laptop = db.products.findOne({ name: "Laptop" });
print("찾은 제품:");
printjson(laptop);

// findOne은 일치하는 것이 없으면 null 반환
const notFound = db.products.findOne({ name: "NonExistent" });
print("찾지 못한 결과: " + notFound);

// RDB 비교:
// SELECT * FROM products WHERE name = 'Laptop' LIMIT 1;

// ========================================
// 예제 2: find() - 여러 문서
// ========================================

print("\n--- 예제 2: find() 모든 문서 ---");

// 필터 없는 find()는 모든 문서 반환
// 실제 문서가 아닌 커서를 반환합니다
const allProducts = db.products.find();
print("총 제품 수: " + allProducts.count());

// 커서를 통한 반복
print("제품 이름들:");
db.products.find().forEach(function(product) {
    print("  - " + product.name + " (" + product.category + ")");
});

// RDB 비교:
// SELECT * FROM products;

// ========================================
// 예제 3: find() - 필터 사용
// ========================================

print("\n--- 예제 3: find() 필터 사용 ---");

// 모든 전자제품 찾기
const electronics = db.products.find({ category: "Electronics" });
print("전자제품:");
electronics.forEach(function(product) {
    print("  - " + product.name + ": " + product.price + "원");
});

// 여러 조건 (암시적 AND)
const affordableElectronics = db.products.find({
    category: "Electronics",
    price: { $lt: 100000 }
});
print("\n저렴한 전자제품 (< 100,000원):");
affordableElectronics.forEach(function(product) {
    print("  - " + product.name + ": " + product.price + "원");
});

// RDB 비교:
// SELECT * FROM products
// WHERE category = 'Electronics' AND price < 100000;

// ========================================
// 예제 4: 비교 연산자
// ========================================

print("\n--- 예제 4: 비교 연산자 ---");

// $eq (같음) - 보통 암시적으로 사용
print("가격이 정확히 80000원:");
printjson(db.products.findOne({ price: { $eq: 80000 } }));

// $gt (초과)
print("\n100,000원 초과 제품:");
db.products.find({ price: { $gt: 100000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// $gte (이상)
print("\n300,000원 이상 제품:");
db.products.find({ price: { $gte: 300000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// $lt (미만)
print("\n50,000원 미만 제품:");
db.products.find({ price: { $lt: 50000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// $lte (이하)
print("\n100,000원 이하 제품:");
db.products.find({ price: { $lte: 100000 } }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// 범위 쿼리 (사이값)
print("\n50,000원과 500,000원 사이의 제품:");
db.products.find({
    price: { $gte: 50000, $lte: 500000 }
}).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// RDB 비교:
// SELECT * FROM products WHERE price > 100000;
// SELECT * FROM products WHERE price BETWEEN 50000 AND 500000;

// ========================================
// 예제 5: 커서 메서드
// ========================================

print("\n--- 예제 5: 커서 메서드 ---");

// limit() - 결과 개수 제한
print("상위 3개 제품:");
db.products.find().limit(3).forEach(function(p) {
    print("  - " + p.name);
});

// sort() - 결과 정렬 (1 = 오름차순, -1 = 내림차순)
print("\n가격 오름차순 정렬:");
db.products.find().sort({ price: 1 }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

print("\n가격 내림차순 정렬:");
db.products.find().sort({ price: -1 }).forEach(function(p) {
    print("  - " + p.name + ": " + p.price + "원");
});

// skip() - 처음 N개 문서 건너뛰기 (페이지네이션)
print("\n처음 2개 제품 건너뛰기:");
db.products.find().skip(2).limit(3).forEach(function(p) {
    print("  - " + p.name);
});

// 페이지네이션을 위한 메서드 체이닝
print("\n2페이지 (페이지당 3개 항목):");
const page = 2;
const pageSize = 3;
db.products.find()
    .sort({ price: 1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .forEach(function(p) {
        print("  - " + p.name + ": " + p.price + "원");
    });

// RDB 비교:
// SELECT * FROM products ORDER BY price ASC LIMIT 3;
// SELECT * FROM products ORDER BY price DESC LIMIT 3 OFFSET 3;

// ========================================
// 예제 6: 중첩 문서 쿼리
// ========================================

print("\n--- 예제 6: 중첩 문서 ---");

// 점 표기법을 사용하여 중첩 필드 쿼리
print("Intel CPU가 있는 제품:");
db.products.find({ "specs.cpu": "Intel i7" }).forEach(function(p) {
    print("  - " + p.name);
    print("    CPU: " + p.specs.cpu);
    print("    RAM: " + p.specs.ram);
});

// 중첩된 고객 이름으로 주문 쿼리
print("\n홍길동의 주문:");
db.orders.find({ "customer.name": "홍길동" }).forEach(function(order) {
    print("  - 주문: " + order.orderNumber);
    print("    금액: " + order.totalAmount + "원");
});

// 중첩된 주소 쿼리
print("\n서울로 배송되는 주문:");
db.orders.find({ "customer.address.city": "서울" }).forEach(function(order) {
    print("  - 주문: " + order.orderNumber + " (고객: " + order.customer.name + ")");
});

// RDB 비교: JOIN 필요
// SELECT o.* FROM orders o
// JOIN customers c ON o.customer_id = c.id
// WHERE c.name = '홍길동';

// ========================================
// 예제 7: 배열 쿼리
// ========================================

print("\n--- 예제 7: 배열 쿼리 ---");

// 배열에 값이 포함된 문서 찾기
print("'accessories' 태그가 있는 제품:");
db.products.find({ tags: "accessories" }).forEach(function(p) {
    print("  - " + p.name + " (태그: " + p.tags.join(", ") + ")");
});

// 배열 요소 개수 쿼리
print("\n2개의 항목이 있는 주문:");
db.orders.find({ items: { $size: 2 } }).forEach(function(order) {
    print("  - 주문: " + order.orderNumber + " (" + order.items.length + "개 항목)");
});

// 중첩 배열 필드 쿼리
print("\nMouse가 포함된 주문:");
db.orders.find({ "items.name": "Mouse" }).forEach(function(order) {
    print("  - 주문: " + order.orderNumber);
    order.items.forEach(function(item) {
        if (item.name === "Mouse") {
            print("    Mouse 수량: " + item.quantity);
        }
    });
});

// RDB 비교: order_items 테이블에 JOIN 필요
// SELECT DISTINCT o.* FROM orders o
// JOIN order_items oi ON o.id = oi.order_id
// WHERE oi.product_name = 'Mouse';

// ========================================
// 예제 8: 프로젝션 - 특정 필드 선택
// ========================================

print("\n--- 예제 8: 프로젝션 ---");

// 특정 필드만 포함 (1 = 포함, 0 = 제외)
print("제품 이름과 가격만:");
db.products.find({}, { name: 1, price: 1, _id: 0 }).forEach(function(p) {
    printjson(p);
});

// 특정 필드 제외
print("\n태그 없는 제품:");
db.products.find({}, { tags: 0 }).limit(2).forEach(function(p) {
    printjson(p);
});

// 중첩 필드에 대한 프로젝션
print("\n고객 이름만 포함한 주문:");
db.orders.find(
    { status: "completed" },
    { orderNumber: 1, "customer.name": 1, totalAmount: 1, _id: 0 }
).forEach(function(order) {
    printjson(order);
});

// RDB 비교:
// SELECT name, price FROM products;
// SELECT order_number, customer_name, total_amount FROM orders;

// ========================================
// 예제 9: Count와 Distinct
// ========================================

print("\n--- 예제 9: Count와 Distinct ---");

// 문서 개수
const totalProducts = db.products.countDocuments();
const electronicsCount = db.products.countDocuments({ category: "Electronics" });
print("총 제품 수: " + totalProducts);
print("전자제품 수: " + electronicsCount);

// 고유한 값
const categories = db.products.distinct("category");
print("\n카테고리: " + categories.join(", "));

const cities = db.users.distinct("city");
print("도시: " + cities.join(", "));

// RDB 비교:
// SELECT COUNT(*) FROM products;
// SELECT COUNT(*) FROM products WHERE category = 'Electronics';
// SELECT DISTINCT category FROM products;

// ========================================
// 예제 10: exists와 null
// ========================================

print("\n--- 예제 10: 필드 존재 여부 ---");

// 필드가 존재하는 문서 찾기
print("specs 필드가 있는 제품:");
db.products.find({ specs: { $exists: true } }).forEach(function(p) {
    print("  - " + p.name);
});

print("\nspecs 필드가 없는 제품:");
db.products.find({ specs: { $exists: false } }).forEach(function(p) {
    print("  - " + p.name);
});

// 필드가 null인 문서 찾기
db.products.insertOne({ name: "Pending Product", price: null, stock: 0 });
print("\nprice가 null인 제품:");
db.products.find({ price: null }).forEach(function(p) {
    print("  - " + p.name);
});

// 정리
db.products.deleteOne({ name: "Pending Product" });

// RDB 비교:
// SELECT * FROM products WHERE specs IS NOT NULL;
// SELECT * FROM products WHERE price IS NULL;

// ========================================
// 예제 11: 고급 쿼리 - 사용자
// ========================================

print("\n--- 예제 11: 사용자 쿼리 ---");

// 서울의 활성 사용자 찾기
print("서울의 활성 사용자:");
db.users.find({ city: "서울", isActive: true })
    .limit(5)
    .forEach(function(user) {
        print("  - " + user.name + " (" + user.email + ")");
    });

// 30-40세 사용자 찾기
print("\n30-40세 사용자:");
db.users.find({
    age: { $gte: 30, $lte: 40 }
}).limit(5).forEach(function(user) {
    print("  - " + user.name + " (나이: " + user.age + ", 도시: " + user.city + ")");
});

// 도시별 사용자 수
print("\n도시별 사용자 수:");
const userCities = db.users.distinct("city");
userCities.forEach(function(city) {
    const count = db.users.countDocuments({ city: city });
    print("  - " + city + ": " + count + "명");
});

// RDB 비교:
// SELECT * FROM users WHERE city = '서울' AND is_active = true LIMIT 5;
// SELECT city, COUNT(*) FROM users GROUP BY city;

// ========================================
// 검증
// ========================================

print("\n=== 통계 ===");
print("총 제품 수: " + db.products.countDocuments());
print("총 주문 수: " + db.orders.countDocuments());
print("총 사용자 수: " + db.users.countDocuments());
print("활성 사용자 수: " + db.users.countDocuments({ isActive: true }));
print("대기 중인 주문 수: " + db.orders.countDocuments({ status: "pending" }));

print("\n=== Find 예제 완료 ===\n");

// ========================================
// 핵심 요약
// ========================================

/*
1. findOne(filter) - 단일 문서 또는 null 반환
2. find(filter) - 결과를 반복하기 위한 커서 반환
3. 커서 메서드: limit(), skip(), sort() (체이닝 가능)
4. 비교 연산자: $eq, $gt, $gte, $lt, $lte
5. 점 표기법: "parent.child"로 중첩 필드 쿼리
6. 배열 쿼리: 배열 요소를 직접 매칭
7. 프로젝션: 특정 필드 선택 { field: 1 } 또는 제외 { field: 0 }
8. $exists: 필드 존재 여부 확인
9. countDocuments(), distinct() - 집계 헬퍼 함수

커서 개념:
┌─────────────────────────────────────────────────────┐
│ find() → 커서 → 배치 1 (101개 문서)                │
│                → hasNext() → 배치 2 (101개 문서)    │
│                → hasNext() → 배치 3 (나머지)        │
└─────────────────────────────────────────────────────┘

RDB vs MongoDB 쿼리:
┌──────────────────────┬─────────────────────────┬─────────────────────┐
│ 작업                 │ RDB                     │ MongoDB             │
├──────────────────────┼─────────────────────────┼─────────────────────┤
│ 전체 선택            │ SELECT *                │ find()              │
│ 하나 선택            │ SELECT * ... LIMIT 1    │ findOne()           │
│ Where 조건           │ WHERE col = val         │ find({field: val})  │
│ 비교                 │ WHERE price > 100       │ {price: {$gt: 100}} │
│ 범위                 │ WHERE age BETWEEN 20,30 │ {age: {$gte:20,$lte:30}} │
│ Order by             │ ORDER BY price DESC     │ sort({price: -1})   │
│ Limit                │ LIMIT 10                │ limit(10)           │
│ Offset               │ OFFSET 20               │ skip(20)            │
│ Count                │ COUNT(*)                │ countDocuments()    │
│ Distinct             │ DISTINCT category       │ distinct("category")│
│ 중첩 데이터          │ JOIN 필요               │ 점 표기법           │
│ NULL 확인            │ IS NULL                 │ {field: null}       │
│ 필드 존재            │ IS NOT NULL             │ {field: {$exists:true}} │
└──────────────────────┴─────────────────────────┴─────────────────────┘
*/
