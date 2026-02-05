/**
 * 솔루션: Primary 장애 시뮬레이션 및 Failover 확인
 *
 * 이 솔루션에서 배우는 것:
 * - Primary 장애 시 자동 Failover 메커니즘
 * - Election 프로세스와 과반수 투표
 * - 데이터 일관성 보장 (Oplog 복제)
 * - rs.stepDown()으로 수동 Primary 전환
 */

// ============================================
// Step 1: 초기 데이터 삽입 (Primary에서)
// ============================================

// mongosh mongodb://localhost:27017 (mongo1, PRIMARY)

use testdb

// 100개 데이터 삽입
for (let i = 1; i <= 100; i++) {
    db.failover_test.insertOne({
        id: i,
        message: `Initial data-${i}`,
        createdAt: new Date()
    })
}

print(`총 ${db.failover_test.countDocuments()}개 문서 삽입됨`)
// 출력: 총 100개 문서 삽입됨

// ============================================
// Step 2: 현재 Primary 확인
// ============================================

let status = rs.status()
let primary = status.members.find(m => m.stateStr === "PRIMARY")
print(`현재 Primary: ${primary.name}`)
// 출력: 현재 Primary: mongo1:27017

// ============================================
// Step 3: Secondary에서 데이터 확인
// ============================================

// 새 터미널: mongosh mongodb://localhost:27018 (mongo2, SECONDARY)

// Secondary 읽기 활성화
rs.secondaryOk()

use testdb

// 데이터 개수 확인
print(`Secondary 데이터 개수: ${db.failover_test.countDocuments()}`)
// 출력: Secondary 데이터 개수: 100

// 샘플 데이터 확인
db.failover_test.find().limit(3).forEach(doc => printjson(doc))

// ============================================
// Step 4: Primary 중지 (터미널에서)
// ============================================

// 새 터미널:
// docker stop mongo1

print("mongo1 (PRIMARY) 중지됨. 10~15초 대기 후 Election 진행...")

// ============================================
// Step 5: Election 진행 확인 (mongo2에서)
// ============================================

// mongosh mongodb://localhost:27018 (mongo2)

// 10~15초 대기

rs.status()

// 새로운 Primary 확인
let newStatus = rs.status()
let newPrimary = newStatus.members.find(m => m.stateStr === "PRIMARY")
print(`새로운 Primary: ${newPrimary.name}`)
// 출력: 새로운 Primary: mongo2:27017 (또는 mongo3:27017)

// mongo1 상태 확인
let downNode = newStatus.members.find(m => m.name === "mongo1:27017")
print(`mongo1 상태: ${downNode.stateStr}`)
// 출력: mongo1 상태: (not reachable/healthy)

// ============================================
// Step 6: 새 Primary에서 추가 데이터 삽입
// ============================================

// mongo2가 Primary가 된 경우: mongosh mongodb://localhost:27018

use testdb

// 50개 데이터 추가 삽입
for (let i = 101; i <= 150; i++) {
    db.failover_test.insertOne({
        id: i,
        message: `After failover-${i}`,
        createdAt: new Date()
    })
}

print(`Failover 후 데이터 개수: ${db.failover_test.countDocuments()}`)
// 출력: Failover 후 데이터 개수: 150

// ============================================
// Step 7: 데이터 개수 확인
// ============================================

db.failover_test.countDocuments()
// 출력: 150

// Failover 후 삽입된 데이터 확인
db.failover_test.find({ id: { $gte: 101 } }).limit(5).forEach(doc => {
    printjson(doc)
})

// ============================================
// Step 8: 원래 Primary 재시작 (터미널에서)
// ============================================

// 터미널:
// docker start mongo1

print("mongo1 재시작. 1~2분 대기 중...")

// ============================================
// Step 9: mongo1 재가입 확인
// ============================================

// 1~2분 후 mongosh mongodb://localhost:27017 (mongo1)

rs.status()

