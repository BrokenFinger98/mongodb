/**
 * serverStatus() - MongoDB 서버 메트릭 분석
 *
 * serverStatus 명령은 다음을 포함한 포괄적인 서버 메트릭 세트를 반환합니다:
 * - 연결 통계
 * - 작업 카운터
 * - 메모리 사용량
 * - 네트워크 트래픽
 * - WiredTiger 스토리지 엔진 메트릭
 * - 복제 상태 (해당되는 경우)
 *
 * 학습 목표:
 * - 주요 서버 메트릭 이해
 * - 연결 풀 사용량 모니터링
 * - 작업 속도(TPS) 추적
 * - 메모리 및 캐시 활용도 분석
 */

// 테스트 데이터베이스 사용
use("monitoring_demo");


// =============================================================================
// 예제 1: 전체 서버 상태 가져오기
// =============================================================================
print("=== 예제 1: 전체 서버 상태 ===\n");

print("서버 상태 가져오는 중...");
const fullStatus = db.serverStatus();

print("\n서버 정보:");
print("- 호스트:", fullStatus.host);
print("- 버전:", fullStatus.version);
print("- 프로세스:", fullStatus.process);
print("- 가동 시간:", fullStatus.uptime, "초");
print("- 가동 시간 (일):", (fullStatus.uptime / 86400).toFixed(2));
print("");


// =============================================================================
// 예제 2: 연결 통계
// =============================================================================
print("\n=== 예제 2: 연결 통계 ===\n");

const connections = fullStatus.connections;

print("연결 풀 상태:");
print("- 현재 연결:", connections.current);
print("- 사용 가능한 연결:", connections.available);
print("- 총 생성된 연결 (전체 기간):", connections.totalCreated);
print("");

// 연결 사용률 계산
const totalCapacity = connections.current + connections.available;
const usagePercent = (connections.current / totalCapacity * 100).toFixed(2);

print("연결 풀 분석:");
print(`- 총 용량: ${totalCapacity}`);
print(`- 사용률: ${usagePercent}%`);

if (usagePercent > 80) {
    print("  ⚠️  경고: 연결 풀 사용률이 높습니다 (>80%)");
    print("  maxPoolSize를 늘리거나 연결 누수를 조사하세요");
} else if (usagePercent > 50) {
    print("  ⚡ 주의: 중간 수준의 연결 풀 사용률 (50-80%)");
    print("  피크 시간대에 모니터링하세요");
} else {
    print("  ✅ 연결 풀 사용률이 정상입니다 (<50%)");
}
print("");


// =============================================================================
// 예제 3: 작업 카운터 (TPS)
// =============================================================================
print("\n=== 예제 3: 작업 카운터 ===\n");

const opcounters = fullStatus.opcounters;

print("작업 카운터 (전체 기간):");
print("- insert:", opcounters.insert.toLocaleString());
print("- query:", opcounters.query.toLocaleString());
print("- update:", opcounters.update.toLocaleString());
print("- delete:", opcounters.delete.toLocaleString());
print("- getmore:", opcounters.getmore.toLocaleString());
print("- command:", opcounters.command.toLocaleString());
print("");

print("TPS (초당 트랜잭션 수) 계산 방법:");
print("1. 현재 opcounters 기록");
print("2. 10초 대기");
print("3. opcounters 다시 기록");
print("4. 차이 / 10 계산");
print("");

// TPS 계산 시연
print("TPS 계산 중 (10초 샘플)...");
const before = db.serverStatus().opcounters;
const beforeTime = new Date();

// 일부 작업 생성
for (let i = 0; i < 100; i++) {
    db.orders.find({ status: "completed" }).limit(1).toArray();
}

sleep(10000);  // 10초 대기

const after = db.serverStatus().opcounters;
const afterTime = new Date();
const elapsedSeconds = (afterTime - beforeTime) / 1000;

print("\nTPS 계산 결과:");
print(`- Query TPS: ${((after.query - before.query) / elapsedSeconds).toFixed(2)}`);
print(`- Insert TPS: ${((after.insert - before.insert) / elapsedSeconds).toFixed(2)}`);
print(`- Update TPS: ${((after.update - before.update) / elapsedSeconds).toFixed(2)}`);
print(`- Delete TPS: ${((after.delete - before.delete) / elapsedSeconds).toFixed(2)}`);
print(`- Command TPS: ${((after.command - before.command) / elapsedSeconds).toFixed(2)}`);
print("");


