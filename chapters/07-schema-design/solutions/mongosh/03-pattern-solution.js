/**
 * Chapter 07 - Schema Design
 * Solution 03: Subset/Bucket/Computed 패턴 적용
 */

print("MongoDB 설계 패턴 Solution");
print("=".repeat(70));

// ===== PART 1: Subset Pattern =====
print("\n[ PART 1: Subset Pattern - 제품 리뷰 시스템 ]");

db.products_with_reviews.drop();
db.all_reviews.drop();

// Solution 1: Subset Pattern 적용
const productId = ObjectId();

db.products_with_reviews.insertOne({
    _id: productId,
    name: "아이폰 15 Pro",
    price: 1500000,
    category: "smartphones",
    reviewStats: {                              // Computed Pattern
        averageRating: 4.5,
        totalCount: 0,                          // 초기값
        lastUpdated: new Date()
    },
    recentReviews: []                           // Subset: 최신 10개만
});

print("제품 생성 완료");

// Solution 2: 리뷰 100개 생성
print("리뷰 100개 생성 중...");

const reviews = [];
for (let i = 1; i <= 100; i++) {
    reviews.push({
        productId: productId,
        author: `User${i}`,
        rating: Math.floor(Math.random() * 5) + 1,
        comment: `이 제품은 정말 ${['최고', '좋은', '괜찮은', '훌륭한'][Math.floor(Math.random() * 4)]} 제품입니다! (${i})`,
        helpful: Math.floor(Math.random() * 100),
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
    });
}

db.all_reviews.insertMany(reviews);
print(`전체 리뷰 ${db.all_reviews.countDocuments({ productId: productId })}개 생성 완료`);

// Solution 3: recentReviews 업데이트 (최신 10개)
const recentReviews = db.all_reviews
    .find({ productId: productId })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray();

// 리뷰 통계 계산
const avgRating = db.all_reviews.aggregate([
    { $match: { productId: productId } },
    { $group: { _id: null, avgRating: { $avg: "$rating" }, count: { $sum: 1 } } }
]).toArray()[0];

db.products_with_reviews.updateOne(
    { _id: productId },
    {
        $set: {
            recentReviews: recentReviews.map(r => ({
                _id: r._id,
                author: r.author,
                rating: r.rating,
                comment: r.comment,
                helpful: r.helpful,
                createdAt: r.createdAt
            })),
            "reviewStats.averageRating": Math.round(avgRating.avgRating * 10) / 10,
            "reviewStats.totalCount": avgRating.count,
            "reviewStats.lastUpdated": new Date()
        }
    }
);

print("recentReviews 업데이트 완료");

// Solution 4: 새 리뷰 추가 함수
function addReview(productId, author, rating, comment) {
    const newReview = {
        productId: productId,
        author: author,
        rating: rating,
        comment: comment,
        helpful: 0,
        createdAt: new Date()
    };

    // 1. all_reviews에 저장
    const reviewId = db.all_reviews.insertOne(newReview).insertedId;

    // 2. recentReviews 업데이트 (최신 10개 유지)
    db.products_with_reviews.updateOne(
        { _id: productId },
        {
            $push: {
                recentReviews: {
                    $each: [{
                        _id: reviewId,
                        author: author,
                        rating: rating,
                        comment: comment,
                        helpful: 0,
                        createdAt: newReview.createdAt
                    }],
                    $sort: { createdAt: -1 },
                    $slice: 10                      // 최신 10개만 유지
                }
            },
            $inc: { "reviewStats.totalCount": 1 }
        }
    );

    // 3. averageRating 재계산
    const stats = db.all_reviews.aggregate([
        { $match: { productId: productId } },
        { $group: { _id: null, avgRating: { $avg: "$rating" } } }
    ]).toArray()[0];

    db.products_with_reviews.updateOne(
        { _id: productId },
        {
            $set: {
                "reviewStats.averageRating": Math.round(stats.avgRating * 10) / 10,
                "reviewStats.lastUpdated": new Date()
            }
        }
    );

    print(`리뷰 추가 완료: ${author} - ${rating}점`);
}

