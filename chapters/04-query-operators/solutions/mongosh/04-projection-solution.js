/**
 * 해답 04: Projection - 필드 선택과 배열 슬라이스
 *
 * 학습 포인트:
 * - Inclusion vs Exclusion projection
 * - $slice로 배열 일부 조회
 * - Projection에서 $elemMatch 활용
 */

// 1. Inclusion projection (_id 포함)
db.products.find(
    { active: true },
    {
        name: 1,      // 이름 포함
        price: 1      // 가격 포함
        // _id는 자동 포함 (명시하지 않아도 됨)
    }
)

/**
 * 결과:
 * { _id: ObjectId("..."), name: "노트북", price: 1500000 }
 *
 * 설명:
 * - Inclusion: 명시한 필드만 포함
 * - _id는 기본적으로 항상 포함
 * - _id 제외하려면 _id: 0 명시 필요
 */


// 2. Exclusion projection (특정 필드 제외)
db.users.find(
    {},
    {
        password: 0,  // 비밀번호 제외
        ssn: 0        // 주민번호 제외
        // 나머지 모든 필드는 포함
    }
)

/**
 * 결과:
 * {
 *   _id: ObjectId("..."),
 *   name: "홍길동",
 *   email: "hong@test.com",
 *   age: 30
 *   // password, ssn은 제외됨
 * }
 *
 * 설명:
 * - Exclusion: 명시한 필드만 제외, 나머지는 모두 포함
 * - Inclusion과 Exclusion 혼용 불가 (_id 제외는 예외)
 *
 * 혼용 불가 예시 (오류 발생):
 * { name: 1, password: 0 }  ❌ Inclusion과 Exclusion 혼용
 * { name: 1, _id: 0 }       ✅ _id 제외는 예외로 허용
 */


// 3. $slice 연산자 - 배열 슬라이스
// 3-1. 처음 5개
db.articles.find(
    {},
    {
        title: 1,
        author: 1,
        comments: { $slice: 5 }  // 처음 5개 댓글만
    }
)

// 3-2. 마지막 3개
db.articles.find(
    {},
    {
        title: 1,
        comments: { $slice: -3 }  // 마지막 3개 댓글
    }
)

// 3-3. Skip & Limit (10번째부터 5개)
db.articles.find(
    {},
    {
        title: 1,
        comments: { $slice: [10, 5] }  // [skip, limit]
    }
)

/**
 * 설명:
 * - $slice: 양수 - 처음부터 N개
 * - $slice: 음수 - 끝에서부터 N개
 * - $slice: [skip, limit] - skip개 건너뛰고 limit개
 *
 * 예시 데이터:
 * {
 *   title: "MongoDB 가이드",
 *   comments: [
 *     { user: "A", text: "좋아요", likes: 10 },
 *     { user: "B", text: "유익해요", likes: 5 },
 *     { user: "C", text: "감사합니다", likes: 15 },
 *     // ... 총 20개 댓글
 *   ]
 * }
 *
 * $slice: 5 → 댓글 0-4 (처음 5개)
 * $slice: -3 → 댓글 17-19 (마지막 3개)
 * $slice: [10, 5] → 댓글 10-14 (11번째부터 5개)
 */


// 4. Projection에서 $elemMatch - 조건 만족하는 배열 요소만
db.posts.find(
    {
        // 좋아요 10개 이상인 댓글이 있는 게시글
        "comments.likes": { $gte: 10 }
    },
    {
        title: 1,
        comments: {
            $elemMatch: { likes: { $gte: 10 } }  // 조건 만족하는 첫 번째 댓글만
        },
        _id: 0
    }
)

/**
 * 결과:
 * {
 *   title: "MongoDB 가이드",
 *   comments: [
 *     { user: "A", text: "좋아요", likes: 10 }  // 첫 번째 매칭 댓글만
 *   ]
 * }
 *
 * 설명:
 * - Projection $elemMatch는 조건 만족하는 첫 번째 요소만 반환
 * - Query $elemMatch는 문서 필터링
 * - Projection $elemMatch는 배열 필터링
 *
 * 모든 매칭 댓글을 보려면 Aggregation 사용:
 */
db.posts.aggregate([
    { $match: { "comments.likes": { $gte: 10 } } },
    {
        $project: {
            title: 1,
            comments: {
                $filter: {
                    input: "$comments",
                    as: "comment",
                    cond: { $gte: ["$$comment.likes", 10] }
                }
            }
        }
    }
])

/**
 * 종합 예제: 복잡한 Projection
 */
db.orders.find(
    {
        status: "completed",
        totalAmount: { $gte: 100000 }
    },
    {
        // Inclusion 필드
        orderNumber: 1,
        customerName: 1,
        totalAmount: 1,

        // 배열 슬라이스 (처음 3개 항목)
        items: { $slice: 3 },

        // _id 제외
        _id: 0
    }
)
