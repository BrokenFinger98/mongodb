/**
 * Chapter 05: Indexes - Geospatial Index
 *
 * 학습 목표:
 * - 구형(지구) 쿼리를 위한 2dsphere 인덱스 생성
 * - GeoJSON 형식으로 위치 데이터 저장
 * - $near로 근처 위치 쿼리
 * - $geoWithin으로 영역 내 위치 쿼리
 * - $geoNear 집계로 거리 계산
 */

// learning 데이터베이스로 전환
use learningdb;

print("\n=== 1. GeoJSON 형식 ===");

print("GeoJSON Point 형식:");
print("{");
print("  type: 'Point',");
print("  coordinates: [경도, 위도]  // [longitude, latitude] 순서가 중요함!");
print("}");
print("");
print("예제: 서울 시청");
print("  경도: 126.9780");
print("  위도: 37.5665");


print("\n=== 2. 테스트 데이터 준비 ===");

// places 컬렉션 삭제 및 재생성
db.places.drop();

print("\n서울 지역 카페와 레스토랑 삽입 중...");

db.places.insertMany([
  // 강남 지역
  {
    name: "스타벅스 강남점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [127.0276, 37.4979]  // 강남역
    },
    rating: 4.2,
    priceRange: "$$"
  },
  {
    name: "투썸플레이스 강남대로점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [127.0282, 37.4981]
    },
    rating: 4.0,
    priceRange: "$$"
  },
  {
    name: "한식당 강남본점",
    category: "restaurant",
    location: {
      type: "Point",
      coordinates: [127.0290, 37.4985]
    },
    rating: 4.5,
    priceRange: "$$$"
  },

  // 서울역 지역
  {
    name: "커피빈 서울역점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [126.9708, 37.5547]
    },
    rating: 3.9,
    priceRange: "$$"
  },
  {
    name: "이디야커피 서울역점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [126.9712, 37.5550]
    },
    rating: 3.8,
    priceRange: "$"
  },

  // 시청 지역
  {
    name: "스타벅스 시청점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [126.9780, 37.5665]  // 서울 시청
    },
    rating: 4.1,
    priceRange: "$$"
  },
  {
    name: "파스타 레스토랑",
    category: "restaurant",
    location: {
      type: "Point",
      coordinates: [126.9785, 37.5670]
    },
    rating: 4.3,
    priceRange: "$$$"
  },

  // 홍대 지역
  {
    name: "카페 홍대",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [126.9240, 37.5563]
    },
    rating: 4.4,
    priceRange: "$$"
  },
  {
    name: "피자집 홍대점",
    category: "restaurant",
    location: {
      type: "Point",
      coordinates: [126.9245, 37.5568]
    },
    rating: 4.0,
    priceRange: "$$"
  },

  // 잠실 지역
  {
    name: "롯데월드타워 카페",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [127.1025, 37.5125]
    },
    rating: 4.6,
    priceRange: "$$$"
  }
]);

print("삽입 완료!");
print(`전체 장소 수: ${db.places.countDocuments()}`);

// 샘플 문서 표시
print("\n샘플 문서:");
printjson(db.places.findOne());


print("\n=== 3. 2dsphere 인덱스 생성 ===");

// location 필드에 2dsphere 인덱스 생성
db.places.createIndex({ location: "2dsphere" }, { name: "location_2dsphere" });

print("'location' 필드에 2dsphere 인덱스 생성됨");
printjson(db.places.getIndexes().find(idx => idx.name === "location_2dsphere"));


print("\n=== 4. 근처 위치 찾기 ($near) ===");

// 현재 위치: 강남역
const gangnamStation = {
  type: "Point",
  coordinates: [127.0276, 37.4979]
};

print("\n1. 강남역에서 1km 이내의 장소 찾기:");
print("   위치: [127.0276, 37.4979]");

const nearbyPlaces = db.places.find({
  location: {
    $near: {
      $geometry: gangnamStation,
      $maxDistance: 1000  // 1000미터 = 1km
    }
  }
});

print(`   결과: ${nearbyPlaces.count()}`);
nearbyPlaces.forEach((place, idx) => {
  print(`   ${idx + 1}. ${place.name} (${place.category})`);
});

print("\n참고: $near는 거리순으로 정렬된 결과를 반환함 (가장 가까운 것부터)");


print("\n=== 5. 최소/최대 거리로 근처 찾기 ===");

// 현재 위치: 서울 시청
const seoulCityHall = {
  type: "Point",
  coordinates: [126.9780, 37.5665]
};

print("\n2. 서울 시청에서 500m-2km 거리의 카페 찾기:");
const nearbyWithRange = db.places.find({
  location: {
    $near: {
      $geometry: seoulCityHall,
      $minDistance: 500,   // 최소 500미터
      $maxDistance: 2000   // 최대 2킬로미터
    }
  },
  category: "cafe"
});

