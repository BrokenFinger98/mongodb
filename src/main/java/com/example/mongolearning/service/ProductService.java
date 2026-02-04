package com.example.mongolearning.service;

import com.example.mongolearning.document.Product;
import com.example.mongolearning.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * 상품 서비스
 *
 * 학습 내용:
 * - MongoRepository와 MongoTemplate 동시 사용
 * - CRUD 기본 연산
 * - 복잡한 검색 쿼리
 * - MongoTemplate을 이용한 부분 업데이트
 */
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * 새로운 상품 생성
     */
    public Product createProduct(Product product) {
        product.setCreatedAt(LocalDateTime.now());
        product.setUpdatedAt(LocalDateTime.now());
        product.setActive(true);
        return productRepository.save(product);
    }

    /**
     * ID로 상품 조회
     */
    public Optional<Product> findById(String id) {
        return productRepository.findById(id);
    }

    /**
     * 활성화된 모든 상품 조회
     */
    public List<Product> findAllActiveProducts() {
        return productRepository.findByActiveTrue();
    }

    /**
     * 상품명으로 검색 (대소문자 무시)
     */
    public List<Product> searchByName(String name) {
        return productRepository.findByNameContainingIgnoreCase(name);
    }

    /**
     * 카테고리별 상품 조회
     */
    public List<Product> findByCategory(String category) {
        return productRepository.findByCategory(category);
    }

    /**
     * 가격 범위로 상품 검색
     */
    public List<Product> findByPriceRange(BigDecimal minPrice, BigDecimal maxPrice) {
        return productRepository.findByPriceBetween(minPrice, maxPrice);
    }

    /**
     * 태그로 상품 검색
     */
    public List<Product> findByTag(String tag) {
        return productRepository.findByTagsContaining(tag);
    }

    /**
     * MongoTemplate을 사용한 고급 검색
     * 여러 선택적 필터를 사용한 복잡한 쿼리 빌딩 예제
     */
    public List<Product> advancedSearch(String name, String category, BigDecimal minPrice,
                                       BigDecimal maxPrice, String tag, Boolean active) {
        Query query = new Query();

        if (name != null && !name.isEmpty()) {
            query.addCriteria(Criteria.where("product_name").regex(name, "i"));
        }

        if (category != null && !category.isEmpty()) {
            query.addCriteria(Criteria.where("category").is(category));
        }

        if (minPrice != null || maxPrice != null) {
            Criteria priceCriteria = Criteria.where("price");
            if (minPrice != null) {
                priceCriteria.gte(minPrice);
            }
            if (maxPrice != null) {
                priceCriteria.lte(maxPrice);
            }
            query.addCriteria(priceCriteria);
        }

        if (tag != null && !tag.isEmpty()) {
            query.addCriteria(Criteria.where("tags").in(tag));
        }

        if (active != null) {
            query.addCriteria(Criteria.where("active").is(active));
        }

        query.with(Sort.by(Sort.Direction.ASC, "price"));

        return mongoTemplate.find(query, Product.class);
    }

    /**
     * 상품 가격 업데이트
     * MongoTemplate을 사용한 부분 업데이트 예제
     */
    public boolean updatePrice(String productId, BigDecimal newPrice) {
        Query query = new Query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .set("price", newPrice)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Product.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 재고 수량 업데이트
     * 원자적 증감 연산 예제
     */
    public boolean updateStock(String productId, int quantity) {
        Query query = new Query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .inc("stock_quantity", quantity)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Product.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 상품 비활성화 (소프트 삭제)
     */
    public boolean deactivateProduct(String productId) {
        Query query = new Query(Criteria.where("_id").is(productId));
        Update update = new Update()
                .set("active", false)
                .set("updated_at", LocalDateTime.now());

        var result = mongoTemplate.updateFirst(query, update, Product.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 상품 정보 업데이트 (전체 업데이트)
     */
    public Product updateProduct(String productId, Product product) {
        product.setId(productId);
        product.setUpdatedAt(LocalDateTime.now());
        return productRepository.save(product);
    }

    /**
     * 상품 삭제 (하드 삭제)
     */
    public void deleteProduct(String productId) {
        productRepository.deleteById(productId);
    }

    /**
     * 상품 재고 충분 여부 확인
     */
    public boolean hasStock(String productId, int requiredQuantity) {
        Optional<Product> product = productRepository.findById(productId);
        return product.map(p -> p.getStockQuantity() >= requiredQuantity).orElse(false);
    }

    /**
     * 재고 부족 상품 조회
     * MongoTemplate을 사용한 커스텀 쿼리 예제
     */
    public List<Product> findLowStockProducts(int threshold) {
        Query query = new Query()
                .addCriteria(Criteria.where("stock_quantity").lte(threshold))
                .addCriteria(Criteria.where("active").is(true))
                .with(Sort.by(Sort.Direction.ASC, "stock_quantity"));

        return mongoTemplate.find(query, Product.class);
    }
}
