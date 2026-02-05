package com.example.mongolearning.practice.chapter03;

import com.example.mongolearning.document.Product;
import com.mongodb.client.result.DeleteResult;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Chapter 03 - CRUD 연산 정답
 *
 * 모든 CRUD 연산의 완전한 구현입니다.
 * 이 구현으로 CrudPracticeTest의 모든 테스트가 통과해야 합니다.
 */
@Component
public class CrudSolution {

    private final MongoTemplate mongoTemplate;

    public CrudSolution(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Solution 1: 상품 저장
     *
     * 구현:
     * 1. Product.builder()를 사용하여 인스턴스 생성
     * 2. 모든 필수 필드 설정
     * 3. mongoTemplate.insert()를 호출하여 저장
     * 4. 생성된 _id가 포함된 저장된 상품 반환
     */
    public Product saveProduct(String name, BigDecimal price, String category,
                               Integer stock, List<String> tags) {
        // Step 1: Product 인스턴스 빌드
        Product product = Product.builder()
            .name(name)
            .price(price)
            .category(category)
            .stock(stock)
            .tags(tags)
            .active(true)
            .build();

        // Step 2: MongoDB에 삽입
        Product savedProduct = mongoTemplate.insert(product);

        // Step 3: 저장된 상품 반환 (이제 _id를 가짐)
        return savedProduct;
    }

    /**
     * Solution 2: 이름으로 상품 찾기
     *
     * 구현:
     * 1. name 필드에 대한 Criteria로 Query 생성
     * 2. mongoTemplate.findOne()을 사용하여 조회
     * 3. 결과 반환 (찾지 못하면 null)
     */
    public Product findProductByName(String name) {
        // Step 1: name criteria로 Query 생성
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(name));

        // Step 2: 쿼리 실행 및 결과 반환
        return mongoTemplate.findOne(query, Product.class);
    }

    /**
     * Solution 3: 가격 범위로 상품 찾기
     *
     * 구현:
     * 1. 가격 범위 criteria($gte와 $lte)로 Query 생성
     * 2. mongoTemplate.find()를 사용하여 모든 일치 항목 조회
     * 3. 상품 리스트 반환
     */
    public List<Product> findProductsByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        // Step 1: 가격 범위 criteria로 Query 생성
        Query query = new Query();
        query.addCriteria(
            Criteria.where("price")
                .gte(minPrice)  // 크거나 같음 (이상)
                .lte(maxPrice)  // 작거나 같음 (이하)
        );

        // Step 2: 쿼리 실행 및 결과 반환
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Solution 4: 상품 재고 감소
     *
     * 구현:
     * 1. 이름으로 상품을 찾는 Query 생성
     * 2. $inc 연산자로 Update 생성 (감소를 위한 음수 값)
     * 3. mongoTemplate.updateFirst()를 사용하여 업데이트
     *
     * MongoDB $inc 연산자:
     * - { $inc: { stock: -5 } }는 재고를 5만큼 감소
     * - 원자적 연산 - 동시 업데이트에 안전
     */
    public void decreaseStock(String productName, int quantity) {
        // Step 1: 상품을 찾는 Query 생성
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(productName));

        // Step 2: $inc 연산자로 Update 생성
        Update update = new Update();
        update.inc("stock", -quantity);  // 음수 값은 재고를 감소시킴