// =============================================================================
// 예제 4: 메모리 통계
// =============================================================================
print("\n=== 예제 4: 메모리 통계 ===\n");

const mem = fullStatus.mem;

print("메모리 사용량:");
print("- 비트:", mem.bits, "bit");
print("- 상주 메모리:", mem.resident, "MB");
print("- 가상 메모리:", mem.virtual, "MB");
print("");

if (mem.resident > 8192) {  // 8GB
    print("⚠️  높은 메모리 사용량 감지");
    print("고려 사항:");
    print("  - 인덱스 크기 검토");
    print("  - 메모리 누수 확인");
    print("  - 수직 확장 (더 많은 RAM)");
} else {
    print("✅ 메모리 사용량이 정상 범위 내에 있습니다");
}
print("");


// =============================================================================
// 예제 5: WiredTiger 캐시 통계
// =============================================================================
print("\n=== 예제 5: WiredTiger 캐시 통계 ===\n");

const wtCache = fullStatus.wiredTiger?.cache;

if (wtCache) {
    const bytesInCache = wtCache["bytes currently in the cache"];
    const maxBytes = wtCache["maximum bytes configured"];
    const cacheUsagePercent = (bytesInCache / maxBytes * 100).toFixed(2);

    print("WiredTiger 캐시:");
    print(`- 현재 크기: ${(bytesInCache / 1024 / 1024).toFixed(2)} MB`);
    print(`- 최대 크기: ${(maxBytes / 1024 / 1024).toFixed(2)} MB`);
    print(`- 사용률: ${cacheUsagePercent}%`);
    print("");

    // 캐시 활동
    const pagesRead = wtCache["pages read into cache"];
    const pagesWritten = wtCache["pages written from cache"];
    const evictions = wtCache["pages evicted by application threads"] || 0;

    print("캐시 활동:");
    print(`- 읽은 페이지: ${pagesRead.toLocaleString()}`);
    print(`- 기록된 페이지: ${pagesWritten.toLocaleString()}`);
    print(`- 축출된 페이지: ${evictions.toLocaleString()}`);
    print("");

    if (cacheUsagePercent > 95) {
        print("⚠️  캐시가 거의 꽉 찼습니다 (>95%)");
        print("WiredTiger 캐시 크기 증가 고려:");
        print("  --wiredTigerCacheSizeGB=<크기>");
    } else if (evictions > 1000) {
        print("⚡ 높은 축출 비율 감지");
        print("캐시 압박을 나타낼 수 있습니다");
    } else {
        print("✅ 캐시가 정상 상태입니다");
    }
    print("");
} else {
    print("WiredTiger 캐시 통계를 사용할 수 없습니다\n");
}


// =============================================================================
// 예제 6: 네트워크 통계
// =============================================================================
print("\n=== 예제 6: 네트워크 통계 ===\n");

const network = fullStatus.network;

print("네트워크 트래픽 (전체 기간):");
print(`- 수신 바이트: ${(network.bytesIn / 1024 / 1024).toFixed(2)} MB`);
print(`- 송신 바이트: ${(network.bytesOut / 1024 / 1024).toFixed(2)} MB`);
print(`- 총 요청 수: ${network.numRequests.toLocaleString()}`);
print("");

// 평균 요청 크기 계산
const avgRequestSize = network.bytesIn / network.numRequests;
const avgResponseSize = network.bytesOut / network.numRequests;

print("요청당 평균 트래픽:");
print(`- 수신: ${avgRequestSize.toFixed(2)} bytes`);
print(`- 송신: ${avgResponseSize.toFixed(2)} bytes`);
print("");


// =============================================================================
// 예제 7: 어서트 및 경고
// =============================================================================
print("\n=== 예제 7: 서버 어서트 ===\n");

const asserts = fullStatus.asserts;

print("어서트 카운터 (0에 가까워야 함):");
print("- regular:", asserts.regular);
print("- warning:", asserts.warning);
print("- msg:", asserts.msg);
print("- user:", asserts.user);
print("- rollovers:", asserts.rollovers);
print("");

