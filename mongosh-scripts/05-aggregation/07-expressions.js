/**
 * 07. 조건식과 연산자
 *
 * 학습 목표:
 * - $cond: If-then-else 조건식
 * - $switch: 다중 분기 조건식 (switch/case와 유사)
 * - $ifNull: null/누락 값 처리
 * - 산술 연산식: $add, $subtract, $multiply, $divide, $mod
 * - 비교 연산자: $eq, $ne, $gt, $gte, $lt, $lte
 * - 논리 연산자: $and, $or, $not
 * - 문자열 연산식: $concat, $substr, $toUpper, $toLower
 *
 * 이러한 표현식은 $project, $addFields, $match 등의 집계 단계 내에서 사용됩니다
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 데이터 정리
db.orders.drop();
db.products.drop();
db.employees.drop();
db.students.drop();

// 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.orders.insertMany([
    { orderNumber: "ORD001", customerId: "C001", status: "completed", totalAmount: 1200000, discount: null, orderDate: new Date("2024-01-15"), shippingFee: 0 },
    { orderNumber: "ORD002", customerId: "C002", status: "completed", totalAmount: 140000, discount: 14000, orderDate: new Date("2024-01-20"), shippingFee: 3000 },
    { orderNumber: "ORD003", customerId: "C001", status: "completed", totalAmount: 350000, discount: 0, orderDate: new Date("2024-02-05"), shippingFee: 0 },
    { orderNumber: "ORD004", customerId: "C003", status: "pending", totalAmount: 250000, orderDate: new Date("2024-02-10"), shippingFee: 5000 },
    { orderNumber: "ORD005", customerId: "C004", status: "cancelled", totalAmount: 1200000, discount: null, orderDate: new Date("2024-02-15"), shippingFee: 0 },
    { orderNumber: "ORD006", customerId: "C001", status: "completed", totalAmount: 610000, discount: 61000, orderDate: new Date("2024-03-01"), shippingFee: 0 },
    { orderNumber: "ORD007", customerId: "C005", status: "completed", totalAmount: 90000, orderDate: new Date("2024-03-10"), shippingFee: 3000 },
    { orderNumber: "ORD008", customerId: "C002", status: "completed", totalAmount: 700000, discount: 35000, orderDate: new Date("2024-03-15"), shippingFee: 0 }
]);

db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", price: 1200000, stock: 50, rating: 4.5 },
    { _id: "P002", name: "Mouse", category: "electronics", price: 30000, stock: 200, rating: 4.2 },
    { _id: "P003", name: "Keyboard", category: "electronics", price: 80000, stock: 150, rating: 4.8 },
    { _id: "P004", name: "Monitor", category: "electronics", price: 350000, stock: 5, rating: 4.6 },
    { _id: "P005", name: "Desk", category: "furniture", price: 250000, stock: 0, rating: 4.3 },
    { _id: "P006", name: "Chair", category: "furniture", price: 180000, stock: 40, rating: null }
]);

db.employees.insertMany([
    { name: "Alice", department: "Engineering", salary: 80000000, performanceScore: 92, yearsOfService: 5 },
    { name: "Bob", department: "Sales", salary: 60000000, performanceScore: 85, yearsOfService: 3 },
    { name: "Charlie", department: "Engineering", salary: 95000000, performanceScore: 88, yearsOfService: 7 },
    { name: "David", department: "Marketing", salary: 55000000, performanceScore: 78, yearsOfService: 2 },
    { name: "Eve", department: "Sales", salary: 70000000, performanceScore: 95, yearsOfService: 4 },
    { name: "Frank", department: "Engineering", salary: 120000000, performanceScore: 97, yearsOfService: 10 }
]);

db.students.insertMany([
    { name: "Alice", midtermScore: 85, finalScore: 90, attendance: 95 },
    { name: "Bob", midtermScore: 75, finalScore: 80, attendance: 85 },
    { name: "Charlie", midtermScore: 90, finalScore: 92, attendance: 100 },
    { name: "David", midtermScore: 65, finalScore: 70, attendance: 75 },
    { name: "Eve", midtermScore: 95, finalScore: 98, attendance: 100 }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// Example 1: 기본 $cond (if-then-else)
// ============================================================

print("\n=== Example 1: $cond - 단순 if-then-else ===");
print("금액별로 주문 분류\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            orderSize: {
                $cond: {
                    if: { $gte: ["$totalAmount", 500000] },
                    then: "Large",
                    else: "Small"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 2: 중첩 $cond (여러 조건)
// ============================================================

print("\n=== Example 2: 중첩 $cond - 여러 조건 ===");
print("세 가지 크기로 분류\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            orderSize: {
                $cond: {
                    if: { $gte: ["$totalAmount", 500000] },
                    then: "Large",
                    else: {
                        $cond: {
                            if: { $gte: ["$totalAmount", 200000] },
                            then: "Medium",
                            else: "Small"
                        }
                    }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 3: $switch (더 깔끔한 다중 분기)
// ============================================================

print("\n=== Example 3: $switch - 여러 조건 (더 깔끔함) ===");
print("여러 분기에는 중첩 $cond보다 나음\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            orderSize: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$totalAmount", 1000000] }, then: "Extra Large" },
                        { case: { $gte: ["$totalAmount", 500000] }, then: "Large" },
                        { case: { $gte: ["$totalAmount", 200000] }, then: "Medium" },
                        { case: { $gte: ["$totalAmount", 100000] }, then: "Small" }
                    ],
                    default: "Tiny"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: $ifNull - 누락/null 값 처리
// ============================================================

print("\n=== Example 4: $ifNull - null 값에 기본값 제공 ===");
print("null 할인을 0으로 대체\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            discount: 1,
            discountApplied: { $ifNull: ["$discount", 0] },  // discount가 null이면 0 사용
            finalAmount: {
                $subtract: [
                    "$totalAmount",
                    { $ifNull: ["$discount", 0] }
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: 산술 연산식
// ============================================================

print("\n=== Example 5: 산술 연산 ===");
print("배송비를 포함한 총 비용 계산\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            shippingFee: 1,
            discount: { $ifNull: ["$discount", 0] },
            // 산술 연산
            subtotal: { $subtract: ["$totalAmount", { $ifNull: ["$discount", 0] }] },
            finalTotal: {
                $add: [
                    { $subtract: ["$totalAmount", { $ifNull: ["$discount", 0] }] },
                    "$shippingFee"
                ]
            },
            discountPercent: {
                $multiply: [
                    { $divide: [{ $ifNull: ["$discount", 0] }, "$totalAmount"] },
                    100
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: 비교 연산자
// ============================================================

print("\n=== Example 6: 비교 연산자 ===");
print("다양한 조건 확인\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            status: 1,
            isLargeOrder: { $gte: ["$totalAmount", 500000] },
            isCompleted: { $eq: ["$status", "completed"] },
            isNotPending: { $ne: ["$status", "pending"] },
            isSmallOrder: { $lt: ["$totalAmount", 200000] }
        }
    },
    { $limit: 5 }
]).forEach(printjson);

// ============================================================
// Example 7: 논리 연산자 ($and, $or, $not)
// ============================================================

print("\n=== Example 7: 논리 연산자 ===");
print("여러 조건 결합\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            totalAmount: 1,
            status: 1,
            // AND: 큰 주문이고 완료됨
            isLargeCompleted: {
                $and: [
                    { $gte: ["$totalAmount", 500000] },
                    { $eq: ["$status", "completed"] }
                ]
            },
            // OR: 대기 중이거나 취소됨
            needsAttention: {
                $or: [
                    { $eq: ["$status", "pending"] },
                    { $eq: ["$status", "cancelled"] }
                ]
            },
            // NOT: 완료되지 않음
            isNotCompleted: {
                $not: { $eq: ["$status", "completed"] }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: 문자열 연산식
// ============================================================

print("\n=== Example 8: 문자열 연산 ===");
print("문자열 필드 조작\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            category: 1,
            // 문자열 연결
            displayName: {
                $concat: [
                    { $toUpper: { $substr: ["$category", 0, 1] } },  // 첫 글자 대문자
                    { $substr: ["$category", 1, -1] },               // 카테고리의 나머지
                    " - ",
                    "$name"
                ]
            },
            // 문자열 조작
            upperName: { $toUpper: "$name" },
            lowerCategory: { $toLower: "$category" },
            nameLength: { $strLenCP: "$name" }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: 복잡한 비즈니스 로직
// ============================================================

print("\n=== Example 9: 복잡한 비즈니스 로직 - 재고 상태 ===");
print("재고 상태 및 필요한 조치 결정\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            stock: 1,
            // 재고 상태
            stockStatus: {
                $switch: {
                    branches: [
                        { case: { $eq: ["$stock", 0] }, then: "Out of Stock" },
                        { case: { $lte: ["$stock", 10] }, then: "Low Stock" },
                        { case: { $lte: ["$stock", 50] }, then: "Normal" }
                    ],
                    default: "High Stock"
                }
            },
            // 필요한 조치
            actionRequired: {
                $cond: {
                    if: { $lte: ["$stock", 10] },
                    then: "Order More",
                    else: "No Action"
                }
            },
            // 긴급도 수준
            urgencyLevel: {
                $cond: {
                    if: { $eq: ["$stock", 0] },
                    then: "Critical",
                    else: {
                        $cond: {
                            if: { $lte: ["$stock", 5] },
                            then: "High",
                            else: {
                                $cond: {
                                    if: { $lte: ["$stock", 20] },
                                    then: "Medium",
                                    else: "Low"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 10: 성과 기반 보너스 계산
// ============================================================

print("\n=== Example 10: 직원 보너스 계산 ===");
print("성과 점수와 근속 연수 기반 보너스 계산\n");

db.employees.aggregate([
    {
        $project: {
            name: 1,
            department: 1,
            salary: 1,
            performanceScore: 1,
            yearsOfService: 1,
            // 성과 등급
            performanceTier: {
                $switch: {
                    branches: [
                        { case: { $gte: ["$performanceScore", 90] }, then: "Excellent" },
                        { case: { $gte: ["$performanceScore", 80] }, then: "Good" },
                        { case: { $gte: ["$performanceScore", 70] }, then: "Satisfactory" }
                    ],
                    default: "Needs Improvement"
                }
            },
            // 보너스 비율
            bonusPercentage: {
                $add: [
                    // 성과 기반 기본 보너스
                    {
                        $switch: {
                            branches: [
                                { case: { $gte: ["$performanceScore", 90] }, then: 15 },
                                { case: { $gte: ["$performanceScore", 80] }, then: 10 },
                                { case: { $gte: ["$performanceScore", 70] }, then: 5 }
                            ],
                            default: 0
                        }
                    },
                    // 근속 연수에 대한 추가 보너스
                    {
                        $cond: {
                            if: { $gte: ["$yearsOfService", 5] },
                            then: { $multiply: [{ $subtract: ["$yearsOfService", 4] }, 1] },  // 5년 후 연당 1%
                            else: 0
                        }
                    }
                ]
            },
            // 실제 보너스 금액 계산
            bonusAmount: {
                $multiply: [
                    "$salary",
                    {
                        $divide: [
                            {
                                $add: [
                                    {
                                        $switch: {
                                            branches: [
                                                { case: { $gte: ["$performanceScore", 90] }, then: 15 },
                                                { case: { $gte: ["$performanceScore", 80] }, then: 10 },
                                                { case: { $gte: ["$performanceScore", 70] }, then: 5 }
                                            ],
                                            default: 0
                                        }
                                    },
                                    {
                                        $cond: {
                                            if: { $gte: ["$yearsOfService", 5] },
                                            then: { $multiply: [{ $subtract: ["$yearsOfService", 4] }, 1] },
                                            else: 0
                                        }
                                    }
                                ]
                            },
                            100
                        ]
                    }
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: 성적 계산
// ============================================================

print("\n=== Example 11: 학생 성적 계산 ===");
print("가중 평균으로 최종 성적 계산\n");

db.students.aggregate([
    {
        $project: {
            name: 1,
            midtermScore: 1,
            finalScore: 1,
            attendance: 1,
            // 가중 평균: 중간고사 30%, 기말고사 50%, 출석 20%
            totalScore: {
                $add: [
                    { $multiply: ["$midtermScore", 0.3] },
                    { $multiply: ["$finalScore", 0.5] },
                    { $multiply: ["$attendance", 0.2] }
                ]
            },
            // 학점
            letterGrade: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $gte: [
                                    {
                                        $add: [
                                            { $multiply: ["$midtermScore", 0.3] },
                                            { $multiply: ["$finalScore", 0.5] },
                                            { $multiply: ["$attendance", 0.2] }
                                        ]
                                    },
                                    90
                                ]
                            },
                            then: "A"
                        },
                        {
                            case: {
                                $gte: [
                                    {
                                        $add: [
                                            { $multiply: ["$midtermScore", 0.3] },
                                            { $multiply: ["$finalScore", 0.5] },
                                            { $multiply: ["$attendance", 0.2] }
                                        ]
                                    },
                                    80
                                ]
                            },
                            then: "B"
                        },
                        {
                            case: {
                                $gte: [
                                    {
                                        $add: [
                                            { $multiply: ["$midtermScore", 0.3] },
                                            { $multiply: ["$finalScore", 0.5] },
                                            { $multiply: ["$attendance", 0.2] }
                                        ]
                                    },
                                    70
                                ]
                            },
                            then: "C"
                        }
                    ],
                    default: "F"
                }
            },
            // 합격/불합격
            status: {
                $cond: {
                    if: {
                        $gte: [
                            {
                                $add: [
                                    { $multiply: ["$midtermScore", 0.3] },
                                    { $multiply: ["$finalScore", 0.5] },
                                    { $multiply: ["$attendance", 0.2] }
                                ]
                            },
                            70
                        ]
                    },
                    then: "Pass",
                    else: "Fail"
                }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 12: 대체값이 있는 제품 평점
// ============================================================

print("\n=== Example 12: null 처리가 있는 제품 평점 ===");
print("누락된 평점 처리 및 제품 분류\n");

db.products.aggregate([
    {
        $project: {
            name: 1,
            category: 1,
            price: 1,
            rating: 1,
            // null이면 기본 평점 사용
            effectiveRating: { $ifNull: ["$rating", 3.0] },
            // 평점 카테고리
            ratingCategory: {
                $switch: {
                    branches: [
                        { case: { $gte: [{ $ifNull: ["$rating", 3.0] }, 4.5] }, then: "Excellent" },
                        { case: { $gte: [{ $ifNull: ["$rating", 3.0] }, 4.0] }, then: "Good" },
                        { case: { $gte: [{ $ifNull: ["$rating", 3.0] }, 3.0] }, then: "Average" }
                    ],
                    default: "Below Average"
                }
            },
            // 추천 여부
            recommended: {
                $and: [
                    { $gte: [{ $ifNull: ["$rating", 0] }, 4.0] },
                    { $gt: ["$stock", 0] }
                ]
            }
        }
    }
]).forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 다음을 포함하는 고객 주문 분석 생성:");
print("  1. 실제 지불 금액 계산 (totalAmount - discount + shippingFee)");
print("  2. 할인 비율 결정 (null 할인 처리)");
print("  3. 다음 기준으로 주문 우선순위 분류:");
print("     - High: 대기 중인 큰 주문 (>= 500000)");
print("     - Medium: 500000 미만의 대기 중 주문");
print("     - Low: 기타 모든 주문");
print("  4. orderDate부터 현재까지 주문 경과 일수 추가\n");
print("해답:\n");

db.orders.aggregate([
    {
        $project: {
            orderNumber: 1,
            status: 1,
            totalAmount: 1,
            discount: { $ifNull: ["$discount", 0] },
            shippingFee: 1,
            orderDate: 1,
            // 실제 지불 금액 계산
            actualPaid: {
                $add: [
                    { $subtract: ["$totalAmount", { $ifNull: ["$discount", 0] }] },
                    "$shippingFee"
                ]
            },
            // 할인 비율
            discountPercentage: {
                $multiply: [
                    { $divide: [{ $ifNull: ["$discount", 0] }, "$totalAmount"] },
                    100
                ]
            },
            // 주문 우선순위
            priority: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $and: [
                                    { $eq: ["$status", "pending"] },
                                    { $gte: ["$totalAmount", 500000] }
                                ]
                            },
                            then: "High"
                        },
                        {
                            case: { $eq: ["$status", "pending"] },
                            then: "Medium"
                        }
                    ],
                    default: "Low"
                }
            },
            // 주문 경과 일수
            orderAgeInDays: {
                $divide: [
                    { $subtract: [new Date(), "$orderDate"] },
                    1000 * 60 * 60 * 24  // 밀리초를 일로 변환
                ]
            }
        }
    },
    { $sort: { priority: 1, orderAgeInDays: -1 } }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
