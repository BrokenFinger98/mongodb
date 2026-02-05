/**
 * 문제: Zone Sharding으로 지역 기반 데이터 배치
 * 난이도: ⭐⭐⭐
 *
 * 학습 목표:
 * - Zone Sharding 개념 이해
 * - Shard에 Zone 태그 추가
 * - Shard Key 범위를 Zone에 할당
 * - Balancer가 Zone에 따라 Chunk 이동하는지 확인
 * - 지역별 데이터 지역성 (Data Locality) 구현
 *
 * 요구사항:
 * 1. products 컬렉션을 country + productId로 Ranged Sharding 설정
 * 2. shard1에 "ASIA" Zone 태그 추가
 * 3. shard2에 "AMERICAS" Zone 태그 추가
 * 4. KR, JP 국가 범위를 ASIA Zone에 할당
 * 5. US, CA 국가 범위를 AMERICAS Zone에 할당
 * 6. 각 국가별 데이터 10,000개 삽입
 * 7. Balancer가 Zone에 따라 Chunk를 이동했는지 확인
 * 8. Zone별 쿼리가 해당 Shard에서만 실행되는지 확인
 *
 * 단계별 힌트:
 *
 * Step 1: products 컬렉션 Ranged Sharding 설정
 * TODO: mongos에 접속
 * TODO: sh.shardCollection()로 Ranged Sharding 설정
 * - 컬렉션: "testdb.products"
 * - Shard Key: { country: 1, productId: 1 } (Compound Key)
 */

// TODO: Ranged Sharding 설정 명령어를 작성하세요


/**
 * Step 2: Shard에 Zone 태그 추가
 * TODO: sh.addShardTag()로 Zone 태그 추가
 * - shard1ReplSet → "ASIA"
 * - shard2ReplSet → "AMERICAS"
 */

// TODO: Zone 태그 추가 명령어를 작성하세요


/**
 * Step 3: Zone 태그 확인
 * TODO: sh.status()로 각 Shard의 tags 확인
 * 힌트: shards 섹션에서 tags: [ "ASIA" ] 또는 tags: [ "AMERICAS" ] 확인
 */

// TODO: Zone 태그 확인 명령어를 작성하세요


/**
 * Step 4: KR, JP 범위를 ASIA Zone에 할당
 * TODO: sh.addTagRange()로 범위 할당
 * - KR 범위: { country: "KR", productId: MinKey } ~ { country: "KR", productId: MaxKey }
 * - JP 범위: { country: "JP", productId: MinKey } ~ { country: "JP", productId: MaxKey }
 * - Zone: "ASIA"
 */

// TODO: ASIA Zone 범위 할당 명령어를 작성하세요


/**
 * Step 5: US, CA 범위를 AMERICAS Zone에 할당
 * TODO: sh.addTagRange()로 범위 할당
 * - US 범위: { country: "US", productId: MinKey } ~ { country: "US", productId: MaxKey }
 * - CA 범위: { country: "CA", productId: MinKey } ~ { country: "CA", productId: MaxKey }
 * - Zone: "AMERICAS"
 */

// TODO: AMERICAS Zone 범위 할당 명령어를 작성하세요


/**
 * Step 6: Zone 범위 확인
 * TODO: sh.status()로 tag ranges 확인
 * 힌트: testdb.products 섹션에서 tag ranges 표시됨
 */

// TODO: Zone 범위 확인 명령어를 작성하세요


/**
 * Step 7: 각 국가별 데이터 삽입
 * TODO: 각 국가별로 2,500개씩 총 10,000개 데이터 삽입
 * - KR: productId 1~2500
 * - JP: productId 1~2500
 * - US: productId 1~2500
 * - CA: productId 1~2500
 *
 * 힌트:
 * const countries = ["KR", "JP", "US", "CA"]
 * countries.forEach(country => {
 *     for (let i = 1; i <= 2500; i++) {
 *         db.products.insertOne({
 *             country: country,
 *             productId: i,
 *             name: `${country}-Product-${i}`,
 *             price: Math.floor(Math.random() * 100000),
 *             createdAt: new Date()
 *         })
 *     }
 * })
 */

// TODO: 데이터 삽입 코드를 작성하세요


/**
 * Step 8: Balancer가 Chunk 이동하도록 대기
 * TODO: 1~2분 대기 (Balancer가 Zone에 따라 Chunk 이동)
 * TODO: sh.isBalancerRunning()으로 마이그레이션 진행 확인
 */

// TODO: Balancer 진행 확인 명령어를 작성하세요


/**
 * Step 9: Zone별 Chunk 분포 확인
 * TODO: sh.status()로 Chunk 분포 확인
 * 예상 결과:
 * - shard1ReplSet (ASIA): KR, JP Chunk
 * - shard2ReplSet (AMERICAS): US, CA Chunk
 */

// TODO: Chunk 분포 확인 명령어를 작성하세요


/**
 * Step 10: Shard 분산 상태 확인
 * TODO: db.products.getShardDistribution()로 분산 확인
 * 힌트:
 * - shard1 (ASIA): 약 5000개 (KR + JP)
 * - shard2 (AMERICAS): 약 5000개 (US + CA)
 */

