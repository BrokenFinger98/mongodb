/**
 * 05. $unwind - 배열 펼치기
 *
 * 학습 목표:
 * - $unwind: 배열을 개별 문서로 분해
 * - preserveNullAndEmptyArrays 옵션
 * - includeArrayIndex 옵션
 * - 내장 문서 작업
 * - 배열 평탄화 패턴
 *
 * 개념:
 * $unwind는 배열의 각 요소를 별도의 문서로 변환합니다
 * 입력:  { _id: 1, items: ['a', 'b', 'c'] }
 * 출력: { _id: 1, items: 'a' }
 *         { _id: 1, items: 'b' }
 *         { _id: 1, items: 'c' }
 */

// ============================================================
// 데이터베이스 설정
// ============================================================

use('aggregation_practice');

// 데이터 정리
db.orders.drop();
db.surveys.drop();
db.students.drop();

// 샘플 데이터 삽입
print("\n=== 샘플 데이터 삽입 중 ===");

db.orders.insertMany([
    {
        _id: "O001",
        orderNumber: "ORD001",
        customerId: "C001",
        customerName: "Alice",
        status: "completed",
        orderDate: new Date("2024-01-15"),
        items: [
            { productId: "P001", productName: "Laptop", quantity: 1, price: 1200000 },
            { productId: "P002", productName: "Mouse", quantity: 2, price: 30000 },
            { productId: "P003", productName: "Keyboard", quantity: 1, price: 80000 }
        ],
        totalAmount: 1340000
    },
    {
        _id: "O002",
        orderNumber: "ORD002",
        customerId: "C002",
        customerName: "Bob",
        status: "completed",
        orderDate: new Date("2024-02-10"),
        items: [
            { productId: "P004", productName: "Monitor", quantity: 1, price: 350000 }
        ],
        totalAmount: 350000
    },
    {
        _id: "O003",
        orderNumber: "ORD003",
        customerId: "C003",
        customerName: "Charlie",
        status: "pending",
        orderDate: new Date("2024-03-05"),
        items: []  // 빈 배열
    },
    {
        _id: "O004",
        orderNumber: "ORD004",
        customerId: "C004",
        customerName: "David",
        status: "completed",
        orderDate: new Date("2024-03-20"),
        items: [
            { productId: "P005", productName: "Desk", quantity: 1, price: 250000 },
            { productId: "P006", productName: "Chair", quantity: 2, price: 180000 }
        ],
        totalAmount: 610000
    }
]);

db.surveys.insertMany([
    {
        _id: "S001",
        surveyName: "Customer Satisfaction Q1 2024",
        respondent: "Alice",
        responses: [
            { question: "How satisfied are you?", answer: 5 },
            { question: "Would you recommend us?", answer: "Yes" },
            { question: "What can we improve?", answer: "Faster shipping" }
        ]
    },
    {
        _id: "S002",
        surveyName: "Customer Satisfaction Q1 2024",
        respondent: "Bob",
        responses: [
            { question: "How satisfied are you?", answer: 4 },
            { question: "Would you recommend us?", answer: "Yes" }
        ]
    },
    {
        _id: "S003",
        surveyName: "Customer Satisfaction Q1 2024",
        respondent: "Charlie",
        responses: []  // 응답 없음
    }
]);

db.students.insertMany([
    {
        _id: "ST001",
        name: "Alice",
        courses: [
            { courseId: "CS101", courseName: "Programming", grade: "A", credits: 3 },
            { courseId: "CS102", courseName: "Data Structures", grade: "B+", credits: 3 },
            { courseId: "MATH201", courseName: "Calculus", grade: "A-", credits: 4 }
        ]
    },
    {
        _id: "ST002",
        name: "Bob",
        courses: [
            { courseId: "CS101", courseName: "Programming", grade: "B", credits: 3 },
            { courseId: "ENG101", courseName: "English", grade: "A", credits: 3 }
        ]
    },
    {
        _id: "ST003",
        name: "Charlie",
        courses: []  // 수강 중인 과목 없음
    }
]);

print("샘플 데이터 삽입 완료!\n");

// ============================================================
// Example 1: 기본 $unwind
// ============================================================

print("\n=== Example 1: 기본 unwind - 주문 아이템 펼치기 ===");
print("각 주문 아이템을 별도의 문서로 변환\n");

