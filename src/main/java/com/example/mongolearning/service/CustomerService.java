package com.example.mongolearning.service;

import com.example.mongolearning.document.Customer;
import com.example.mongolearning.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * 고객 서비스
 *
 * 학습 내용:
 * - 기본 CRUD 연산
 * - 유효성 검증 로직
 * - 임베디드 문서 업데이트
 * - 부분 업데이트를 위한 MongoTemplate 사용
 */
@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * 새로운 고객 생성
     * 생성 전 이메일 중복 검증
     */
    public Customer createCustomer(Customer customer) {
        if (customerRepository.existsByEmail(customer.getEmail())) {
            throw new IllegalArgumentException("Email already exists: " + customer.getEmail());
        }

        customer.setCreatedAt(LocalDateTime.now());
        return customerRepository.save(customer);
    }

    /**
     * ID로 고객 조회
     */
    public Optional<Customer> findById(String id) {
        return customerRepository.findById(id);
    }

    /**
     * 이메일로 고객 조회
     */
    public Optional<Customer> findByEmail(String email) {
        return customerRepository.findByEmail(email);
    }

    /**
     * 이름으로 고객 조회
     */
    public Optional<Customer> findByName(String name) {
        return customerRepository.findByName(name);
    }

    /**
     * 모든 고객 조회
     */
    public List<Customer> findAllCustomers() {
        return customerRepository.findAll();
    }

    /**
     * 고객 정보 업데이트 (전체 업데이트)
     */
    public Customer updateCustomer(String customerId, Customer customer) {
        Optional<Customer> existing = customerRepository.findById(customerId);
        if (existing.isEmpty()) {
            throw new IllegalArgumentException("Customer not found: " + customerId);
        }

        // 이메일 변경 시 새 이메일 중복 확인
        if (!existing.get().getEmail().equals(customer.getEmail())) {
            if (customerRepository.existsByEmail(customer.getEmail())) {
                throw new IllegalArgumentException("Email already exists: " + customer.getEmail());
            }
        }

        customer.setId(customerId);
        customer.setCreatedAt(existing.get().getCreatedAt());
        return customerRepository.save(customer);
    }

    /**
     * 고객 이메일 업데이트
     * MongoTemplate을 사용한 부분 업데이트 예제
     */
    public boolean updateEmail(String customerId, String newEmail) {
        if (customerRepository.existsByEmail(newEmail)) {
            throw new IllegalArgumentException("Email already exists: " + newEmail);
        }

        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("email", newEmail);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 고객 전화번호 업데이트
     */
    public boolean updatePhone(String customerId, String newPhone) {
        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("phone", newPhone);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 고객 주소 업데이트
     * 임베디드 문서 업데이트 예제
     */
    public boolean updateAddress(String customerId, Customer.Address newAddress) {
        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("address", newAddress);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 특정 주소 필드 업데이트
     * 임베디드 문서의 중첩 필드 업데이트 예제
     */
    public boolean updateAddressCity(String customerId, String newCity) {
        Query query = new Query(Criteria.where("_id").is(customerId));
        Update update = new Update().set("address.city", newCity);

        var result = mongoTemplate.updateFirst(query, update, Customer.class);
        return result.getModifiedCount() > 0;
    }

    /**
     * 고객 삭제
     */
    public void deleteCustomer(String customerId) {
        customerRepository.deleteById(customerId);
    }

    /**
     * ID로 고객 존재 여부 확인
     */
    public boolean existsById(String customerId) {
        return customerRepository.existsById(customerId);
    }

    /**
     * 이메일 존재 여부 확인
     */
    public boolean existsByEmail(String email) {
        return customerRepository.existsByEmail(email);
    }

    /**
     * 도시별 고객 검색
     * 임베디드 문서 필드 쿼리 예제
     */
    public List<Customer> findByCity(String city) {
        Query query = new Query(Criteria.where("address.city").is(city));
        return mongoTemplate.find(query, Customer.class);
    }

    /**
     * 주(state)별 고객 검색
     */
    public List<Customer> findByState(String state) {
        Query query = new Query(Criteria.where("address.state").is(state));
        return mongoTemplate.find(query, Customer.class);
    }

    /**
     * 이름 패턴으로 고객 검색 (대소문자 무시)
     */
    public List<Customer> searchByName(String namePattern) {
        Query query = new Query(Criteria.where("name").regex(namePattern, "i"));
        return mongoTemplate.find(query, Customer.class);
    }
}
