/**
 * 문제: Read Preference 설정으로 Secondary 읽기
 * 난이도: ⭐⭐
 *
 * 학습 목표:
 * - Read Preference 5가지 모드 이해 (primary, primaryPreferred, secondary, secondaryPreferred, nearest)
 * - Secondary에서 읽기 분산 구현
 * - Read Preference별 성능 차이 확인
 *
 * 요구사항:
 * 1. testdb.products 컬렉션에 10,000개 상품 데이터 삽입
 * 2. Primary에서 읽기 성능 측정
 * 3. Secondary에서 읽기 성능 측정
 * 4. Read Preference 각 모드별 동작 확인
 * 5. 읽기 부하 분산 효과 확인
 *
 * 단계별 힌트:
 *
 * Step 1: 대량 데이터 삽입 (Primary에서)
 * TODO: 10,000개 상품 데이터 삽입
 * - { productId: 1~10000, name: "상품-N", price: N*1000, category: "카테고리-N%10" }
 */

// TODO: 데이터 삽입 코드를 작성하세요 (for loop)


/**
 * Step 2: Primary에서 읽기 성능 측정
 * TODO: primary Read Preference로 1,000개 문서 조회 성능 측정
 * 힌트:
 * - let start = Date.now()
 * - db.products.find().readPref("primary").limit(1000).toArray()
 * - let elapsed = Date.now() - start
 */

// TODO: Primary 읽기 성능 측정 코드를 작성하세요


/**
 * Step 3: Secondary에서 읽기 성능 측정
 * TODO: secondary Read Preference로 1,000개 문서 조회 성능 측정
 * 힌트:
 * - db.products.find().readPref("secondary").limit(1000).toArray()
 */

// TODO: Secondary 읽기 성능 측정 코드를 작성하세요


/**
 * Step 4: Read Preference 모드별 동작 확인
 * TODO: 각 모드로 쿼리 실행하고 어느 노드에서 읽었는지 확인
 *
 * 테스트할 모드:
 * 1. primary: Primary에서만 읽기
 * 2. primaryPreferred: Primary 우선, 없으면 Secondary
 * 3. secondary: Secondary에서만 읽기
 * 4. secondaryPreferred: Secondary 우선, 없으면 Primary
 * 5. nearest: 네트워크 지연 가장 낮은 노드
 *
 * 힌트:
 * - db.products.find().readPref("모드명").limit(1).explain("executionStats")
 * - executionStats.executionStages에서 실행된 노드 확인
 */

// TODO: 각 Read Preference 모드별 테스트 코드를 작성하세요


/**
 * Step 5: 읽기 분산 시뮬레이션
 * TODO: secondary Read Preference로 대량 읽기 수행
 * - 100번 반복하여 category별 집계 쿼리 실행
 * - Primary 부하 줄이기 효과 확인
 *
 * 힌트:
 * for (let i = 0; i < 100; i++) {
 *     db.products.aggregate([
 *         { $match: { category: `카테고리-${i % 10}` } },
 *         { $group: { _id: "$category", avgPrice: { $avg: "$price" } } }
 *     ]).readPref("secondary")
 * }
 */

// TODO: 읽기 분산 시뮬레이션 코드를 작성하세요


/**
 * Step 6: Secondary에서 쓰기 시도 (실패 확인)
 * TODO: Secondary (mongo2 또는 mongo3)에 접속
 * TODO: 쓰기 시도 → "not master" 에러 확인
 *
 * mongosh mongodb://localhost:27018 (mongo2)
 */

// TODO: Secondary에서 쓰기 시도 코드를 작성하세요


/**
 * Step 7: Read Preference와 Write Concern 조합
 * TODO: 안전한 쓰기 + Secondary 읽기 조합 테스트
 * - 쓰기: w:"majority" (과반수 확인)
 * - 읽기: readPref("secondaryPreferred")
 *
 * 힌트:
 * db.products.insertOne(
 *     { productId: 10001, name: "신상품", price: 50000 },
 *     { writeConcern: { w: "majority" } }
 * )
 *
 * db.products.find({ productId: 10001 }).readPref("secondaryPreferred")
 */

// TODO: Write Concern + Read Preference 조합 코드를 작성하세요


/**
 * Step 8: 현재 Read Preference 설정 확인
 * TODO: 현재 연결의 Read Preference 확인
 * 힌트: db.getMongo().getReadPref() 또는 db.getMongo().getReadPrefMode()
 */

// TODO: 현재 Read Preference 확인 코드를 작성하세요


/**
 * Step 9: URI로 Read Preference 설정
 * TODO: 연결 URI에 Read Preference 포함
 *
 * 새 터미널:
 * mongosh "mongodb://localhost:27017,localhost:27018/testdb?replicaSet=rs0&readPreference=secondaryPreferred"
 *
 * TODO: 연결 후 db.getMongo().getReadPref()로 설정 확인
 */

// TODO: URI Read Preference 확인 코드를 작성하세요


/**
 * 예상 결과:
 *
 * Step 2 (Primary 읽기):
 * - 실행 시간: 약 50~100ms
 * - 읽기 노드: mongo1 (PRIMARY)
 *
 * Step 3 (Secondary 읽기):
 * - 실행 시간: 약 50~100ms (유사)
 * - 읽기 노드: mongo2 또는 mongo3 (SECONDARY)
 *
 * Step 4 (모드별 동작):
 * - primary: mongo1에서만 읽기
 * - primaryPreferred: mongo1 우선 (mongo1 중지 시 mongo2/mongo3)
 * - secondary: mongo2 또는 mongo3에서만 읽기
 * - secondaryPreferred: mongo2/mongo3 우선
 * - nearest: 지연 가장 낮은 노드
 *
 * Step 6 (Secondary 쓰기):
 * - MongoServerError: not master
 */

/**
 * Read Preference 선택 가이드:
 *
 * | 모드 | 사용 시점 | 일관성 | 성능 |
 * |------|----------|--------|------|
 * | primary | 강한 일관성 필요 | 최신 데이터 | 보통 |
 * | primaryPreferred | Primary 선호하지만 가용성 중요 | 대부분 최신 | 보통 |
 * | secondary | Analytics, 대시보드 | 약간 지연 | 높음 |
 * | secondaryPreferred | 읽기 분산 선호 | 약간 지연 | 높음 |
 * | nearest | 최저 지연 (Multi-Region) | 지연 가능 | 매우 높음 |
 *
 * 확인 포인트:
 * 1. Secondary에서 읽기가 정상 동작했는가?
 * 2. Primary 부하가 줄어들었는가?
 * 3. Secondary에서 쓰기가 차단되었는가?
 * 4. Read Preference 각 모드의 차이를 이해했는가?
 *
 * 참고:
 * - Secondary 읽기는 약간의 복제 지연 가능 (수백 ms ~ 수 초)
 * - Read Concern "majority"와 조합하면 일관성 강화 가능
 * - 솔루션은 solutions/mongosh/03-read-preference-solution.js 참조
 */
