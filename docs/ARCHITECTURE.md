# 구조

최종 갱신: 2026-12-25. 규칙은 루트 [AGENTS.md](../AGENTS.md) 가 단일 출처이고, 이 문서는 무엇이 어디에 있는지를 적는다.

## 한눈에 보기

- 사이트 16개가 레포 루트의 Next.js 앱 하나에 있다. 도메인은 사이트마다 따로 둔다. [결정](./acknowledge/2026-12-25-single-app.md)
- 코드는 `src/{app,widgets,features,entities,shared}` 에 있다. 폴더와 파일의 이름은 [구조 문서](./memory/single-app/structure.md)에 있다.
- 결과물은 컨테이너 하나이고 서버 한 대에서 nginx 뒤에 띄운다. 이미지는 서버 밖에서 만든다.
- 디자인은 npm 에 배포된 Sharpening(`@sharpening/core`, `@sharpening/css`)을 쓴다. Sharpening 의 코드는 이 레포에 없다. [적용 방향](./acknowledge/2026-12-23-sharpening-direction.md)
- 합치기 전의 앱 11개는 지웠다. 비교할 때는 이 레포의 커밋 `3ceb6e3` 을 [따로 받아](./memory/development-pitfalls.md) 띄운다.

## 사이트

이름, 주소, 환경변수 접두사, 언어 경로는 `src/shared/constants/site.ts` 에만 둔다.

| 폴더 | 하는 일 | 데이터 | 로그인 | 운영 주소 |
| --- | --- | --- | --- | --- |
| [`badge`](./memory/sites/badge.md) | README 배지 만들기 | 그림은 hub 가 그린다 | 없음 | badge.hyns.dev |
| [`blog`](./memory/sites/blog.md) | 블로그와 로그 | hub | hub | blog.gumyo.net |
| [`calendar`](./memory/sites/calendar.md) | 일정 관리 | hub | hub | calendar.gumyo.net |
| [`gumyo`](./memory/sites/gumyo.md) | 관리 화면과 정책 | hub | hub | gumyo.net |
| [`iidx-rank`](./memory/sites/iidx-rank.md) | 난이도표와 점수 기록 | libSQL, 파일 저장소 | 자체 | iidx.hyns.dev |
| [`keyboard-studio`](./memory/sites/keyboard-studio.md) | 키보드 배열과 기판 설계 | 저장하지 않는다. 배열은 공유 링크에 담긴다 | 없음 | keyboard.gumyo.net |
| [`luck`](./memory/sites/luck.md) | 로또 회차 조회 | hub | 없음 | luck.gumyo.net |
| [`mail`](./memory/sites/mail.md) | 웹메일 | hub | hub | mail.gumyo.net |
| [`portfolio`](./memory/sites/portfolio.md) | 프로젝트 소개와 인쇄 | 레포의 JSON. 배지는 badge 의 그림이다 | 없음 | pf.hyns.dev |
| [`rbms`](./memory/sites/rbms.md) | 리듬 게임의 점수 서버. 화면을 옮기는 중이다 | hub | hub 의 rbms 세션 | bms.hyuns.uk |
| [`resume`](./memory/sites/resume.md) | 제출용 이력서 | hub | hub 세션만 읽는다 | resume.gumyo.net |
| [`rirekisyo`](./memory/sites/rirekisyo.md) | 일본식 이력서와 경력서 만들기, 인쇄 | hub | hub | rirekisyo.gumyo.net |
| [`scan-cropper`](./memory/sites/scan-cropper.md) | 사진 자르기와 스캔, PWA | 서버로 보내지 않는다 | 없음 | photo.hyns.dev |
| [`storage`](./memory/sites/storage.md) | 파일 보관함 | hub, 업로드 서버 | hub | storage.gumyo.net |
| [`trender`](./memory/sites/trender.md) | 기술 기사 모음 | hub | hub | trend.gumyo.net |
| [`trip`](./memory/sites/trip.md) | 여행 일정 | MySQL, 파일 저장소 | 자체 | trip.gumyo.net |

## 요청이 지나는 길

