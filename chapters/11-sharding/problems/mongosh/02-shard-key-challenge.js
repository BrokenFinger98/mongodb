/**
 * 문제: Hashed vs Ranged Shard Key 비교 실습
 * 난이도: ⭐⭐⭐
 *
 * 학습 목표:
 * - Hashed Sharding의 균등 분산 특성 확인
 * - Ranged Sharding의 범위 쿼리 효율성 확인
 * - Targeted Query vs Broadcast Query 비교
 * - Shard Key 선택 기준 이해
 *
 * 요구사항:
 * 1. users 컬렉션을 Hashed Sharding으로 설정 (userId)
 * 2. orders 컬렉션을 Ranged Sharding으로 설정 (country + timestamp)
 * 3. 각 컬렉션에 10,000개 데이터 삽입
 * 4. Shard 분산 상태 확인
 * 5. Targeted Query와 Broadcast Query 성능 비교
 * 6. explain()으로 쿼리 실행 계획 분석
 *
 * 단계별 힌트:
 *
 * Step 1: users 컬렉션 Hashed Sharding 설정
 * TODO: mongos에 접속 (docker exec -it mongos-router mongosh --port 27017)
 * TODO: sh.shardCollection()로 Hashed Sharding 설정
 * - 컬렉션: "testdb.users"
 * - Shard Key: { userId: "hashed" }
 */

// TODO: Hashed Sharding 설정 명령어를 작성하세요


/**
 * Step 2: users 데이터 삽입
 * TODO: 10,000개 사용자 데이터 삽입
 * - userId: 1~10000
 * - name: "User-N"
 * - email: "user{N}@test.com"
 * - age: 20~69 (랜덤)
 * - createdAt: new Date()
 */

// TODO: 데이터 삽입 코드를 작성하세요 (for loop)


/**
 * Step 3: users Shard 분산 확인
 * TODO: db.users.getShardDistribution()로 분산 상태 확인
 * 힌트:
 * - Shard1, Shard2에 거의 균등하게 분산되어야 함 (약 5000개씩)
 * - Chunk 개수도 비슷해야 함
 */

// TODO: 분산 확인 명령어를 작성하세요


/**
 * Step 4: orders 컬렉션 Ranged Sharding 설정
 * TODO: sh.shardCollection()로 Ranged Sharding 설정
 * - 컬렉션: "testdb.orders"
 * - Shard Key: { country: 1, timestamp: 1 } (Compound Key)
 */

// TODO: Ranged Sharding 설정 명령어를 작성하세요


/**
 * Step 5: orders 데이터 삽입
 * TODO: 10,000개 주문 데이터 삽입
 * - orderId: 1~10000
 * - country: ["KR", "US", "JP", "CN", "EU"] 중 랜덤
 * - customerId: 1~1000 랜덤
 * - amount: 1000~100000 랜덤
 * - timestamp: 최근 30일 내 랜덤
 *
 * 힌트:
 * const countries = ["KR", "US", "JP", "CN", "EU"]
 * country: countries[i % countries.length]
 * timestamp: new Date(Date.now() - Math.random() * 86400000 * 30)
 */

// TODO: 데이터 삽입 코드를 작성하세요


/**
 * Step 6: orders Shard 분산 확인
 * TODO: db.orders.getShardDistribution()로 분산 상태 확인
 * 힌트:
 * - country별로 Chunk가 나뉘어 있을 수 있음
 * - 완벽히 균등하지 않을 수 있음 (Ranged Sharding 특성)
 */

// TODO: 분산 확인 명령어를 작성하세요


/**
 * Step 7: Hashed Sharding - Targeted Query 테스트
 * TODO: userId로 점 쿼리 실행 및 explain() 분석
 * - db.users.find({ userId: 5000 }).explain("executionStats")
 * 힌트:
 * - winningPlan.shards: 1개 Shard만 조회 (Targeted Query)
 * - nReturned: 1
 * - totalDocsExamined: 1
 */

// TODO: Targeted Query 및 explain() 코드를 작성하세요


/**
 * Step 8: Hashed Sharding - Broadcast Query 테스트
 * TODO: userId 범위 쿼리 실행 및 explain() 분석
 * - db.users.find({ userId: { $gte: 1000, $lte: 2000 } }).explain("executionStats")
 * 힌트:
 * - winningPlan.shards: 모든 Shard 조회 (Broadcast Query)
 * - 해시 값이 연속되지 않아 범위 쿼리 비효율적
 */

// TODO: Broadcast Query 및 explain() 코드를 작성하세요


