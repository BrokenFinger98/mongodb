package com.example.mongolearning.practice.chapter09;

import com.example.mongolearning.document.Account;
import com.example.mongolearning.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * Chapter 09: 트랜잭션과 Write Concern - 정답
 *
 * 학습 포인트:
 * 1. MongoDB에서 단일 문서 연산은 기본적으로 원자적임
 * 2. 유연한 업데이트 연산을 위해 MongoTemplate 사용
 * 3. 업데이트 수행 전 비즈니스 로직(잔액) 확인
 * 4. Embedded MongoDB는 다중 문서 트랜잭션을 지원하지 않음
 * 5. 운영 환경에서는 다중 문서 연산에 @Transactional 사용
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TransactionSolution {

    private final MongoTemplate mongoTemplate;
    private final AccountRepository accountRepository;

    /**
     * Solution 1: 원자적 단일 문서 업데이트
     *
     * 핵심 개념: 단일 문서 원자성
     * - MongoDB는 단일 문서에 대한 연산의 원자성을 보장함
     * - 단일 문서 업데이트에는 트랜잭션이 필요없음
     * - 모든 필드 업데이트가 함께 발생하거나 전혀 발생하지 않음
     */
    public void atomicUpdateBalance(String accountId, BigDecimal amount) {
        log.info("계좌의 잔액을 원자적으로 업데이트 중: {}, 금액: {}", accountId, amount);

        // ID로 계좌를 찾는 쿼리 생성
        Query query = new Query(Criteria.where("_id").is(accountId));

        // 잔액을 감소시키는 업데이트 연산 생성
        Update update = new Update()
                .inc("balance", amount.negate());  // 잔액을 감소시키기 위해 음수로 변환

        // 원자적 업데이트 실행
        mongoTemplate.updateFirst(query, update, Account.class);

        log.info("잔액이 성공적으로 업데이트되었습니다");

        /*
         * 왜 원자적인가?
         * - MongoDB는 단일 updateFirst() 호출의 모든 업데이트가
         *   전부 성공하거나 전부 실패하도록 보장함
         * - 일부 필드만 업데이트되는 중간 상태가 없음
         * - 같은 문서에 대한 다른 연산과의 경쟁 조건이 없음
         */
    }

    /**
     * Solution 2: 계좌 간 송금
     *
     * 핵심 개념: 업데이트 전 비즈니스 로직 검증
     * - 송금 수행 전 잔액 확인
     * - 잔액이 부족하면 예외 발생
     * - Replica Set이 있는 운영 환경에서는 @Transactional 사용
     */
    public void transferMoney(String fromAccountId, String toAccountId, BigDecimal amount) {
        log.info("{}에서 {}로 {} 송금 중", fromAccountId, toAccountId, amount);

        // Step 1: 출금 계좌 찾기 및 검증
        Account fromAccount = accountRepository.findById(fromAccountId)
                .orElseThrow(() -> new IllegalArgumentException("출금 계좌를 찾을 수 없습니다: " + fromAccountId));

        // Step 2: 잔액 확인
        if (fromAccount.getBalance().compareTo(amount) < 0) {
            throw new IllegalArgumentException(
                    String.format("잔액이 부족합니다. 현재: %s, 요청: %s",
                            fromAccount.getBalance(), amount)
            );
        }

        // Step 3: 입금 계좌 존재 확인
        if (!accountRepository.existsById(toAccountId)) {
            throw new IllegalArgumentException("입금 계좌를 찾을 수 없습니다: " + toAccountId);
        }

        // Step 4: 출금 계좌 잔액 감소
        Query fromQuery = new Query(Criteria.where("_id").is(fromAccountId));
        Update fromUpdate = new Update().inc("balance", amount.negate());
        mongoTemplate.updateFirst(fromQuery, fromUpdate, Account.class);

        // Step 5: 입금 계좌 잔액 증가
        Query toQuery = new Query(Criteria.where("_id").is(toAccountId));
        Update toUpdate = new Update().inc("balance", amount);
        mongoTemplate.updateFirst(toQuery, toUpdate, Account.class);

        log.info("송금이 성공적으로 완료되었습니다");

        /*
         * 참고: Replica Set이 있는 운영 환경에서
         * =====================================
         * @Transactional
         * public void transferMoney(String from, String to, BigDecimal amount) {
         *     // 여기에 동일한 로직
         *     // Spring이 자동으로:
         *     // - 트랜잭션 시작
         *     // - 성공 시 커밋
         *     // - 예외 시 롤백
         * }
         *
         * Embedded MongoDB의 제한사항:
         * - 다중 문서 트랜잭션을 지원하지 않음
         * - 각 업데이트는 원자적이지만 두 업데이트가 하나의 트랜잭션에 있지 않음
         * - 테스트 환경에서는 로직만 검증
         */
    }

    /**
     * Solution 3: Write Concern과 함께 저장
     *
     * 핵심 개념: Write Concern은 내구성을 제어
     * - w: 쓰기를 확인할 노드 수
     * - j: 저널 커밋을 기다릴지 여부
     * - Embedded MongoDB에서는 Write Concern의 효과가 제한적
     */
    public void saveWithWriteConcern(Account account) {
        log.info("Write Concern과 함께 계좌 저장 중: {}", account.getAccountId());

        // MongoTemplate의 기본 Write Concern 사용 (전역 설정)
        mongoTemplate.save(account);

        log.info("계좌가 성공적으로 저장되었습니다");

        /*
         * Write Concern 레벨:
         * ====================
         * 1. w: 0 (확인 없음)
         *    - 가장 빠르지만 확인이 없음
         *    - 로그와 같은 중요하지 않은 데이터에 사용
         *
         * 2. w: 1 (Primary 확인, 기본값)
         *    - 성능과 안전성의 균형
         *    - 일반 데이터에 사용
         *
         * 3. w: "majority" (다수 확인)
         *    - 가장 안전, 다수 노드로의 복제를 기다림
         *    - 금융 거래와 같은 중요한 데이터에 사용
         *
         * 설정 예시 (MongoConfig에서):
         * =======================================
         * @Bean
         * public MongoTemplate mongoTemplate(MongoDatabaseFactory dbFactory) {
         *     MongoTemplate template = new MongoTemplate(dbFactory);
         *     template.setWriteConcern(WriteConcern.MAJORITY);
         *     return template;
         * }
         *
         * 연산별 Write Concern:
         * ===========================
         * 운영 환경에서는 다른 연산에 대해
         * 다른 Write Concern을 원할 수 있음:
         *
         * // 중요한 데이터의 경우
         * mongoTemplate.setWriteConcern(WriteConcern.MAJORITY.withJournal(true));
         * mongoTemplate.save(financialTransaction);
         *
         * // 로그의 경우
         * mongoTemplate.setWriteConcern(WriteConcern.W1);
         * mongoTemplate.save(logEntry);
         */
    }

    // ===== 추가 예제 =====

    /**
     * 예제: 여러 필드의 원자적 업데이트
     */
    public void atomicUpdateMultipleFields(String accountId, BigDecimal amount, String note) {
        Query query = new Query(Criteria.where("_id").is(accountId));

        Update update = new Update()
                .inc("balance", amount.negate())           // 잔액 감소
                .set("lastUpdated", System.currentTimeMillis())  // 타임스탬프 설정
                .push("notes", note);                      // 배열에 메모 추가

        mongoTemplate.updateFirst(query, update, Account.class);

        // 세 가지 연산 모두 원자적 - 모두 성공하거나 모두 실패
    }

    /**
     * 예제: 조건부 업데이트 (낙관적 잠금 패턴)
     */
    public boolean conditionalUpdate(String accountId, BigDecimal expectedBalance, BigDecimal newBalance) {
        Query query = new Query(
                Criteria.where("_id").is(accountId)
                        .and("balance").is(expectedBalance)  // 잔액이 일치할 때만 업데이트
        );

        Update update = new Update().set("balance", newBalance);

        var result = mongoTemplate.updateFirst(query, update, Account.class);

        // 업데이트가 성공하면(잔액이 일치함) true 반환
        return result.getModifiedCount() > 0;
    }

    /**
     * 예제: 재시도 로직이 있는 트랜잭션 (운영 환경용)
     *
     * 참고: 이 예제는 패턴을 보여주지만 Embedded MongoDB에서는 작동하지 않음
     */
    /*
    @Transactional
    public void transferWithRetry(String from, String to, BigDecimal amount) {
        int maxRetries = 3;
        int attempt = 0;

        while (attempt < maxRetries) {
            try {
                transferMoney(from, to, amount);
                return; // 성공

            } catch (MongoException e) {
                if (e.hasErrorLabel(MongoException.TRANSIENT_TRANSACTION_ERROR_LABEL)) {
                    attempt++;
                    if (attempt >= maxRetries) {
                        throw new RuntimeException("트랜잭션이 " + maxRetries + "번 재시도 후 실패했습니다", e);
                    }
                    // 재시도 전 대기
                    Thread.sleep(100 * attempt);
                } else {
                    throw e; // 일시적이지 않은 오류
                }
            }
        }
    }
    */
}
