# Next.js 앱 하나로 병합

기록일: 2026-12-25. 앱마다 Vercel 프로젝트를 유지하려던 2026-12-23 의 [모노레포 통합 범위](./2026-12-23-monorepo-scope.md)를 대신한다. 그 문서에서 계속 유효한 결정은 아래에 옮겼다.

## 사용자 결정

- 앱 11개를 Next.js 앱 하나로 합치고 Vercel 을 쓰지 않는다. 서버 한 대에서 실행한다.
- 도메인은 지금처럼 사이트마다 따로 둔다. 주소는 nginx 와 `proxy.ts` 에서 처리한다.
- `cacheComponents` 를 쓰지 않는다.
- trender 의 수집은 외부에서 실행하고, 수집한 기사 데이터를 webhook 으로 보낸다. 서버는 받아서 저장만 한다.
- trender 의 DB 를 hub 로 옮긴다. 화면은 hub API 를 쓴다.
- 화면만 옮기지 않는다. `features` 와 `entities` 까지 모든 파일을 읽고 합칠 수 있는 것은 공통으로 만든다.
- Sharpening 을 전체에 적용한다.
- 앱별 `docs/` 를 하나의 프로젝트 문서로 합친다.
- 백엔드는 `B-HS/b-hub` 의 `rust-migration` 브랜치(hub)다. hub 는 API 만 맡고, hub 가 그리던 화면은 `gumyo.net/admin` 과 `gumyo.net/manage` 로 옮긴다.
- Sharpening 으로 바꾸면서 필요한 API 와 있으면 좋은 API 도 hub 에 구현한다.
- `gumyo.net` 의 루트는 비워 둔다. 홈페이지는 사용자가 새로 기획한다.
- 새로 만드는 화면은 시안을 아티팩트로 올려 승인받은 뒤 구현한다.
- badge 와 luck 은 Next.js 로 다시 작성하고 화면도 새로 디자인한다. 2026-12-23 에 승인한 시안은 쓰지 않는다.
- 서버에 함께 올릴 다른 서비스는 별도 세션에서 정한다. 이 작업의 범위가 아니다.

### 레포와 공개 범위 (2026-12-23)

- 공개한 웹 프로젝트를 이 레포에서 관리하고, 레포도 공개로 운영한다. 도메인은 사이트마다 따로 둔다.
- 커밋 이력은 옮기지 않고 파일만 옮긴다. 원본의 커밋 번호는 [이전 기록](../history/2026-12-23-monorepo-migration.md)에 있다.
- 작업은 `dev` 에 push 하고 배포는 `prod` 에서 한다. 2026-12-26 에 `main` 에서 바꿨다. hub 와 같은 이름이다.

### 첫 화면 (2026-09-09)

- 첫 화면은 스켈레톤 없이 서버가 완성한 HTML 로 보낸다. trip 에서 정했고 blog 도 같다. 공개 내용은 모두 이렇게 하고, 보는 사람에 따라 달라지는 조각에만 같은 크기의 자리를 둔다.

### 시안 확인 뒤의 결정 (2026-12-25)

- badge 와 luck 은 올린 시안대로 구현한다.
- 관리 화면은 Sharpening 의 예시 "운영 관리 콘솔" 의 규칙과 화면 종류를 따른다. 예시를 Sharpening 에 커밋한 뒤 적용한다.
- 앱마다 모양이 조금씩 다른 버튼, 목록, 댓글 같은 공통 조각은 **blog 의 모양을 기준으로 맞춘다.** 달라지는 곳은 구현하기 전에 시안으로 보여 준다.
- Sharpening 에 언어별 문구를 받는 속성을 추가한다. 여러 언어를 쓰는 사이트가 있어 필요하다.
- calendar 는 한국어만 쓴다. 이름은 BCalendar 로 통일하고 소개 화면만 검색에 노출한다.
- resume 은 제출용 이력서라 본문 배치를 바꾸지 않는다. 떠 있는 버튼만 Sharpening 컴포넌트로 바꾼다.
- trender 의 로그인은 hub 로그인으로 바꾼다. 키워드와 리포트 칸은 뺀다. 수집기는 GitHub Actions 에서 한 시간마다 실행하고 목록 캐시는 60초로 둔다.
- trender 의 기존 북마크는 주인과 연결하지 않은 채로 옮긴다. 나중에 사용자가 목록을 보고 하나씩 답하면 hub 계정에 연결하는 도구를 준비한다.
- KiCad 는 운영 서버에 설치하지 않는다. 서버에 필요한 프로그램이므로 설치 여부와 방법은 hub 레포의 문서에 적는다.
- 이전부터 있던 결함은 모두 고친다. 사이트를 옮길 때 그 사이트의 것을 함께 고친다.

