package com.example.mongolearning.practice.chapter03;

import com.example.mongolearning.document.Product;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

/**
 * Chapter 03 - CRUD 연산 실습
 *
 * 목적:
 * - MongoTemplate을 사용한 MongoDB CRUD 연산 학습
 * - Query, Criteria, Update 클래스 이해
 * - insert, find, update, delete 연산 실습
 *
 * 과제:
 * 다음 메서드들을 구현하여 모든 테스트를 통과시키세요:
 * 1. saveProduct() - 새 상품 추가
 * 2. findProductByName() - 이름으로 상품 찾기
 * 3. findProductsByPriceRange() - 가격 범위로 상품 찾기
 * 4. decreaseStock() - $inc를 사용하여 재고 감소
 * 5. findProductsByCategory() - 카테고리로 상품을 찾고 가격순 정렬
 * 6. deleteProduct() - 이름으로 상품 삭제
 */
@Component
public class CrudPractice {

    private final MongoTemplate mongoTemplate;

    public CrudPractice(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Task 1: 상품 저장
     *
     * 요구사항:
     * - 주어진 파라미터로 Product 객체 생성
     * - active를 true로 설정
     * - MongoTemplate.insert()를 사용하여 저장
     * - 저장된 상품(생성된 _id 포함) 반환
     *
     * 힌트:
     * Step 1: Product.builder()를 사용하여 Product 인스턴스 생성
     * Step 2: 모든 필드 설정 (name, price, category, stock, tags, active)
     * Step 3: mongoTemplate.insert(product) 호출하여 저장
     * Step 4: 저장된 상품 반환
     */
    public Product saveProduct(String name, BigDecimal price, String category,
                               Integer stock, List<String> tags) {
        // TODO: 이 메서드를 구현하세요

        return null;
    }

    /**
     * Task 2: 이름으로 상품 찾기
     *
     * 요구사항:
     * - name 필드에 대한 Criteria로 Query 생성
     * - MongoTemplate.findOne()을 사용하여 상품 조회
     * - 찾지 못하면 null 반환
     *
     * 힌트:
     * Step 1: Query 객체 생성: new Query()
     * Step 2: criteria 추가: query.addCriteria(Criteria.where("name").is(name))
     * Step 3: mongoTemplate.findOne(query, Product.class) 사용
     * Step 4: 결과 반환
     */
    public Product findProductByName(String name) {
        // TODO: 이 메서드를 구현하세요

        return null;
    }

    /**
     * Task 3: 가격 범위로 상품 찾기
     *
     * 요구사항:
     * - 가격 범위(gte와 lte)에 대한 Criteria로 Query 생성
     * - MongoTemplate.find()를 사용하여 일치하는 모든 상품 조회
     * - 찾지 못하면 빈 리스트 반환
     *
     * 힌트:
     * Step 1: 가격 criteria로 Query 생성
     *         Criteria.where("price").gte(minPrice).lte(maxPrice)
     * Step 2: mongoTemplate.find(query, Product.class) 사용
     * Step 3: 리스트 반환
     *
     * MongoDB 연산자:
     * - $gte: 크거나 같음 (이상)
     * - $lte: 작거나 같음 (이하)
     * - $gt: 큼 (초과)
     * - $lt: 작음 (미만)
     */
    public List<Product> findProductsByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        // TODO: 이 메서드를 구현하세요

        return Collections.emptyList();
    }

    /**
     * Task 4: 상품 재고 감소
     *
     * 요구사항:
     * - 이름으로 상품을 찾는 Query 생성
     * - $inc 연산자를 사용하여 재고를 감소시키는 Update 생성
     * - MongoTemplate.updateFirst()를 사용하여 업데이트
     * - 재고는 지정된 수량만큼 감소해야 함 (음수 값 사용)
     *
     * 힌트:
     * Step 1: name criteria로 Query 생성
     * Step 2: Update 객체 생성: new Update()
     * Step 3: $inc 연산자 사용: update.inc("stock", -quantity)
     *         (음수 값은 재고를 감소시킴)
     * Step 4: mongoTemplate.updateFirst(query, update, Product.class) 호출
     *
     * MongoDB $inc 연산자:
     * - 숫자 필드를 증가/감소시킴
     * - 양수 값: 증가
     * - 음수 값: 감소
     * - 예: { $inc: { stock: -5 } }는 재고를 5만큼 감소
     */
    public void decreaseStock(String productName, int quantity) {
        // TODO: 이 메서드를 구현하세요

    }

    /**
     * Task 5: 카테고리로 상품 찾기
     *
     * 요구사항:
     * - 카테고리에 대한 Criteria로 Query 생성
     * - 가격 내림차순(-1)으로 정렬
     * - MongoTemplate.find()를 사용하여 일치하는 모든 상품 조회
     * - 찾지 못하면 빈 리스트 반환
     *
     * 힌트:
     * Step 1: 카테고리 criteria로 Query 생성
     * Step 2: 정렬 추가: query.with(Sort.by(Sort.Direction.DESC, "price"))
     *         또는 사용: query.with(Sort.by(Sort.Order.desc("price")))
     * Step 3: mongoTemplate.find(query, Product.class) 사용
     * Step 4: 리스트 반환
     *
     * 정렬:
     * - DESC: 내림차순 - 높은 값에서 낮은 값으로
     * - ASC: 오름차순 - 낮은 값에서 높은 값으로
     */
    public List<Product> findProductsByCategory(String category) {
        // TODO: 이 메서드를 구현하세요

        return Collections.emptyList();
    }

