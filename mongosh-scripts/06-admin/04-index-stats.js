/**
 * 인덱스 통계 및 최적화
 *
 * 이 스크립트는 다음을 수행하는 방법을 보여줍니다:
 * - $indexStats로 인덱스 사용량 분석
 * - 사용하지 않는 인덱스 탐지
 * - 인덱스 효율성 계산
 * - 중복 인덱스 식별
 * - 인덱스 전략 최적화
 *
 * 학습 목표:
 * - 인덱스 사용 패턴 모니터링
 * - 사용하지 않는 인덱스 찾기 및 제거
 * - 인덱스 오버헤드 이해
 * - 인덱스 최적화 전략 구현
 */

// 테스트 데이터베이스 사용
use("monitoring_demo");


// =============================================================================
// 예제 1: 모든 인덱스 보기
// =============================================================================
print("=== 예제 1: 모든 인덱스 나열 ===\n");

print("'orders' 컬렉션의 인덱스:");
const indexes = db.orders.getIndexes();

indexes.forEach((idx, index) => {
    print(`\n${index + 1}. ${idx.name}`);
    print(`   키: ${JSON.stringify(idx.key)}`);
    print(`   유니크: ${idx.unique || false}`);
    print(`   스파스: ${idx.sparse || false}`);
    if (idx.expireAfterSeconds !== undefined) {
        print(`   TTL: ${idx.expireAfterSeconds} 초`);
    }
});
print("");


// =============================================================================
// 예제 2: $indexStats 집계
// =============================================================================
print("\n=== 예제 2: 인덱스 사용 통계 ($indexStats) ===\n");

print("인덱스 사용 통계 가져오는 중...\n");

const indexStats = db.orders.aggregate([
    { $indexStats: {} }
]).toArray();

print("인덱스 사용 보고서:");
indexStats.forEach((stat, index) => {
    print(`\n${index + 1}. ${stat.name}`);
    print(`   키: ${JSON.stringify(stat.key)}`);
    print(`   호스트: ${stat.host}`);
    print(`   접근:`);
    print(`     - 작업 수: ${stat.accesses.ops.toLocaleString()}`);
    print(`     - 시작 시간: ${stat.accesses.since}`);

    // 사용률 계산
    if (stat.accesses.ops === 0) {
        print(`   ⚠️  미사용 - 제거 고려`);
    } else if (stat.accesses.ops < 100) {
        print(`   ⚡ 낮은 사용률 - 필요성 검토`);
    } else {
        print(`   ✅ 활성 - 이 인덱스를 유지하세요`);
    }
});
print("");


// =============================================================================
// 예제 3: 사용하지 않는 인덱스 찾기
// =============================================================================
print("\n=== 예제 3: 사용하지 않는 인덱스 탐지 ===\n");

const unusedIndexes = db.orders.aggregate([
    { $indexStats: {} },
    { $match: {
        "accesses.ops": 0,
        "name": { $ne: "_id_" }  // _id 인덱스 제외
    }},
    { $project: {
        name: 1,
        key: 1,
        "accesses.ops": 1,
        "accesses.since": 1
    }}
]).toArray();

if (unusedIndexes.length > 0) {
    print(`⚠️  ${unusedIndexes.length}개의 사용하지 않는 인덱스 발견:\n`);

    unusedIndexes.forEach((idx, index) => {
        print(`${index + 1}. ${idx.name}`);
        print(`   키: ${JSON.stringify(idx.key)}`);
        print(`   마지막 확인 시간: ${idx.accesses.since}`);
        print(`   권장사항: 다음 명령으로 제거 고려:`);
        print(`   db.orders.dropIndex("${idx.name}")`);
        print("");
    });
} else {
    print("✅ 모든 인덱스가 사용되고 있습니다.\n");
}


// =============================================================================
// 예제 4: 인덱스 크기 분석
// =============================================================================
print("\n=== 예제 4: 인덱스 크기 분석 ===\n");

const collStats = db.orders.stats();

print("컬렉션 통계:");
print(`- 총 문서 수: ${collStats.count.toLocaleString()}`);
print(`- 데이터 크기: ${(collStats.size / 1024 / 1024).toFixed(2)} MB`);
print(`- 스토리지 크기: ${(collStats.storageSize / 1024 / 1024).toFixed(2)} MB`);
print(`- 총 인덱스 크기: ${(collStats.totalIndexSize / 1024 / 1024).toFixed(2)} MB`);
print(`- 인덱스 개수: ${collStats.nindexes}`);
print("");

print("개별 인덱스 크기:");
const indexSizes = collStats.indexSizes;

