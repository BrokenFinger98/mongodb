/**
 * 문제: Replica Set 초기화 및 상태 확인
 * 난이도: ⭐⭐
 *
 * 학습 목표:
 * - rs.initiate()로 Replica Set 초기화
 * - rs.status(), rs.conf()로 상태 확인
 * - Primary/Secondary 역할 확인
 *
 * 요구사항:
 * 1. Docker Compose로 3-node Replica Set 실행 (docker-compose.replica.yml)
 * 2. Replica Set 초기화 (rs0, mongo1/mongo2/mongo3)
 * 3. mongo1의 priority를 2로 설정 (Primary 우선)
 * 4. mongo2, mongo3의 priority를 1로 설정
 * 5. 모든 노드의 상태와 역할 확인
 *
 * 단계별 힌트:
 *
 * Step 1: Replica Set 컨테이너 시작
 * TODO: docker-compose -f docker/docker-compose.replica.yml up -d
 *
 * Step 2: mongo1 컨테이너에 접속
 * TODO: mongosh mongodb://localhost:27017
 *
 * Step 3: Replica Set 초기화
 * TODO: rs.initiate()를 사용하여 3-node Replica Set 구성
 * - _id: "rs0"
 * - members:
 *   - mongo1:27017 (priority: 2)
 *   - mongo2:27017 (priority: 1)
 *   - mongo3:27017 (priority: 1)
 */

// TODO: Replica Set 초기화 명령어를 작성하세요


/**
 * Step 4: Replica Set 상태 확인
 * TODO: rs.status()로 모든 노드의 상태 확인
 *
 * 확인 사항:
 * - mongo1이 PRIMARY인가?
 * - mongo2, mongo3이 SECONDARY인가?
 * - 모든 노드의 health가 1인가?
 */

// TODO: 상태 확인 명령어를 작성하세요


/**
 * Step 5: Primary와 Secondary 정보 출력
 * TODO: 다음 정보를 출력하는 코드 작성
 * - Primary 노드 이름
 * - Secondary 노드 이름 목록
 * - 각 노드의 health 상태
 *
 * 힌트:
 * rs.status().members 배열을 forEach로 순회
 * stateStr이 "PRIMARY"인 노드 찾기
 */

// TODO: 노드 정보 출력 코드를 작성하세요


/**
 * Step 6: Replica Set 설정 확인
 * TODO: rs.conf()로 설정 확인
 * - 각 멤버의 priority 값 확인
 * - _id 확인
 */

// TODO: 설정 확인 명령어를 작성하세요


/**
 * 예상 결과:
 *
 * rs.status() 출력:
 * {
 *   set: "rs0",
 *   members: [
 *     { _id: 0, name: "mongo1:27017", stateStr: "PRIMARY", health: 1 },
 *     { _id: 1, name: "mongo2:27017", stateStr: "SECONDARY", health: 1 },
 *     { _id: 2, name: "mongo3:27017", stateStr: "SECONDARY", health: 1 }
 *   ]
 * }
 *
 * rs.conf() 출력:
 * {
 *   _id: "rs0",
 *   members: [
 *     { _id: 0, host: "mongo1:27017", priority: 2 },
 *     { _id: 1, host: "mongo2:27017", priority: 1 },
 *     { _id: 2, host: "mongo3:27017", priority: 1 }
 *   ]
 * }
 */

/**
 * 참고:
 * - Replica Set 초기화는 최초 1회만 실행
 * - Primary 선출에 10~15초 소요
 * - 솔루션은 solutions/mongosh/01-replica-init-solution.js 참조
 */
