/**
 * 문제: Primary 장애 시뮬레이션 및 Failover 확인
 * 난이도: ⭐⭐⭐
 *
 * 학습 목표:
 * - Primary 노드 중지 시 자동 Failover 확인
 * - Election 프로세스 이해
 * - Secondary 승격 및 데이터 일관성 확인
 * - Primary 복구 후 Secondary로 재가입 확인
 *
 * 요구사항:
 * 1. Replica Set에 테스트 데이터 100개 삽입
 * 2. Primary 노드 중지 (docker stop)
 * 3. 새로운 Primary 선출 확인 (10~12초 소요)
 * 4. 새 Primary에서 데이터 추가 삽입
 * 5. 원래 Primary 재시작 후 Secondary로 재가입 확인
 * 6. 데이터 일관성 확인 (모든 노드 동일 데이터)
 *
 * 단계별 힌트:
 *
 * Step 1: 초기 데이터 삽입 (Primary에서)
 * TODO: testdb.failover_test 컬렉션에 100개 문서 삽입
 * - { id: 1~100, message: "Initial data-N", createdAt: new Date() }
 */

// TODO: 데이터 삽입 코드를 작성하세요 (for loop 사용)


/**
 * Step 2: 현재 Primary 확인
 * TODO: rs.status()로 현재 Primary 노드 이름 확인
 * 힌트: members 배열에서 stateStr이 "PRIMARY"인 노드 찾기
 */

// TODO: Primary 확인 코드를 작성하세요


/**
 * Step 3: Secondary에서 데이터 확인
 * 새 터미널 열기: mongosh mongodb://localhost:27018 (mongo2)
 *
 * TODO: Secondary에서 읽기 활성화
 * 힌트: rs.secondaryOk() 또는 db.getMongo().setReadPref("secondary")
 *
 * TODO: 데이터 개수 확인 (100개여야 함)
 */

// TODO: Secondary 읽기 활성화 및 데이터 확인 코드를 작성하세요


/**
 * Step 4: Primary 중지 (터미널에서)
 * TODO: docker stop mongo1
 *
 * Step 5: Election 진행 확인 (mongo2 또는 mongo3에서)
 * TODO: 10~15초 대기 후 rs.status()로 새 Primary 확인
 * 힌트: mongo2 또는 mongo3 중 하나가 PRIMARY로 승격됨
 */

// TODO: 새 Primary 확인 코드를 작성하세요


/**
 * Step 6: 새 Primary에서 추가 데이터 삽입
 * TODO: 새 Primary에서 50개 데이터 추가 삽입
 * - { id: 101~150, message: "After failover-N", createdAt: new Date() }
 */

// TODO: 추가 데이터 삽입 코드를 작성하세요


/**
 * Step 7: 데이터 개수 확인
 * TODO: db.failover_test.countDocuments()로 150개 확인
 */

// TODO: 데이터 개수 확인 코드를 작성하세요


/**
 * Step 8: 원래 Primary 재시작 (터미널에서)
 * TODO: docker start mongo1
 *
 * Step 9: mongo1 재가입 확인 (1~2분 후)
 * mongosh mongodb://localhost:27017 접속
 *
 * TODO: rs.status()로 mongo1이 SECONDARY로 재가입 확인
 */

// TODO: mongo1 상태 확인 코드를 작성하세요


/**
 * Step 10: mongo1에서 데이터 일관성 확인
 * TODO: rs.secondaryOk() 활성화
 * TODO: db.failover_test.countDocuments() → 150개 확인
 * TODO: Failover 중 삽입된 데이터 확인
 */

// TODO: 데이터 일관성 확인 코드를 작성하세요


/**
 * Step 11: 강제로 mongo1을 다시 Primary로 만들기 (선택 사항)
 * TODO: 현재 Primary에 접속하여 rs.stepDown() 실행
 * TODO: 10~15초 후 mongo1이 PRIMARY로 재선출되는지 확인
 * 힌트: mongo1의 priority가 2로 더 높음
 */

// TODO: stepDown 및 재선출 확인 코드를 작성하세요


/**
 * 예상 결과:
 *
 * 초기 상태:
 * - mongo1: PRIMARY, 100개 데이터
 * - mongo2: SECONDARY, 100개 데이터
 * - mongo3: SECONDARY, 100개 데이터
 *
 * mongo1 중지 후:
 * - mongo1: (not reachable/healthy)
 * - mongo2: PRIMARY (또는 mongo3), 150개 데이터
 * - mongo3: SECONDARY (또는 mongo2), 150개 데이터
 *
 * mongo1 재시작 후:
 * - mongo1: SECONDARY, 150개 데이터 (복제됨)
 * - mongo2: PRIMARY, 150개 데이터
 * - mongo3: SECONDARY, 150개 데이터
 *
 * rs.stepDown() 후:
 * - mongo1: PRIMARY (priority가 2로 더 높음)
 * - mongo2: SECONDARY
 * - mongo3: SECONDARY
 */

/**
 * 확인 포인트:
 * 1. Failover가 자동으로 발생했는가? (10~12초 내)
 * 2. 새 Primary에서 쓰기가 정상 동작했는가?
 * 3. 원래 Primary가 Secondary로 재가입했는가?
 * 4. Failover 중 삽입된 데이터가 모든 노드에 복제되었는가?
 * 5. rs.stepDown()으로 강제 재선출이 동작했는가?
 *
 * 참고:
 * - Election은 과반수 투표 필요 (3-node → 2/3 필요)
 * - Failover 중 약간의 다운타임 발생 (10~12초)
 * - 솔루션은 solutions/mongosh/02-failover-solution.js 참조
 */