// 크기별 정렬
const sortedIndexes = Object.entries(indexSizes)
    .sort((a, b) => b[1] - a[1]);

sortedIndexes.forEach(([name, size], index) => {
    const sizeMB = (size / 1024 / 1024).toFixed(2);
    const percentage = (size / collStats.totalIndexSize * 100).toFixed(1);

    print(`${index + 1}. ${name}`);
    print(`   크기: ${sizeMB} MB (${percentage}%)`);
});
print("");

// 인덱스 오버헤드 계산
const dataToIndexRatio = (collStats.totalIndexSize / collStats.size * 100).toFixed(1);
print(`인덱스 오버헤드: 데이터 크기의 ${dataToIndexRatio}%`);

if (dataToIndexRatio > 50) {
    print("⚠️  높은 인덱스 오버헤드 (데이터 크기의 >50%)");
    print("   사용하지 않거나 중복된 인덱스 제거를 고려하세요");
} else {
    print("✅ 인덱스 오버헤드가 적정 수준입니다");
}
print("");


// =============================================================================
// 예제 5: 중복 인덱스 식별
// =============================================================================
print("\n=== 예제 5: 중복 인덱스 탐지 ===\n");

print("중복 인덱스 패턴:\n");

print("예제 1: 복합 인덱스가 존재할 때 단일 필드 인덱스");
print("  - 인덱스 A: { status: 1 }");
print("  - 인덱스 B: { status: 1, orderDate: -1 }");
print("  → 인덱스 A는 중복 (인덱스 B가 커버함)\n");

print("예제 2: 동일한 필드, 다른 순서 (등식 쿼리의 경우)");
print("  - 인덱스 A: { status: 1, customerId: 1 }");
print("  - 인덱스 B: { customerId: 1, status: 1 }");
print("  → 쿼리 패턴에 따라 중복일 수 있음\n");

// 현재 인덱스에서 중복 확인
print("'orders' 컬렉션에서 잠재적 중복 확인:\n");

const currentIndexes = db.orders.getIndexes();
const indexKeys = currentIndexes.map(idx => ({
    name: idx.name,
    key: idx.key,
    fields: Object.keys(idx.key)
}));

// 간단한 중복 확인: 단일 필드 vs 동일한 접두사를 가진 복합 인덱스
for (let i = 0; i < indexKeys.length; i++) {
    for (let j = i + 1; j < indexKeys.length; j++) {
        const idx1 = indexKeys[i];
        const idx2 = indexKeys[j];

        // 하나가 다른 하나의 접두사인지 확인
        if (idx1.fields.length === 1 && idx2.fields.length > 1) {
            if (idx2.fields[0] === idx1.fields[0]) {
                print(`⚠️  잠재적 중복 감지:`);
                print(`   인덱스 "${idx1.name}": ${JSON.stringify(idx1.key)}`);
                print(`   인덱스 "${idx2.name}": ${JSON.stringify(idx2.key)}`);
                print(`   → 등식 쿼리가 주를 이룬다면 "${idx1.name}"이 중복일 수 있습니다\n`);
            }
        } else if (idx2.fields.length === 1 && idx1.fields.length > 1) {
            if (idx1.fields[0] === idx2.fields[0]) {
                print(`⚠️  잠재적 중복 감지:`);
                print(`   인덱스 "${idx2.name}": ${JSON.stringify(idx2.key)}`);
                print(`   인덱스 "${idx1.name}": ${JSON.stringify(idx1.key)}`);
                print(`   → 등식 쿼리가 주를 이룬다면 "${idx2.name}"이 중복일 수 있습니다\n`);
            }
        }
    }
}


// =============================================================================
// 예제 6: 인덱스 사용 효율성
// =============================================================================
print("\n=== 예제 6: 인덱스 사용 효율성 ===\n");

print("인덱스 효율성 분석 중 (사용량 vs 크기)...\n");

const statsWithSize = db.orders.aggregate([
    { $indexStats: {} }
]).toArray();

print("인덱스 효율성 보고서:");
print("(점수가 높을수록 더 효율적)\n");

statsWithSize.forEach((stat, index) => {
    const sizeBytes = indexSizes[stat.name] || 0;
    const sizeMB = (sizeBytes / 1024 / 1024).toFixed(2);
    const usage = stat.accesses.ops;

    // 효율성 점수 계산 (MB당 사용량)
    const efficiencyScore = sizeBytes > 0 ? (usage / (sizeBytes / 1024 / 1024)).toFixed(2) : 0;

    print(`${index + 1}. ${stat.name}`);
    print(`   크기: ${sizeMB} MB`);
    print(`   사용량: ${usage.toLocaleString()} 작업`);
    print(`   효율성 점수: ${efficiencyScore} ops/MB`);

    if (usage === 0 && stat.name !== "_id_") {
        print(`   ⚠️  미사용 - 제거하여 ${sizeMB} MB 절약`);
    } else if (efficiencyScore < 100 && usage > 0) {
        print(`   ⚡ 낮은 효율성 - 이 인덱스가 필요한지 고려하세요`);
    } else if (usage > 0) {
        print(`   ✅ 효율적`);
    }
    print("");
});


