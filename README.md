# MongoDB Learning Project

Spring Boot 3.2 + MongoDB 7.0 학습 프로젝트

## 학습 목표

1. **MongoDB 기본 문법과 이론** - mongosh를 통한 CRUD, 쿼리, Aggregation 숙달
2. **Spring Data MongoDB 실무** - Repository, MongoTemplate 활용한 애플리케이션 개발
3. **운영 지식** - Replica Set, 샤딩, 모니터링 이해

## Prerequisites

- Java 17+
- Docker & Docker Compose
- Gradle (wrapper included)
- mongosh (MongoDB Shell)

## Quick Start

### 1. MongoDB 실행

```bash
# Single Instance
cd docker && docker-compose up -d

# 접속 확인
docker exec -it mongodb-learning mongosh -u admin -p admin123 --authenticationDatabase admin
```

### 2. Spring Boot 실행

```bash
./gradlew bootRun
```

### 3. 테스트 실행

```bash
./gradlew test
```

## 학습 로드맵

```mermaid
flowchart TB
    subgraph Foundation["기초"]
        C01[01. MongoDB 소개]
        C02[02. Document Model]
    end

    subgraph Core["핵심 기능"]
        C03[03. CRUD]
        C04[04. Query Operators]
        C05[05. 인덱스]
        C06[06. Aggregation]
    end

    subgraph Design["설계"]
        C07[07. 스키마 설계]
    end

    subgraph SpringData["Spring 통합"]
        C08[08. Spring Data 심화]
        C09[09. 트랜잭션]
    end

    subgraph Operations["운영"]
        C10[10. Replica Set]
        C11[11. 샤딩]
        C12[12. 모니터링]
    end

    C01 --> C02 --> C03
    C03 --> C04 --> C06
    C03 --> C05 --> C06
    C06 --> C07 --> C08 --> C09
    C09 --> C10 --> C11 --> C12
```

## 챕터 목록

| 챕터 | 토픽 | 복잡도 | 실습 유형 |
|------|------|--------|----------|
| [01](chapters/01-introduction/README.md) | MongoDB 소개 및 환경 설정 | ⭐ | Shell |
| [02](chapters/02-document-model/README.md) | Document Model과 BSON | ⭐ | Shell |
| [03](chapters/03-crud/README.md) | CRUD Operations | ⭐ | Shell + Spring |
| [04](chapters/04-query-operators/README.md) | Query Operators & Projection | ⭐⭐ | Shell |
| [05](chapters/05-indexes/README.md) | 인덱스 | ⭐⭐ | Shell + Spring |
| [06](chapters/06-aggregation/README.md) | Aggregation Framework | ⭐⭐⭐ | Shell + Spring |
| [07](chapters/07-schema-design/README.md) | 스키마 설계 패턴 | ⭐⭐⭐ | Shell + Spring |
| [08](chapters/08-spring-data/README.md) | Spring Data MongoDB 심화 | ⭐⭐ | Spring |
| [09](chapters/09-transactions/README.md) | 트랜잭션과 Write Concern | ⭐⭐ | Shell + Spring |
| [10](chapters/10-replica-set/README.md) | Replica Set 구성 및 운영 | ⭐⭐⭐ | Shell + Docker |
| [11](chapters/11-sharding/README.md) | 샤딩 기초 | ⭐⭐⭐ | Shell + Docker |
| [12](chapters/12-monitoring/README.md) | 모니터링과 성능 튜닝 | ⭐⭐⭐ | Shell + Spring |

## 프로젝트 구조

```
mongodb-learning/
├── curriculum.md                    # 전체 커리큘럼
├── chapters/                        # 챕터별 학습 자료 (12개)
│   └── 03-crud/                     # (예시: Chapter 03)
│       ├── README.md                # 개념 설명
│       ├── examples/mongosh/        # 예시 코드 (참고용)
│       ├── problems/mongosh/        # 문제 (직접 풀기, TODO + 힌트)
│       └── solutions/mongosh/       # 정답
├── docker/                          # Docker 설정
│   ├── docker-compose.yml           # Single instance
│   ├── docker-compose.replica.yml   # Replica Set (3 nodes)
│   └── docker-compose.sharding.yml  # Sharded cluster
└── src/
    ├── main/java/.../
    │   ├── document/                # MongoDB Document 클래스 (참고용)
    │   ├── repository/              # Spring Data Repository (참고용)
    │   ├── service/                 # 비즈니스 로직 (참고용)
    │   └── practice/                # TDD 실습
    │       └── chapter03/           # (예시: Chapter 03)
    │           ├── CrudPractice.java      # skeleton (직접 구현)
    │           └── CrudSolution.java      # 정답
    └── test/java/.../practice/
        └── chapter03/
            └── CrudPracticeTest.java      # TDD 테스트 (통과시켜야 함)
```

## 학습 흐름

각 챕터는 다음 순서로 학습합니다:

1. **개념 학습**: `chapters/XX/README.md`에서 이론과 개념 숙지
2. **예시 참고**: `chapters/XX/examples/mongosh/`에서 작동하는 코드 확인
3. **문제 풀이**: `chapters/XX/problems/mongosh/`에서 mongosh 문제 직접 풀기 (TODO + 힌트 제공)
4. **정답 확인**: `chapters/XX/solutions/mongosh/`에서 해설과 함께 정답 확인
5. **Spring TDD 실습**: `src/.../practice/chapterXX/`에서 테스트를 통과시키며 Spring 코드 작성

## 학습 경로 안내

| 경로 | 설명 | 대상 | 챕터 |
|------|------|------|------|
| **빠른 시작** | Spring Data 중심 | 백엔드 개발자 | 01 → 02 → 03 → 08 |
| **Shell 마스터** | mongosh 숙달 | DBA, 데이터 엔지니어 | 01 → 02 → 03 → 04 → 05 → 06 |
| **전체 과정** | Full Coverage | 모든 학습자 | 01 → ... → 12 순차 진행 |

## Connection URIs

| 환경 | URI |
|------|-----|
| Single | `mongodb://admin:admin123@localhost:27017/learning?authSource=admin` |
| Replica Set | `mongodb://admin:admin123@localhost:27017,localhost:27018,localhost:27019/learning?authSource=admin&replicaSet=rs0` |
| Sharded | `mongodb://localhost:27017` |

## mongosh 실습 방법

### Docker 컨테이너 내에서 실행

```bash
# MongoDB 컨테이너 접속
docker exec -it mongodb-learning mongosh -u admin -p admin123 --authenticationDatabase admin

# 학습용 데이터베이스 선택
use learning

# 챕터별 예시 코드 실행 (컨테이너 내부)
# 예: Chapter 03 CRUD 예시
load('/workspace/chapters/03-crud/examples/mongosh/01-insert.js')

# 또는 로컬에서 직접 복사 & 붙여넣기
```

### 로컬에서 스크립트 파일 확인

```bash
# 예시 코드 확인
cat chapters/03-crud/examples/mongosh/01-insert.js

# 문제 확인
cat chapters/03-crud/problems/mongosh/01-insert-problem.js

# 정답 확인
cat chapters/03-crud/solutions/mongosh/01-insert-solution.js
```

## Technologies

- Java 17
- Spring Boot 3.2.5
- Spring Data MongoDB
- MongoDB 7.0
- Lombok
- Embedded MongoDB (테스트용)
- Docker & Docker Compose

## References

- [MongoDB Manual](https://www.mongodb.com/docs/manual/)
- [Spring Data MongoDB Reference](https://docs.spring.io/spring-data/mongodb/reference/)
- [MongoDB University (무료 강의)](https://learn.mongodb.com/)
