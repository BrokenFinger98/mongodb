/**
 * 솔루션: Zone Sharding으로 지역 기반 데이터 배치
 *
 * 이 솔루션에서 배우는 것:
 * - Zone Sharding으로 데이터 지역성 (Data Locality) 구현
 * - Shard에 Zone 태그 추가 및 범위 할당
 * - Balancer의 자동 Chunk 마이그레이션 확인
 * - 지역별 쿼리 성능 최적화
 */

// ============================================
// Step 1: products 컬렉션 Ranged Sharding 설정
// ============================================

// mongos에 접속:
// docker exec -it mongos-router mongosh --port 27017

// Compound Key로 Ranged Sharding 설정
sh.shardCollection("testdb.products", { country: 1, productId: 1 })

// 예상 출력:
// {
//   collectionsharded: 'testdb.products',
//   ok: 1
// }

// 설정 확인
sh.status()

// 출력:
// testdb.products
//   shard key: { "country": 1, "productId": 1 }
//   unique: false
//   balancing: true
//   chunks:
//     shard1ReplSet  1

// ============================================
// Step 2: Shard에 Zone 태그 추가
// ============================================

// shard1에 "ASIA" Zone 태그 추가
sh.addShardTag("shard1ReplSet", "ASIA")

// 예상 출력: (출력 없음, ok)

// shard2에 "AMERICAS" Zone 태그 추가
sh.addShardTag("shard2ReplSet", "AMERICAS")

print("Zone 태그 추가 완료")

// ============================================
// Step 3: Zone 태그 확인
// ============================================

sh.status()

// shards 섹션에서 tags 확인:
// shards:
//   { _id: "shard1ReplSet", host: "shard1ReplSet/...", tags: [ "ASIA" ], state: 1 }
//   { _id: "shard2ReplSet", host: "shard2ReplSet/...", tags: [ "AMERICAS" ], state: 1 }

print("\n=== Shard Zone 태그 ===")
sh.status().shards.forEach(shard => {
    let tags = shard.tags || []
    print(`${shard._id}: ${tags.join(", ") || "태그 없음"}`)
})

// 예상 출력:
// shard1ReplSet: ASIA
// shard2ReplSet: AMERICAS

// ============================================
// Step 4: KR, JP 범위를 ASIA Zone에 할당
// ============================================

// KR 범위를 ASIA Zone에 할당
sh.addTagRange(
    "testdb.products",
    { country: "KR", productId: MinKey },
    { country: "KR", productId: MaxKey },
    "ASIA"
)

print("KR 범위를 ASIA Zone에 할당 완료")

// JP 범위를 ASIA Zone에 할당
sh.addTagRange(
    "testdb.products",
    { country: "JP", productId: MinKey },
    { country: "JP", productId: MaxKey },
    "ASIA"
)

print("JP 범위를 ASIA Zone에 할당 완료")

// ============================================
// Step 5: US, CA 범위를 AMERICAS Zone에 할당
// ============================================

// US 범위를 AMERICAS Zone에 할당
sh.addTagRange(
    "testdb.products",
    { country: "US", productId: MinKey },
    { country: "US", productId: MaxKey },
    "AMERICAS"
)

print("US 범위를 AMERICAS Zone에 할당 완료")

// CA 범위를 AMERICAS Zone에 할당
sh.addTagRange(
    "testdb.products",
    { country: "CA", productId: MinKey },
    { country: "CA", productId: MaxKey },
    "AMERICAS"
)

print("CA 범위를 AMERICAS Zone에 할당 완료")

// ============================================
// Step 6: Zone 범위 확인
// ============================================

sh.status()

// testdb.products 섹션에서 tag ranges 확인:
// testdb.products
//   shard key: { "country": 1, "productId": 1 }
//   unique: false
//   balancing: true
//   chunks:
//     shard1ReplSet  1
//   tag ranges:
//     ASIA { "country": "KR", "productId": MinKey } -->> { "country": "KR", "productId": MaxKey }
//     ASIA { "country": "JP", "productId": MinKey } -->> { "country": "JP", "productId": MaxKey }
//     AMERICAS { "country": "US", "productId": MinKey } -->> { "country": "US", "productId": MaxKey }
//     AMERICAS { "country": "CA", "productId": MinKey } -->> { "country": "CA", "productId": MaxKey }

print("\n=== Zone 범위 설정 ===")
use config
db.tags.find({ ns: "testdb.products" }).forEach(tag => {
    print(`${tag.tag}: ${tag.min.country} ~ ${tag.max.country}`)
})

// ============================================
// Step 7: 각 국가별 데이터 삽입
// ============================================

use testdb

print("\n10,000개 상품 데이터 삽입 중...")

const countries = ["KR", "JP", "US", "CA"]

countries.forEach(country => {
    print(`${country} 데이터 삽입 중...`)
    for (let i = 1; i <= 2500; i++) {
        db.products.insertOne({
            country: country,
            productId: i,
            name: `${country}-Product-${i}`,
            price: Math.floor(Math.random() * 100000) + 1000,
            category: `Category-${i % 10}`,
            createdAt: new Date()
        })
    }
    print(`${country} 2,500개 삽입 완료`)
})