1. nginx 가 TLS, 압축, 본문 크기와 요청 수 제한을 맡고 `Host` 를 그대로 넘긴다. OG 이미지(`/og/`)와 배지 그림(`/api/image`, `/api/image.svg`)만 저장한다. `/_next/static/` 은 배포마다 모아 둔 폴더에서 직접 보내고, 아직 열지 않은 도메인은 503 으로 답한다. 예시는 [deploy/nginx](../deploy/nginx) 에 있다.
2. `src/proxy.ts` 가 `Host` 로 사이트를 고르고 `/sites/<사이트>` 를 앞에 붙여 다시 쓴다. 언어 이동, 로그인 이동, 보안 헤더도 여기에서 한다. 등록하지 않은 Host 와 `/sites/*` 를 직접 부른 요청은 404 다.
3. `src/app/sites/<사이트>` 의 라우트가 답한다. 사이트마다 root layout 이 따로 있다.

- 사이트마다 다른 언어 처리, 로그인이 필요한 주소, CSP 는 `src/shared/proxy/site-proxy-config.ts`, 모든 사이트에 같은 보안 헤더는 `src/shared/proxy/security-headers.ts` 에 있다. `next.config.ts` 에 헤더와 rewrite 를 두지 않는다.
- hub 로그인을 쓰는 사이트의 `/api/auth/*` 는 proxy 가 hub 로 넘긴다. iidx-rank 와 trip 은 자기 route 가 답한다.
- 서버 코드를 hub 로 옮긴 사이트는 nginx 가 `/api/*` 를 앱을 거치지 않고 hub 로 넘긴다. 로컬에서는 proxy 의 `hubApiPrefix` 가 대신한다. 켠 사이트는 rbms 이고, iidx-rank 와 trip 은 서버 코드를 옮길 때 켠다. luck 은 켜지 않는다. 자료는 hub 에 있지만 공개 API 의 모양이 달라 앱의 route 가 바꿔 답한다. rbms 의 난이도표 JSON 도 `hubFilePattern` 으로 함께 넘긴다.
- `/api/health` 는 `hubApiPrefix` 가 없는 모든 Host 에서 앱이 답한다. 컨테이너의 상태 확인이 쓴다.
  DB 와 hub 를 확인하게 바꾸지 않는다. 한 사이트의 장애가 모든 사이트가 든 컨테이너의 장애로 보인다.
- 주소 규칙의 자세한 내용과 이유는 [구조 문서](./memory/single-app/structure.md)의 "주소와 proxy" 에 있다.

## hub 와의 관계

hub 는 별도 레포인 API 서버다. 로그인, 글, 일정, 파일, 메일, 이력서, 기사 데이터를 가지고 배지 그림을 그린다. 원본은 TypeScript(`dev`)이고 Rust 로 옮긴 버전이 `rust-migration` 브랜치에 있다. 새 화면은 Rust 버전의 API 를 쓴다. 운영에서는 Rust 버전을 아직 쓰지 않으므로 도메인을 옮기기 전에 hub 를 먼저 배포한다.

- 화면은 hub 가 그리지 않는다. 관리 화면은 `gumyo.net/admin` 과 `gumyo.net/manage` 다.
- 서버와 브라우저가 부르는 주소가 다를 수 있다. 이름과 기본값은 [환경변수](./memory/environment.md)에 있다.
- 올리는 파일은 브라우저가 업로드 서버로 바로 보낸다. 업로드 서버의 응답 봉투는 hub 와 다르다.
- calendar 의 CalDAV 주소는 hub 가 답한다. 이미 설치된 프로필이 그 주소를 쓴다.
- 로컬에서 함께 띄울 때는 [local-hub](./utils/local-hub/README.md) 를 쓴다.

## 환경변수

이름, 쓰임, 비웠을 때의 동작은 [환경변수 문서](./memory/environment.md)에 있다. 테스트는 hub 주소와 시험 호스트의 값을 지우고 시작하므로 `.env` 에 넣어도 결과가 같다.

## 의존성

- 패키지와 버전은 루트 `package.json` 에 바로 적는다.
- lock 은 루트 `bun.lock` 하나다. 형식은 2 이고 Bun 1.4 이상이 필요하다. `packageManager` 를 `bun@1.4.5` 로 고정했다.
- 격리 설치라서 `package.json` 에 선언하지 않은 패키지는 가져올 수 없다. `bunfig.toml` 의 `linker` 가 정한다.

## 명령

모두 루트에서 실행한다.