if (asserts.regular > 0 || asserts.warning > 0) {
    print("⚠️  서버 어서트 감지!");
    print("자세한 내용은 로그 확인: db.adminCommand({ getLog: 'global' })");
} else {
    print("✅ 어서트 감지되지 않음");
}
print("");


// =============================================================================
// 예제 8: 추가 정보 (페이지 폴트)
// =============================================================================
print("\n=== 예제 8: 추가 정보 - 페이지 폴트 ===\n");

const extraInfo = fullStatus.extra_info;

if (extraInfo && extraInfo.page_faults !== undefined) {
    print("페이지 폴트 (전체 기간):", extraInfo.page_faults.toLocaleString());
    print("");
    print("높은 페이지 폴트는 다음을 나타냅니다:");
    print("- 워킹 셋 > 사용 가능한 RAM");
    print("- 빈번한 디스크 I/O");
    print("- 성능 저하");
    print("");
} else {
    print("이 플랫폼에서는 페이지 폴트 정보를 사용할 수 없습니다\n");
}


// =============================================================================
// 예제 9: 사용자 정의 모니터링 함수
// =============================================================================
print("\n=== 예제 9: 사용자 정의 모니터링 함수 ===\n");

function printServerHealth() {
    const status = db.serverStatus();
    const conn = status.connections;
    const ops = status.opcounters;
    const mem = status.mem;

    print("===== 서버 상태 보고서 =====");
    print(`시간: ${new Date().toISOString()}`);
    print("");
    print("연결:");
    print(`  ${conn.current} / ${conn.current + conn.available} (${(conn.current / (conn.current + conn.available) * 100).toFixed(1)}%)`);
    print("");
    print("작업 (총계):");
    print(`  Query: ${ops.query.toLocaleString()}`);
    print(`  Insert: ${ops.insert.toLocaleString()}`);
    print(`  Update: ${ops.update.toLocaleString()}`);
    print("");
    print("메모리:");
    print(`  상주: ${mem.resident} MB`);
    print(`  가상: ${mem.virtual} MB`);
    print("================================");
    print("");
}

print("예제: 지속적인 모니터링 함수");
print("사용법: printServerHealth();\n");

printServerHealth();


// =============================================================================
// 예제 10: 주기적 모니터링 스크립트
// =============================================================================
print("\n=== 예제 10: 주기적 모니터링 (30초) ===\n");

function monitorServer(durationSeconds, intervalSeconds) {
    const iterations = Math.floor(durationSeconds / intervalSeconds);

    print(`${durationSeconds}초 동안 모니터링 (${intervalSeconds}초마다)...\n`);

    for (let i = 0; i < iterations; i++) {
        const status = db.serverStatus();
        const conn = status.connections;
        const ops = status.opcounters;

        print(`[${new Date().toLocaleTimeString()}] 연결: ${conn.current}, 작업: Q=${ops.query} I=${ops.insert} U=${ops.update}`);

        if (i < iterations - 1) {
            sleep(intervalSeconds * 1000);
        }
    }

    print("\n모니터링 완료.\n");
}

print("예제 함수: monitorServer(durationSeconds, intervalSeconds)");
print("사용법: monitorServer(30, 5);  // 30초 동안, 5초마다 모니터링\n");

// 실행하려면 주석 해제
// monitorServer(30, 5);


// =============================================================================
// 예제 11: 스토리지 통계
// =============================================================================
print("\n=== 예제 11: 스토리지 통계 ===\n");

const storageEngine = fullStatus.storageEngine;

if (storageEngine) {
    print("스토리지 엔진:");
    print(`- 이름: ${storageEngine.name}`);
    print("");
}

// 데이터베이스 통계 가져오기
const dbStats = db.stats();

print("데이터베이스 통계:");
print(`- 데이터베이스: ${dbStats.db}`);
print(`- 컬렉션: ${dbStats.collections}`);
print(`- 뷰: ${dbStats.views}`);
print(`- 인덱스: ${dbStats.indexes}`);
print(`- 데이터 크기: ${(dbStats.dataSize / 1024 / 1024).toFixed(2)} MB`);
print(`- 스토리지 크기: ${(dbStats.storageSize / 1024 / 1024).toFixed(2)} MB`);
print(`- 인덱스 크기: ${(dbStats.indexSize / 1024 / 1024).toFixed(2)} MB`);
print(`- 총 크기: ${(dbStats.totalSize / 1024 / 1024).toFixed(2)} MB`);
print("");


