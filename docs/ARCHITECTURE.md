# 구조

최종 갱신: 2026-12-25. 규칙은 루트 [AGENTS.md](../AGENTS.md) 가 단일 출처이고, 이 문서는 무엇이 어디에 있는지를 적는다.

## 한눈에 보기

- 앱 11개를 레포 루트의 Next.js 앱 하나로 합치는 중이다. 도메인은 사이트마다 따로 둔다. [결정](./acknowledge/2026-12-25-single-app.md)
- 새 앱은 `src/{app,widgets,features,entities,shared}` 에 있다. 지금은 주소 처리(`src/proxy.ts`), 사이트마다의 root layout, 404, robots, 아이콘과 화면이 없는 공통 코드(`src/shared`), hub 데이터(`src/entities`)까지 있고 사이트의 화면은 없다. 폴더와 파일의 이름은 [구조 문서](./memory/single-app/structure.md)에 있다.
- 요청은 `src/proxy.ts` 가 `Host` 를 보고 `/sites/<사이트>` 로 다시 쓴다. 사이트의 이름과 주소는 `src/shared/constants/site.ts`, 사이트별 언어와 로그인 이동과 CSP 는 `src/shared/proxy/site-proxy-config.ts` 에 있다.
- 합치기 전의 앱 11개(`apps/*`)와 공용 패키지 2개(`packages/*`)는 비교가 끝날 때까지 Bun workspace 로 남긴다. 아래의 표는 이 앱들의 것이다.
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

합친 앱은 아래 이름을 쓴다. 값은 `.env` 에 사용자가 넣는다.

| 이름 | 쓰는 곳 | 비웠을 때 |
| --- | --- | --- |
| `HUB_API_URL` | 서버가 hub 를 부를 때 | 아래의 공개 주소 |
| `NEXT_PUBLIC_HUB_API_URL` | 브라우저, storage 의 CSP | 개발은 `http://localhost:9999`, 운영은 그 요청이 500 |
| `NEXT_PUBLIC_HUB_UPLOAD_URL` | storage 의 업로드와 CSP | hub 주소 |
| `<접두사>_SITE_URL` | blog, calendar, gumyo, resume, storage 의 시험 호스트. trip 은 개발에서만 | 운영 주소 |
| `TRIP_R2_PUBLIC_BASE_URL` | 빌드할 때 `next.config.ts` 가 trip 그림의 허용 주소로 읽는다 | trip 의 그림이 나오지 않는다 |
| `IMAGE_DEV_ORIGIN` | 로컬 검증에서만 넣는 개발용 그림의 출처(http 나 https). 빌드와 실행에 모두 넣는다. 운영 이미지의 빌드와 실행 환경에는 넣지 않는다 | 운영 그림의 호스트만 최적화한다 |

이미지를 만들고 실행할 때는 아래 이름도 쓴다.

| 이름 | 쓰는 곳 | 비웠을 때 |
| --- | --- | --- |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | 만들 때는 BuildKit secret `server_actions_key`, 실행할 때는 환경변수. 두 값이 같아야 한다. 이전 이미지로 되돌릴 때는 그 이미지를 만든 키를 넣는다 | 만들 때 비우면 배포마다 action 의 id 가 바뀐다. 실행할 때 비우거나 다르면 모든 요청이 500 |
| `SERVER_ACTIONS_FINGERPRINT` | 만들 때 넣는다. 위 키의 SHA-256 앞 12자리. 이미지에 남아 서버가 뜰 때 받은 키와 비교한다 | 키를 바꿔도 캐시 때문에 이전 키로 만든 이미지가 나올 수 있고, 다른 키로 띄워도 알아채지 못한다 |
| `NEXT_DEPLOYMENT_ID` | 만들 때만. 배포마다 다른 값 | 배포 전의 화면이 새 배포를 알아채지 못한다 |

테스트는 앞의 표에 있는 값들을 지우고 시작하므로 `.env` 에 넣어도 결과가 같다.