print(`\n총 ${db.products.countDocuments()}개 상품 삽입 완료`)
// 출력: 총 10000개 상품 삽입 완료

// ============================================
// Step 8: Balancer가 Chunk 이동하도록 대기
// ============================================

print("\n=== Balancer 상태 확인 ===\n")

// Balancer 활성화 확인
if (sh.getBalancerState()) {
    print("Balancer가 활성화되어 있습니다.")
} else {
    print("Balancer가 비활성화되어 있습니다. 활성화 중...")
    sh.startBalancer()
}

// 현재 마이그레이션 진행 중인지 확인
print("Balancer 동작 확인 중...")
for (let i = 0; i < 5; i++) {
    if (sh.isBalancerRunning()) {
        print(`  ${i+1}차 확인: Balancer 동작 중 (Chunk 이동 중)`)
    } else {
        print(`  ${i+1}차 확인: Balancer 유휴 상태`)
    }
    sleep(5000)  // 5초 대기
}

print("\n1~2분 대기 (Balancer가 Zone에 따라 Chunk 이동)...")
print("잠시 후 sh.status()로 확인하세요.")

// ============================================
// Step 9: Zone별 Chunk 분포 확인
// ============================================

print("\n=== Zone별 Chunk 분포 ===\n")

sh.status()

// 예상 출력:
// testdb.products
//   chunks:
//     shard1ReplSet (ASIA)  4  (KR, JP Chunks)
//     shard2ReplSet (AMERICAS)  4  (US, CA Chunks)

// Config Server에서 Chunk 위치 확인
use config
print("\nChunk 위치 상세:")
db.chunks.find({ ns: "testdb.products" }).sort({ min: 1 }).forEach(chunk => {
    let country = chunk.min.country || "MinKey"
    print(`  ${country} → ${chunk.shard}`)
})

// 예상 출력:
//   KR → shard1ReplSet (ASIA)
//   JP → shard1ReplSet (ASIA)
//   US → shard2ReplSet (AMERICAS)
//   CA → shard2ReplSet (AMERICAS)

// ============================================
// Step 10: Shard 분산 상태 확인
// ============================================

use testdb

print("\n=== Shard 분산 상태 ===\n")

db.products.getShardDistribution()

// 예상 출력:
// Shard shard1ReplSet (ASIA) at shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   data: 0.5MB   docs: 5000   chunks: 4
//   estimated data per chunk: 0.125MB
//   estimated docs per chunk: 1250
//
// Shard shard2ReplSet (AMERICAS) at shard2ReplSet/shard2-server1:27017,shard2-server2:27017
//   data: 0.5MB   docs: 5000   chunks: 4
//   estimated data per chunk: 0.125MB
//   estimated docs per chunk: 1250

