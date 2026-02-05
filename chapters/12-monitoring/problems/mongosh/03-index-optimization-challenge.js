/**
 * Chapter 12: Monitoring and Performance Tuning
 * Challenge 03: 불필요한 인덱스 찾아서 제거, 커버링 인덱스 만들기
 *
 * 난이도: ⭐⭐
 *
 * 학습 목표:
 * - $indexStats를 사용하여 인덱스 사용 통계를 조회할 수 있다
 * - 사용하지 않는 인덱스를 식별하고 제거할 수 있다
 * - 커버링 인덱스(Covering Index)를 이해하고 적용할 수 있다
 * - PROJECTION_COVERED stage를 확인할 수 있다
 *
 * 시나리오:
 * users 컬렉션에 인덱스가 많이 생성되어 있는데, 일부는 사용하지 않아
 * 쓰기 성능이 저하되고 있습니다. 불필요한 인덱스를 제거하고,
 * 자주 사용하는 쿼리를 커버링 인덱스로 최적화해야 합니다.
 */

// ========================================
// Step 1: 테스트 데이터 및 인덱스 준비
// ========================================

print("========== 테스트 데이터 준비 ==========");

// TODO: users 컬렉션이 있다면 삭제
// 힌트: db.users.drop()


// TODO: 5000개의 사용자 데이터를 생성하세요
// 필드:
// - userId: 1 ~ 5000
// - email: "user1@test.com" ~ "user5000@test.com"
// - name: "User 1" ~ "User 5000"
// - age: 18 ~ 80 사이 랜덤
// - city: "Seoul", "Busan", "Incheon", "Daegu", "Daejeon" 중 랜덤
// - status: "active", "inactive", "suspended" 중 랜덤
// - createdAt: 2023년 1월 1일 ~ 2024년 12월 31일 사이 랜덤

const cities = ["Seoul", "Busan", "Incheon", "Daegu", "Daejeon"];
const statuses = ["active", "inactive", "suspended"];

// TODO: 샘플 데이터 생성 코드를 작성하세요


print(`✅ ${db.users.countDocuments()} 명의 사용자 생성`);

// TODO: 다양한 인덱스를 생성하세요 (일부는 사용 안 될 예정)

// 1. email 단일 인덱스 (자주 사용)
// TODO: 코드 작성


// 2. name 단일 인덱스 (거의 사용 안 함)
// TODO: 코드 작성


// 3. age 단일 인덱스 (거의 사용 안 함)
// TODO: 코드 작성


// 4. city + status 복합 인덱스 (자주 사용)
// TODO: 코드 작성


// 5. status + age 복합 인덱스 (사용 안 함)
// TODO: 코드 작성


// 6. email + name + status 복합 인덱스 (커버링 인덱스용)
// TODO: 코드 작성


print("✅ 6개의 인덱스 생성 완료");

// ========================================
// Step 2: 인덱스 사용 통계 조회 (초기 상태)
// ========================================

print("\n========== 인덱스 사용 통계 (초기) ==========");

// TODO: $indexStats를 사용하여 모든 인덱스의 사용 통계를 조회하세요
// 힌트: db.users.aggregate([{ $indexStats: {} }])

print("모든 인덱스 통계:");
// TODO: 통계 출력


// ========================================
// Step 3: 여러 쿼리 실행하여 인덱스 사용 패턴 생성
// ========================================

print("\n========== 쿼리 실행 (인덱스 사용 패턴 생성) ==========");

// TODO: 다양한 쿼리를 여러 번 실행하여 인덱스 사용 통계를 축적하세요

// 1. email 검색 (100번) - email 인덱스 사용
print("Query 1: email 검색 100번...");
for (let i = 0; i < 100; i++) {
    const randomId = Math.floor(Math.random() * 5000) + 1;
    // TODO: email로 사용자 검색
}

// 2. city + status 검색 (50번) - city_status 인덱스 사용
print("Query 2: city + status 검색 50번...");
for (let i = 0; i < 50; i++) {
    // TODO: 랜덤 city와 status로 검색
}

// 3. email + name + status 조회 (30번) - 커버링 인덱스 테스트용
print("Query 3: email로 검색하고 name, status만 조회 30번...");
for (let i = 0; i < 30; i++) {
    const randomId = Math.floor(Math.random() * 5000) + 1;
    // TODO: email로 검색하고 { _id: 0, email: 1, name: 1, status: 1 } projection
}

// 4. status 검색 몇 번 - status_age 인덱스는 거의 사용 안 됨
print("Query 4: status 검색 5번...");
for (let i = 0; i < 5; i++) {
    // TODO: status로 검색 (단, age 조건 없음 → status_age 인덱스 사용 안 됨)
}

print("✅ 쿼리 실행 완료");

// ========================================
// Step 4: 인덱스 사용 통계 재조회 및 분석
// ========================================