// 새 리뷰 추가 테스트
addReview(productId, "정코더", 5, "Subset Pattern 예제가 정말 유용합니다!");

// 제품 조회 (최신 리뷰 포함)
const productWithReviews = db.products_with_reviews.findOne({ _id: productId });
print(`\n제품: ${productWithReviews.name}`);
print(`평균 평점: ${productWithReviews.reviewStats.averageRating} (${productWithReviews.reviewStats.totalCount}개 리뷰)`);
print(`최신 리뷰 ${productWithReviews.recentReviews.length}개 포함`);

// ===== PART 2: Bucket Pattern =====
print("\n\n[ PART 2: Bucket Pattern - IoT 센서 데이터 ]");

db.sensor_data.drop();

// Solution 5: recordMeasurement 함수 구현
function recordMeasurement(sensorId, timestamp, temperature, humidity) {
    const date = new Date(timestamp);
    const dateOnly = new Date(date.toISOString().split('T')[0]);
    const hour = date.getHours();
    const minute = date.getMinutes();

    db.sensor_data.updateOne(
        {
            sensorId: sensorId,
            date: dateOnly,
            hour: hour
        },
        {
            $push: {
                measurements: {
                    minute: minute,
                    temperature: temperature,
                    humidity: humidity,
                    timestamp: timestamp
                }
            },
            $inc: { "stats.count": 1 },
            $min: { "stats.minTemperature": temperature },
            $max: { "stats.maxTemperature": temperature },
            $setOnInsert: {
                sensorId: sensorId,
                date: dateOnly,
                hour: hour
            }
        },
        { upsert: true }
    );

    // 평균 온도 업데이트 (별도 쿼리)
    const bucket = db.sensor_data.findOne({
        sensorId: sensorId,
        date: dateOnly,
        hour: hour
    });

    if (bucket && bucket.measurements) {
        const avgTemp = bucket.measurements.reduce((sum, m) => sum + m.temperature, 0) / bucket.measurements.length;
        db.sensor_data.updateOne(
            {
                sensorId: sensorId,
                date: dateOnly,
                hour: hour
            },
            {
                $set: { "stats.avgTemperature": Math.round(avgTemp * 10) / 10 }
            }
        );
    }
}

// Solution 6: 1시간 동안의 센서 데이터 생성
print("센서 데이터 생성 중...");

const baseDate = new Date("2024-02-04T10:00:00Z");

for (let minute = 0; minute < 60; minute++) {
    const timestamp = new Date(baseDate.getTime() + minute * 60 * 1000);
    const temperature = 23 + Math.random() * 2;    // 23-25도
    const humidity = 45 + Math.random() * 10;      // 45-55%

    recordMeasurement("sensor-001", timestamp, temperature, humidity);
}

print("센서 데이터 60개 생성 완료");

// Solution 7: 특정 시간대 데이터 조회
const hourData = db.sensor_data.findOne({
    sensorId: "sensor-001",
    date: new Date("2024-02-04"),
    hour: 10
});

print(`\n센서: ${hourData.sensorId}`);
print(`일시: ${hourData.date.toISOString().split('T')[0]} ${hourData.hour}시`);
print(`측정 횟수: ${hourData.stats.count}회`);
print(`평균 온도: ${hourData.stats.avgTemperature}°C`);
print(`온도 범위: ${hourData.stats.minTemperature}°C ~ ${hourData.stats.maxTemperature}°C`);
print(`데이터 포인트: ${hourData.measurements.length}개`);

// ===== PART 3: Computed Pattern =====
print("\n\n[ PART 3: Computed Pattern - 제품 판매 통계 ]");

db.products_with_stats.drop();

// Solution 8: Computed Pattern 적용
const product1Id = db.products_with_stats.insertOne({
    name: "노트북",
    price: 1500000,
    category: "electronics",
    salesStats: {                               // Computed Pattern
        totalSold: 0,
        totalRevenue: 0,
        averageRating: 0,
        lastSaleDate: null,
        lastUpdated: new Date()
    }
}).insertedId;

print("제품 생성 완료");