print(`   결과: ${nearbyWithRange.count()}`);
nearbyWithRange.forEach(place => {
  print(`   - ${place.name}`);
});


print("\n=== 6. 영역 내 찾기 ($geoWithin) ===");

// 직사각형 영역 정의 (폴리곤)
const gangnamArea = {
  type: "Polygon",
  coordinates: [[
    [127.020, 37.490],  // 왼쪽 하단 모서리
    [127.035, 37.490],  // 오른쪽 하단 모서리
    [127.035, 37.505],  // 오른쪽 상단 모서리
    [127.020, 37.505],  // 왼쪽 상단 모서리
    [127.020, 37.490]   // 폴리곤 닫기 (첫 번째 지점과 동일)
  ]]
};

print("\n3. 강남 직사각형 영역 내의 장소 찾기:");
const withinArea = db.places.find({
  location: {
    $geoWithin: {
      $geometry: gangnamArea
    }
  }
});

print(`   결과: ${withinArea.count()}`);
withinArea.forEach(place => {
  print(`   - ${place.name} (${place.category})`);
});

print("\n참고: $geoWithin은 정렬되지 않은 결과를 반환함");


print("\n=== 7. 원 내에서 찾기 ($geoWithin + $centerSphere) ===");

// 중심점과 반경
const centerPoint = [127.0276, 37.4979];  // 강남역
const radiusInKm = 2;
const radiusInRadians = radiusInKm / 6378.1;  // 지구 반경(km)

print("\n4. 강남역에서 2km 원 내의 장소 찾기:");
const withinCircle = db.places.find({
  location: {
    $geoWithin: {
      $centerSphere: [centerPoint, radiusInRadians]
    }
  }
});

print(`   결과: ${withinCircle.count()}`);
withinCircle.forEach(place => {
  print(`   - ${place.name}`);
});


print("\n=== 8. $geoNear 집계로 거리 계산 ===");

print("\n5. 강남역 근처 카페를 거리와 함께 찾기:");
const geoNearResults = db.places.aggregate([
  {
    $geoNear: {
      near: gangnamStation,
      distanceField: "distance",          // 거리를 저장할 필드
      maxDistance: 2000,                   // 2km
      query: { category: "cafe" },         // 추가 필터
      spherical: true,                     // 구형 계산 사용
      distanceMultiplier: 1                // 미터 단위 거리 (기본값)
    }
  },
  {
    $project: {
      name: 1,
      category: 1,
      rating: 1,
      distance: 1,
      distanceInKm: { $round: [{ $divide: ["$distance", 1000] }, 2] }
    }
  }
]);

print("   이름                        거리       평점");
print("   ─────────────────────────── ──────────  ──────");
geoNearResults.forEach(place => {
  const name = (place.name + " ".repeat(28)).substring(0, 28);
  const dist = (place.distanceInKm + "km" + " ".repeat(10)).substring(0, 10);
  print(`   ${name} ${dist}  ${place.rating}`);
});

print("\n참고: $geoNear는 집계 파이프라인에서 첫 번째 단계여야 함");


print("\n=== 9. 다른 쿼리와 결합 ===");

print("\n6. 1.5km 이내의 평점 높은(>= 4.0) 카페 찾기:");
const filteredGeoQuery = db.places.aggregate([
  {
    $geoNear: {
      near: gangnamStation,
      distanceField: "distance",
      maxDistance: 1500,
      query: {
        category: "cafe",
        rating: { $gte: 4.0 }
      },
      spherical: true
    }
  },
  {
    $project: {
      name: 1,
      rating: 1,
      priceRange: 1,
      distanceInKm: { $round: [{ $divide: ["$distance", 1000] }, 2] }
    }
  },
  {
    $sort: { rating: -1 }  // 평점으로 정렬
  }
]);

filteredGeoQuery.forEach(place => {
  print(`   - ${place.name}: ${place.rating}★, ${place.distanceInKm}km, ${place.priceRange}`);
});


print("\n=== 10. 2dsphere와 복합 인덱스 ===");

// 복합 인덱스 생성: category + location
db.places.createIndex({ category: 1, location: "2dsphere" }, { name: "category_location" });

print("\n복합 인덱스 생성됨: { category: 1, location: '2dsphere' }");

// 복합 인덱스를 사용한 쿼리
print("\n7. 서울 시청 근처 레스토랑 찾기 (복합 인덱스 사용):");
const compoundGeoQuery = db.places.find({
  category: "restaurant",
  location: {
    $near: {
      $geometry: seoulCityHall,
      $maxDistance: 3000
    }
  }
}).explain("executionStats");

