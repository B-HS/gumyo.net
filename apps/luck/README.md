## 로또 번호
- 확인용 + 번호 분석용 (SQLite 호환 Turso)
  - [x] 주소카드로 바로 로또번호 확인
  - [x] 이전 회차 확인 기능
  - [x] 최근 회차 표 (10회)
  - [x] 번호별 출현 횟수 (최근 20회, 보너스 제외)

## 개발
- 모노레포 `B-HS/gumyo.net` 의 `apps/luck` 이다. 전체 상태와 남은 일은 레포 루트의 [docs/HANDOFF.md](../../docs/HANDOFF.md) 에 있다.
- 설치는 레포 루트에서 `bun install` 한 번만 한다.
- 실행: `bun run --cwd apps/luck dev` (http://localhost:3000). 테스트: `bun run --cwd apps/luck test`
- 환경변수: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `ALLOWED_ORIGIN`(없으면 `https://luck.gumyo.net`)
- DB 에 없는 회차는 열 때 동행복권에서 가져와 저장한다. 새 DB 는 `db:push` 로 테이블을, `db:seed` 로 회차 목록을 만든다.
- 화면은 서버에서 그린 React 이고 `@sharpening/css` 의 `.sp-*` 클래스를 쓴다. 브라우저에서 도는 스크립트는 밝기 전환(`ui/theme.ts`)뿐이다.
