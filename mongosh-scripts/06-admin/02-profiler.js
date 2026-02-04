/**
 * 프로파일러 - 느린 쿼리 탐지 및 분석
 *
 * 데이터베이스 프로파일러는 쿼리 성능 데이터를 system.profile 컬렉션에 기록합니다.
 *
 * 프로파일러 레벨:
 * - 0: 비활성화 (기본값)
 * - 1: 느린 작업만 기록 (임계값 기반) - 프로덕션 환경 권장
 * - 2: 모든 작업 기록 (개발 환경에서만 사용)
 *
 * 학습 목표:
 * - 프로파일러 활성화 및 구성
 * - system.profile 컬렉션 쿼리
 * - 느린 쿼리 식별 및 분석
 * - COLLSCAN 패턴 탐지
 */

// 테스트 데이터베이스 사용
use("monitoring_demo");

// 이전 프로파일링 데이터 정리
db.setProfilingLevel(0);
db.system.profile.drop();


// =============================================================================
// 예제 1: 현재 프로파일링 상태 확인
// =============================================================================
print("=== 예제 1: 프로파일링 상태 확인 ===\n");

const initialStatus = db.getProfilingStatus();
print("현재 프로파일링 상태:");
print("- 레벨:", initialStatus.was);
print("  (0 = 꺼짐, 1 = 느린 작업만, 2 = 모든 작업)");
print("- 느린 쿼리 임계값:", initialStatus.slowms, "ms");
if (initialStatus.sampleRate !== undefined) {
    print("- 샘플링 비율:", initialStatus.sampleRate * 100, "%");
}
print("");


// =============================================================================
// 예제 2: 프로파일러 활성화 (레벨 1 - 느린 쿼리만)
// =============================================================================
print("\n=== 예제 2: 느린 쿼리를 위한 프로파일러 활성화 ===\n");

// 프로파일러 활성화: 50ms보다 느린 쿼리 기록
print("프로파일러 활성화 중: 레벨 1, slowms 50");
db.setProfilingLevel(1, { slowms: 50 });

const newStatus = db.getProfilingStatus();
print("\n프로파일러 활성화됨:");
print("- 레벨:", newStatus.was);
print("- 느린 쿼리 임계값:", newStatus.slowms, "ms");
print("- 50ms 초과하는 모든 쿼리가 system.profile에 기록됩니다\n");


// =============================================================================
// 예제 3: 테스트 쿼리 생성 (느린 쿼리 포함)
// =============================================================================
print("\n=== 예제 3: 테스트 쿼리 생성 ===\n");

print("프로파일링 데이터 생성을 위한 쿼리 실행 중...\n");

// 빠른 쿼리 (인덱스 사용)
print("1. 빠른 쿼리 (인덱스 사용):");
db.orders.find({ status: "completed" }).limit(5).toArray();
print("   인덱스를 사용한 쿼리 실행됨\n");

// 느린 쿼리 (인덱스 없음 - COLLSCAN)
print("2. 느린 쿼리 (인덱스 없음 - COLLSCAN):");
db.orders.find({ orderId: { $regex: /^ORD-.*5$/ } }).toArray();
print("   정규식을 사용한 쿼리 실행됨 (느림)\n");

// 복잡한 집계
print("3. 복잡한 집계:");
db.orders.aggregate([
    { $match: { totalAmount: { $gte: 30000 } } },
    { $group: {
        _id: "$status",
        avgAmount: { $avg: "$totalAmount" },
        count: { $sum: 1 }
    }},
    { $sort: { avgAmount: -1 } }
]).toArray();
print("   집계 실행됨\n");

// 또 다른 느린 쿼리
print("4. 또 다른 느린 쿼리 (인덱스 없이 정렬):");
db.orders.find({ totalAmount: { $gte: 50000 } })
    .sort({ orderDate: -1 })
    .limit(10)
    .toArray();
print("   정렬을 포함한 쿼리 실행됨\n");

// 프로파일러가 기록할 때까지 잠시 대기
sleep(100);


