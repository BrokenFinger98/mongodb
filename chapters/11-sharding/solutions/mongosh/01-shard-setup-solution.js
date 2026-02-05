/**
 * 솔루션: 샤딩 클러스터 초기화
 *
 * 이 솔루션에서 배우는 것:
 * - Config Server Replica Set 초기화 방법
 * - Shard Replica Set 초기화 방법
 * - mongos에 Shard 추가하는 방법
 * - 데이터베이스 샤딩 활성화 방법
 */

// ============================================
// Step 1: 샤딩 클러스터 컨테이너 시작
// ============================================

// 터미널에서 실행:
// cd /Users/yu-sun00/Desktop/mongodb
// docker-compose -f docker/docker-compose.sharding.yml up -d

// 컨테이너 상태 확인:
// docker ps

// 예상 출력: 9개 컨테이너
// - config-server1, config-server2, config-server3
// - shard1-server1, shard1-server2
// - shard2-server1, shard2-server2
// - mongos-router

// ============================================
// Step 2: Config Server Replica Set 초기화
// ============================================

// 터미널에서 config-server1 접속:
// docker exec -it config-server1 mongosh --port 27017

// Config Server Replica Set 초기화
rs.initiate({
    _id: "configReplSet",
    configsvr: true,  // Config Server 필수 설정!
    members: [
        { _id: 0, host: "config-server1:27017" },
        { _id: 1, host: "config-server2:27017" },
        { _id: 2, host: "config-server3:27017" }
    ]
})

// 예상 출력:
// { ok: 1 }

// 10~15초 대기 (Primary 선출)

// 프롬프트 변경 확인:
// configReplSet:PRIMARY>

// ============================================
// Step 3: Config Server 상태 확인
// ============================================

rs.status()

// 주요 확인 사항:
// - set: "configReplSet"
// - configsvr: true
// - members[0~2].stateStr: "PRIMARY", "SECONDARY", "SECONDARY"

// 간단한 상태 확인
print("Config Server 노드:")
rs.status().members.forEach(m => {
    print(`  ${m.name}: ${m.stateStr}`)
})

// 예상 출력:
// Config Server 노드:
//   config-server1:27017: PRIMARY
//   config-server2:27017: SECONDARY
//   config-server3:27017: SECONDARY

// ============================================
// Step 4: Shard 1 Replica Set 초기화
// ============================================

// 새 터미널에서 shard1-server1 접속:
// docker exec -it shard1-server1 mongosh --port 27017

// Shard 1 Replica Set 초기화
rs.initiate({
    _id: "shard1ReplSet",
    members: [
        { _id: 0, host: "shard1-server1:27017" },
        { _id: 1, host: "shard1-server2:27017" }
    ]
})

// 예상 출력:
// { ok: 1 }

// 프롬프트 변경 확인:
// shard1ReplSet:PRIMARY>

// 상태 확인
rs.status()

print("Shard 1 노드:")
rs.status().members.forEach(m => {
    print(`  ${m.name}: ${m.stateStr}`)
})

// ============================================
// Step 5: Shard 2 Replica Set 초기화
// ============================================

// 새 터미널에서 shard2-server1 접속:
// docker exec -it shard2-server1 mongosh --port 27017

// Shard 2 Replica Set 초기화
rs.initiate({
    _id: "shard2ReplSet",
    members: [
        { _id: 0, host: "shard2-server1:27017" },
        { _id: 1, host: "shard2-server2:27017" }
    ]
})

// 예상 출력:
// { ok: 1 }

// 프롬프트 변경 확인:
// shard2ReplSet:PRIMARY>

// 상태 확인
rs.status()

print("Shard 2 노드:")
rs.status().members.forEach(m => {
    print(`  ${m.name}: ${m.stateStr}`)
})

// ============================================
// Step 6: mongos에 Shard 추가
// ============================================

// 새 터미널에서 mongos 접속:
// docker exec -it mongos-router mongosh --port 27017

// Shard 1 추가
sh.addShard("shard1ReplSet/shard1-server1:27017,shard1-server2:27017")

// 예상 출력:
// {
//   shardAdded: 'shard1ReplSet',
//   ok: 1
// }

// Shard 2 추가
sh.addShard("shard2ReplSet/shard2-server1:27017,shard2-server2:27017")