## 뒤에 정한 것

- 사이트는 15개다. 합치기 전의 앱 11개에 `gumyo.net`, 웹메일(`mail.gumyo.net`), 포트폴리오(`pf.hyns.dev`), 일본식 이력서(`rirekisyo.gumyo.net`)를 더했다.
- 포트폴리오의 그림과 원고는 이미 공개된 것이므로 레포에 그대로 넣는다. rirekisyo 는 hub 의 새 응답이 필요하므로 hub 를 먼저 배포한다.
- AI 학습용 크롤러는 막지 않고 사이트마다 1분에 한 번만 받는다. 검색 엔진과 답변에 인용할 글을 찾는 봇에는 이 제한을 두지 않는다. [이름과 방법](../memory/seo.md)
- badge 의 그림은 hub 가 그린다. `/api/image` 의 주소와 파라미터는 유지한다.
- hub 가 그리던 정책 화면은 `gumyo.net/policy` 로 옮긴다.
- 전역 CSS 는 사이트마다 따로 둔다. trip 은 reset 을 쓰지 않고 resume 은 인쇄 배치를 지켜야 해서 하나로 묶을 수 없다.
- hub 주소의 환경변수는 서버용과 브라우저용 하나씩으로 합친다. 이름은 [환경변수 문서](../memory/environment.md)에 있다.

## 구현 방침

### 구조

- 전체가 `src/{app,widgets,features,entities,shared}` 를 함께 쓴다. 여러 사이트가 쓰는 것은 레이어 바로 아래(`src/features/comment`), 한 사이트만 쓰는 것은 레이어 안의 사이트 폴더(`src/features/trip/day-list`)에 둔다.
- alias 는 개인 컨벤션대로 레이어마다 하나다. 예: `@features/comment/comment-form`.
- 라우트는 `src/app/sites/<사이트>/` 에 두고 사이트마다 root layout 을 따로 둔다.
- 사이트 폴더끼리는 서로 가져오지 않는다.

### 주소

- nginx 는 TLS, 압축, 본문 크기와 요청 수 제한을 맡고 `Host` 를 그대로 넘긴다. 경로를 바꾸는 일은 `proxy.ts` 한 곳에서만 한다.
- `proxy.ts` 는 `Host` 를 보고 `/sites/<사이트>` 를 앞에 붙인다. calendar 의 `/calendar` 와 storage 의 `/storage` 처럼 사이트 이름과 같은 주소가 있어 `/<사이트>` 만으로는 구분되지 않는다.
- 정적 페이지에서 `usePathname` 은 서버에서 내부 경로, 브라우저에서 공개 경로를 돌려준다. `/sites/<사이트>` 를 떼는 공용 hook 으로 바꾼다. 대상은 18개 파일이다(trip 7, blog 4, iidx-rank 3, resume 2, trender 2).
- `revalidatePath` 에는 내부 경로를 넘긴다. 대상은 trip 10곳, trender 1곳이다.
- `robots`, `manifest`, `favicon.ico` 는 Next 가 `app` 최상위에서만 인식한다. 사이트마다 route handler 나 `public/sites/<사이트>` 파일로 바꾼다.

### 캐시

- `'use cache'` 는 iidx-rank 의 함수 7개에만 있다. `unstable_cache` 로 바꾸고 태그는 유지한다.
- calendar, storage, scan-cropper 에는 `'use cache'` 가 없다. 설정을 끄고 동작을 확인한다. scan-cropper 의 `partialPrefetching` 은 `cacheComponents` 가 있어야 동작하므로 함께 뺀다.

### 환경변수

여러 앱이 같은 이름으로 다른 값을 썼다. 사이트 이름을 앞에 붙인다. 예: `TRIP_DATABASE_URL`, `IIDX_DATABASE_URL`.

### 기사 수신 webhook

