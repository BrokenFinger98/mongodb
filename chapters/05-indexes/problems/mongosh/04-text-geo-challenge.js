/**
 * 문제 04: Text & Geospatial Index - 특수 인덱스 활용
 * 난이도: ⭐⭐⭐
 *
 * 요구사항:
 *
 * Part 1: Text Index (전문 검색)
 *
 * articles 컬렉션 구조:
 * {
 *   title: "MongoDB 인덱스 완벽 가이드",
 *   content: "인덱스는 쿼리 성능을 향상시킵니다...",
 *   author: "홍길동",
 *   tags: ["mongodb", "database", "index"]
 * }
 *
 * 작업:
 * 1. title과 content 필드에 Text Index 생성
 *    - title은 content보다 2배 중요 (가중치 설정)
 *
 * 2. "인덱스" 키워드로 검색
 *    - 관련도 스코어 포함
 *    - 스코어 내림차순 정렬
 *
 * 3. "mongodb index" 구문 검색 (따옴표 사용)
 *
 * 4. "mongodb"는 포함하되 "mysql"은 제외
 *
 * Part 2: Geospatial Index (위치 기반)
 *
 * places 컬렉션 구조:
 * {
 *   name: "스타벅스 강남점",
 *   location: {
 *     type: "Point",
 *     coordinates: [127.0276, 37.4979]  // [경도, 위도]
 *   },
 *   category: "cafe"
 * }
 *
 * 작업:
 * 1. location 필드에 2dsphere 인덱스 생성
 *
 * 2. 강남역(127.0276, 37.4979)에서 1km 이내 카페 검색
 *    - $near 연산자 사용
 *    - 거리순 자동 정렬
 *
 * 3. 특정 영역(Polygon) 내 장소 검색
 *    - $geoWithin 연산자 사용
 *
 * 4. Aggregation으로 거리 계산
 *    - $geoNear 스테이지 사용
 *    - distance 필드 포함하여 결과 반환
 *
 * 힌트:
 * - Text Index는 컬렉션당 하나만 생성 가능
 * - weights 옵션으로 필드별 가중치 설정
 * - $text 연산자로 검색
 * - $meta: "textScore"로 관련도 스코어 조회
 * - GeoJSON 형식: { type: "Point", coordinates: [경도, 위도] }
 * - 거리는 미터 단위
 *
 * 정답: /Users/yu-sun00/Desktop/mongodb/chapters/05-indexes/solutions/mongosh/04-text-geo-challenge.js
 */

// ===== Part 1: Text Index =====

// 1. Text Index 생성 (가중치 포함)
// TODO: title과 content 필드에 Text Index 생성


// 2. 키워드 검색 (관련도 정렬)
// TODO: "인덱스" 검색


// 3. 구문 검색
// TODO: "mongodb index" 구문 검색


// 4. 특정 단어 제외
// TODO: "mongodb" 포함, "mysql" 제외


// ===== Part 2: Geospatial Index =====

// 1. 2dsphere 인덱스 생성
// TODO: location 필드에 인덱스 생성


// 2. 반경 내 검색 ($near)
// TODO: 강남역 1km 이내 카페


// 3. 영역 내 검색 ($geoWithin)
// TODO: Polygon 영역 내 장소


// 4. 거리 계산 (Aggregation)
// TODO: $geoNear로 거리 포함하여 조회
