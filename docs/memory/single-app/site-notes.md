# 사이트별로 옮길 파일과 주의할 점

기준일: 2026-12-25. 앱 11개를 하나로 합칠 때 테스트, 설정, 스크립트, 정적 파일을 어디로 옮기고 무엇을 지우는지 사이트마다 적은 작업 문서다. 병합하면서 깨지기 쉬운 곳은 체크박스로 적었다.

폴더와 파일 이름은 [structure.md](./structure.md) 를 따른다. 공통으로 합치는 코드의 모양은 [shared](./shared) 의 문서에 있고, 여기에는 사이트에 남는 것과 옮기는 순서에서 놓치기 쉬운 것을 적는다. 왼쪽 경로는 병합하기 전의 위치다.

표에서 폴더째 옮기는 줄은 기본값이다. 폴더 안의 파일 하나를 [shared](./shared) 의 문서가 다른 자리로 적었으면 그 문서를 따른다. 예: blog 의 `widgets/post-card/` 는 화면 조각이라 `src/features/blog/post/` 로 간다.

모든 파일을 읽은 조사 결과를 정리했고, 경로와 개수는 레포에서 다시 확인했다. 실행해서 잰 값은 조사할 때 임시 복사본에서 얻은 것이라 옮긴 뒤 다시 확인한다. 실행하지 않은 추정은 그렇게 적었다.

여기서 다루지 않는 것: 앱별 `docs/` 의 글을 합치는 일, 원본 앱이 없는 gumyo.net.

## 모든 사이트: 설정 파일

| 지금 파일 | 새 자리 | 할 일 |
| --- | --- | --- |
| `.gitignore` 11개 | `.gitignore` | 필요한 줄만 옮긴다 |
| `.prettierignore` 4개 | `.prettierignore` | 새로 만든다 |
| `.vercelignore` 2개 | `.dockerignore` | 제외 항목만 옮긴다 |
| `.env.example` 2개 | `.env.example` | 이름만 하나로 합친다 |
| `prettier.config.*`, `.prettierrc.json` | `prettier.config.mjs` | 루트 파일 하나만 남긴다 |
| `eslint.config.mjs` 5개 | `eslint.config.mjs` | trip 것을 바탕으로 합친다 |
| `tsconfig.json` 11개 | `tsconfig.json` | iidx-rank 것을 바탕으로 합친다 |
| `postcss.config.mjs` 8개 | `postcss.config.mjs` | 내용이 같다. 하나만 남긴다 |
| `bunfig.toml`, `tests/setup.ts` 4개씩 | 같은 이름으로 루트에 하나 | 아래 테스트 절 |
| `vitest.config.ts` | 없음 | 지운다 |
| `next.config.*` 9개 | `next.config.ts` | [서버 문서](./shared/server-infra.md) 의 표 |
| `proxy.ts` 5개 | `src/proxy.ts` 와 `src/shared/proxy/` | 사이트별 단계로 나눈다 |
| `drizzle.config.ts` 4개 | `drizzle/<사이트>/` | trender 것은 옮기지 않는다 |
| `vercel.json` 6개 | 없음 | cron 과 빌드 명령을 옮긴 뒤 지운다 |
| `app/favicon.ico` | `public/sites/<사이트>/favicon.ico` | [메타데이터 문서](./shared/seo-metadata.md) |
| `packages/mobile-input/mobile-input.css` | `src/shared/styles/mobile-input.css` | 패키지는 지운다 |
| `packages/theme-script/` | 없음 | badge 와 luck 을 다시 만든 뒤 지운다 |
| `scripts/check-imports.ts` | 같은 자리 | 단일 앱 기준으로 다시 쓴다 |

`.gitignore` 는 앱의 파일을 이어 붙이지 않는다. 지금 루트에 있는 줄에 아래를 더한다.

- `next-env.d.ts`, `/coverage`, `/out/`, `/build/`, `/dist/`, `*.log`, `.idea`
- 로컬 DB: `/data/`, `*.db`, `*.db-shm`, `*.db-wal`
- 서비스 워커 산출물: `/public/sites/scan-cropper/sw.js`, `/public/sites/scan-cropper/sw-assets.json`

확인할 것:

- [x] luck 의 `api/` 를 옮기지 않았다. 앞에 `/` 가 없어 `src/app` 아래의 모든 `api` 폴더가 Git 에서 빠지고 오류도 나지 않는다
- [x] keyboard-studio 의 `/docs` 를 옮기지 않았다. 합친 `docs/` 전체가 빠진다
- [x] blog 의 `/db/migrations/*` 를 옮기지 않았다
- [x] luck 과 trender 의 `out`, `dist`, `build`, `coverage` 는 앞에 `/` 를 붙였다
- [x] badge 와 luck 의 빌드 산출물 줄(`public/client.js`, `public/theme.js`, `public/globals.css`, `public/styles.built.css`)은 버렸다
- [x] `.env*` 다음에 `!.env.example` 이 오는 순서를 지켰다
- [ ] 앱 폴더를 지운 뒤 `git status` 에 생성 파일이나 로컬 DB 가 나오지 않는다

`.prettierignore` 에 넣을 것: `node_modules`, `.next`, `out`, `build`, `dist`, `coverage`, `bun.lock`, `next-env.d.ts`, `drizzle`, `vendor`, `tests/fixtures`, `public/sites/scan-cropper/` 의 `icon.svg` 와 서비스 워커 산출물.

- [x] `drizzle` 이 들어 있다. 빠지면 스냅샷과 journal 이 다시 포맷된다. iidx-rank 의 `0002_snapshot.json` 은 이미 한 번 다시 포맷된 것으로 보인다
- [x] `tests/fixtures` 가 들어 있다. iidx-rank 의 HTML 시험 자료가 다시 포맷되면 원본과 다른 입력이 된다

`.dockerignore` 에 넣을 것: `.env*`, `.git`, `**/node_modules`, `**/.next`, `data`, `**/*.db*`, `docs`, `tests`.

- [x] `drizzle` 과 `scripts` 를 빼지 않았다. 배포 전 작업이 쓴다
- [x] iidx-rank 의 `.vercelignore` 에 있는 `docs:` 줄은 콜론이 붙은 오타라 옮기지 않았다

`.env.example` 은 iidx-rank 와 trip 에만 있다. 루트에 하나를 새로 만들었다. 지금은 뼈대가 읽는 이름 아홉 개가 있다. 앱의 파일은 지운다. 이름만 사이트별로 묶어 적고 값은 비워 둔다. 이름은 [structure.md](./structure.md) 의 "환경변수" 를 따른다. 값은 사용자가 넣는다.

- [ ] 사이트를 옮기는 커밋에서 그 사이트의 이름을 더했다. 예시 파일이 없던 사이트의 이름도 들어 있다
- [ ] 사이트별 환경변수 스키마와 `.env.example` 의 이름이 같다. `check:env` 가 검사하는 이름과도 같다
- [ ] 바꾸기 전의 이름과 `VERCEL` 로 시작하는 이름이 없다

Prettier:

- [x] 루트의 `quoteProps` 는 `consistent` 다. `feconfig-bhs` 를 쓰는 badge, blog, calendar, keyboard-studio, luck, storage, trip 이 이 값이라 바뀌는 줄이 적다
- [x] trip 만 쓰는 Tailwind 클래스 정렬 플러그인은 옮기지 않는다. `tailwindStylesheet` 는 파일 하나만 가리키므로 `bg-seam` 처럼 한 사이트에만 있는 클래스의 순서가 흔들린다
- [x] 포맷만 바꾸는 커밋을 파일 이동과 나눴다 (하지 않음: 파일을 옮기지 않고 새 자리에 다시 써서 포맷만 바꾸는 커밋이 없다)
- [x] CommonJS 로 쓴 설정 파일(blog, keyboard-studio, resume)이 남지 않았다. 루트가 `type: module` 이면 동작하지 않는다

ESLint:

- [x] trip 의 메모 금지 규칙에 `React.useMemo` 와 `React.useCallback` 도 넣었다. 지금은 이름으로 가져오는 것과 `React.memo` 만 막는다. 이 세 API 를 쓰는 코드는 없다
- [x] `docs/**`, `cloudflare/**`, 생성한 `sw.js` 를 검사에서 뺐다
- [x] 처음 lint 를 받는 badge, blog, keyboard-studio, luck, resume, trender 의 오류는 그 사이트를 옮길 때 고친다

TypeScript:

- [x] `include` 는 `src`, `tests`, `scripts`, `next.config.ts` 다. `docs` 와 `cloudflare` 는 넣지 않는다. Bun 전용 코드와 다른 저장소를 읽는 코드가 있다
- [x] `exclude` 에 `.next/dev` 를 넣었다. 개발 서버가 만든 라우트 타입은 라우트를 지워도 남아 있어, 빼면 `typecheck` 와 `build` 가 없는 파일을 찾다가 실패한다. Next 가 `include` 에 넣는 줄은 그대로 둔다
- [x] 전역 선언 파일이 `include` 안에 있다: keyboard-studio 의 `jscad.d.ts`, trip 의 `world-atlas.d.ts`, `src/app/i18n/next-intl.d.ts`
- [x] `typecheck` 는 `next typegen` 을 먼저 실행한다. 새로 받은 저장소에는 라우트 타입이 없다
- [ ] `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noImplicitOverride` 는 luck 만 켜고 있다. 처음부터 전체에 켜면 calendar, keyboard-studio, trip 에서 오류가 난다. 켤지는 병합이 끝난 뒤 정한다
- [x] `PageProps`, `LayoutProps`, `RouteContext` 에 적은 경로를 `/sites/<사이트>/...` 로 고쳤다. blog 와 iidx-rank 가 쓴다
- [x] badge 의 `jsxImportSource`(`hono/jsx`)가 남지 않았다

`check-imports.ts`:

- [x] `apps/` 와 `packages/` 를 지우는 커밋보다 먼저 고쳤다. 지금 코드는 workspace 가 0개면 검사할 파일이 없어 통과한다
- [x] 건너뛰는 폴더를 없애고 `src`, `tests`, `scripts` 만 모두 읽는다. 전에는 경로 중간의 `vendor` 도 건너뛰어 trender 의 `app/vendor/` 와 `widgets/vendor/` 를 검사하지 않았다
- [x] `mock.module` 안의 경로도 계속 검사한다
- [x] `.mjs` 와 `.mts` 파일도 검사한다

## 모든 사이트: 패키지와 명령

버전이 갈린 패키지와 지울 패키지의 목록은 [structure.md](./structure.md) 의 "루트 설정과 패키지" 에 있다. 여기에는 그 목록에 없는 것을 적는다.

| 명령 | 하는 일 |
| --- | --- |
| `build` | `next build` 다음에 `scripts/scan-cropper/build-pwa.ts` |
| `typecheck` | `next typegen` 다음에 `tsc --noEmit` |
| `test` | `bun test --parallel` |
| `format`, `format:check` | 쓰기와 검사를 나눈다 |
| `db:generate:<사이트>`, `db:migrate:<사이트>` | `drizzle/<사이트>` 만 다룬다 |
| `db:seed:<사이트>`, `admin:set:trip`, `db:seed-admins:iidx-rank` | 사이트 이름을 붙인다 |
| `check:imports`, `check:env` | import 규칙, 모든 사이트의 환경변수 검사 |
| `prepare:deploy` | 배포 전 작업을 차례로 실행. 순서는 [서버 문서](./shared/server-infra.md) |

- [x] resume 의 `format` 은 검사이고 calendar, scan-cropper, storage, trip 의 `format` 은 쓰기다. 이름을 그대로 합치지 않는다
- [x] 개발 서버의 포트는 하나다. 지금 resume 은 9090, trender 는 29992 를 쓴다. 사이트는 `<사이트>.localhost` 로 고른다
- [x] trip 의 `db:seed` 와 `admin:set` 은 `--conditions=react-server` 를 유지한다
- [x] trender 의 `db:push`, `db:pull` 과 luck 의 `db:push` 는 옮기지 않는다
- [x] 코드에서 쓰지 않아 지울 후보: `@dnd-kit/utilities`(calendar, storage), `@dnd-kit/sortable`(storage), `@eslint/eslintrc`(calendar, storage), `@testing-library/jest-dom`(calendar, luck, storage, trip), `@testing-library/user-event` 와 `@tiptap/extension-link`(trip), `rehype-raw`(trender), `@jscad/dxf-serializer`(keyboard-studio). 지우기 전에 한 번 더 검색한다 (`@dnd-kit/utilities` 와 `@dnd-kit/sortable` 은 쓰는 곳이 있어 남겼다)
- [x] 쓰지 않아 보여도 남길 것: `@codemirror/lint`(편집기 묶음의 peer), `@tiptap/extension-text-style`(file-handler 의 peer), `@sharpening/scrollbar-toc`(`@sharpening/core` 의 peer), `babel-plugin-react-compiler`
- [x] `server-only` 를 루트에 선언했다. iidx-rank 는 선언 없이 쓰고 있다
- [x] `pretendard` 를 루트에 선언했다. 지금은 blog 에만 있고, 없으면 OG 이미지에서 드문 한글만 조용히 빠진다
- [x] `radix-ui` 가 한 벌만 설치된다. keyboard-studio 의 하위 메뉴는 Sharpening 의 메뉴와 같은 context 를 써야 동작한다

## 모든 사이트: 테스트

| 사이트 | 지금 위치 | 파일 | 새 자리 |
| --- | --- | --- | --- |
| badge | `tests/` | 10 | badge 절 |
| blog | 없음 | 0 | 없음 |
| calendar | `tests/` | 12 | calendar 절 |
| iidx-rank | 소스 옆 `__tests__/` | 32 | `tests/<레이어>/iidx-rank/` 와 공통 |
| keyboard-studio | 소스 옆 | 31 | `tests/{entities,shared}/keyboard-studio/` |
| luck | `tests/` | 10 | `tests/<레이어>/luck/` |
| resume | 없음 | 0 | 없음 |
| scan-cropper | 소스 옆 | 8 | `tests/shared/scan-cropper/` |
| storage | `tests/` | 18 | storage 절 |
| trender | `tests/` | 3 | trender 절 |
| trip | `tests/` | 94 | `tests/<레이어>/trip/` 와 공통 |

라우트 테스트는 `tests/app/<사이트>/` 에 둔다. 시험 자료는 `tests/fixtures/<사이트>/`, 도우미는 `tests/support/<사이트>/`, 여러 사이트가 쓰는 도우미는 `tests/support/` 바로 아래에 둔다.

조사할 때 잰 값은 아래와 같다. 병합한 뒤의 수와 비교한다.

