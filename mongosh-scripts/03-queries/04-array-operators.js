/**
 * Chapter 04: Query Operators - Array Operators (배열 연산자)
 *
 * 다루는 연산자:
 * - $all: 지정된 모든 요소를 포함하는 배열을 매칭
 * - $elemMatch: 모든 조건과 일치하는 배열 요소가 있는 문서를 매칭
 * - $size: 지정된 개수의 요소를 가진 배열을 매칭
 */

// learning 데이터베이스로 전환
use learningdb;

// 이전 데이터 정리
db.courses.drop();

// 샘플 강좌 등록 데이터 삽입
db.courses.insertMany([
    {
        courseId: "CS-101",
        courseName: "Introduction to Programming",
        tags: ["programming", "beginner", "python"],
        students: [
            { studentId: "S001", name: "Hong Gildong", grade: 85 },
            { studentId: "S002", name: "Kim Younghee", grade: 92 },
            { studentId: "S003", name: "Lee Cheolsu", grade: 78 }
        ],
        ratings: [4, 5, 4, 5, 3],
        capacity: 30,
        enrolled: 25
    },
    {
        courseId: "CS-201",
        courseName: "Data Structures",
        tags: ["programming", "intermediate", "algorithms"],
        students: [
            { studentId: "S002", name: "Kim Younghee", grade: 88 },
            { studentId: "S004", name: "Park Jimin", grade: 95 }
        ],
        ratings: [5, 5, 4],
        capacity: 25,
        enrolled: 20
    },
    {
        courseId: "CS-301",
        courseName: "Database Systems",
        tags: ["database", "advanced", "sql", "nosql"],
        students: [
            { studentId: "S001", name: "Hong Gildong", grade: 90 },
            { studentId: "S002", name: "Kim Younghee", grade: 87 },
            { studentId: "S005", name: "Choi Minsoo", grade: 82 }
        ],
        ratings: [4, 4, 5, 4, 5, 3, 4],
        capacity: 20,
        enrolled: 18
    },
    {
        courseId: "MATH-101",
        courseName: "Calculus I",
        tags: ["mathematics", "beginner", "calculus"],
        students: [
            { studentId: "S003", name: "Lee Cheolsu", grade: 75 },
            { studentId: "S006", name: "Jung Sora", grade: 88 }
        ],
        ratings: [3, 4, 3, 4],
        capacity: 35,
        enrolled: 30
    },
    {
        courseId: "PHYS-201",
        courseName: "Modern Physics",
        tags: ["physics", "intermediate"],
        students: [
            { studentId: "S004", name: "Park Jimin", grade: 91 }
        ],
        ratings: [5, 5],
        capacity: 20,
        enrolled: 15
    },
    {
        courseId: "ART-101",
        courseName: "Digital Art",
        tags: ["art", "beginner", "design", "digital"],
        students: [],  // 아직 등록 학생 없음
        ratings: [],
        capacity: 15,
        enrolled: 0
    }
]);

