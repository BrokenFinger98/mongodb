/**
 * 솔루션: Hashed vs Ranged Shard Key 비교 실습
 *
 * 이 솔루션에서 배우는 것:
 * - Hashed Sharding의 균등 분산 메커니즘
 * - Ranged Sharding의 범위 쿼리 최적화
 * - Targeted Query와 Broadcast Query의 차이
 * - explain()으로 쿼리 실행 계획 분석
 */

// ============================================
// Step 1: users 컬렉션 Hashed Sharding 설정
// ============================================

// mongos에 접속:
// docker exec -it mongos-router mongosh --port 27017

// Hashed Sharding 설정
sh.shardCollection("testdb.users", { userId: "hashed" })

// 예상 출력:
// {
//   collectionsharded: 'testdb.users',
//   ok: 1
// }

// 설정 확인
sh.status()

// 출력:
// testdb.users
//   shard key: { "userId": "hashed" }
//   unique: false
//   balancing: true
//   chunks:
//     shard1ReplSet  1
//     shard2ReplSet  1

// ============================================
// Step 2: users 데이터 삽입
// ============================================

use testdb

print("10,000개 사용자 데이터 삽입 중...")
for (let i = 1; i <= 10000; i++) {
    db.users.insertOne({
        userId: i,
        name: `User-${i}`,
        email: `user${i}@test.com`,
        age: 20 + (i % 50),
        createdAt: new Date()
    })

    if (i % 1000 === 0) {
        print(`${i}개 삽입 완료...`)
    }
}

print(`총 ${db.users.countDocuments()}개 삽입 완료`)
// 출력: 총 10000개 삽입 완료

// ============================================
// Step 3: users Shard 분산 확인
// ============================================

db.users.getShardDistribution()

// 예상 출력:
// Shard shard1ReplSet at shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   data: 0.5MB   docs: 4987   chunks: 4
//   estimated data per chunk: 0.125MB
//   estimated docs per chunk: 1246
//
// Shard shard2ReplSet at shard2ReplSet/shard2-server1:27017,shard2-server2:27017
//   data: 0.5MB   docs: 5013   chunks: 4
//   estimated data per chunk: 0.125MB
//   estimated docs per chunk: 1253
//
// Totals
//   data: 1MB     docs: 10000  chunks: 8
//   Shard shard1ReplSet contains 49.87% data, 49.87% docs in cluster
//   Shard shard2ReplSet contains 50.13% data, 50.13% docs in cluster

// 결론: Hashed Sharding은 거의 균등하게 분산 (약 50:50)

// ============================================
// Step 4: orders 컬렉션 Ranged Sharding 설정
// ============================================

// Compound Key로 Ranged Sharding 설정
sh.shardCollection("testdb.orders", { country: 1, timestamp: 1 })

// 예상 출력:
// {
//   collectionsharded: 'testdb.orders',
//   ok: 1
// }

// 설정 확인
sh.status()

// 출력:
// testdb.orders
//   shard key: { "country": 1, "timestamp": 1 }
//   unique: false
//   balancing: true
//   chunks:
//     shard1ReplSet  1

// ============================================
// Step 5: orders 데이터 삽입
// ============================================

print("10,000개 주문 데이터 삽입 중...")
const countries = ["KR", "US", "JP", "CN", "EU"]

for (let i = 1; i <= 10000; i++) {
    db.orders.insertOne({
        orderId: i,
        country: countries[i % countries.length],
        customerId: Math.floor(Math.random() * 1000) + 1,
        amount: Math.floor(Math.random() * 100000) + 1000,
        timestamp: new Date(Date.now() - Math.random() * 86400000 * 30)  // 최근 30일
    })

    if (i % 1000 === 0) {
        print(`${i}개 삽입 완료...`)
    }
}

print(`총 ${db.orders.countDocuments()}개 삽입 완료`)
// 출력: 총 10000개 삽입 완료

// ============================================
// Step 6: orders Shard 분산 확인
// ============================================

db.orders.getShardDistribution()

// 예상 출력 (country 분포에 따라 다름):
// Shard shard1ReplSet at shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   data: 0.52MB   docs: 5234   chunks: 5
//
// Shard shard2ReplSet at shard2ReplSet/shard2-server1:27017,shard2-server2:27017
//   data: 0.48MB   docs: 4766   chunks: 3
//
// Totals
//   data: 1MB     docs: 10000  chunks: 8

// 결론: Ranged Sharding은 데이터 분포에 따라 약간 불균등할 수 있음

// ============================================
// Step 7: Hashed Sharding - Targeted Query
// ============================================

print("\n=== Hashed Sharding - Targeted Query (점 쿼리) ===\n")

let explain1 = db.users.find({ userId: 5000 }).explain("executionStats")