| 할 일 | 명령 |
| --- | --- |
| 설치 | `bun install` |
| 타입 검사 · lint · 테스트 | `bun run typecheck` · `lint` · `test` |
| import 규칙 검사 | `bun run check:imports` |
| 포맷 검사 · 쓰기 | `bun run format:check` · `format` |
| 개발 | `bun run dev`. 사이트는 `http://<사이트>.localhost:3000` 으로 연다 |
| 빌드 | `bun run build`. `next build` 뒤에 `scripts/scan-cropper/build-pwa.ts` 가 `public/sites/scan-cropper/` 에 `sw.js` 와 `sw-assets.json` 을 만든다. scan-cropper 의 화면이 여섯 장이 아니면 멈춘다 |
| 빌드한 서버 실행 | `.next/standalone` 에 `public` 과 `.next/static` 을 복사하고 `HOSTNAME=localhost node server.js`. `NEXT_PUBLIC_HUB_API_URL` 을 넣고 빌드하고 띄운다 |
| 컨테이너로 띄우기 | `docker compose -f deploy/compose.example.yaml up --build --wait`. 키를 먼저 넣는다. 파일 위의 설명을 따른다. 주소는 `http://<사이트>.localhost:3600` |
| 배포 | `prod` 에 push 한다. 아래 "배포" 에 있다 |

루트 명령은 `src`, `tests`, `scripts` 와 루트 설정 파일만 다룬다. `cloudflare/` 는 읽지 않는다.

DB 와 자료:

| 할 일 | 명령 |
| --- | --- |
| 환경변수 검사 | `bun run check:env`. blog, iidx-rank, luck, trip 의 값만 본다 |
| iidx-rank | `bun run db:generate:iidx-rank` 는 DB 에 접속하지 않는다. `db:migrate:iidx-rank`, `db:seed-admins:iidx-rank`, `source:sync:iidx-rank` 는 `IIDX_` 값이 없으면 실패한다. 개발 DB 에는 앞에 `NODE_ENV=development` 를 붙인다 |
| iidx-rank 의 계정 정리 | `bun --conditions=react-server scripts/iidx-rank/reset-user.ts <이메일> [audit\|delete]`. 기본값 `audit` 은 수만 센다. `delete` 로 지운 파일은 되돌릴 수 없다. 종료 코드가 1 이고 `failedKeys` 가 나오면 그 키를 저장소에서 직접 지운다 |
| trip | `bun run db:migrate:trip`, `db:seed:trip`, `admin:set:trip <이메일>`. 마이그레이션은 `scripts/trip/migrate.ts` 로만 적용한다 |
| trender 의 기사 수집 | `bun --no-env-file scripts/trender/collect.ts [--only=<id>] [--dry-run]`. `--dry-run` 은 비밀 값 없이 돌고 hub 를 부르지 않는다 |

확인 도구:

| 할 일 | 명령 |
| --- | --- |
| 띄운 서버의 사이트별 응답과 화면 검사 | `bun docs/utils/site-check/check-sites.ts <주소>`. [설명](./utils/site-check/README.md) |
| scan-cropper 의 오프라인 검사 | `docs/utils/site-check/check-scan-cropper-offline.ts`. Next 를 올리거나 `scripts/scan-cropper` 를 고친 뒤에 운영 빌드로 돌린다. [설명](./utils/site-check/README.md) |
| 배포하는 동안의 응답과 옛 화면의 정적 파일 검사 | `docs/utils/deploy-check/check-deploy.ts`. `Dockerfile` 이나 `deploy/nginx` 를 고친 뒤에 돌린다. [설명](./utils/deploy-check/README.md) |
| 배지 그림을 옛 앱과 비교 | `docs/utils/badge-compare/compare-badges.ts`. 그리는 방법을 바꾼 badge 를 배포하기 전에 통과해야 한다. [설명](./utils/badge-compare/README.md) |
| 가짜 API 로 calendar 의 화면을 찍고 재기 | [visual-qa](./utils/visual-qa/README.md) |
| 가짜 API 로 mail 의 화면을 찍고 재기 | `node docs/utils/visual-qa/mail/matrix.mjs`. [설명](./utils/visual-qa/mail/README.md) |
| 옛 앱과 새 앱을 같은 자료로 띄우고 비교 | `bun --no-env-file docs/utils/local-hub/stack.ts start <사이트> --slot <번호>`. [설명](./utils/local-hub/README.md) |

옛 앱은 커밋 `3ceb6e3` 을 따로 받은 폴더에서 띄운다. [방법](./memory/development-pitfalls.md)

