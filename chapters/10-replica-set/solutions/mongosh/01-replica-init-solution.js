/**
 * 솔루션: Replica Set 초기화 및 상태 확인
 *
 * 이 솔루션에서 배우는 것:
 * - rs.initiate()로 Replica Set 초기화하는 방법
 * - priority를 사용하여 Primary 우선순위 설정
 * - rs.status(), rs.conf()로 상태 및 설정 확인
 */

// ============================================
// Step 1: Docker Compose로 Replica Set 시작
// ============================================

// 터미널에서 실행:
// cd /Users/yu-sun00/Desktop/mongodb
// docker-compose -f docker/docker-compose.replica.yml up -d
// docker ps  // 3개 컨테이너 확인: mongo1, mongo2, mongo3

// ============================================
// Step 2: mongo1 컨테이너에 접속
// ============================================

// mongosh mongodb://localhost:27017

// ============================================
// Step 3: Replica Set 초기화
// ============================================

rs.initiate({
    _id: "rs0",
    members: [
        { _id: 0, host: "mongo1:27017", priority: 2 },
        { _id: 1, host: "mongo2:27017", priority: 1 },
        { _id: 2, host: "mongo3:27017", priority: 1 }
    ]
})

// 예상 출력:
// { ok: 1 }

// 10~15초 대기 (Primary 선출)

// 프롬프트 변경 확인:
// rs0:PRIMARY>  (mongo1이 Primary가 됨)

// ============================================
// Step 4: Replica Set 상태 확인
// ============================================

rs.status()

// 주요 출력 내용:
// {
//   set: "rs0",
//   myState: 1,  // 1 = PRIMARY
//   members: [
//     {
//       _id: 0,
//       name: "mongo1:27017",
//       stateStr: "PRIMARY",
//       health: 1,
//       uptime: 120
//     },
//     {
//       _id: 1,
//       name: "mongo2:27017",
//       stateStr: "SECONDARY",
//       health: 1,
//       uptime: 120
//     },
//     {
//       _id: 2,
//       name: "mongo3:27017",
//       stateStr: "SECONDARY",
//       health: 1,
//       uptime: 120
//     }
//   ],
//   ok: 1
// }

// ============================================
// Step 5: Primary와 Secondary 정보 출력
// ============================================

// Primary 노드 찾기
let status = rs.status()
let primary = status.members.find(m => m.stateStr === "PRIMARY")
print("Primary 노드: " + primary.name)

// Secondary 노드 찾기
let secondaries = status.members.filter(m => m.stateStr === "SECONDARY")
print("\nSecondary 노드:")
secondaries.forEach(s => {
    print("  - " + s.name + " (health: " + s.health + ")")
})

// 예상 출력:
// Primary 노드: mongo1:27017
//
// Secondary 노드:
//   - mongo2:27017 (health: 1)
//   - mongo3:27017 (health: 1)

// ============================================
// Step 6: Replica Set 설정 확인
// ============================================

rs.conf()

// 주요 출력 내용:
// {
//   _id: "rs0",
//   version: 1,
//   members: [
//     { _id: 0, host: "mongo1:27017", priority: 2 },
//     { _id: 1, host: "mongo2:27017", priority: 1 },
//     { _id: 2, host: "mongo3:27017", priority: 1 }
//   ]
// }

// priority 값 확인
let conf = rs.conf()
print("\n각 멤버의 Priority:")
conf.members.forEach(m => {
    print(`  - ${m.host}: priority = ${m.priority}`)
})

// 예상 출력:
//   - mongo1:27017: priority = 2
//   - mongo2:27017: priority = 1
//   - mongo3:27017: priority = 1

// ============================================
// 추가: 간단한 상태 확인 명령어
// ============================================

// Primary 확인
db.isMaster().primary
// 출력: "mongo1:27017"

// 내가 Primary인지 확인
db.isMaster().ismaster
// 출력: true (mongo1에서 실행 시)

// Replica Set 이름 확인
db.isMaster().setName
// 출력: "rs0"

// ============================================
// 핵심 정리
// ============================================

/*
1. rs.initiate()는 최초 1회만 실행
   - Replica Set 구성 정보를 Config Server에 저장
   - 이후에는 rs.reconfig()로 설정 변경

2. priority 값의 의미
   - 0: Primary가 될 수 없음 (투표권은 있음)
   - 1: 일반 우선순위 (기본값)
   - 2~1000: 높은 우선순위 (Primary 선호)

3. Election 프로세스
   - 초기화 시 priority가 가장 높은 노드가 Primary 후보
   - 과반수 투표로 Primary 선출 (3-node → 2/3 필요)
   - 평균 12초 소요

4. 주요 명령어
   - rs.status(): 현재 상태 확인 (역할, health, uptime)
   - rs.conf(): 설정 확인 (priority, host)
   - rs.isMaster(): 간단한 상태 확인
   - db.isMaster(): 현재 노드 정보 확인
*/
