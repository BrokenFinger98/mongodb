/**
 * Chapter 12: Monitoring and Performance Tuning
 * Challenge 01: explain()으로 쿼리 분석 후 인덱스 최적화
 *
 * 난이도: ⭐⭐
 *
 * 학습 목표:
 * - explain() 메서드로 쿼리 실행 계획을 분석할 수 있다
 * - COLLSCAN을 IXSCAN으로 개선할 수 있다
 * - executionStats를 해석하여 성능을 측정할 수 있다
 *
 * 시나리오:
 * 주문 조회 API가 느려서 문제를 진단하고 최적화해야 합니다.
 *
 * 문제:
 * 1. products 컬렉션에 샘플 데이터 10000개를 생성하세요
 * 2. 특정 카테고리와 가격 범위로 검색하는 쿼리의 실행 계획을 분석하세요
 * 3. COLLSCAN이 발생하는지 확인하세요
 * 4. 적절한 인덱스를 생성하여 IXSCAN으로 개선하세요
 * 5. 최적화 전후의 성능을 비교하세요
 */

// ========================================
// Step 1: 테스트 데이터 생성
// ========================================

// TODO: products 컬렉션이 있다면 삭제
// 힌트: db.products.drop()

// TODO: 10000개의 제품 데이터를 생성하세요
// 힌트: Array.from()과 insertMany() 사용
// 필드:
// - name: "Product 1" ~ "Product 10000"
// - category: "Electronics", "Books", "Clothing", "Food" 중 랜덤
// - price: 1000 ~ 100000 사이 랜덤
// - stock: 0 ~ 1000 사이 랜덤
// - brand: "Brand A" ~ "Brand E" 중 랜덤

const categories = ["Electronics", "Books", "Clothing", "Food"];
const brands = ["Brand A", "Brand B", "Brand C", "Brand D", "Brand E"];

// TODO: 샘플 데이터 생성 코드를 작성하세요


print("✅ Step 1 완료: 테스트 데이터 생성");
print(`총 ${db.products.countDocuments()} 개의 제품 생성`);

// ========================================
// Step 2: 최적화 전 - 쿼리 실행 및 explain 분석
// ========================================

print("\n========== 최적화 전 ==========");

// TODO: 다음 쿼리의 실행 계획을 executionStats 모드로 분석하세요
// 쿼리: category가 "Electronics"이고 price가 30000 이상인 제품 조회
// 힌트: .explain("executionStats") 사용

const query = {
    category: "Electronics",
    price: { $gte: 30000 }
};

// TODO: explain 결과를 저장하세요


// TODO: 주요 성능 지표를 출력하세요
// 출력할 항목:
// - executionTimeMillis (실행 시간)
// - totalDocsExamined (검사한 문서 수)
// - nReturned (반환된 문서 수)
// - 실행 계획의 stage (COLLSCAN인지 IXSCAN인지)

print("성능 지표:");
// TODO: 성능 지표 출력


// ========================================
// Step 3: 인덱스 생성
// ========================================

print("\n========== 인덱스 생성 ==========");

// TODO: category와 price에 복합 인덱스를 생성하세요
// 힌트: ESR Rule (Equality, Sort, Range)을 고려
// category는 Equality 조건 (=)
// price는 Range 조건 (>=)


print("✅ 인덱스 생성 완료");

// TODO: 생성된 인덱스 목록을 출력하세요
// 힌트: db.products.getIndexes()


// ========================================
// Step 4: 최적화 후 - 쿼리 실행 및 explain 분석
// ========================================

print("\n========== 최적화 후 ==========");

// TODO: 동일한 쿼리를 다시 explain으로 분석하세요


// TODO: 최적화 후 성능 지표를 출력하세요
print("성능 지표:");
// TODO: 성능 지표 출력


// ========================================
// Step 5: 성능 비교
// ========================================

print("\n========== 성능 비교 ==========");

// TODO: 최적화 전후의 성능을 비교하여 출력하세요
// 비교 항목:
// - 실행 시간 (ms)
// - 검사한 문서 수
// - 개선율 (%)

print("비교 결과:");
// TODO: 비교 결과 출력
// 예시:
// 실행 시간: 450ms → 5ms (90배 개선)
// 검사한 문서 수: 10000 → 2500 (4배 감소)


// ========================================
// Step 6: 추가 검증
// ========================================

print("\n========== 추가 검증 ==========");

// TODO: 인덱스를 사용하는 다양한 쿼리 패턴을 테스트하세요

// 1. category만 검색 (인덱스 prefix 사용 가능)
// TODO: 코드 작성


// 2. category와 price 정렬
// TODO: 코드 작성


// 3. price만 검색 (인덱스 사용 안 됨)
// TODO: 코드 작성


print("\n========== 문제 완료 ==========");
print("다음을 확인하세요:");
print("1. COLLSCAN이 IXSCAN으로 개선되었는가?");
print("2. 실행 시간이 대폭 감소했는가?");
print("3. totalDocsExamined가 크게 줄었는가?");
print("4. 인덱스 prefix 규칙이 적용되는가?");
print("\n💡 힌트: solutions/mongosh/01-explain-challenge.js 참조");