// =============================================================================
// 예제 7: 시연을 위한 테스트 인덱스 생성
// =============================================================================
print("\n=== 예제 7: 인덱스 사용 추적 시연 ===\n");

// 테스트 인덱스 생성
print("테스트 인덱스 생성 중: { customerId: 1, orderDate: -1 }...");
db.orders.createIndex({ customerId: 1, orderDate: -1 }, { name: "test_customer_date" });

print("\n사용량 생성을 위한 쿼리 실행 중...");

// 인덱스 사용
for (let i = 1; i <= 50; i++) {
    db.orders.find({ customerId: `CUST-${i}` }).sort({ orderDate: -1 }).limit(5).toArray();
}

print("새 인덱스를 사용하는 쿼리 50개 실행 완료\n");

// 통계 업데이트 대기
sleep(1000);

// 사용량 확인
const newIndexStats = db.orders.aggregate([
    { $indexStats: {} },
    { $match: { name: "test_customer_date" } }
]).toArray();

if (newIndexStats.length > 0) {
    print("새 인덱스 통계:");
    print(`- 이름: ${newIndexStats[0].name}`);
    print(`- 작업 수: ${newIndexStats[0].accesses.ops}`);
    print(`- 시작 시간: ${newIndexStats[0].accesses.since}`);
    print("");
}


// =============================================================================
// 예제 8: 인덱스 유지보수 권장사항
// =============================================================================
print("\n=== 예제 8: 인덱스 유지보수 권장사항 ===\n");

function analyzeIndexHealth() {
    const stats = db.orders.aggregate([{ $indexStats: {} }]).toArray();
    const sizes = db.orders.stats().indexSizes;

    const recommendations = [];

    stats.forEach(stat => {
        const size = sizes[stat.name] || 0;
        const sizeMB = (size / 1024 / 1024).toFixed(2);
        const usage = stat.accesses.ops;

        if (usage === 0 && stat.name !== "_id_") {
            recommendations.push({
                priority: "높음",
                index: stat.name,
                issue: "사용하지 않는 인덱스",
                action: `인덱스를 삭제하여 ${sizeMB} MB 절약`,
                command: `db.orders.dropIndex("${stat.name}")`
            });
        } else if (usage < 10 && usage > 0 && stat.name !== "_id_") {
            recommendations.push({
                priority: "중간",
                index: stat.name,
                issue: "매우 낮은 사용률",
                action: "인덱스가 여전히 필요한지 검토",
                command: `db.orders.dropIndex("${stat.name}")`
            });
        } else if (size > 50 * 1024 * 1024 && usage < 1000) {  // >50MB and <1000 uses
            recommendations.push({
                priority: "중간",
                index: stat.name,
                issue: "큰 크기에 비해 낮은 사용률",
                action: "쿼리 패턴이 변경되었다면 삭제 고려",
                command: `db.orders.dropIndex("${stat.name}")`
            });
        }
    });

    return recommendations;
}

const recommendations = analyzeIndexHealth();

if (recommendations.length > 0) {
    print(`${recommendations.length}개의 최적화 기회 발견:\n`);

    recommendations.forEach((rec, index) => {
        print(`${index + 1}. [${rec.priority}] ${rec.index}`);
        print(`   문제: ${rec.issue}`);
        print(`   조치: ${rec.action}`);
        print(`   명령: ${rec.command}`);
        print("");
    });
} else {
    print("✅ 인덱스 최적화 기회가 없습니다.\n");
}


// =============================================================================
// 예제 9: 인덱스 통계 재설정 (MongoDB 재시작)
// =============================================================================
print("\n=== 예제 9: 인덱스 통계 재설정 이해하기 ===\n");

print("중요: $indexStats 카운터는 다음의 경우 재설정됩니다:");
print("1. MongoDB 서버 재시작");
print("2. 컬렉션이 삭제되고 재생성됨");
print("3. 인덱스가 재구축됨");
print("");