- keyboard-studio 를 코드 수정 없이 `bun test` 로 돌렸을 때 409개 통과, 2개 건너뜀. 건너뛴 것은 KiCad 가 있어야 하는 시험이다
- iidx-rank 242개, scan-cropper 54개 통과. calendar 의 preload 를 붙여도 같다
- trip 의 preload 하나로 calendar, iidx-rank, luck, scan-cropper, storage, trender, trip 의 177개 파일을 한 번에 돌렸을 때 1,208개 통과
- badge 는 빌드 산출물이 없으면 2개가 실패한다. 옮기지 않는 시험이다

확인할 것:

- [x] `tests/setup.ts` 는 happy-dom 을 한 번만 등록한다. 앱의 setup 두 개를 이어 붙이면 두 번째 등록에서 모든 테스트가 실패한다
- [x] 등록할 때 trip 의 옵션을 쓴다: 주소 `http://localhost:3000/`, `disableChildFrameNavigation`
- [ ] `server-only` 대체를 공통 setup 에 두고, 테스트 파일에 따로 적은 것(iidx-rank 의 `profile.dto.test.ts`)을 지웠다
- [x] `afterEach(cleanup)` 이 공통 setup 에 있다. luck 의 표와 번호 시험, trip 의 개발자 안내 시험에는 없다. Bun 에서는 Testing Library 의 자동 정리가 처음 가져온 파일에서만 동작했다
- [x] DOM 없이 돌던 badge, iidx-rank, keyboard-studio, scan-cropper, trender 의 시험을 새 preload 로 모두 다시 돌렸다. `fetch`, `Request`, `Response`, `Blob` 이 happy-dom 것으로 바뀐다
- [x] next-intl 모의는 부르는 사이트의 문구를 읽고 실제 `createTranslator` 로 치환한다. 지금 trip 의 모의는 `{이름}` 만 바꿔서 따옴표 오류를 잡지 못하고, iidx-rank 의 `{count, number}` 를 그대로 내보낸다
- [x] `mock.module` 의 경로 문자열을 새 alias 로 바꿨다. 놓치면 모의가 걸리지 않고 실제 DB 모듈을 부른다. 대상은 33개 파일이고 trip 이 31개다
- [x] 같은 모듈을 파일마다 다른 모양으로 바꾸던 `motion/react` 모의를 `tests/support/` 의 하나로 모았다
- [ ] 화면 시험이 Sharpening 내부의 `data-slot` 이나 클래스 이름 대신 역할과 이름으로 찾는다. 옮기면서 마크업이 바뀌는 곳부터 고친다
- [x] 화면의 날짜를 확인하는 시험이 `TZ=UTC` 에서 통과한다. trip 의 `profile-header.test.tsx` 는 UTC 자정 값을 쓴다
- [x] 임시 폴더에 파일을 남기는 시험이 없다. keyboard-studio 의 세 파일이 쓰고 지우지 않는다

여러 사이트의 시험을 하나로 모으는 것은 아래와 같다. 원본의 기대값이 서로 다르면 새 모양에 맞게 고치고 이유를 커밋에 적는다.

| 새 시험 | 원본 |
| --- | --- |
| `tests/entities/ai/` | calendar `ai/api`, `ai/types` |
| `tests/features/ai-chat/` | calendar `ai-chat-message` |
| `tests/features/auth/` | trip `auth-form-errors` |
| `tests/features/account-menu/` | trip `user-menu` |
| `tests/features/app-shell/` | trip `nav-rail` |
| `tests/features/board/` | trip `post-header`, `post-row` |
| `tests/features/blocked-user-list/` | trip `blocked-users-section` |
| `tests/features/comment/` | trip `comment-form`, `comment-item` |
| `tests/features/profile-header/` | trip `profile-header` 의 이름과 소개 |
| `tests/features/rich-text/` | iidx-rank `rich-text-heading`, trip `rich-editor`, `rich-text-content` |
| `tests/shared/hooks/use-keyboard-shortcut.test.tsx` | storage 의 같은 이름 |
| `tests/shared/hooks/use-media-query.test.ts` | storage 의 같은 이름, trip `use-pointer` |
| `tests/shared/i18n/messages.test.ts` | storage `completeness`, trip `i18n/messages` |
| `tests/shared/lib/content-permission.test.ts` | trip `community.role` 의 작성자와 관리자 판정 |
| `tests/shared/lib/format-file-size.test.ts` | storage 의 같은 이름 |
| `tests/shared/lib/hex-color.test.ts` | keyboard-studio `kle-field` 의 색 부분 |
| `tests/shared/lib/image-file.test.ts` | iidx-rank `file-signature`, trip `upload-validation` 의 형식 판별 |
| `tests/shared/lib/is-admin-role.test.ts` | trip `auth.role` |
| `tests/shared/lib/math.test.ts` | keyboard-studio `kle-field` 의 범위 제한 |
| `tests/shared/lib/nav-active.test.ts` | trip 의 같은 이름 |
| `tests/shared/lib/pagination.test.ts` | iidx-rank `pagination`, `get-pagination-items`, `board-comments-page`, trip `pagination` |
| `tests/shared/lib/rich-text/` | iidx-rank `rich-text`, `rich-text-document`, trip `rich-text-document`, `rich-text-html`, `rich-text-sanitize` |
| `tests/shared/lib/search-params.test.ts` | iidx-rank `board-comments-query`, trip `search-param` |
| `tests/shared/lib/seo/` | iidx-rank `seo`, `json-ld-nodes` 의 직렬화, trip `seo`, `json-ld` 의 직렬화 |
| `tests/shared/lib/truncate-text.test.ts` | iidx-rank `comment-excerpt` |
| `tests/shared/server/pick-social-credentials.test.ts` | trip `auth-capabilities` |
| `tests/shared/server/read-json-body.test.ts` | trip `developer-api-handler` 의 본문 읽기 |
| `tests/shared/ui/` | trip `pagination-cells`, `profile-tabs`, `search-form`, `section-heading` |

calendar 와 storage 의 `utils.test.ts` 에 있는 `cn` 시험은 옮기지 않는다. Sharpening 의 `cn` 을 그대로 쓴다.

## 모든 사이트: CSS 와 정적 파일

공통 CSS 의 구성은 [structure.md](./structure.md) 의 "CSS, 글꼴, 아이콘" 에 있다. 사이트별 CSS 를 하나로 묶으면 안 되는 이유는 아래와 같다.

| 사이트 | `globals.css` 에 남길 것 | 다른 사이트에 섞이면 |
| --- | --- | --- |
| iidx-rank | 스크롤바 숨김, `scroll-padding`, `--iidx-*`, `checker-*` | 표의 스크롤바가 사라지고 목차 이동이 어긋난다 |
| resume | 435px 이하 글자 축소, 배경과 글꼴, 모션 규칙 | 모든 크기가 12.5% 줄고 모션이 꺼진다 |
| scan-cropper | `wide-flush-*` | 영향 없음 |
| trip | `--seam`, `--page-bar-top`, `dark` 변형, 링크 규칙 | 링크 줄바꿈과 어두운 테마가 달라진다 |
| trip 인쇄 | `@page`, `html`, `body`, `a` 규칙 | resume 의 인쇄 여백과 링크 색이 바뀐다 |
| trender | 없음. `.prose` 는 공통 본문 스타일로 바꾼다 | iidx-rank 의 게시글 모양을 덮는다 |

- [x] 사이트마다 root layout 이 자기 `globals.css` 하나만 가져온다. 다른 사이트의 CSS 가 같은 문서에 실리지 않는다
- [x] `source(none)` 과 `@source` 를 넣었다. 넣지 않으면 Tailwind 가 `docs`, `vendor`, 다른 사이트의 코드까지 읽는다. calendar 의 개발 CSS 에 점검 도구에만 있는 클래스가 들어간 것을 확인했다
- [x] `@source` 에 저장된 클래스 이름을 담은 파일이 들어 있다. calendar 의 그룹 색은 `bg-red-500` 같은 문자열로 hub 에 저장돼 있어 `src/shared/constants/event-color.ts` 가 빠지면 색이 사라진다
- [x] `--sp-font-mono` 를 바꾸는 규칙에는 글꼴 변수의 대체값이 있다. 변수를 붙이지 않은 화면에서 고정폭 글자가 본문 글꼴로 보이지 않는다
- [ ] 옮긴 뒤 CSS 가 바뀌지 않으면 `.next` 를 지우고 다시 본다. trender 에서 개발 서버가 옛 CSS 를 계속 내보낸 적이 있다
- [x] 이름이 같은 정적 파일을 `public` 최상위에 두지 않았다. `next.svg` 는 badge 와 iidx-rank, trip 의 내용이 다르다
- [x] blog 의 고정폭 글꼴 세 개(`apps/blog/assets/fonts/*.woff2`)는 `assets/fonts/`, OG 글꼴 두 개는 `assets/og/` 로 옮겼다. 라이선스 파일은 글꼴과 같은 폴더에 하나씩 둔다. 배포할 때 함께 들어가야 한다

## 모든 사이트: 바꾸면 안 되는 이름

방문자의 브라우저에 남은 값과 밖에서 부르는 주소다. 공통 코드로 바꾸면서 이름이 달라지면 설정이 사라지거나 링크가 끊긴다.

| 사이트 | 쿠키 | 브라우저 저장소 |
| --- | --- | --- |
| blog | 없음 | `bblog:editor-backup:<글 번호 또는 new>` |
| iidx-rank | `better-auth.*`, `NEXT_LOCALE`, `sidebar_state`, `iidx-anonymous-display` | `iidx-rank-theme`, `iidx:anonymous-display:v1`, `iidx:checker-touch-hint:v1`, `iidx:dashboard-comments-seen:v1:<사용자>` |
| scan-cropper | 없음 | `photo-scanner.locale`, 캐시 이름 앞부분 `photo-scanner-` |
| storage | `storage-locale` | `storage-zoom-level` |
| trip | `trip` 접두사의 로그인 쿠키, `trip_sidebar_state` | `trip-motion` |
| 테마를 켠 나머지 사이트 | 없음 | `theme` |

| 사이트 | 유지할 공개 주소 | 쓰는 곳 |
| --- | --- | --- |
| badge | `/api/image`, `/api/fonts`, `/static/icon/<이름>` | 외부 README |
| blog | `/article/<번호>.md`, `/feed.xml`, `/og/*` | 구독기, 공유 미리보기 |
| calendar | `/calendar`, `/login`, `/about` | 로그인 뒤 이동 |
| iidx-rank | `/import`, `/api/extension/session`, `/api/import/records` | 배포된 크롬 확장 프로그램 |
| iidx-rank | `/api/files/*` | 저장된 게시글의 이미지 |
| iidx-rank, trip | `/api/auth/callback/*` | 소셜 로그인 제공자에 등록한 주소 |
| keyboard-studio | `/#share=...` | 공유 링크 |
| luck | `/api/lotto/<회차>`, `/api/episodes`, `/og/<회차>`, `/episode/<회차>` | 외부 사용, 공유 미리보기 |
| resume | `/ko`, `/en`, `/jp` | 제출한 링크 |
| scan-cropper | `/sw.js`, `/sw-assets.json`, `/manifest.webmanifest`, `/icon.svg`, `/icons/*` | 설치한 앱 |
| storage | `/storage`, `/mypage` | 로그인 뒤 이동 |
| trip | `/s/<이름>`, `/api/v1/*`, `/u/<이름>` | 공유 링크, 외부 API 사용자 |

- [ ] 위 주소를 이전 사이트와 새 앱에서 한 번씩 불러 상태 코드와 형식을 비교했다
- [x] 응답, 링크, canonical, 복사한 공유 주소 어디에도 `/sites/` 가 나오지 않는다
- [x] 점이 있는 주소와 `/api` 도 proxy 를 거친다. 지금 iidx-rank, scan-cropper, trip 의 matcher 는 둘 다 뺀다

## 모든 사이트: 서버로 옮기면서 달라지는 것

- [x] 파일을 불러오는 순간 환경변수를 읽거나 DB 에 연결하지 않는다. 처음 쓸 때 만든다. 한 사이트의 값이 빠져도 전체 빌드와 다른 사이트가 멈추지 않는다. 지금 luck 의 `app.ts`, trip 의 인증 route, trender 의 DB 연결이 그렇게 되어 있다
- [x] 모듈 전역 변수에 요청이나 사용자의 데이터를 두지 않는다. resume 의 `QueryClient` 는 요청마다 새로 만든다
- [ ] 메모리 캐시에는 모두 상한과 만료를 둔다
- [x] hub 로 보내는 요청에는 hub 세션 쿠키만 담는다. 같은 도메인에 다른 쿠키가 있어도 함께 나가지 않는다
- [x] 인증 클라이언트는 `baseURL` 을 직접 받거나 현재 주소를 쓴다. better-auth 는 값이 없으면 환경변수를 읽어 다른 사이트의 주소를 쓸 수 있다
- [x] 같은 이름의 `authClient`, `getDb`, `QUERY_KEY`, `SITE_URL` 을 잘못 가져오지 않도록 사이트 것은 사이트 폴더에만 둔다
- [x] 오늘 날짜와 주의 시작은 시간대를 정해서 계산한다. 서버는 UTC 다. calendar 의 첫 화면, trip 의 커뮤니티 첫 화면, luck 의 회차 생성 스크립트가 서버의 시간대를 따른다
- [x] `dayjs.locale` 로 전역 언어를 바꾸는 코드가 없다. 한 사이트가 바꾸면 calendar 의 요일과 trip 의 날짜 표기가 함께 바뀐다
- [x] `maxDuration` 은 서버에서 효과가 없다. 오래 걸리는 외부 호출에는 코드에 시간 제한을 둔다
- [x] 올리는 파일과 큰 본문은 크기 상한을 nginx 와 route 양쪽에 둔다
- [x] 오류 화면과 없음 화면은 번역 provider 밖에서도 그려진다. 문구를 속성으로 받는다
- [x] `window` 에 거는 단축키는 그 기능이 있는 화면에서만 켠다. 겹치는 키: `d`(calendar, trip 의 테마), Ctrl 또는 Cmd 와 B(iidx-rank, trip 의 사이드바), Z 와 Y(keyboard-studio), S(trip 의 저장), Delete 와 F2(storage)
- [x] 사이드바의 B 단축키는 글 편집기 안에서 동작하지 않는다. 굵게 단축키와 같은 키다
- [x] 스크롤 표시, 맨 위로 버튼, 알림 영역은 사이트의 provider 한 곳에서만 그린다

전환하기 전에 갖춰야 하는 요구사항이다.

