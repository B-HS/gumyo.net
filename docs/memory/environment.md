# 환경변수

이름, 쓰임, 비웠을 때의 동작을 적는다. 값은 적지 않는다. 새 이름을 더하면 이 문서에도 적는다. 사이트 코드가 읽는 이름의 원본은 `src/shared/<사이트>/server/env.ts` 다.

## 규칙

- 이름은 사이트의 접두사로 시작한다. hub 주소처럼 모든 사이트가 같은 값을 쓰는 것과 앱 전체의 설정에는 접두사가 없다. 접두사는 `src/shared/constants/site.ts` 에 있다.
- `NEXT_PUBLIC_` 값은 빌드할 때 코드에 들어간다. 바꾸면 이미지를 다시 만든다. 나머지는 따로 적지 않으면 실행할 때 읽으므로 다시 시작하면 바뀐다.
- 빈 값은 없는 것과 같다. 사이트의 값은 그 사이트가 처음 쓸 때 검사하므로 한 사이트의 누락이 다른 사이트를 막지 않는다.
- 값의 앞뒤 공백은 공통 함수가 지우지 않는다. 비밀 값이 달라지면 로그인이 풀리고 암호화해 둔 값을 읽지 못한다. 사이트를 옮길 때도 값을 그대로 넣는다.
- 배포하기 전에 `bun run check:env` 로 blog, iidx-rank, luck, trip 의 필수 값과 형식을 검사한다. 선택 값이 빠진 것과 hub 주소가 없는 것은 잡지 못한다.
- better-auth 는 접두사 없는 `BETTER_AUTH_URL` 과 `BETTER_AUTH_SECRET` 을 스스로 읽는다. 그 이름으로 넣지 않는다.

## 공통

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `NEXT_PUBLIC_HUB_API_URL` | 브라우저가 hub 를 부르는 주소. gumyo, mail, storage, trender 의 CSP 에도 들어간다 | 개발은 `http://localhost:9999`. 운영은 그 주소를 쓰는 요청이 500 이다. 이 네 사이트는 모든 주소가 500 이다 |
| `HUB_API_URL` | 서버가 hub 를 부르는 주소. 운영에서는 방문자의 주소 머리글을 덮어쓰는 프록시를 거치지 않는 내부 주소를 넣는다. 거치면 모든 방문자가 hub 의 요청 한도 하나를 나눠 쓴다 | 위의 공개 주소 |
| `NEXT_PUBLIC_HUB_UPLOAD_URL` | 업로드 서버의 주소. storage 의 올리기와 CSP, mail 의 본문 정화가 쓴다 | hub 의 공개 주소 |
| `<접두사>_SITE_URL` | 시험 호스트의 주소. `BLOG_`, `CALENDAR_`, `GUMYO_`, `MAIL_`, `RESUME_`, `RIREKISYO_`, `STORAGE_`, `TRENDER_` 가 읽고 `TRIP_` 은 개발에서만 읽는다. 서버를 띄울 때 한 번 읽고, 빌드할 때 만드는 응답에는 빌드할 때의 값이 들어간다 | 운영 주소. 운영에는 넣지 않는다 |
| `IMAGE_DEV_ORIGIN` | 로컬 검증에서 최적화할 그림의 출처(http 나 https). 빌드와 실행에 모두 넣는다. 운영 이미지에는 넣지 않는다 | 운영 그림의 호스트만 최적화한다 |

## 이미지 만들기와 배포

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | 만들 때는 BuildKit secret `server_actions_key`, 실행할 때는 환경변수. 두 값이 같아야 한다. 이전 이미지로 되돌릴 때는 그 이미지를 만든 키를 넣는다 | 만들 때 비우면 배포마다 action 의 id 가 바뀐다. 실행할 때 비우거나 다르면 모든 요청이 500 이다 |
| `SERVER_ACTIONS_FINGERPRINT` | 만들 때 넣는다. 위 키의 SHA-256 앞 12자리. 이미지에 남아 서버가 뜰 때 받은 키와 비교한다 | 키를 바꿔도 캐시 때문에 이전 키로 만든 이미지가 나올 수 있고, 다른 키로 띄워도 알아채지 못한다 |
| `NEXT_DEPLOYMENT_ID` | 만들 때만. 배포마다 다른 값 | 배포 전의 화면이 새 배포를 알아채지 못한다 |

