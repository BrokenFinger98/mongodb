/**
 * Chapter 07 - Schema Design
 * Problem 01: Embedding 패턴으로 블로그 게시글+댓글 설계
 *
 * 난이도: ⭐⭐
 *
 * 요구사항:
 * 1. 블로그 게시글에 댓글을 임베딩하여 설계
 * 2. 게시글은 제목, 내용, 작성자, 작성일, 태그 배열 포함
 * 3. 댓글은 작성자, 내용, 작성일 포함 (최대 100개까지 임베딩)
 * 4. 게시글 조회 시 댓글도 함께 조회되도록 구현
 * 5. 댓글 추가 기능 구현 ($push)
 *
 * 학습 목표:
 * - Embedding 패턴의 장점 이해
 * - 배열 내 중첩 Document 구조
 * - $push를 사용한 배열 업데이트
 */

// 데이터베이스 초기화
db.blog_posts.drop();

print("블로그 게시글 스키마 설계 실습");
print("=".repeat(70));

// TODO 1: Embedding 패턴으로 게시글 생성
// 힌트: comments는 배열로 중첩 Document 저장

const post1 = {
    // TODO: 필드 정의
    // title: "MongoDB 스키마 설계 가이드",
    // content: "...",
    // author: "홍길동",
    // createdAt: new Date(),
    // tags: ["mongodb", "database", "nosql"],
    // viewCount: 0,
    // comments: [
    //     {
    //         _id: ObjectId(),
    //         author: "김철수",
    //         content: "좋은 글 감사합니다!",
    //         createdAt: new Date()
    //     }
    // ]
};

// db.blog_posts.insertOne(post1);

// TODO 2: 게시글에 새 댓글 추가
// 힌트: $push 연산자 사용

// db.blog_posts.updateOne(
//     { _id: post1._id },
//     {
//         $push: {
//             comments: {
//                 /* 새 댓글 객체 */
//             }
//         }
//     }
// );

// TODO 3: 게시글 조회 (댓글 포함)
// 힌트: 단일 쿼리로 모든 정보 조회 가능

// const result = db.blog_posts.findOne({ _id: post1._id });
// print("\n게시글 조회 결과:");
// printjson(result);

// TODO 4: 댓글 개수 업데이트
// 힌트: $size는 조회에만 사용 가능, 업데이트는 $inc

// db.blog_posts.updateOne(
//     { _id: post1._id },
//     { $inc: { commentCount: 1 } }
// );

print("\n미션:");
print("1. 게시글 3개 생성 (각각 댓글 2-3개 포함)");
print("2. 특정 게시글에 댓글 추가");
print("3. 태그로 게시글 검색");
print("4. 댓글이 가장 많은 게시글 찾기");
