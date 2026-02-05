/**
 * Chapter 12: Monitoring and Performance Tuning
 * Challenge 04: 종합 성능 최적화 시나리오
 *
 * 난이도: ⭐⭐⭐
 *
 * 학습 목표:
 * - 실제 운영 환경의 성능 문제를 진단하고 해결할 수 있다
 * - explain, Profiler, indexStats를 종합적으로 활용할 수 있다
 * - 여러 쿼리를 동시에 최적화할 수 있다
 * - Aggregation Pipeline 최적화를 수행할 수 있다
 *
 * 시나리오:
 * 전자상거래 플랫폼에서 다음 3개의 API가 느려서 고객 불만이 발생하고 있습니다.
 * 모든 쿼리를 분석하고 최적화하여 성능을 개선하세요.
 *
 * API 목록:
 * 1. 상품 검색 API: 카테고리와 가격 범위로 검색
 * 2. 주문 내역 API: 고객별 최근 주문 조회
 * 3. 매출 리포트 API: 월별 카테고리별 매출 집계
 */

// ========================================
// Step 1: 초기 데이터 준비
// ========================================

print("========== 초기 데이터 준비 ==========");

// TODO: 기존 컬렉션 삭제
// products, orders 컬렉션


// TODO: products 컬렉션 생성 (10000개)
// 필드:
// - productId: 1 ~ 10000
// - name: "Product 1" ~ "Product 10000"
// - category: "Electronics", "Books", "Clothing", "Home", "Sports" 중 랜덤
// - price: 5000 ~ 500000 사이 랜덤
// - stock: 0 ~ 1000 사이 랜덤
// - rating: 1.0 ~ 5.0 사이 랜덤 (소수점 1자리)

const categories = ["Electronics", "Books", "Clothing", "Home", "Sports"];

// TODO: products 데이터 생성


print(`✅ ${db.products.countDocuments()} 개의 상품 생성`);

// TODO: orders 컬렉션 생성 (50000개)
// 필드:
// - orderId: 1 ~ 50000
// - customerId: "customer1" ~ "customer5000" 중 랜덤
// - productId: 1 ~ 10000 중 랜덤
// - category: products의 category와 동일하게 (임의로 설정)
// - quantity: 1 ~ 10 사이 랜덤
// - totalAmount: 10000 ~ 1000000 사이 랜덤
// - orderDate: 2024년 1월 1일 ~ 12월 31일 사이 랜덤
// - status: "pending", "completed", "cancelled" 중 랜덤

const orderStatuses = ["pending", "completed", "cancelled"];

// TODO: orders 데이터 생성


print(`✅ ${db.orders.countDocuments()} 개의 주문 생성`);

// ========================================
// Step 2: Profiler 활성화
// ========================================

print("\n========== Profiler 활성화 ==========");

// TODO: Profiler를 레벨 1로 설정 (slowms: 50ms)


print("✅ Profiler 활성화 완료 (slowms: 50ms)");

// ========================================
// Step 3: 최적화 전 - 쿼리 실행 및 성능 측정
// ========================================

print("\n========== 최적화 전 - 쿼리 실행 ==========");

// TODO: Query 1 - 상품 검색 API
print("\n[Query 1] 상품 검색 API");
print("조건: category='Electronics' AND price >= 100000");
print("정렬: price 오름차순");
print("제한: 20개");

const query1 = {
    category: "Electronics",
    price: { $gte: 100000 }
};

// TODO: explain("executionStats")로 분석
const explain1Before = null; // TODO: 코드 작성

print("성능 지표:");
// TODO: executionTimeMillis, totalDocsExamined, nReturned, stage 출력


// TODO: Query 2 - 주문 내역 API
print("\n[Query 2] 주문 내역 API");
print("조건: customerId='customer100'");
print("정렬: orderDate 내림차순");
print("제한: 10개");

const query2 = {
    customerId: "customer100"
};

// TODO: explain("executionStats")로 분석


print("성능 지표:");
// TODO: 성능 지표 출력