print("\n========== 인덱스 사용 통계 (쿼리 실행 후) ==========");

// TODO: $indexStats를 다시 조회하고 사용 횟수 기준 내림차순 정렬
// 힌트: $sort: { "accesses.ops": -1 }

print("인덱스 사용 통계 (사용 빈도 높은 순):");
// TODO: 통계 조회 및 출력


// TODO: 사용 횟수가 10회 미만인 인덱스를 찾으세요
print("\n사용 빈도가 낮은 인덱스 (10회 미만):");
// TODO: 필터링하여 출력


// ========================================
// Step 5: 불필요한 인덱스 제거
// ========================================

print("\n========== 불필요한 인덱스 제거 ==========");

// TODO: 사용하지 않거나 거의 사용하지 않는 인덱스를 제거하세요
// 제거 대상:
// - name_1 (거의 사용 안 함)
// - age_1 (거의 사용 안 함)
// - status_1_age_1 (거의 사용 안 함)

print("제거할 인덱스:");
print("1. name_1");
print("2. age_1");
print("3. status_1_age_1");

// TODO: 인덱스 제거 코드를 작성하세요
// 힌트: db.users.dropIndex("index_name")


print("✅ 불필요한 인덱스 제거 완료");

// TODO: 남은 인덱스 목록을 출력하세요
print("\n남은 인덱스:");
// TODO: 인덱스 목록 출력


// ========================================
// Step 6: 커버링 인덱스 검증
// ========================================

print("\n========== 커버링 인덱스 검증 ==========");

// 커버링 인덱스란?
// - 쿼리가 인덱스만으로 처리되어 문서를 읽지 않는 최적화 기법
// - PROJECTION_COVERED stage 확인
// - totalDocsExamined = 0

// TODO: email_1_name_1_status_1 인덱스를 사용하는 쿼리를 explain으로 분석
// 조건:
// 1. email로 검색
// 2. Projection: { _id: 0, email: 1, name: 1, status: 1 } (_id 제외 필수!)

print("커버링 인덱스 테스트:");
const coveringQuery = {
    email: "user100@test.com"
};
const coveringProjection = {
    _id: 0,
    email: 1,
    name: 1,
    status: 1
};

// TODO: explain("executionStats")로 분석
const explainResult = null; // TODO: 코드 작성

// TODO: 주요 지표를 출력하세요
// - stage에 "PROJECTION_COVERED" 또는 "COVERED" 포함 여부
// - totalDocsExamined (0이어야 함)
// - totalKeysExamined (인덱스 키만 검사)

print("\n커버링 인덱스 지표:");
// TODO: 지표 출력


// ========================================
// Step 7: 커버링 인덱스 vs 일반 쿼리 비교
// ========================================

print("\n========== 커버링 인덱스 vs 일반 쿼리 비교 ==========");

// TODO: 커버링 인덱스 쿼리 (문서 읽기 없음)
print("1. 커버링 인덱스 쿼리 (_id 제외):");
// TODO: explain으로 분석


// TODO: 일반 쿼리 (문서 읽기 발생)
print("\n2. 일반 쿼리 (_id 포함):");
// TODO: explain으로 분석 (projection에 _id 포함 또는 생략)


// TODO: 두 쿼리의 차이점을 비교하여 출력
print("\n비교 결과:");
print("커버링 인덱스: totalDocsExamined = ?");
print("일반 쿼리: totalDocsExamined = ?");
print("→ 커버링 인덱스는 문서를 읽지 않아 I/O가 없음!");

// ========================================
// Step 8: 인덱스 크기 확인
// ========================================

print("\n========== 인덱스 크기 확인 ==========");

// TODO: 컬렉션 통계에서 인덱스별 크기를 확인하세요
// 힌트: db.users.stats().indexSizes

print("인덱스별 크기:");
// TODO: 인덱스 크기 출력


// TODO: 전체 인덱스 크기를 계산하세요
print("\n전체 인덱스 크기:");
// TODO: 합계 계산 및 출력


print("\n========== 문제 완료 ==========");
print("다음을 확인하세요:");
print("1. $indexStats로 인덱스 사용 통계를 조회할 수 있는가?");
print("2. 사용하지 않는 인덱스를 식별하고 제거했는가?");
print("3. 커버링 인덱스로 totalDocsExamined = 0을 달성했는가?");
print("4. PROJECTION_COVERED stage를 확인했는가?");
print("5. 커버링 인덱스와 일반 쿼리의 차이를 이해했는가?");
print("\n💡 커버링 인덱스 조건:");
print("   - 쿼리 필드가 인덱스에 있어야 함");
print("   - Projection 필드가 인덱스에 있어야 함");
print("   - _id를 반드시 제외해야 함 ({ _id: 0 })");
print("   - 배열이나 중첩 Document는 불가");
print("\n💡 힌트: solutions/mongosh/03-index-optimization-challenge.js 참조");