    /**
     * Task 6: 상품 삭제
     *
     * 요구사항:
     * - 이름으로 상품을 찾는 Query 생성
     * - MongoTemplate.remove()를 사용하여 삭제
     * - 삭제되었으면 true, 찾지 못했으면 false 반환
     *
     * 힌트:
     * Step 1: name criteria로 Query 생성
     * Step 2: mongoTemplate.remove(query, Product.class) 호출
     * Step 3: DeleteResult.getDeletedCount() 확인
     * Step 4: deletedCount > 0이면 true, 아니면 false 반환
     *
     * DeleteResult:
     * - getDeletedCount(): 삭제된 문서 수
     * - wasAcknowledged(): 연산이 확인되었는지 여부
     */
    public boolean deleteProduct(String productName) {
        // TODO: 이 메서드를 구현하세요

        return false;
    }

    // ============================================
    // 추가 학습 노트
    // ============================================

    /*
     * MongoTemplate 주요 메서드:
     *
     * 1. Insert:
     *    - insert(T objectToSave): 단일 문서 삽입
     *    - insert(Collection<T> batchToSave, Class<T> entityClass): 여러 문서 삽입
     *    - save(T objectToSave): 존재하면 업데이트, 없으면 삽입
     *
     * 2. Find:
     *    - findOne(Query query, Class<T> entityClass): 단일 문서 조회
     *    - find(Query query, Class<T> entityClass): 여러 문서 조회
     *    - findAll(Class<T> entityClass): 모든 문서 조회
     *    - findById(Object id, Class<T> entityClass): _id로 조회
     *
     * 3. Update:
     *    - updateFirst(Query query, Update update, Class<T> entityClass): 첫 번째 일치 항목 업데이트
     *    - updateMulti(Query query, Update update, Class<T> entityClass): 모든 일치 항목 업데이트
     *    - upsert(Query query, Update update, Class<T> entityClass): 업데이트 또는 삽입
     *
     * 4. Delete:
     *    - remove(Query query, Class<T> entityClass): 일치하는 문서 삭제
     *    - remove(Object object): 객체로 삭제
     *    - findAndRemove(Query query, Class<T> entityClass): 찾고 원자적으로 삭제
     *
     * Query 작성:
     *
     * 1. 기본 Query:
     *    Query query = new Query();
     *    query.addCriteria(Criteria.where("field").is(value));
     *
     * 2. 비교 연산자:
     *    Criteria.where("price").gt(1000)     // 큼
     *    Criteria.where("price").gte(1000)    // 크거나 같음
     *    Criteria.where("price").lt(5000)     // 작음
     *    Criteria.where("price").lte(5000)    // 작거나 같음
     *    Criteria.where("price").ne(0)        // 같지 않음
     *
     * 3. 논리 연산자:
     *    Criteria.where("category").is("electronics").and("stock").gt(0)
     *    new Criteria().orOperator(
     *        Criteria.where("category").is("electronics"),
     *        Criteria.where("category").is("accessories")
     *    )
     *
     * 4. 배열 연산자:
     *    Criteria.where("tags").in("wireless", "bluetooth")
     *    Criteria.where("tags").all("electronics", "sale")
     *
     * Update 연산자:
     *
     * 1. 필드 업데이트:
     *    Update update = new Update();
     *    update.set("price", 10000);           // 필드 값 설정
     *    update.unset("oldField");             // 필드 제거
     *    update.rename("oldName", "newName");  // 필드 이름 변경
     *
     * 2. 숫자 업데이트:
     *    update.inc("stock", 10);              // 10 증가
     *    update.inc("stock", -5);              // 5 감소
     *    update.mul("price", 1.1);             // 1.1 곱하기
     *
     * 3. 배열 업데이트:
     *    update.push("tags", "new-tag");       // 배열에 추가
     *    update.pull("tags", "old-tag");       // 배열에서 제거
     *    update.addToSet("tags", "unique");    // 존재하지 않으면 추가
     *
     * 정렬:
     *
     * 1. 단일 필드:
     *    query.with(Sort.by(Sort.Direction.DESC, "price"));
     *
     * 2. 여러 필드:
     *    query.with(Sort.by(
     *        Sort.Order.desc("price"),
     *        Sort.Order.asc("name")
     *    ));
     *
     * 페이지네이션:
     *
     * 1. Limit과 Skip:
     *    query.limit(10);                      // 10개 문서로 제한
     *    query.skip(20);                       // 처음 20개 문서 건너뛰기
     *
     * 2. Pageable:
     *    Pageable pageable = PageRequest.of(0, 10, Sort.by("price").descending());
     *    query.with(pageable);
     *
     * 모범 사례:
     *
     * 1. 타입 안전한 쿼리를 위해 항상 Criteria 사용
     * 2. projection을 사용하여 필요한 필드만 가져오기
     * 3. 자주 쿼리되는 필드에 인덱스 생성
     * 4. 단일 업데이트는 updateFirst, 일괄 업데이트는 updateMulti 사용
     * 5. 멱등성 연산에는 upsert 고려
     * 6. findOne의 null 결과 처리
     * 7. read-modify-write 대신 적절한 연산자($inc, $push) 사용
     */
}
