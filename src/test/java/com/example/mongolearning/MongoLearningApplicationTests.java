package com.example.mongolearning;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Basic application context test
 * Uses embedded MongoDB for testing
 */
@SpringBootTest
@ActiveProfiles("test")
class MongoLearningApplicationTests {

    @Test
    void contextLoads() {
        // Test that Spring context loads successfully
    }
}