// mongo1 역할 확인
let reJoinStatus = rs.status()
let mongo1 = reJoinStatus.members.find(m => m.name === "mongo1:27017")
print(`mongo1 역할: ${mongo1.stateStr}`)
// 출력: mongo1 역할: SECONDARY

// mongo1은 이제 SECONDARY로 동작
// mongo2 (또는 mongo3)는 계속 PRIMARY로 유지

// ============================================
// Step 10: mongo1에서 데이터 일관성 확인
// ============================================

// mongosh mongodb://localhost:27017 (mongo1, SECONDARY)

// Secondary 읽기 활성화
rs.secondaryOk()

use testdb

// 데이터 개수 확인
print(`mongo1 데이터 개수: ${db.failover_test.countDocuments()}`)
// 출력: mongo1 데이터 개수: 150

// Failover 중 삽입된 데이터 확인
print("\nFailover 중 삽입된 데이터:")
db.failover_test.find({ id: { $gte: 101, $lte: 105 } }).forEach(doc => {
    printjson(doc)
})

// 결론: mongo1이 다운된 동안 삽입된 데이터도 정상 복제됨!

// ============================================
// Step 11: 강제로 mongo1을 다시 Primary로 만들기
// ============================================

// 현재 Primary (mongo2 또는 mongo3)에 접속
// mongosh mongodb://localhost:27018 (mongo2가 PRIMARY인 경우)

// Primary를 자발적으로 내려놓음
rs.stepDown()

// 출력:
// { ok: 1 }

// 10~15초 대기

// rs.status()로 확인
rs.status()

// mongo1이 다시 PRIMARY로 선출됨 (priority가 2로 더 높음)
let finalStatus = rs.status()
let finalPrimary = finalStatus.members.find(m => m.stateStr === "PRIMARY")
print(`최종 Primary: ${finalPrimary.name}`)
// 출력: 최종 Primary: mongo1:27017

// ============================================
// 전체 상태 확인 (mongo1에서)
// ============================================

// mongosh mongodb://localhost:27017 (mongo1, PRIMARY)

print("\n=== 최종 Replica Set 상태 ===")
rs.status().members.forEach(m => {
    print(`${m.name}: ${m.stateStr} (health: ${m.health})`)
})

// 출력:
// mongo1:27017: PRIMARY (health: 1)
// mongo2:27017: SECONDARY (health: 1)
// mongo3:27017: SECONDARY (health: 1)

// 모든 노드의 데이터 개수 확인
use testdb
print(`\n총 데이터 개수: ${db.failover_test.countDocuments()}`)
// 출력: 총 데이터 개수: 150

// ============================================
// 핵심 정리
// ============================================

/*
1. Failover 프로세스
   - Primary 장애 감지: 10초 (Heartbeat 타임아웃)
   - Election 시작: Secondary들이 투표 시작
   - 과반수 확보: 2/3 투표 필요 (3-node Replica Set)
   - 새 Primary 선출: 평균 12초 소요

2. 데이터 일관성 보장
   - Oplog를 통한 비동기 복제
   - Primary 장애 시에도 데이터 손실 없음
   - Write Concern "majority"로 과반수 확인 가능

3. Election 메커니즘
   - Priority 높은 노드가 우선 후보
   - 과반수 투표로 Split Brain 방지
   - Network Partition 시 과반수 그룹만 쓰기 가능

4. rs.stepDown()
   - Primary를 수동으로 내려놓기
   - 유지보수나 재선출이 필요할 때 사용
   - Priority 높은 노드가 다시 Primary 후보

5. 확인 포인트
   - Failover 중 약간의 다운타임 (10~12초)
   - 새 Primary에서 쓰기 즉시 재개
   - 원래 Primary는 Secondary로 재가입
   - Failover 중 삽입된 데이터도 복제됨

실전 팁:
- 운영 환경에서는 최소 3-node Replica Set 권장
- Oplog 크기는 최소 24시간, 권장 48시간 분량
- Balancer 윈도우 설정으로 야간에만 마이그레이션
- 모니터링: rs.status(), rs.printReplicationInfo()
*/
