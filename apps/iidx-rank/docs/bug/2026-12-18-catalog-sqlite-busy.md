# Preview 빌드 중 카탈로그 조회의 SQLITE_BUSY

- 대상: src/entities/catalog/catalog.storage.ts의 readCatalog
- 증상: PR #1의 첫 Vercel Preview 빌드가 정적 페이지 생성 중 `SQLITE_BUSY: database is locked`(catalog.storage.ts:46 `db.transaction`)로 실패했습니다. Production 빌드는 성공합니다.
- 원인: drizzle의 libsql 세션은 `transaction()`의 behavior 옵션을 넘기지 않아 `@libsql/client`가 기본값 "write", 즉 `BEGIN IMMEDIATE`로 트랜잭션을 엽니다. 로컬 파일 DB(`file:`)에서는 이것이 쓰기 잠금을 잡고, libsql의 기본 busy timeout은 0이라 두 번째 `BEGIN IMMEDIATE`는 기다리지 않고 바로 실패합니다. readCatalog는 읽기만 하는데도 쓰기 잠금을 잡았고, 정적 생성 워커와 한 워커 안의 동시 렌더가 같은 파일에서 이를 동시에 호출해 충돌했습니다. Preview에는 DATABASE_URL이 없어 기본값 `file:./data/iidx.db`를 쓰는 것으로 보이고, Production은 Turso 원격 DB라 드러나지 않았습니다.
- 재현: 같은 파일 DB에서 readCatalog 2회 동시 호출 시 1회, 6개 프로세스에서 각 10회 동시 호출 시 대부분 SQLITE_BUSY.
- 수정: 두 SELECT를 `db.batch`로 묶었습니다. batch는 `BEGIN DEFERRED` 읽기 트랜잭션이라 공유 잠금만 잡고, 상태와 차트 목록을 한 스냅샷에서 읽는 성질은 유지됩니다.
- 검증: 같은 재현(6개 프로세스 각 20회)에서 SQLITE_BUSY 0회. typecheck, 테스트 242개 통과, 새 파일 DB로 `db:migrate && db:seed-admins && build` 성공.
- 남은 확인: 다른 `db.transaction` 사용처는 쓰기를 포함하는 경로라 그대로 두었습니다. 로컬 파일 DB에서 동시 쓰기가 생기면 같은 오류가 날 수 있습니다.