// TODO: 분산 상태 확인 명령어를 작성하세요


/**
 * Step 11: Zone별 쿼리 - ASIA (Targeted Query)
 * TODO: KR 데이터 조회 및 explain() 분석
 * - db.products.find({ country: "KR" }).explain("executionStats")
 * 힌트:
 * - winningPlan.shards: shard1ReplSet만 조회 (Targeted Query)
 * - ASIA Zone에만 KR 데이터가 있음
 */

// TODO: ASIA Zone 쿼리 및 explain() 코드를 작성하세요


/**
 * Step 12: Zone별 쿼리 - AMERICAS (Targeted Query)
 * TODO: US 데이터 조회 및 explain() 분석
 * - db.products.find({ country: "US" }).explain("executionStats")
 * 힌트:
 * - winningPlan.shards: shard2ReplSet만 조회 (Targeted Query)
 * - AMERICAS Zone에만 US 데이터가 있음
 */

// TODO: AMERICAS Zone 쿼리 및 explain() 코드를 작성하세요


/**
 * Step 13: Config Server에서 Chunk 위치 확인
 * TODO: Config Server에서 각 국가의 Chunk가 어느 Shard에 있는지 확인
 * - use config
 * - db.chunks.find({ ns: "testdb.products" }).forEach(chunk => {
 *     print(`${chunk.min.country} ~ ${chunk.max.country}: ${chunk.shard}`)
 *   })
 */

// TODO: Chunk 위치 확인 코드를 작성하세요


/**
 * Step 14: Zone 설정 삭제 테스트 (선택 사항)
 * TODO: sh.removeTagRange()로 Zone 범위 삭제
 * - sh.removeTagRange("testdb.products", { country: "KR", productId: MinKey }, { country: "KR", productId: MaxKey })
 *
 * TODO: sh.removeShardTag()로 Zone 태그 삭제
 * - sh.removeShardTag("shard1ReplSet", "ASIA")
 *
 * 참고: Zone 삭제 후 Balancer가 Chunk를 재분배함
 */

// TODO: Zone 삭제 명령어를 작성하세요 (선택 사항)


/**
 * 예상 결과:
 *
 * Step 6 (Zone 범위):
 * testdb.products
 *   shard key: { "country": 1, "productId": 1 }
 *   tag ranges:
 *     ASIA { "country": "KR", "productId": MinKey } -->> { "country": "KR", "productId": MaxKey }
 *     ASIA { "country": "JP", "productId": MinKey } -->> { "country": "JP", "productId": MaxKey }
 *     AMERICAS { "country": "US", "productId": MinKey } -->> { "country": "US", "productId": MaxKey }
 *     AMERICAS { "country": "CA", "productId": MinKey } -->> { "country": "CA", "productId": MaxKey }
 *
 * Step 9 (Chunk 분포):
 * shard1ReplSet (ASIA):
 *   { "country": "KR", ... }
 *   { "country": "JP", ... }
 *
 * shard2ReplSet (AMERICAS):
 *   { "country": "US", ... }
 *   { "country": "CA", ... }
 *
 * Step 11 (KR 쿼리):
 * - shards: shard1ReplSet만 조회
 * - nReturned: 2500
 * - executionTimeMillis: 10~30ms
 *
 * Step 12 (US 쿼리):
 * - shards: shard2ReplSet만 조회
 * - nReturned: 2500
 * - executionTimeMillis: 10~30ms
 */

/**
 * Zone Sharding 활용 사례:
 *
 * 1. 지리적 데이터 지역성 (Data Locality)
 *    - 한국 사용자 데이터 → 한국 리전 Shard (낮은 지연)
 *    - EU 사용자 데이터 → EU 리전 Shard (GDPR 준수)
 *
 * 2. 핫/콜드 데이터 분리
 *    - 최신 데이터 (최근 1년) → SSD Shard (빠른 액세스)
 *    - 오래된 데이터 (1년 이상) → HDD Shard (저렴한 스토리지)
 *
 * 3. 워크로드 격리
 *    - 트랜잭션 데이터 → 고성능 Shard
 *    - Analytics 데이터 → 별도 Shard
 *
 * 확인 포인트:
 * 1. Zone 태그가 Shard에 정상 추가되었는가?
 * 2. Shard Key 범위가 Zone에 할당되었는가?
 * 3. Balancer가 Zone에 따라 Chunk를 이동했는가?
 * 4. 각 Zone 쿼리가 해당 Shard에서만 실행되는가? (Targeted Query)
 * 5. 데이터 지역성이 구현되었는가?
 *
 * 참고:
 * - Balancer는 기본적으로 활성화되어 있음
 * - Zone 설정 후 1~2분 내 Chunk 이동 시작
 * - sh.getBalancerState(), sh.isBalancerRunning()으로 확인 가능
 * - 솔루션은 solutions/mongosh/03-zone-sharding-solution.js 참조
 */