print(`   사용된 인덱스: ${compoundGeoQuery.executionStats.executionStages.inputStage.indexName}`);
print(`   결과: ${db.places.find({
  category: "restaurant",
  location: {
    $near: {
      $geometry: seoulCityHall,
      $maxDistance: 3000
    }
  }
}).count()}`);


print("\n=== 11. 경로 저장 및 쿼리 (LineString) ===");

// routes 컬렉션 생성
db.routes.drop();

db.routes.insertOne({
  name: "Bus Route 146",
  route: {
    type: "LineString",
    coordinates: [
      [126.9780, 37.5665],  // 서울 시청
      [126.9850, 37.5700],  // 지점 1
      [127.0000, 37.5750],  // 지점 2
      [127.0276, 37.4979]   // 강남역
    ]
  }
});

// route에 2dsphere 인덱스 생성
db.routes.createIndex({ route: "2dsphere" });

print("\n8. 영역과 교차하는 경로 찾기:");
const intersectQuery = db.routes.find({
  route: {
    $geoIntersects: {
      $geometry: gangnamArea
    }
  }
});

print(`   결과: ${intersectQuery.count()}`);
intersectQuery.forEach(route => {
  print(`   - ${route.name}`);
});


print("\n=== 12. 성능 비교 ===");

// 성능 테스트를 위한 추가 데이터 삽입
print("\n성능 테스트를 위해 1,000개의 랜덤 위치 삽입 중...");

const randomPlaces = [];
for (let i = 1; i <= 1000; i++) {
  randomPlaces.push({
    name: `Place ${i}`,
    category: i % 2 === 0 ? "cafe" : "restaurant",
    location: {
      type: "Point",
      coordinates: [
        126.8 + Math.random() * 0.5,  // 경도: 126.8 - 127.3
        37.4 + Math.random() * 0.3     // 위도: 37.4 - 37.7
      ]
    }
  });

  if (randomPlaces.length === 100) {
    db.places.insertMany(randomPlaces);
    randomPlaces.length = 0;
  }
}
if (randomPlaces.length > 0) {
  db.places.insertMany(randomPlaces);
}

// 쿼리 성능 테스트
print("\n9. 5km 이내의 1000개 이상의 장소 쿼리:");
const perfTest = db.places.find({
  location: {
    $near: {
      $geometry: gangnamStation,
      $maxDistance: 5000
    }
  }
}).explain("executionStats");

print(`   단계: ${perfTest.executionStats.executionStages.stage}`);
print(`   실행 시간: ${perfTest.executionStats.executionTimeMillis}ms`);
print(`   결과: ${perfTest.executionStats.nReturned}`);


print("\n=== 13. 모범 사례 ===");

print("\n1. 위치 데이터에는 GeoJSON 형식 사용");
print("2. 좌표 순서: [경도, 위도] (위도, 경도가 아님)");
print("3. 구형 쿼리를 위해 2dsphere 인덱스 생성");
print("4. 근접 쿼리에는 $near 사용 (거리순 정렬)");
print("5. 영역 쿼리에는 $geoWithin 사용 (정렬 안됨)");
print("6. 거리 값을 얻으려면 $geoNear 집계 사용");
print("7. 필터링된 지오 쿼리를 위해 복합 인덱스와 결합");
print("8. 거리는 기본적으로 미터 단위");
print("9. $geoNear에서 항상 spherical: true 지정");


print("\n=== 14. 흔한 실수 ===");

print("\n흔한 실수: 잘못된 좌표 순서");
print("  ✗ coordinates: [위도, 경도]   // 잘못됨");
print("  ✓ coordinates: [경도, 위도]   // 올바름");
print("");
print("흔한 실수: 폴리곤 닫기 잊어버림");
print("  ✗ [[point1], [point2], [point3]]       // 잘못됨");
print("  ✓ [[point1], [point2], [point3], [point1]] // 올바름 (폴리곤 닫기)");


print("\n=== 요약 ===");
print("1. 구형(지구) 기하학 쿼리를 위한 2dsphere 인덱스");
print("2. GeoJSON 형식으로 위치 저장");
print("3. $near: 근처 위치 찾기 (거리순 정렬)");
print("4. $geoWithin: 영역 내 위치 찾기");
print("5. $geoNear: 거리 계산을 포함한 집계");
print("6. 좌표 순서: [경도, 위도]");
print("7. 복합 인덱스와 결합 가능");
print("8. Point, LineString, Polygon 기하학 지원");


print("\n=== 정리 (선택사항) ===");
print("테스트 데이터를 정리하려면 실행:");
print("  db.places.drop();");
print("  db.routes.drop();");
