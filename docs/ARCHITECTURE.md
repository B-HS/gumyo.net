# 구조

최종 갱신: 2026-12-23. 규칙은 루트 [AGENTS.md](../AGENTS.md) 가 단일 출처이고, 이 문서는 무엇이 어디에 있는지를 적는다.

## 한눈에 보기

- Bun workspace 하나에 앱 11개(`apps/*`)와 공용 패키지 2개(`packages/*`)가 있다.
- 앱을 하나로 합치지 않는다. 앱마다 Vercel 프로젝트와 도메인이 따로 있다.
- 앱끼리는 서로 가져오지 않는다. 함께 쓰는 코드는 `packages/` 에 둔다.
- 디자인은 npm 에 배포된 Sharpening(`@sharpening/core`, `@sharpening/css`)을 쓴다. Sharpening 의 코드는 이 레포에 없다.

## 앱

| 앱 | 하는 일 | 구성 | 데이터 | 운영 주소 |
| --- | --- | --- | --- | --- |
| `badge` | README 배지 만들기 | Bun 서버, Vercel 함수 | 없음 | badge.hyns.dev |
| `blog` | 블로그와 로그 | Next.js | b-hub | blog.gumyo.net |
| `calendar` | 일정 관리 | Next.js | b-hub | calendar.gumyo.net |
| `iidx-rank` | 서열표와 점수 기록 | Next.js | Turso, R2 | iidx.hyns.dev |
| `keyboard-studio` | 키보드 배열과 기판 설계 | Next.js | 저장하지 않는다. 배열은 공유 링크에 담긴다 | keyboard.gumyo.net |
| `luck` | 로또 회차 조회 | Hono, Vercel 함수 | Turso | luck.gumyo.net |
| `resume` | 제출용 이력서 | Next.js | b-hub | resume.gumyo.net |
| `scan-cropper` | 사진 자르기와 스캔 | Next.js, PWA | 서버로 보내지 않는다 | photo.hyns.dev |
| `storage` | 파일 보관함 | Next.js | b-hub, 업로드 서버 | storage.gumyo.net |
| `trender` | 기술 기사 모음 | Next.js | MySQL | trend.gumyo.net |
| `trip` | 여행 일정 | Next.js | MySQL, R2 | trip.gumyo.net |

원본 레포와 커밋은 [history](./history/2026-12-23-monorepo-migration.md) 에 있다.

## 패키지

| 패키지 | 내용 | 쓰는 앱 |
| --- | --- | --- |
| `@gumyo/mobile-input` | 좁은 화면에서 입력창 글자를 16px 로 두는 CSS. iPhone 에서 화면이 확대되지 않게 한다 | iidx-rank, keyboard-studio, trender, trip |
| `@gumyo/theme-script` | React 를 쓰지 않는 앱의 밝은·어두운 테마 전환 | badge, luck |

## b-hub 와의 관계

b-hub 는 별도 레포인 API 서버다. 로그인, 글, 일정, 파일, 이력서 데이터를 가진다. 원본은 TypeScript(`dev`)이고 Rust 로 옮긴 버전이 `rust-migration` 브랜치에 있다. Rust 버전은 아직 배포하지 않았다.

| 앱 | 주소를 정하는 환경변수 | 비웠을 때 |
| --- | --- | --- |
| blog, resume | `NEXT_PUBLIC_API_URL` | 운영 서버 `https://api.gumyo.net` |
| calendar | `API_URL`(서버), `NEXT_PUBLIC_API_URL`(브라우저) | `http://localhost:9999` |
| storage | `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_UPLOAD_SERVER_URL` | `http://localhost:9999` |

blog 와 resume 는 환경변수 없이 띄우면 운영 서버를 읽는다. 로컬에서 함께 띄울 때는 [local-hub](./utils/local-hub/README.md) 를 쓴다.

## 의존성

- 버전은 루트 `package.json` 의 `workspaces.catalog` 한 곳에서 정한다. 한 앱만 쓰는 패키지는 그 앱에 적는다.
- lock 은 루트 `bun.lock` 하나다. 형식은 2 이고 Bun 1.4 이상이 필요하다. `packageManager` 를 `bun@1.4.5` 로 고정했다.
- 격리 설치라서 앱의 `package.json` 에 선언하지 않은 패키지는 가져올 수 없다.

## 명령

| 할 일 | 명령(루트에서) |
| --- | --- |
| 설치 | `bun install` |
| 앱 하나 개발 | `bun run --cwd apps/<앱> dev` |
| 앱 하나 빌드 · 테스트 | `bun run --cwd apps/<앱> build` · `test` |
| 전체 빌드 · lint · 타입 검사 · 테스트 | `bun run build` · `lint` · `typecheck` · `test` |
| import 규칙 검사 | `bun run check:imports` |
| b-hub 와 함께 띄우기 | `bun --no-env-file docs/utils/local-hub/stack.ts` |

앱마다 있는 스크립트가 다르다. 예를 들어 blog 에는 테스트와 lint 가 없다.

## 배포에 쓰이는 설정

| 앱 | `vercel.json` 의 내용 |
| --- | --- |
| `badge`, `luck` | 프레임워크 없이 `.vercel/output` 을 만든다 |
| `iidx-rank` | 빌드할 때 DB 마이그레이션과 관리자 등록을 실행한다. `main` 만 배포한다. 매일 한 번 곡 목록을 동기화한다 |
| `scan-cropper` | 빌드 뒤에 PWA 파일을 만든다 |
| `trender` | 매시간 기사를 모은다 |
| `trip` | 5분마다 AI 작업을 보낸다. 큐를 쓴다 |

나머지 앱에는 `vercel.json` 이 없다.