/**
 * Step 9: Ranged Sharding - Targeted Query 테스트
 * TODO: country + timestamp 범위 쿼리 실행 및 explain() 분석
 * - db.orders.find({ country: "KR", timestamp: { $gte: new Date("2024-01-01") } }).explain("executionStats")
 * 힌트:
 * - winningPlan.shards: 특정 Shard만 조회 (Targeted Query)
 * - Shard Key가 쿼리에 포함되어 효율적
 */

// TODO: Ranged Targeted Query 및 explain() 코드를 작성하세요


/**
 * Step 10: Ranged Sharding - Broadcast Query 테스트
 * TODO: Shard Key 없는 쿼리 실행 및 explain() 분석
 * - db.orders.find({ amount: { $gte: 50000 } }).explain("executionStats")
 * 힌트:
 * - winningPlan.shards: 모든 Shard 조회 (Broadcast Query)
 * - Shard Key가 없으면 모든 Shard를 조회해야 함
 */

// TODO: Ranged Broadcast Query 및 explain() 코드를 작성하세요


/**
 * Step 11: 성능 비교 - Hashed vs Ranged
 * TODO: 각 Shard Key 타입별로 1,000개 문서 조회 시간 측정
 *
 * Hashed (점 쿼리):
 * - let start = Date.now()
 * - for (let i = 1; i <= 1000; i++) { db.users.findOne({ userId: i }) }
 * - let hashedTime = Date.now() - start
 *
 * Ranged (범위 쿼리):
 * - start = Date.now()
 * - db.orders.find({ country: "KR", timestamp: { $gte: ... } }).limit(1000).toArray()
 * - let rangedTime = Date.now() - start
 */

// TODO: 성능 측정 코드를 작성하세요


/**
 * Step 12: Chunk 분포 확인
 * TODO: Config Server에서 Chunk 정보 조회
 * - use config
 * - db.chunks.find({ ns: "testdb.users" }).count()
 * - db.chunks.find({ ns: "testdb.orders" }).count()
 *
 * TODO: Shard별 Chunk 개수 집계
 * - db.chunks.aggregate([
 *     { $match: { ns: "testdb.users" } },
 *     { $group: { _id: "$shard", count: { $sum: 1 } } }
 *   ])
 */

// TODO: Chunk 분포 확인 코드를 작성하세요


/**
 * 예상 결과:
 *
 * Step 3 (users Hashed 분산):
 * Shard shard1ReplSet: 4987 docs, 4 chunks
 * Shard shard2ReplSet: 5013 docs, 4 chunks
 * → 거의 균등 분산
 *
 * Step 6 (orders Ranged 분산):
 * Shard shard1ReplSet: 5234 docs, 5 chunks
 * Shard shard2ReplSet: 4766 docs, 3 chunks
 * → country 분포에 따라 약간 불균등할 수 있음
 *
 * Step 7 (Hashed Targeted Query):
 * - shards: 1개
 * - nReturned: 1
 * - executionTimeMillis: 1~5ms
 *
 * Step 8 (Hashed Broadcast Query):
 * - shards: 2개 (모든 Shard)
 * - nReturned: 1001
 * - executionTimeMillis: 50~100ms (비효율적)
 *
 * Step 9 (Ranged Targeted Query):
 * - shards: 1개 (KR 데이터가 있는 Shard만)
 * - nReturned: N개
 * - executionTimeMillis: 10~30ms
 *
 * Step 10 (Ranged Broadcast Query):
 * - shards: 2개 (모든 Shard)
 * - nReturned: N개
 * - executionTimeMillis: 50~100ms
 */

/**
 * Hashed vs Ranged 비교 정리:
 *
 * | 항목 | Hashed | Ranged |
 * |------|--------|--------|
 * | 쓰기 분산 | 매우 우수 | 주의 필요 (단조 증가 키) |
 * | 점 쿼리 | 효율적 (Targeted) | 효율적 (Targeted) |
 * | 범위 쿼리 | 비효율적 (Broadcast) | 효율적 (Targeted) |
 * | Chunk 분할 | 자동 균등 | 데이터 분포에 따라 불균등 |
 *
 * 확인 포인트:
 * 1. Hashed Sharding이 균등 분산을 보장하는가?
 * 2. Ranged Sharding이 범위 쿼리에서 효율적인가?
 * 3. Shard Key가 쿼리에 포함되면 Targeted Query가 되는가?
 * 4. explain()으로 실행 계획을 분석할 수 있는가?
 *
 * 참고:
 * - Shard Key 선택은 쿼리 패턴에 따라 결정
 * - 균등 분산 우선: Hashed
 * - 범위 쿼리 많음: Ranged (Compound Key 권장)
 * - 솔루션은 solutions/mongosh/02-shard-key-solution.js 참조
 */