- [x] 외부 프로그램을 실행하는 주소, 그림을 만드는 주소, 외부 API 를 부르는 주소에는 요청 수와 동시 실행 수의 상한이 있다
- [x] 사용자가 준 주소를 서버가 가져오는 기능은 `http` 와 `https` 만 받고, 내부 주소와 이동을 막고, 크기와 시간을 제한한다 (서버가 사용자의 주소를 가져오는 기능이 없다)
- [x] 파일 이름이나 경로에 쓰는 값은 허용 목록으로 검사한다
- [x] 사용자가 만든 SVG 와 HTML 을 돌려주는 응답에는 `nosniff` 와 CSP 가 있고, 해당 사이트의 Host 에서만 열린다
- [x] Server Action 은 받은 값을 스키마로 검사한다. 경로나 태그 이름을 문자열로 받지 않는다

## 화면 점검 도구 (calendar, storage)

두 앱의 `docs/utils/sharpening-visual-qa/` 에 같은 구조의 도구가 한 벌씩 있다. `docs/utils/visual-qa/` 하나로 합치고 사이트를 인자로 고른다. 병합 전후의 화면 비교(PROCESS 의 D1)에 모든 사이트가 쓴다.

| 새 자리 | 원본 |
| --- | --- |
| `lib.mjs` | 두 앱의 `lib.mjs`. storage 판을 바탕으로 한다 |
| `shot.mjs` | 두 앱의 `shot.mjs`. storage 판을 바탕으로 한다 |
| `matrix.mjs`, `probe-radius.mjs`, `crop.py`, `linescan.py` | storage |
| `smoke.mjs`, `zoom.mjs`, `example-check.mjs` | calendar |
| `start-servers.sh`, `stop-servers.sh`, `restart-mock.sh` | 두 앱. 종료는 storage 판, 포트 점유 확인은 calendar 판 |
| `package.json` | 두 앱. 이름만 다르다 |
| `mock-api/server.ts`, `mock-api/session.ts` | 두 앱의 `mock-api.ts.txt` 에서 공통 부분 |
| `mock-api/calendar.ts`, `mock-api/ai.ts` | calendar 의 `mock-api.ts.txt` |
| `mock-api/drive.ts` | storage 의 `mock-api.ts.txt` |
| `calendar/` | `screens.mjs`, `checks-*.mjs` 3개, `final-shots.mjs`, `selfcheck.mjs`, `lib.mjs` 의 선택자 |
| `storage/` | `screens.mjs`, `checks-features.mjs`, `lib.mjs` 의 브랜드와 트리 선택자 |

옮기지 않고 지울 것:

- calendar: `probe-ai-mk.mjs`, `probe-fallback-out-of-month.mjs`, `probe-shell.mjs`, `probe-tint-opacity.mjs`
- storage: `probe-dblclick.mjs`, `rv-mobile-focus.mjs`, `verify/probe-a.mjs`, `verify/probe-b.mjs`
- storage 의 `p0-check.mjs` 는 테마 우선순위와 맨 위로 버튼 확인만 공통 확인으로 옮기고 지운다

병합을 시작하기 전에 할 일:

- [x] 지금 앱으로 두 도구를 한 번 실행해 기준 결과를 남긴다. 모노레포로 옮긴 뒤 다시 돌린 기록이 없다 (하지 않음: 옛 앱과의 비교는 local-hub 가 한다)
- [x] `start-servers.sh` 에 저장소 경로를 직접 준다. 기본값이 옛 레포라 오류 없이 옛 앱을 띄우고 잴 수 있다
- [x] calendar 의 `checks-shell.mjs` 에 적힌 달(2026년 11월부터 2027년 1월)을 오늘 날짜에서 계산하게 고친다. 2027년 1월부터 앱과 무관하게 실패한다
- [x] calendar 의 `selfcheck.mjs` 가 오늘을 브라우저와 같은 시간대로 구한다. 지금은 UTC 라 한국 시각 0시부터 9시까지 하루 어긋난다

합치면서 고칠 것:

- [x] `localhost` 만 허용하는 조건, 쿠키의 도메인, 오류를 모으는 호스트를 `<사이트>.localhost` 로 바꿨다. 그대로 두면 요청이 막히거나 실패를 세지 않는다
- [x] 모의 API 의 CORS 허용 주소와 `start-servers.sh` 의 환경변수 이름(`NEXT_PUBLIC_HUB_API_URL`, `HUB_API_URL`, `NEXT_PUBLIC_HUB_UPLOAD_URL`)을 바꿨다
- [x] 기본 테마(calendar 는 dark, storage 는 light), 화면 크기 목록, 언어 쿠키를 사이트 설정으로 뺐다
- [x] 모의 세션의 이름과 이메일은 예시 값만 쓴다
- [x] 문구는 번역 파일에서 읽는다. storage 도구 두 곳에 한국어 문구가 손으로 복사돼 있다
- [x] 클래스 이름과 DOM 순서로 찾던 선택자를 역할, 이름, `data` 속성으로 바꿨다. 셸과 머리글을 공통으로 바꾸면 화면이 정상이어도 실패한다
- [x] 조건이 느슨한 확인 두 개를 고쳤다: calendar 의 버튼 가운데 정렬은 여백이 0보다 큰지만 보고, 모바일 시트는 대화상자가 닫히지 않아도 통과한다
- [ ] storage 모의 API 를 hub 의 실제 동작에 맞췄다. hub 는 `limit` 이 100을 넘으면 거절하고, `folderId` 가 없으면 모든 폴더의 파일을 돌려준다
- [ ] 고치기로 한 문제를 정답으로 확인하는 항목(storage 의 `bar-stays-on-emptied-page`)은 고칠 때 함께 바꾼다
- [x] 결과와 캡처를 저장소 밖이나 Git 에서 뺀 폴더에 쓴다
- [x] `.txt` 로 둔 모의 API 를 `.ts` 로 되돌렸다. `docs` 를 타입 검사와 lint 에서 빼야 한다

## keyboard-studio