DB 를 hub 가 가지므로 webhook 도 hub 가 받는다. 주소, 테이블, 오류 응답은 [스키마와 API 스펙](../memory/single-app/trender-hub-spec.md)에 있다.

- 본문: `{ providerId, items: [{ url, titleOriginal, lang, publishedAt, contentOriginal }] }`. 옛 수집기의 `CrawledItem` 과 항목은 같지만 시각의 형식이 다르다. 옛 수집기는 시간대가 없는 UTC 문자열을 만들었다.
- 인증: 시각과 본문 해시를 묶은 HMAC-SHA256 서명. 본문을 읽기 전에 헤더만으로 확인한다. 5분이 지난 요청은 거절한다.
- 검증: 항목마다 검사하고, 등록된 `providerId` 만 받는다. `publishedAt` 은 시간대가 있는 ISO 8601 만 받아 UTC 로 저장한다. 날짜가 없는 소스가 있어 빈 값도 받는다.
- 중복: `articles.url` 이 이미 유일 키다. 있는 주소는 건너뛰고 추가한 수와 건너뛴 수를 돌려준다.
- 수신한 뒤 화면 서버에 갱신을 요청하지 않는다. 목록의 캐시가 60초라 저절로 바뀐다.
- 수집이 끊긴 것을 알 수 있게 마지막 수신 시각을 확인하는 방법을 둔다.

## Vercel 기능의 대체

| 쓰던 것 | 앱 | 바꿀 방법 |
| --- | --- | --- |
| Workflow | trender | 수집은 webhook. 꺼져 있는 리포트 생성도 서버에서 실행하지 않는다 |
| Queue | trip | 이미 있는 `trip_ai_dispatch` 대기열 테이블로 서버 안에서 처리 |
| Cron | iidx-rank, trip | 서버의 cron 이 기존 주소를 호출 |
| Build Output API | badge, luck | Next.js 로 재작성하면서 삭제 |
| Analytics, Speed Insights | blog, iidx-rank, resume, scan-cropper, trender, trip | 삭제 |
| OpenTelemetry | scan-cropper | 삭제 |

trip 은 Vercel 밖에서 대기열을 `queueMicrotask` 로 대신하는데, 실행 전에 `sent` 로 기록해 프로세스가 죽으면 작업을 잃는다. 끝난 뒤에 완료로 기록하도록 바꾼다. 지금의 방식은 [trip 문서](../memory/sites/trip.md)에 있다.

## 근거

2026-12-25 에 임시 복사본에서 앱을 빌드해 동시에 띄우고 쟀다. macOS 에서 잰 값이다. luck 은 로컬 파일 DB 를 지원하지 않아 빠졌다.

- 앱 10개를 따로 띄우면 유휴 약 1.2GB, 앱마다 차례로 요청을 보낸 직후 약 2.7GB 다. Next 앱 하나의 유휴 메모리는 약 110MB 다.
- trip 빌드는 메모리를 최대 4.2GB 쓴다. 병합한 앱은 더 쓸 수 있으므로 운영 서버에서 빌드하지 않는다. 밖에서 이미지를 만들고 서버는 실행만 한다.

## 감수하는 것

- 앱 하나의 빌드 실패나 메모리 초과가 모든 사이트에 영향을 준다. 자동 재시작과 메모리 상한을 둔다.
- 사이트 하나만 고쳐도 전체를 다시 배포한다.
- `images`, `htmlLimitedBots` 같은 설정이 모든 사이트에 함께 적용된다. trender 의 이미지 허용 주소 `**` 는 병합할 때 좁힌다.

## 기각한 방법

- **앱을 나눠 두고 서버 한 대에서 함께 실행하기**: 장애가 앱마다 나뉘고 고칠 코드가 적다. 사용자가 앱 하나로 합치기로 했다.
- **`cacheComponents` 를 모든 사이트에 켜기**: `dynamic`, `revalidate`, `dynamicParams`, `runtime` 을 쓰는 다섯 앱을 고쳐야 한다. 끄면 고칠 코드가 iidx-rank 에 모인다.
- **webhook 은 신호만 보내고 수집은 서버가 하기**: 수집 부하가 운영 서버에 남는다.
- **nginx 에서도 경로 바꾸기**: 같은 규칙을 두 곳에서 관리하게 된다.