// =============================================================================
// 예제 4: system.profile 컬렉션 쿼리
// =============================================================================
print("\n=== 예제 4: system.profile 컬렉션 쿼리 ===\n");

// 프로파일된 작업 수 세기
const profileCount = db.system.profile.countDocuments();
print(`총 프로파일된 작업 수: ${profileCount}\n`);

if (profileCount > 0) {
    // 최근 느린 쿼리 보기
    print("최근 느린 쿼리 (상위 5개):");
    const recentQueries = db.system.profile.find()
        .sort({ ts: -1 })
        .limit(5);

    let queryNum = 1;
    recentQueries.forEach(doc => {
        print(`\n${queryNum}. 작업: ${doc.op}`);
        print(`   네임스페이스: ${doc.ns}`);
        print(`   소요 시간: ${doc.millis} ms`);
        print(`   타임스탬프: ${doc.ts}`);
        if (doc.planSummary) {
            print(`   계획: ${doc.planSummary}`);
        }
        if (doc.command) {
            if (doc.command.find) {
                print(`   필터: ${JSON.stringify(doc.command.filter || {})}`);
            }
        }
        print(`   검사한 문서: ${doc.docsExamined || 0}`);
        print(`   반환된 문서: ${doc.nreturned || 0}`);
        queryNum++;
    });
    print("");
}


// =============================================================================
// 예제 5: 임계값보다 느린 쿼리 찾기
// =============================================================================
print("\n=== 예제 5: 100ms보다 느린 쿼리 찾기 ===\n");

const slowQueries = db.system.profile.find({
    millis: { $gte: 100 }
}).sort({ millis: -1 }).toArray();

if (slowQueries.length > 0) {
    print(`100ms보다 느린 쿼리 ${slowQueries.length}개 발견:\n`);

    slowQueries.forEach((query, index) => {
        print(`${index + 1}. ${query.ns} - ${query.millis}ms`);
        print(`   작업: ${query.op}`);
        print(`   계획: ${query.planSummary || "N/A"}`);
        print(`   선택도: ${query.nreturned || 0} / ${query.docsExamined || 0}`);
        print("");
    });
} else {
    print("100ms보다 느린 쿼리를 찾지 못했습니다.");
    print("(좋습니다! 모든 쿼리가 잘 수행되고 있습니다)\n");
}


// =============================================================================
// 예제 6: COLLSCAN 작업 찾기
// =============================================================================
print("\n=== 예제 6: COLLSCAN 탐지 (전체 컬렉션 스캔) ===\n");

const collscans = db.system.profile.find({
    "execStats.stage": "COLLSCAN"
}).toArray();

// planSummary 필드도 확인
const collscansByPlan = db.system.profile.find({
    planSummary: "COLLSCAN"
}).sort({ millis: -1 }).toArray();

const totalCollscans = collscans.length + collscansByPlan.length;

if (totalCollscans > 0) {
    print(`⚠️  ${totalCollscans}개의 COLLSCAN 작업 발견 (최적화 필요):\n`);

    collscansByPlan.forEach((query, index) => {
        print(`${index + 1}. ${query.ns} - ${query.millis}ms`);
        print(`   작업: ${query.op}`);
        if (query.command?.filter) {
            print(`   필터: ${JSON.stringify(query.command.filter)}`);
        }
        print(`   검사한 문서: ${query.docsExamined || 0}`);
        print(`   반환된 문서: ${query.nreturned || 0}`);
        print(`   ⚡ 권장사항: 필터 필드에 인덱스 생성`);
        print("");
    });
} else {
    print("✅ COLLSCAN 작업이 없습니다. 모든 쿼리가 인덱스를 사용하고 있습니다.\n");
}


// =============================================================================
// 예제 7: 집계 분석 - 가장 느린 작업 상위 10개
// =============================================================================
print("\n=== 예제 7: 가장 느린 작업 상위 10개 ===\n");

