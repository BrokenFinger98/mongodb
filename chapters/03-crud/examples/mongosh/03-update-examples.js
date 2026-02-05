/**
 * 03-update-examples.js
 *
 * 주제: Update 작업 (updateOne, updateMany, replaceOne)
 * 학습 목표:
 * - updateOne()으로 단일 문서 업데이트
 * - updateMany()로 여러 문서 업데이트
 * - replaceOne()으로 전체 문서 교체
 * - Update 연산자 마스터: $set, $inc, $mul, $unset, $rename
 * - 배열 Update 연산자: $push, $pull, $addToSet, $pop
 * - 고급 연산자: $currentDate, $min, $max
 *
 * RDB 비교:
 * - updateOne() ≈ UPDATE table SET ... WHERE ... LIMIT 1
 * - updateMany() ≈ UPDATE table SET ... WHERE ...
 * - replaceOne() ≈ UPDATE table SET all_columns WHERE ...
 */

// ========================================
// 설정: 샘플 데이터 존재 확인
// ========================================

use learning;

if (db.products.countDocuments() === 0) {
    print("경고: 샘플 데이터가 없습니다. 먼저 01-insert-examples.js를 실행하세요.");
    quit();
}

print("\n=== Update 예제 시작 ===\n");

// ========================================
// 예제 1: updateOne() - 단일 문서
// ========================================

print("--- 예제 1: updateOne() with $set ---");

// $set: 필드 값 설정 (필드가 없으면 생성)
const updateResult1 = db.products.updateOne(
    { name: "Laptop" },           // 필터
    { $set: { price: 1400000 } }  // 업데이트
);

print("일치: " + updateResult1.matchedCount);
print("수정: " + updateResult1.modifiedCount);

// 업데이트 확인
const updatedLaptop = db.products.findOne({ name: "Laptop" });
print("업데이트된 가격: " + updatedLaptop.price);

// RDB 비교:
// UPDATE products SET price = 1400000 WHERE name = 'Laptop' LIMIT 1;

// ========================================
// 예제 2: $set 여러 필드
// ========================================

print("\n--- 예제 2: $set 여러 필드 ---");

// 한 번에 여러 필드 업데이트
db.products.updateOne(
    { name: "Mouse" },
    {
        $set: {
            price: 27000,
            stock: 45,
            updatedAt: new Date(),
            discount: 10  // 새로운 필드
        }
    }
);

print("Mouse 업데이트됨:");
printjson(db.products.findOne({ name: "Mouse" }));

// RDB 비교:
// UPDATE products
// SET price = 27000, stock = 45, updated_at = NOW(), discount = 10
// WHERE name = 'Mouse';

// ========================================
// 예제 3: updateMany() - 여러 문서
// ========================================

print("\n--- 예제 3: updateMany() ---");

// 모든 전자제품 업데이트
const updateResult3 = db.products.updateMany(
    { category: "Electronics" },
    {
        $set: {
            taxRate: 0.1,
            updatedAt: new Date()
        }
    }
);

print("일치: " + updateResult3.matchedCount);
print("수정: " + updateResult3.modifiedCount);

// 확인
print("taxRate가 있는 전자제품:");
db.products.find({ category: "Electronics" }, { name: 1, taxRate: 1 })
    .forEach(function(p) {
        print("  - " + p.name + ": " + (p.taxRate * 100) + "%");
    });

// RDB 비교:
// UPDATE products SET tax_rate = 0.1 WHERE category = 'Electronics';

// ========================================
// 예제 4: $inc - 증가/감소
// ========================================

print("\n--- 예제 4: $inc 연산자 ---");

// 재고를 3 감소 (stock -= 3)
db.products.updateOne(
    { name: "Laptop" },
    { $inc: { stock: -3 } }
);

// 조회수 증가
db.products.updateOne(
    { name: "Laptop" },
    { $inc: { viewCount: 1 } }  // 필드가 없으면 생성, 0에서 시작
);

const laptop = db.products.findOne({ name: "Laptop" });
print("Laptop 재고: " + laptop.stock);
print("Laptop 조회수: " + laptop.viewCount);