이미지를 만들 때 넣어야 하는 공개 값은 셋이다. 브라우저 코드나 `next.config.ts` 에 들어가므로 서버의 환경변수로는 바뀌지 않는다: `NEXT_PUBLIC_HUB_API_URL`, `NEXT_PUBLIC_HUB_UPLOAD_URL`, `TRIP_R2_PUBLIC_BASE_URL`. 새 `NEXT_PUBLIC_` 값을 코드에서 읽으면 `Dockerfile` 의 `ARG` 와 `deploy.yml` 에도 넣는다. 빠지면 `tests/scripts/build-values.test.ts` 가 실패한다.

배포 워크플로는 아래 이름을 GitHub 의 `prod` environment 에서 읽는다. 하나라도 비어 있으면 이미지를 만들기 전에 멈춘다. environment 는 `main` 브랜치만 쓸 수 있게 제한하고, 배포마다 사용자의 승인을 받게 한다(Required reviewers). `main` 에는 강제 push 와 삭제를 막는 ruleset 을 둔다. 지문과 배포 값은 워크플로가 만든다.

| 이름 | 종류 | 내용 |
| --- | --- | --- |
| `NEXT_PUBLIC_HUB_API_URL`, `NEXT_PUBLIC_HUB_UPLOAD_URL`, `TRIP_R2_PUBLIC_BASE_URL` | variable | 위의 공개 값 |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | secret | 서버의 실행 환경에 넣은 것과 같은 값 |
| `WIREGUARD_CONFIG` | secret | 서버의 사설망에 들어가는 설정 파일 전체 |
| `DEPLOY_SSH_KEY` | secret | 배포 개인 키. 서버의 정해진 명령만 부를 수 있다 |
| `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS` | secret | 서버의 사설 주소와 그 호스트 키. 주소는 variable 에 두지 않는다. variable 은 공개된 기록에 그대로 나온다 |

사이트의 비밀 값은 GitHub 에 두지 않고 서버에만 둔다. 포트와 메모리처럼 값이 정해진 이름은 `Dockerfile` 에 있다.

## blog

모두 선택이다. 실행 환경에만 넣는다. 이 값이 들어가는 화면은 모두 서버가 뜬 뒤에 그리므로 `Dockerfile` 은 받지 않는다. blog 에서 빌드할 때 만드는 것은 `robots.txt` 하나다. `generateStaticParams` 가 빈 배열이 아닌 화면을 만들면 `ARG` 로도 받아야 한다.

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `BLOG_ANALYTICS_ENABLED` | `1` 이면 Google Analytics 와 Tag Manager 를 켠다. 화면을 요청할 때 그리므로 실행 환경에 꼭 넣는다 | 오류 없이 꺼진다. `check:env` 도 알리지 않는다 |
| `BLOG_GOOGLE_SITE_VERIFICATION`, `BLOG_NAVER_SITE_VERIFICATION`, `BLOG_BING_SITE_VERIFICATION` | 검색 엔진의 소유 확인 태그 | 태그를 넣지 않는다 |

