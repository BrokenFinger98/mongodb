package com.example.mongolearning.practice.chapter09;

import com.example.mongolearning.document.Account;
import com.example.mongolearning.repository.AccountRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.*;

/**
 * Chapter 09: Transactions and Write Concern - TDD Practice Tests
 *
 * Test scenario:
 * 1. Update single document atomically
 * 2. Handle account transfer with transaction
 * 3. Rollback transaction on failure
 * 4. Save with Write Concern configuration
 *
 * Note: Embedded MongoDB doesn't support multi-document transactions.
 *       Tests focus on atomic single-document operations and service logic.
 */
@SpringBootTest
class TransactionPracticeTest {

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private AccountRepository accountRepository;

    @Autowired
    private TransactionPractice practice;

    @BeforeEach
    void setUp() {
        accountRepository.deleteAll();
    }

    @AfterEach
    void tearDown() {
        accountRepository.deleteAll();
    }

    /**
     * Test 1: Atomic single document update
     *
     * 요구사항:
     * - 단일 문서에서 잔액과 거래 내역을 원자적으로 업데이트합니다
     * - balance 필드를 5000 감소시킵니다
     * - transactionHistory 배열에 출금 기록을 추가합니다
     * - 모든 작업이 원자적으로 수행되어야 합니다
     *
     * 힌트:
     * - MongoTemplate.updateFirst() 사용
     * - Update.inc()로 balance 감소
     * - Update.push()로 거래 내역 추가
     */
    @Test
    @DisplayName("단일_문서를_원자적으로_업데이트한다")
    void atomicSingleDocumentUpdate() {
        // Given: 초기 계좌 생성
        Account account = Account.builder()
                .accountId("ACC001")
                .owner("홍길동")
                .balance(new BigDecimal("100000"))
                .build();
        accountRepository.save(account);

        // When: 원자적 업데이트 수행 (잔액 감소 + 거래 내역 추가)
        practice.atomicUpdateBalance(account.getId(), new BigDecimal("5000"));

        // Then: 잔액이 정확하게 감소했는지 확인
        Account updated = accountRepository.findById(account.getId()).orElseThrow();
        assertThat(updated.getBalance())
                .isEqualByComparingTo(new BigDecimal("95000"));

        // 거래 내역이 추가되었는지 확인
        // Note: Account 도메인에 transactionHistory 필드가 있다고 가정
        // assertThat(updated.getTransactionHistory()).hasSize(1);
    }

    /**
     * Test 2: Transfer money between accounts
     *
     * 요구사항:
     * - 계좌 A에서 B로 20000원을 이체합니다
     * - 출금 계좌의 잔액을 감소시킵니다
     * - 입금 계좌의 잔액을 증가시킵니다
     * - 두 작업이 모두 성공해야 합니다
     *
     * 힌트:
     * - 실제 트랜잭션 대신 서비스 로직으로 구현
     * - MongoTemplate을 사용하여 두 문서를 각각 업데이트
     * - Embedded MongoDB는 트랜잭션을 지원하지 않으므로 로직만 테스트
     */
    @Test
    @DisplayName("트랜잭션으로_계좌_이체를_처리한다")
    void transferMoneyBetweenAccounts() {
        // Given: 두 개의 계좌 생성
        Account accountA = Account.builder()
                .accountId("A")
                .owner("Alice")
                .balance(new BigDecimal("50000"))
                .build();

        Account accountB = Account.builder()
                .accountId("B")
                .owner("Bob")
                .balance(new BigDecimal("30000"))
                .build();

        accountRepository.save(accountA);
        accountRepository.save(accountB);

        // When: 계좌 이체 수행 (A -> B, 20000원)
        practice.transferMoney(accountA.getId(), accountB.getId(), new BigDecimal("20000"));

        // Then: 출금 계좌 잔액 확인
        Account updatedA = accountRepository.findById(accountA.getId()).orElseThrow();
        assertThat(updatedA.getBalance())
                .isEqualByComparingTo(new BigDecimal("30000"));

        // 입금 계좌 잔액 확인
        Account updatedB = accountRepository.findById(accountB.getId()).orElseThrow();
        assertThat(updatedB.getBalance())
                .isEqualByComparingTo(new BigDecimal("50000"));
    }

    /**
     * Test 3: Rollback on insufficient balance
     *
     * 요구사항:
     * - 출금 계좌 잔액이 부족하면 예외를 발생시킵니다
     * - 예외 발생 시 변경사항이 없어야 합니다
     * - 두 계좌 모두 원래 잔액을 유지해야 합니다
     *
     * 힌트:
     * - 잔액 확인 후 부족하면 IllegalArgumentException 발생
     * - 예외 발생 전에는 업데이트를 수행하지 않음
     */
    @Test
    @DisplayName("트랜잭션_실패시_롤백된다")
    void rollbackOnInsufficientBalance() {
        // Given: 잔액이 부족한 계좌
        Account accountA = Account.builder()
                .accountId("A")
                .owner("Alice")
                .balance(new BigDecimal("10000"))  // 부족한 잔액
                .build();

        Account accountB = Account.builder()
                .accountId("B")
                .owner("Bob")
                .balance(new BigDecimal("30000"))
                .build();

        accountRepository.save(accountA);
        accountRepository.save(accountB);

        // When & Then: 잔액 부족으로 예외 발생
        assertThatThrownBy(() ->
                practice.transferMoney(accountA.getId(), accountB.getId(), new BigDecimal("20000"))
        )
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("잔액이 부족합니다");

        // 롤백 확인: 두 계좌 모두 잔액 변경 없음
        Account unchangedA = accountRepository.findById(accountA.getId()).orElseThrow();
        assertThat(unchangedA.getBalance())
                .isEqualByComparingTo(new BigDecimal("10000"));

        Account unchangedB = accountRepository.findById(accountB.getId()).orElseThrow();
        assertThat(unchangedB.getBalance())
                .isEqualByComparingTo(new BigDecimal("30000"));
    }

    /**
     * Test 4: Save with Write Concern
     *
     * 요구사항:
     * - Write Concern을 설정하여 계좌를 저장합니다
     * - 저장 후 데이터가 정확하게 저장되었는지 확인합니다
     *
     * 힌트:
     * - MongoTemplate의 기본 Write Concern 사용
     * - Embedded MongoDB에서는 Write Concern 차이가 명확하지 않음
     * - 저장 로직만 테스트
     */
    @Test
    @DisplayName("Write_Concern을_설정하여_저장한다")
    void saveWithWriteConcern() {
        // Given: 새로운 계좌 데이터
        Account account = Account.builder()
                .accountId("ACC999")
                .owner("김철수")
                .balance(new BigDecimal("1000000"))
                .build();

        // When: Write Concern을 설정하여 저장
        practice.saveWithWriteConcern(account);

        // Then: 데이터가 정확하게 저장되었는지 확인
        Account saved = accountRepository.findByAccountId("ACC999").orElseThrow();
        assertThat(saved.getOwner()).isEqualTo("김철수");
        assertThat(saved.getBalance()).isEqualByComparingTo(new BigDecimal("1000000"));
    }
}