// 여러 제품 구매 시뮬레이션
print("\n5개의 주문 시뮬레이션...");
for (let i = 0; i < 5; i++) {
    db.products.updateOne(
        { name: "Mouse" },
        { $inc: { stock: -1, soldCount: 1 } }
    );
}

const mouse = db.products.findOne({ name: "Mouse" });
print("Mouse 재고: " + mouse.stock);
print("Mouse 판매: " + mouse.soldCount);

// RDB 비교:
// UPDATE products SET stock = stock - 3 WHERE name = 'Laptop';
// UPDATE products SET view_count = view_count + 1 WHERE name = 'Laptop';

// ========================================
// 예제 5: $mul - 곱하기
// ========================================

print("\n--- 예제 5: $mul 연산자 ---");

// 모든 가구에 10% 가격 인상 적용 (price *= 1.1)
db.products.updateMany(
    { category: "Furniture" },
    { $mul: { price: 1.1 } }
);

print("10% 인상 후 가구 가격:");
db.products.find({ category: "Furniture" }, { name: 1, price: 1 })
    .forEach(function(p) {
        print("  - " + p.name + ": " + Math.round(p.price) + "원");
    });

// RDB 비교:
// UPDATE products SET price = price * 1.1 WHERE category = 'Furniture';

// ========================================
// 예제 6: $unset - 필드 제거
// ========================================

print("\n--- 예제 6: $unset 연산자 ---");

// Mouse에서 discount 필드 제거
db.products.updateOne(
    { name: "Mouse" },
    { $unset: { discount: "" } }  // 값은 상관없음
);

print("discount 제거 후 Mouse:");
const mouseAfterUnset = db.products.findOne({ name: "Mouse" });
print("discount 필드 존재: " + ("discount" in mouseAfterUnset));

// RDB 비교:
// ALTER TABLE products DROP COLUMN discount; (스키마 변경)
// 또는 UPDATE products SET discount = NULL; (하지만 필드는 여전히 존재)

// ========================================
// 예제 7: $rename - 필드 이름 변경
// ========================================

print("\n--- 예제 7: $rename 연산자 ---");

// viewCount 필드가 없는 제품에 추가
db.products.updateMany(
    { viewCount: { $exists: false } },
    { $set: { views: 0 } }
);

// views를 viewCount로 이름 변경
db.products.updateMany(
    {},
    { $rename: { "views": "viewCount" } }
);

print("필드 이름이 성공적으로 변경되었습니다");

// RDB 비교:
// ALTER TABLE products RENAME COLUMN views TO view_count;

// ========================================
// 예제 8: $min과 $max
// ========================================

print("\n--- 예제 8: $min과 $max 연산자 ---");

// $min: 새 값이 현재 값보다 작을 때만 업데이트
db.products.updateOne(
    { name: "Laptop" },
    { $min: { lowestPrice: 1400000 } }
);

db.products.updateOne(
    { name: "Laptop" },
    { $min: { lowestPrice: 1350000 } }  // 이것은 업데이트됨 (더 작음)
);

// $max: 새 값이 현재 값보다 클 때만 업데이트
db.products.updateOne(
    { name: "Laptop" },
    { $max: { highestPrice: 1500000 } }
);

const laptopPrices = db.products.findOne(
    { name: "Laptop" },
    { lowestPrice: 1, highestPrice: 1, _id: 0 }
);
print("Laptop 가격 추적:");
printjson(laptopPrices);

// 사용 사례: 조건부 로직 없이 최소/최대 추적

// ========================================
// 예제 9: $currentDate
// ========================================

print("\n--- 예제 9: $currentDate 연산자 ---");

// lastModified를 현재 타임스탬프로 설정
db.products.updateOne(
    { name: "Monitor" },
    { $currentDate: { lastModified: true } }
);

// 특정 타입으로 설정
db.products.updateOne(
    { name: "Monitor" },
    {
        $currentDate: {
            lastModified: { $type: "timestamp" },
            lastModifiedDate: { $type: "date" }
        }
    }
);

