/**
 * Chapter 05: Indexes - Geospatial Index
 *
 * Learning objectives:
 * - Create 2dsphere index for spherical (Earth) queries
 * - Store location data in GeoJSON format
 * - Query nearby locations with $near
 * - Query locations within area with $geoWithin
 * - Calculate distances with $geoNear aggregation
 */

// Switch to learning database
use learningdb;

print("\n=== 1. GeoJSON Format ===");

print("GeoJSON Point format:");
print("{");
print("  type: 'Point',");
print("  coordinates: [longitude, latitude]  // [경도, 위도] order is important!");
print("}");
print("");
print("Example: Seoul City Hall");
print("  Longitude: 126.9780");
print("  Latitude:  37.5665");


print("\n=== 2. Prepare Test Data ===");

// Drop and recreate places collection
db.places.drop();

print("\nInserting Seoul area cafes and restaurants...");

db.places.insertMany([
  // Gangnam area
  {
    name: "스타벅스 강남점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [127.0276, 37.4979]  // Gangnam Station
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

  // Seoul Station area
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

  // City Hall area
  {
    name: "스타벅스 시청점",
    category: "cafe",
    location: {
      type: "Point",
      coordinates: [126.9780, 37.5665]  // Seoul City Hall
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

  // Hongdae area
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

  // Jamsil area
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

print("Insert completed!");
print(`Total places: ${db.places.countDocuments()}`);

// Show sample document
print("\nSample document:");
printjson(db.places.findOne());


print("\n=== 3. Create 2dsphere Index ===");

// Create 2dsphere index on location field
db.places.createIndex({ location: "2dsphere" }, { name: "location_2dsphere" });

print("2dsphere index created on 'location' field");
printjson(db.places.getIndexes().find(idx => idx.name === "location_2dsphere"));


print("\n=== 4. Find Nearby Locations ($near) ===");

// Current location: Gangnam Station
const gangnamStation = {
  type: "Point",
  coordinates: [127.0276, 37.4979]
};

print("\n1. Find places within 1km of Gangnam Station:");
print("   Location: [127.0276, 37.4979]");

const nearbyPlaces = db.places.find({
  location: {
    $near: {
      $geometry: gangnamStation,
      $maxDistance: 1000  // 1000 meters = 1km
    }
  }
});

print(`   Results: ${nearbyPlaces.count()}`);
nearbyPlaces.forEach((place, idx) => {
  print(`   ${idx + 1}. ${place.name} (${place.category})`);
});

print("\nNote: $near returns results sorted by distance (nearest first)");


print("\n=== 5. Find Nearby with Min/Max Distance ===");

// Current location: Seoul City Hall
const seoulCityHall = {
  type: "Point",
  coordinates: [126.9780, 37.5665]
};

print("\n2. Find cafes 500m-2km from Seoul City Hall:");
const nearbyWithRange = db.places.find({
  location: {
    $near: {
      $geometry: seoulCityHall,
      $minDistance: 500,   // minimum 500 meters
      $maxDistance: 2000   // maximum 2 kilometers
    }
  },
  category: "cafe"
});

print(`   Results: ${nearbyWithRange.count()}`);
nearbyWithRange.forEach(place => {
  print(`   - ${place.name}`);
});


print("\n=== 6. Find Within Area ($geoWithin) ===");

// Define rectangular area (polygon)
const gangnamArea = {
  type: "Polygon",
  coordinates: [[
    [127.020, 37.490],  // Bottom-left corner
    [127.035, 37.490],  // Bottom-right corner
    [127.035, 37.505],  // Top-right corner
    [127.020, 37.505],  // Top-left corner
    [127.020, 37.490]   // Close the polygon (same as first point)
  ]]
};

print("\n3. Find places within Gangnam rectangular area:");
const withinArea = db.places.find({
  location: {
    $geoWithin: {
      $geometry: gangnamArea
    }
  }
});

print(`   Results: ${withinArea.count()}`);
withinArea.forEach(place => {
  print(`   - ${place.name} (${place.category})`);
});

print("\nNote: $geoWithin returns unordered results");


print("\n=== 7. Find Within Circle ($geoWithin + $centerSphere) ===");

// Center point and radius
const centerPoint = [127.0276, 37.4979];  // Gangnam Station
const radiusInKm = 2;
const radiusInRadians = radiusInKm / 6378.1;  // Earth radius in km

print("\n4. Find places within 2km circle of Gangnam Station:");
const withinCircle = db.places.find({
  location: {
    $geoWithin: {
      $centerSphere: [centerPoint, radiusInRadians]
    }
  }
});

print(`   Results: ${withinCircle.count()}`);
withinCircle.forEach(place => {
  print(`   - ${place.name}`);
});


print("\n=== 8. Calculate Distance with $geoNear Aggregation ===");

print("\n5. Find cafes near Gangnam Station with distance:");
const geoNearResults = db.places.aggregate([
  {
    $geoNear: {
      near: gangnamStation,
      distanceField: "distance",          // Field to store distance
      maxDistance: 2000,                   // 2km
      query: { category: "cafe" },         // Additional filter
      spherical: true,                     // Use spherical calculation
      distanceMultiplier: 1                // Distance in meters (default)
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

print("   Name                        Distance   Rating");
print("   ─────────────────────────── ──────────  ──────");
geoNearResults.forEach(place => {
  const name = (place.name + " ".repeat(28)).substring(0, 28);
  const dist = (place.distanceInKm + "km" + " ".repeat(10)).substring(0, 10);
  print(`   ${name} ${dist}  ${place.rating}`);
});

print("\nNote: $geoNear must be the FIRST stage in aggregation pipeline");


print("\n=== 9. Combine with Other Queries ===");

print("\n6. Find highly-rated (>= 4.0) cafes within 1.5km:");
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
    $sort: { rating: -1 }  // Sort by rating
  }
]);

filteredGeoQuery.forEach(place => {
  print(`   - ${place.name}: ${place.rating}★, ${place.distanceInKm}km, ${place.priceRange}`);
});


print("\n=== 10. Compound Index with 2dsphere ===");

// Create compound index: category + location
db.places.createIndex({ category: 1, location: "2dsphere" }, { name: "category_location" });

print("\nCompound index created: { category: 1, location: '2dsphere' }");

// Query using compound index
print("\n7. Find restaurants near Seoul City Hall (using compound index):");
const compoundGeoQuery = db.places.find({
  category: "restaurant",
  location: {
    $near: {
      $geometry: seoulCityHall,
      $maxDistance: 3000
    }
  }
}).explain("executionStats");

print(`   Index Used: ${compoundGeoQuery.executionStats.executionStages.inputStage.indexName}`);
print(`   Results: ${db.places.find({
  category: "restaurant",
  location: {
    $near: {
      $geometry: seoulCityHall,
      $maxDistance: 3000
    }
  }
}).count()}`);


print("\n=== 11. Store and Query Routes (LineString) ===");

// Create routes collection
db.routes.drop();

db.routes.insertOne({
  name: "Bus Route 146",
  route: {
    type: "LineString",
    coordinates: [
      [126.9780, 37.5665],  // Seoul City Hall
      [126.9850, 37.5700],  // Point 1
      [127.0000, 37.5750],  // Point 2
      [127.0276, 37.4979]   // Gangnam Station
    ]
  }
});

// Create 2dsphere index on route
db.routes.createIndex({ route: "2dsphere" });

print("\n8. Find routes intersecting with area:");
const intersectQuery = db.routes.find({
  route: {
    $geoIntersects: {
      $geometry: gangnamArea
    }
  }
});

print(`   Results: ${intersectQuery.count()}`);
intersectQuery.forEach(route => {
  print(`   - ${route.name}`);
});


print("\n=== 12. Performance Comparison ===");

// Insert more data for performance test
print("\nInserting 1,000 random locations for performance test...");

const randomPlaces = [];
for (let i = 1; i <= 1000; i++) {
  randomPlaces.push({
    name: `Place ${i}`,
    category: i % 2 === 0 ? "cafe" : "restaurant",
    location: {
      type: "Point",
      coordinates: [
        126.8 + Math.random() * 0.5,  // Longitude: 126.8 - 127.3
        37.4 + Math.random() * 0.3     // Latitude: 37.4 - 37.7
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

// Test query performance
print("\n9. Query 1000+ places within 5km:");
const perfTest = db.places.find({
  location: {
    $near: {
      $geometry: gangnamStation,
      $maxDistance: 5000
    }
  }
}).explain("executionStats");

print(`   Stage: ${perfTest.executionStats.executionStages.stage}`);
print(`   Execution Time: ${perfTest.executionStats.executionTimeMillis}ms`);
print(`   Results: ${perfTest.executionStats.nReturned}`);


print("\n=== 13. Best Practices ===");

print("\n1. Use GeoJSON format for location data");
print("2. Coordinates order: [longitude, latitude] (NOT lat, lng)");
print("3. Create 2dsphere index for spherical queries");
print("4. Use $near for proximity queries (sorted by distance)");
print("5. Use $geoWithin for area queries (unsorted)");
print("6. Use $geoNear aggregation to get distance values");
print("7. Combine with compound indexes for filtered geo queries");
print("8. Distances are in meters by default");
print("9. Always specify spherical: true in $geoNear");


print("\n=== 14. Common Mistakes ===");

print("\nCommon mistake: Wrong coordinate order");
print("  ✗ coordinates: [latitude, longitude]   // WRONG");
print("  ✓ coordinates: [longitude, latitude]   // CORRECT");
print("");
print("Common mistake: Forgetting to close polygon");
print("  ✗ [[point1], [point2], [point3]]       // WRONG");
print("  ✓ [[point1], [point2], [point3], [point1]] // CORRECT (close polygon)");


print("\n=== Summary ===");
print("1. 2dsphere index for spherical (Earth) geometry queries");
print("2. Store locations in GeoJSON format");
print("3. $near: Find nearby locations (sorted by distance)");
print("4. $geoWithin: Find locations within area");
print("5. $geoNear: Aggregation with distance calculation");
print("6. Coordinates order: [longitude, latitude]");
print("7. Can combine with compound indexes");
print("8. Supports Point, LineString, Polygon geometries");


print("\n=== Cleanup (Optional) ===");
print("To clean up test data, run:");
print("  db.places.drop();");
print("  db.routes.drop();");
