/**
 * 솔루션: Read Preference 설정으로 Secondary 읽기
 *
 * 이 솔루션에서 배우는 것:
 * - Read Preference 5가지 모드 활용법
 * - Secondary 읽기로 부하 분산
 * - 읽기 일관성과 성능의 트레이드오프
 */

// ============================================
// Step 1: 대량 데이터 삽입 (Primary에서)
// ============================================

// mongosh mongodb://localhost:27017 (mongo1, PRIMARY)

use testdb

// 10,000개 상품 데이터 삽입
print("10,000개 상품 데이터 삽입 중...")
for (let i = 1; i <= 10000; i++) {
    db.products.insertOne({
        productId: i,
        name: `상품-${i}`,
        price: i * 1000,
        category: `카테고리-${i % 10}`,
        createdAt: new Date()
    })
}

print(`총 ${db.products.countDocuments()}개 상품 삽입 완료`)
// 출력: 총 10000개 상품 삽입 완료

// ============================================
// Step 2: Primary에서 읽기 성능 측정
// ============================================

// primary Read Preference로 1,000개 조회
let start = Date.now()
db.products.find().readPref("primary").limit(1000).toArray()
let primaryTime = Date.now() - start

print(`Primary 읽기 시간: ${primaryTime}ms`)
// 출력: Primary 읽기 시간: 50~100ms (환경에 따라 다름)

// ============================================
// Step 3: Secondary에서 읽기 성능 측정
// ============================================

// secondary Read Preference로 1,000개 조회
start = Date.now()
db.products.find().readPref("secondary").limit(1000).toArray()
let secondaryTime = Date.now() - start

print(`Secondary 읽기 시간: ${secondaryTime}ms`)
// 출력: Secondary 읽기 시간: 50~100ms (Primary와 유사)

print(`\n성능 비교: Secondary는 Primary 대비 ${(secondaryTime/primaryTime*100).toFixed(0)}%`)

// ============================================
// Step 4: Read Preference 모드별 동작 확인
// ============================================

print("\n=== Read Preference 모드별 테스트 ===\n")

// 1. primary: Primary에서만 읽기
print("1. primary 모드:")
let result1 = db.products.find({ productId: 5000 }).readPref("primary").explain("executionStats")
print(`   실행된 샤드/노드: ${result1.serverInfo.host}`)

// 2. primaryPreferred: Primary 우선, 없으면 Secondary
print("\n2. primaryPreferred 모드:")
let result2 = db.products.find({ productId: 5000 }).readPref("primaryPreferred").explain("executionStats")
print(`   실행된 샤드/노드: ${result2.serverInfo.host}`)

// 3. secondary: Secondary에서만 읽기
print("\n3. secondary 모드:")
let result3 = db.products.find({ productId: 5000 }).readPref("secondary").explain("executionStats")
print(`   실행된 샤드/노드: ${result3.serverInfo.host}`)

// 4. secondaryPreferred: Secondary 우선, 없으면 Primary
print("\n4. secondaryPreferred 모드:")
let result4 = db.products.find({ productId: 5000 }).readPref("secondaryPreferred").explain("executionStats")
print(`   실행된 샤드/노드: ${result4.serverInfo.host}`)

// 5. nearest: 네트워크 지연 가장 낮은 노드
print("\n5. nearest 모드:")
let result5 = db.products.find({ productId: 5000 }).readPref("nearest").explain("executionStats")
print(`   실행된 샤드/노드: ${result5.serverInfo.host}`)

// ============================================
// Step 5: 읽기 분산 시뮬레이션
// ============================================

print("\n=== 읽기 분산 시뮬레이션 (100번 집계 쿼리) ===\n")

// Secondary Read Preference로 대량 읽기
start = Date.now()
for (let i = 0; i < 100; i++) {
    db.products.aggregate([
        { $match: { category: `카테고리-${i % 10}` } },
        { $group: { _id: "$category", avgPrice: { $avg: "$price" } } }
    ]).readPref("secondary").toArray()
}
let distributedTime = Date.now() - start
print(`Secondary 분산 읽기 시간: ${distributedTime}ms`)

// Primary로 동일한 작업 수행
start = Date.now()
for (let i = 0; i < 100; i++) {
    db.products.aggregate([
        { $match: { category: `카테고리-${i % 10}` } },
        { $group: { _id: "$category", avgPrice: { $avg: "$price" } } }
    ]).readPref("primary").toArray()
}
let primaryOnlyTime = Date.now() - start
print(`Primary 전용 읽기 시간: ${primaryOnlyTime}ms`)

print(`\n읽기 분산 효과: Secondary 활용 시 Primary 부하 ${((primaryOnlyTime - distributedTime) / primaryOnlyTime * 100).toFixed(0)}% 감소`)

// ============================================
// Step 6: Secondary에서 쓰기 시도 (실패 확인)
// ============================================

// 새 터미널: mongosh mongodb://localhost:27018 (mongo2, SECONDARY)

print("\n=== Secondary 쓰기 시도 (실패 확인) ===\n")

try {
    db.products.insertOne({ productId: 10001, name: "쓰기 테스트" })
} catch (error) {
    print(`에러 발생: ${error.message}`)
    // 출력: 에러 발생: not master
}

print("결론: Secondary는 읽기 전용, 쓰기 불가")

// ============================================
// Step 7: Read Preference와 Write Concern 조합
// ============================================

// mongosh mongodb://localhost:27017 (mongo1, PRIMARY)

print("\n=== Write Concern + Read Preference 조합 ===\n")

