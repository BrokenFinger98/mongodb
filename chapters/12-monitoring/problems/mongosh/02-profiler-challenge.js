/**
 * Chapter 12: Monitoring and Performance Tuning
 * Challenge 02: Profiler 설정하고 Slow Query 찾아서 최적화
 *
 * 난이도: ⭐⭐
 *
 * 학습 목표:
 * - Database Profiler를 활성화하고 설정할 수 있다
 * - system.profile 컬렉션에서 Slow Query를 조회할 수 있다
 * - Slow Query를 분석하고 최적화할 수 있다
 *
 * 시나리오:
 * 운영 중인 시스템에서 느린 쿼리를 찾아내고 최적화해야 합니다.
 *
 * 문제:
 * 1. Profiler를 활성화하여 100ms 이상의 쿼리를 기록하세요
 * 2. 여러 쿼리를 실행하여 Slow Query를 생성하세요
 * 3. system.profile에서 Slow Query를 분석하세요
 * 4. 가장 느린 쿼리를 최적화하세요
 */

// ========================================
// Step 1: Profiler 활성화
// ========================================

print("========== Profiler 설정 ==========");

// TODO: 현재 Profiler 상태를 확인하세요
// 힌트: db.getProfilingStatus()

print("현재 Profiler 상태:");
// TODO: 상태 출력


// TODO: Profiler를 레벨 1로 설정하고 slowms를 100으로 설정하세요
// 레벨 1: slowms 이상의 쿼리만 기록
// slowms: 100ms
// 힌트: db.setProfilingLevel(1, { slowms: 100 })


print("✅ Profiler 활성화 완료 (레벨 1, slowms: 100ms)");

// ========================================
// Step 2: 테스트 데이터 준비
// ========================================

print("\n========== 테스트 데이터 준비 ==========");

// TODO: orders 컬렉션이 있다면 삭제하고 새로 생성
// 힌트: db.orders.drop()


// TODO: 20000개의 주문 데이터를 생성하세요
// 필드:
// - orderId: 1 ~ 20000
// - customerId: "customer1" ~ "customer1000" 중 랜덤
// - status: "pending", "processing", "completed", "cancelled" 중 랜덤
// - totalAmount: 5000 ~ 200000 사이 랜덤
// - orderDate: 2024년 1월 1일 ~ 12월 31일 사이 랜덤

const statuses = ["pending", "processing", "completed", "cancelled"];

// TODO: 샘플 데이터 생성 코드를 작성하세요


print(`✅ ${db.orders.countDocuments()} 개의 주문 생성`);

// ========================================
// Step 3: 다양한 쿼리 실행 (Slow Query 생성)
// ========================================

print("\n========== 쿼리 실행 (Slow Query 생성) ==========");

// TODO: 의도적으로 느린 쿼리를 여러 개 실행하세요

// 1. 인덱스 없이 전체 스캔 (느림)
print("Query 1: 인덱스 없이 status 검색...");
// TODO: status가 "completed"인 주문 조회 (limit 100)


// 2. 정규식 검색 (느림)
print("Query 2: 정규식으로 customerId 검색...");
// TODO: customerId가 "customer1"로 시작하는 주문 조회


// 3. 정렬 없이 큰 데이터 조회 (느림)
print("Query 3: 정렬 없이 큰 데이터 조회...");
// TODO: totalAmount >= 50000인 주문을 orderDate 역순으로 정렬


// 4. 복합 조건 검색 (느림)
print("Query 4: 복합 조건 검색...");
// TODO: status가 "completed"이고 totalAmount >= 100000인 주문 조회


print("✅ 4개의 쿼리 실행 완료");

// 잠시 대기 (Profiler가 기록할 시간)
sleep(1000);

// ========================================
// Step 4: Slow Query 조회 및 분석
// ========================================

print("\n========== Slow Query 조회 ==========");

// TODO: system.profile에서 최근 Slow Query 5개를 조회하세요
// 힌트: db.system.profile.find().sort({ ts: -1 }).limit(5)

