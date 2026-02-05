/**
 * Chapter 07 - Schema Design
 * Solution 01: Embedding 패턴으로 블로그 게시글+댓글 설계
 */

// 데이터베이스 초기화
db.blog_posts.drop();

print("블로그 게시글 Embedding 패턴 Solution");
print("=".repeat(70));

// Solution 1: Embedding 패턴으로 게시글 생성
const post1Id = db.blog_posts.insertOne({
    title: "MongoDB 스키마 설계 가이드",
    content: "MongoDB 스키마 설계 시 Embedding과 Referencing 중 어떤 것을 선택해야 할까요? 이 글에서 자세히 알아봅니다.",
    author: "홍길동",
    createdAt: new Date("2024-02-01T10:00:00Z"),
    tags: ["mongodb", "database", "nosql", "schema-design"],
    viewCount: 152,
    commentCount: 2,
    comments: [                                  // Embedding: 댓글 배열
        {
            _id: ObjectId(),
            author: "김철수",
            content: "좋은 글 감사합니다!",
            createdAt: new Date("2024-02-01T11:30:00Z"),
            likes: 5
        },
        {
            _id: ObjectId(),
            author: "이영희",
            content: "실무에서 많은 도움이 되었습니다.",
            createdAt: new Date("2024-02-01T14:20:00Z"),
            likes: 3
        }
    ]
}).insertedId;

const post2Id = db.blog_posts.insertOne({
    title: "Aggregation Framework 마스터하기",
    content: "MongoDB Aggregation의 강력한 기능들을 소개합니다.",
    author: "홍길동",
    createdAt: new Date("2024-02-02T09:00:00Z"),
    tags: ["mongodb", "aggregation", "pipeline"],
    viewCount: 89,
    commentCount: 1,
    comments: [
        {
            _id: ObjectId(),
            author: "박민수",
            content: "$lookup 예제가 매우 유용했습니다!",
            createdAt: new Date("2024-02-02T10:15:00Z"),
            likes: 7
        }
    ]
}).insertedId;

const post3Id = db.blog_posts.insertOne({
    title: "인덱스 최적화 전략",
    content: "쿼리 성능을 향상시키는 인덱스 설계 방법을 알아봅니다.",
    author: "김데이터",
    createdAt: new Date("2024-02-03T15:00:00Z"),
    tags: ["mongodb", "index", "performance"],
    viewCount: 234,
    commentCount: 3,
    comments: [
        {
            _id: ObjectId(),
            author: "홍길동",
            content: "Compound Index 부분이 특히 좋았습니다.",
            createdAt: new Date("2024-02-03T16:00:00Z"),
            likes: 4
        },
        {
            _id: ObjectId(),
            author: "이영희",
            content: "실제 프로젝트에 바로 적용했습니다.",
            createdAt: new Date("2024-02-03T17:30:00Z"),
            likes: 2
        },
        {
            _id: ObjectId(),
            author: "최개발",
            content: "explain() 사용법이 명확했어요!",
            createdAt: new Date("2024-02-04T09:00:00Z"),
            likes: 6
        }
    ]
}).insertedId;

print(`\n게시글 ${db.blog_posts.countDocuments()}개 생성 완료`);

// Solution 2: 게시글에 새 댓글 추가
print("\n[ 댓글 추가 ]");

const newComment = {
    _id: ObjectId(),
    author: "정코더",
    content: "Embedding 패턴이 이제 이해됐습니다!",
    createdAt: new Date(),
    likes: 0
};

db.blog_posts.updateOne(
    { _id: post1Id },
    {
        $push: { comments: newComment },
        $inc: { commentCount: 1 }
    }
);

print("댓글 추가 완료");

// Solution 3: 게시글 조회 (댓글 포함)
print("\n[ 게시글 조회 - 단일 쿼리로 모든 정보 조회 ]");

const postDetail = db.blog_posts.findOne({ _id: post1Id });
print(`\n제목: ${postDetail.title}`);
print(`작성자: ${postDetail.author}`);
print(`조회수: ${postDetail.viewCount}`);
print(`댓글 수: ${postDetail.commentCount}`);
print(`\n댓글 목록:`);
postDetail.comments.forEach((comment, idx) => {
    print(`  ${idx + 1}. ${comment.author}: ${comment.content} (좋아요 ${comment.likes}개)`);
});

// Solution 4: 태그로 게시글 검색
print("\n[ 태그 검색: 'mongodb' 포함 게시글 ]");

const postsWithTag = db.blog_posts.find(
    { tags: "mongodb" },
    { title: 1, author: 1, tags: 1, commentCount: 1 }
);

postsWithTag.forEach(post => {
    print(`\n제목: ${post.title}`);
    print(`  작성자: ${post.author}`);
    print(`  태그: ${post.tags.join(", ")}`);
    print(`  댓글: ${post.commentCount}개`);
});

// Solution 5: 댓글이 가장 많은 게시글 찾기
print("\n[ 댓글이 가장 많은 게시글 ]");

const mostCommented = db.blog_posts.find()
    .sort({ commentCount: -1 })
    .limit(1)
    .toArray();

mostCommented.forEach(post => {
    print(`제목: ${post.title}`);
    print(`댓글 수: ${post.commentCount}개`);
    print(`조회수: ${post.viewCount}`);
});

// Solution 6: 조회수 증가
print("\n[ 조회수 증가 ]");

db.blog_posts.updateOne(
    { _id: post1Id },
    { $inc: { viewCount: 1 } }
);

print("조회수 증가 완료");

// Solution 7: 댓글 좋아요 증가 (배열 내 특정 요소 업데이트)
print("\n[ 댓글 좋아요 증가 ]");

const commentIdToLike = postDetail.comments[0]._id;

db.blog_posts.updateOne(
    {
        _id: post1Id,
        "comments._id": commentIdToLike
    },
    {
        $inc: { "comments.$.likes": 1 }
    }
);

print("댓글 좋아요 증가 완료");

/**
 * 학습 포인트:
 *
 * 1. Embedding 패턴의 장점
 *    - 단일 쿼리로 모든 데이터 조회 가능
 *    - 데이터 지역성(locality) 확보 → 성능 향상
 *    - 원자성 보장 (단일 Document 업데이트는 항상 원자적)
 *
 * 2. 언제 Embedding을 사용하나?
 *    - 데이터가 항상 함께 조회될 때
 *    - 관계가 1:Few일 때 (댓글이 수백 개 이하)
 *    - 하위 데이터가 독립적으로 조회될 필요 없을 때
 *
 * 3. 배열 업데이트 연산자
 *    - $push: 배열에 요소 추가
 *    - $inc: 숫자 필드 증가/감소
 *    - $set: 필드 값 설정
 *    - comments.$: 배열 내 매칭된 요소 참조
 *
 * 4. 배열 제한
 *    - 댓글이 무한정 증가하면 Document 크기 제한(16MB) 초과 가능
 *    - 댓글이 많아질 것으로 예상되면 Subset Pattern 고려
 *
 * 5. 인덱스 생성 권장
 *    - tags 필드: 태그 검색용
 *    - createdAt: 최신 글 조회용
 */

// 권장 인덱스
print("\n권장 인덱스:");
print("db.blog_posts.createIndex({ tags: 1 })");
print("db.blog_posts.createIndex({ createdAt: -1 })");
print("db.blog_posts.createIndex({ author: 1, createdAt: -1 })");
