// ============================================
// 챕터 01 - 솔루션 1: MongoDB 환경 확인
// ============================================
//
// 이 솔루션은 MongoDB 환경을 확인하는 기본 명령어들을 보여줍니다.
// 배우는 내용:
// - MongoDB 버전 확인 방법
// - 데이터베이스 목록 조회
// - 특정 데이터베이스 선택
// - 컬렉션 목록 확인
// - 연결 정보 확인
// ============================================

// 1. MongoDB 버전 확인
print("========== MongoDB 버전 확인 ==========");
print("버전:", db.version());

// 또는 더 상세한 정보를 원하면:
const serverStatus = db.adminCommand("serverStatus");
print("상세 버전 정보:", serverStatus.version);


// 2. 모든 데이터베이스 목록 확인
print("\n========== 모든 데이터베이스 나열 ==========");
show dbs;

// JavaScript로 프로그래매틱하게 조회:
const databases = db.adminCommand("listDatabases").databases;
print("데이터베이스 개수:", databases.length);
databases.forEach(db => {
    print(`- ${db.name} (크기: ${db.sizeOnDisk} bytes)`);
});


// 3. test 데이터베이스 선택
print("\n========== 'test' 데이터베이스 선택 ==========");
use test;
print("현재 데이터베이스:", db.getName());


// 4. test 데이터베이스의 컬렉션 목록 확인
print("\n========== test DB의 컬렉션 목록 ==========");
show collections;

// JavaScript로 프로그래매틱하게 조회:
const collections = db.getCollectionNames();
if (collections.length === 0) {
    print("test DB에는 현재 컬렉션이 없습니다.");
} else {
    print("컬렉션 목록:");
    collections.forEach(col => {
        const count = db[col].countDocuments();
        print(`- ${col} (문서 개수: ${count}개)`);
    });
}


// 5. 현재 연결 정보 확인
print("\n========== 현재 연결 정보 ==========");
const mongo = db.getMongo();
print("연결 정보:", mongo);
print("호스트:", mongo.getServerStatus().host);
print("포트: 27017 (기본값)");


// 6. (심화) 서버 상태 정보
print("\n========== 서버 상태 (일부) ==========");
const status = db.serverStatus();
print("운영 시간 (초):", status.uptime);
print("현재 연결 수:", status.connections.current);
print("누적 연결 수:", status.connections.totalCreated);


// ============================================
// 📝 요약 및 주요 명령어
// ============================================
/*
주요 명령어:

1. 버전 확인
   - db.version()              // 버전 문자열 반환
   - db.adminCommand("serverStatus").version  // 상세 버전 정보

2. 데이터베이스 관련
   - show dbs                  // 모든 DB 나열
   - use <database>            // DB 선택/생성
   - db.getName()              // 현재 DB 이름
   - db.adminCommand("listDatabases")  // DB 상세 정보

3. 컬렉션 관련
   - show collections          // 현재 DB의 컬렉션 나열
   - db.getCollectionNames()   // JS로 컬렉션 목록 조회
   - db.<collection>.countDocuments()  // 컬렉션의 문서 개수

4. 연결 정보
   - db.getMongo()             // 현재 연결 객체
   - db.serverStatus()         // 서버 상태 정보

5. 도움말
   - help                      // 일반 도움말
   - db.help()                 // 데이터베이스 도움말
   - db.<collection>.help()    // 컬렉션 도움말
*/

print("\n=== 환경 확인 완료 ===");
