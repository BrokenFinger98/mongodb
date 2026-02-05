/**
 * Chapter 04: Query Operators - Projection (프로젝션)
 *
 * 프로젝션 개념:
 * - 필드 포함: { field: 1 }
 * - 필드 제외: { field: 0 }
 * - 중첩 필드 프로젝션
 * - $slice를 사용한 배열 프로젝션
 * - $elemMatch를 사용한 배열 프로젝션
 * - 여러 프로젝션 연산자 결합
 */

// learning 데이터베이스로 전환
use learningdb;

// 이전 데이터 정리
db.articles.drop();

// 샘플 기사 데이터 삽입
db.articles.insertMany([
    {
        articleId: "ART-001",
        title: "Introduction to MongoDB",
        author: {
            userId: "U001",
            name: "Hong Gildong",
            email: "hong@example.com",
            bio: "Database expert with 10 years experience"
        },
        content: "MongoDB is a document-oriented NoSQL database...",
        tags: ["mongodb", "database", "nosql", "tutorial"],
        comments: [
            {
                commentId: "C001",
                userId: "U101",
                userName: "Kim Reader",
                text: "Great article!",
                likes: 15,
                createdAt: new Date("2024-01-20")
            },
            {
                commentId: "C002",
                userId: "U102",
                userName: "Lee Fan",
                text: "Very helpful, thanks!",
                likes: 8,
                createdAt: new Date("2024-01-21")
            },
            {
                commentId: "C003",
                userId: "U103",
                userName: "Park Student",
                text: "Need more examples",
                likes: 3,
                createdAt: new Date("2024-01-22")
            },
            {
                commentId: "C004",
                userId: "U104",
                userName: "Choi Dev",
                text: "Excellent tutorial",
                likes: 12,
                createdAt: new Date("2024-01-23")
            },
            {
                commentId: "C005",
                userId: "U105",
                userName: "Jung Coder",
                text: "Looking forward to more content",
                likes: 5,
                createdAt: new Date("2024-01-24")
            }
        ],
        viewCount: 1250,
        likes: 98,
        publishedAt: new Date("2024-01-15"),
        status: "published"
    },
    {
        articleId: "ART-002",
        title: "Advanced Aggregation Pipeline",
        author: {
            userId: "U002",
            name: "Kim Younghee",
            email: "kim@example.com",
            bio: "Senior developer passionate about data"
        },
        content: "Aggregation framework is one of the most powerful features...",
        tags: ["mongodb", "aggregation", "advanced"],
        comments: [
            {
                commentId: "C006",
                userId: "U101",
                userName: "Kim Reader",
                text: "Mind-blowing!",
                likes: 20,
                createdAt: new Date("2024-01-25")
            },
            {
                commentId: "C007",
                userId: "U106",
                userName: "Yoon Expert",
                text: "Best explanation I've seen",
                likes: 18,
                createdAt: new Date("2024-01-26")
            }
        ],
        viewCount: 850,
        likes: 67,
        publishedAt: new Date("2024-01-18"),
        status: "published"
    },
    {
        articleId: "ART-003",
        title: "Schema Design Patterns",
        author: {
            userId: "U001",
            name: "Hong Gildong",
            email: "hong@example.com",
            bio: "Database expert with 10 years experience"
        },
        content: "Choosing the right schema design pattern is crucial...",
        tags: ["mongodb", "schema", "design", "patterns", "best-practices"],
        comments: [
            {
                commentId: "C008",
                userId: "U107",
                userName: "Song Designer",
                text: "Very practical advice",
                likes: 10,
                createdAt: new Date("2024-01-27")
            }
        ],
        viewCount: 620,
        likes: 45,
        publishedAt: new Date("2024-01-22"),
        status: "published"
    }
]);

print("\n========================================");
print("1. 기본 동작 - 모든 필드 반환");
print("SQL: SELECT * FROM articles");
print("========================================");
db.articles.findOne({ articleId: "ART-001" });

