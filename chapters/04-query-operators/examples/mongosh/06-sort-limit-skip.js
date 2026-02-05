/**
 * Chapter 04: Query Operators - Sort, Limit, Skip (정렬, 제한, 건너뛰기)
 *
 * 다루는 쿼리 수정자:
 * - sort(): 필드 기준으로 결과 정렬
 * - limit(): 반환되는 문서 수 제한
 * - skip(): 지정된 수의 문서 건너뛰기
 * - 페이지네이션 패턴
 * - 성능 고려사항
 */

// learning 데이터베이스로 전환
use learningdb;

// 이전 데이터 정리
db.employees.drop();

// 샘플 직원 데이터 삽입
db.employees.insertMany([
    {
        employeeId: "E001",
        name: "Hong Gildong",
        department: "Engineering",
        position: "Senior Developer",
        salary: 85000000,
        joinDate: new Date("2020-03-15"),
        performance: { rating: 4.5, reviewDate: new Date("2023-12-01") },
        skills: ["Java", "Spring", "MongoDB"],
        age: 32
    },
    {
        employeeId: "E002",
        name: "Kim Younghee",
        department: "Engineering",
        position: "Tech Lead",
        salary: 95000000,
        joinDate: new Date("2018-07-01"),
        performance: { rating: 4.8, reviewDate: new Date("2023-12-01") },
        skills: ["Python", "Machine Learning", "AWS"],
        age: 35
    },
    {
        employeeId: "E003",
        name: "Lee Cheolsu",
        department: "Engineering",
        position: "Junior Developer",
        salary: 50000000,
        joinDate: new Date("2023-01-10"),
        performance: { rating: 4.0, reviewDate: new Date("2023-12-01") },
        skills: ["JavaScript", "React", "Node.js"],
        age: 26
    },
    {
        employeeId: "E004",
        name: "Park Jimin",
        department: "Marketing",
        position: "Marketing Manager",
        salary: 72000000,
        joinDate: new Date("2019-05-20"),
        performance: { rating: 4.6, reviewDate: new Date("2023-12-01") },
        skills: ["Marketing", "Analytics", "SEO"],
        age: 31
    },
    {
        employeeId: "E005",
        name: "Choi Minsoo",
        department: "Engineering",
        position: "Senior Developer",
        salary: 88000000,
        joinDate: new Date("2019-11-01"),
        performance: { rating: 4.7, reviewDate: new Date("2023-12-01") },
        skills: ["Go", "Kubernetes", "Docker"],
        age: 33
    },
    {
        employeeId: "E006",
        name: "Jung Sora",
        department: "Sales",
        position: "Sales Director",
        salary: 105000000,
        joinDate: new Date("2017-02-15"),
        performance: { rating: 4.9, reviewDate: new Date("2023-12-01") },
        skills: ["Sales", "Negotiation", "Leadership"],
        age: 38
    },
    {
        employeeId: "E007",
        name: "Yoon Taehyun",
        department: "Engineering",
        position: "DevOps Engineer",
        salary: 78000000,
        joinDate: new Date("2021-08-10"),
        performance: { rating: 4.4, reviewDate: new Date("2023-12-01") },
        skills: ["Linux", "CI/CD", "Terraform"],
        age: 29
    },
    {
        employeeId: "E008",
        name: "Song Jihye",
        department: "HR",
        position: "HR Manager",
        salary: 68000000,
        joinDate: new Date("2020-06-01"),
        performance: { rating: 4.5, reviewDate: new Date("2023-12-01") },
        skills: ["HR", "Recruiting", "Training"],
        age: 30
    },
    {
        employeeId: "E009",
        name: "Kang Minho",
        department: "Engineering",
        position: "Junior Developer",
        salary: 52000000,
        joinDate: new Date("2023-03-15"),
        performance: { rating: 3.8, reviewDate: new Date("2023-12-01") },
        skills: ["Java", "Spring Boot", "MySQL"],
        age: 25
    },
    {
        employeeId: "E010",
        name: "Lim Soyeon",
        department: "Marketing",
        position: "Content Creator",
        salary: 55000000,
        joinDate: new Date("2022-04-20"),
        performance: { rating: 4.3, reviewDate: new Date("2023-12-01") },
        skills: ["Writing", "Social Media", "Design"],
        age: 27
    }
]);

print("\n========================================");
print("1. sort() - 단일 필드 오름차순");
print("SQL: SELECT * FROM employees ORDER BY salary ASC");
print("참고: 1 = 오름차순, -1 = 내림차순");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: 1 });

print("\n========================================");
print("2. sort() - 단일 필드 내림차순");
print("SQL: SELECT * FROM employees ORDER BY salary DESC");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 });