환경변수와 로그인이 없어 뼈대를 확인하는 첫 사이트다.

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/` | `src/app/sites/keyboard-studio/` |
| `widgets/` | `src/widgets/keyboard-studio/` |
| `features/keyboard/`, `features/viewer3d/` | `src/features/keyboard-studio/` 의 같은 폴더 |
| `entities/{kle,pcb,plate,sch}/` | `src/entities/keyboard-studio/` 의 같은 폴더 |
| `lib/server/kicad.ts` | `src/shared/keyboard-studio/server/kicad.ts` |
| `lib/kle-field.ts`, `lib/legend-fit.ts`, `lib/zip.ts` | `src/shared/keyboard-studio/lib/` |
| `lib/types/jscad.d.ts` | `src/shared/keyboard-studio/lib/jscad.d.ts` |
| `ui/dropdown-submenu.tsx`, `ui/resizable.tsx` | `src/shared/keyboard-studio/ui/` |
| `scripts/*.mjs` | `scripts/keyboard-studio/` |
| `vendor/{footprints,symbols,3dmodels}/` | `vendor/keyboard-studio/` 의 같은 폴더 |

`kle`, `pcb`, `plate` 는 서로를 가져온다. 나눠 옮기지 않고 한 번에 옮긴다. 옮긴 뒤 `check:imports` 의 순환 검사에 걸리면 함께 쓰는 타입을 한 파일로 뺀다.

테스트:

- `entities/` 의 27개는 `tests/entities/keyboard-studio/{kle,pcb,plate,sch}/`, `lib/` 의 3개는 `tests/shared/keyboard-studio/lib/` 로 옮긴다. `vitest` 를 `bun:test` 로, alias 를 새 이름으로 바꾸면 된다
- `lib/pcb-preview-bounds.test.ts` 는 `widgets` 를 가져온다. `widgets/pcb-panel.tsx` 의 `buildPcbPreview` 를 `src/entities/keyboard-studio/pcb/pcb-preview.ts` 로 옮기고 시험도 `tests/entities/keyboard-studio/pcb/` 에 둔다
- `kicad-export.test.ts` 와 `render-e2e-payloads.test.ts` 는 `generate-kicad.test.ts` 에 합친다. 임시 폴더에 파일을 쓰는 부분은 버린다. `PCB_SCRATCH_DIR` 도 함께 없어진다
- `generate.fixtures.ts` 는 `tests/fixtures/keyboard-studio/` 로 옮긴다. JSON 문자열을 그대로 비교하므로 다시 포맷하지 않는다
- 여러 파일에 복사된 `makeKey`, `makeKeyboard`, `findPreset` 과 괄호 짝 검사는 `tests/support/keyboard-studio/` 로 모은다
- 괄호 짝 찾기(`findMatchingParen`)는 생성 스크립트 두 개, `generate-kicad.ts`, 시험에 따로 있다. `src/entities/keyboard-studio/kicad/s-expression.ts` 하나로 모은다

지울 것. `vendor` 의 파일은 사용자 확인을 받고 지운다.

- `SW_Cherry_MX_Plate*.kicad_mod` 30개. 플레이트 구멍은 코드가 계산하고 생성 스크립트도 읽지 않는다
- `MountingHole.pretty/`, `ESP32-C3_SuperMini.pretty/`, `ESP32-C3_SUPERMINI_SMD.kicad_sym`. 읽는 코드가 없다
- `vitest.config.ts`, `app/globals.css` 의 공통 부분
- 지울 후보: `Wire_Pads.pretty/` 와 `WIRE_PADS_1X12_FOOTPRINT`. 시험과 생성 스크립트만 쓴다
- 줄일 후보: 핫스왑 풋프린트에서 4u 이상과 ISO Enter. 크기는 3u 까지만 골라 생성 데이터에만 들어간다

확인할 것:

- [ ] `kicad.ts` 가 읽는 3D 모델 경로를 `vendor/keyboard-studio/3dmodels` 로 고쳤다. 폴더가 없으면 오류 없이 스위치 모델만 빠지므로 렌더 결과를 눈으로 본다. 경로는 고쳤다. KiCad 가 없어 렌더 결과는 보지 못했다
- [x] 실행 이미지에는 `3dmodels` 만 넣었다. `footprints` 와 `symbols` 는 실행 중에 읽지 않는다. 빌드한 `.next/standalone` 에서 확인했다
- [x] 생성 스크립트 두 개의 입력과 출력 경로를 고쳤다. 스크립트 위치의 상위 폴더를 앱 루트로 본다. 고치지 않으면 엉뚱한 곳에 파일을 만든다
- [x] `build-footprints.mjs` 가 설치된 KiCad 의 파일을 `vendor` 로 복사하는 단계를 별도 명령으로 나눴다. 실행한 컴퓨터마다 결과가 달라진다. `copy-kicad-sources.ts` 다. KiCad 가 없어 실행해 보지 못했다
- [x] `build-symbols.mjs` 는 KiCad 를 설치한 Mac 에서만 돈다. CI 와 이미지 빌드에 넣지 않았다. 지금은 `vendor` 만 읽으므로 KiCad 가 없어도 된다. CI 에 넣지 않은 것은 같다
- [x] 생성 스크립트 끝에서 Prettier 를 돌린다. 다시 만든 `footprint-data.ts` 의 diff 가 0줄이다
- [ ] `vendor/keyboard-studio` 에 풋프린트, 심볼, 3D 모델의 출처와 라이선스를 적었다. 재배포 조건을 확인한다. 적었지만 `mx_switch.step` 의 출처를 모른다
- [x] 화면 전체를 `ssr: false` 로 늦게 불러오는 구조를 유지했다. 풋프린트 문자열 302KB 와 three, CodeMirror, JSCAD 가 다른 사이트의 번들에 섞이지 않는다. 빌드 결과에서 세 묶음 모두 어느 화면의 처음 목록에도 없다
- [x] 공유 링크의 접두사 `#share=` 를 유지했고, 이전에 만든 링크가 열린다. 배열은 링크에만 있고 서버에 저장하지 않는다. 옛 앱에서 만든 링크를 열어 봤다
- [x] 화면 나누기의 `defaultSize` 와 `minSize` 를 `'32%'` 같은 문자열로 바꾸고 폭을 확인했다. 설치된 버전의 문서는 숫자를 픽셀로 읽는다고 적었다. 화면으로 재현하지는 않았다
- [x] JSON 편집기는 편집기 테마를 실행 중에 `style` 로 넣는다. 사이트의 CSP 가 이것을 막지 않는다. 이 사이트는 CSP 를 보내지 않는다
- [x] 테마 provider 를 한 곳에만 뒀다. `next-themes` 는 바깥에 provider 가 있으면 안쪽 설정을 무시한다
- [x] 키보드 단축키 `d` 가 켜지지 않았다. 배열 편집 화면은 입력 요소가 아니라서 누를 때마다 테마가 바뀐다
- [x] 렌더 주소의 요구사항은 [서버 문서](./shared/server-infra.md) 의 "KiCad 렌더 요청" 을 따른다
- [ ] Linux 에서 KiCad 의 기본 3D 모델 위치를 찾는다. 지금은 macOS 앱의 폴더 구조로 계산한다. `share/kicad/3dmodels` 도 찾게 했다. 실제 Linux 에서는 확인하지 못했다

이전부터 있던 문제다. 모두 고쳤다. KiCad 에서 여는 확인은 남아 있다. 지금의 규칙은 [사이트 문서](../sites/keyboard-studio.md)에 있다.

- 핫스왑을 골라도 1u, 1.25u, 1.75u, 2.75u 만 소켓 패드로 나오고 나머지 크기는 납땜 패드다. 화면은 모두 소켓으로 그린다
- 2u 이상의 납땜 풋프린트에는 스태빌라이저 구멍이 이미 있는데 생성기가 같은 자리에 하나를 더 넣는다
- 로터리 엔코더는 축이 아니라 A 패드를 키 중심에 놓아 플레이트 구멍과 어긋난다
- 보드는 KiCad 8 형식으로 적고 풋프린트는 KiCad 10 형식을 담는다. 이전 버전에서 열리는지 확인하지 못했다
- 다이오드의 3D 모델은 KiCad 9 의 환경변수를 쓴다. 10 에서는 찾지 못할 수 있다

## resume

인쇄해서 제출하는 이력서라 배치를 바꾸지 않는다.

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/layout.tsx`, `app/[lang]/layout.tsx` | `src/app/sites/resume/[lang]/layout.tsx` 하나 |
| `app/page.tsx` | 없음. `src/app/sites/resume/route.ts` 의 영구 이동으로 바꾼다 |
| `app/[lang]/page.tsx`, `app/sitemap.ts`, `app/globals.css` | `src/app/sites/resume/` 의 같은 위치 |
| `app/[lang]/opengraph-image.tsx` | `src/app/sites/resume/og/[lang]/route.tsx` |
| `features/{resume,common,edit}/` | `src/features/web-resume/`. 관리 화면이 함께 쓴다 |
| `widgets/layout/go-to-top.tsx` 의 언어 링크 | `src/features/resume/language-switch/`. resume 만 쓴다 |
| `entities/web-resume/` | `src/entities/web-resume/` |
| `entities/session/` | 없음. `src/entities/auth/` 를 쓴다 |
| `widgets/` 의 나머지 | `src/widgets/resume/` |

`features/resume/` 의 일곱 파일이 `features/edit/` 의 `editable-text.tsx` 나 `edit-icon-button.tsx` 를 가져온다. 공통 폴더가 사이트 폴더를 가져오지 않게 한 폴더로 함께 옮긴다. `src/features/resume/` 에는 언어 링크, 공유 그림, 구조화 데이터만 둔다.

지울 것: `components.json`, `app/tanstack-query-provider.tsx`, `shared/ui/{button,separator}.tsx`, `features/theme/virtual-scroll.tsx`(공통 스크롤 표시를 쓴다), Vercel 통계 패키지와 그 태그.

옛 앱에는 테스트가 없다. 결정과 확인한 결과는 [resume 문서](../sites/resume.md)에 있다.

확인할 것:

- [x] `html` 과 `body` 를 그리는 layout 이 하나다. 지금은 바깥 layout 에 `html` 이 없어 404 화면이 깨진다
- [x] `/` 를 열면 `src/app/sites/resume/route.ts` 가 `/ko` 로 영구 이동시킨다. route handler 는 root layout 이 필요 없어 `[lang]` 밖에 둘 수 있다. 페이지로 두면 root layout 이 하나 더 필요하다
- [x] `[lang]/not-found.tsx` 의 홈 링크 문구는 새로 적은 것이다. 이력서의 문구와 맞는지 본다. 설명 문구는 없다
- [x] 이동할 주소에 `/sites/` 가 없다. 영구 이동은 브라우저에 오래 남으므로 resume 의 Host 에서만 나간다
- [x] `html` 의 팔레트, 밝은 테마, 모서리 속성을 유지했다. Sharpening 토큰은 테마가 없으면 어두운 값이라 하나라도 빠지면 이력서가 어둡게 보인다
- [x] 테마 전환과 테마 provider 를 넣지 않았다
- [x] `globals.css` 에서 `@sharpening/core/theme` 과 `@sharpening/css/components` 를 가져오고 `reset` 은 가져오지 않는다. `reset` 이 들어오면 본문이 12px 이 되고 줄바꿈 규칙이 바뀐다
- [x] 글꼴 변수는 `--sp-font-sans` 로 다시 정의했다. `@sharpening/core/theme` 으로 바꾸면 `--font-sans` 만 바꾼 값은 듣지 않아 Pretendard 로 바뀐다
- [x] 435px 이하에서 글자를 줄이는 규칙이 resume 의 문서에만 걸린다
- [x] 언어 링크와 맨 위로 버튼은 현재 언어를 속성으로 받는다. 주소의 첫 칸을 읽으면 서버에서는 `sites` 가 나온다
- [ ] 편집 화면의 공통 조각이 견본과 같은 모양이다.
- [x] 세 언어 화면, layout, sitemap 이 빌드 중에 hub 를 부르지 않는다. 지금은 hub 에 닿지 않으면 빌드가 실패한다
- [x] layout 의 `generateStaticParams` 와 `dynamicParams` 를 옮기지 않았다. 화면은 요청마다 그리고 hub 에서 읽은 데이터만 60초 저장한다. `generateStaticParams` 가 빈 배열이면 화면도 첫 요청에서 저장되지만 `/xx` 처럼 모르는 언어의 404 가 주소마다 1년 저장된다. 세 언어를 적으면 빌드 중에 hub 를 부른다
- [x] 관리 화면에서 이력서를 저장하면 `web-resume` 태그를 비운다. 지금은 최대 60초 늦게 바뀐다
- [x] 저장한 직후 이전 값이 보이지 않고, 입력하는 동안 포커스가 유지된다. 편집 중인 값을 React `key` 에 넣는 파일이 여섯 개다: `additional-experience.tsx`, `introduce.tsx`, `section.tsx`, `skills.tsx`, `work-experience.tsx`, `widgets/resume.tsx`
- [x] 이전과 새 앱에서 세 언어의 PDF 를 만들어 쪽 나눔과 줄바꿈을 비교했다
- [x] 저장된 데이터의 키와 주소 `/jp` 를 그대로 뒀다

## scan-cropper

오프라인으로 동작하는 앱이라 정적 파일과 서비스 워커가 가장 위험하다.

| 지금 위치 | 새 자리 |
| --- | --- |
| `src/app/[locale]/` | `src/app/sites/scan-cropper/[locale]/` |
| `src/app/manifest.ts` | `src/app/sites/scan-cropper/manifest.webmanifest/route.ts` |
| `src/widgets/`, `src/features/` | `src/widgets/scan-cropper/`, `src/features/scan-cropper/` |
| `src/shared/lib/` | `src/shared/scan-cropper/lib/` |
| `src/shared/types/image.ts` | `src/shared/scan-cropper/lib/image.type.ts` |
| `src/shared/constants/scanner.ts` | `src/shared/scan-cropper/constants/scanner.ts` |
| `src/shared/i18n/messages/*.ts` | `src/shared/scan-cropper/messages/{ko,ja,en}.json` |
| `src/shared/i18n/{error-keys,scan-mode-keys}.ts` | `src/shared/scan-cropper/i18n/` |
| `src/shared/ui/pwa-registration.tsx` | `src/features/scan-cropper/pwa-registration/` |
| `scripts/{build-pwa,generate-assets}.ts`, `scripts/sw-template.js` | `scripts/scan-cropper/` |
| `public/{icons,og,screenshots}/`, `public/apple-touch-icon.png` | `public/sites/scan-cropper/` 의 같은 위치 |
| `src/app/icon.svg` | `public/sites/scan-cropper/icon.svg` |

`error-keys.ts` 와 `scan-mode-keys.ts` 는 오류 코드와 촬영 방식을 번역 키로 잇는 표다. `document-scanner.tsx` 와 `save-panel.tsx` 가 쓴다. 같은 폴더의 `messages.ts` 와 `translator.ts` 는 옮기지 않는다. 키 타입과 나머지 파일은 [언어 문서](./shared/theme-locale.md) 를 따른다.

테스트 8개는 `tests/shared/scan-cropper/lib/` 로 옮긴다. 네 디코더 시험(hdr, pnm, qoi, tga)에 복사된 바이트 도우미는 `decode-pnm.test.ts` 의 `bytesOf` 를 기준으로 `tests/support/scan-cropper/bytes-of.ts` 하나로 모은다.

지울 것: `.vercelignore`, `vercel.json`, `src/instrumentation.ts`, `src/app/globals.css` 의 슬라이더 규칙(`.range-edge`. Sharpening `Slider` 로 바꾼 뒤), Vercel 통계와 추적 패키지, `@tailwindcss/turbopack` 규칙, `partialPrefetching`.

옮겼다. 결정과 남은 위험은 [scan-cropper 문서](../sites/scan-cropper.md)에 있다.

서비스 워커에서 확인할 것:

- [x] `build-pwa.ts` 가 `.next/static` 전체가 아니라 이 사이트 라우트의 파일만 목록에 넣는다. 동적으로 불러오는 HEIC 와 TIFF 해석 코드도 들어 있다. 이 사이트의 화면에서 따라간 파일만 모으고 해석 코드가 들어 있는 것은 확인했다. 모두 합친 빌드에서 다른 사이트의 코드가 섞이지 않은 것도 확인했다
- [x] 버전을 빌드 번호가 아니라 저장 목록의 해시로 만든다. 다른 사이트만 고친 배포에서 방문자가 모두 다시 받지 않는다
- [x] `build-pwa.ts` 와 `generate-assets.ts` 의 입력과 출력 경로를 고쳤다. 파일이 없으면 조용히 넘어가 빈 목록이 만들어지므로 개수를 확인한다
- [x] 이미지를 만들 때 이 단계 뒤의 `public` 을 복사한다
- [x] `sw-template.js` 에서 `/_next/static/immutable/` 과 `/_vercel/` 처리를 지웠다. Vercel 에서만 쓰던 주소라 남기면 파일마다 404 요청이 하나씩 더 나간다
- [x] 캐시 이름 앞부분 `photo-scanner-` 를 유지했다. 이전 캐시를 지우는 조건이다
- [x] 이전 버전을 설치한 브라우저로 열어 새 서비스 워커로 바뀌는지 봤다. `/sw.js` 가 200 이어야 바뀐다
- [x] manifest 의 `id`, `start_url`, `scope` 가 `/` 다. 이미 설치한 앱이 이어진다
- [x] `/sw.js` 와 `/manifest.webmanifest` 가 다른 도메인에서는 404 다

나머지 확인할 것:

- [x] CSP 에 `img-src blob:` 과 `worker-src blob:` 이 남아 있다. `'unsafe-eval'` 은 HEIC 해석기가 쓰므로 뺄 수 없다
- [x] HSTS 와 `upgrade-insecure-requests` 가 새 서버의 응답에 있다. 지금은 Vercel 환경변수로 켜진다
- [x] 영어는 `/`, 한국어와 일본어는 `/ko` 와 `/ja` 다. `/en` 을 `/` 로 보내는 영구 이동은 이 Host 에서만 나간다. iidx-rank 와 trip 에서 `/en` 은 실제 주소다
- [x] 사진을 연 상태에서 언어를 바꾸면 주소를 옮기지 않고 문구만 바뀐다. 사진이 사라지지 않는다
- [x] 설치 안내 화면에서 바꾼 언어도 저장된다
- [x] `wide-flush-*` 를 지웠다. 승인된 화면에는 1600px 틀이 없다. 1024, 1440, 1920, 2560px 에서 첫 구역의 여백은 24px 이고 겹친 세로선이 없다
- [x] 머리글의 소스 링크를 이 레포로 바꿨다. 지금은 병합하기 전의 레포를 가리킨다
- [x] 설치 안내 문구에 적힌 도메인이 세 언어에서 맞다
- [x] `html` 의 warm 팔레트와 밝은 테마를 유지했다. 이 사이트만 값이 다르다
- [x] `[locale]` 폴더가 사이트 폴더 안에 있다. `app` 최상위에 두면 다른 사이트의 첫 경로를 언어로 받는다
- [x] layout 에 `generateStaticParams` 와 `dynamicParams = false` 가 있다. 앞의 것이 없으면 정적이던 화면을 요청마다 그린다. 뒤의 것이 없으면 `/x.png` 같은 없는 파일의 404 가 주소마다 1년 저장된다
- [x] 옮긴 `/`, `/ko`, `/ja` 와 `/pwa` 의 응답이 `x-nextjs-cache: HIT` 다

## calendar

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/` | `src/app/sites/calendar/` |
| `entities/calendar/` | `src/entities/hub-calendar/` |
| `entities/ai/` | `src/entities/ai/`, 일정 문맥만 `src/entities/calendar/ai-context.ts` |
| `features/calendar/`, `features/ai-chat/` | `src/features/calendar/` 와 공통 |
| `widgets/` | `src/widgets/calendar/` |
| `shared/hooks/use-calendar.ts`, `shared/constant/calendar.ts` | `src/features/calendar/` |
| `shared/lib/calendar-utils.ts` | 격자는 `src/features/calendar/month-grid/`, 날짜는 `src/shared/lib/date-only.ts` |
| `shared/constant/color.ts` | `src/shared/constants/event-color.ts` |
| `shared/constant/marketing.ts` | `src/shared/calendar/constants/` |
| `shared/constant/caldav.ts` | 없음. `src/features/caldav-profile-dialog/caldav-profile-dialog.tsx` 안에 넣는다 |
| `shared/lib/i18n.ts` | `src/shared/calendar/messages/` |

`caldav.ts` 는 연결 정보 대화상자만 쓴다. 이 대화상자는 관리 화면도 쓰는 공통 파일이라 상수를 calendar 폴더에 두지 않는다.

정한 것과 함정은 [calendar 문서](../sites/calendar.md) 에, 자세한 모양은 [일정 문서](./shared/calendar-schedule.md) 와 [AI 문서](./shared/ai.md) 에 있다.

| 지금 시험 | 새 자리 |
| --- | --- |
| `entities/ai/api`, `entities/ai/types` | `tests/entities/ai/` |
| `entities/ai/context` | `tests/entities/calendar/` |
| `entities/calendar/api` | `tests/entities/hub-calendar/` |
| `features/calendar/lib/event-schema` | `tests/entities/hub-calendar/` |
| `features/calendar/lib/calendar-utils`, `grid-range` | `tests/features/calendar/month-grid.test.ts` 와 `tests/shared/lib/date-only.test.ts` |
| `features/calendar/lib/i18n` | `tests/shared/calendar/messages.test.ts` |
| `features/ai-chat/ai-chat-message` | `tests/features/ai-chat/` |
| `features/ai-chat/ai-chat-panel` | `tests/features/calendar/` |

지울 것: `tests/mock/` 의 세 파일과 `mock-calendar-service.test.ts`(가짜 구현만 시험한다), `tests/shared/lib/utils.test.ts`, 쓰는 곳이 없는 `isSameDay` 와 `generateId` 와 그 시험.

확인할 것:

- [x] `cacheComponents` 를 끈 뒤에도 달력의 뼈대가 먼저 나온다. 지금은 미리 만든 껍데기이고, 끄면 요청마다 내려보내는 `Suspense` 화면이 된다
- [x] `/calendar` 를 떠났다 돌아왔을 때 보던 달과 AI 대화가 어떻게 되는지 이전과 비교했다. 이 설정이 켜져 있을 때만 이전 화면의 상태를 남겨 둔다. 이제 이번 달과 빈 대화로 시작한다
- [ ] nginx 가 `Host` 를 그대로 넘긴다. 쓰기 요청이 `origin` 과 `Host` 를 비교하므로 바뀌면 저장과 삭제가 모두 거절된다
- [x] 보호하는 주소(`/calendar`)는 내부 경로로 바꾸기 전의 공개 주소로 판정한다
- [x] 세션 확인에 시간 제한이 있다. hub 가 느려도 다른 사이트의 요청이 함께 밀리지 않는다
- [x] 첫 화면에서 세션을 여러 번 확인하지 않는다. 옛 앱은 proxy, 일정, 그룹에서 한 번씩 물었고 지금은 세션 요청이 한 번이다
- [x] 첫 화면의 오늘은 한국 시각이다. UTC 로 구하면 0시부터 9시까지 어제가 된다
- [x] 저장된 그룹 색을 모두 그린다. 저장하는 값은 아홉 색의 클래스 이름이다. hex 로 저장된 값의 처리는 [일정 문서](./shared/calendar-schedule.md) 에 있다
- [ ] CalDAV 프로필에 넣는 서버 주소를 유지했다. 이미 내려받은 프로필은 그 주소를 계속 부른다. 서버를 옮길 때 이 주소의 중계가 필요한지 확인한다
- [x] AI 답변의 스크립트와 외부 이미지 방어 시험(`ai-chat-message`)을 컴포넌트와 함께 옮겼다
- [x] 일정을 끌어서 옮겨도 그룹이 풀리지 않는다. `entities/calendar/api` 의 시험이 이것을 지킨다
- [x] AI 패널의 너비 조절이 오른쪽에 다른 요소가 있어도 맞다. 창 너비에서 포인터 위치를 빼서 구한다
- [ ] 새 도메인을 hub 의 CORS 허용 목록과 로그인 뒤 돌아갈 주소에 넣었다. 브라우저가 hub 를 직접 부른다
- [x] `/calendar` 와 `/login` 을 검색에 노출할지 정하고 robots 를 새로 만들었다. 소개 화면만 노출하고 sitemap 은 옛 앱처럼 두지 않는다
- [x] `calendar-event.tsx` 와 `validate.ts` 가 다시 내보내는 상수의 가져오기를 원래 파일로 바꿨다
- [x] `zod/v4` 에서 가져오는 표기를 다른 사이트처럼 `zod` 로 맞췄다

## storage

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/` | `src/app/sites/storage/` |
| `entities/drive/` | `src/entities/drive/` |
| `entities/auth/` | 없음. `src/entities/auth/` 를 쓴다 |
| `features/storage/` | `src/features/storage/` |
| `features/storage/storage-content.tsx` | `src/widgets/storage/` |
| `features/auth/auth-sidebar.tsx` | `src/features/storage/auth/` |
| `features/mypage/mypage-loading.tsx` | `src/widgets/storage/my-page/` |
| `widgets/` | `src/widgets/storage/` |
| `shared/store/storage-store.ts` | `src/features/storage/store/` |
| `shared/provider/auth-provider.tsx` | `src/widgets/storage/` |
| `shared/util/file-icon-map.ts` | `src/shared/storage/lib/file-icon.ts` |
| `shared/hook/use-double-click.ts` | `src/features/storage/use-double-click/` |
| `shared/i18n/{ko,en,jp}.ts` | `src/shared/storage/messages/{ko,en,ja}.json` |

옮기면서 표와 달라진 것: 머리말을 모든 화면에 두어 `(auth)`, `(main)` 묶음과 `features/storage/auth/` 를 만들지 않았다. 로그인은 `src/widgets/storage/login/`, 언어와 provider 는 `src/shared/storage/providers/` 에 있다. 결정은 [storage 문서](../sites/storage.md)에 있다.

| 지금 시험 | 새 자리 |
| --- | --- |
| `entities/drive/query`, `query-keys`, `query-options` | `tests/entities/drive/drive.query.test.tsx` 하나 |
| `entities/drive/error`, `upload`, `util` | `tests/entities/drive/` |
| `features/storage/storage-store`, `shared/store/storage-store` | `tests/features/storage/storage-store.test.ts` 하나 |
| `features/storage/can-open-deferred-detail`, `shared/hook/use-double-click` | `tests/features/storage/` |
| `shared/i18n/completeness`, `shared/i18n/index` | `tests/shared/i18n/` |
| `shared/util/file-icon-map` | `tests/shared/storage/` |

지울 것: `tests/msw/` 와 `msw` 패키지(응답을 쓰는 시험이 없다), `entities/drive/download.test.ts`(함수인지만 본다. 내려받는 주소를 만드는 시험으로 새로 쓴다), `public/.gitkeep`, `skills-lock.json`, `isImageFile` 과 그 시험, 부르는 곳이 없는 `shared/i18n/server.ts`.

확인할 것:

- [x] hub 를 부르는 공통 fetch 는 서버 전용 파일에 둔다. Server Action 은 화면이 쓰는 동작만 내보낸다
- [x] 저장과 삭제의 오류가 운영 빌드에서도 원래 문구로 나온다. Server Action 에서 던진 오류는 내용이 지워지므로 결과 값으로 돌려준다
- [x] 로그인이 풀리면 로그인 화면으로 보낸다. 이동할 주소는 `entities` 가 아니라 화면이 정한다
- [x] `/storage` 와 `/mypage` 는 서버에서 세션을 확인하고, 없으면 로그인 화면으로 보낸다
- [x] CSP 의 `connect-src` 에 hub 와 업로드 서버가 있다. 환경변수 이름을 바꾸면서 빠지면 업로드가 막힌다
- [x] CSP 는 storage 의 Host 에만 붙는다. 다른 사이트의 외부 이미지와 통계를 막는다
- [x] 언어를 화면 안에서 바꾸므로 Sharpening 의 `LocaleProvider` 를 클라이언트의 언어 provider 안에 둔다. `SiteProviders` 의 `sharpening` 만 넘기면 언어를 바꿔도 기본 문구가 처음 언어로 남는다
- [x] 쿠키 `storage-locale` 의 `jp` 를 읽어 `ja` 로 바꾼다. 이름을 직접 적은 곳이 세 군데였다
- [x] 문구 `home`, `save`, `language` 를 옮기지 않았다. `ui.home`, `ui.save`, `ui.language` 를 쓴다. 이유는 [테마와 언어](./shared/theme-locale.md) 의 "번역 문구 파일" 에 있다
- [x] 언어 쿠키를 읽고 쓰는 코드가 storage 화면에서만 실행된다. 지금은 파일을 불러오는 순간 쿠키를 만든다
- [x] 루트 layout 에서 쿠키를 읽으면 그 아래가 모두 요청마다 그려진다. 소개 화면을 정적으로 둘지 정했다
- [x] 저장된 확대 단계(`storage-zoom-level`)가 3이 아닌 브라우저에서 첫 화면이 어긋나지 않는다
- [x] 로그아웃하거나 계정을 바꾸면 폴더, 선택, 업로드 대기열이 비워진다. 전역 저장소라 저절로 지워지지 않는다
- [x] 미리보기의 조회 키에 사용자가 들어 있다. 계정을 바꿔도 이전 그림이 나오지 않는다
- [x] `/api/` 로 시작하는 내려받기 주소는 hub 주소로 해석한다. 합친 앱에도 `/api` 가 생겨 상대 주소로 쓰면 다른 곳으로 간다
- [x] 업로드 상한은 함수의 인자로 받는다. 지금 시험은 100MB 가 넘는 버퍼를 실제로 만든다
- [x] 작업 화면의 높이가 머리글 높이와 맞는다. `100dvh` 에서 머리글을 뺀 값이라 머리글이 두 줄이 되면 잘린다
- [x] `/storage` 에서 `/mypage` 에 다녀왔을 때 폴더 트리의 펼침 상태를 이전과 비교했다. `tree-node.tsx` 안의 상태이고, 지금은 `cacheComponents` 가 이전 화면을 남겨 둔다
- [x] 폴더로 끌어 옮기기, 더블클릭, F2, Delete, 전체 선택이 이전과 같다. 단축키는 입력 중과 대화상자 안에서 동작하지 않는다
- [x] 저장소 시험 두 개를 합치면서 초기화를 하나로 만들었다. 지금은 되돌리는 값이 서로 다르다
- [x] sitemap 의 수정 시각이 빌드 시각으로 굳지 않는다

## blog

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/` | `src/app/sites/blog/` |
| `app/global-error.tsx` | 없음. `src/app/global-error.tsx` 를 쓴다 |
| `entities/` | `src/entities/{post,post-comment,category,tag,blog-image,blog-message,site-settings}/` |
| `entities/home.ts` | `src/entities/blog/home-stats.ts` |
| `entities/owner.constant.ts` 의 `DEFAULT_SITE_PROFILE` | `src/entities/site-settings/site-settings.constant.ts` |
| `entities/owner.constant.ts` 의 나머지 | `src/shared/blog/constants/owner.ts` |
| `features/site-settings/`, `widgets/site-settings/` | `src/features/site-settings-form/`. 관리 화면이 함께 쓴다 |
| `features/editor/` 의 본문 편집기 17개 | `src/features/blog/markdown-editor/` |
| `features/editor/` 의 나머지 | `src/features/blog/editor/` |
| `features/{article-list,log,post-detail,home}/` | `src/features/blog/` 의 같은 폴더 |
| `widgets/` | `src/widgets/blog/` |
| `lib/seo/json-ld/` | `src/features/blog/json-ld/` |
| `lib/seo/` 의 나머지 메타데이터 | `src/features/blog/seo/` |
| `lib/images/*` | `src/shared/blog/lib/images/` |
| `lib/cache/cache-tag.ts` | 태그를 쓰는 `src/entities` 의 폴더로 나눈다 |
| `assets/fonts/`, `assets/og/` | 루트의 같은 이름 |
| `docs/utils/crop-log-banner.ts` | `docs/utils/blog/crop-log-banner.ts` |

표에서 나눈 이유와 파일은 아래와 같다.

- `home.ts` 는 글, 로그, 카테고리를 한 번에 읽어 로그인 화면에 보일 개수를 구한다. 세 공통 데이터를 함께 읽으므로 그중 한 폴더에 넣지 않는다.
- `DEFAULT_SITE_PROFILE` 은 공통인 `src/entities/site-settings/` 와 `src/features/site-settings-form/` 이 쓴다. 타입도 `entities` 에서 가져온다. blog 상수에 두면 공통 코드가 사이트 폴더를 가져오고 `shared` 가 `entities` 를 가져온다.
- `src/shared/blog/constants/owner.ts` 에는 `BLOG_NAME`, `BLOG_DESCRIPTION`, `BRAND_LABEL`, 아바타 주소, 로그 정보의 아이콘만 둔다.
- `lib/seo/` 에서 공통으로 합치는 부분은 [메타데이터 문서](./shared/seo-metadata.md) 를 따른다. 위 두 폴더에는 blog 에만 있는 것을 둔다.

본문 편집기 17개는 아래와 같다. `features/editor/` 의 나머지 가운데 공통 파일로 바뀌는 것은 [shared](./shared) 의 문서를 따르고, 조회와 Server Action 을 부르는 것은 아래 확인할 것에 적은 대로 `src/widgets/blog/` 로 올린다.

- 화면과 입력: `markdown-editor.client.tsx`, `use-content-editable.ts`, `use-keyboard-handler.ts`, `use-editor-history.ts`
- 글자 읽기와 쓰기: `read-editor-text.ts`, `write-editor-text.ts`, `to-editor-content.ts`, `get-changed-range-end.ts`
- 선택 영역: `get-selection-offsets.ts`, `set-selection-offsets.ts`, `clamp-selection.ts`, `replace-selection.ts`
- 마크다운 문법: `create-block-insertion.ts`, `create-link-markdown.ts`, `detect-markdown-style.ts`, `toggle-code-fence.ts`, `toggle-markdown-wrap.ts`

`clamp-selection.ts` 와 `create-block-insertion.ts` 는 `src/features/blog/editor/use-image-upload.ts` 도 가져온다.

테스트와 lint 와 타입 검사 명령이 하나도 없던 사이트다. 옮기면서 처음 검사를 받으므로 오류를 고칠 시간을 잡는다.

확인할 것:

- [x] 배너 자르기 스크립트의 입력(`banner.jpeg`)과 출력(`log-banner-strip.jpeg`) 경로를 고쳤다. 원본을 함께 옮겨야 다시 만들 수 있다
- [x] `src/shared` 의 SEO 코드가 `entities` 를 가져오지 않는다. 글 데이터는 인자로 받는다
- [x] `/api/auth/*` 를 hub 로 넘기는 규칙이 hub 로그인을 쓰는 다섯 사이트(blog, calendar, gumyo, resume, storage)의 Host 에만 걸린다. iidx-rank 와 trip 에는 걸리지 않는다. 걸리면 두 사이트의 로그인을 가로챈다. trender 는 로그인 방식이 정해지면 더한다
- [x] `/article/<번호>.md` 가 마크다운 원문을 준다
- [x] 정적으로 만드는 화면의 layout 이 쿠키나 요청 머리글을 읽지 않는다. `dynamic = 'error'` 라서 빌드가 실패한다. 사이트는 경로로만 구분한다
- [x] 통계를 켜는 조건을 `BLOG_ANALYTICS_ENABLED` 로 바꿨다. 지금은 Vercel 에서만 켜져 서버를 옮기면 오류 없이 꺼진다. 측정 태그는 blog 의 layout 에만 둔다
- [x] 검색 엔진 소유 확인 값은 blog 에만 들어간다. 이름에 `BLOG_` 를 붙인다
- [x] 개발용 이미지 주소(`IMAGE_DEV_ORIGIN`)는 값이 있을 때만 받는다. `VERCEL` 조건을 지우고 `NODE_ENV` 로 바꾸지 않는다. 설정 파일과 판정 함수 두 곳을 함께 바꾼다
- [x] 저장하지 못한 글의 백업 키 `bblog:editor-backup:` 를 유지했다
- [x] 관리 화면은 편집기를 따로 열지 않고 blog 의 편집 주소로 보낸다
- [x] 새 글 저장, 태그 추가, 발행을 이어서 했을 때 입력이 남는다. 첫 저장 뒤 주소만 바꾸고 다음 Server Action 을 새 주소로 보낸다
- [x] `/write` 와 `/edit/<번호>` 사이를 문서를 새로 불러오지 않고 오간다. 편집 중인 값을 브라우저의 전역 변수로 넘긴다
- [x] 300,000자 글이 저장된다. Server Action 의 본문 제한이 2MB 여야 한다
- [x] 편집 화면의 높이가 머리글 높이와 맞는다
- [x] 한 화면에 `data-slot='post-detail-body'` 가 하나다. 목차가 문서 전체에서 이 이름을 찾는다
- [x] 글 상세의 옆 열이 고정된 채 스크롤된다. 창 전체가 스크롤되는 것을 전제로 한다
- [x] 공통으로 올린 목록과 없음 화면에 `/article` 이나 `/` 가 직접 적혀 있지 않다. 주소는 속성으로 받는다
- [x] 댓글의 작성자 표시는 hub 가 주는 `isAuthor` 로 판정한다. 값이 없을 때만 blog 주인의 `id` 와 비교한다
- [x] 로그의 조회 주소는 `getMessagePagePath(userId)` 로 만든다. `OWNER_USER_ID` 는 `src/shared/blog/constants/site.ts` 에 두고 blog 가 인자로 넘긴다. 공통 코드가 blog 폴더를 가져오지 않게 하려는 것이다
- [x] 코드를 모르는 409 를 글 충돌로 바꾸는 규칙은 blog 의 글 저장에만 남겼다
- [x] `features` 에서 조회와 Server Action 을 직접 부르던 파일을 `widgets` 로 올렸다. 편집기, 로그, 댓글, 머리글의 계정 칸이 여기에 든다
- [x] 모바일에서 입력창이 16px 이 되면서 높이가 `h-9` 인 검색창과 제목 칸이 잘리지 않는다
- [x] `feed.xml`, sitemap, canonical 의 주소가 `BLOG_SITE_URL` 이나 사이트 표에서 나온다

## iidx-rank

| 지금 위치 | 새 자리 |
| --- | --- |
| `src/app/[locale]/`, `src/app/api/` | `src/app/sites/iidx-rank/` 의 같은 위치 |
| `src/app/icon.svg`, `public/iidx-logo/`, `public/google*.html` | `public/sites/iidx-rank/` |
| `src/entities/` | `src/entities/iidx-rank/` |
| `src/features/`, `src/widgets/` 의 전용 | `src/features/iidx-rank/`, `src/widgets/iidx-rank/` |
| `src/shared/constants/` | `src/shared/iidx-rank/constants/` |
| `src/shared/{hooks,lib,providers}/` 의 전용 | `src/shared/iidx-rank/` 의 같은 이름 폴더 |
| `src/shared/server/db/`, `env.ts`, `cache-tags.ts` | `src/shared/iidx-rank/server/` |
| `src/shared/server/auth.ts` | `src/entities/iidx-rank/auth/` |
| `src/shared/messages/*.json` | `src/shared/iidx-rank/messages/` |
| `drizzle/`, `drizzle.config.ts` | `drizzle/iidx-rank/` |
| `scripts/*.ts` 4개 | `scripts/iidx-rank/` |

`src/shared/{hooks,lib,providers}/` 에서 전용으로 남는 것은 아래 일곱 개다. 나머지는 공통 파일로 바뀌거나 [셸 문서](./shared/shell-navigation.md) 에 적은 자리로 간다.

- 계정 전환: `hooks/use-identity-transition.ts`, `providers/identity-transition-context.ts`, `providers/identity-transition-provider.tsx`
- 소셜 로그인 제공자: `hooks/use-social-providers.ts`, `providers/social-providers-context.ts`, `providers/social-providers-provider.tsx`
- 곡 제목 표시: `lib/chart-title.ts`. 난이도 코드가 `L` 이면 제목 앞에 `[L]` 을 붙이고 `features` 의 여섯 파일이 쓴다. `src/entities/catalog/chart-title.ts` 는 곡 제목을 비교하는 다른 파일이다. 이름만 같으므로 합치지 않는다

테스트 32개는 `tests/<레이어>/iidx-rank/<기존 폴더>/` 로 옮기고, 앞의 공통 표에 있는 것만 공통으로 보낸다. 나머지에서 주의할 것은 아래와 같다.

- `src/app/__tests__/robots.test.ts`: robots 가 route 로 바뀌므로 규칙을 만드는 함수를 시험한다. `/import` 를 막는 확인을 더한다
- `entities/auth/__tests__/auth-error.test.ts`: `tests/entities/auth/` 로 옮긴다
- `entities/board/__tests__/board-error.test.ts`: 뒤쪽의 API 오류 코드 시험은 공통 API 오류 시험으로 나눈다
- `entities/board/__tests__/rich-text-summary.test.ts`: 게시판 주소 시험은 게시판 쪽으로 나눈다
- `shared/lib/__tests__/scroll-thumb.test.ts`: 스크롤 표시를 공통으로 바꾸면 지운다
- `entities/catalog/__tests__/fixtures/*.html` 3개: `tests/fixtures/iidx-rank/` 로 옮기고 읽는 경로를 고친다

지울 것: `public/{file,globe,next,vercel,window}.svg`, `docs/assets/app-icon.svg`(`icon.svg` 와 같다), `.vercelignore`, `vercel.json`, `src/app/global-not-found.tsx` 와 `features/not-found-notice/`(사이트의 `not-found.tsx` 로 바꾼다).

DB 와 배포에서 확인할 것:

- [x] SQL 6개, 스냅샷 6개, `_journal.json` 을 내용 그대로 옮겼다. 적용 여부를 journal 의 `when` 으로 판단하므로 다시 만들거나 합치지 않는다
- [x] `0004` 와 `0005` 의 SQL 에 손으로 넣은 데이터 채우기가 있다. 스냅샷에는 없어 다시 생성하면 사라진다
- [x] 마이그레이션과 관리자 지정을 빌드에서 빼고 배포 전 작업에 넣었다. 빠지면 새 컬럼 없이 앱이 뜬다
- [x] 운영에서 DB 주소나 인증 주소가 없으면 실패한다. 이름을 잘못 옮겼을 때 빈 로컬 DB 나 `localhost` 로 뜨지 않는다
- [x] 스크립트 네 개는 별도 프로세스로만 실행한다. 끝날 때 전역 DB 연결을 닫으므로 서버 안에서 부르면 연결이 끊긴다
- [x] 곡 목록 동기화 cron 이 UTC 18:00 에 iidx-rank 의 Host 와 비밀 값으로 불린다. Vercel 이 자동으로 붙이던 `Authorization` 머리글을 직접 넣는다
- [x] 진행 중인 동기화를 프로세스 변수로 막는다. 컨테이너를 여러 개 띄우면 DB 에 저장한 대기 시간만 남는다

캐시에서 확인할 것:

- [x] `'use cache'` 7곳(`catalog.server.ts` 2, `profile.server.ts` 2, `board.server.ts`, `checker.server.ts`, `preferences.server.ts`)을 모두 바꿨다. `cacheTag` 와 `cacheLife` 는 설정을 끄면 예외를 던진다
- [x] 사용자 기록과 표시 설정의 캐시 키에 사용자 `id` 와 `_revision` 이 들어 있다. 쓰지 않는 인자처럼 보이지만 빼면 옛 기록이나 다른 사용자의 기록이 나온다
- [x] `stale` 과 `expire` 에 해당하는 값이 없다. 상수(`PREFERENCES_CACHE_*`, sitemap 캐시)를 재검증 주기 하나로 바꿨다
- [x] 표 화면의 뼈대가 바로 나온다. 실제 곡 수로 뼈대를 그리는데 이 값도 캐시에서 온다

밖과 한 약속에서 확인할 것:

- [ ] 크롬 확장 프로그램으로 기록을 가져온다. 도메인, `/import`, 채널 이름 `iidx-rank-import`, `X-Import-Channel` 머리글, 세션 응답의 모양을 바꾸지 않는다
- [x] 허용할 확장 프로그램의 출처 목록을 새 환경변수로 옮겼다. 공통 출처 검사로 바꾸면서 이 예외가 빠지지 않는다
- [ ] 저장된 게시글이 모두 열린다. 본문의 이미지 주소가 `/api/files/` 로 시작하는지 검사하므로 주소를 바꾸면 글이 통째로 보이지 않는다
- [x] 신뢰하는 출처는 사이트 표에 있는 주소와 확장 프로그램의 출처만 쓴다
- [x] 소셜 로그인이 이전과 같은 콜백 주소로 끝난다. better-auth 가 받는 경로가 `/sites/iidx-rank/...` 가 아닌지 확인한다
- [x] 인증 설정에 `onAPIError: { throw: true }` 와, 오류를 `toLoggableError` 로 줄여 기록하는 `logger` 가 모두 있다. 하나라도 빠지면 실패한 DB 쿼리의 인자(이메일, 비밀번호 해시, 세션 토큰)가 로그에 남는다. 이유는 [인증 문서](./shared/auth-session.md)의 "자체 인증 서버의 공통 조각" 에 있다
- [x] 화면을 그리며 DB 를 읽는 서버 조회는 `unstable_rethrow` 다음에 오류를 `toApiError` 로 바꿔 던진다. 그대로 던지면 Next 가 쿼리의 인자까지 기록한다
- [x] 세션 응답에서 이메일과 토큰을 빼는 시험과 게임 아이디를 공개하지 않는 시험을 유지했다

화면에서 확인할 것:

- [x] `body` 의 높이와 넘침 규칙을 이 사이트의 layout 에 유지했다. 홈, 설정, 프로필, 방침 화면이 이 값에 기대어 안쪽만 스크롤한다
- [x] 램프 색(`--iidx-*`), `--rail-chrome-height`, `--z-*`, `--checker-logo-opacity` 가 이 사이트의 CSS 에 있다. 빠지면 색과 고정 위치가 사라진다 (`--rail-chrome-height` 는 쓰는 곳이 없어 뺐다)
- [x] `checker-*` 클래스를 바꾸면서 빈 화면의 높이와 배경을 다시 봤다. 레이어 밖 규칙이라 지금 Tailwind 클래스를 이기고 있다
- [x] 난이도표에서 모드와 필터를 바꾸고 다른 메뉴에 다녀와도 그대로다. 지금은 `cacheComponents` 가 이전 화면을 남겨 둬서 유지되고, 끄면 처음 값으로 돌아간다. 유지하는 방법(주소의 쿼리나 `(shell)` layout 위의 상태)은 9단계에서 정한다
- [x] 로고 34개가 나온다. `next/image` 에는 `/sites/iidx-rank/iidx-logo/...` 를 넘긴다
- [x] 메뉴의 현재 표시와 언어 전환이 공개 주소로 동작한다
- [x] `widgets/user-page/user-page-tabs.ts` 의 `labelKey` 타입에 `'tabOverview' | 'tabRecords'` 를 직접 적었다. 지금처럼 문구 타입에서 `tab` 으로 시작하는 키를 고르면 trip 의 `profile.tabs` 가 섞여 `user-page.tsx` 의 타입 검사가 실패한다
- [x] 사용자가 바뀌면 조회 캐시를 비우는 처리와 `IdentityTransitionProvider` 를 layout 에 유지했다. 없으면 여러 화면이 예외를 던진다
- [x] 주소의 `error` 값을 로그인 오류로 읽는 안내는 iidx-rank 의 셸에만 있다
- [x] 프로필 화면을 감싼 `Suspense` 를 유지했다 (하지 않음: 없는 프로필이 404 를 유지하도록 서버의 `Suspense` 를 뺐다)
- [ ] 개인정보처리방침의 호스팅, 통계, 쿠키 이름, 시행일을 세 언어에서 함께 고쳤다. 도메인을 옮기는 날에 맞춘다

의존 방향에서 고칠 것:

- [x] 인증 서버가 가입한 뒤 프로필을 만드는 일은 함수로 넘겨받는다 (인증 서버도 `entities` 로 옮겨 방향이 맞으므로 직접 부른다)
- [x] 응답 도우미(`shared/server/http.ts`)에서 출처 검사를 뺐다. 공통으로 쓰면 다른 사이트의 요청을 거절한다

## trip

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/[locale]/`, `app/api/` | `src/app/sites/trip/` 의 같은 위치 |
| `app/[locale]/(shell)/s/[slug]/` 의 공유 이미지 파일 두 개 | `src/app/sites/trip/og/trip/[slug]/route.tsx` |
| `entities/` | `src/entities/trip/` |
| `features/{trip-editor,trip-print,trip-viewer,trips}/` | `src/features/trip/` 의 같은 폴더 |
| `features/community/public-trip-{card,grid}.tsx` | `src/features/trip/community/` |
| `features/auth/signup-form.tsx` | `src/features/trip/auth/` |
| `features/` 의 나머지 | 아래에 적은 문서를 따른다 |
| `widgets/` | `src/widgets/trip/` |
| `shared/ui/three/` | `src/features/trip/globe/` |
| `shared/ui/motion/`, `motion-provider.tsx` | `src/shared/trip/ui/` |
| `shared/constant/` | `src/shared/trip/constants/` |
| `shared/db/` | `src/shared/trip/server/db/` |
| `shared/lib/env.ts` | `src/shared/trip/server/env.ts` |
| `shared/lib/developer-api-*.ts`, `api-idempotency.ts`, `api-rate-limit.ts`, `shared/api/openapi.ts` | `src/entities/trip/developer-api/` |
| `shared/lib/ai-queue.ts` | `src/entities/trip/ai/ai-job.runner.ts` |
| `shared/lib/json-ld.ts` | `src/features/trip/json-ld/` |
| `shared/lib/print-density.ts` | `src/features/trip/trip-print/` |
| `shared/lib/{trip-length,trip-route-label,trip-template}.ts` | `src/shared/trip/lib/` |
| `shared/db/accept-invites.ts` | `src/entities/trip/auth/` |
| `messages/*.json` | `src/shared/trip/messages/` |
| `drizzle/`, `drizzle.config.ts` | `drizzle/trip/` |
| `scripts/{migrate,seed,set-admin}.ts` | `scripts/trip/` |
| `cloudflare/mail-worker/` | `cloudflare/trip-mail-worker/` |

trip 의 `shared` 여섯 파일이 `entities` 를 가져온다: `json-ld.ts`, `print-density.ts`, `developer-api-dto.ts`, `api-idempotency.ts`, `ai-queue.ts`, `accept-invites.ts`. 위 표대로 옮기면 없어진다.

- `ai-queue.ts` 는 그대로 옮기지 않는다. 대기열 잡기와 실행을 한 함수로 합친다. [AI 문서](./shared/ai.md) 의 "trip 의 AI 작업 실행" 을 따른다.
- `trip-template.ts` 는 여행 전체의 Zod 스키마다. 가져오는 곳은 `entities/trip/`, `features/trip-editor/share-panel.tsx`, `widgets/trip-editor/share-tab.tsx`, 공개 API 의 여행 route 두 개, `scripts/seed.ts`, `shared/constant/template/model-example.ts` 다.
- `features/` 의 `app-shell`, `auth`, `community`, `editor`, `intro`, `profile`, `seo` 에서 표에 없는 파일은 [게시판과 댓글](./shared/community.md), [셸](./shared/shell-navigation.md), [본문](./shared/rich-content.md), [소개와 약관](./shared/marketing-legal.md), [프로필](./shared/profile-user.md), [메타데이터](./shared/seo-metadata.md), [인증](./shared/auth-session.md) 문서를 따른다.

모든 import 가 `@/` 하나를 쓴다. 레이어 alias 로 바꾸면서 `mock.module` 안의 문자열도 함께 바꾼다.

| 지금 시험 | 새 자리 |
| --- | --- |
| `app/boards-page`, `widgets/developer-api/developer-portal-page` | `tests/app/trip/` |
| `entities/{ai,community,profile,trip}/` | `tests/entities/trip/` 의 같은 폴더 |
| `entities/auth/{auth.consent,auth.validate}` | `tests/entities/trip/auth/` |
| `features/trip-*/`, `features/trips/` | `tests/features/trip/` 의 같은 폴더 |
| `features/app-shell/public-frame` | `tests/widgets/trip/app-shell/` |
| `features/app-shell/rail-favorites` | `tests/features/trip/favorite-nav/` |
| `features/community/{board-cells,public-trip-*}` | `tests/features/trip/community/` |
| `features/community/report-row` | `tests/features/trip/report/` |
| `shared/{css-color,globe-*}` | `tests/features/trip/globe/` |
| `shared/print-density` | `tests/features/trip/trip-print/` |
| `shared/print-css-contract` | `tests/app/trip/` |
| `shared/{api-rate-limit,developer-api-*,openapi}` | `tests/entities/trip/developer-api/` |
| `shared/json-ld` 의 여행 부분 | `tests/features/trip/json-ld.test.ts` |
| `shared/` 의 나머지 trip 전용 | `tests/shared/trip/` |
| `widgets/` 의 나머지 | `tests/widgets/trip/` 의 같은 폴더 |
| `support/community-repository-mock.ts` | `tests/support/trip/` |

시험을 옮기면서 고칠 것:

- [x] 22개 파일에 복사된 `LinkStub` 과 `next/link` 모의를 지웠다. 원본에 `next/link` 를 가져오는 코드가 없고 링크는 공통 setup 이 이미 바꿔 준다
- [x] `public-header-actions.test.tsx` 에서 같은 모듈을 두 번 바꾸던 것을 하나로 줄였다 (하지 않음: 파일이 없어지고 `site-header` 와 셸의 시험으로 바뀌었다)
- [x] 메뉴 모의와 행 애니메이션을 기다리는 도우미를 `tests/support/trip/` 로 모았다. 행 시험은 300ms 를 실제로 기다려 느리다 (하지 않음: 메뉴를 모의로 바꾸지 않고 애니메이션은 `MotionGlobalConfig` 로 끈다)
- [x] `trip-print-document.test.tsx` 의 완료 상태 확인을 한국어 문구로 고쳤다. 화면은 한국어인데 영어 문구가 없는지를 봐서 항상 통과한다
- [x] `print-css-contract.test.ts` 가 읽는 CSS 경로를 인쇄 전용 파일로 바꿨다
- [x] `cache-version.test.ts` 는 상수를 다시 적어 비교한다. 공개 여행의 항목 목록을 확인하게 바꾸거나 지운다
- [x] `developer-api-settings.test.tsx` 에 토큰 발급과 취소 확인을 더했다. 지금은 링크 하나만 본다
- [x] 저장소 모의는 가져오기만 해도 등록된다. trip 시험 밖에서 가져오지 않는다

지울 것: `public/` 의 svg 5개, `vercel.json`, `app/api/queues/ai-job/route.ts`, `shared/lib/analytics.ts` 와 `trackEvent` 를 부르는 7곳, 쓰지 않는 `ADMIN_REPORTS_PATH`, `features/profile/profile.constant.ts`(빈 파일이고 쓰는 곳이 없다), `docs/osaka-trip-interactive.html`(쓰는 곳이 없다. 사용자 확인을 받고 지운다).

DB 에서 확인할 것:

- [x] SQL 12개, 스냅샷 12개, `_journal.json` 을 내용 그대로 옮겼다. `0012_snapshot.json` 만 외래 키 이름 두 개를 SQL 에 적힌 짧은 이름으로 고쳤다. 0009 는 원래 없다. 번호를 건너뛴 것이라 파일 이름을 바꾸지 않는다
- [x] 다음 마이그레이션을 만들기 전에 이름 방식을 `timestamp` 로 바꿨다. 그대로 만들면 `0012_snapshot.json` 을 덮어쓴다
- [x] `0004` 의 일정 종류 이전과 `0006` 의 기본 게시판 3개는 SQL 에만 있다. 하나로 줄여 다시 만들면 새 DB 에 게시판이 없다
- [x] 마이그레이션은 항상 `scripts/trip/migrate.ts` 로 실행한다. `drizzle-kit migrate` 는 기록 테이블을 몰라 처음부터 다시 적용하려 한다
- [x] `tablesFilter` 를 유지했다
- [x] 일정 종류의 색 값(`muted`, `success`, `chart-1` 등)은 DB 에 저장된 이름이다. Sharpening 토큰을 정리해도 DB 값은 두고 화면의 대응표만 고친다
- [x] 공유 주소를 만드는 함수는 부르는 쪽의 트랜잭션 연결을 받아 쓴다. 트랜잭션 안에서 연결을 새로 잡지 않는다
- [x] 개발 중에 코드를 다시 불러와도 연결 풀이 새로 생기지 않는다

문구에서 확인할 것:

- [x] `trips` 편집 화면의 종류 삭제 제목에 이름이 나온다. `deleteTitle` 의 한국어와 영어는 작은따옴표가 중괄호를 글자로 바꿔 `{name}` 이 그대로 보인다. 둥근 따옴표로 바꾼다
- [x] 일본어 문구의 잘못된 낱말을 고쳤다: "フリース"(세 곳, "フリー" 가 맞다), "今月开始まる"("今月始まる" 가 맞다)
- [x] 비어 있는 최상위 이름 `trip` 과 `admin` 을 지웠다
- [x] 조합한 키가 문구 타입을 통과한다. trip 에는 문구 타입이 없었다. `legal-document.tsx` 는 키 배열이 `string[]` 이라 오류가 났고 배열에 `as const` 를 붙이고 종류별로 나누면 통과했다
- [x] 쓰지 않는 문구는 세 언어에서 함께 지운다. 키를 변수로 만드는 곳이 있어 지우기 전에 한 번 더 찾는다
- [x] 영어가 같다는 이유로 키를 합치지 않았다. 같은 영어 문장 묶음 120개 가운데 27개는 한국어나 일본어가 다르다
- [x] 검증과 서버 오류의 문구 키가 화면에 그대로 나오지 않는다. `message-key.ts` 의 접두사 목록에 있는 `trip.toast.` 와 `userState.toast.` 는 맞는 문구가 없고, 실제로 쓰는 `toasts.` 는 목록에 없다. 앞의 두 접두사를 목록에서 뺀다. `toasts.` 는 번역 함수를 바로 부르는 자리에서만 쓰므로 넣지 않는다

화면에서 확인할 것:

- [x] 폼 파일 18개의 `'use no memo'` 를 유지했다. 파일을 나누면 `register` 를 부르는 파일마다 필요하다. 빠지면 첫 저장 뒤의 입력이 서버로 가지 않는다
- [x] `--seam` 과 `--color-seam` 이 trip 의 CSS 에 있다. 약 80개 파일이 `bg-seam` 으로 칸 사이의 선을 그린다. 이 클래스를 쓰는 조각을 공통으로 올리면 선언도 함께 올린다
- [x] 공개 화면의 `surface-public` 과 `--page-bar-top` 이 유지된다. 빠지면 제목 막대가 머리글 밑으로 들어간다
- [x] `reset` 을 가져오지 않았다. 모션은 앱 설정으로 다루고 `MotionProvider` 는 trip 의 layout 안에만 둔다
- [x] `globals.css` 에 `@sharpening/css/layout`, `@sharpening/css/components` 와 `src/shared/styles/prose.css` 를 더했다. 지금은 셋 다 없어서 공통 조각의 `sp-*` 클래스와 본문 스타일이 나오지 않는다
- [x] `reset` 이 하던 일 가운데 셋을 trip 의 CSS 에 따로 넣었다. 언어별 줄바꿈(한국어만 `keep-all`), `html` 의 `overflow-wrap: break-word`, `:focus-visible` 의 1px 초점선이다. 머리글에 가리지 않게 하는 `scroll-padding` 도 `reset` 에 있으므로 `#` 주소로 이동하는 화면에서 확인한다
- [x] 어두운 테마에서 인쇄해도 흰 바탕에 어두운 글자다. `dark` 변형을 화면에만 적용하는 정의가 필요하다
- [x] 인쇄물이 투명하게 나오지 않는다. 화면 전환 효과의 투명도를 되돌리는 규칙을 인쇄 CSS 로 함께 옮긴다
- [x] 저장 단축키는 초점이 그 폼 안에 있을 때만 동작한다. 한 화면에 폼이 둘이면 둘 다 저장된다 (한 화면의 폼은 저장 막대 하나가 함께 저장한다)
- [x] 두 메뉴가 한 화면에 있어도 현재 항목의 배경이 서로 오가지 않는다. 애니메이션 이름을 메뉴마다 다르게 준다 (메뉴의 배경 애니메이션을 뺐다)
- [x] 로그아웃하면 조회 캐시를 비운다. 즐겨찾기의 조회 키에 사용자가 없다
- [x] 점이 든 사용자 이름의 프로필(`/u/a.b`)이 세 언어에서 열린다. proxy 는 고쳤고 시험 화면으로 확인했다
- [x] 언어 접두사가 있는 화면(`/en`, `/ja`)에서 게시판을 검색해도 언어가 유지된다. 폼의 주소에 접두사가 붙지 않는다
- [x] 글 상세를 캐시하지 않는다. 그릴 때마다 조회 수를 올린다
- [x] three 와 motion 이 다른 사이트의 번들에 없다