print("\n========================================");
print("2. 필드 포함 - 특정 필드만 반환");
print("SQL: SELECT title, viewCount FROM articles");
print("참고: _id는 명시적으로 제외하지 않는 한 항상 포함됨");
print("========================================");
db.articles.find(
    { status: "published" },
    { title: 1, viewCount: 1 }
);

print("\n========================================");
print("3. _id 필드 제외");
print("SQL: SELECT title, viewCount FROM articles");
print("========================================");
db.articles.find(
    { status: "published" },
    { title: 1, viewCount: 1, _id: 0 }
);

print("\n========================================");
print("4. 필드 제외 - 특정 필드 숨기기");
print("SQL: 직접적인 동등 없음");
print("참고: 포함과 제외를 혼합할 수 없음 (_id 제외)");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    { content: 0, comments: 0 }
);

print("\n========================================");
print("5. 중첩 필드 프로젝션 - 특정 중첩 필드 포함");
print("SQL: SELECT title, author.name FROM articles");
print("========================================");
db.articles.find(
    {},
    { title: 1, "author.name": 1, "author.email": 1, _id: 0 }
);

print("\n========================================");
print("6. 중첩 필드 제외");
print("작성자의 이메일을 숨기고 나머지는 모두 표시");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    { "author.email": 0, "author.bio": 0, comments: 0, content: 0 }
);

print("\n========================================");
print("7. $slice - 배열 요소 제한 (첫 N개)");
print("처음 2개의 댓글만 가져오기");
print("SQL: 직접적인 동등 없음 (LIMIT이 있는 서브쿼리 필요)");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        comments: { $slice: 2 },  // 처음 2개의 댓글
        _id: 0
    }
);

print("\n========================================");
print("8. $slice - 마지막 N개 요소 가져오기 (음수 값)");
print("마지막 2개의 댓글만 가져오기");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        comments: { $slice: -2 },  // 마지막 2개의 댓글
        _id: 0
    }
);

print("\n========================================");
print("9. $slice - 건너뛰기와 제한 [skip, limit]");
print("첫 1개 댓글 건너뛰고 다음 2개 가져오기");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        comments: { $slice: [1, 2] },  // 1개 건너뛰고 2개 가져오기
        _id: 0
    }
);

print("\n========================================");
print("10. $slice - 페이지네이션 패턴");
print("댓글 페이지 2 가져오기 (2개 건너뛰고, 2개 제한)");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        comments: { $slice: [2, 2] },  // 페이지 2: 2개 건너뛰고 2개 가져오기
        _id: 0
    }
);

print("\n========================================");
print("11. 프로젝션에서 $elemMatch");
print("10 좋아요 이상인 댓글만 가져오기");
print("참고: 쿼리 $elemMatch와 다름 - 프로젝션에서 사용");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        comments: { $elemMatch: { likes: { $gt: 10 } } },
        _id: 0
    }
);

print("\n========================================");
print("12. 여러 조건과 함께 $elemMatch 프로젝션");
print("좋아요가 10 이상인 'U101' 사용자의 첫 번째 댓글 가져오기");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        comments: {
            $elemMatch: {
                userId: "U101",
                likes: { $gte: 10 }
            }
        },
        _id: 0
    }
);

print("\n========================================");
print("13. 다른 프로젝션과 $slice 결합");
print("처음 3개 태그와 2개 댓글이 있는 기사 요약 가져오기");
print("========================================");
db.articles.find(
    {},
    {
        title: 1,
        "author.name": 1,
        tags: { $slice: 3 },
        comments: { $slice: 2 },
        viewCount: 1,
        likes: 1,
        _id: 0
    }
);

