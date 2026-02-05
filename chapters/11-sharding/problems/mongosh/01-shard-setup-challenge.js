/**
 * 문제: 샤딩 클러스터 초기화
 * 난이도: ⭐⭐⭐
 *
 * 학습 목표:
 * - Config Server Replica Set 초기화
 * - Shard Replica Set 초기화 (2개)
 * - mongos에 Shard 추가
 * - 데이터베이스 샤딩 활성화
 *
 * 요구사항:
 * 1. Docker Compose로 샤딩 클러스터 실행 (docker-compose.sharding.yml)
 * 2. Config Server Replica Set 초기화 (configReplSet, 3 nodes)
 * 3. Shard 1 Replica Set 초기화 (shard1ReplSet, 2 nodes)
 * 4. Shard 2 Replica Set 초기화 (shard2ReplSet, 2 nodes)
 * 5. mongos에 Shard 1, Shard 2 추가
 * 6. testdb 데이터베이스 샤딩 활성화
 * 7. 샤딩 클러스터 전체 상태 확인
 *
 * 단계별 힌트:
 *
 * Step 1: 샤딩 클러스터 컨테이너 시작
 * TODO: docker-compose -f docker/docker-compose.sharding.yml up -d
 * TODO: docker ps로 9개 컨테이너 확인
 * - 3개 Config Server (config-server1~3)
 * - 2개 Shard 1 (shard1-server1~2)
 * - 2개 Shard 2 (shard2-server1~2)
 * - 1개 mongos Router
 */

// TODO: 터미널에서 Docker Compose 실행


/**
 * Step 2: Config Server Replica Set 초기화
 * TODO: config-server1 컨테이너에 접속
 * docker exec -it config-server1 mongosh --port 27017
 *
 * TODO: rs.initiate()로 Config Server 초기화
 * - _id: "configReplSet"
 * - configsvr: true (필수!)
 * - members:
 *   - config-server1:27017
 *   - config-server2:27017
 *   - config-server3:27017
 */

// TODO: Config Server 초기화 명령어를 작성하세요


/**
 * Step 3: Config Server 상태 확인
 * TODO: rs.status()로 모든 Config Server 노드 확인
 * TODO: 프롬프트가 "configReplSet:PRIMARY>"로 변경되었는지 확인
 */

// TODO: 상태 확인 명령어를 작성하세요


/**
 * Step 4: Shard 1 Replica Set 초기화
 * 새 터미널:
 * docker exec -it shard1-server1 mongosh --port 27017
 *
 * TODO: rs.initiate()로 Shard 1 초기화
 * - _id: "shard1ReplSet"
 * - members:
 *   - shard1-server1:27017
 *   - shard1-server2:27017
 */

// TODO: Shard 1 초기화 명령어를 작성하세요


/**
 * Step 5: Shard 2 Replica Set 초기화
 * 새 터미널:
 * docker exec -it shard2-server1 mongosh --port 27017
 *
 * TODO: rs.initiate()로 Shard 2 초기화
 * - _id: "shard2ReplSet"
 * - members:
 *   - shard2-server1:27017
 *   - shard2-server2:27017
 */

// TODO: Shard 2 초기화 명령어를 작성하세요


/**
 * Step 6: mongos에 Shard 추가
 * 새 터미널:
 * docker exec -it mongos-router mongosh --port 27017
 *
 * TODO: sh.addShard()로 Shard 1 추가
 * 힌트: "shard1ReplSet/shard1-server1:27017,shard1-server2:27017"
 *
 * TODO: sh.addShard()로 Shard 2 추가
 * 힌트: "shard2ReplSet/shard2-server1:27017,shard2-server2:27017"
 */

// TODO: Shard 추가 명령어를 작성하세요


/**
 * Step 7: Shard 추가 확인
 * TODO: sh.status()로 Shard 목록 확인
 * 힌트: shards 섹션에 shard1ReplSet, shard2ReplSet 표시됨
 */

// TODO: Shard 목록 확인 명령어를 작성하세요


/**
 * Step 8: 데이터베이스 샤딩 활성화
 * TODO: sh.enableSharding("testdb")로 testdb 샤딩 활성화
 */

// TODO: 샤딩 활성화 명령어를 작성하세요


/**
 * Step 9: 샤딩 활성화 확인
 * TODO: sh.status()로 databases 섹션 확인
 * - testdb가 partitioned: true인지 확인
 * - primary shard 확인 (샤딩 안 된 컬렉션 저장 위치)
 */

// TODO: 활성화 확인 명령어를 작성하세요


/**
 * Step 10: 전체 샤딩 클러스터 상태 확인
 * TODO: sh.status()로 전체 구성 확인
 * - Config Server 정보
 * - Shard 목록
 * - 데이터베이스 목록
 */

// TODO: 전체 상태 확인 명령어를 작성하세요


/**
 * 예상 결과:
 *
 * sh.status() 출력:
 * --- Sharding Status ---
 *   sharding version: {...}
 *   shards:
 *     { _id: "shard1ReplSet", host: "shard1ReplSet/shard1-server1:27017,shard1-server2:27017", state: 1 }
 *     { _id: "shard2ReplSet", host: "shard2ReplSet/shard2-server1:27017,shard2-server2:27017", state: 1 }
 *   databases:
 *     { _id: "testdb", primary: "shard1ReplSet", partitioned: true }
 */

/**
 * 확인 포인트:
 * 1. Config Server Replica Set이 정상 초기화되었는가?
 * 2. Shard 1, Shard 2 Replica Set이 정상 초기화되었는가?
 * 3. mongos에 2개 Shard가 추가되었는가?
 * 4. testdb가 샤딩 활성화되었는가? (partitioned: true)
 *
 * 참고:
 * - Config Server는 반드시 configsvr: true 설정 필요
 * - mongos는 데이터를 저장하지 않음 (라우터 역할만)
 * - 솔루션은 solutions/mongosh/01-shard-setup-solution.js 참조
 */