서버에서 확인할 것:

- [x] 여행에 좋아요를 누르거나 취소해도 그 여행의 `revision` 이 바뀌지 않는다. 바뀌면 편집 중인 사람의 저장이 충돌로 거절된다
- [x] 공개 API 의 주소 `/api/v1` 과 `/api/v1/openapi.json` 이 trip 의 Host 에서만 열린다. 이미 발급한 토큰이 동작한다
- [x] 병합하기 전에 저장한 멱등 키로 다시 보낸 요청이 이전 결과를 돌려준다. 요청의 지문에 공개 경로를 쓴다
- [x] 로그인 쿠키의 접두사 `trip` 과 암호화 키의 값을 바꾸지 않았다. 바꾸면 모두 로그아웃되거나 저장된 AI 키를 풀 수 없다
- [x] 저장된 파일의 주소 규칙(`uploads/<종류>/<연도>/...`)을 바꾸지 않았다
- [x] 공유 링크의 앞부분을 사이트 표에서 만든다. 환경변수 하나로 만들면 다른 도메인이 복사될 수 있다
- [x] 로그인과 가입 화면은 서버에서 세션을 확인하고, 이미 로그인한 사용자를 언어별 홈으로 보낸다. proxy 는 이 일을 하지 않는다. 이유는 [인증 문서](./shared/auth-session.md)에 있다
- [x] 로그인한 셸에서 브라우저의 세션 조회를 한 번 부른다. 서버는 세션을 연장하지 않으므로 이 조회가 없으면 30일 뒤에 로그아웃된다. 이유는 [인증 문서](./shared/auth-session.md)의 "자체 인증 서버의 공통 조각" 에 있다
- [x] 인증 설정에 `onAPIError: { throw: true }` 와, 오류를 `toLoggableError` 로 줄여 기록하는 `logger` 가 모두 있다. 하나라도 빠지면 실패한 DB 쿼리의 인자(이메일, 비밀번호 해시, 세션 토큰)가 로그에 남는다. 이유는 [인증 문서](./shared/auth-session.md)의 "자체 인증 서버의 공통 조각" 에 있다
- [x] 화면을 그리며 DB 를 읽는 서버 조회는 `unstable_rethrow` 다음에 오류를 `toApiError` 로 바꿔 던진다. 그대로 던지면 Next 가 쿼리의 인자까지 기록한다
- [x] 가입 route 의 DB 쿼리가 실패해도 이메일과 비밀번호 해시가 로그에 없다. 이 route 는 `auth.api.signUpEmail` 을 직접 불러 `onAPIError` 가 적용되지 않는다. 처리 함수를 `createAuthRoute(() => ({ handler }))` 에 넘기고 `POST` 만 내보낸다. 동의 저장의 실패도 `toLoggableError` 를 거쳐 기록한다
- [x] 로그인 화면은 요청마다 그린다. 소셜 로그인 제공자를 환경변수로 정하므로 빌드할 때의 값으로 굳으면 안 된다
- [x] sitemap 과 `llms.txt` 가 빌드할 때 DB 를 읽지 않는다. DB 에 닿지 않으면 고정 주소만 든 결과가 첫 갱신까지 나간다
- [x] AI 시험용 가짜 응답을 켜는 환경변수도 사이트 스키마에서 검사하고, 운영에서는 켤 수 없다
- [x] 필수 환경변수가 빠졌을 때 AI 메뉴만 조용히 사라지지 않는다. 배포 전 검사에서 잡는다
- [x] `jsdom` 과 `dompurify` 를 계속 쓰면 그 코드를 부르는 route 만 불러온다. 본문을 React 요소로 그리는 방식으로 바꾸면 둘 다 뺀다
- [x] trip 의 신고 관리 화면(`/admin/reports`)은 trip 의 계정으로 연다. 새 관리 화면과 권한을 섞지 않는다

