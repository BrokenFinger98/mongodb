// ============================================
// 챕터 02 - 문제 2: 중첩 Document 설계 (사용자 프로필)
// ============================================
//
// 📋 문제 설명:
//   사용자 프로필 Document를 설계합니다.
//   이름, 나이, 주소(중첩), 취미(배열), 연락처(중첩 배열) 등을 포함합니다.
//   RDB의 정규화된 구조를 MongoDB의 비정규화된 구조로 변환하는 연습입니다.
//
// 🎯 조건:
//   - 데이터베이스: 'learning'
//   - 컬렉션: 'users'
//   - 문서 구조:
//     * name (String): 이름
//     * age (Int): 나이
//     * email (String): 이메일
//     * address (Embedded Document): 주소
//       - city (String): 도시
//       - district (String): 구/군
//       - street (String): 거리
//       - zipcode (String): 우편번호
//       - coordinates (Embedded Document): 좌표
//         * lat (Double): 위도
//         * lng (Double): 경도
//     * hobbies (Array): 취미 목록
//     * contacts (Array of Embedded Documents): 연락처
//       - type (String): 연락처 유형 (mobile, email, work 등)
//       - value (String): 연락처 값
//       - primary (Boolean): 주 연락처 여부
//     * joinedAt (Date): 가입일
//     * active (Boolean): 활성 여부
//
// ✅ 예상 결과:
//   - 사용자 프로필이 하나의 Document로 저장됨
//   - 주소, 취미, 연락처가 중첩 구조로 포함됨
//   - 조회 시 모든 관련 정보가 한 번에 조회됨
// ============================================

// 1. 'learning' 데이터베이스 선택
// TODO: use 명령어로 learning DB 선택


// 2. 사용자 프로필 Document 설계 및 삽입
// TODO: db.users.insertOne()을 사용하여 다음 구조의 문서 삽입:
//   {
//     name: "홍길동",
//     age: 30,
//     email: "hong@example.com",
//     address: {
//       city: "서울",
//       district: "강남구",
//       street: "테헤란로 123",
//       zipcode: "06000",
//       coordinates: {
//         lat: 37.4979,
//         lng: 127.0276
//       }
//     },
//     hobbies: ["독서", "영화감상", "등산", "요리"],
//     contacts: [
//       { type: "mobile", value: "010-1234-5678", primary: true },
//       { type: "email", value: "hong@example.com", primary: false },
//       { type: "work", value: "02-1234-5678", primary: false }
//     ],
//     joinedAt: new Date("2024-01-15"),
//     active: true
//   }


// 3. 삽입된 문서 확인
// TODO: find().pretty()로 저장된 사용자 정보 확인


// 4. 중첩된 주소 필드 조회 (dot notation)
// TODO: "address.city"가 "서울"인 사용자 찾기
//       db.users.find({ "address.city": "서울" })


// 5. 배열 내 특정 요소 조회
// TODO: hobbies에 "독서"를 포함하는 사용자 찾기
//       db.users.find({ hobbies: "독서" })


// 6. 중첩 배열의 특정 필드 조회
// TODO: primary가 true인 연락처를 가진 사용자 찾기
//       db.users.find({ "contacts.primary": true })


// 7. (심화) 여러 사용자 삽입
// TODO: insertMany()를 사용하여 3명 이상의 사용자 삽입:
//       - 사용자 2: 김철수 (부산 거주)
//       - 사용자 3: 이영희 (대구 거주)
//       각 사용자는 다른 주소, 취미, 연락처를 가져야 함


// ============================================
// 💡 힌트 (막히면 아래를 확인하세요)
// ============================================
//
// 👉 힌트 1:
//   중첩 Document는 일반 JavaScript 객체 {} 형태입니다.
//   깊이 제한이 없으므로 3단계 이상도 가능합니다.
//   이 예제에서는 address > coordinates (2단계)입니다.
//
// 👉 힌트 2:
//   Dot notation은 중첩된 필드에 접근할 때 사용합니다.
//   "address.city"는 address 객체의 city 필드를 의미합니다.
//   "address.coordinates.lat"처럼 더 깊이 들어갈 수도 있습니다.
//
// 👉 힌트 3:
//   배열의 특정 요소에 접근하려면:
//   배열에 문자열이 포함되는지 확인: { hobbies: "독서" }
//   배열의 객체 필드 확인: { "contacts.primary": true }
//   크기 확인: { hobbies: { $size: 4 } }
//
// 👉 힌트 4:
//   Array of Embedded Documents는 배열 내 각 요소가 객체입니다.
//   [ { type: "...", value: "..." }, ... ] 형태입니다.
//
// 👉 힌트 5:
//   여러 사용자를 삽입할 때는 insertMany() 사용:
//   db.users.insertMany([
//       { user1 data },
//       { user2 data },
//       { user3 data }
//   ])
//
// 👉 힌트 6:
//   이것은 RDB 설계와의 주요 차이점입니다.
//   RDB: users 테이블 + addresses 테이블 (FK) + hobbies 테이블 (M2M)
//   MongoDB: 모든 정보가 하나의 Document에 포함됨
//
// 🔑 정답은 solutions/02-nested-document.js를 참고하세요
// ============================================