// TODO: Query 3 - 매출 리포트 API (Aggregation)
print("\n[Query 3] 매출 리포트 API");
print("조건: status='completed' AND orderDate >= 2024-06-01");
print("집계: 월별, 카테고리별 매출 합계");
print("정렬: 매출액 내림차순");

// TODO: Aggregation Pipeline 작성 및 explain
// Pipeline:
// 1. $match: status="completed" AND orderDate >= 2024-06-01
// 2. $group: month, category별 totalAmount 합계
// 3. $sort: 매출액 내림차순


print("성능 지표:");
// TODO: 성능 지표 출력


// ========================================
// Step 4: Profiler 데이터 분석
// ========================================

print("\n========== Profiler 데이터 분석 ==========");

sleep(1000);

// TODO: system.profile에서 가장 느린 쿼리 3개를 찾으세요
print("가장 느린 쿼리 Top 3:");
// TODO: 쿼리 작성 및 출력


// TODO: COLLSCAN을 사용한 쿼리 개수를 세세요
const collscanCount = 0; // TODO: 계산
print(`\nCOLLSCAN 사용 쿼리: ${collscanCount}개`);

// ========================================
// Step 5: 인덱스 최적화 전략 수립
// ========================================

print("\n========== 인덱스 최적화 전략 ==========");

print("Query 1 최적화 전략:");
print("- 필요한 인덱스: { category: 1, price: 1 }");
print("- 이유: category는 Equality, price는 Range (ESR Rule)");

print("\nQuery 2 최적화 전략:");
print("- 필요한 인덱스: { customerId: 1, orderDate: -1 }");
print("- 이유: customerId는 Equality, orderDate는 Sort");

print("\nQuery 3 최적화 전략:");
print("- 필요한 인덱스: { status: 1, orderDate: 1, category: 1, totalAmount: 1 }");
print("- 이유: $match 조건 (status, orderDate) + $group 필드 (category, totalAmount)");

// ========================================
// Step 6: 인덱스 생성
// ========================================

print("\n========== 인덱스 생성 ==========");

// TODO: Query 1을 위한 인덱스 생성 (products 컬렉션)
print("1. products: { category: 1, price: 1 }");
// TODO: 코드 작성


// TODO: Query 2를 위한 인덱스 생성 (orders 컬렉션)
print("2. orders: { customerId: 1, orderDate: -1 }");
// TODO: 코드 작성


// TODO: Query 3을 위한 인덱스 생성 (orders 컬렉션)
print("3. orders: { status: 1, orderDate: 1 }");
// TODO: 코드 작성


print("✅ 인덱스 생성 완료");

// TODO: 생성된 인덱스 확인
print("\nproducts 인덱스:");
// TODO: 인덱스 목록 출력

print("\norders 인덱스:");
// TODO: 인덱스 목록 출력


// ========================================
// Step 7: 최적화 후 - 쿼리 재실행 및 성능 측정
// ========================================

print("\n========== 최적화 후 - 쿼리 재실행 ==========");

// TODO: Profiler 초기화 (선택사항)
// db.setProfilingLevel(0)
// db.system.profile.drop()
// db.setProfilingLevel(1, { slowms: 50 })

// TODO: Query 1 재실행
print("\n[Query 1] 상품 검색 API (최적화 후)");
const explain1After = null; // TODO: 코드 작성

print("성능 지표:");
// TODO: 성능 지표 출력


// TODO: Query 2 재실행
print("\n[Query 2] 주문 내역 API (최적화 후)");
const explain2After = null; // TODO: 코드 작성

print("성능 지표:");
// TODO: 성능 지표 출력


// TODO: Query 3 재실행
print("\n[Query 3] 매출 리포트 API (최적화 후)");
// TODO: Aggregation 재실행 및 explain

print("성능 지표:");
// TODO: 성능 지표 출력


// ========================================
// Step 8: 성능 비교 리포트
// ========================================

print("\n========== 성능 비교 리포트 ==========");