const topSlow = db.system.profile.aggregate([
    { $match: { op: { $in: ["query", "command"] } } },
    { $sort: { millis: -1 } },
    { $limit: 10 },
    { $project: {
        ns: 1,
        op: 1,
        millis: 1,
        docsExamined: 1,
        nreturned: 1,
        planSummary: 1,
        ts: 1
    }}
]).toArray();

if (topSlow.length > 0) {
    topSlow.forEach((query, index) => {
        print(`${index + 1}. ${query.ns}`);
        print(`   소요 시간: ${query.millis}ms`);
        print(`   계획: ${query.planSummary || "N/A"}`);
        print(`   검사/반환: ${query.docsExamined || 0} / ${query.nreturned || 0}`);
        print(`   시간: ${query.ts}`);
        print("");
    });
} else {
    print("아직 기록된 작업이 없습니다.\n");
}


// =============================================================================
// 예제 8: 컬렉션별 성능 분석
// =============================================================================
print("\n=== 예제 8: 컬렉션별 평균 쿼리 시간 ===\n");

const collectionStats = db.system.profile.aggregate([
    { $match: { op: "query" } },
    { $group: {
        _id: "$ns",
        avgMillis: { $avg: "$millis" },
        maxMillis: { $max: "$millis" },
        minMillis: { $min: "$millis" },
        queryCount: { $sum: 1 }
    }},
    { $sort: { avgMillis: -1 } }
]).toArray();

if (collectionStats.length > 0) {
    print("컬렉션 성능 요약:");
    collectionStats.forEach(stat => {
        print(`\n${stat._id}`);
        print(`  평균: ${stat.avgMillis.toFixed(2)}ms`);
        print(`  최대: ${stat.maxMillis}ms`);
        print(`  최소: ${stat.minMillis}ms`);
        print(`  총 쿼리 수: ${stat.queryCount}`);
    });
    print("");
} else {
    print("아직 기록된 쿼리 작업이 없습니다.\n");
}


// =============================================================================
// 예제 9: 계획 요약 분포
// =============================================================================
print("\n=== 예제 9: 쿼리 계획 분포 ===\n");

const planDistribution = db.system.profile.aggregate([
    { $match: { planSummary: { $exists: true } } },
    { $group: {
        _id: "$planSummary",
        count: { $sum: 1 },
        avgMillis: { $avg: "$millis" }
    }},
    { $sort: { count: -1 } }
]).toArray();

if (planDistribution.length > 0) {
    print("계획 타입 분포:");
    planDistribution.forEach(plan => {
        print(`\n${plan._id}`);
        print(`  개수: ${plan.count}`);
        print(`  평균 소요 시간: ${plan.avgMillis.toFixed(2)}ms`);

        if (plan._id === "COLLSCAN") {
            print(`  ⚠️  높은 우선순위: 인덱스 최적화 필요`);
        } else if (plan._id.includes("IXSCAN")) {
            print(`  ✅ 좋음: 인덱스 사용 중`);
        }
    });
    print("");
} else {
    print("계획 요약 데이터를 사용할 수 없습니다.\n");
}


// =============================================================================
// 예제 10: 샘플 비율 구성
// =============================================================================
print("\n=== 예제 10: 샘플 비율 구성 ===\n");

print("프로파일러는 오버헤드를 줄이기 위해 작업을 샘플링할 수 있습니다:");
print("\n예제: 느린 쿼리(>50ms)의 50%만 기록");
print("db.setProfilingLevel(1, { slowms: 50, sampleRate: 0.5 });\n");

print("다음과 같은 경우에 유용합니다:");
print("- 높은 쿼리 볼륨");
print("- system.profile 컬렉션이 너무 커질 때");
print("- 대표 샘플만 필요할 때\n");


// =============================================================================
// 예제 11: system.profile 컬렉션 크기 관리
// =============================================================================
print("\n=== 예제 11: system.profile 크기 관리 ===\n");

const profileStats = db.system.profile.stats();
print("system.profile 컬렉션 통계:");
print(`- 개수: ${profileStats.count} 문서`);
print(`- 크기: ${(profileStats.size / 1024).toFixed(2)} KB`);
print(`- 캡드: ${profileStats.capped}`);