const monitor = db.products.findOne({ name: "Monitor" });
print("Monitor lastModified: " + monitor.lastModified);

// RDB 비교:
// UPDATE products SET last_modified = NOW() WHERE name = 'Monitor';

// ========================================
// 예제 10: $push - 배열에 추가
// ========================================

print("\n--- 예제 10: $push 연산자 ---");

// 배열에 단일 태그 추가
db.products.updateOne(
    { name: "Laptop" },
    { $push: { tags: "bestseller" } }
);

// $each로 여러 태그 추가
db.products.updateOne(
    { name: "Laptop" },
    { $push: { tags: { $each: ["premium", "recommended"] } } }
);

const laptopTags = db.products.findOne({ name: "Laptop" }, { tags: 1 });
print("Laptop 태그: " + laptopTags.tags.join(", "));

// 제품에 리뷰 추가
db.products.updateOne(
    { name: "Mouse" },
    {
        $push: {
            reviews: {
                user: "김철수",
                rating: 5,
                comment: "가성비 좋아요!",
                date: new Date()
            }
        }
    }
);

print("\nMouse 리뷰:");
const mouseReviews = db.products.findOne({ name: "Mouse" }, { reviews: 1 });
if (mouseReviews.reviews) {
    mouseReviews.reviews.forEach(function(review) {
        print("  - " + review.user + ": " + review.rating + "⭐ - " + review.comment);
    });
}

// RDB 비교: FK가 있는 별도 reviews 테이블 필요
// INSERT INTO reviews (product_id, user, rating, comment) VALUES (...);

// ========================================
// 예제 11: $pull - 배열에서 제거
// ========================================

print("\n--- 예제 11: $pull 연산자 ---");

// 특정 태그 제거
db.products.updateOne(
    { name: "Laptop" },
    { $pull: { tags: "portable" } }
);

print("pull 후 Laptop 태그:");
const laptopAfterPull = db.products.findOne({ name: "Laptop" }, { tags: 1 });
print("  " + laptopAfterPull.tags.join(", "));

// 조건과 일치하는 모든 태그 제거
db.products.updateOne(
    { name: "Laptop" },
    { $pull: { tags: { $in: ["computer", "portable"] } } }
);

// RDB 비교: DELETE FROM product_tags WHERE tag IN ('computer', 'portable');

// ========================================
// 예제 12: $addToSet - 고유하게 배열에 추가
// ========================================

print("\n--- 예제 12: $addToSet 연산자 ---");

// 아직 존재하지 않으면 태그 추가
db.products.updateOne(
    { name: "Keyboard" },
    { $addToSet: { tags: "wireless" } }
);

// 다시 추가 시도 (중복되지 않음)
db.products.updateOne(
    { name: "Keyboard" },
    { $addToSet: { tags: "wireless" } }
);

// 여러 고유 값 추가
db.products.updateOne(
    { name: "Keyboard" },
    { $addToSet: { tags: { $each: ["wireless", "ergonomic", "RGB"] } } }
);

const keyboardTags = db.products.findOne({ name: "Keyboard" }, { tags: 1 });
print("Keyboard 태그 (중복 없음): " + keyboardTags.tags.join(", "));

// $push vs $addToSet
// $push: 항상 추가 (중복 허용)
// $addToSet: 존재하지 않으면 추가 (고유성 보장)

// ========================================
// 예제 13: $pop - 배열에서 첫 번째/마지막 제거
// ========================================

print("\n--- 예제 13: $pop 연산자 ---");

// 먼저 태그 추가
db.products.updateOne(
    { name: "Monitor" },
    { $push: { tags: { $each: ["display", "4K", "HDR", "curved"] } } }
);

print("pop 전 Monitor 태그:");
let monitorTags = db.products.findOne({ name: "Monitor" }, { tags: 1 });
print("  " + monitorTags.tags.join(", "));

// 마지막 요소 제거 ($pop: 1)
db.products.updateOne(
    { name: "Monitor" },
    { $pop: { tags: 1 } }
);

print("마지막 태그 제거 후:");
monitorTags = db.products.findOne({ name: "Monitor" }, { tags: 1 });
print("  " + monitorTags.tags.join(", "));