## iidx-rank

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `IIDX_DATABASE_URL` | libSQL 주소 | 개발은 로컬 파일 DB. 그 밖에는 모든 화면이 500 이다 |
| `IIDX_TURSO_AUTH_TOKEN` | 원격 DB 의 토큰 | 토큰 없이 접속한다. 로컬 파일 DB 에는 필요 없다 |
| `IIDX_BETTER_AUTH_URL` | 로그인의 기준 주소. 외부 로그인의 콜백 주소가 여기에서 나온다 | 개발은 `http://iidx-rank.localhost:3000`. 그 밖에는 모든 화면이 500 이다 |
| `IIDX_BETTER_AUTH_SECRET` | 세션 서명 키. 32자 이상. 바꾸면 모두 로그아웃된다 | 개발에서도 화면이 500 이다 |
| `IIDX_ADMIN_BOOTSTRAP_EMAILS` | 관리자로 정할 이메일. 쉼표로 나눈다. 이메일이 확인된 계정에만 적용한다 | 새 관리자를 정하지 않는다. 이미 관리자인 계정은 그대로다 |
| `IIDX_CRON_SECRET` | 곡 목록 동기화 cron 의 비밀 값. 32자 이상 | cron 의 요청을 거절한다 |
| `IIDX_R2_ACCESS_KEY`, `IIDX_R2_SECRET_KEY`, `IIDX_R2_URL` | 사진과 게시판 그림의 저장소 | 하나라도 없으면 파일 주소가 503 이다 |
| `IIDX_GITHUB_CLIENT_ID` 와 `IIDX_GITHUB_SECRET_KEY`, `IIDX_NAVER_CLIENT_ID` 와 `IIDX_NAVER_SECRET_KEY` | 외부 로그인 | 두 값이 모두 있는 제공자의 버튼만 나온다 |
| `IIDX_EXTENSION_ORIGINS` | 기록을 직접 보낼 수 있는 확장 프로그램의 출처(`chrome-extension://`). 쉼표로 나눈다 | 사이트의 가져오기 화면으로만 받는다 |

## keyboard-studio

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `KEYBOARD_KICAD_CLI` | 기판과 회로도의 그림을 만드는 `kicad-cli` 실행 파일의 경로 | macOS 의 기본 설치 경로와 `PATH` 에서 찾는다. 없으면 그림 주소가 503 이고 화면이 안내한다. 운영 서버에는 KiCad 를 설치하지 않으므로 비워 둔다 |

## luck

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `LUCK_TURSO_DATABASE_URL` | libSQL 주소. 로컬은 `file:` 주소 | luck 의 화면, `/api`, `/og` 가 500 이고 `check:env`, `db:migrate:luck`, `db:seed:luck` 이 실패한다. 빌드와 `db:generate:luck` 은 된다 |
| `LUCK_TURSO_AUTH_TOKEN` | 원격 DB 의 토큰 | 토큰 없이 접속한다. 로컬 파일 DB 에는 필요 없다 |
| `LUCK_ALLOWED_ORIGIN` | `/api` 와 `/og` 의 CORS 에 넣는 출처. 끝의 빗금이나 경로가 있어도 출처만 쓴다 | `https://luck.gumyo.net` |

## trender 의 수집

사이트가 아니라 GitHub Actions 의 수집 워크플로가 읽는다. `trender-test` 와 `trender-production` Environment 에 따로 넣는다.

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `HUB_API_URL` (secret) | 기사를 받을 hub | 수집이 실패한다. `--dry-run` 에는 필요 없다 |
| `TRENDER_WEBHOOK_SECRET` (secret) | 요청의 서명 키. 받는 hub 의 값과 같고, 시험과 운영의 값은 달라야 한다 | 위와 같다 |
| `TRENDER_COLLECT_ENABLED` (저장소 variable) | `1` 이면 예약 수집을 켠다 | 손으로 실행할 때만 돈다 |

## trip