print("\n========================================");
print("14. 특정 배열 필드로 프로젝션");
print("댓글 텍스트와 사용자 이름만 가져오기 (전체 댓글 객체가 아님)");
print("참고: 프로젝션만으로는 불가능");
print("이를 위해서는 집계가 필요 - 작동하지 않는 예시:");
print("========================================");
db.articles.find(
    { articleId: "ART-001" },
    {
        title: 1,
        "comments.userName": 1,  // 이것은 userName만이 아닌 전체 댓글을 반환함
        "comments.text": 1,
        _id: 0
    }
);
print("\n참고: 위는 전체 댓글 객체를 보여줌. 배열 내 필드 선택은 집계 $project 사용");

print("\n========================================");
print("15. 실전: 기사 목록 뷰");
print("목록 페이지를 위한 최소 데이터 반환");
print("========================================");
db.articles.find(
    { status: "published" },
    {
        articleId: 1,
        title: 1,
        "author.name": 1,
        tags: { $slice: 3 },  // 처음 3개 태그만
        viewCount: 1,
        likes: 1,
        publishedAt: 1,
        _id: 0
    }
).sort({ publishedAt: -1 });

print("\n========================================");
print("16. 실전: 기사 상세 뷰");
print("전체 기사 반환하지만 댓글은 처음 5개로 제한");
print("========================================");
db.articles.findOne(
    { articleId: "ART-001" },
    {
        content: 1,
        title: 1,
        author: 1,
        tags: 1,
        comments: { $slice: 5 },  // 초기 댓글 로드
        viewCount: 1,
        likes: 1,
        publishedAt: 1,
        _id: 0
    }
);

print("\n========================================");
print("17. 실전: 댓글 페이지네이션");
print("다음 배치의 댓글 로드 (항목 5-7)");
print("========================================");
db.articles.findOne(
    { articleId: "ART-001" },
    {
        articleId: 1,
        comments: { $slice: [5, 2] },  // 5개 건너뛰고 2개 가져오기
        _id: 0
    }
);

print("\n========================================");
print("18. 실전: 작성자 프로필 데이터");
print("작성자의 기사 가져오기 (이메일 숨김)");
print("========================================");
db.articles.find(
    { "author.userId": "U001" },
    {
        articleId: 1,
        title: 1,
        "author.name": 1,
        publishedAt: 1,
        viewCount: 1,
        _id: 0
    }
).sort({ publishedAt: -1 });

print("\n========================================");
print("19. 실전: 검색 결과");
print("검색 결과 카드를 위한 최소 데이터");
print("========================================");
db.articles.find(
    { tags: "mongodb" },
    {
        title: 1,
        "author.name": 1,
        tags: { $slice: 4 },
        viewCount: 1,
        publishedAt: 1,
        _id: 0
    }
).limit(10);

print("\n========================================");
print("20. 프로젝션 모범 사례");
print("========================================");
print("해야 할 것:");
print("  - 항상 필요한 필드만 프로젝션");
print("  - 목록을 표시할 때 큰 필드 (콘텐츠, 바이너리 데이터) 제외");
print("  - 페이로드 크기를 줄이기 위해 배열에 $slice 사용");
print("  - 필요하지 않을 때 _id 제외");
print("");
print("하지 않아야 할 것:");
print("  - 포함과 제외를 혼합 (_id 제외)");
print("  - 목록 뷰에 전체 문서 반환");
print("  - 큰 문서를 다룰 때 프로젝션을 잊어버림");
print("");
print("복잡한 배열 필드 선택은 집계 $project 대신 사용");

print("\n========================================");
print("예상 출력 요약:");
print("========================================");
print("- 프로젝션은 네트워크 페이로드를 줄임");
print("- 배열 페이지네이션에 $slice 사용");
print("- 첫 번째 일치 요소로 배열을 필터링하려면 $elemMatch 사용");
print("- 중첩 필드 프로젝션: 'field.nested' 구문");
print("- 포함/제외를 혼합할 수 없음 (_id 제외)");
print("- 복잡한 배열 변환은 집계 사용");