// 첫 번째 요소 제거 ($pop: -1)
db.products.updateOne(
    { name: "Monitor" },
    { $pop: { tags: -1 } }
);

print("첫 번째 태그 제거 후:");
monitorTags = db.products.findOne({ name: "Monitor" }, { tags: 1 });
print("  " + monitorTags.tags.join(", "));

// ========================================
// 예제 14: replaceOne() - 전체 문서 교체
// ========================================

print("\n--- 예제 14: replaceOne() ---");

// 현재 문서 _id 가져오기
const deskId = db.products.findOne({ name: "Desk" })._id;

// 전체 문서 교체 (_id는 유지)
db.products.replaceOne(
    { _id: deskId },
    {
        name: "Standing Desk",
        price: 450000,
        category: "Furniture",
        stock: 8,
        features: ["height-adjustable", "electric", "memory-preset"],
        createdAt: new Date()
    }
);

print("교체된 문서:");
printjson(db.products.findOne({ _id: deskId }));

// 경고: _id를 제외한 모든 이전 필드가 사라집니다!
// 주의: tags, dimensions, updatedAt 등이 제거됨

// RDB 비교:
// UPDATE products SET
//   name='Standing Desk', price=450000, category='Furniture',
//   stock=8, features='...'  -- 모든 컬럼을 지정해야 함
// WHERE id = <desk_id>;

// ========================================
// 예제 15: Upsert - 업데이트 또는 삽입
// ========================================

print("\n--- 예제 15: Upsert 옵션 ---");

// upsert: true - 찾지 못하면 삽입, 찾으면 업데이트
const upsertResult = db.products.updateOne(
    { name: "Webcam" },  // 존재하지 않음
    {
        $set: {
            price: 120000,
            category: "Electronics",
            stock: 20,
            createdAt: new Date()
        }
    },
    { upsert: true }  // 찾지 못하면 생성
);

print("Upsert됨: " + upsertResult.upsertedCount);
print("Upsert ID: " + upsertResult.upsertedId);

// 다시 시도 (이번에는 업데이트됨)
const upsertResult2 = db.products.updateOne(
    { name: "Webcam" },
    { $set: { stock: 25 } },
    { upsert: true }
);

print("일치: " + upsertResult2.matchedCount);
print("수정: " + upsertResult2.modifiedCount);

// RDB 비교:
// INSERT INTO products (...) VALUES (...)
// ON DUPLICATE KEY UPDATE ...  (MySQL)
// ON CONFLICT (...) DO UPDATE  (PostgreSQL)

// ========================================
// 예제 16: 복합 업데이트 - 여러 연산자
// ========================================

print("\n--- 예제 16: 여러 연산자 ---");

// 하나의 업데이트에서 여러 연산자 사용
db.products.updateOne(
    { name: "Laptop" },
    {
        $set: { category: "Computers", featured: true },
        $inc: { viewCount: 10 },
        $push: { tags: "hot-deal" },
        $currentDate: { lastModified: true },
        $max: { peakPrice: 1500000 }
    }
);

print("복합 업데이트 후 Laptop:");
printjson(db.products.findOne({ name: "Laptop" }));

// 여러 업데이트 연산자를 결합할 수 있습니다!
// 하지만 하나의 업데이트에서 같은 연산자를 두 번 사용할 수 없습니다

// ========================================
// 예제 17: 주문 상태 업데이트
// ========================================

print("\n--- 예제 17: 실제 예시 - 주문 상태 ---");

// 대기 중인 주문을 찾아 처리 중으로 업데이트
const pendingOrder = db.orders.findOne({ status: "pending" });
if (pendingOrder) {
    db.orders.updateOne(
        { _id: pendingOrder._id },
        {
            $set: {
                status: "processing",
                processedAt: new Date()
            },
            $push: {
                statusHistory: {
                    status: "processing",
                    timestamp: new Date(),
                    note: "주문이 처리 중입니다"
                }
            }
        }
    );

    print("주문 " + pendingOrder.orderNumber + "이(가) 처리 중으로 업데이트되었습니다");
}