print("\n========================================");
print("1. 기본 배열 쿼리 - 단일 요소 매칭");
print("'programming' 태그가 있는 강좌 찾기");
print("SQL 동등: WHERE tags LIKE '%programming%'");
print("========================================");
db.courses.find(
    { tags: "programming" },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("2. $all - 여러 요소 매칭 (순서 무관)");
print("'programming' AND 'beginner' 태그가 모두 있는 강좌 찾기");
print("SQL 동등: 직접적인 동등 없음 (서브쿼리가 필요한 복잡한 WHERE)");
print("========================================");
db.courses.find(
    { tags: { $all: ["programming", "beginner"] } },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("3. 여러 요소와 함께 $all 사용");
print("'database', 'advanced', 'sql' 태그가 있는 강좌 찾기");
print("========================================");
db.courses.find(
    { tags: { $all: ["database", "advanced", "sql"] } },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("4. 단일 요소와 함께 $all 사용 (단순 매칭과 동일)");
print("========================================");
db.courses.find(
    { tags: { $all: ["intermediate"] } },
    { courseId: 1, courseName: 1, tags: 1, _id: 0 }
);

print("\n========================================");
print("5. $size - 정확한 배열 길이");
print("정확히 3명의 학생이 있는 강좌 찾기");
print("SQL 동등: WHERE array_length(students) = 3");
print("========================================");
db.courses.find(
    { students: { $size: 3 } },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("6. $size - 빈 배열 찾기");
print("등록 학생이 없는 강좌 찾기");
print("========================================");
db.courses.find(
    { students: { $size: 0 } },
    { courseId: 1, courseName: 1, enrolled: 1, _id: 0 }
);

print("\n========================================");
print("7. $size - 특정 길이의 배열 찾기");
print("정확히 2개의 평가가 있는 강좌 찾기");
print("========================================");
db.courses.find(
    { ratings: { $size: 2 } },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("8. 배열 크기 범위 쿼리 (우회 방법)");
print("2명 이상의 학생이 있는 강좌 찾기 (직접적인 $size > 연산자 없음)");
print("우회 방법: 배열 인덱스 접근 사용");
print("========================================");
db.courses.find(
    { "students.2": { $exists: true } },  // 인덱스 2가 존재하면 3개 이상의 요소
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("9. $elemMatch - 모든 조건과 일치하는 요소를 포함하는 배열");
print("90점 초과 학생이 있는 강좌 찾기");
print("SQL 동등: WHERE EXISTS (SELECT * FROM students WHERE grade > 90)");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: { grade: { $gt: 90 } }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("10. 여러 조건과 함께 $elemMatch 사용");
print("'Kim Younghee' 학생이 88점 이상인 강좌 찾기");
print("참고: 두 조건이 동일한 배열 요소와 일치해야 함");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: {
                name: "Kim Younghee",
                grade: { $gte: 88 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("11. $elemMatch vs 여러 조건");
print("$elemMatch와 별도 조건의 차이");
print("========================================");
print("\n[$elemMatch 사용 - 동일한 요소가 두 조건 모두 일치해야 함]");
db.courses.find(
    {
        students: {
            $elemMatch: {
                grade: { $gte: 85 },
                grade: { $lte: 90 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n[$elemMatch 없이 - 다른 요소가 매칭 가능]");
db.courses.find(
    {
        "students.grade": { $gte: 85, $lte: 90 }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("12. 복잡한 조건과 함께 $elemMatch 사용");
print("80-90점 사이의 학생이 있는 강좌 찾기");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: {
                grade: { $gte: 80, $lte: 90 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("13. 배열 연산자 결합");
print("정확히 3명의 학생이 있는 'beginner' 강좌 찾기");
print("========================================");
db.courses.find(
    {
        tags: "beginner",
        students: { $size: 3 }
    },
    { courseId: 1, courseName: 1, tags: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("14. $all + $elemMatch");
print("우수한 학생이 있는 'programming' AND 'intermediate' 강좌 찾기");
print("========================================");
db.courses.find(
    {
        tags: { $all: ["programming", "intermediate"] },
        students: { $elemMatch: { grade: { $gte: 90 } } }
    },
    { courseId: 1, courseName: 1, tags: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("15. 스칼라 배열 쿼리 (ratings)");
print("5점 평가가 하나 이상 있는 강좌 찾기");
print("========================================");
db.courses.find(
    { ratings: 5 },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("16. 스칼라 배열에 $all 사용");
print("4점과 5점 평가가 모두 있는 강좌 찾기");
print("========================================");
db.courses.find(
    { ratings: { $all: [4, 5] } },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("17. 실전: 인기 있는 초급 강좌");
print("2명 이상의 학생이 등록한 초급 강좌 찾기");
print("========================================");
db.courses.find(
    {
        tags: "beginner",
        "students.1": { $exists: true }  // 최소 2명의 학생 (인덱스 0과 1)
    },
    { courseId: 1, courseName: 1, tags: 1, enrolled: 1, _id: 0 }
);

print("\n========================================");
print("18. 실전: 우수한 성과를 보인 학생 찾기");
print("어떤 강좌에서든 85점 이상인 'Kim Younghee' 학생 찾기");
print("========================================");
db.courses.find(
    {
        students: {
            $elemMatch: {
                studentId: "S002",
                name: "Kim Younghee",
                grade: { $gte: 85 }
            }
        }
    },
    { courseId: 1, courseName: 1, students: 1, _id: 0 }
);

print("\n========================================");
print("19. 실전: 고품질 강좌");
print("'programming' 태그가 있고 모든 평가가 높은 강좌 (4 또는 5점)");
print("참고: 4점 미만의 평가가 없는지 확인해야 함");
print("========================================");
db.courses.find(
    {
        tags: "programming",
        ratings: { $not: { $elemMatch: { $lt: 4 } } },
        ratings: { $ne: [] }  // 빈 평가 제외
    },
    { courseId: 1, courseName: 1, ratings: 1, _id: 0 }
);

print("\n========================================");
print("20. 배열 조건으로 문서 개수 세기");
print("========================================");
const withStudents = db.courses.countDocuments({ students: { $ne: [] } });
const noStudents = db.courses.countDocuments({ students: { $size: 0 } });
print(`학생이 있는 강좌: ${withStudents}`);
print(`학생이 없는 강좌: ${noStudents}`);

print("\n========================================");
print("예상 출력 요약:");
print("========================================");
print("- 총 강좌: 6개");
print("- Programming 강좌: 2개");
print("- 'programming' AND 'beginner' 강좌: 1개 (CS-101)");
print("- 정확히 3명의 학생이 있는 강좌: 2개 (CS-101, CS-301)");
print("- 학생이 없는 강좌: 1개 (ART-101)");
print("- 90점 초과 학생이 있는 강좌: 3개");
print("- 88점 이상인 Kim Younghee: 2개 강좌");
