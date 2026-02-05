/**
 * 해답 05: Pagination - 정렬과 페이지네이션 구현
 *
 * 학습 포인트:
 * - skip()과 limit()로 기본 페이지네이션 구현
 * - countDocuments()로 전체 개수 조회
 * - Range-based pagination으로 성능 개선
 */

// 1. 기본 페이지네이션
const pageSize = 20;
const pageNumber = 3;

db.products.find(
    {},
    {
        name: 1,
        price: 1,
        category: 1,
        _id: 0
    }
)
.sort({ price: -1 })                      // 가격 내림차순
.skip((pageNumber - 1) * pageSize)        // (3-1) * 20 = 40개 건너뛰기
.limit(pageSize)                          // 20개 조회

/**
 * 설명:
 * - skip(): 건너뛸 문서 개수
 * - limit(): 반환할 최대 문서 개수
 * - 페이지 1: skip(0).limit(20)   → 1-20
 * - 페이지 2: skip(20).limit(20)  → 21-40
 * - 페이지 3: skip(40).limit(20)  → 41-60
 *
 * 실행 순서:
 * 1. find() - 필터링
 * 2. sort() - 정렬
 * 3. skip() - 건너뛰기
 * 4. limit() - 제한
 * 5. projection - 필드 선택
 */


// 2. 전체 개수 및 페이지 수 계산
// 전체 상품 개수
const totalProducts = db.products.countDocuments();
print(`전체 상품 개수: ${totalProducts}`);

// 전체 페이지 수 (올림)
const totalPages = Math.ceil(totalProducts / pageSize);
print(`전체 페이지 수: ${totalPages}`);

/**
 * 예시 결과:
 * 전체 상품 개수: 157
 * 전체 페이지 수: 8  (157 / 20 = 7.85 → 올림 8)
 *
 * countDocuments() vs count():
 * - countDocuments(): 정확한 개수 (권장)
 * - count(): 더 이상 사용 안 함 (Deprecated)
 *
 * 조건 포함 개수:
 */
const activeProductCount = db.products.countDocuments({ active: true });


// 3. Range-based Pagination (성능 개선)
// 3-1. 첫 페이지 조회
db.products.find()
    .sort({ _id: 1 })   // _id 오름차순 (생성 순서)
    .limit(20)

/**
 * 결과에서 마지막 문서의 _id 저장:
 * lastSeenId = ObjectId("65b8f1e2a3c4d5e6f7890123")
 */

// 3-2. 다음 페이지 조회 (skip 없이)
const lastSeenId = ObjectId("65b8f1e2a3c4d5e6f7890123");

db.products.find({
    _id: { $gt: lastSeenId }  // 마지막 조회 _id 이후 문서만
})
.sort({ _id: 1 })
.limit(20)

/**
 * Range-based Pagination 장점:
 *
 * 1. 성능 개선
 *    - skip()은 건너뛸 문서를 모두 읽어야 함 (O(n))
 *    - Range-based는 인덱스로 직접 접근 (O(log n))
 *
 * 2. 대규모 데이터에서 효율적
 *    - skip(10000)은 10,000개 문서를 읽어야 함 (느림)
 *    - { _id: { $gt: lastId } }는 인덱스로 바로 접근 (빠름)
 *
 * 3. 실시간 데이터 변경에 강함
 *    - skip() 방식은 중간에 데이터 추가/삭제 시 페이지 중복/누락 가능
 *    - Range-based는 _id 기준으로 안정적
 *
 * 단점:
 * - 임의 페이지 이동 불가 (순차 조회만 가능)
 * - "3페이지로 이동" 같은 UI에는 부적합
 * - "더 보기", "무한 스크롤"에 적합
 */


// 복합 정렬 기준 Range-based Pagination
// 가격 내림차순 → _id 오름차순으로 정렬
db.products.find({
    $or: [
        { price: { $lt: lastSeenPrice } },  // 가격이 더 낮거나
        {
            price: lastSeenPrice,            // 가격이 같으면
            _id: { $gt: lastSeenId }         // _id가 더 큰 문서
        }
    ]
})
.sort({ price: -1, _id: 1 })
.limit(20)

/**
 * 설명:
 * - 복합 정렬 시 마지막 문서의 모든 정렬 필드 저장 필요
 * - lastSeenPrice, lastSeenId 모두 사용
 *
 * 페이지네이션 방식 선택 가이드:
 *
 * | 상황 | 권장 방식 |
 * |------|----------|
 * | 페이지 번호 선택 (1, 2, 3...) | skip/limit |
 * | 무한 스크롤, 더 보기 | Range-based |
 * | 소규모 데이터 (< 10,000) | skip/limit |
 * | 대규모 데이터 (> 100,000) | Range-based |
 * | 실시간 업데이트 많음 | Range-based |
 */


// 페이지네이션 메타데이터 포함 결과
const page = 3;
const size = 20;

const total = db.products.countDocuments();
const products = db.products.find()
    .sort({ price: -1 })
    .skip((page - 1) * size)
    .limit(size)
    .toArray();

const result = {
    data: products,
    pagination: {
        currentPage: page,
        pageSize: size,
        totalItems: total,
        totalPages: Math.ceil(total / size),
        hasNextPage: page < Math.ceil(total / size),
        hasPreviousPage: page > 1
    }
};

printjson(result);

/**
 * 결과:
 * {
 *   "data": [ ... 20개 상품 ... ],
 *   "pagination": {
 *     "currentPage": 3,
 *     "pageSize": 20,
 *     "totalItems": 157,
 *     "totalPages": 8,
 *     "hasNextPage": true,
 *     "hasPreviousPage": true
 *   }
 * }
 */