// 주문 완료
if (pendingOrder) {
    db.orders.updateOne(
        { _id: pendingOrder._id },
        {
            $set: {
                status: "completed",
                completedAt: new Date()
            },
            $push: {
                statusHistory: {
                    status: "completed",
                    timestamp: new Date(),
                    note: "주문이 성공적으로 배송되었습니다"
                }
            }
        }
    );

    print("주문 " + pendingOrder.orderNumber + "이(가) 완료되었습니다");
    print("상태 이력:");
    const order = db.orders.findOne({ _id: pendingOrder._id });
    if (order.statusHistory) {
        order.statusHistory.forEach(function(h) {
            print("  - " + h.status + " at " + h.timestamp);
        });
    }
}

// ========================================
// 검증
// ========================================

print("\n=== 업데이트 요약 ===");
print("총 제품 수: " + db.products.countDocuments());
print("리뷰가 있는 제품: " + db.products.countDocuments({ reviews: { $exists: true } }));
print("추천 제품: " + db.products.countDocuments({ featured: true }));

print("\n=== Update 예제 완료 ===\n");

// ========================================
// 핵심 요약
// ========================================

/*
Update 연산자 요약:

필드 연산자:
- $set: 필드 값 설정 (없으면 생성)
- $unset: 문서에서 필드 제거
- $inc: 숫자 값 증가/감소
- $mul: 숫자 값 곱하기
- $min: 새 값이 더 작을 때만 업데이트
- $max: 새 값이 더 클 때만 업데이트
- $rename: 필드 이름 변경
- $currentDate: 현재 날짜/타임스탬프로 설정

배열 연산자:
- $push: 배열에 요소 추가 (중복 허용)
- $pull: 배열에서 일치하는 모든 요소 제거
- $addToSet: 존재하지 않으면 요소 추가 (고유)
- $pop: 첫 번째(-1) 또는 마지막(1) 요소 제거
- $: 위치 연산자 (일치하는 배열 요소용)

Update 메서드:
- updateOne(): 첫 번째 일치 문서 업데이트
- updateMany(): 일치하는 모든 문서 업데이트
- replaceOne(): 전체 문서 교체 (_id 유지)
- 옵션: { upsert: true } - 찾지 못하면 삽입

RDB vs MongoDB Update:
┌─────────────────────┬──────────────────────┬───────────────────────┐
│ 작업                │ RDB                  │ MongoDB               │
├─────────────────────┼──────────────────────┼───────────────────────┤
│ 하나 업데이트       │ UPDATE ... LIMIT 1   │ updateOne()           │
│ 여러 개 업데이트    │ UPDATE ...           │ updateMany()          │
│ 필드 설정           │ SET col = val        │ {$set: {field: val}}  │
│ 증가                │ SET col = col + 1    │ {$inc: {field: 1}}    │
│ 곱하기              │ SET col = col * 1.1  │ {$mul: {field: 1.1}}  │
│ 필드 제거           │ SET col = NULL       │ {$unset: {field: ""}} │
│ 현재 타임스탬프     │ SET col = NOW()      │ {$currentDate: ...}   │
│ 배열 추가           │ 별도 테이블+FK       │ {$push: {arr: val}}   │
│ 배열 제거           │ DELETE FROM ...      │ {$pull: {arr: val}}   │
│ 모든 컬럼 교체      │ UPDATE SET all cols  │ replaceOne()          │
│ Upsert              │ ON DUPLICATE KEY...  │ {upsert: true}        │
└─────────────────────┴──────────────────────┴───────────────────────┘

모범 사례:
1. 특정 필드 업데이트에는 $set 사용 (replaceOne 아님)
2. 카운터에는 $inc 사용 (원자적 연산)
3. 고유 배열에는 $addToSet 사용
4. 순서가 있는 배열에는 $push 사용 (로그, 이력)
5. 단일 문서 업데이트에는 updateOne 사용
6. 대량 업데이트에는 updateMany 사용 (주의!)
7. 항상 matchedCount와 modifiedCount 확인
8. "생성 또는 업데이트" 패턴에는 upsert 사용
*/
