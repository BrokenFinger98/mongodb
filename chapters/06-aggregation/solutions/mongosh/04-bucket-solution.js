/**
 * Chapter 06 - Aggregation Framework
 * Solution 04: $bucket으로 가격대별 상품 분류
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

print("테스트 데이터 준비 완료\n");

// Solution: $bucket
const result = db.products.aggregate([
    {
        $bucket: {
            groupBy: "$price",                              // 그룹화 기준
            boundaries: [0, 500000, 1000000, 2000000],      // 가격 구간
            default: "2000000+",                            // 범위 밖 값 (200만원 이상)
            output: {
                count: { $sum: 1 },                         // 상품 수
                avgPrice: { $avg: "$price" },               // 평균 가격
                minPrice: { $min: "$price" },               // 최저 가격
                maxPrice: { $max: "$price" },               // 최고 가격
                products: { $push: "$name" }                // 상품명 목록
            }
        }
    }
]);

print("가격대별 상품 분류:");
print("=".repeat(70));

result.forEach(bucket => {
    const bucketId = bucket._id;
    let priceRange;

    if (bucketId === "2000000+") {
        priceRange = "200만원 이상";
    } else {
        const start = bucketId / 10000;
        const boundaries = [0, 500000, 1000000, 2000000];
        const idx = boundaries.indexOf(bucketId);
        const end = idx < boundaries.length - 1 ? boundaries[idx + 1] / 10000 : "이상";
        priceRange = `${start}만원 ~ ${end}만원`;
    }

    print(`\n가격대: ${priceRange}`);
    print(`  상품 수: ${bucket.count}개`);
    print(`  평균 가격: ${Math.round(bucket.avgPrice).toLocaleString()}원`);
    print(`  가격 범위: ${bucket.minPrice.toLocaleString()}원 ~ ${bucket.maxPrice.toLocaleString()}원`);
    print(`  상품 목록: ${bucket.products.join(", ")}`);
});

/**
 * 학습 포인트:
 *
 * 1. $bucket 구조
 *    - groupBy: 버킷팅할 필드
 *    - boundaries: 구간 경계값 배열 (오름차순 정렬 필수)
 *    - default: 경계 밖 값의 버킷 ID
 *    - output: 각 버킷의 집계 결과
 *
 * 2. boundaries 해석
 *    [0, 500000, 1000000, 2000000]
 *    → 버킷 1: 0 <= price < 500000
 *    → 버킷 2: 500000 <= price < 1000000
 *    → 버킷 3: 1000000 <= price < 2000000
 *    → default: price >= 2000000
 *
 * 3. output에서 사용 가능한 집계 연산자
 *    - $sum, $avg, $min, $max
 *    - $push, $addToSet
 *    - $first, $last
 *
 * 4. $bucket vs $bucketAuto
 *    - $bucket: 명시적 경계값 지정
 *    - $bucketAuto: 자동으로 균등 분할 (buckets: 4 등)
 *
 * 5. 활용 사례
 *    - 가격대별 상품 분석
 *    - 연령대별 사용자 통계
 *    - 성적 구간별 학생 분포
 *    - 시간대별 트래픽 분석
 */

print("\n\n$bucketAuto 비교 예시:");
const autoResult = db.products.aggregate([
    {
        $bucketAuto: {
            groupBy: "$price",
            buckets: 3,                     // 3개 버킷으로 자동 분할
            output: {
                count: { $sum: 1 },
                avgPrice: { $avg: "$price" }
            }
        }
    }
]);

print("자동 3구간 분할:");
autoResult.forEach(bucket => printjson(bucket));
