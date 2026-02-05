/**
 * 해답 01: Comparison Operators - 비교 연산자 조합
 *
 * 학습 포인트:
 * - $gt, $lte로 범위 조건 설정
 * - $in으로 여러 값 중 하나 매칭
 * - $gte로 최소값 조건 설정
 * - Projection으로 필요한 필드만 선택
 * - sort()로 결과 정렬
 */

// 정답
db.products.find(
    {
        price: { $gt: 10000, $lte: 100000 },     // 가격 범위: 10,000 < price <= 100,000
        category: { $in: ["electronics", "books"] },  // 카테고리: electronics 또는 books
        stock: { $gte: 5 }                        // 재고: 5개 이상
    },
    {
        name: 1,      // 상품명 포함
        price: 1,     // 가격 포함
        stock: 1,     // 재고 포함
        _id: 0        // _id 제외
    }
).sort({ price: 1 })  // 가격 오름차순 정렬

/**
 * 설명:
 *
 * 1. 범위 조건 (Range Query)
 *    - price: { $gt: 10000, $lte: 100000 }
 *    - 하나의 필드에 여러 비교 연산자 조합 가능
 *    - $gt: Greater Than (초과)
 *    - $lte: Less Than or Equal (이하)
 *
 * 2. 여러 값 매칭 ($in)
 *    - category: { $in: ["electronics", "books"] }
 *    - SQL의 IN 절과 동일
 *    - WHERE category IN ('electronics', 'books')
 *
 * 3. Projection (필드 선택)
 *    - 1: 포함, 0: 제외
 *    - _id는 기본적으로 포함되므로 명시적으로 0 설정 필요
 *
 * 4. 정렬 (sort)
 *    - 1: 오름차순 (ASC)
 *    - -1: 내림차순 (DESC)
 *
 * 대안적 표현 (동일한 결과):
 */

// $gte, $lt 조합으로 범위 표현
db.products.find({
    price: { $gte: 10001, $lt: 100001 },
    category: { $in: ["electronics", "books"] },
    stock: { $gte: 5 }
}, { name: 1, price: 1, stock: 1, _id: 0 }).sort({ price: 1 })
