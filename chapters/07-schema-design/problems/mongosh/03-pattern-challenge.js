/**
 * Chapter 07 - Schema Design
 * Problem 03: Subset/Bucket 패턴 적용
 *
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 * 1. Subset Pattern: 제품 리뷰 시스템 (최신 10개만 임베딩)
 * 2. Bucket Pattern: IoT 센서 데이터 (1시간 단위 버킷)
 * 3. Computed Pattern: 제품별 리뷰 통계 사전 계산
 *
 * 학습 목표:
 * - Subset Pattern으로 대량 데이터 최적화
 * - Bucket Pattern으로 시계열 데이터 저장
 * - Computed Pattern으로 집계 성능 향상
 */

print("MongoDB 설계 패턴 실습");
print("=".repeat(70));

// ===== PART 1: Subset Pattern =====
print("\n[ PART 1: Subset Pattern - 제품 리뷰 시스템 ]");

db.products_with_reviews.drop();
db.all_reviews.drop();

// TODO 1: Subset Pattern 적용
// 제품 Document에 최신 리뷰 10개만 임베딩

const product = {
    // TODO: 필드 정의
    // _id: ObjectId(),
    // name: "아이폰 15 Pro",
    // price: 1500000,
    // reviewStats: {              // Computed Pattern
    //     averageRating: 4.5,
    //     totalCount: 15230
    // },
    // recentReviews: [            // Subset Pattern: 최신 10개만
    //     {
    //         _id: ObjectId(),
    //         author: "김철수",
    //         rating: 5,
    //         comment: "최고입니다!",
    //         helpful: 152,
    //         createdAt: new Date()
    //     }
    //     // ... 최대 10개
    // ]
};

// db.products_with_reviews.insertOne(product);

// TODO 2: 전체 리뷰는 별도 컬렉션에 저장
// 힌트: 모든 리뷰를 all_reviews에 저장

// for (let i = 1; i <= 100; i++) {
//     db.all_reviews.insertOne({
//         productId: product._id,
//         author: `User${i}`,
//         rating: Math.floor(Math.random() * 5) + 1,
//         comment: `리뷰 내용 ${i}`,
//         helpful: Math.floor(Math.random() * 100),
//         createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
//     });
// }

// TODO 3: 새 리뷰 추가 시 recentReviews 업데이트
// 힌트: 배열 크기를 10개로 제한 ($push + $slice)

// function addReview(productId, review) {
//     // 1. all_reviews에 저장
//     db.all_reviews.insertOne({ productId: productId, ...review });
//
//     // 2. recentReviews 업데이트 (최신 10개 유지)
//     db.products_with_reviews.updateOne(
//         { _id: productId },
//         {
//             $push: {
//                 recentReviews: {
//                     $each: [review],
//                     $sort: { createdAt: -1 },
//                     $slice: 10
//                 }
//             }
//         }
//     );
//
//     // 3. reviewStats 업데이트
//     // TODO: totalCount 증가, averageRating 재계산
// }

// ===== PART 2: Bucket Pattern =====
print("\n[ PART 2: Bucket Pattern - IoT 센서 데이터 ]");

db.sensor_data.drop();

// TODO 4: Bucket Pattern으로 시간별 센서 데이터 저장
// 힌트: 1시간 단위로 데이터를 묶어서 저장

const hourlyBucket = {
    // TODO: 필드 정의
    // sensorId: "sensor-001",
    // date: new Date("2024-02-04"),
    // hour: 10,                   // 10시 버킷
    // measurements: [             // 1시간 동안의 측정값
    //     { minute: 0, temperature: 23.5, humidity: 45 },
    //     { minute: 1, temperature: 23.6, humidity: 46 },
    //     // ... 최대 60개
    // ],
    // stats: {                    // 버킷 내 통계
    //     count: 60,
    //     avgTemperature: 23.5,
    //     minTemperature: 22.8,
    //     maxTemperature: 24.2
    // }
};

// db.sensor_data.insertOne(hourlyBucket);

// TODO 5: 새 측정값 추가 (upsert 활용)
// 힌트: 해당 시간 버킷이 없으면 생성, 있으면 $push

function recordMeasurement(sensorId, timestamp, temperature, humidity) {
    const date = new Date(timestamp);
    const dateOnly = new Date(date.toISOString().split('T')[0]);
    const hour = date.getHours();
    const minute = date.getMinutes();

    // TODO: updateOne with upsert
    // db.sensor_data.updateOne(
    //     {
    //         sensorId: sensorId,
    //         date: dateOnly,
    //         hour: hour
    //     },
    //     {
    //         $push: {
    //             measurements: {
    //                 minute: minute,
    //                 temperature: temperature,
    //                 humidity: humidity,
    //                 timestamp: timestamp
    //             }
    //         },
    //         $inc: { "stats.count": 1 },
    //         $min: { "stats.minTemperature": temperature },
    //         $max: { "stats.maxTemperature": temperature }
    //     },
    //     { upsert: true }
    // );
}

// TODO 6: 특정 시간대 데이터 조회
// 힌트: 단일 Document로 1시간치 데이터 조회

// const hourData = db.sensor_data.findOne({
//     sensorId: "sensor-001",
//     date: new Date("2024-02-04"),
//     hour: 10
// });

// ===== PART 3: Computed Pattern =====
print("\n[ PART 3: Computed Pattern - 제품 통계 ]");

// TODO 7: 제품 판매 통계 사전 계산
// 힌트: 주문이 생성/업데이트될 때마다 통계 업데이트

const productWithStats = {
    // _id: ObjectId(),
    // name: "노트북",
    // price: 1500000,
    // salesStats: {              // Computed Pattern
    //     totalSold: 1520,
    //     totalRevenue: 2280000000,
    //     averageRating: 4.5,
    //     lastSaleDate: new Date(),
    //     lastUpdated: new Date()
    // }
};

// 주문 생성 시 salesStats 업데이트
function updateProductStats(productId, quantity, amount) {
    // db.products.updateOne(
    //     { _id: productId },
    //     {
    //         $inc: {
    //             "salesStats.totalSold": quantity,
    //             "salesStats.totalRevenue": amount
    //         },
    //         $set: {
    //             "salesStats.lastSaleDate": new Date(),
    //             "salesStats.lastUpdated": new Date()
    //         }
    //     }
    // );
}

print("\n미션:");
print("1. Subset Pattern으로 제품 리뷰 시스템 완성");
print("2. Bucket Pattern으로 센서 데이터 1일치 생성");
print("3. Computed Pattern으로 실시간 통계 업데이트");
print("4. 각 패턴의 장단점 정리");