print("\n========================================");
print("3. sort() - 여러 필드");
print("SQL: SELECT * FROM employees ORDER BY department ASC, salary DESC");
print("먼저 부서별 (오름차순), 그 다음 급여별 (내림차순)");
print("========================================");
db.employees.find(
    {},
    { name: 1, department: 1, salary: 1, _id: 0 }
).sort({ department: 1, salary: -1 });

print("\n========================================");
print("4. sort() - 중첩 필드");
print("SQL: SELECT * FROM employees ORDER BY performance.rating DESC");
print("========================================");
db.employees.find(
    {},
    { name: 1, "performance.rating": 1, _id: 0 }
).sort({ "performance.rating": -1 });

print("\n========================================");
print("5. sort() - 날짜 필드");
print("SQL: SELECT * FROM employees ORDER BY joinDate DESC");
print("최신 입사자 우선");
print("========================================");
db.employees.find(
    {},
    { name: 1, joinDate: 1, _id: 0 }
).sort({ joinDate: -1 });

print("\n========================================");
print("6. limit() - 결과 수 제한");
print("SQL: SELECT * FROM employees LIMIT 3");
print("첫 3개 문서 가져오기");
print("========================================");
db.employees.find(
    {},
    { name: 1, department: 1, _id: 0 }
).limit(3);

print("\n========================================");
print("7. sort() + limit() - 상위 N 패턴");
print("SQL: SELECT * FROM employees ORDER BY salary DESC LIMIT 3");
print("급여 상위 3명 가져오기");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(3);

print("\n========================================");
print("8. skip() - 첫 N개 문서 건너뛰기");
print("SQL: SELECT * FROM employees OFFSET 5");
print("첫 5개 문서 건너뛰기");
print("========================================");
db.employees.find(
    {},
    { name: 1, department: 1, _id: 0 }
).skip(5);

print("\n========================================");
print("9. 페이지네이션 패턴: skip() + limit()");
print("SQL: SELECT * FROM employees LIMIT 3 OFFSET 3");
print("페이지 2: 첫 3개 건너뛰고 다음 3개 가져오기");
print("========================================");
const pageSize = 3;
const page = 2;  // 0 기반: 페이지 0, 1, 2, ...
db.employees.find(
    {},
    { name: 1, department: 1, salary: 1, _id: 0 }
).sort({ name: 1 })
 .skip((page - 1) * pageSize)
 .limit(pageSize);

print("\n========================================");
print("10. 정렬과 함께 페이지네이션");
print("급여 기준 (내림차순) 정렬된 직원의 페이지 2 가져오기");
print("========================================");
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 })
 .skip(3)
 .limit(3);