print(`쿼리: db.users.find({ userId: 5000 })`)
print(`실행된 Shard 개수: ${explain1.queryPlanner.winningPlan.shards.length}`)
print(`반환된 문서 수: ${explain1.executionStats.nReturned}`)
print(`검사한 문서 수: ${explain1.executionStats.totalDocsExamined}`)
print(`실행 시간: ${explain1.executionStats.executionTimeMillis}ms`)

// 예상 출력:
// 실행된 Shard 개수: 1
// 반환된 문서 수: 1
// 검사한 문서 수: 1
// 실행 시간: 1~5ms

// 결론: Shard Key (userId)가 쿼리에 포함되어 Targeted Query 실행

// ============================================
// Step 8: Hashed Sharding - Broadcast Query
// ============================================

print("\n=== Hashed Sharding - Broadcast Query (범위 쿼리) ===\n")

let explain2 = db.users.find({ userId: { $gte: 1000, $lte: 2000 } }).explain("executionStats")

print(`쿼리: db.users.find({ userId: { $gte: 1000, $lte: 2000 } })`)
print(`실행된 Shard 개수: ${explain2.queryPlanner.winningPlan.shards.length}`)
print(`반환된 문서 수: ${explain2.executionStats.nReturned}`)
print(`검사한 문서 수: ${explain2.executionStats.totalDocsExamined}`)
print(`실행 시간: ${explain2.executionStats.executionTimeMillis}ms`)

// 예상 출력:
// 실행된 Shard 개수: 2 (모든 Shard)
// 반환된 문서 수: 1001
// 검사한 문서 수: 10000 (전체 스캔)
// 실행 시간: 50~100ms

// 결론: 해시 값이 연속되지 않아 범위 쿼리는 모든 Shard 조회 (비효율적)

// ============================================
// Step 9: Ranged Sharding - Targeted Query
// ============================================

print("\n=== Ranged Sharding - Targeted Query (범위 쿼리) ===\n")

let explain3 = db.orders.find({
    country: "KR",
    timestamp: { $gte: new Date("2024-01-01") }
}).explain("executionStats")

print(`쿼리: db.orders.find({ country: "KR", timestamp: { $gte: ... } })`)
print(`실행된 Shard 개수: ${explain3.queryPlanner.winningPlan.shards.length}`)
print(`반환된 문서 수: ${explain3.executionStats.nReturned}`)
print(`실행 시간: ${explain3.executionStats.executionTimeMillis}ms`)

// 예상 출력:
// 실행된 Shard 개수: 1 (KR 데이터가 있는 Shard만)
// 반환된 문서 수: N개
// 실행 시간: 10~30ms

// 결론: Shard Key (country + timestamp)가 쿼리에 포함되어 Targeted Query 실행

// ============================================
// Step 10: Ranged Sharding - Broadcast Query
// ============================================

print("\n=== Ranged Sharding - Broadcast Query (Shard Key 없음) ===\n")

let explain4 = db.orders.find({ amount: { $gte: 50000 } }).explain("executionStats")

print(`쿼리: db.orders.find({ amount: { $gte: 50000 } })`)
print(`실행된 Shard 개수: ${explain4.queryPlanner.winningPlan.shards.length}`)
print(`반환된 문서 수: ${explain4.executionStats.nReturned}`)
print(`실행 시간: ${explain4.executionStats.executionTimeMillis}ms`)

// 예상 출력:
// 실행된 Shard 개수: 2 (모든 Shard)
// 반환된 문서 수: N개
// 실행 시간: 50~100ms

// 결론: Shard Key (country, timestamp)가 쿼리에 없어 모든 Shard 조회 (비효율적)

// ============================================
// Step 11: 성능 비교 - Hashed vs Ranged
// ============================================

print("\n=== 성능 비교 ===\n")

// Hashed - 점 쿼리 1,000개
let start = Date.now()
for (let i = 1; i <= 1000; i++) {
    db.users.findOne({ userId: i })
}
let hashedTime = Date.now() - start
print(`Hashed 점 쿼리 1,000개: ${hashedTime}ms`)

// Ranged - 범위 쿼리
start = Date.now()
db.orders.find({
    country: "KR",
    timestamp: { $gte: new Date("2024-01-01") }
}).limit(1000).toArray()
let rangedTime = Date.now() - start
print(`Ranged 범위 쿼리 (Targeted): ${rangedTime}ms`)

// Hashed - 범위 쿼리 (비효율적)
start = Date.now()
db.users.find({ userId: { $gte: 1, $lte: 1000 } }).toArray()
let hashedRangeTime = Date.now() - start
print(`Hashed 범위 쿼리 (Broadcast): ${hashedRangeTime}ms`)