        // Step 3: 업데이트 실행
        mongoTemplate.updateFirst(query, update, Product.class);
    }

    /**
     * Solution 5: 카테고리로 상품 찾기
     *
     * 구현:
     * 1. 카테고리 criteria로 Query 생성
     * 2. 가격 내림차순으로 정렬 추가
     * 3. mongoTemplate.find()를 사용하여 모든 일치 항목 조회
     * 4. 상품 리스트 반환
     */
    public List<Product> findProductsByCategory(String category) {
        // Step 1: 카테고리 criteria로 Query 생성
        Query query = new Query();
        query.addCriteria(Criteria.where("category").is(category));

        // Step 2: 가격 내림차순으로 정렬 추가 (가장 높은 것 먼저)
        query.with(Sort.by(Sort.Direction.DESC, "price"));

        // 대체 정렬 구문:
        // query.with(Sort.by(Sort.Order.desc("price")));

        // Step 3: 쿼리 실행 및 결과 반환
        return mongoTemplate.find(query, Product.class);
    }

    /**
     * Solution 6: 상품 삭제
     *
     * 구현:
     * 1. 이름으로 상품을 찾는 Query 생성
     * 2. mongoTemplate.remove()를 사용하여 삭제
     * 3. DeleteResult를 확인하여 삭제 검증
     * 4. 삭제되었으면 true, 찾지 못했으면 false 반환
     */
    public boolean deleteProduct(String productName) {
        // Step 1: 상품을 찾는 Query 생성
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(productName));

        // Step 2: 삭제 연산 실행
        DeleteResult result = mongoTemplate.remove(query, Product.class);

        // Step 3: 문서가 삭제되었는지 확인
        return result.getDeletedCount() > 0;
    }

    // ============================================
    // 학습을 위한 추가 예제
    // ============================================

    /**
     * 예제: 여러 조건을 가진 복잡한 쿼리
     *
     * 재고가 0보다 크고 가격이 50000 미만인 활성 전자제품 찾기
     */
    public List<Product> findAvailableElectronics() {
        Query query = new Query();
        query.addCriteria(
            Criteria.where("category").is("electronics")
                .and("active").is(true)
                .and("stock").gt(0)
                .and("price").lt(new BigDecimal("50000"))
        );
        query.with(Sort.by(Sort.Order.desc("stock")));

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 예제: OR 조건 사용
     *
     * 재고가 부족하거나(< 10) 비활성인 상품 찾기
     */
    public List<Product> findLowStockOrInactive() {
        Query query = new Query();
        query.addCriteria(
            new Criteria().orOperator(
                Criteria.where("stock").lt(10),
                Criteria.where("active").is(false)
            )
        );

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 예제: 배열 필드 쿼리
     *
     * 특정 태그가 있는 상품 찾기
     */
    public List<Product> findProductsByTags(List<String> tags) {
        Query query = new Query();
        query.addCriteria(Criteria.where("tags").in(tags));

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 예제: 여러 필드 업데이트
     *
     * 상품 가격과 활성 상태 업데이트
     */
    public void updateProductPriceAndStatus(String productName, BigDecimal newPrice, boolean active) {
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(productName));

        Update update = new Update();
        update.set("price", newPrice);
        update.set("active", active);

        mongoTemplate.updateFirst(query, update, Product.class);
    }

    /**
     * 예제: 배열 업데이트 연산
     *
     * 상품의 tags 배열에 태그 추가
     */
    public void addTagToProduct(String productName, String tag) {
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(productName));

        Update update = new Update();
        update.push("tags", tag);  // 배열에 추가 (중복 허용)
        // 대안: update.addToSet("tags", tag);  // 존재하지 않을 때만 추가

        mongoTemplate.updateFirst(query, update, Product.class);
    }

    /**
     * 예제: Upsert 연산
     *
     * 존재하면 업데이트, 없으면 삽입
     */
    public void upsertProduct(String name, BigDecimal price, String category, Integer stock) {
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(name));

        Update update = new Update();
        update.set("price", price);
        update.set("category", category);
        update.set("stock", stock);
        update.set("active", true);

        // Upsert: 존재하면 업데이트, 없으면 삽입
        mongoTemplate.upsert(query, update, Product.class);
    }

    /**
     * 예제: 페이지네이션
     *
     * 페이지네이션과 함께 상품 찾기
     */
    public List<Product> findProductsWithPagination(int page, int size) {
        Query query = new Query();
        query.with(Sort.by(Sort.Order.desc("createdAt")));
        query.skip((long) page * size);  // 이전 페이지 건너뛰기
        query.limit(size);              // 결과 크기 제한

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 예제: 문서 수 세기
     *
     * 카테고리별 상품 수 세기
     */
    public long countProductsByCategory(String category) {
        Query query = new Query();
        query.addCriteria(Criteria.where("category").is(category));

        return mongoTemplate.count(query, Product.class);
    }

    /**
     * 예제: 필드 프로젝션
     *
     * 상품을 찾되 특정 필드만 반환
     */
    public List<Product> findProductNamesAndPrices() {
        Query query = new Query();
        query.fields()
            .include("name")
            .include("price")
            .exclude("_id");  // 필요없으면 _id 제외

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 예제: 여러 문서 업데이트
     *
     * 재고가 0보다 큰 모든 상품 활성화
     */
    public long activateProductsWithStock() {
        Query query = new Query();
        query.addCriteria(Criteria.where("stock").gt(0));

        Update update = new Update();
        update.set("active", true);

        return mongoTemplate.updateMulti(query, update, Product.class).getModifiedCount();
    }

    /**
     * 예제: 원자적으로 찾고 수정하기
     *
     * 상품을 찾고, 재고를 감소시키고, 업데이트된 문서 반환
     */
    public Product findAndDecreaseStock(String productName, int quantity) {
        Query query = new Query();
        query.addCriteria(Criteria.where("name").is(productName));

        Update update = new Update();
        update.inc("stock", -quantity);

        // 원자적으로 찾고 수정, 업데이트된 문서 반환
        return mongoTemplate.findAndModify(
            query,
            update,
            new org.springframework.data.mongodb.core.FindAndModifyOptions()
                .returnNew(true),  // 업데이트된 문서 반환 (기본값: 이전 문서 반환)
            Product.class
        );
    }

    // ============================================
    // 학습 요약
    // ============================================

    /*
     * 핵심 요점:
     *
     * 1. MongoTemplate은 저수준 MongoDB 연산 제공
     *    - Repository보다 더 유연함
     *    - 복잡한 쿼리에 더 적합
     *    - MongoDB 기능에 직접 접근
     *
     * 2. Query 작성 패턴:
     *    Query query = new Query();
     *    query.addCriteria(Criteria.where("field").operator(value));
     *
     * 3. 일반적인 Criteria 연산자:
     *    - 비교: is(), ne(), gt(), gte(), lt(), lte()
     *    - 논리: and(), or(), not()
     *    - 배열: in(), nin(), all(), size()
     *    - 정규식: regex()
     *
     * 4. Update 패턴:
     *    Update update = new Update();
     *    update.set("field", value);
     *
     * 5. 일반적인 Update 연산자:
     *    - 필드: set(), unset(), rename()
     *    - 숫자: inc(), mul()
     *    - 배열: push(), pull(), addToSet()
     *    - 날짜: currentDate()
     *
     * 6. 모범 사례:
     *    - 동시 숫자 업데이트에는 $inc 사용
     *    - 멱등성 연산에는 upsert 사용
     *    - 네트워크 오버헤드를 줄이기 위해 projection 사용
     *    - 자주 쿼리되는 필드에 인덱스 추가
     *    - 원자적 read-modify-write에는 findAndModify 사용
     *
     * 7. 성능 팁:
     *    - 다중 필드 쿼리에는 복합 인덱스 생성
     *    - covered query 사용 (인덱스된 필드만 쿼리)
     *    - 페이지네이션으로 결과 크기 제한
     *    - projection을 사용하여 필요한 필드만 가져오기
     *    - explain()으로 느린 쿼리 모니터링
     */
}