// TODO: 각 쿼리의 최적화 전후를 비교하여 출력하세요

print("\n[Query 1] 상품 검색 API");
print("최적화 전:");
print("  - 실행 시간: ? ms");
print("  - 검사 문서: ?");
print("  - Stage: ?");
print("최적화 후:");
print("  - 실행 시간: ? ms");
print("  - 검사 문서: ?");
print("  - Stage: ?");
print("  - 개선율: ?%");

print("\n[Query 2] 주문 내역 API");
// TODO: 비교 리포트 출력

print("\n[Query 3] 매출 리포트 API");
// TODO: 비교 리포트 출력


// ========================================
// Step 9: 인덱스 사용 통계 확인
// ========================================

print("\n========== 인덱스 사용 통계 ==========");

// TODO: products 컬렉션의 인덱스 사용 통계
print("products 인덱스 사용 통계:");
// TODO: $indexStats 조회


// TODO: orders 컬렉션의 인덱스 사용 통계
print("\norders 인덱스 사용 통계:");
// TODO: $indexStats 조회


// ========================================
// Step 10: 추가 최적화 - Aggregation Pipeline 재구성
// ========================================

print("\n========== 추가 최적화 - Aggregation Pipeline 재구성 ==========");

// Query 3의 Pipeline을 더 효율적으로 재구성
print("Pipeline 최적화 포인트:");
print("1. $match를 가장 앞에 배치 (인덱스 활용)");
print("2. 불필요한 필드 제거 ($project)");
print("3. $group 전에 데이터 필터링");

// TODO: 최적화된 Pipeline을 작성하세요
// 개선 사항:
// - $match를 최대한 구체적으로 작성
// - $project로 필요한 필드만 선택
// - 인덱스가 활용되는지 explain으로 확인


// ========================================
// Step 11: 커버링 인덱스 추가 테스트 (보너스)
// ========================================

print("\n========== 보너스: 커버링 인덱스 ==========");

// TODO: 상품 이름과 가격만 조회하는 쿼리를 커버링 인덱스로 최적화
print("커버링 인덱스 테스트:");
print("쿼리: category='Electronics'");
print("Projection: { _id: 0, name: 1, price: 1 }");

// TODO: 커버링 인덱스 생성 (name, price 포함)
// 힌트: { category: 1, name: 1, price: 1 }


// TODO: 커버링 쿼리 실행 및 explain
print("\n커버링 쿼리 실행:");
// TODO: 코드 작성

print("totalDocsExamined = 0이면 성공!");

// ========================================
// Step 12: 정리 및 결론
// ========================================

print("\n========== 정리 및 결론 ==========");

// TODO: Profiler 비활성화


// TODO: 최종 인덱스 목록 출력
print("최종 인덱스 목록:");
print("\nproducts:");
// TODO: 인덱스 목록

print("\norders:");
// TODO: 인덱스 목록


// TODO: 전체 성능 개선 요약
print("\n========== 전체 성능 개선 요약 ==========");
print("1. Query 1 (상품 검색): ? ms → ? ms (?배 개선)");
print("2. Query 2 (주문 내역): ? ms → ? ms (?배 개선)");
print("3. Query 3 (매출 리포트): ? ms → ? ms (?배 개선)");

print("\n✅ 모든 쿼리가 COLLSCAN → IXSCAN으로 개선됨");
print("✅ 평균 응답 시간 ?% 감소");

print("\n========== 문제 완료 ==========");
print("다음을 확인하세요:");
print("1. 3개의 쿼리를 모두 분석하고 최적화했는가?");
print("2. explain과 Profiler를 활용하여 문제를 진단했는가?");
print("3. ESR Rule을 적용하여 인덱스를 생성했는가?");
print("4. Aggregation Pipeline을 최적화했는가?");
print("5. 성능 개선 효과를 측정하고 비교했는가?");
print("6. 커버링 인덱스를 이해하고 적용했는가?");
print("\n💡 힌트: solutions/mongosh/04-performance-tuning-challenge.js 참조");