db.orders.aggregate([
    { $unwind: "$items" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            quantity: "$items.quantity",
            price: "$items.price"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 2: $unwind는 기본적으로 빈 배열 제거
// ============================================================

print("\n=== Example 2: 기본 동작 - 빈 배열 제거됨 ===");
print("주의: ORD003 (빈 items 배열 포함)이 결과에 없습니다\n");

const resultCount = db.orders.aggregate([
    { $unwind: "$items" }
]).toArray().length;

print(`unwind 후 전체 문서 수: ${resultCount}`);
print("(원본: 4개 주문, 그러나 3개만 아이템 포함)\n");

// ============================================================
// Example 3: preserveNullAndEmptyArrays 옵션
// ============================================================

print("\n=== Example 3: 빈 배열 보존하기 ===");
print("preserveNullAndEmptyArrays: true를 사용해 빈 배열이 있는 문서 유지\n");

db.orders.aggregate([
    {
        $unwind: {
            path: "$items",
            preserveNullAndEmptyArrays: true  // 배열이 비었거나 없어도 문서 유지
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            hasItems: { $cond: [{ $ifNull: ["$items", false] }, true, false] }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 4: includeArrayIndex 옵션
// ============================================================

print("\n=== Example 4: 배열 인덱스 포함하기 ===");
print("원본 배열에서 각 요소의 위치 추적\n");

db.orders.aggregate([
    {
        $unwind: {
            path: "$items",
            includeArrayIndex: "itemIndex"  // 배열 위치를 필드로 추가 (0부터 시작)
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            itemIndex: 1,
            productName: "$items.productName",
            quantity: "$items.quantity"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 5: 여러 개의 $unwind 단계
// ============================================================

print("\n=== Example 5: 중첩 배열 - 여러 개의 unwind ===");
print("중첩된 배열에 여러 unwind 단계 사용\n");

// 중첩 배열이 있는 샘플 데이터 삽입
db.orders.insertOne({
    _id: "O005",
    orderNumber: "ORD005",
    customerName: "Eve",
    items: [
        {
            productName: "Bundle Pack",
            contents: ["Item A", "Item B", "Item C"]
        },
        {
            productName: "Starter Kit",
            contents: ["Item X", "Item Y"]
        }
    ]
});

db.orders.aggregate([
    { $match: { orderNumber: "ORD005" } },
    { $unwind: "$items" },              // 첫 번째 unwind: items 배열
    { $unwind: "$items.contents" },     // 두 번째 unwind: 중첩된 contents 배열
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            productName: "$items.productName",
            content: "$items.contents"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 6: $unwind + $group 패턴 (배열 분석)
// ============================================================

print("\n=== Example 6: Unwind + Group - 제품 판매 분석 ===");
print("패턴: 배열을 펼친 후 그룹화하여 분석\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.productId",
            productName: { $first: "$items.productName" },
            totalQuantitySold: { $sum: "$items.quantity" },
            totalRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
            orderCount: { $sum: 1 }
        }
    },
    { $sort: { totalRevenue: -1 } }
]).forEach(printjson);

// ============================================================
// Example 7: 설문 응답 분석
// ============================================================

print("\n=== Example 7: 설문 응답 분석 ===");
print("개별 설문 응답 분석\n");

db.surveys.aggregate([
    { $unwind: "$responses" },
    {
        $project: {
            _id: 0,
            surveyName: 1,
            respondent: 1,
            question: "$responses.question",
            answer: "$responses.answer"
        }
    }
]).forEach(printjson);

// ============================================================
// Example 8: 배열 요소의 평균 계산
// ============================================================

print("\n=== Example 8: 만족도 점수 평균 계산 ===");
print("Unwind + Filter + Group으로 평균 계산\n");

db.surveys.aggregate([
    { $unwind: "$responses" },
    // 숫자 만족도 점수만 필터링
    {
        $match: {
            "responses.question": "How satisfied are you?",
            "responses.answer": { $type: "number" }
        }
    },
    {
        $group: {
            _id: null,
            avgSatisfaction: { $avg: "$responses.answer" },
            totalResponses: { $sum: 1 }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 9: 학생 수강 분석
// ============================================================

print("\n=== Example 9: 과목 수강 분석 ===");
print("가장 인기 있는 과목 찾기\n");

db.students.aggregate([
    { $unwind: "$courses" },
    {
        $group: {
            _id: "$courses.courseId",
            courseName: { $first: "$courses.courseName" },
            enrolledStudents: { $push: "$name" },
            enrollmentCount: { $sum: 1 },
            avgGrade: { $avg: { $cond: [
                { $eq: ["$courses.grade", "A"] }, 4.0,
                { $cond: [
                    { $eq: ["$courses.grade", "A-"] }, 3.7,
                    { $cond: [
                        { $eq: ["$courses.grade", "B+"] }, 3.3,
                        { $cond: [
                            { $eq: ["$courses.grade", "B"] }, 3.0,
                            2.0
                        ]}
                    ]}
                ]}
            ]}}
        }
    },
    { $sort: { enrollmentCount: -1 } }
]).forEach(printjson);

// ============================================================
// Example 10: 학생 학점 시간 계산
// ============================================================

print("\n=== Example 10: 학생별 총 학점 시간 ===");
print("preserveNullAndEmptyArrays를 사용해 수강 과목이 없는 학생 보존\n");

db.students.aggregate([
    {
        $unwind: {
            path: "$courses",
            preserveNullAndEmptyArrays: true
        }
    },
    {
        $group: {
            _id: "$_id",
            studentName: { $first: "$name" },
            totalCredits: { $sum: "$courses.credits" },
            courseCount: {
                $sum: { $cond: [{ $ifNull: ["$courses", false] }, 1, 0] }
            }
        }
    }
]).forEach(printjson);

// ============================================================
// Example 11: unwind 후 복잡한 필터링
// ============================================================

print("\n=== Example 11: 고가 아이템 찾기 (> 100,000) ===");
print("Unwind 후 개별 아이템 필터링\n");

db.orders.aggregate([
    { $unwind: "$items" },
    {
        $match: {
            "items.price": { $gt: 100000 }  // unwind 후 필터링
        }
    },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            price: "$items.price"
        }
    },
    { $sort: { price: -1 } }
]).forEach(printjson);

// ============================================================
// Example 12: unwind와 lookup 결합
// ============================================================

print("\n=== Example 12: Unwind + Lookup 패턴 ===");
print("배열 요소를 펼친 후 다른 컬렉션과 조인\n");

// lookup을 위한 제품 컬렉션 생성
db.products.drop();
db.products.insertMany([
    { _id: "P001", name: "Laptop", category: "electronics", brand: "TechCorp" },
    { _id: "P002", name: "Mouse", category: "electronics", brand: "TechCorp" },
    { _id: "P003", name: "Keyboard", category: "electronics", brand: "TechCorp" },
    { _id: "P004", name: "Monitor", category: "electronics", brand: "ViewMax" },
    { _id: "P005", name: "Desk", category: "furniture", brand: "OfficePro" },
    { _id: "P006", name: "Chair", category: "furniture", brand: "OfficePro" }
]);

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    // 제품과 조인하여 추가 정보 가져오기
    {
        $lookup: {
            from: "products",
            localField: "items.productId",
            foreignField: "_id",
            as: "productDetails"
        }
    },
    { $unwind: "$productDetails" },
    {
        $project: {
            _id: 0,
            orderNumber: 1,
            customerName: 1,
            productName: "$items.productName",
            category: "$productDetails.category",
            brand: "$productDetails.brand",
            quantity: "$items.quantity",
            revenue: { $multiply: ["$items.quantity", "$items.price"] }
        }
    },
    { $limit: 10 }
]).forEach(printjson);

// ============================================================
// 연습 문제
// ============================================================

print("\n=== 연습 문제 ===");
print("문제: 매출액 기준 상위 3개 제품 찾기");
print("요구사항:");
print("  1. 완료된 주문만 사용");
print("  2. 제품별 총 매출액 계산 (수량 * 가격)");
print("  3. 매출액 기준 내림차순 정렬");
print("  4. 상위 3개 표시\n");
print("해답:\n");

db.orders.aggregate([
    { $match: { status: "completed" } },
    { $unwind: "$items" },
    {
        $group: {
            _id: "$items.productId",
            productName: { $first: "$items.productName" },
            totalQuantity: { $sum: "$items.quantity" },
            totalRevenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } }
        }
    },
    { $sort: { totalRevenue: -1 } },
    { $limit: 3 },
    {
        $project: {
            _id: 0,
            productId: "$_id",
            productName: 1,
            totalQuantity: 1,
            totalRevenue: 1
        }
    }
]).forEach(printjson);

print("\n=== 스크립트 실행 완료! ===\n");