메일 Worker 는 앱과 따로 배포한다. 앱의 타입 검사와 lint 에서 뺀다.

- [x] `EmailMessage` 를 `cloudflare:email` 에서 가져온다. 지금은 타입만 선언하고 있어 보낼 때 오류가 날 것으로 보인다
- [x] `wrangler.toml` 의 `destination_address` 는 받는 사람을 한 주소로 제한하는 설정이다. 가입 메일을 보내려면 지우고, 보내는 주소는 코드에서 확인한다
- [x] 메일 본문의 구분자를 요청마다 새로 만든다
- [ ] 비밀 값과 보내는 주소가 앱의 환경변수와 같다
- [ ] 시험 메일 한 통을 실제로 받아 봤다. 위 두 문제는 코드와 문서를 읽어 찾은 것이고 실행하지 않았다

## trender

DB 와 수집을 옮기지 않는다. 화면이 hub API 를 쓰게 된 뒤에 시작한다.

| 지금 위치 | 새 자리 |
| --- | --- |
| `app/{article,report,bookmarks,vendor}/`, `app/page.tsx` | `src/app/sites/trender/` |
| `features/`, `widgets/` | `src/features/trender/`, `src/widgets/trender/` |
| `lib/citations.ts` | `src/shared/trender/lib/` |
| `lib/constants.ts` | `src/shared/trender/constants/` |
| `entities/{article,report,favorite,view}/` | hub API 를 부르는 `src/entities/trender/` 로 다시 쓴다 |

