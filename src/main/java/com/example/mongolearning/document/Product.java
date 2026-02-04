package com.example.mongolearning.document;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 전자상거래 도메인의 제품(Product) 문서입니다.
 *
 * 이 예제에서 배우는 것:
 * - @Document 어노테이션으로 MongoDB 컬렉션 매핑
 * - @Id로 주요 키(_id 필드) 설정
 * - @Indexed로 단일 필드 인덱스 생성
 * - @Field로 커스텀 필드명 설정
 * - @CreatedDate와 @LastModifiedDate로 감사 정보 기록
 * - 배열 필드(tags)로 멀티키 인덱스 사용
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "products")
public class Product {

    /**
     * MongoDB ObjectId를 문자열로 저장
     */
    @Id
    private String id;

    /**
     * 제품명 (검색 성능을 위해 인덱스됨)
     */
    @Indexed
    @Field("name")
    private String name;

    /**
     * 제품 가격 (소수점)
     */
    @Field("price")
    private BigDecimal price;

    /**
     * 제품 카테고리 (필터링을 위해 인덱스됨)
     */
    @Indexed
    @Field("category")
    private String category;

    /**
     * 사용 가능한 재고 수량
     */
    @Field("stock")
    private Integer stock;

    /**
     * 제품 재고 수량 (stock 필드의 별칭, 서비스 레이어에서 사용)
     */
    @Field("stock")
    private Integer stockQuantity;

    /**
     * 제품 활성화 상태
     */
    @Field("active")
    @Builder.Default
    private Boolean active = true;

    /**
     * 제품 태그 (분류 및 검색용)
     * MongoDB는 인덱스되면 자동으로 멀티키 인덱스 생성
     */
    @Field("tags")
    private List<String> tags;

    /**
     * 문서 생성 시간 (Spring Data가 자동으로 채움)
     */
    @CreatedDate
    @Field("created_at")
    private LocalDateTime createdAt;

    /**
     * 마지막 수정 시간 (Spring Data가 자동으로 업데이트)
     */
    @LastModifiedDate
    @Field("updated_at")
    private LocalDateTime updatedAt;

    /**
     * 제품이 재고 있는지 확인
     */
    public boolean isInStock() {
        return stock != null && stock > 0;
    }

    /**
     * 재고를 수량만큼 감소
     */
    public void decreaseStock(int quantity) {
        if (stock == null || stock < quantity) {
            throw new IllegalStateException("Insufficient stock");
        }
        this.stock -= quantity;
    }

    /**
     * 활성화 상태 설정
     */
    public void setActive(boolean active) {
        this.active = active;
    }

    /**
     * 활성화 상태 조회
     */
    public Boolean getActive() {
        return this.active;
    }

    /**
     * 재고 수량 조회
     */
    public Integer getStockQuantity() {
        return this.stock != null ? this.stock : 0;
    }
}