// Solution 9: 판매 통계 업데이트 함수
function updateProductStats(productId, quantity, amount, rating) {
    const result = db.products_with_stats.updateOne(
        { _id: productId },
        {
            $inc: {
                "salesStats.totalSold": quantity,
                "salesStats.totalRevenue": amount
            },
            $set: {
                "salesStats.lastSaleDate": new Date(),
                "salesStats.lastUpdated": new Date()
            }
        }
    );

    // 평균 평점 재계산 (간단히 하기 위해 새 평점으로 갱신)
    if (rating) {
        const product = db.products_with_stats.findOne({ _id: productId });
        const currentAvg = product.salesStats.averageRating || 0;
        const currentCount = product.salesStats.totalSold - quantity;
        const newAvg = ((currentAvg * currentCount) + (rating * quantity)) / product.salesStats.totalSold;

        db.products_with_stats.updateOne(
            { _id: productId },
            {
                $set: {
                    "salesStats.averageRating": Math.round(newAvg * 10) / 10
                }
            }
        );
    }

    print(`판매 통계 업데이트: ${quantity}개 판매, ${amount.toLocaleString()}원`);
}

// 판매 시뮬레이션
updateProductStats(product1Id, 5, 7500000, 5);
updateProductStats(product1Id, 3, 4500000, 4);
updateProductStats(product1Id, 2, 3000000, 5);

const productStats = db.products_with_stats.findOne({ _id: product1Id });
print(`\n제품: ${productStats.name}`);
print(`총 판매: ${productStats.salesStats.totalSold}개`);
print(`총 매출: ${productStats.salesStats.totalRevenue.toLocaleString()}원`);
print(`평균 평점: ${productStats.salesStats.averageRating}점`);
print(`최근 판매: ${productStats.salesStats.lastSaleDate.toISOString().split('T')[0]}`);

/**
 * 학습 포인트:
 *
 * ===== Subset Pattern =====
 * 1. 사용 시점: 관련 데이터가 매우 많을 때 (리뷰 수천~수만 개)
 * 2. 구현 방법:
 *    - 자주 접근하는 일부만 부모 Document에 임베딩
 *    - 전체 데이터는 별도 컬렉션에 저장
 * 3. 장점:
 *    - 대부분의 경우 단일 쿼리로 충분
 *    - Document 크기 제한 회피
 * 4. 업데이트 전략:
 *    - $push + $slice로 배열 크기 제한
 *    - $sort로 최신순 유지
 *
 * ===== Bucket Pattern =====
 * 1. 사용 시점: 시계열 데이터, 작은 Document 대량 생성
 * 2. 구현 방법:
 *    - 시간 단위로 여러 데이터를 하나의 Document에 묶음
 *    - 배열로 측정값 저장
 * 3. 장점:
 *    - Document 수 대폭 감소 (1분당 1개 → 1시간당 1개)
 *    - 인덱스 크기 감소
 *    - 시간 범위 쿼리 성능 향상
 * 4. 버킷 크기 결정:
 *    - IoT: 1시간 또는 1일
 *    - 로그: 1시간 또는 1일
 *    - 주식: 1분 또는 1시간
 *
 * ===== Computed Pattern =====
 * 1. 사용 시점: 집계 계산이 빈번하고 비용이 클 때
 * 2. 구현 방법:
 *    - 미리 계산된 통계를 Document에 저장
 *    - 쓰기 시 통계 업데이트 ($inc, $set)
 * 3. 장점:
 *    - 읽기 성능 대폭 향상
 *    - Aggregation 부하 감소
 * 4. 단점:
 *    - 쓰기 시 추가 작업
 *    - 일관성 관리 필요
 * 5. 업데이트 전략:
 *    - 실시간 업데이트: $inc로 증분 갱신
 *    - 주기적 재계산: 배치 작업
 */

print("\n\n패턴 선택 가이드:");
print("- Subset Pattern: 리뷰, 댓글, 이벤트 로그");
print("- Bucket Pattern: IoT 센서, 로그 데이터, 주식 시세");
print("- Computed Pattern: 판매 통계, 사용자 통계, 대시보드");