테스트 3개:

- `citations.test.ts`: `tests/shared/trender/` 로 옮긴다. 기대 주소 `/article/101` 은 그대로다
- `date.test.ts`: `tests/shared/lib/date.test.ts` 에 합친다. 시간대가 있는 ISO 형식의 시험을 더한다
- `registry.test.ts`: 외부 수집기로 함께 옮긴다. 소스 20개의 이름은 hub 가 받는 목록과 같아야 한다

옮기지 않는 것:

- 수집: `lib/crawl/`, `entities/source/`, `workflows/`, `entities/lock/`. `scripts/trender/` 의 수집기로 다시 썼다. GitHub Actions 가 돌리고 hub 로 보낸다
- AI: `lib/ai/`. 키워드와 리포트를 다시 켤지 정한 뒤 처리한다
- DB: `entities/db/`, `lib/env.ts`, `drizzle.config.ts`, `drizzle/` 전체
- 로그인: `lib/auth/`, `entities/auth/`, `app/api/auth/`. hub 로그인으로 바꿨다
- 쓰는 곳이 없는 `app/api/articles/route.ts`, `app/api/cron/`, `vercel.json`
- 북마크와 읽음을 자체 DB 에 쓰는 `app/api/favorites/route.ts`, `app/api/views/route.ts`. `entities/article/article.client.ts` 의 요청을 hub API 로 먼저 바꾸고 지운다. 새 주소는 [trender 스펙](./trender-hub-spec.md) 의 "GET /marks" 와 "북마크와 읽음의 추가, 삭제" 에 있다
- 백필 도구 중 `fix-report-created.ts` 와 `tz-published-fix.ts`. 뒤의 것은 이미 적용했고, DB 의 시간대가 다르면 정상 데이터를 바꾼다. 경위만 문서에 남긴다