print("모범 사례:");
print("- 전체 비즈니스 사이클(7-30일) 동안 인덱스 사용량 모니터링");
print("- 과거 분석을 위해 정기적으로 통계 내보내기");
print("- 짧은 샘플링 기간을 기반으로 결정하지 않기");
print("");


// =============================================================================
// 예제 10: 모니터링을 위한 인덱스 통계 내보내기
// =============================================================================
print("\n=== 예제 10: 인덱스 통계 내보내기 (JSON 형식) ===\n");

function exportIndexStats(collectionName) {
    const stats = db[collectionName].aggregate([
        { $indexStats: {} },
        { $project: {
            _id: 0,
            name: 1,
            key: 1,
            host: 1,
            accesses: 1
        }}
    ]).toArray();

    return {
        timestamp: new Date().toISOString(),
        collection: collectionName,
        indexes: stats
    };
}

const exportData = exportIndexStats("orders");

print("내보낸 통계 (JSON):");
print(JSON.stringify(exportData, null, 2));
print("");

print("이 출력을 저장하고 시간 경과에 따른 추세를 감지하기 위해 비교할 수 있습니다.\n");


// =============================================================================
// 실습 문제
// =============================================================================
print("\n=== 실습 문제 ===\n");

print("TODO: 인덱스 최적화 워크플로 구현하기\n");

print("단계:");
print("1. 모든 컬렉션에 대한 인덱스 사용 보고서 생성");
print("   collections.forEach(c => db[c].aggregate([{ $indexStats: {} }]))");
print("");
print("2. 사용하지 않는 인덱스 식별 (ops = 0)");
print("");
print("3. 인덱스 오버헤드 계산 (totalIndexSize / dataSize)");
print("");
print("4. 중복 인덱스 찾기 (접두사 매칭)");
print("");
print("5. 스테이징 환경에서 사용하지 않는 인덱스 삭제 테스트");
print("");
print("6. 제거 후 쿼리 성능 모니터링");
print("");
print("7. 유지보수 창 동안 프로덕션에 변경 사항 적용");
print("");


// =============================================================================
// 모범 사례
// =============================================================================
print("\n=== 모범 사례 ===\n");

print("1. 정기적인 인덱스 감사:");
print("   - 월별로 인덱스 사용량 검토");
print("   - 사용하지 않는 인덱스 제거");
print("   - 중복성 확인");
print("");

print("2. 인덱스 생성:");
print("   - 쿼리 패턴을 기반으로 인덱스 생성");
print("   - explain()을 사용하여 인덱스 사용 확인");
print("   - ESR 규칙 고려 (Equality, Sort, Range)");
print("");

print("3. 인덱스 유지보수:");
print("   - 인덱스 크기 모니터링");
print("   - 시간 경과에 따른 성장 추적");
print("   - 필요시 단편화된 인덱스 재구축");
print("");

print("4. 성능 영향:");
print("   - 각 인덱스는 쓰기 속도를 저하시킴");
print("   - 인덱스는 메모리와 디스크 공간을 소비함");
print("   - 읽기 성능 vs 쓰기 성능 균형");
print("");

print("5. 테스트:");
print("   - 먼저 스테이징 환경에서 인덱스 변경 테스트");
print("   - 대용량 컬렉션에는 background: true 사용");
print("   - 인덱스 생성 중 모니터링");
print("");


// =============================================================================
// 요약
// =============================================================================
print("\n=== 요약 ===\n");

print("주요 명령어:");
print("- db.collection.getIndexes()               // 모든 인덱스 나열");
print("- db.collection.aggregate([{$indexStats:{}}])  // 사용 통계");
print("- db.collection.stats().indexSizes         // 인덱스 크기");
print("- db.collection.dropIndex('name')          // 인덱스 제거");
print("");

print("최적화 워크플로:");
print("1. 사용하지 않는 인덱스 식별 → 삭제");
print("2. 중복 인덱스 찾기 → 가장 유용한 것만 유지");
print("3. 인덱스 크기 확인 → 크기가 큰 미사용 인덱스 제거");
print("4. 쿼리 패턴 모니터링 → 누락된 인덱스 생성");
print("5. explain()으로 확인 → 인덱스가 사용되는지 확인");
print("");

const finalStats = db.orders.aggregate([{ $indexStats: {} }]).toArray();
print(`현재 상태: 'orders' 컬렉션에 ${finalStats.length}개의 인덱스`);

const totalOps = finalStats.reduce((sum, stat) => sum + stat.accesses.ops, 0);
print(`총 인덱스 작업: ${totalOps.toLocaleString()}`);
print("");

print("✅ 인덱스 통계 분석 완료!");
print("이 데이터를 사용하여 인덱스 전략을 최적화하세요.\n");