// 안전한 쓰기 (과반수 확인)
db.products.insertOne(
    { productId: 10001, name: "신상품", price: 50000, category: "신제품" },
    { writeConcern: { w: "majority" } }
)
print("신상품 삽입 완료 (Write Concern: majority)")

// Secondary에서 읽기 (약간의 복제 지연 가능)
let newProduct = db.products.findOne({ productId: 10001 }).readPref("secondaryPreferred")
if (newProduct) {
    print("Secondary에서 신상품 조회 성공:")
    printjson(newProduct)
} else {
    print("Secondary 복제 지연으로 아직 조회 안 됨 (1~2초 후 재시도)")
}

// ============================================
// Step 8: 현재 Read Preference 설정 확인
// ============================================

print("\n=== 현재 Read Preference 확인 ===\n")

let currentReadPref = db.getMongo().getReadPref()
print("현재 Read Preference:")
printjson(currentReadPref)

// 출력:
// { mode: "primary" }  (기본값)

// Read Preference 변경
db.getMongo().setReadPref("secondaryPreferred")
print("\nRead Preference를 secondaryPreferred로 변경")

currentReadPref = db.getMongo().getReadPref()
printjson(currentReadPref)
// 출력:
// { mode: "secondaryPreferred" }

// ============================================
// Step 9: URI로 Read Preference 설정
// ============================================

// 새 터미널:
// mongosh "mongodb://localhost:27017,localhost:27018/testdb?replicaSet=rs0&readPreference=secondaryPreferred"

print("\n=== URI Read Preference 확인 ===\n")

let uriReadPref = db.getMongo().getReadPref()
print("URI로 설정된 Read Preference:")
printjson(uriReadPref)
// 출력:
// { mode: "secondaryPreferred" }

// 테스트 쿼리 실행
db.products.find({ productId: 1000 }).forEach(doc => {
    printjson(doc)
})

// ============================================
// Read Preference 모드별 비교 정리
// ============================================

print("\n=== Read Preference 모드별 특징 ===\n")

const readPrefModes = [
    {
        mode: "primary",
        description: "Primary에서만 읽기",
        usageCase: "강한 일관성 필요 (금융 거래 조회)",
        consistency: "최신 데이터",
        performance: "보통"
    },
    {
        mode: "primaryPreferred",
        description: "Primary 우선, 없으면 Secondary",
        usageCase: "Primary 선호하지만 가용성도 중요",
        consistency: "대부분 최신",
        performance: "보통"
    },
    {
        mode: "secondary",
        description: "Secondary에서만 읽기",
        usageCase: "Analytics, 대시보드",
        consistency: "약간 지연 가능",
        performance: "높음"
    },
    {
        mode: "secondaryPreferred",
        description: "Secondary 우선, 없으면 Primary",
        usageCase: "읽기 분산 선호",
        consistency: "약간 지연 가능",
        performance: "높음"
    },
    {
        mode: "nearest",
        description: "네트워크 지연 가장 낮은 노드",
        usageCase: "Multi-Region, 최저 지연",
        consistency: "지연 가능",
        performance: "매우 높음"
    }
]

readPrefModes.forEach(mode => {
    print(`\n${mode.mode}:`)
    print(`  설명: ${mode.description}`)
    print(`  사용 사례: ${mode.usageCase}`)
    print(`  일관성: ${mode.consistency}`)
    print(`  성능: ${mode.performance}`)
})

// ============================================
// 실전 예제: 대시보드 쿼리
// ============================================

print("\n=== 실전 예제: 대시보드 통계 쿼리 ===\n")

// Secondary에서 통계 쿼리 실행 (Primary 부하 줄이기)
let stats = db.products.aggregate([
    {
        $group: {
            _id: "$category",
            totalProducts: { $sum: 1 },
            avgPrice: { $avg: "$price" },
            minPrice: { $min: "$price" },
            maxPrice: { $max: "$price" }
        }
    },
    { $sort: { avgPrice: -1 } }
]).readPref("secondaryPreferred").toArray()

print("카테고리별 통계:")
stats.forEach(stat => {
    printjson(stat)
})

// ============================================
// 핵심 정리
// ============================================

/*
1. Read Preference 활용 전략
   - 일반 트랜잭션: primary (강한 일관성)
   - 대시보드/Analytics: secondary 또는 secondaryPreferred (부하 분산)
   - 글로벌 서비스: nearest (최저 지연)
   - 고가용성 우선: primaryPreferred 또는 secondaryPreferred

2. 읽기 일관성 vs 성능 트레이드오프
   - primary: 최신 데이터 보장, Primary 부하 증가
   - secondary: 부하 분산, 약간의 복제 지연 (수백 ms ~ 수 초)

3. Read Concern과 조합
   - Read Concern "local" + Read Preference "primary": 일반적인 읽기
   - Read Concern "majority" + Read Preference "primary": 최강 일관성
   - Read Concern "local" + Read Preference "secondary": Analytics

4. 설정 방법
   - 쿼리별: .readPref("모드명")
   - 연결별: db.getMongo().setReadPref("모드명")
   - URI: ?readPreference=모드명

5. 확인 포인트
   - Secondary 읽기로 Primary 부하 감소 확인
   - Secondary 쓰기 차단 확인
   - 복제 지연 허용 가능 여부 판단

실전 팁:
- Analytics 워크로드는 별도 Secondary 노드 운영 (Hidden + Priority 0)
- Read Preference는 애플리케이션 레벨에서 설정 권장
- 복제 지연 모니터링: rs.printSecondaryReplicationInfo()
- Spring Data MongoDB: ReadPreference.secondaryPreferred() 사용
*/
