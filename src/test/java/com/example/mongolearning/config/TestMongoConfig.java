package com.example.mongolearning.config;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Profile;
import org.springframework.data.mongodb.config.EnableMongoAuditing;

/**
 * 테스트 환경용 MongoDB 설정
 *
 * @EnableMongoAuditing을 활성화하여 테스트에서도 Auditing 기능을 사용합니다.
 * - @CreatedDate: 엔티티 생성 시 자동으로 생성 시간 설정
 * - @LastModifiedDate: 엔티티 수정 시 자동으로 수정 시간 설정
 */
@TestConfiguration
@EnableMongoAuditing
@Profile("test")
public class TestMongoConfig {
    // Auditing 활성화를 위한 설정
    // 별도의 Bean 정의 없이 @EnableMongoAuditing만으로 충분합니다
}
