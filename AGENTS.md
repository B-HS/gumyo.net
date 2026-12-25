# gumyo.net

사이트 13개를 Next.js 앱 하나로 합쳤다. 코드는 레포 루트의 `src/` 에 쓴다. `apps/*` 와 `packages/*` 는 합치기 전의 앱 11개와 공용 패키지다. 옮긴 사이트와 비교하려고 남겨 두었으므로 고치지 않는다. 작업은 `dev` 에 push 하고 배포는 `main` 에서 한다. 이어서 작업할 때는 `docs/HANDOFF.md` 를 먼저 읽는다. 할 일은 `docs/PROCESS.md`, 구조와 명령은 `docs/ARCHITECTURE.md`, 환경변수는 `docs/memory/environment.md`, 사이트마다의 규칙은 `docs/memory/sites/`, 폴더와 파일의 이름은 `docs/memory/single-app/structure.md` 에 있다.

## 레이어

- 의존은 `app → widgets → features → entities → shared` 순서로 아래로만 향한다. 같은 레이어끼리는 가져올 수 있지만 순환은 만들지 않는다. 타입만 가져와도 순환으로 센다.
- 여러 사이트가 쓰면 레이어 바로 아래에, 한 사이트만 쓰면 레이어 안의 사이트 폴더에 둔다. 예: `src/features/comment/comment-form.tsx`, `src/features/trip/day-list/day-list.tsx`. 사이트 이름은 `src/shared/constants/site.ts` 의 표에 있는 것만 쓴다.
- 사이트 폴더끼리는 서로 가져오지 않는다. 공통 코드도 사이트 폴더를 가져오지 않고, 사이트마다 다른 값은 속성이나 인자로 받는다. 사이트별 문구를 고르는 `src/app/i18n` 만 예외다.
- 공통 폴더에 사이트 이름을 쓰지 않는다. 일정, 이력서, 보관함처럼 사이트와 이름이 같은 데이터는 구조 문서의 "공통 데이터 이름" 을 따른다.
- `features` 와 `widgets` 의 사이트 폴더 바로 아래에는 파일을 두지 않는다. 조각마다 폴더를 만든다.
- `'use server'` 는 `src/entities` 의 `*.action.ts` 에만 둔다.
- `src/app/sites` 아래에는 `robots`, `manifest`, `icon`, `opengraph-image` 같은 Next 의 메타데이터 파일을 두지 않는다. `sitemap.ts` 는 된다.
- iidx-rank, mail, trip 의 라우트에는 `generateStaticParams` 를 두지 않는다. 요청 머리글로 문구를 골라서 실행할 때 500 이 난다.

## import

- 상대 경로 대신 alias 를 쓴다. alias 는 레이어마다 하나다(`@app`, `@widgets`, `@features`, `@entities`, `@shared`). 레이어 밖은 `@proxy`, `@tests`, `@scripts` 셋이고 `src` 에서는 가져오지 않는다.
- 폴더를 묶어 다시 내보내는 `index.ts` 를 만들지 않는다. 파일 경로로 바로 가져온다.
- 동적 import 와 `mock.module` 의 경로는 문자열 하나로 적는다. 조합한 경로는 검사할 수 없다.
- 루트의 설정 파일(`*.config.*`)은 도구가 alias 를 모를 수 있어 예외로 둔다.
- `bun run check:imports` 가 레이어와 import 의 규칙을 검사한다.

## 의존성

- 코드에서 가져오는 패키지는 루트 `package.json` 에 모두 선언한다. 격리 설치라서 선언하지 않으면 찾지 못한다. 쓰는 코드와 함께 넣고, 쓰지 않게 되면 함께 뺀다.
- 버전이 `workspaces.catalog` 에 있으면 `catalog:` 로 쓴다.

## 화면

- Next.js 16 은 이전 버전과 API 와 규칙이 다르다. 코드를 쓰기 전에 `node_modules/next/dist/docs/` 에서 해당하는 안내를 읽는다.
- `useMemo`, `useCallback`, `React.memo` 를 쓰지 않는다. React Compiler 가 맡는다. 렌더링 중에 상태를 바꾸지 않는다.
- 여러 언어를 쓰는 사이트의 문구는 문구 파일에 두고, 지원하는 언어를 한 변경에 함께 넣는다. 날짜 라이브러리의 전역 언어를 바꾸지 않는다.
- 조회 실패를 빈 목록처럼 보이지 않는다.

## 디자인

- Sharpening(`@sharpening/core`, `@sharpening/css`)을 쓴다. 직접 만들기 전에 Sharpening 과 공통 조각에 있는지 먼저 찾는다.
- resume 은 제출용 이력서다. 본문은 레이아웃과 글자를 유지하고 떠 있는 버튼과 알림만 Sharpening 컴포넌트를 쓴다.