print("최근 Slow Query 5개:");
// TODO: Slow Query 출력


// TODO: 실행 시간이 100ms 이상인 쿼리를 실행 시간 내림차순으로 조회하세요
// 힌트: millis 필드 사용

print("\n실행 시간 100ms 이상 쿼리 (느린 순):");
// TODO: 쿼리 작성 및 결과 출력


// TODO: 가장 느린 쿼리를 찾아서 상세 정보를 출력하세요
// 출력할 정보:
// - ns (컬렉션 이름)
// - millis (실행 시간)
// - docsExamined (검사한 문서 수)
// - nreturned (반환된 문서 수)
// - planSummary (실행 계획 요약)
// - command (실행된 쿼리)

print("\n가장 느린 쿼리 상세:");
// TODO: 가장 느린 쿼리 찾기 및 출력


// ========================================
// Step 5: 통계 분석
// ========================================

print("\n========== 통계 분석 ==========");

// TODO: COLLSCAN을 사용한 쿼리의 개수를 세세요
// 힌트: planSummary 필드가 "COLLSCAN"인 문서 개수

const collscanCount = 0; // TODO: 계산
print(`COLLSCAN 사용 쿼리: ${collscanCount}개`);

// TODO: 평균 실행 시간을 계산하세요
// 힌트: aggregate의 $avg 사용

print("\n평균 실행 시간:");
// TODO: 평균 실행 시간 계산 및 출력


// TODO: 실행 계획별 쿼리 개수를 집계하세요
// 힌트: $group으로 planSummary별 개수 집계

print("\n실행 계획별 쿼리 개수:");
// TODO: 집계 쿼리 작성 및 출력


// ========================================
// Step 6: 최적화 - 인덱스 생성
// ========================================

print("\n========== 인덱스 생성으로 최적화 ==========");

// TODO: 가장 많이 사용되는 쿼리 패턴을 위한 인덱스를 생성하세요

// 1. status 검색을 위한 인덱스
// TODO: 코드 작성


// 2. status + totalAmount 복합 검색을 위한 인덱스
// TODO: 코드 작성


// 3. orderDate 정렬을 위한 인덱스
// TODO: 코드 작성


print("✅ 인덱스 생성 완료");
print("생성된 인덱스:");
// TODO: 인덱스 목록 출력


// ========================================
// Step 7: 최적화 검증
// ========================================

print("\n========== 최적화 검증 ==========");

// TODO: system.profile을 비우고 (drop) 다시 생성하세요
// 힌트: Profiler를 끄고 → drop → 켜기


// TODO: 동일한 쿼리를 다시 실행하세요
print("최적화된 쿼리 재실행...");

// Query 1: status 검색
// TODO: 코드 작성


// Query 2: status + totalAmount 검색
// TODO: 코드 작성


sleep(1000);

// TODO: 최적화 후 Slow Query를 확인하세요
print("\n최적화 후 Slow Query:");
// TODO: system.profile 조회


// TODO: IXSCAN이 사용되었는지 확인하세요
print("\n실행 계획 확인:");
// TODO: planSummary가 "IXSCAN"인 쿼리 개수 출력


// ========================================
// Step 8: Profiler 비활성화 및 정리
// ========================================

print("\n========== 정리 ==========");

// TODO: Profiler를 비활성화하세요 (레벨 0)
// 힌트: db.setProfilingLevel(0)


// TODO: system.profile의 크기를 확인하세요
// 힌트: db.system.profile.stats().size


print("✅ Profiler 비활성화 완료");

print("\n========== 문제 완료 ==========");
print("다음을 확인하세요:");
print("1. Profiler로 Slow Query를 수집할 수 있는가?");
print("2. system.profile에서 쿼리를 분석할 수 있는가?");
print("3. COLLSCAN이 IXSCAN으로 개선되었는가?");
print("4. 최적화 후 실행 시간이 감소했는가?");
print("\n💡 힌트: solutions/mongosh/02-profiler-challenge.js 참조");