합치기 전의 blog 와 resume 는 환경변수 없이 띄우면 운영 서버를 읽는다. 로컬에서 함께 띄울 때는 [local-hub](./utils/local-hub/README.md) 를 쓴다.

## 의존성

- 버전은 루트 `package.json` 의 `workspaces.catalog` 한 곳에서 정한다. 새 앱의 패키지는 루트에 적고, `apps/` 에서 한 앱만 쓰는 패키지는 그 앱에 적혀 있다.
- lock 은 루트 `bun.lock` 하나다. 형식은 2 이고 Bun 1.4 이상이 필요하다. `packageManager` 를 `bun@1.4.5` 로 고정했다.
- 격리 설치라서 자기 `package.json` 에 선언하지 않은 패키지는 가져올 수 없다. workspace 를 없앤 뒤에도 같도록 `bunfig.toml` 에 `linker` 를 적었다.

## 명령

| 할 일 | 명령(루트에서) |
| --- | --- |
| 설치 | `bun install` |
| 타입 검사 · lint · 테스트 | `bun run typecheck` · `lint` · `test` |
| import 규칙 검사 | `bun run check:imports` |
| 포맷 검사 · 쓰기 | `bun run format:check` · `format` |
| 개발 · 빌드 | `bun run dev` · `build`. 사이트는 `http://<사이트>.localhost:3000` 으로 연다 |
| 빌드한 서버 실행 | `.next/standalone` 에 `public` 과 `.next/static` 을 복사하고 `HOSTNAME=localhost node server.js`. `NEXT_PUBLIC_HUB_API_URL` 에 hub 주소를 넣고 띄운다. 없으면 storage 가 모두 500 이다 |
| 컨테이너로 띄우기 | `docker compose -f deploy/compose.example.yaml up --build --wait`. 키를 먼저 넣는다. 파일 위의 설명을 따른다. 주소는 `http://<사이트>.localhost:3600` |
| 이미지 만들기 | GitHub Actions 의 "컨테이너 이미지" 를 손으로 실행한다. 만들고 검사만 한다. 올리거나 배포하지 않는다 |
| 띄운 서버의 사이트별 응답과 화면 검사 | `bun docs/utils/site-check/check-sites.ts <주소>`. [설명](./utils/site-check/README.md) |
| 합치기 전의 앱 개발 | `bun run --cwd apps/<앱> dev` |
| 합치기 전의 앱 빌드 · 테스트 | `bun run --cwd apps/<앱> build` · `test` |
| 옛 앱과 새 앱을 같은 자료로 띄우고 비교 | `bun --no-env-file docs/utils/local-hub/stack.ts start <사이트> --slot <번호>`. [설명](./utils/local-hub/README.md) |

blog, keyboard-studio, resume, trender 는 작업 폴더의 `apps/` 에서 뜨지 않는다. 개발, 빌드, b-hub 와 함께 띄우기 모두 커밋 `3ceb6e3` 을 따로 받은 폴더에서 한다. [이유](./memory/workspace-pitfalls.md)

루트 명령은 `src`, `tests`, `scripts` 와 루트 설정 파일만 다루고 `apps/` 와 `packages/` 를 읽지 않는다. `apps/` 전체를 한 번에 돌리던 명령은 없앴다. 앱마다 있는 스크립트가 다르다. 예를 들어 blog 에는 테스트와 lint 가 없다.

## 배포에 쓰이는 설정

| 앱 | `vercel.json` 의 내용 |
| --- | --- |
| `badge`, `luck` | 프레임워크 없이 `.vercel/output` 을 만든다 |
| `iidx-rank` | 빌드할 때 DB 마이그레이션과 관리자 등록을 실행한다. `main` 만 배포한다. 매일 한 번 곡 목록을 동기화한다 |
| `scan-cropper` | 빌드 뒤에 PWA 파일을 만든다 |
| `trender` | 매시간 기사를 모은다 |
| `trip` | 5분마다 AI 작업을 보낸다. 큐를 쓴다 |

나머지 앱에는 `vercel.json` 이 없다.
