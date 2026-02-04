package com.example.mongolearning.document.embedded;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * 주문 내의 항목을 나타내는 내장된 문서입니다.
 *
 * 이는 역정규화된 데이터입니다 - 제품 정보를 주문에 직접 저장하여
 * 나중에 제품 상세정보가 변경되어도 주문 시점의 제품명/가격을 보존합니다.
 *
 * MongoDB에서 일대다 관계에 대한 내장(embedding) 패턴을 보여줍니다.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderItem {

    /**
     * Product 문서 ID에 대한 참조
     */
    private String productId;

    /**
     * 주문 시점의 제품명 (역정규화)
     */
    private String productName;

    /**
     * 주문 시점의 제품 가격 (역정규화)
     */
    private BigDecimal price;

    /**
     * 주문한 수량
     */
    private Integer quantity;

    /**
     * 라인 총액(가격 * 수량) 계산
     */
    public BigDecimal getLineTotal() {
        if (price == null || quantity == null) {
            return BigDecimal.ZERO;
        }
        return price.multiply(BigDecimal.valueOf(quantity));
    }
}
