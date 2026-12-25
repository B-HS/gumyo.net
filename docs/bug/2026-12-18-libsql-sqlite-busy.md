# iidx-rank 의 곡 목록을 동시에 읽으면 SQLITE_BUSY 가 난다

기록일: 2026-12-18. 상태: 해결. 로컬 파일 DB 의 동시 쓰기에는 같은 위험이 남아 있다.

## 증상

정적 페이지를 만드는 빌드가 `SQLITE_BUSY: database is locked` 로 실패했다. 옛 앱의 Vercel 미리 보기 빌드에서만 났고 운영 빌드는 성공했다. 미리 보기에는 DB 주소가 없어 로컬 파일 DB 를 쓴 것으로 보인다. 운영은 원격 DB 라 드러나지 않았다.

## 원인

- drizzle 의 libSQL `transaction()` 은 트랜잭션의 종류를 넘기지 않는다. `@libsql/client` 는 기본값인 쓰기 트랜잭션(`BEGIN IMMEDIATE`)을 연다. 읽기만 해도 쓰기 잠금을 잡는다.
- 로컬 파일 DB 에서는 잠금을 기다리는 시간의 기본값이 0 이다. 두 번째 트랜잭션은 기다리지 않고 바로 실패한다.
- 곡 목록을 읽는 함수가 두 조회를 트랜잭션으로 묶었고, 여러 화면을 함께 만들면서 이 함수가 동시에 불렸다.

같은 파일 DB 에서 곡 목록을 동시에 두 번 읽으면 한 번이 실패했다.

## 해결

두 조회를 `db.batch` 로 묶었다. 읽기 트랜잭션(`BEGIN DEFERRED`)이라 서로 막지 않고, 두 조회가 같은 시점의 값을 읽는 것은 그대로다. 프로세스 6개에서 20번씩 동시에 읽어도 실패하지 않았다. 지금 코드는 `src/entities/iidx-rank/catalog/catalog.storage.ts` 의 `readCatalog` 다.

## 지킬 것

- 여러 조회를 한 시점으로 읽기만 할 때는 `db.batch` 를 쓴다. `db.transaction` 은 쓰기가 있을 때만 쓴다.
- 남은 `db.transaction` 은 모두 쓰기를 포함한다. 로컬 파일 DB 에서 동시에 쓰면 같은 오류가 날 수 있다.
