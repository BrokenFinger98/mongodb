/**
 * Chapter 06 - Aggregation Framework
 * Problem 04: $bucket으로 가격대별 상품 분류
 *
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. products 컬렉션의 상품을 가격대별로 분류
 * 2. 가격 구간: 0-50만원, 50-100만원, 100-200만원, 200만원 이상
 * 3. 각 구간의 상품 수와 평균 가격 계산
 * 4. 상품명 목록도 포함
 *
 * 학습 목표:
 * - $bucket 스테이지 사용법
 * - boundaries와 default 옵션 이해
 * - output에서 집계 연산자 활용
 */

// 데이터 준비
db.products.drop();

db.products.insertMany([
    { name: "무선 마우스", price: 35000, category: "accessories" },
    { name: "기계식 키보드", price: 120000, category: "accessories" },
    { name: "27인치 모니터", price: 350000, category: "display" },
    { name: "노트북 A", price: 1200000, category: "laptop" },
    { name: "노트북 B", price: 1800000, category: "laptop" },
    { name: "무선 이어폰", price: 150000, category: "audio" },
    { name: "스피커", price: 80000, category: "audio" },
    { name: "웹캠", price: 95000, category: "accessories" },
    { name: "태블릿", price: 650000, category: "tablet" },
    { name: "고성능 데스크톱", price: 2500000, category: "desktop" }
]);

print("테스트 데이터 준비 완료");
print("총 상품 수:", db.products.countDocuments());

// TODO: $bucket을 사용하여 가격대별 상품 분류
// 힌트: boundaries는 [0, 500000, 1000000, 2000000]

const result = db.products.aggregate([
    // $bucket 스테이지 작성
    // {
    //     $bucket: {
    //         groupBy: "$price",                    // 그룹화 기준
    //         boundaries: [ /* 경계값들 */ ],       // 가격 구간
    //         default: "2000000+",                  // 범위 밖 값
    //         output: {
    //             count: { $sum: 1 },               // 상품 수
    //             avgPrice: { $avg: "$price" },     // 평균 가격
    //             products: { $push: "$name" }      // 상품명 목록
    //         }
    //     }
    // }
]);

print("\n가격대별 상품 분류:");
result.forEach(bucket => {
    print("\n가격대:", bucket._id === "2000000+" ? "200만원 이상" : `${bucket._id / 10000}만원 ~`);
    print("  상품 수:", bucket.count);
    print("  평균 가격:", Math.round(bucket.avgPrice).toLocaleString(), "원");
    print("  상품 목록:", bucket.products.join(", "));
});
