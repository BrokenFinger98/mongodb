package com.example.mongolearning.practice.chapter09;

import com.example.mongolearning.document.Account;
import com.example.mongolearning.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * Chapter 09: Transactions and Write Concern - Practice Skeleton
 *
 * TODO: Implement the following methods to pass all tests in TransactionPracticeTest
 *
 * Required implementations:
 * 1. atomicUpdateBalance() - Update balance atomically in single document
 * 2. transferMoney() - Transfer money between two accounts
 * 3. saveWithWriteConcern() - Save account with write concern configuration
 *
 * Hints:
 * - Use MongoTemplate for flexible query operations
 * - Use Update.inc() to increment/decrement numeric fields
 * - Use Update.push() to add items to arrays
 * - Check balance before transfer and throw exception if insufficient
 * - Embedded MongoDB doesn't support multi-document transactions
 */
@Service
@RequiredArgsConstructor
public class TransactionPractice {

    private final MongoTemplate mongoTemplate;
    private final AccountRepository accountRepository;

    /**
     * TODO 1: Atomic single document update
     *
     * 요구사항:
     * - 계좌의 잔액을 amount만큼 감소시킵니다
     * - 단일 updateFirst() 호출로 원자적으로 수행해야 합니다
     *
     * 힌트:
     * 1. Query 생성: new Query(Criteria.where("_id").is(accountId))
     * 2. Update 생성: new Update().inc("balance", amount.negate())
     * 3. mongoTemplate.updateFirst(query, update, Account.class) 호출
     *
     * 참고:
     * - Update.inc()는 숫자 필드를 증감시킵니다
     * - amount.negate()는 양수를 음수로 변환합니다 (감소를 위해)
     * - 단일 문서 업데이트는 MongoDB가 자동으로 원자성을 보장합니다
     *
     * @param accountId 계좌 ID
     * @param amount 감소시킬 금액 (양수)
     */
    public void atomicUpdateBalance(String accountId, BigDecimal amount) {
        // TODO: 단일 문서 원자적 업데이트 구현
        // Step 1: Query 객체 생성 (accountId로 검색)
        // Step 2: Update 객체 생성 (balance를 amount만큼 감소)
        // Step 3: mongoTemplate.updateFirst() 호출

        throw new UnsupportedOperationException("atomicUpdateBalance() 메서드를 구현하세요");
    }

    /**
     * TODO 2: Transfer money between accounts
     *
     * 요구사항:
     * - fromAccountId에서 toAccountId로 amount를 이체합니다
     * - 출금 계좌 잔액이 부족하면 예외를 발생시킵니다
     * - 출금 계좌 잔액을 감소시키고 입금 계좌 잔액을 증가시킵니다
     *
     * 힌트:
     * 1. 출금 계좌 조회: accountRepository.findById(fromAccountId)
     * 2. 잔액 확인: if (account.getBalance().compareTo(amount) < 0) throw exception
     * 3. 출금 처리: mongoTemplate.updateFirst() with inc(-amount)
     * 4. 입금 처리: mongoTemplate.updateFirst() with inc(+amount)
     *
     * 참고:
     * - Embedded MongoDB는 트랜잭션을 지원하지 않으므로 로직만 구현
     * - 실제 운영 환경에서는 @Transactional 어노테이션 사용
     *
     * @param fromAccountId 출금 계좌 ID
     * @param toAccountId 입금 계좌 ID
     * @param amount 이체 금액
     * @throws IllegalArgumentException 잔액이 부족할 경우
     */
    public void transferMoney(String fromAccountId, String toAccountId, BigDecimal amount) {
        // TODO: 계좌 이체 구현
        // Step 1: 출금 계좌 조회
        // Step 2: 잔액 확인 (부족하면 예외 발생)
        // Step 3: 출금 계좌 잔액 감소
        // Step 4: 입금 계좌 잔액 증가

        throw new UnsupportedOperationException("transferMoney() 메서드를 구현하세요");
    }

    /**
     * TODO 3: Save with Write Concern
     *
     * 요구사항:
     * - Account 객체를 저장합니다
     * - MongoTemplate의 기본 Write Concern을 사용합니다
     *
     * 힌트:
     * 1. mongoTemplate.save(account) 호출
     * 2. 또는 accountRepository.save(account) 사용
     *
     * 참고:
     * - Write Concern은 MongoTemplate 설정에서 글로벌하게 지정됩니다
     * - Embedded MongoDB에서는 Write Concern 차이가 명확하지 않습니다
     * - 실제 Replica Set 환경에서는 WriteConcern.MAJORITY 등을 사용할 수 있습니다
     *
     * @param account 저장할 계좌 객체
     */
    public void saveWithWriteConcern(Account account) {
        // TODO: Write Concern을 사용하여 저장
        // Step 1: mongoTemplate.save() 또는 accountRepository.save() 호출

        throw new UnsupportedOperationException("saveWithWriteConcern() 메서드를 구현하세요");
    }

    // ===== 참고 자료 =====
    //
    // MongoTemplate Update 연산자:
    // - Update.inc("field", value): 숫자 필드 증감
    // - Update.set("field", value): 필드 값 설정
    // - Update.push("field", value): 배열에 항목 추가
    // - Update.pull("field", value): 배열에서 항목 제거
    //
    // BigDecimal 비교:
    // - compareTo(other) < 0: 현재 값이 작음
    // - compareTo(other) == 0: 같음
    // - compareTo(other) > 0: 현재 값이 큼
    //
    // 예외 처리:
    // - throw new IllegalArgumentException("메시지");
}
