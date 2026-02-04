package com.example.mongolearning.document.embedded;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 실제 주소를 나타내는 내장된 문서입니다.
 *
 * 이는 Customer 내에 중첩된 문서로 사용되며 독립적인 컬렉션이 아닙니다.
 * MongoDB에서 일대일 관계에 대한 내장(embedding) 패턴을 보여줍니다.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Address {

    /**
     * 도시명
     */
    private String city;

    /**
     * 건물 번호를 포함한 거리 주소
     */
    private String street;

    /**
     * 우편번호/ZIP 코드
     */
    private String zipcode;
}
