/**
 * 해답 04: Text & Geospatial Index - 특수 인덱스 활용
 *
 * 학습 포인트:
 * - Text Index로 전문 검색 구현
 * - 가중치로 필드별 중요도 설정
 * - 2dsphere Index로 위치 기반 쿼리
 * - $near, $geoWithin, $geoNear 활용
 */

// ===== Part 1: Text Index =====

// 1. Text Index 생성 (가중치 포함)
db.articles.createIndex(
    {
        title: "text",
        content: "text"
    },
    {
        weights: {
            title: 10,      // title이 content보다 2배 중요
            content: 5
        },
        name: "article_text_idx"
    }
)

/**
 * 설명:
 * - "text" 타입으로 Text Index 생성
 * - weights: 필드별 중요도 (기본값 1)
 * - title: 10, content: 5 → title이 2배 중요
 * - 컬렉션당 하나의 Text Index만 허용
 */


// 2. 키워드 검색 (관련도 정렬)
db.articles.find(
    { $text: { $search: "인덱스" } },
    { score: { $meta: "textScore" } }  // 관련도 스코어 포함
).sort({ score: { $meta: "textScore" } })  // 스코어 내림차순

/**
 * 결과:
 * [
 *   {
 *     _id: ObjectId("..."),
 *     title: "MongoDB 인덱스 완벽 가이드",      // title에 매칭 (가중치 10)
 *     content: "...",
 *     score: 15.5
 *   },
 *   {
 *     _id: ObjectId("..."),
 *     title: "데이터베이스 성능 튜닝",
 *     content: "...인덱스는 중요합니다...",     // content에 매칭 (가중치 5)
 *     score: 7.2
 *   }
 * ]
 *
 * 설명:
 * - $text: 전문 검색 연산자
 * - $search: 검색 키워드
 * - $meta: "textScore" - 관련도 스코어 (가중치 반영)
 * - 스코어가 높을수록 관련도 높음
 */


// 3. 구문 검색 (정확한 구문 매칭)
db.articles.find({
    $text: { $search: "\"mongodb index\"" }  // 따옴표로 구문 지정
})

/**
 * 설명:
 * - 따옴표("")로 감싸면 정확한 구문 검색
 * - "mongodb index"가 정확히 이 순서로 있는 문서만 매칭
 * - "index mongodb"는 매칭 안 됨
 */


// 4. 특정 단어 제외 (- 연산자)
db.articles.find({
    $text: { $search: "mongodb -mysql" }  // mongodb 포함, mysql 제외
})

/**
 * 설명:
 * - - (마이너스)로 특정 단어 제외
 * - "mongodb"는 포함하되 "mysql"은 제외
 * - 여러 단어 제외 가능: "mongodb -mysql -postgres"
 */


// 추가 예제: 복합 검색
// "database"와 "index" 모두 포함, "sql" 제외, 정확한 구문 "mongodb tutorial"
db.articles.find({
    $text: { $search: "database index -sql \"mongodb tutorial\"" }
}, { score: { $meta: "textScore" } })
.sort({ score: { $meta: "textScore" } })
.limit(10)

/**
 * Text Search 언어 지원:
 * - 기본값: english
 * - 한국어: 단어 단위 분리 (형태소 분석 제한적)
 * - 언어 설정: default_language 옵션
 */
db.articles.createIndex(
    { content: "text" },
    { default_language: "korean" }
)


// ===== Part 2: Geospatial Index =====

// 1. 2dsphere 인덱스 생성
db.places.createIndex({ location: "2dsphere" })

/**
 * 설명:
 * - "2dsphere": 구면 기하학 (지구 표면)
 * - GeoJSON 형식 필요: { type: "Point", coordinates: [경도, 위도] }
 * - 실제 거리 계산 (미터 단위)
 */


// 2. 반경 내 검색 ($near) - 강남역 1km 이내 카페
db.places.find({
    category: "cafe",
    location: {
        $near: {
            $geometry: {
                type: "Point",
                coordinates: [127.0276, 37.4979]  // [경도, 위도]
            },
            $maxDistance: 1000  // 1km = 1000m
        }
    }
})

/**
 * 결과:
 * - 거리순으로 자동 정렬 (가까운 순)
 * - sort() 사용 불가 ($near는 항상 거리순)
 *
 * 설명:
 * - $near: 특정 지점 근처 검색
 * - $geometry: GeoJSON 형식 좌표
 * - $maxDistance: 최대 거리 (미터)
 * - $minDistance: 최소 거리 (옵션)
 */