// 국가별 문서 개수 확인
print("\n국가별 문서 개수:")
const countryCounts = db.products.aggregate([
    { $group: { _id: "$country", count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
]).toArray()

countryCounts.forEach(item => {
    print(`  ${item._id}: ${item.count}개`)
})

// 예상 출력:
//   CA: 2500개
//   JP: 2500개
//   KR: 2500개
//   US: 2500개

// ============================================
// Step 11: Zone별 쿼리 - ASIA (Targeted Query)
// ============================================

print("\n=== ASIA Zone 쿼리 (KR) ===\n")

let explainKR = db.products.find({ country: "KR" }).explain("executionStats")

print(`쿼리: db.products.find({ country: "KR" })`)
print(`실행된 Shard: ${explainKR.queryPlanner.winningPlan.shards.map(s => s.shardName).join(", ")}`)
print(`반환된 문서 수: ${explainKR.executionStats.nReturned}`)
print(`실행 시간: ${explainKR.executionStats.executionTimeMillis}ms`)

// 예상 출력:
// 실행된 Shard: shard1ReplSet (ASIA Zone만)
// 반환된 문서 수: 2500
// 실행 시간: 10~30ms

// 결론: ASIA Zone에만 KR 데이터가 있으므로 Targeted Query 실행

// ============================================
// Step 12: Zone별 쿼리 - AMERICAS (Targeted Query)
// ============================================

print("\n=== AMERICAS Zone 쿼리 (US) ===\n")

let explainUS = db.products.find({ country: "US" }).explain("executionStats")

print(`쿼리: db.products.find({ country: "US" })`)
print(`실행된 Shard: ${explainUS.queryPlanner.winningPlan.shards.map(s => s.shardName).join(", ")}`)
print(`반환된 문서 수: ${explainUS.executionStats.nReturned}`)
print(`실행 시간: ${explainUS.executionStats.executionTimeMillis}ms`)

// 예상 출력:
// 실행된 Shard: shard2ReplSet (AMERICAS Zone만)
// 반환된 문서 수: 2500
// 실행 시간: 10~30ms

// 결론: AMERICAS Zone에만 US 데이터가 있으므로 Targeted Query 실행

// ============================================
// Step 13: Config Server에서 Chunk 위치 확인
// ============================================

print("\n=== Chunk 위치 상세 확인 ===\n")

use config

db.chunks.find({ ns: "testdb.products" }).sort({ min: 1 }).forEach(chunk => {
    let country = chunk.min.country
    let productIdMin = chunk.min.productId === MinKey ? "MinKey" : chunk.min.productId
    let productIdMax = chunk.max.productId === MaxKey ? "MaxKey" : chunk.max.productId
    print(`${country} [${productIdMin} ~ ${productIdMax}] → ${chunk.shard}`)
})

// 예상 출력:
// KR [MinKey ~ MaxKey] → shard1ReplSet
// JP [MinKey ~ MaxKey] → shard1ReplSet
// US [MinKey ~ MaxKey] → shard2ReplSet
// CA [MinKey ~ MaxKey] → shard2ReplSet

// ============================================
// Zone Sharding 활용 사례
// ============================================

print("\n=== Zone Sharding 활용 사례 ===\n")

const useCases = [
    {
        사례: "지리적 데이터 지역성 (Data Locality)",
        예시: "한국 사용자 데이터 → 한국 리전 Shard (낮은 지연)",
        장점: "네트워크 지연 최소화, 사용자 경험 향상"
    },
    {
        사례: "규정 준수 (GDPR, 개인정보보호법)",
        예시: "EU 사용자 데이터 → EU 내 서버에만 저장",
        장점: "법적 요구사항 충족, 데이터 주권 보장"
    },
    {
        사례: "핫/콜드 데이터 분리",
        예시: "최신 데이터 (최근 1년) → SSD Shard, 오래된 데이터 → HDD Shard",
        장점: "비용 절감, 성능 최적화"
    },
    {
        사례: "워크로드 격리",
        예시: "트랜잭션 데이터 → 고성능 Shard, Analytics → 별도 Shard",
        장점: "성능 간섭 방지, 리소스 최적화"
    }
]

useCases.forEach(useCase => {
    print(`\n${useCase.사례}:`)
    print(`  예시: ${useCase.예시}`)
    print(`  장점: ${useCase.장점}`)
})

// ============================================
// Step 14: Zone 설정 삭제 (선택 사항)
// ============================================

print("\n=== Zone 설정 삭제 (선택 사항) ===\n")

// Zone 범위 삭제
// sh.removeTagRange(
//     "testdb.products",
//     { country: "KR", productId: MinKey },
//     { country: "KR", productId: MaxKey }
// )
// print("KR Zone 범위 삭제됨")

// Zone 태그 삭제
// sh.removeShardTag("shard1ReplSet", "ASIA")
// print("shard1의 ASIA 태그 삭제됨")

// 참고: Zone 삭제 후 Balancer가 Chunk를 재분배함

print("Zone 삭제는 필요 시에만 실행하세요.")

// ============================================
// 핵심 정리
// ============================================

/*
1. Zone Sharding 개념
   - 특정 Shard Key 범위를 특정 Shard (Zone)에 고정 배치
   - Balancer가 Zone 설정에 따라 자동으로 Chunk 이동
   - 데이터 지역성 (Data Locality) 구현

2. Zone Sharding 설정 단계
   1) sh.addShardTag(): Shard에 Zone 태그 추가
   2) sh.addTagRange(): Shard Key 범위를 Zone에 할당
   3) Balancer가 자동으로 Chunk 이동
   4) sh.status()로 Chunk 분포 확인

3. Zone Sharding 장점
   - 지리적 데이터 지역성: 낮은 지연, 빠른 응답
   - 규정 준수: GDPR, 개인정보보호법
   - 비용 최적화: 핫/콜드 데이터 분리
   - 성능 격리: 워크로드별 Shard 분리

4. Zone 설정 주의사항
   - Shard Key는 반드시 Ranged Sharding이어야 함
   - Hashed Sharding은 Zone 지원 안 함 (범위 할당 불가)
   - Zone 범위는 겹치면 안 됨
   - Balancer가 활성화되어 있어야 Chunk 이동

5. 주요 명령어
   - sh.addShardTag("shard", "zone"): Zone 태그 추가
   - sh.addTagRange("ns", {min}, {max}, "zone"): 범위 할당
   - sh.removeTagRange("ns", {min}, {max}): 범위 삭제
   - sh.removeShardTag("shard", "zone"): 태그 삭제
   - sh.status(): Zone 설정 및 Chunk 분포 확인

실전 팁:
- 글로벌 서비스: 지역별 Zone 설정 (KR, US, EU)
- 시계열 데이터: 연도별 Zone 설정 (2023 → SSD, 2020 → HDD)
- Balancer 윈도우 설정으로 야간에만 마이그레이션
- 모니터링: sh.status(), db.chunks.find(), sh.isBalancerRunning()
*/

print("\n=== Zone Sharding 실습 완료 ===")
print("데이터 지역성이 구현되었으며, 각 Zone 쿼리가 해당 Shard에서만 실행됩니다.")