| 이름 | 쓰임 | 비웠을 때 |
| --- | --- | --- |
| `TRIP_DATABASE_URL` | MySQL 주소 | 실행되지 않는다 |
| `TRIP_BETTER_AUTH_URL` | 로그인의 기준 주소. 외부 로그인의 콜백 주소가 여기에서 나온다 | 실행되지 않는다 |
| `TRIP_BETTER_AUTH_SECRET` | 세션 서명 키. 바꾸면 모두 로그아웃된다 | 실행되지 않는다 |
| `TRIP_R2_ACCOUNT_ID`, `TRIP_R2_ACCESS_KEY_ID`, `TRIP_R2_SECRET_ACCESS_KEY`, `TRIP_R2_BUCKET`, `TRIP_R2_PUBLIC_BASE_URL` | 올린 그림의 저장소. 묶음이다 | 하나라도 없으면 그림을 올릴 수 없다. 링크 첨부는 된다 |
| `TRIP_R2_PUBLIC_BASE_URL` (빌드) | 빌드할 때도 넣는다. `next.config.ts` 가 그림의 허용 주소로 읽는다 | 빌드할 때 비우면 trip 의 그림이 나오지 않는다 |
| `TRIP_GITHUB_CLIENT_ID` 와 `TRIP_GITHUB_CLIENT_SECRET`, `TRIP_NAVER_CLIENT_ID` 와 `TRIP_NAVER_CLIENT_SECRET` | 외부 로그인 | 두 값이 모두 있는 제공자의 버튼만 나온다 |
| `TRIP_EMAIL_WORKER_URL`, `TRIP_EMAIL_WORKER_TOKEN`, `TRIP_EMAIL_FROM` | 인증 메일. 묶음이다. [Worker](../../cloudflare/trip-mail-worker/README.md) 의 비밀 값, 보내는 주소와 같아야 한다 | 하나라도 없으면 메일 확인을 요구하지 않는다 |
| `TRIP_APP_ENCRYPTION_KEY` | 사용자의 AI 키를 암호화하는 값. base64 로 적은 32바이트. 바꾸면 저장된 키를 풀 수 없어 사용자가 다시 등록해야 한다 | 형식이 틀릴 때도 같다. AI 메뉴가 없고 `/settings/ai` 는 404 다 |
| `TRIP_CRON_SECRET` | AI 재시도와 정리 cron 의 비밀 값 | cron 의 요청을 거절한다 |
| `TRIP_SEED_OWNER_EMAIL` | `db:seed:trip` 이 예시 여행을 넣을 계정 | `db:seed:trip` 이 안내하고 끝난다 |
| `TRIP_AI_PROVIDER_MOCK` | `1` 이면 AI 가 가짜로 답한다. 시험에만 쓴다. 운영 값으로 켜져 있으면 `check:env` 가 실패한다 | 실제 제공자를 부른다 |

## 서버의 cron

`deploy/crontab` 은 앱의 비밀 값 `IIDX_CRON_SECRET`, `TRIP_CRON_SECRET` 과 함께 `APP_ORIGIN` 을 읽는다. `APP_ORIGIN` 은 서버에서 앱 컨테이너를 부르는 주소이고 앱은 읽지 않는다.

## hub 쪽에 필요한 값

hub 가 읽는 이름과 설명은 hub 레포에 있다. 이 앱의 화면이 제대로 나오려면 관리 화면의 주소(`CONSOLE_URL`), 달력 앱이 부르는 주소(`CALDAV_PUBLIC_URL`), 배지 글꼴의 저장 폴더(`FONT_DIRECTORY`), 수집의 서명 키(`TRENDER_WEBHOOK_SECRET`)가 맞아야 한다.

## 옛 이름

합치기 전의 앱에서 이름만 바뀐 것이다.

| 옛 이름 | 앱 | 새 이름 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | blog, calendar, resume | `NEXT_PUBLIC_HUB_API_URL` |
| `NEXT_PUBLIC_API_BASE_URL` | storage | `NEXT_PUBLIC_HUB_API_URL` |
| `API_URL` | calendar | `HUB_API_URL` |
| `NEXT_PUBLIC_UPLOAD_SERVER_URL` | storage | `NEXT_PUBLIC_HUB_UPLOAD_URL` |
| `SITE_URL` | blog | `BLOG_SITE_URL` |
| `NEXT_PUBLIC_APP_URL` | trip | `TRIP_SITE_URL` |
| `KICAD_CLI` | keyboard-studio | `KEYBOARD_KICAD_CLI` |
| `VERCEL` 로 켜던 통계 | blog | `BLOG_ANALYTICS_ENABLED` |
| 접두사 없는 이름 | blog 의 소유 확인, iidx-rank, luck, trip | 앞에 `BLOG_`, `IIDX_`, `LUCK_`, `TRIP_` 만 붙인다 |

없앤 것: `PCB_SCRATCH_DIR`, `VERCEL`, `VERCEL_ENV`, `VERCEL_QUEUE_*`, badge 의 `CACHE_MAX_SIZE` 와 `CACHE_MAX_ITEMS`, storage 의 `NEXT_PUBLIC_MAX_UPLOAD_SIZE_BYTES`. 올리기의 상한과 막는 확장자는 hub 의 용량 응답(`limits`)에서 읽는다.
