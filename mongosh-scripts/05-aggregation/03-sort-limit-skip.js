/**
 * 03. $sort, $limit, and $skip
 *
 * 학습 목표:
 * - $sort: 문서 정렬 (SQL ORDER BY와 동일)
 * - $limit: 결과 개수 제한 (SQL LIMIT과 동일)
 * - $skip: 문서 건너뛰기 (SQL OFFSET과 동일)
 * - 파이프라인 순서 및 최적화
 * - 집계에서의 페이지네이션 패턴
 *
 * SQL 비교:
 * SELECT * FROM orders ORDER BY totalAmount DESC LIMIT 5 OFFSET 10
 * ->
 * db.orders.aggregate([
 *   { $sort: { totalAmount: -1 } },
 *   { $skip: 10 },
 *   { $limit: 5 }
 * ])
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 데이터 정리
db.orders.drop();
db.customers.drop();

// 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.customers.insertMany([
    { _id: "C001", name: "Alice", city: "Seoul", age: 28 },
    { _id: "C002", name: "Bob", city: "Busan", age: 35 },
    { _id: "C003", name: "Charlie", city: "Incheon", age: 42 },
    { _id: "C004", name: "David", city: "Seoul", age: 31 },
    { _id: "C005", name: "Eve", city: "Seoul", age: 26 }
]);

// 페이지네이션 예제를 위한 20개의 주문 데이터 삽입
db.orders.insertMany([
    { orderNumber: "ORD001", customerId: "C001", status: "completed", orderDate: new Date("2024-01-15"), totalAmount: 1200000 },
    { orderNumber: "ORD002", customerId: "C002", status: "completed", orderDate: new Date("2024-01-20"), totalAmount: 140000 },
    { orderNumber: "ORD003", customerId: "C001", status: "completed", orderDate: new Date("2024-02-05"), totalAmount: 350000 },
    { orderNumber: "ORD004", customerId: "C003", status: "pending", orderDate: new Date("2024-02-10"), totalAmount: 250000 },
    { orderNumber: "ORD005", customerId: "C004", status: "cancelled", orderDate: new Date("2024-02-15"), totalAmount: 1200000 },
    { orderNumber: "ORD006", customerId: "C001", status: "completed", orderDate: new Date("2024-03-01"), totalAmount: 610000 },
    { orderNumber: "ORD007", customerId: "C005", status: "completed", orderDate: new Date("2024-03-10"), totalAmount: 90000 },
    { orderNumber: "ORD008", customerId: "C002", status: "completed", orderDate: new Date("2024-03-15"), totalAmount: 700000 },
    { orderNumber: "ORD009", customerId: "C003", status: "completed", orderDate: new Date("2024-03-20"), totalAmount: 450000 },
    { orderNumber: "ORD010", customerId: "C004", status: "completed", orderDate: new Date("2024-03-25"), totalAmount: 180000 },
    { orderNumber: "ORD011", customerId: "C005", status: "pending", orderDate: new Date("2024-04-01"), totalAmount: 320000 },
    { orderNumber: "ORD012", customerId: "C001", status: "completed", orderDate: new Date("2024-04-05"), totalAmount: 890000 },
    { orderNumber: "ORD013", customerId: "C002", status: "completed", orderDate: new Date("2024-04-10"), totalAmount: 150000 },
    { orderNumber: "ORD014", customerId: "C003", status: "completed", orderDate: new Date("2024-04-15"), totalAmount: 220000 },
    { orderNumber: "ORD015", customerId: "C004", status: "cancelled", orderDate: new Date("2024-04-20"), totalAmount: 560000 },
    { orderNumber: "ORD016", customerId: "C005", status: "completed", orderDate: new Date("2024-04-25"), totalAmount: 410000 },
    { orderNumber: "ORD017", customerId: "C001", status: "completed", orderDate: new Date("2024-05-01"), totalAmount: 770000 },
    { orderNumber: "ORD018", customerId: "C002", status: "pending", orderDate: new Date("2024-05-05"), totalAmount: 290000 },
    { orderNumber: "ORD019", customerId: "C003", status: "completed", orderDate: new Date("2024-05-10"), totalAmount: 640000 },
    { orderNumber: "ORD020", customerId: "C004", status: "completed", orderDate: new Date("2024-05-15"), totalAmount: 380000 }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// Example 1: 기본 $sort (오름차순)
// ============================================================

print("\n=== Example 1: 금액 기준 정렬 (오름차순) ===");
print("SQL 동일 구문: SELECT * FROM orders ORDER BY totalAmount ASC\n");

db.orders.aggregate([
    { $sort: { totalAmount: 1 } },     // 1 = 오름차순
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    },
    { $limit: 5 }                       // 처음 5개만 표시
]).forEach(printjson);

// ============================================================
// Example 2: $sort (내림차순)
// ============================================================

print("\n=== Example 2: 금액 기준 정렬 (내림차순) ===");
print("SQL 동일 구문: SELECT * FROM orders ORDER BY totalAmount DESC\n");

db.orders.aggregate([
    { $sort: { totalAmount: -1 } },    // -1 = 내림차순
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 3: 다중 필드 정렬
// ============================================================

print("\n=== Example 3: 여러 필드로 정렬하기 ===");
print("SQL 동일 구문: SELECT * FROM orders ORDER BY status ASC, totalAmount DESC\n");

db.orders.aggregate([
    {
        $sort: {
            status: 1,           // 먼저 상태로 정렬 (오름차순)
            totalAmount: -1      // 그 다음 금액으로 정렬 (내림차순)
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            status: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: $limit - 상위 N개 결과
// ============================================================

print("\n=== Example 4: 금액 상위 5개 주문 ===");
print("SQL 동일 구문: SELECT * FROM orders ORDER BY totalAmount DESC LIMIT 5\n");

db.orders.aggregate([
    { $sort: { totalAmount: -1 } },
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerId: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: $skip - 처음 N개 문서 건너뛰기
// ============================================================

print("\n=== Example 5: 처음 5개 주문 건너뛰고 다음 5개 표시 ===");
print("SQL 동일 구문: SELECT * FROM orders ORDER BY totalAmount DESC LIMIT 5 OFFSET 5\n");

db.orders.aggregate([
    { $sort: { totalAmount: -1 } },
    { $skip: 5 },                       // 처음 5개 건너뛰기
    { $limit: 5 },                      // 다음 5개 가져오기
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: 페이지네이션 패턴 (1페이지)
// ============================================================

print("\n=== Example 6: 페이지네이션 - 1페이지 (페이지당 5개 항목) ===");
print("1페이지: skip 0, limit 5\n");

const pageSize = 5;
const page = 1;
const skipCount = (page - 1) * pageSize;

db.orders.aggregate([
    { $sort: { orderDate: -1 } },      // 최신순
    { $skip: skipCount },
    { $limit: pageSize },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 7: 페이지네이션 패턴 (3페이지)
// ============================================================

print("\n=== Example 7: 페이지네이션 - 3페이지 (페이지당 5개 항목) ===");
print("3페이지: skip 10, limit 5\n");

const page3 = 3;
const skipCount3 = (page3 - 1) * pageSize;

db.orders.aggregate([
    { $sort: { orderDate: -1 } },
    { $skip: skipCount3 },
    { $limit: pageSize },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: $group 이후 정렬
// ============================================================

print("\n=== Example 8: 총 지출액 기준 상위 3명 고객 ===");
print("SQL 동일 구문: SELECT customerId, SUM(totalAmount) FROM orders GROUP BY customerId ORDER BY SUM(totalAmount) DESC LIMIT 3\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 }
        }
    },
    { $sort: { totalSpent: -1 } },     // 그룹화 후 정렬
    { $limit: 3 }                       // 상위 3명
]).forEach(printjson);

// ============================================================
// Example 9: 파이프라인 순서 최적화
// ============================================================

print("\n=== Example 9: 정렬 전 필터링 (최적화) ===");
print("모범 사례: $sort 전에 $match를 사용하면 정렬할 문서 수가 줄어듭니다\n");

db.orders.aggregate([
    { $match: { status: "completed" } },    // 먼저 필터링 (데이터셋 감소)
    { $sort: { totalAmount: -1 } },         // 그 다음 정렬 (문서 수 감소)
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            status: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: 날짜 필드로 정렬
// ============================================================

print("\n=== Example 10: 최근 주문 (날짜 정렬) ===");
print("SQL 동일 구문: SELECT * FROM orders ORDER BY orderDate DESC LIMIT 5\n");

db.orders.aggregate([
    { $sort: { orderDate: -1 } },      // 최신순
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            orderDate: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: 필터링이 포함된 복잡한 페이지네이션
// ============================================================

print("\n=== Example 11: 완료된 주문만 페이지네이션 ===");
print("필터 + 정렬 + 페이지네이션\n");

db.orders.aggregate([
    { $match: { status: "completed" } },    // 필터
    { $sort: { totalAmount: -1 } },         // 정렬
    { $skip: 5 },                           // 건너뛰기
    { $limit: 5 },                          // 제한
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1,
            orderDate: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 12: 페이지네이션을 위한 전체 개수 조회
// ============================================================

print("\n=== Example 12: 페이지네이션 메타데이터를 위한 전체 개수 ===");
print("'X 페이지 중 Y 페이지' 표시에 유용합니다\n");

// 전체 개수 조회
const totalCount = db.orders.countDocuments({ status: "completed" });
const totalPages = Math.ceil(totalCount / pageSize);

print(`완료된 주문 전체 개수: ${totalCount}`);
print(`페이지 크기: ${pageSize}`);
print(`전체 페이지 수: ${totalPages}\n`);

// 페이지 데이터 조회
db.orders.aggregate([
    { $match: { status: "completed" } },
    { $sort: { totalAmount: -1 } },
    { $skip: 0 },
    { $limit: pageSize },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            totalAmount: 1
        }
    }
]).forEach(printjson);

// ============================================================
// Example 13: $group과 $limit 조합 (그룹별 상위)
// ============================================================

print("\n=== Example 13: 고객별 최고 금액 주문 ===");
print("$sort + $group의 $first를 사용해 그룹별 상위 항목 가져오기\n");

db.orders.aggregate([
    { $sort: { customerId: 1, totalAmount: -1 } },  // 고객별, 금액순 정렬
    {
        $group: {
            _id: "$customerId",
            highestOrder: { $first: "$orderNumber" },   // 정렬 후 첫 번째
            highestAmount: { $first: "$totalAmount" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 14: 성능 팁 - 인덱스 사용
// ============================================================

print("\n=== Example 14: 성능 팁 - 인덱스 사용 ===");
print("필드로 정렬할 때 성능 향상을 위해 인덱스를 생성하세요\n");

// 자주 사용하는 정렬 필드에 인덱스 생성
db.orders.createIndex({ totalAmount: -1 });
db.orders.createIndex({ orderDate: -1 });

print("인덱스 생성 완료: totalAmount, orderDate");
print("이러한 인덱스는 정렬 작업 속도를 높입니다\n");

// 인덱스 목록 표시
db.orders.getIndexes().forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 주문 수 기준 상위 5명 고객의 리더보드 생성");
print("요구사항:");
print("  1. 고객별 주문 수 계산");
print("  2. 주문 수 기준 정렬 (내림차순)");
print("  3. 상위 5명만 표시");
print("  4. 결과에서 _id 제외\n");
print("해답:\n");

db.orders.aggregate([
    {
        $group: {
            _id: "$customerId",
            orderCount: { $sum: 1 },
            totalSpent: { $sum: "$totalAmount" }
        }
    },
    { $sort: { orderCount: -1 } },
    { $limit: 5 },
    {
        $project: {
            _id: 0,
            customerId: "$_id",
            orderCount: 1,
            totalSpent: 1
        }
    }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