if (profileStats.capped && profileStats.maxSize) {
    print(`- 최대 크기: ${(profileStats.maxSize / 1024 / 1024).toFixed(2)} MB`);
}

print("\nsystem.profile 크기 조정 방법 (재생성 필요):");
print("1. db.setProfilingLevel(0)");
print("2. db.system.profile.drop()");
print("3. db.createCollection('system.profile', { capped: true, size: 10485760 })  // 10MB");
print("4. db.setProfilingLevel(1, { slowms: 100 })\n");


// =============================================================================
// 예제 12: 프로파일러 비활성화
// =============================================================================
print("\n=== 예제 12: 프로파일러 비활성화 ===\n");

print("프로파일러 비활성화 방법 (분석 후 권장):");
print("db.setProfilingLevel(0);\n");

print("참고: 비활성화 후에도 system.profile 데이터는 유지됩니다.");
print("필요시 수동으로 삭제: db.system.profile.drop()\n");


// =============================================================================
// 실습 문제
// =============================================================================
print("\n=== 실습 문제 ===\n");

print("TODO: 애플리케이션의 느린 쿼리 분석하기\n");

print("단계:");
print("1. 적절한 임계값으로 프로파일러 활성화");
print("   db.setProfilingLevel(1, { slowms: 100 });");
print("");
print("2. 애플리케이션 워크로드 실행");
print("");
print("3. 가장 느린 쿼리 상위 10개 찾기");
print("   db.system.profile.find().sort({ millis: -1 }).limit(10);");
print("");
print("4. COLLSCAN 작업 식별");
print("   db.system.profile.find({ planSummary: 'COLLSCAN' });");
print("");
print("5. 느린 쿼리를 위한 인덱스 생성");
print("");
print("6. 쿼리 재실행 및 explain()으로 개선 확인");
print("");
print("7. 완료 후 프로파일러 비활성화");
print("   db.setProfilingLevel(0);");
print("");


// =============================================================================
// 모범 사례
// =============================================================================
print("\n=== 모범 사례 ===\n");

print("1. 프로덕션 환경:");
print("   - 레벨 1 사용 (느린 쿼리만)");
print("   - slowms를 100-200ms로 설정");
print("   - 트래픽이 많은 시스템에서는 sampleRate < 1.0 사용");
print("");

print("2. 개발 환경:");
print("   - 디버깅을 위해 레벨 2 사용 가능");
print("   - 세밀한 조정을 위해 낮은 slowms 설정 (예: 50ms)");
print("");

print("3. 모니터링:");
print("   - 정기적으로 system.profile 검토");
print("   - 느린 쿼리 알림 자동화");
print("   - 시간 경과에 따른 추세 추적");
print("");

print("4. 정리:");
print("   - system.profile 크기 제한 (캡드 컬렉션)");
print("   - 필요시 오래된 프로파일링 데이터 아카이브");
print("   - 적극적으로 모니터링하지 않을 때는 프로파일러 비활성화");
print("");


// =============================================================================
// 요약
// =============================================================================
print("\n=== 요약 ===\n");

const finalStatus = db.getProfilingStatus();
print("현재 프로파일러 구성:");
print(`- 레벨: ${finalStatus.was}`);
print(`- 느린 쿼리 임계값: ${finalStatus.slowms}ms`);
print(`- 프로파일된 작업: ${db.system.profile.countDocuments()}`);
print("");

print("주요 명령어:");
print("- db.setProfilingLevel(1, { slowms: 100 })  // 활성화");
print("- db.getProfilingStatus()                   // 상태 확인");
print("- db.system.profile.find().sort({ millis: -1 })  // 느린 쿼리 보기");
print("- db.setProfilingLevel(0)                   // 비활성화");
print("");

print("✅ 프로파일러 설정 완료!");
print("쿼리를 모니터링하고 느린 쿼리를 최적화하세요.\n");