print("\n결론:")
print(`- Hashed 점 쿼리: 빠름 (${hashedTime}ms)`)
print(`- Ranged 범위 쿼리: 빠름 (${rangedTime}ms)`)
print(`- Hashed 범위 쿼리: 느림 (${hashedRangeTime}ms, ${(hashedRangeTime/rangedTime).toFixed(1)}배)`)

// ============================================
// Step 12: Chunk 분포 확인
// ============================================

print("\n=== Chunk 분포 ===\n")

use config

// users (Hashed) Chunk 개수
let usersChunks = db.chunks.find({ ns: "testdb.users" }).count()
print(`users (Hashed) 총 Chunk 개수: ${usersChunks}`)

// orders (Ranged) Chunk 개수
let ordersChunks = db.chunks.find({ ns: "testdb.orders" }).count()
print(`orders (Ranged) 총 Chunk 개수: ${ordersChunks}`)

// Shard별 Chunk 개수 집계 (users)
print("\nusers Shard별 Chunk 분포:")
db.chunks.aggregate([
    { $match: { ns: "testdb.users" } },
    { $group: { _id: "$shard", count: { $sum: 1 } } }
]).forEach(result => {
    print(`  ${result._id}: ${result.count}개`)
})

// Shard별 Chunk 개수 집계 (orders)
print("\norders Shard별 Chunk 분포:")
db.chunks.aggregate([
    { $match: { ns: "testdb.orders" } },
    { $group: { _id: "$shard", count: { $sum: 1 } } }
]).forEach(result => {
    print(`  ${result._id}: ${result.count}개`)
})

// ============================================
// Hashed vs Ranged 비교 정리
// ============================================

print("\n=== Hashed vs Ranged 비교 정리 ===\n")

const comparison = [
    {
        항목: "쓰기 분산",
        Hashed: "매우 우수 (균등 분산)",
        Ranged: "주의 필요 (단조 증가 키는 핫스팟)"
    },
    {
        항목: "점 쿼리",
        Hashed: "효율적 (Targeted Query)",
        Ranged: "효율적 (Targeted Query)"
    },
    {
        항목: "범위 쿼리",
        Hashed: "비효율적 (Broadcast Query)",
        Ranged: "효율적 (Targeted Query)"
    },
    {
        항목: "정렬",
        Hashed: "불가능 (해시 값 랜덤)",
        Ranged: "가능 (Shard Key 순서)"
    },
    {
        항목: "Chunk 분할",
        Hashed: "자동 균등 분할",
        Ranged: "데이터 분포에 따라 불균등"
    },
    {
        항목: "사용 사례",
        Hashed: "균등 분산 우선 (IoT, 로그)",
        Ranged: "범위 쿼리 많음 (시계열, 지역별)"
    }
]

comparison.forEach(item => {
    print(`\n${item.항목}:`)
    print(`  Hashed: ${item.Hashed}`)
    print(`  Ranged: ${item.Ranged}`)
})

// ============================================
// 핵심 정리
// ============================================

/*
1. Hashed Sharding
   - 장점: 균등 분산, 단조 증가 키도 안전
   - 단점: 범위 쿼리 비효율적, 정렬 불가
   - 추천: 균등 분산이 최우선 (IoT, 로그, 사용자 활동)

2. Ranged Sharding
   - 장점: 범위 쿼리 효율적, 정렬 가능
   - 단점: 단조 증가 키는 핫스팟, Chunk 불균등 가능
   - 추천: 범위 쿼리 많음 (시계열, 지역별 데이터)

3. Targeted Query vs Broadcast Query
   - Targeted Query: Shard Key가 쿼리에 포함, 특정 Shard만 조회
   - Broadcast Query: Shard Key가 없음, 모든 Shard 조회 (비효율적)
   - 성능 차이: Targeted는 Broadcast 대비 10~100배 빠름

4. Shard Key 선택 전략
   - 쿼리 패턴 분석: 80% 쿼리에 포함되는 필드 선택
   - 카디널리티: 고유값이 많을수록 좋음
   - 쓰기 분산: 단조 증가 피하거나 Compound Key 사용
   - Compound Key: { category: 1, timestamp: 1 } (범위 + 분산)

5. explain() 분석 포인트
   - queryPlanner.winningPlan.shards.length: 조회된 Shard 개수
   - executionStats.nReturned: 반환된 문서 수
   - executionStats.totalDocsExamined: 검사한 문서 수
   - executionStats.executionTimeMillis: 실행 시간

실전 팁:
- 대부분의 경우 Compound Key 사용 권장 ({ category: 1, userId: 1 })
- 균등 분산 + 범위 쿼리: Hashed Compound Key ({ category: "hashed", timestamp: 1 })
- Shard Key는 변경 불가능하므로 신중히 선택
- 모니터링: db.collection.getShardDistribution(), explain("executionStats")
*/