// 3. 영역 내 검색 ($geoWithin) - Polygon 내부
db.places.find({
    location: {
        $geoWithin: {
            $geometry: {
                type: "Polygon",
                coordinates: [[
                    [127.00, 37.50],  // 좌하단
                    [127.10, 37.50],  // 우하단
                    [127.10, 37.55],  // 우상단
                    [127.00, 37.55],  // 좌상단
                    [127.00, 37.50]   // 닫기 (첫 점과 동일)
                ]]
            }
        }
    }
})

/**
 * 설명:
 * - $geoWithin: 특정 영역 내 검색
 * - Polygon: 다각형 영역 정의
 * - coordinates 배열: [외부 링, 내부 구멍(옵션)]
 * - 첫 점과 마지막 점 동일 (폐곡선)
 *
 * 다른 도형:
 * - Circle (원): $centerSphere
 * - Box (사각형): $box
 */

// Circle 예시 (반경 내 검색의 다른 방법)
db.places.find({
    location: {
        $geoWithin: {
            $centerSphere: [
                [127.0276, 37.4979],  // 중심점 [경도, 위도]
                1 / 6378.1            // 반경 (라디안 단위, 1km)
            ]
        }
    }
})
// 1km = 1 / 지구 반경(6378.1km)


// 4. Aggregation으로 거리 계산 ($geoNear)
db.places.aggregate([
    {
        $geoNear: {
            near: {
                type: "Point",
                coordinates: [127.0276, 37.4979]  // 강남역
            },
            distanceField: "distance",    // 거리 필드명
            maxDistance: 5000,             // 5km
            query: { category: "cafe" },   // 추가 필터
            spherical: true                // 구면 계산
        }
    },
    {
        $project: {
            name: 1,
            category: 1,
            distance: 1,
            distanceKm: {
                $divide: ["$distance", 1000]  // 미터 → 킬로미터
            }
        }
    },
    {
        $limit: 10
    }
])

/**
 * 결과:
 * [
 *   {
 *     _id: ObjectId("..."),
 *     name: "스타벅스 강남점",
 *     category: "cafe",
 *     distance: 150,        // 미터 단위
 *     distanceKm: 0.15      // 킬로미터 단위
 *   },
 *   ...
 * ]
 *
 * 설명:
 * - $geoNear: Aggregation 첫 스테이지로만 사용 가능
 * - distanceField: 거리를 저장할 필드명
 * - query: 추가 필터 조건
 * - spherical: true (2dsphere 인덱스 사용)
 * - 자동으로 거리순 정렬
 */


/**
 * 좌표 형식 정리:
 *
 * GeoJSON (2dsphere 인덱스):
 * {
 *   type: "Point",
 *   coordinates: [경도(longitude), 위도(latitude)]
 * }
 *
 * 주의: 경도가 먼저, 위도가 나중 (lon, lat)
 * - 강남역: [127.0276, 37.4979]
 * - 서울시청: [126.9780, 37.5665]
 *
 * Legacy 형식 (2d 인덱스):
 * [경도, 위도]  // 배열로만 표현
 */


/**
 * 거리 단위:
 * - $near, $geoNear: 미터 (m)
 * - $centerSphere: 라디안 (radian)
 *   - 킬로미터 → 라디안: km / 6378.1
 *   - 1km = 1 / 6378.1 radian
 */


/**
 * Geospatial Index 타입 비교:
 *
 * | 타입 | 좌표계 | 형식 | 사용 사례 |
 * |------|--------|------|----------|
 * | 2dsphere | 구면 | GeoJSON | 실제 지구 표면 (권장) |
 * | 2d | 평면 | [x, y] | 평면 좌표계, 게임 맵 |
 *
 * 권장: 2dsphere + GeoJSON 형식
 */


/**
 * 실전 예제: 현재 위치에서 가장 가까운 카페 5개
 */
const myLocation = [127.0276, 37.4979];  // 강남역

db.places.aggregate([
    {
        $geoNear: {
            near: { type: "Point", coordinates: myLocation },
            distanceField: "distance",
            query: { category: "cafe" },
            spherical: true
        }
    },
    {
        $project: {
            name: 1,
            address: 1,
            distance: 1,
            distanceKm: { $round: [{ $divide: ["$distance", 1000] }, 2] }
        }
    },
    { $limit: 5 }
])

/**
 * Text Index vs Geospatial Index 조합:
 */
// 텍스트 검색 + 위치 필터
db.places.find({
    $text: { $search: "스타벅스" },
    location: {
        $near: {
            $geometry: { type: "Point", coordinates: [127.0276, 37.4979] },
            $maxDistance: 2000  // 2km 이내
        }
    }
})
// 강남역 2km 이내의 "스타벅스"를 검색