## 배포

`dev` 를 `prod` 에 올리면(`git push origin dev:prod`) `.github/workflows/deploy.yml` 이 배포한다. 문서만 바뀌어도 배포한다. 실패한 배포는 Actions 의 "배포" 를 `prod` 에서 손으로 다시 실행한다. 이미 배포한 커밋은 서버가 다시 받지 않을 수 있다. 이미지에 들어가는 공개 값이나 키만 바꿨으면 새 커밋으로 배포한다.

1. **검사**: `check.yml` 을 부른다. 타입 검사, lint, import 규칙, 포맷, 시험이 모두 통과해야 다음으로 간다. PR 과 `dev` 의 push 에서도 같은 검사가 돈다.
2. **만들기**: `prod` environment 의 값으로 이미지를 만들고, 띄워서 [응답 검사](./utils/site-check/README.md)를 한다. 이미지는 어디에도 올리지 않는다. 이름표는 `gumyo-app:<커밋>` 이다.
3. **서명**: GitHub 가 그 실행에 준 신분으로 서명한다. 서버는 이 레포의 `prod` 에서 `deploy.yml` 이 만든 이미지만 켠다. 파일 이름이나 브랜치를 바꾸면 서버의 설정도 바꾼다.
4. **보내기**: 사설망에 들어가 배포 키로 서버의 정해진 명령 하나를 부르고 이미지를 보낸다. 서버가 새 컨테이너를 옆에 띄워 상태를 확인한 뒤 nginx 를 바꾼다. 서버가 실패로 답하면 앞의 것이 계속 돈다. 이미지를 다 보낸 뒤 연결만 끊기면 Actions 는 실패로 끝나지만 서버는 배포를 끝까지 한다. 이때는 다시 돌리기 전에 서버에서 지금 도는 커밋을 본다.

- 되돌리기는 서버에서 한다. 배포 키로는 되돌리지 못한다. 서버의 구성과 명령은 비공개로 관리하고 이 레포에 적지 않는다.
- 필요한 값의 이름은 [환경변수](./memory/environment.md)의 "이미지 만들기와 배포" 에 있다. 하나라도 없으면 만들기 전에 멈춘다.
- hub 의 새 응답을 읽는 화면이면 hub 를 먼저 배포한다.
- 레포가 public 이라 Actions 의 기록도 누구나 본다. 주소와 비밀 값을 출력하지 않는다. artifact 와 빌드 캐시에도 이미지를 두지 않는다.

배포하기 전에 `bun run prepare:deploy` 를 한 번 실행한다. 아래 순서로 돌고 하나라도 실패하면 멈춘다. 실행 이미지에는 `scripts` 와 `drizzle` 이 없으므로 레포를 받은 곳에서 실행한다.

1. `check:env`
2. iidx-rank 의 마이그레이션
3. iidx-rank 의 관리자 지정. 이메일이 확인된 계정에만 역할을 준다
4. trip 의 마이그레이션

정기 작업:

| 작업 | 때 | 자리 |
| --- | --- | --- |
| iidx-rank 의 곡 목록 동기화 | 매일 UTC 18:00 | [deploy/crontab](../deploy/crontab) 이 `GET /api/catalog/sync` 를 부른다 |
| trip 의 AI 작업 재시도, 만료된 멱등 키와 쓰지 않는 업로드의 정리 | 1분마다 | 같은 파일이 `/api/cron/ai-dispatch` 를 부른다 |
| trender 의 기사 수집 | 매시간 17분 | `.github/workflows/trender-collect.yml` 이 수집해 hub 의 `/api/trender/ingest` 로 보낸다. 서버는 수집하지 않는다 |

cron 은 사이트의 `Host` 와 그 사이트의 비밀 값으로 앱을 직접 부른다.

앱과 따로 배포하는 것은 trip 의 인증 메일 Worker 하나다. 시험과 배포는 [cloudflare/trip-mail-worker](../cloudflare/trip-mail-worker/README.md) 에서 한다.

이미지, 메모리, 캐시, 종료의 설정과 이유는 [구조 문서](./memory/single-app/structure.md)의 "빌드와 컨테이너", 잰 값은 [점검 기록](./quality-assurance/2026-12-25-container.md)에 있다. 도메인을 옮기는 순서는 [PROCESS.md](./PROCESS.md) 에 둔다.