// =============================================================================
// 예제 12: 복제 상태 (해당되는 경우)
// =============================================================================
print("\n=== 예제 12: 복제 상태 ===\n");

const repl = fullStatus.repl;

if (repl) {
    print("복제 상태:");
    print(`- 세트 이름: ${repl.setName || "N/A"}`);
    print(`- 마스터 여부: ${repl.ismaster || repl.isWritablePrimary || false}`);
    print(`- 세컨더리 여부: ${repl.secondary || false}`);

    if (repl.hosts) {
        print(`- 호스트: ${repl.hosts.join(", ")}`);
    }
    if (repl.primary) {
        print(`- 프라이머리: ${repl.primary}`);
    }
    print("");
} else {
    print("복제 세트 모드로 실행 중이 아닙니다 (독립 실행 인스턴스)\n");
}


// =============================================================================
// 실습 문제
// =============================================================================
print("\n=== 실습 문제 ===\n");

print("TODO: 모니터링 대시보드 생성하기\n");

print("다음을 표시하는 함수를 만드세요:");
print("1. 색상 코드화된 상태를 포함한 연결 풀 사용량");
print("2. 각 작업 유형에 대한 현재 TPS");
print("3. 메모리 사용 추세");
print("4. 캐시 적중률 (WiredTiger 사용 시)");
print("5. 네트워크 처리량");
print("");

print("예제 골격:");
print(`
function dashboardMonitor() {
    const status = db.serverStatus();

    // 연결 상태
    const conn = status.connections;
    const connUsage = conn.current / (conn.current + conn.available);

    // 색상 코드로 표시
    if (connUsage > 0.8) {
        print("🔴 연결: 높음");
    } else if (connUsage > 0.5) {
        print("🟡 연결: 중간");
    } else {
        print("🟢 연결: 낮음");
    }

    // 더 많은 메트릭 추가...
}
`);
print("");


// =============================================================================
// 모범 사례
// =============================================================================
print("\n=== 모범 사례 ===\n");

print("1. 정기적인 모니터링:");
print("   - 1-5분마다 serverStatus 확인");
print("   - 임계값에 대한 알림 설정");
print("   - 시간 경과에 따른 추세 추적");
print("");

print("2. 모니터링할 주요 메트릭:");
print("   - 연결 풀 사용률 (>80%일 때 알림)");
print("   - 작업 속도 (TPS)");
print("   - 메모리 사용량 (상주 RAM)");
print("   - 캐시 축출 비율");
print("   - 페이지 폴트");
print("");

print("3. 통합:");
print("   - 모니터링 도구로 내보내기 (Prometheus, Grafana)");
print("   - MongoDB Atlas 내장 모니터링 사용");
print("   - 사용자 정의 대시보드 생성");
print("");

print("4. 자동화:");
print("   - 주기적 검사 일정 잡기");
print("   - 이상 징후에 대한 알림");
print("   - 과거 분석을 위한 메트릭 로깅");
print("");


// =============================================================================
// 요약
// =============================================================================
print("\n=== 요약 ===\n");

print("주요 명령어:");
print("- db.serverStatus()           // 전체 서버 메트릭");
print("- db.serverStatus().connections  // 연결 풀");
print("- db.serverStatus().opcounters   // 작업 카운터");
print("- db.serverStatus().mem          // 메모리 사용량");
print("- db.stats()                  // 데이터베이스 통계");
print("");

print("모니터링 도구:");
print("- mongostat (CLI)             // 실시간 통계");
print("- mongotop (CLI)              // 컬렉션 수준 활동");
print("- MongoDB Compass             // GUI 모니터링");
print("- MongoDB Atlas               // 클라우드 모니터링");
print("");

const finalStatus = db.serverStatus();
print("현재 서버 상태:");
print(`- 가동 시간: ${(finalStatus.uptime / 3600).toFixed(2)} 시간`);
print(`- 연결: ${finalStatus.connections.current}`);
print(`- 총 작업: ${Object.values(finalStatus.opcounters).reduce((a, b) => a + b, 0).toLocaleString()}`);
print("");

print("✅ 서버 상태 분석 완료!");
print("이 메트릭을 사용하여 MongoDB 인스턴스 상태를 모니터링하세요.\n");