print("\n========================================");
print("11. 쿼리 + 정렬 + 제한");
print("SQL: SELECT * FROM employees WHERE department = 'Engineering' ORDER BY salary DESC LIMIT 3");
print("급여 기준 상위 3명의 엔지니어");
print("========================================");
db.employees.find(
    { department: "Engineering" },
    { name: 1, position: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(3);

print("\n========================================");
print("12. 메서드 체이닝 순서 (논리적 vs 실행)");
print("참고: MongoDB는 내부적으로 순서를 최적화함");
print("세 가지 모두 동등함:");
print("========================================");
print("\n[버전 1: sort → limit → skip]");
db.employees.find({}, { name: 1, _id: 0 })
    .sort({ name: 1 })
    .limit(2)
    .skip(2);

print("\n[버전 2: limit → skip → sort (동일한 결과)]");
db.employees.find({}, { name: 1, _id: 0 })
    .limit(2)
    .skip(2)
    .sort({ name: 1 });

print("\n참고: MongoDB는 내부적으로 최적의 순서로 실행: sort → skip → limit");

print("\n========================================");
print("13. 실전: 직원 리더보드");
print("평점 기준 상위 5명");
print("========================================");
db.employees.find(
    {},
    {
        name: 1,
        department: 1,
        "performance.rating": 1,
        _id: 0
    }
).sort({ "performance.rating": -1 }).limit(5);

print("\n========================================");
print("14. 실전: 최근 입사자");
print("가장 최근에 입사한 5명");
print("========================================");
db.employees.find(
    {},
    {
        name: 1,
        department: 1,
        joinDate: 1,
        _id: 0
    }
).sort({ joinDate: -1 }).limit(5);

print("\n========================================");
print("15. 실전: 부서 급여 분석");
print("Engineering 부서 상위 2명의 고소득자");
print("========================================");
db.employees.find(
    { department: "Engineering" },
    {
        name: 1,
        position: 1,
        salary: 1,
        _id: 0
    }
).sort({ salary: -1 }).limit(2);

print("\n========================================");
print("16. 실전: 페이지네이션 헬퍼 함수");
print("========================================");
function getPage(collection, query, projection, sortField, page, pageSize) {
    const skip = (page - 1) * pageSize;
    return collection.find(query, projection)
        .sort(sortField)
        .skip(skip)
        .limit(pageSize)
        .toArray();
}

print("Engineering 직원의 페이지 2 가져오기:");
const engineeringPage2 = getPage(
    db.employees,
    { department: "Engineering" },
    { name: 1, salary: 1, _id: 0 },
    { salary: -1 },
    2,
    2
);
printjson(engineeringPage2);

print("\n========================================");
print("17. 성능 고려사항: 인덱스 사용");
print("자주 정렬되는 필드에 인덱스 생성");
print("========================================");
db.employees.createIndex({ salary: -1 });
print("salary (내림차순)에 인덱스 생성됨");

// 이제 salary로 정렬하는 쿼리가 더 빠름
db.employees.find(
    {},
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(5);

print("\n========================================");
print("18. 성능: 정렬 + 필터를 위한 복합 인덱스");
print("필터링과 정렬을 할 때 복합 인덱스 생성");
print("========================================");
db.employees.createIndex({ department: 1, salary: -1 });
print("복합 인덱스 생성됨: department (오름차순) + salary (내림차순)");

// 최적화된 쿼리
db.employees.find(
    { department: "Engineering" },
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).limit(3);

print("\n========================================");
print("19. 페이지네이션과 함께 개수 세기");
print("전체 개수 + 페이지네이션된 결과");
print("========================================");
const query = { department: "Engineering" };
const totalCount = db.employees.countDocuments(query);
const results = db.employees.find(
    query,
    { name: 1, salary: 1, _id: 0 }
).sort({ salary: -1 }).skip(0).limit(3).toArray();

print(`총 Engineering 직원: ${totalCount}`);
print(`페이지 1 표시 (${results.length}개 결과):`);
printjson(results);

print("\n========================================");
print("20. 페이지네이션 모범 사례");
print("========================================");
print("해야 할 것:");
print("  - 일관된 페이지네이션을 위해 항상 skip()과 함께 sort() 사용");
print("  - 성능을 위해 정렬 필드에 인덱스 생성");
print("  - 필터 + 정렬 쿼리에 복합 인덱스 사용");
print("  - 대용량 데이터셋에는 커서 기반 페이지네이션 고려");
print("  - UI 페이지네이션을 위해 전체 개수를 별도로 반환");
print("");
print("하지 않아야 할 것:");
print("  - 큰 오프셋과 함께 skip() 사용 (깊은 페이지네이션에 느림)");
print("  - 자주 정렬되는 필드에 인덱스 생성 건너뛰기");
print("  - skip()을 사용할 때 정렬을 잊음 (결과가 달라질 수 있음)");
print("");
print("대용량 데이터셋 (skip > 1000)의 경우 고려:");
print("  - _id 또는 인덱싱된 필드를 사용한 커서 기반 페이지네이션");
print("  - 예시: find({ _id: { $gt: lastSeenId } }).limit(pageSize)");

print("\n========================================");
print("21. 대안: 커서 기반 페이지네이션");
print("대용량 데이터셋에 더 좋음");
print("========================================");
print("\n[첫 페이지]");
const firstPage = db.employees.find(
    {},
    { employeeId: 1, name: 1, salary: 1, _id: 1 }
).sort({ _id: 1 }).limit(3).toArray();
printjson(firstPage);

if (firstPage.length > 0) {
    const lastId = firstPage[firstPage.length - 1]._id;
    print(`\n[다음 페이지 - ${lastId} 이후 커서 사용]`);
    const nextPage = db.employees.find(
        { _id: { $gt: lastId } },
        { employeeId: 1, name: 1, salary: 1, _id: 1 }
    ).sort({ _id: 1 }).limit(3).toArray();
    printjson(nextPage);
}

print("\n========================================");
print("예상 출력 요약:");
print("========================================");
print("- 총 직원: 10명");
print("- 최고 급여: Jung Sora (105M)");
print("- 상위 3명 성과자: Jung (4.9), Kim (4.8), Choi (4.7)");
print("- Engineering 직원: 6명");
print("- 페이지 크기 3은 총 4페이지");
print("- 대용량 컬렉션의 정렬 작업에는 항상 인덱스 사용");
print("- 대규모 환경에서 더 나은 성능을 위해 커서 기반 페이지네이션 사용");