백필 도구 세 개(`inline.ts`, `report-backfill.ts`, `translate-backfill.ts`)는 README 에 보존한다고 적혀 있다. 남기면 `docs/utils/trender-backfill/` 에 두고 [문서 통합 계획](./docs-merge.md) 의 "옮길 때 빼는 것의 종류" 를 적용한다. 옛 DB 를 고치는 도구라서 "실행하지 않는 기록" 이라고 적는다.

hub 의 테이블을 만들 때 확인할 것:

- [x] 지금 구조의 기준은 `entities/db/schema.ts` 다. `drizzle/schema.ts` 와 마이그레이션 파일은 실제 DB 와 다르다
- [x] 시각 칸의 시간대를 하나씩 확인했다. 정렬식은 DB 가 한국 시각으로 답한다고 보고 9시간을 뺀다. hub 로 옮기면 정렬, 이어 보기, 기간 필터, 마지막 수집 시각이 어긋날 수 있다
- [x] 기업이 없는 일반 리포트도 같은 기간과 언어에 하나만 들어간다. MySQL 의 유일 키는 `NULL` 을 서로 다른 값으로 본다 (하지 않음: 스펙에서 유일 키를 두지 않기로 했다)
- [x] 북마크와 읽음의 사용자를 hub 계정에 잇는 방법을 정했다. 지금 사용자 표는 hub 와 다르다

화면에서 확인할 것:

- [x] 검색을 막는 메타데이터와 robots 가 trender 의 Host 에만 걸린다
- [x] 홈이 빌드할 때 DB 나 hub 를 읽지 않는다. 화면에서 `connection()` 을 먼저 기다린다
- [x] 본문을 공통 렌더러로 그린다. `.prose` 와 `highlight.js` 의 전역 CSS 가 없다
- [x] 마크다운 본문은 `renderMarkdown` 에 `maxImageHeight: null` 을 넘긴다. 넘기지 않으면 크기를 모르는 그림의 높이가 300px 로 제한된다
- [x] 메뉴의 현재 표시가 맞다. 옛 앱은 앞부분만 비교해서 비슷한 이름의 주소도 켜졌다
- [x] 목록의 다음 쪽, 북마크, 읽음 표시가 hub 의 `/api/trender/*` 로 간다
- [x] 새로고침 버튼은 정해진 대상만 갱신한다. [서버 문서](./shared/server-infra.md) 의 "trender 의 새로고침 버튼" 을 따른다
- [x] `meta` 기업의 화면은 만들지 않는다. 옛 앱과 같이 404 다. [trender 스펙](./trender-hub-spec.md) 6절에서 정했다
- [x] 북마크 화면에는 기사만 둔다. 리포트는 북마크할 수 있지만 목록을 만들지 않는다. 위와 같은 절에서 정했다

## badge

화면은 새 시안으로 다시 만들고 그림은 hub 가 그린다. 서버의 그림 코드는 옮기지 않는다. 결정과 공개 주소는 [badge 문서](../sites/badge.md), 비교 결과는 [점검 문서](../../quality-assurance/2026-12-25-badge-rendering.md) 에 있다.

| 지금 위치 | 새 자리 |
| --- | --- |
| `public/icon/*.svg` 18개, `public/icon/bicon.png` | `public/sites/badge/static/icon/` |
| `utils/icon-options.ts` | `src/shared/badge/constants/icon-options.ts` |
| `components/`, `public/client.ts` | `src/widgets/badge/`, `src/features/badge/` 로 다시 쓴다 |

공개 주소가 `/static/icon/<이름>.svg` 라서 폴더에 `static/icon` 을 유지한다. 그러면 proxy 에 규칙을 더하지 않아도 이어진다.

지울 것: `index.ts`, `dev-server.ts`, `server.vercel.ts`, `scripts/`, `routes/`, `services/`, `utils/validation.ts`, `utils/tailwindConverter.ts`, `components/image-template.tsx`, `public/theme.ts`, `public/styles.css`, `vercel.json`. hub 의 새 응답을 이전 표본과 비교한 뒤에 지운다.

테스트 10개:

- `routes/image.test.ts`, `utils/validation.test.ts`: 같은 입력과 기대값을 hub 저장소의 배지 시험으로 옮긴다
- `performance/cache.test.ts`, `performance/concurrent.test.ts`, `services/cache.test.ts`, `services/fontLoader.test.ts`: hub 의 캐시와 글꼴 시험에 없는 것만 옮긴다. 외부 글꼴 서버를 실제로 부르지 않게 바꾼다
- `routes/fonts.test.ts`: `tests/app/badge/` 로 옮긴다. `/api/fonts` 는 `src/app/sites/badge/api/fonts/route.ts` 가 같은 응답을 준다
- `routes/page.test.ts`, `components/IconGenerator.test.tsx`: `tests/widgets/badge/` 에 새 화면의 시험으로 다시 쓴다. 기본값(800, Badge, 32)과 아이콘마다 파일이 있는지만 가져온다
- `components/Layout.test.tsx`: 지운다. 제목과 언어는 메타데이터로 확인한다

확인할 것:

- [x] 병합하기 전에 표본을 만들었다. 아이콘, 글꼴, 크기, `tailwind` 와 `css` 값, 이전 이름(`textColor`, `bgColor`, `cIcon`)을 섞은 주소 100개다. 그림은 저장하지 않고 옛 앱에 다시 물어 비교한다
- [ ] `tailwind` 값의 해석이 이전과 같다. 지금은 Tailwind 3 규칙이라 4 의 변환기로 바꾸면 이미 쓰는 배지의 모양이 달라진다. 색과 모서리는 같고 `opacity-*` 의 글자와 `ring-*` 의 모서리가 다르다
- [x] 잘못된 값의 400 응답(`error` 와 `details` 의 모양)과, 잘못된 `tailwind` 와 `css` 를 무시하고 200 을 주는 동작이 같다
- [x] 글꼴을 지정하지 않은 요청이 외부 글꼴 서버를 부르지 않고 바로 Inter 를 쓴다
- [x] 글꼴이나 아이콘을 받지 못한 그림은 짧게만 저장하게 한다. 정상 그림은 1년 동안 저장되므로 한 번 틀리면 오래 남는다
- [x] 아이콘 파일의 이름을 바꾸지 않았다. 이름이 `icon` 값이다
- [x] 화면에서는 SVG 를 `img` 로 넣는다. 여러 파일의 `id` 가 겹쳐 문서에 직접 넣으면 그림이 깨질 수 있다
- [x] `github.svg` 에 `viewBox` 를 넣었다. 18개 중 이 파일만 없다
- [x] 화면의 이름 목록과 hub 의 이름 목록이 같다. 비교 도구가 아이콘마다 hub 의 그림에 아이콘이 있는지 본다
- [ ] README 와 외부에서 쓰는 예전 `vercel.app` 주소를 새 주소로 바꾼 뒤 Vercel 프로젝트를 지운다
- [x] `html` 의 언어는 영어다. 새 시안도 영어라 그대로 둔다

## luck

화면은 새 시안으로 다시 만든다. `/api`, `/og`, `/episode` 주소와 응답은 유지한다.

| 지금 위치 | 새 자리 |
| --- | --- |
| `db/index.ts`, `db/schema.ts` | `src/shared/luck/server/db/` |
| `repository/`, `services/{lotto,episode}-service.ts`, `services/dhlottery-client.ts` | `src/entities/luck/` |
| `lib/format.ts` | `src/shared/luck/lib/` |
| `lib/number-frequency.ts` | `src/entities/luck/number-summary.ts` 로 다시 썼다 |
| `lib/lru-cache.ts`, `lib/cache-header.ts` | [서버 문서](./shared/server-infra.md) 의 "luck 의 캐시와 요청 제한" |
| `router/api.ts`, `router/og.ts` | `src/app/sites/luck/{api,og}/` |
| `router/pages.tsx`, `ui/` | `src/widgets/luck/`, `src/features/luck/` 로 다시 쓴다 |
| `db/seed.ts` | `scripts/luck/seed-episodes.ts` |
| `drizzle.config.ts` | `drizzle/luck/drizzle.config.ts` |

옮겼다. 결정과 함정, 도메인을 옮기기 전에 확인할 것은 [luck 문서](../sites/luck.md)에 있다.

지울 것: `lib/number-range.ts`(새 시안에 공 색이 없다), `app.ts`, `server.ts`, `entry/`, `scripts/build-vercel.ts`, `lib/rate-limiter.ts`, `ui/theme.ts`, `vercel.json`.

| 지금 시험 | 할 일 |
| --- | --- |
| `lib/format` | `tests/shared/luck/` 로 옮긴다 |
| `repository/*`, `services/lotto-service` | `tests/entities/luck/` 로 옮긴다 |
| `router/og` | `tests/app/luck/` 로 옮기고 route 를 직접 부른다 |
| `router/pages` | 메타데이터는 `tests/app/luck/`, 대체 회차 규칙은 `tests/widgets/luck/` |
| `ui/layout` | 메타데이터 시험에 합친다 |
| `ui/prize-table`, `ui/winning-numbers` | 새 화면에 맞춰 `tests/features/luck/` 로 옮긴다 |

다시 쓰기 전에 만들 시험이다. 지금 없는 것이라 바뀌어도 알 수 없다.

- [x] `/api/lotto/<회차>`: 200, 400, 404 와 오류의 모양
- [x] `/api/episodes`: `limit` 1~100 과 `offset` 0~10000 의 보정
- [x] `/og/<회차>`: 200, PNG, 1200x630, `Cache-Control`
- [x] `/episode/<회차>`: 잘못된 번호는 `/` 로 보낸다
- [x] 최근 20회를 내림차순으로 읽는 조회
- [x] 메모리 캐시에서 답하는 경우와 같은 회차를 동시에 부르는 경우

확인할 것:

- [x] 시험용 DB 를 만드는 SQL 이 두 파일에 복사돼 있다. `tests/support/luck/` 하나로 모으고 기준 마이그레이션을 적용하게 바꾼다
- [x] 회차 예시를 만드는 함수도 세 파일에 복사돼 있다. `tests/support/luck/` 로 모은다
- [x] 첫 화면의 최신 회차가 빌드할 때의 회차로 굳지 않는다
- [x] 최신 회차의 결과가 아직 없으면 직전 회차를 보인다
- [x] canonical 과 공유 이미지의 주소를 사이트 표에서 만든다. 지금은 요청의 주소로 만들어 프록시 뒤에서 달라진다
- [ ] `@libsql/client` 를 0.18 로 올린 뒤 저장과 조회를 다시 확인했다. 로컬 파일 DB 로는 확인했다. 원격 DB 는 확인하지 않았다
- [x] 회차를 넣는 스크립트가 한국 날짜로 계산한다. UTC 보다 느린 시간대에서 돌리면 추첨일이 하루 밀린다
- [x] 글꼴을 읽지 못한 OG 이미지가 정상 응답으로 나가지 않는다
- [x] CSP 를 새로 정했다. 지금 값은 Next 의 인라인 스크립트를 막는다. 다른 사이트의 favicon 을 위한 예외도 뺀다
- [x] CORS 는 `/api` 와 `/og` 에만 걸린다
- [x] 금액 칸은 64비트 정수다. DB 를 바꾸게 되면 총 당첨금이 32비트를 넘는다 (DB 를 바꾸지 않았다)
- [x] 당첨번호 시험은 이름이 "당첨번호" 인 목록 안에서만 찾는다. 새 시안의 로또 용지에 1~45 가 모두 나온다

## 이 문서에서 새로 정한 이름

[structure.md](./structure.md) 의 표에 없는 자리다. 여러 사이트가 쓰는 자리는 모두 그 문서로 옮겼다.

| 자리 | 내용 |
| --- | --- |
| `docs/utils/blog/` | 배너 자르기 스크립트 |
| `docs/utils/trender-backfill/` | 실행하지 않는 백필 기록. 남기기로 했을 때만 만든다 |
| `public/sites/badge/static/icon/` | 공개 주소를 유지하는 배지 아이콘 |

## 먼저 정할 것

| 정할 것 | 추천 | 걸리는 곳 |
| --- | --- | --- |
| keyboard-studio 의 쓰지 않는 `vendor` 파일 33개 삭제 | 지운다 | keyboard-studio |
| keyboard-studio 의 풋프린트 문제를 이번에 고칠지 | 고친다 | keyboard-studio |
| calendar 의 영어와 일본어 문구를 남길지 | 지운다 | calendar |
| calendar 를 검색에 노출할지 | 소개 화면만 노출한다 | calendar |
| hex 로 저장된 그룹 색을 아홉 색으로 바꿀지 | 수를 센 뒤 한 번에 바꾼다 | calendar, 관리 화면 |
| trip 의 여행 HTML 파일 삭제 | 지운다 | trip |
| trender 의 백필 도구를 남길지 | 지운다 | trender |