// 예상 출력:
// {
//   shardAdded: 'shard2ReplSet',
//   ok: 1
// }

// ============================================
// Step 7: Shard 추가 확인
// ============================================

sh.status()

// 주요 출력 내용:
// --- Sharding Status ---
//   sharding version: {...}
//   shards:
//     { _id: "shard1ReplSet", host: "shard1ReplSet/shard1-server1:27017,shard1-server2:27017", state: 1 }
//     { _id: "shard2ReplSet", host: "shard2ReplSet/shard2-server1:27017,shard2-server2:27017", state: 1 }
//   databases:
//     { _id: "config", primary: "config", partitioned: true }

// Shard 목록만 확인
print("\n등록된 Shard 목록:")
sh.status().shards.forEach(shard => {
    print(`  - ${shard._id}: ${shard.host}`)
})

// 예상 출력:
//   - shard1ReplSet: shard1ReplSet/shard1-server1:27017,shard1-server2:27017
//   - shard2ReplSet: shard2ReplSet/shard2-server1:27017,shard2-server2:27017

// ============================================
// Step 8: 데이터베이스 샤딩 활성화
// ============================================

// mongos에 접속된 상태에서

sh.enableSharding("testdb")

// 예상 출력:
// {
//   ok: 1
// }

// ============================================
// Step 9: 샤딩 활성화 확인
// ============================================

sh.status()

// databases 섹션에서 testdb 확인:
// databases:
//   { _id: "testdb", primary: "shard1ReplSet", partitioned: true }

// partitioned: true → 샤딩 활성화됨
// primary: "shard1ReplSet" → 샤딩 안 된 컬렉션은 shard1에 저장됨

// 데이터베이스 목록 확인
print("\n샤딩 활성화된 데이터베이스:")
use config
db.databases.find({ partitioned: true }).forEach(db => {
    print(`  - ${db._id}: primary = ${db.primary}`)
})

// ============================================
// Step 10: 전체 샤딩 클러스터 상태 확인
// ============================================

sh.status()

// 전체 구조 요약:
// 1. Config Servers: configReplSet (3 nodes)
// 2. Shards:
//    - shard1ReplSet (2 nodes)
//    - shard2ReplSet (2 nodes)
// 3. Router: mongos
// 4. Databases:
//    - testdb (partitioned: true)

// ============================================
// 추가: 유용한 명령어
// ============================================

// Balancer 상태 확인
sh.getBalancerState()
// 출력: true (활성화됨)

// 현재 샤딩된 컬렉션 목록
use config
db.collections.find().forEach(coll => {
    printjson(coll)
})

// mongos 버전 확인
db.version()

// ============================================
// 핵심 정리
// ============================================

/*
1. 샤딩 클러스터 구성 요소
   - Config Server: 메타데이터 저장 (반드시 Replica Set)
   - Shard: 실제 데이터 저장 (Replica Set 권장)
   - mongos: 쿼리 라우터 (데이터 저장 안 함)

2. 초기화 순서
   1) Config Server Replica Set 초기화 (configsvr: true 필수)
   2) 각 Shard Replica Set 초기화
   3) mongos에 Shard 추가 (sh.addShard)
   4) 데이터베이스 샤딩 활성화 (sh.enableSharding)

3. Config Server 중요성
   - Config Server가 다운되면 샤딩 클러스터 전체 정지
   - 반드시 3-node Replica Set으로 구성
   - 메타데이터: Chunk 범위, Shard 목록, Zone 설정

4. Shard 추가 형식
   - sh.addShard("ReplicaSetName/host1:port,host2:port")
   - Replica Set 이름이 일치해야 함
   - 여러 호스트를 쉼표로 구분

5. 주요 명령어
   - sh.status(): 샤딩 클러스터 전체 상태
   - sh.enableSharding("db"): 데이터베이스 샤딩 활성화
   - sh.shardCollection("db.coll", {key}): 컬렉션 샤딩
   - sh.getBalancerState(): Balancer 상태 확인

실전 팁:
- Config Server는 항상 홀수 개 (3개 또는 5개)
- 각 Shard도 Replica Set으로 구성 (데이터 내구성)
- mongos는 2개 이상 배포 (고가용성)
- Balancer는 야간에만 동작하도록 설정 권장
*/
