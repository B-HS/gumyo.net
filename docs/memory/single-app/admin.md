# gumyo.net 관리 화면

기준일: 2026-12-25. hub 저장소의 `rust-migration` 브랜치 `21d223b` 의 코드와 대조했다.

hub 가 그리던 화면을 `gumyo.net/admin`, `gumyo.net/manage`, `gumyo.net/policy` 로 옮길 때 만들 화면과 hub 에 더할 API, 지울 코드를 적는다. 결정은 `docs/acknowledge/2026-12-25-single-app.md`, 폴더와 공통 파일의 이름은 [구조 문서](./structure.md)를 따른다. 할 일 번호는 `docs/PROCESS.md` 4절의 것이다.

화면은 코드만 읽고 적었다. hub 에 더할 API 는 하나만 빼고 hub 의 작업 브랜치에 구현했고, API 를 적은 곳은 구현한 결과에 맞췄다. 운영의 설정값과 데이터는 확인하지 않았다. `src/pages` 처럼 앞에 저장소 이름이 없는 `.rs` 파일의 경로는 hub 저장소 기준이다.

## 먼저 알아 둘 것

- 새 API 는 Rust 판 hub 에만 있다. hub 의 운영 전환이 끝나고 새 API 가 배포된 뒤에야 이 화면을 운영에서 쓸 수 있다.
- admin, manage 의 시안과 상세 화면 예시를 사용자가 승인한 뒤에 화면을 만든다(B1, U15). API 와 권한 시험은 먼저 만들었다.
- `gumyo.net` 의 루트에는 화면을 만들지 않는다.
- hub 의 화면 코드는 새 화면이 운영에서 동작한 뒤에 지운다(U13).

## hub 경로와 대조한 결과

`src/pages` 의 라우터에서 경로를 뽑아 아래 "대신하는 hub 경로" 와 기계로 비교했다.

- hub 의 화면 경로는 168개다. GET 75개, POST 93개다. `/admin` 과 `/manage` 양쪽에 붙는 로그인 경로를 따로 셌다.
- 168개가 모두 이 문서의 화면 하나에만 들어 있다. 빠진 것과 겹친 것이 없다.
- hub 의 메뉴 53개(admin 37, manage 16)는 메뉴 19개로 묶었다.
- 루트 주소는 GET 말고 PROPFIND 와 OPTIONS 도 받는다. 휴대폰 달력이 hub 를 찾을 때 쓴다. 화면이 아니므로 새 화면은 필요 없고, 화면 코드를 지우기 전에 옮긴다. 방법은 "hub 화면 코드를 지우는 순서" 에 있다.
- 새 화면은 주소가 있는 것이 64개다. hub 의 화면 하나를 여러 주소로 나눈 것과, hub 에 없던 상세 화면 2개(메일 계정, 로그 이벤트)가 들어 있다.

## hub 에 있던 상세 화면

hub 에서 주소가 따로 있던 상세 화면 8개는 새 앱에서도 주소가 있는 상세 페이지다. 빠른 보기 패널로 대신하지 않는다.

| hub 경로 | 새 주소 | 화면 종류 |
| --- | --- | --- |
| `/admin/users/{id}` | `/admin/users/[userId]` | 레코드 상세 |
| `/admin/messages/{id}` | `/admin/messages/[messageId]` | 나누어 보기 |
| `/admin/resumes/{id}` | `/admin/resumes/[resumeId]` | 편집 상세 |
| `/admin/blog/tools/{id}/edit` | `/admin/blog/links/[linkId]` | 편집 상세 |
| `/manage/mail/messages/{id}` | `/manage/mail/messages/[messageId]` | 나누어 보기 |
| `/manage/calendar/events/{uid}` | `/manage/calendar/events/[uid]` | 편집 상세 |
| `/manage/drive/assets/{id}` | `/manage/drive/assets/[assetId]` | 레코드 상세 |
| `/manage/resume/{id}` | `/manage/resume/[resumeId]` | 편집 상세 |

- 상세 화면은 주소로 바로 열리고, 새로고침과 뒤로 가기가 동작한다.
- 없는 대상을 열면 JSON 이 아니라 안내 화면과 목록으로 가는 버튼이 나온다.
- 나누어 보기의 상세도 자기 주소가 있다. 1024px 미만에서는 본문만 있는 화면이 된다.

## 메뉴와 탭

메뉴의 첫 탭이 메뉴의 주소다. 탭은 주소가 바뀌는 링크다. 볼 권한이 없는 탭은 보이지 않고, 볼 수 있는 탭이 하나도 없으면 메뉴도 보이지 않는다.

admin 12개

| 메뉴 | 탭 |
| --- | --- |
| 현황 | 없음 |
| 사용자 | 사용자, 세션, API 토큰 |
| 블로그 | 글, 댓글, 분류, 이미지, 링크 |
| 메시지 | 메시지, 팔로우 |
| 메일 | 계정, 동기화, 메일, 첨부 |
| 달력 | 일정, 그룹, 구독, 삭제 기록 |
| 파일 | 파일, 폴더, 이동 기록 |
| 이력서 | 없음 |
| Spotify | 계정, API 키, 위젯 토큰 |
| 날씨 | API 키, 요청 기록, 예보 캐시 |
| AI | 연결, 대화, 프롬프트 |
| 로그 | 이벤트, 요청, 수집 토큰 |

manage 7개

| 메뉴 | 탭 |
| --- | --- |
| 현황 | 없음 |
| 메일 | 받은 메일, 계정, 동기화 기록 |
| 달력 | 일정, 그룹, 구독 주소 |
| 파일 | 파일, 폴더 |
| 이력서 | 없음 |
| 연결 | Spotify, AI |
| 키 | 없음 |

## 화면 종류

Sharpening 에 새로 만드는 예시 "운영 관리 콘솔" 의 규칙을 요약한 것이다. 이 예시는 아직 승인 전이다. 승인하면서 치수가 바뀌면 이 절과 다음 절을 고친다.

개요

- 지표 띠 4칸(좁은 화면은 2칸)과 나란한 목록 두 개를 둔다. 1024px 미만에서는 한 열로 쌓는다.
- 2560px 이상에서 아래가 비지 않게 목록을 세 열로 늘린다.

목록

- 제목 줄, 필터 바, 표, 하단 바로 이루어진다. 하단 바의 왼쪽은 전체 수와 범위, 오른쪽은 쪽 이동이다.

레코드 상세

- 제목 줄에 목록으로 돌아가기, 위치 표시, 이전과 다음, 더보기를 둔다.
- 신원, 사실 띠 4칸, 탭, 본문 순서다. 본문은 넓은 열과 속성 열이다. 속성 열은 1024px 이상에서 320px 이다.
- 되돌리기와 저장은 하단 바에만 둔다. 바뀐 것이 있을 때만 켜진다.
- 정지, 삭제처럼 주의가 필요한 동작은 속성 열의 맨 아래에 모은다.

나누어 보기

- 목록 칸은 360px 안팎이고 나머지가 본문 칸이다. 두 칸이 각각 제목 줄과 하단 바를 가진다.
- 고른 행은 배경과 `aria-current` 로만 표시한다. 굵은 선을 긋지 않는다.
- 읽음과 삭제 같은 상태는 두 칸에서 함께 바뀐다.
- 하단 바의 왼쪽은 순서와 전체 수, 오른쪽은 이전, 다음과 주요 동작이다.

편집 상세

- 1024px 이상에서 왼쪽은 구역 이름, 오른쪽은 입력이다. 좁은 화면은 위아래로 쌓는다. 구역 사이는 1px 선 하나다.
- 보기 방식(폼, JSON, 미리 보기)은 제목 줄에서 바꾼다. JSON 형식이 틀리면 줄 번호와 함께 알리고 저장을 막는다.
- 속성 열은 1280px 이상에서 320px 이다.
- 하단 바의 왼쪽은 저장 상태, 오른쪽은 되돌리기와 저장이다. 저장하지 않고 나가면 묻는다.

빠른 보기 패널

- 목록에서 오른쪽에 여는 `Sheet` 다. 핵심 속성만 보인다. 관련 표나 폼을 넣지 않는다.
- 상세 화면이 있는 목록은 "전체 보기" 로 상세에 보낸다. 패널이 상세 화면을 대신하지 않는다.
- 입력이 필요한 동작은 `Dialog` 로 연다.

## 높이와 틀

| 자리 | 높이 |
| --- | --- |
| 제목 줄 | 40px |
| 하단 바 | 40px |
| 사이드바 머리와 푸터 | 40px |
| 필터 바 | 36px |
| 구역 머리와 탭 | 36px |
| 한 줄 행(표와 목록) | 36px |
| 두 줄 행 | 56px |
| 표 머리 | 32px |
| 속성 행 | 32px |
| 나란한 목록의 맺음 바 | 36px |

- 높이는 테두리를 포함한 값이다. 안쪽 여백이 아니라 높이로 고정한다. 배지나 버튼이 들어간 행도 같은 높이다.
- 768px 이상에서는 셸의 높이를 화면에 고정하고 본문만 안에서 스크롤한다. 셸 위에 다른 막대가 있으면 그 높이를 뺀다.
- 제목 줄의 아래 선은 사이드바 머리의 아래 선과 이어진다. 하단 바의 위 선은 사이드바 푸터의 위 선과 이어진다. 차이는 0px 이다. 나누어 보기는 세 칸의 선이 한 줄로 이어진다.
- 768px 미만에서는 문서가 스크롤되고 하단 바는 내용 끝에 온다. 제목 줄의 첫 칸은 메뉴 열기이고, 상세 화면은 그다음이 목록으로 돌아가기다.
- 막대 안의 버튼은 간격 없이 막대의 높이를 채운다. 선은 한쪽만 가진다. 막대는 줄바꿈하지 않는다.
- 한 목록에 한 줄 행과 두 줄 행을 섞지 않는다. 나란한 두 목록은 머리, 행, 맺음 바의 높이와 행 개수가 같다. 개수가 다르면 같은 수까지만 보이고 나머지는 "전체 보기" 로 보낸다.
- 마지막 행의 아래 선은 상자의 선과 겹치지 않는다.
- 가로 스크롤은 표에만 둔다.
- 눈으로 보지 않고 브라우저에서 잰다. 폭은 390px, 1440px, 2560px 다.

## 화면이 함께 쓰는 조각

admin 과 manage 는 한 사이트(`gumyo`)이므로 사이트 폴더에 두고 함께 쓴다. 여러 사이트가 쓰는 조각은 구조 문서의 이름표에 있는 파일을 쓴다.

| 자리 | 하는 일 |
| --- | --- |
| `src/shared/gumyo/constants/console-menu.ts` | 메뉴, 탭, 필요한 권한 |
| `src/shared/gumyo/query/query-key.ts` | 관리 화면 전용 조회 키 |
| `src/widgets/gumyo/app-shell/` | 셸과 메뉴 조립 |
| `src/features/gumyo/console-pane/` | 제목 줄, 본문, 하단 바 |
| `src/features/gumyo/filter-bar/` | 필터 바와 주소 연결 |
| `src/features/gumyo/resource-table/` | 높이를 고정한 표, 정렬, 행 선택 |
| `src/features/gumyo/quick-view/` | 빠른 보기 패널 |
| `src/features/gumyo/record-detail/` | 레코드 상세의 틀 |
| `src/features/gumyo/split-view/` | 나누어 보기의 틀 |
| `src/features/gumyo/editor-detail/` | 편집 상세의 틀 |
| `src/features/gumyo/status-badge/` | 상태의 색과 글자 |
| `src/features/gumyo/attention-list/` | 먼저 처리할 것 목록 |
| `src/features/gumyo/copy-field/` | 가린 값의 보기와 복사 |
| `src/features/gumyo/credential-issue-dialog/` | 키와 토큰 발급 |
| `src/features/gumyo/mail-composer/` | 새 메일, 답장, 전달 |
| `src/entities/gumyo/<이름>/` | 관리 화면만 쓰는 데이터 |

- 본인 화면과 관리자 화면이 짝인 것은 같은 위젯을 쓴다. 위젯은 `scope`(`own`, `all`)를 받는다. `all` 이면 사용자 열과 사용자 필터를 더하고, 본인만 할 수 있는 동작을 숨긴다.
- 짝이 되는 화면은 메일 계정(목록, 상세), 동기화 기록, 올린 첨부, 일정, 일정 그룹, 파일, 이력서(목록, 상세), Spotify 계정, 키와 토큰, AI 연결이다.
- 관리자용 API 의 필드 이름과 형은 본인용과 같다. 예: 일정의 `title`, 날씨 키의 `todayUsage`, 파일의 `storageTiers`. 그래서 한 표가 두 범위를 모두 그릴 수 있다.
- 본인의 일정, 파일, AI 연결은 `src/entities/hub-calendar`, `src/entities/drive`, `src/entities/ai` 를 쓴다. 관리자용 조회는 권한과 주소가 다르므로 `src/entities/gumyo` 아래에 둔다.
- 메일, Spotify, 날씨, 사용자, 로그, 키, 종류가 셋인 이력서 목록은 관리 화면만 쓰므로 모두 `src/entities/gumyo` 아래에 둔다. web 이력서의 내용 스키마는 `src/entities/web-resume` 것을 쓴다.
- 블로그의 글, 댓글, 카테고리, 태그, 이미지, 메시지, 사이트 설정은 blog 와 함께 쓰는 공통 데이터 폴더에 둔다.
- `features` 는 데이터를 직접 읽지 않는다. 조회와 변경은 `src/widgets/gumyo` 가 연결한다.

## 모든 화면의 규칙

목록

- 필터, 정렬, 쪽 번호는 주소에 남긴다. 동작을 마친 뒤에도 보던 자리를 유지한다.
- 쪽은 서버가 나눈다. Sharpening 의 `DataTable` 은 받은 행만 정렬하고 행 선택이 없으므로 `Table` 로 만든다.
- 쪽 번호가 끝을 넘으면 마지막 쪽을 보인다.
- 목록은 카테고리, 사용자, 폴더를 번호가 아니라 이름이나 이메일로 고르게 한다.
- 비어 있을 때, 조건에 맞는 것이 없을 때, 불러오지 못했을 때를 다른 문구로 보인다.

동작

- 켜고 끄는 동작은 원하는 값을 보낸다. 누를 때마다 뒤집는 요청을 만들지 않는다.
- 대상이 없으면 404 를 받아 "이미 없는 항목" 이라고 알리고 목록을 다시 읽는다. 성공으로 알리지 않는다.
- 되돌릴 수 있는 동작은 확인 대신 "되돌리기" 가 있는 알림을 쓴다. 메시지 삭제, 로그 해결, 위젯 끄기가 해당한다.
- 되돌릴 수 없는 동작은 확인 창에 이름과 함께 사라지는 것을 적는다. 폴더는 안의 파일까지, 메일 계정은 저장된 메일까지, Spotify 계정은 키와 위젯까지 지워진다.
- 실패하면 이유를 알리고 입력한 값을 유지한다. 검증 오류는 해당 칸 아래에 보인다.
- 버튼 이름을 통일한다. 키와 토큰은 "폐기", 구독은 "연동 끊기", 나머지는 "삭제" 다.

비밀 값

- 발급한 값은 화면의 상태에만 두고 한 번만 보인다. 조회 캐시, 주소, 쿠키, 브라우저 저장소에 넣지 않는다.
- 닫기 전에 저장했는지 묻는다.

날짜와 시각

- 시각은 한국 시각으로 보인다. 일정의 시작과 끝은 예외다. 사용자 시간대의 시계 값이므로 바꾸지 않고 그대로 보인다.
- 기간 필터의 끝 날짜는 그날 끝까지 포함한다. 화면이 한국 시각의 하루 끝을 계산해 보낸다. 일정 목록(`/manage/calendar/events`, `/admin/calendar/events`)은 예외다. 일정의 시각은 사용자 시계 값이므로 시간대를 붙이지 않고 날짜만(`YYYY-MM-DD`) 보낸다. 삭제 기록(`/admin/calendar/deleted`)은 예외가 아니다.
- 종일 일정의 끝 날짜 보정은 `src/entities/hub-calendar` 한 곳에서만 한다.

역할

- 역할은 여러 개일 수 있다. 역할 이름을 비교하지 않고 `permissions` 로 판단한다.
- 사용자 상세로 가는 링크는 `user:get` 이 있는 사람에게만 건다.
- 화면마다 서버에서 권한을 확인한다. 메뉴를 숨기는 것으로 대신하지 않는다.

## Sharpening 에서 확인할 점

- `TableCell` 은 높이가 고정돼 있지 않다. 행 높이를 직접 정한다.
- `Chart` 는 가로 막대만 그린다. 시간별 요청과 오류의 세로 막대는 직접 만들거나 Sharpening 에 추가한다. 상세 화면 예시와 함께 정한다.
- `DatePicker` 는 날짜 하나만 고른다. 기간은 두 개를 나란히 둔다.
- `Sheet` 의 폭은 320px 이다.
- `LogInfoList` 의 값은 글자만 된다. 배지나 버튼이 들어가면 다른 속성 목록을 쓴다.
- 받는 사람 입력과 코드 편집기는 없다. 각각 `InputGroup` 과 `Badge`, 고정폭 `Textarea` 로 만든다.
- `docs/memory/sharpening-migration.md` 의 `Badge`, `Dialog` 여백, 이메일 대문자, 모바일 입력 문제도 확인한다.

## 화면 목록

"누가" 는 화면을 열 수 있는 역할이다. admin 은 모든 화면을 연다.

다음 절부터 화면마다 기능과 API 를 적는다. API 뒤에 괄호가 없으면 hub 에 있는 것을 그대로 쓴다. 괄호 안은 새로 만들지 고칠지와 만드는 순위다. 순위의 뜻은 "새로 만들거나 고치는 API" 에 있다.

| 주소 | 화면 | 종류 | 누가 |
| --- | --- | --- | --- |
| `/admin/login` | 관리자 로그인 | 독립 화면 | 공개 |
| `/manage/login` | 로그인 | 독립 화면 | 공개 |
| `/policy` | 개인정보처리방침과 이용약관 | 문서 | 공개 |
| `/admin` | 운영 현황 | 개요 | admin, editor, operator |
| `/admin/users` | 사용자 목록 | 목록 | admin |
| `/admin/users/[userId]` | 사용자 상세 | 레코드 상세 | admin |
| `/admin/sessions` | 세션 목록 | 목록 | admin |
| `/admin/api-tokens` | API 토큰 목록 | 목록 | admin |
| `/admin/blog/posts` | 글 목록 | 목록 | admin, editor |
| `/admin/blog/comments` | 댓글 목록 | 목록 | admin, editor |
| `/admin/blog/taxonomy` | 카테고리와 태그 | 목록 | admin, editor |
| `/admin/blog/images` | 이미지 목록 | 목록 | admin, editor |
| `/admin/blog/links` | 프로필과 링크 | 편집 상세 | admin, editor |
| `/admin/blog/links/[linkId]` | 링크 상세 | 편집 상세 | admin, editor |
| `/admin/messages` | 메시지 목록 | 나누어 보기 | admin, editor |
| `/admin/messages/[messageId]` | 메시지 상세 | 나누어 보기 | admin, editor |
| `/admin/messages/follows` | 팔로우 | 목록 | admin, editor |
| `/admin/mail/accounts` | 메일 계정 목록 | 목록 | admin |
| `/admin/mail/accounts/[accountId]` | 메일 계정 상세 | 레코드 상세 | admin |
| `/admin/mail/sync` | 동기화 기록 | 목록 | admin |
| `/admin/mail/messages` | 사용자의 메일 목록 | 목록 | admin |
| `/admin/mail/uploads` | 올린 첨부 | 목록 | admin |
| `/admin/calendar/events` | 일정 목록 | 목록 | admin |
| `/admin/calendar/groups` | 일정 그룹 목록 | 목록 | admin |
| `/admin/calendar/subscriptions` | 구독 목록 | 목록 | admin |
| `/admin/calendar/deleted` | 삭제한 일정 기록 | 목록 | admin |
| `/admin/drive/assets` | 파일 목록 | 목록 | admin |
| `/admin/drive/folders` | 폴더 목록 | 목록 | admin |
| `/admin/drive/lifecycle-logs` | 저장 위치 이동 기록 | 목록 | admin |
| `/admin/resumes` | 이력서 목록 | 목록 | admin |
| `/admin/resumes/[resumeId]` | 이력서 상세 | 편집 상세 | admin |
| `/admin/spotify/accounts` | Spotify 계정 목록 | 목록 | admin |
| `/admin/spotify/keys` | Spotify API 키 목록 | 목록 | admin |
| `/admin/spotify/widget-tokens` | 위젯 토큰 목록 | 목록 | admin |
| `/admin/weather/keys` | 날씨 API 키 목록 | 목록 | admin, operator |
| `/admin/weather/logs` | 날씨 요청 기록 | 목록 | admin, operator |
| `/admin/weather/cache` | 예보 캐시 | 목록 | admin, operator |
| `/admin/ai/providers` | AI 연결 목록 | 목록 | admin |
| `/admin/ai/sessions` | AI 대화 목록 | 목록 | admin |
| `/admin/ai/prompts` | AI 프롬프트 목록 | 목록 | admin |
| `/admin/logs` | 로그 이벤트 | 목록 | admin, operator |
| `/admin/logs/[eventId]` | 로그 이벤트 상세 | 레코드 상세 | admin, operator |
| `/admin/logs/requests` | API 요청 기록 | 목록 | admin, operator |
| `/admin/metrics/tokens` | 수집 토큰 | 목록 | admin, operator |
| `/manage` | 내 현황 | 개요 | 로그인 |
| `/manage/mail/messages` | 받은 메일 | 나누어 보기 | 로그인 |
| `/manage/mail/messages/[messageId]` | 메일 상세 | 나누어 보기 | 로그인 |
| `/manage/mail/compose` | 메일 쓰기 | 편집 상세 | 로그인 |
| `/manage/mail/accounts` | 메일 계정 목록 | 목록 | 로그인 |
| `/manage/mail/accounts/[accountId]` | 메일 계정 상세 | 레코드 상세 | 로그인 |
| `/manage/mail/sync` | 동기화 기록 | 목록 | 로그인 |
| `/manage/calendar/events` | 일정 목록 | 목록 | 로그인 |
| `/manage/calendar/events/[uid]` | 일정 상세 | 편집 상세 | 로그인 |
| `/manage/calendar/groups` | 일정 그룹 | 목록 | 로그인 |
| `/manage/calendar/subscription` | 구독 주소 | 레코드 상세 | 로그인 |
| `/manage/drive/assets` | 파일 목록 | 목록 | 로그인 |
| `/manage/drive/assets/[assetId]` | 파일 상세 | 레코드 상세 | 로그인 |
| `/manage/drive/folders` | 폴더 | 목록 | 로그인 |
| `/manage/resume` | 이력서 목록 | 목록 | 로그인 |
| `/manage/resume/new` | 새 이력서 | 편집 상세 | 로그인 |
| `/manage/resume/[resumeId]` | 이력서 상세 | 편집 상세 | 로그인 |
| `/manage/connections/spotify` | Spotify 연결 | 목록 | 로그인 |
| `/manage/connections/ai` | AI 연결 | 목록 | 로그인 |
| `/manage/keys` | 내 키 | 목록 | 로그인 |

## 공통 틀, 로그인, 정책 화면

**`/admin/*, /manage/*` 공통 틀**

- 화면 종류: 틀
- 권한: admin 은 `dashboard:read`, manage 는 로그인
- 기능:
    - 사이드바 메뉴 19개(admin 12, manage 7), 화면 이름이 있는 머리, 사용자 메뉴를 그린다. 사용자 메뉴에는 이메일, 역할, 테마(시스템, 라이트, 다크), admin 과 manage 오가기, 정책 화면 링크, 로그아웃이 있다.
    - 볼 권한이 있는 메뉴와 탭만 보인다. 메뉴, 탭, 필요한 권한은 상수 파일 하나에 적고 메뉴, 화면, 버튼이 함께 쓴다.
    - 찾기(`Command`)로 메뉴 이름을 입력해 이동한다.
    - 768px 미만에서는 메뉴를 `Sheet` 로 연다. 메뉴가 사라지지 않는다.
    - 테마를 바꿔도 보던 화면에 그대로 머문다. 테마는 공통 provider 가 맡으므로 hub 의 테마 주소는 필요 없다.
    - 두 레이아웃 모두 noindex 이고 다른 사이트의 프레임 안에서 열리지 않는다.
- 대신하는 hub 경로: `GET /admin/theme`, `GET /manage/theme`, `GET /admin/styles.css`, `GET /manage/styles.css`
- 쓰는 API: `GET /api/auth/get-session`(고침, 1순위), `POST /api/auth/sign-out`
- 공통 파일: `src/features/app-shell/app-shell.tsx`, `src/features/app-shell/sidebar-nav.tsx`, `src/features/account-menu/account-menu.tsx`, `src/shared/providers/site-providers.client.tsx`

**`/admin/login` 관리자 로그인**

- 화면 종류: 독립 화면
- 권한: 공개
- 기능:
    - Google 과 GitHub 로 로그인한다.
    - 이미 `dashboard:read` 가 있으면 `next` 로 보낸다. 로그인했지만 권한이 없으면 이메일, 이유, 로그아웃 버튼을 보인다.
    - 로그인에 실패하면 이 화면으로 돌아오고 이유를 문장으로 보인다. 취소, 차단된 계정, 연결되지 않은 계정, 만료된 요청을 구분한다.
    - 로그아웃은 버튼으로만 한다.
- 대신하는 hub 경로: `GET /admin/login`, `GET /admin/login/social/{provider}`, `GET /admin/login/logout`, `POST /admin/login/logout`
- 쓰는 API: `POST /api/auth/sign-in/social`(고침, 1순위), `POST /api/auth/sign-out`, `GET /api/auth/error`(고침, 1순위), `GET /api/auth/get-session`(고침, 1순위)
- 공통 파일: `src/widgets/login/social-login-panel.tsx`, `src/shared/lib/login-path.ts`

**`/manage/login` 로그인**

- 화면 종류: 독립 화면
- 권한: 공개
- 기능:
    - `/admin/login` 과 같은 화면이고 문구만 다르다. 역할을 보지 않는다.
    - 로그인한 사용자는 `next` 로 보낸다. 주소에 `error` 가 있으면 이유를 먼저 보인다.
    - hub 의 로그인 실패와 연결 실패가 돌아오는 기본 화면이다.
- 대신하는 hub 경로: `GET /manage/login`, `GET /manage/login/social/{provider}`, `GET /manage/login/logout`, `POST /manage/login/logout`
- 쓰는 API: `POST /api/auth/sign-in/social`(고침, 1순위), `POST /api/auth/sign-out`, `GET /api/auth/error`(고침, 1순위), `GET /api/auth/get-session`(고침, 1순위)
- 공통 파일: `src/widgets/login/social-login-panel.tsx`

**`/policy` 개인정보처리방침과 이용약관**

- 화면 종류: 문서
- 권한: 공개
- 기능:
    - 두 문서를 7개 절씩 그리고 최종 업데이트 날짜를 문서마다 적는다. 만드는 방법은 [약관 문서](./shared/marketing-legal.md)에 있다.
    - 문장은 그대로 옮긴다. 내용을 고칠지는 "정할 것" 에 있다.
    - 검색에서 막지 않는다. 로그인 화면과 사용자 메뉴에서 연결한다.
- 대신하는 hub 경로: `GET /policy`
- 쓰는 API: 없음
- 공통 파일: `src/features/legal-document/legal-document.tsx`

**`/` 루트**

- 화면 종류: 만들지 않음
- 권한: 없음
- 기능:
    - `page.tsx` 를 만들지 않는다. `gumyo.net/` 은 404 다. hub 의 첫 화면은 옮기지 않는다.
    - favicon 은 `public/sites/gumyo/favicon.ico` 에 둔다.
    - `/icon/{name}` 은 화면이 아니라 그림 파일이다. hub 에 남긴다.
- 대신하는 hub 경로: `GET /`, `GET /favicon.ico`, `GET /icon/{name}`
- 쓰는 API: 없음

## admin: 현황

**`/admin` 운영 현황**

- 화면 종류: 개요
- 권한: `dashboard:read` (admin, editor, operator)
- 기능:
    - 맨 위에 "먼저 처리할 것" 을 둔다. 미해결 오류, 실패한 메일 동기화, 다시 로그인할 AI 연결, 한도에 가까운 날씨 키, 예약 글이다. 누르면 그 조건이 걸린 목록이나 상세로 간다.
    - 시간별 요청 수와 오류 수를 그래프로 보인다. 요청 수는 요청 기록에서 센다. 기록은 배포한 뒤부터 쌓이고 요청이 없는 시간은 응답에서 빠지므로 화면이 0 으로 채운다.
    - 최근 요청, 최근 가입한 사용자, 최근 오류 이벤트를 나란한 목록으로 둔다. 목록마다 8행이고 행 높이와 개수가 같다.
    - 자원별 개수와 저장 용량을 보인다. 숫자는 해당 목록으로 이어진다. 세션은 유효한 것만 센다.
    - 볼 권한이 없는 항목은 응답에서 빠지고 화면에도 자리가 없다. 먼저 처리할 것은 0건인 항목도 오므로 화면이 뺀다.
- 대신하는 hub 경로: `GET /admin`
- 쓰는 API: `GET /api/admin/dashboard`(새로, 2순위), `GET /api/logs/stats`(새로, 2순위), `GET /api/logs`(고침, 2순위), `GET /api/admin/users`(새로, 2순위), `GET /api/admin/requests`(새로, 4순위)

## admin: 사용자

**`/admin/users` 사용자 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `user:list` (admin)
- 기능:
    - 이메일과 이름 검색, 역할과 차단 여부 필터, 가입일과 이메일과 이름과 쓴 용량 정렬이 있다.
    - 열은 이메일, 이름, 역할(여러 개면 배지 여러 개), 차단과 만료일, 시간대, 쓴 용량과 한도, 최근 접속, 가입일이다. 최근 접속은 하루 단위로만 바뀐다.
    - 이름은 상세 화면의 링크다. 빠른 보기 패널은 핵심 속성만 보이고 "전체 보기" 로 상세에 보낸다.
- 대신하는 hub 경로: `GET /admin/users`
- 쓰는 API: `GET /api/admin/users`(새로, 2순위)
- 공통 파일: `src/shared/ui/user-identity.tsx`

**`/admin/users/[userId]` 사용자 상세**

- 화면 종류: 레코드 상세
- 권한: `user:get`. 버튼마다 `user:set-role`, `user:ban`, `user:update`, `session:list`, `session:revoke` (admin)
- 기능:
    - 신원: 이름, 이메일, 역할, 차단 상태. 차단 중이면 맨 위에 사유와 만료일과 해제 버튼을 보인다.
    - 사실 띠: 가입일, 최근 접속, 활성 세션 수, 저장 용량.
    - 속성: ID, 이메일 확인 여부, 시간대, 연결된 로그인 계정, 메일 계정과 일정과 파일과 댓글 수.
    - 역할 바꾸기: 여러 개를 고른다. admin 을 주거나 뺄 때는 다시 묻는다. 자기 역할을 내릴 때는 경고 문구가 다르다. 마지막 admin 의 역할은 뺄 수 없고 서버가 409 `LAST_ADMIN` 으로 거절한다.
    - 차단: 사유와 기간(1일, 7일, 30일, 무기한, 날짜 지정)을 받는다. 지난 날짜는 고를 수 없다. 로그인된 기기 수를 함께 알린다. 자기 자신과 마지막 admin 은 차단할 수 없다.
    - 저장 한도: MB 와 GB 로 입력한다. 빈 값과 음수는 저장되지 않는다. 쓴 양보다 작으면 경고한다.
    - 활성 세션: 하나 끊기와 모두 끊기. 지금 쓰는 세션을 표시한다.
    - 요청 탭: 이 사용자의 최근 요청을 보인다. 실패한 요청은 로그 이벤트에서 기간을 함께 보내 찾는다.
    - 없는 사용자는 JSON 이 아니라 화면으로 알린다.
- 대신하는 hub 경로: `GET /admin/users/{id}`, `POST /admin/users/{id}/role`, `POST /admin/users/{id}/ban`, `POST /admin/users/{id}/quota`, `POST /admin/users/{id}/sessions/revoke-all`, `POST /admin/users/{id}/sessions/{session_id}/revoke`
- 쓰는 API: `GET /api/admin/users/{id}`(새로, 2순위), `PATCH /api/admin/users/{id}`(새로, 2순위), `POST /api/auth/admin/set-role`(고침, 2순위), `POST /api/auth/admin/ban-user`(고침, 2순위), `POST /api/auth/admin/unban-user`, `GET /api/admin/sessions`(새로, 2순위), `DELETE /api/admin/sessions/{id}`(새로, 2순위), `POST /api/auth/admin/revoke-user-sessions`, `GET /api/admin/requests`(새로, 4순위), `GET /api/logs`(고침, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/sessions` 세션 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `session:list`, `session:revoke` (admin)
- 기능:
    - 이메일 검색과 상태(유효, 만료) 필터가 있다. 처음에는 유효한 것만 보인다.
    - 열은 사용자, 기기, IP, 만든 시각, 최근 사용, 만료다. 지금 쓰는 세션을 표시한다.
    - 하나 끊기와 "이 사용자의 모든 기기" 끊기를 다른 문구로 나눈다. 확인 창에 이메일과 세션 수를 적는다.
    - 기기는 "Chrome, macOS" 처럼 줄여 보이고 원문은 빠른 보기 패널에 둔다.
- 대신하는 hub 경로: `GET /admin/sessions`, `POST /admin/sessions/{id}/revoke`, `POST /admin/sessions/user/{id}/revoke-all`
- 쓰는 API: `GET /api/admin/sessions`(새로, 2순위), `DELETE /api/admin/sessions/{id}`(새로, 2순위), `POST /api/auth/admin/revoke-user-sessions`
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/api-tokens` API 토큰 목록**

- 화면 종류: 목록
- 권한: `api-token:read`, `api-token:delete` (admin)
- 기능:
    - 이메일과 이름 검색, 상태(유효, 만료) 필터, 폐기가 있다.
    - 열은 사용자, 이름, 만료, 마지막 사용, 만든 날이다. 토큰이나 해시의 일부는 보이지 않는다.
    - 이 토큰의 쓰임은 "정할 것" 2 에 달려 있다.
- 대신하는 hub 경로: `GET /admin/api/tokens`, `POST /admin/api/tokens/{id}/revoke`
- 쓰는 API: `GET /api/admin/api-tokens`(새로, 2순위), `DELETE /api/admin/api-tokens/{id}`(새로, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

## admin: 블로그

이 절의 변경은 `src/entities` 의 같은 서버 액션을 거친다. blog 의 캐시까지 비워 바뀐 내용이 바로 보이게 한다.

**`/admin/blog/posts` 글 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `post:read`, `post:write`, `post:delete` (admin, editor)
- 기능:
    - 제목과 본문 검색, 카테고리, 태그, 상태 5종(공개, 예약, 초안, 숨김, 작업본 있음)과 개수, 공지 필터가 있다. 카테고리와 태그는 번호가 아니라 이름으로 고른다.
    - 열은 제목, 카테고리, 상태, 공개일, 조회 수, 댓글 수, 만든 날이다. 작업본이 있는 글을 표시한다.
    - 공개, 예약 취소, 내리기는 결과를 적어 묻는다. 작업본이 있는 공개 글을 내리면 작업본이 글에 합쳐진다. 공개하려면 제목, 본문, 카테고리가 있어야 하고, 빠진 항목을 알린다.
    - 숨김, 공지, 댓글 받기는 원하는 값을 보낸다. 삭제 확인에는 함께 지워지는 댓글 수를 적는다.
    - 다른 곳에서 먼저 고친 글이면 충돌을 알리고 다시 불러오게 한다.
    - 본문 편집은 blog 의 편집기로 보낸다.
- 대신하는 hub 경로: `GET /admin/blog/posts`, `POST /admin/blog/posts/{id}/publish`, `POST /admin/blog/posts/{id}/hide`, `POST /admin/blog/posts/{id}/notice`, `POST /admin/blog/posts/{id}/comments`, `POST /admin/blog/posts/{id}/delete`
- 쓰는 API: `GET /api/blog/posts`(고침, 2순위), `GET /api/blog/admin/posts/counts`, `POST /api/blog/posts/{id}/publish`, `POST /api/blog/posts/{id}/unpublish`, `PUT /api/blog/posts/{id}`, `DELETE /api/blog/admin/posts/{id}`, `GET /api/blog/admin/categories`(새로, 1순위), `GET /api/blog/tags`
- 공통 파일: `src/widgets/post/post-admin-menu.client.tsx`, `src/features/post-flags/post-flags.tsx`, `src/entities/post/post.action.ts`

**`/admin/blog/comments` 댓글 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `comment:read`, `comment:write`, `comment:delete` (admin, editor)
- 기능:
    - 본문 검색, 글, 사용자, 공개 여부 필터가 있다. 글은 이름으로 고른다.
    - 빠른 보기 패널에서 전문을 읽고 글로 이동한다.
    - 숨기기, 다시 보이기, 삭제가 있다. 관리자의 숨김(`isModerated`)과 작성자의 비밀 설정(`isSecret`)을 나눠 표시한다. 다시 보여도 작성자가 비밀로 쓴 댓글은 공개되지 않으므로 그렇게 알린다.
    - 공통 댓글 메뉴에는 숨기는 동작만 있다. 다시 보이는 `onMakePublic` 을 선택 속성으로 더하고 안내를 여기에서 띄운다. blog 화면은 넘기지 않는다.
- 대신하는 hub 경로: `GET /admin/blog/comments`, `POST /admin/blog/comments/{id}/hide`, `POST /admin/blog/comments/{id}/delete`
- 쓰는 API: `GET /api/blog/admin/comments`(고침, 2순위), `PATCH /api/blog/admin/comments/{id}`(고침, 1순위), `DELETE /api/blog/admin/comments/{id}`
- 공통 파일: `src/features/comment/comment-manage-menu.client.tsx`, `src/entities/post-comment/post-comment.action.ts`

**`/admin/blog/taxonomy` 카테고리와 태그**

- 화면 종류: 목록
- 권한: `taxonomy:read`, `taxonomy:write`, `taxonomy:delete` (admin, editor)
- 기능:
    - 카테고리와 태그를 한 표에 두고 종류로 거른다. 모두 받아 오므로 검색과 정렬은 화면에서 한다.
    - 추가, 이름 바꾸기, 카테고리 숨김, 삭제가 있다. 연결된 글 수를 보이고 누르면 그 조건의 글 목록으로 간다.
    - 빈 이름과 이미 있는 이름을 입력칸 아래에 알린다.
    - 카테고리를 숨겨도 그 글은 계속 공개된다. 화면에 이 뜻을 적는다.
    - 글이 있는 카테고리를 지울 때는 옮길 카테고리를 고르게 한다. 작업본에만 쓰인 카테고리는 글 수가 0 이어도 409 가 오므로 이때도 고르게 한다. 태그를 지울 때는 공개 글 수를 적고, 지운 뒤에 몇 개 글에서 빠졌는지 알린다.
- 대신하는 hub 경로: `GET /admin/blog/categories`, `POST /admin/blog/categories`, `POST /admin/blog/categories/{id}/hide`, `GET /admin/blog/tags`, `POST /admin/blog/tags`, `POST /admin/blog/tags/{id}/delete`
- 쓰는 API: `GET /api/blog/admin/categories`(새로, 1순위), `PATCH /api/blog/admin/categories/{id}`(새로, 1순위), `DELETE /api/blog/admin/categories/{id}`(새로, 3순위), `POST /api/blog/categories`(고침, 3순위), `GET /api/blog/tags`, `POST /api/blog/tags`(고침, 3순위), `PATCH /api/blog/admin/tags/{id}`(새로, 3순위), `DELETE /api/blog/admin/tags/{id}`(새로, 1순위)
- 공통 파일: `src/entities/category/category.action.ts`, `src/entities/tag/tag.action.ts`, `src/features/name-dialog/name-dialog.tsx`

**`/admin/blog/images` 이미지 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `image:read`, `image:delete` (admin, editor)
- 기능:
    - 글과 메시지의 이미지를 격자나 표로 본다. 이름 검색과 쓰임(전체, 글, 메시지, 안 씀) 필터가 있다.
    - 누르면 크게 본다. 빠른 보기 패널에 해상도, 크기, 형식, 저장소 키, 올린 사람, 쓰는 곳의 수, 주소 복사를 둔다.
    - 삭제 확인에 쓰는 글과 메시지 수를 보인다. 메시지 수에는 되살릴 수 있는 지운 메시지도 든다. 쓰는 곳이 있으면 한 번 더 고르게 한다.
    - 올린 사람의 링크는 사용자를 볼 권한이 있을 때만 건다.
- 대신하는 hub 경로: `GET /admin/blog/images`, `POST /admin/blog/images/{id}/delete`
- 쓰는 API: `GET /api/blog/admin/images`(새로, 2순위), `DELETE /api/blog/admin/images/{id}`(새로, 2순위)
- 공통 파일: `src/features/image-tile/image-tile.tsx`, `src/shared/lib/image/get-image-source.ts`

**`/admin/blog/links` 프로필과 링크**

- 화면 종류: 편집 상세
- 권한: `site:read`, `site:write`. 링크 삭제는 `site:delete` (admin, editor)
- 기능:
    - 블로그 프로필과 소개 링크, 도구 링크를 한 화면에서 고치고 한 번에 저장한다. blog 의 사이트 설정과 같은 폼을 쓴다.
    - 링크 추가, 순서 바꾸기, 숨김, 다른 구역으로 옮기기, 삭제 예정과 되돌리기가 있다.
    - 링크 이름은 링크 상세로 이어진다. 저장하지 않은 변경이 있으면 이동하기 전에 묻는다.
    - 규칙에 어긋난 링크(허용하지 않는 주소나 아이콘)도 따로 모아 보이고, 고치거나 지울 수 있다. 저장할 때 저절로 지워지지 않는다.
    - 다른 곳에서 먼저 저장했으면 충돌을 알린다. 다시 불러오기와 내 내용으로 덮어쓰기를 고른다.
- 대신하는 hub 경로: `GET /admin/blog/tools`, `POST /admin/blog/tools`, `POST /admin/blog/tools/{id}/up`, `POST /admin/blog/tools/{id}/down`, `POST /admin/blog/tools/{id}/hide`, `POST /admin/blog/tools/{id}/delete`
- 쓰는 API: `GET /api/blog/admin/site-settings`(고침, 1순위), `PUT /api/blog/admin/site-settings`(고침, 1순위)
- 공통 파일: `src/features/site-settings-form/*.tsx`, `src/entities/site-settings/site-settings.action.ts`

**`/admin/blog/links/[linkId]` 링크 상세**

- 화면 종류: 편집 상세
- 권한: `site:read`, `site:write`. 삭제는 `site:delete` (admin, editor)
- 기능:
    - 링크 하나의 구역, 이름, 주소, 아이콘, 숨김을 고친다. 속성 열에 번호, 주소 이름(slug), 순서를 둔다. slug 는 고치지 않는다.
    - 주소는 https 만 받는다. 소개 구역은 mailto 도 받는다. 칸마다 오류를 보이고 저장에 실패해도 입력을 유지한다.
    - 구역을 바꾸면 새 구역의 맨 뒤로 간다. 이전 링크와 다음 링크로 이동한다.
    - 저장은 사이트 설정을 읽어 이 링크만 바꾼 뒤 같은 판본 값으로 보낸다. 충돌 처리는 위 화면과 같다.
    - 없는 링크는 화면으로 알리고 목록으로 보낸다.
- 대신하는 hub 경로: `GET /admin/blog/tools/{id}/edit`, `POST /admin/blog/tools/{id}/update`
- 쓰는 API: `GET /api/blog/admin/site-settings`(고침, 1순위), `PUT /api/blog/admin/site-settings`(고침, 1순위)
- 공통 파일: `src/features/site-settings-form/*.tsx`

## admin: 메시지

**`/admin/messages` 메시지 목록**

- 화면 종류: 나누어 보기
- 권한: `message:read`, `message:delete`, `message:write` (admin, editor)
- 기능:
    - 왼쪽 목록에서 고르고 오른쪽에서 읽는다. 아직 고르지 않았으면 오른쪽은 빈 안내다. 1024px 미만에서는 목록만 보인다.
    - 본문 검색, 사용자, 삭제 여부, 유형(글, 답글, 다시 올림) 필터가 있다.
    - 두 줄 행에 작성자와 시각, 본문 앞부분을 둔다. 지운 메시지를 표시한다.
    - 삭제는 되살릴 수 있다. 확인 창 대신 "되돌리기" 가 있는 알림을 쓴다. 영구 삭제를 켜면 기한(30일)을 함께 적는다.
- 대신하는 hub 경로: `GET /admin/messages`, `POST /admin/messages/{id}/delete`, `POST /admin/messages/{id}/restore`
- 쓰는 API: `GET /api/blog/admin/messages`(새로, 2순위), `DELETE /api/blog/admin/messages/{id}`(새로, 2순위), `POST /api/blog/admin/messages/{id}/restore`(새로, 2순위)
- 공통 파일: `src/entities/blog-message/blog-message.action.ts`

**`/admin/messages/[messageId]` 메시지 상세**

- 화면 종류: 나누어 보기
- 권한: `message:read`, `message:delete`, `message:write` (admin, editor)
- 기능:
    - 전문, 작성자, 시각, 상태, 첨부 이미지를 본다. 이미지는 누르면 크게 본다.
    - 답글과 다시 올림은 원래 메시지로 이어진다.
    - 좋아요와 북마크는 개수와 최근 100명을 접어 둔다. 새 값이 쌓이지 않는 자료다("정할 것" 4).
    - 삭제와 되살리기, 이전과 다음이 있다. 없는 메시지는 화면으로 알린다.
- 대신하는 hub 경로: `GET /admin/messages/{id}`
- 쓰는 API: `GET /api/blog/admin/messages/{id}`(새로, 2순위), `DELETE /api/blog/admin/messages/{id}`(새로, 2순위), `POST /api/blog/admin/messages/{id}/restore`(새로, 2순위)

**`/admin/messages/follows` 팔로우**

- 화면 종류: 목록
- 권한: `message:read` (admin, editor)
- 기능:
    - 팔로우한 사람, 받은 사람, 시각을 본다. 읽기 전용이다.
    - hub 에 팔로우를 만드는 기능이 없어 예전 자료만 나온다. 뺄지는 "정할 것" 4 에서 정한다. 정하기 전에는 마지막에 만든다.
- 대신하는 hub 경로: `GET /admin/messages/follows`
- 쓰는 API: `GET /api/blog/admin/follows`(새로, 4순위)

## admin: 메일

다른 사용자의 메일 본문, 자격증명, 서버 주소, 서명은 어느 화면에도 나오지 않는다.

**`/admin/mail/accounts` 메일 계정 목록**

- 화면 종류: 목록
- 권한: `mail:read`, `mail:write` (admin)
- 기능:
    - 모든 사용자의 메일 계정이다. 이메일 검색, 제공자, 사용 여부, 동기화 상태 필터가 있다. 실패한 계정을 먼저 볼 수 있다.
    - 열은 사용자, 계정 이메일, 제공자, 상태, 마지막 동기화, 메일 수다. 계정은 상세 화면으로 이어진다.
    - "지금 동기화" 와 사용 중지가 있다. 끄면 동기화와 발송이 멈춘다.
- 대신하는 hub 경로: `GET /admin/mail/accounts`, `POST /admin/mail/accounts/{id}/toggle`, `POST /admin/mail/accounts/{id}/sync`
- 쓰는 API: `GET /api/mail/admin/accounts`(새로, 2순위), `PATCH /api/mail/admin/accounts/{id}`(새로, 2순위), `POST /api/mail/admin/accounts/{id}/sync`(새로, 2순위)

**`/admin/mail/accounts/[accountId]` 메일 계정 상세**

- 화면 종류: 레코드 상세
- 권한: `mail:read`, `mail:write` (admin)
- 기능:
    - hub 에 없던 상세 화면이다. `/manage/mail/accounts/[accountId]` 와 같은 화면을 쓰고 편집, 연결 테스트, 삭제는 본인 화면에만 있다.
    - 계정 정보, 폴더별 메일 수와 마지막 수신, 최근 동기화 기록과 실패 이유, 지난 메일 받기의 진행률을 본다.
    - "지금 동기화" 와 사용 중지가 있다. 동기화는 바로 응답하고 결과는 기록으로 확인한다. 이미 동기화 중이면 `already-running` 이 온다. 꺼진 계정이면 409 이므로 버튼을 끈다.
- 대신하는 hub 경로: 없음. 새로 만든다
- 쓰는 API: `GET /api/mail/admin/accounts/{id}`(새로, 2순위), `PATCH /api/mail/admin/accounts/{id}`(새로, 2순위), `POST /api/mail/admin/accounts/{id}/sync`(새로, 2순위), `GET /api/mail/admin/sync-logs`(새로, 2순위), `GET /api/mail/admin/sync-sessions`(새로, 2순위)

**`/admin/mail/sync` 동기화 기록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `mail:read` (admin)
- 기능:
    - 동기화 기록과 지난 메일 받기 세션을 한 화면에서 보기 전환으로 나눈다.
    - 계정, 상태, 종류, 기간 필터가 있다. 상태는 입력이 아니라 고르기다.
    - 기록: 시각, 계정, 폴더, 종류, 상태, 추가와 변경과 삭제 수, 걸린 시간. 오류 전문은 빠른 보기 패널에 둔다.
    - 세션: 시작 시각, 계정, 폴더, 종류, 상태, 진행률. 예상 수가 없으면 막대 없이 받은 수만 보인다. 30분 넘게 멈춘 세션을 표시한다.
- 대신하는 hub 경로: `GET /admin/mail/sync-logs`, `GET /admin/mail/sync-sessions`
- 쓰는 API: `GET /api/mail/admin/sync-logs`(새로, 2순위), `GET /api/mail/admin/sync-sessions`(새로, 2순위)

**`/admin/mail/messages` 사용자의 메일 목록**

- 화면 종류: 목록
- 권한: `mail:read` (admin)
- 기능:
    - 계정을 고른 뒤에만 제목, 보낸 사람, 폴더, 받은 시각을 본다. 본문은 없다. 개인정보라는 안내를 위에 둔다.
    - 이 화면을 둘지는 "정할 것" 3 에서 정한다. 추천은 만들지 않고 계정 상세의 폴더별 건수로 대신하는 것이다. 그때는 탭도 뺀다.
- 대신하는 hub 경로: `GET /admin/mail/messages`
- 쓰는 API: `GET /api/mail/admin/messages`(새로, 4순위)

**`/admin/mail/uploads` 올린 첨부**

- 화면 종류: 목록
- 권한: `mail:read`, `mail:delete` (admin)
- 기능:
    - 메일을 쓰면서 올린 첨부다. 파일 이름 검색, 30일이 지난 것만 보기, 크기 정렬이 있다.
    - 전체 개수와 합계 용량을 하단 바에 보인다.
    - 삭제 확인에 개수와 "작성 중인 메일의 첨부가 빠질 수 있다" 는 안내를 넣는다.
- 대신하는 hub 경로: `GET /admin/mail/uploads`, `POST /admin/mail/uploads/{id}/delete`
- 쓰는 API: `GET /api/mail/admin/uploads`(새로, 2순위), `GET /api/mail/admin/uploads/summary`(새로, 2순위), `DELETE /api/mail/admin/uploads/{id}`(새로, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

## admin: 달력

설명과 장소는 개인 내용이므로 관리자 화면에 나오지 않는다.

**`/admin/calendar/events` 일정 목록**

- 화면 종류: 목록
- 권한: `calendar:read` (admin)
- 기능:
    - 모든 사용자의 일정이다. 제목 검색, 사용자, 기간, 상태 필터가 있다. 사용자는 이메일로 고른다.
    - 열은 사용자, 제목, 시작과 끝, 그룹(색과 이름), 상태, 반복 표시다.
    - 시작과 끝은 사용자 시간대의 시계 값이다. 시간대를 바꾸지 않고 그대로 보이고 사용자 시간대를 함께 적는다. 종일 일정은 날짜만 보인다.
- 대신하는 hub 경로: `GET /admin/calendar/events`
- 쓰는 API: `GET /api/calendar/admin/events`(새로, 2순위)
- 공통 파일: `src/shared/ui/color-swatch.tsx`

**`/admin/calendar/groups` 일정 그룹 목록**

- 화면 종류: 목록
- 권한: `calendar:read` (admin)
- 기능:
    - 사용자, 이름, 색, 순서, 보임, 일정 수를 본다. 읽기 전용이다. 행을 누르면 그 그룹의 일정 목록으로 간다.
- 대신하는 hub 경로: `GET /admin/calendar/groups`
- 쓰는 API: `GET /api/calendar/admin/groups`(새로, 2순위)
- 공통 파일: `src/shared/ui/color-swatch.tsx`

**`/admin/calendar/subscriptions` 구독 목록**

- 화면 종류: 목록
- 권한: `calendar:read`, `calendar:write` (admin)
- 기능:
    - 사용자, 이름, 사용 여부, 마지막 접속을 본다. 주소와 토큰은 일부도 보이지 않는다.
    - 연동 끊기와 다시 켜기가 있다. 끊으면 그 사용자의 휴대폰 달력 연동이 멈춘다고 알린다. 다시 켜면 주소가 새로 만들어지므로 사용자가 다시 등록해야 한다고 알린다.
- 대신하는 hub 경로: `GET /admin/calendar/subscriptions`, `POST /admin/calendar/subscriptions/{id}/revoke`
- 쓰는 API: `GET /api/calendar/admin/subscriptions`(새로, 2순위), `PATCH /api/calendar/admin/subscriptions/{id}`(새로, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/calendar/deleted` 삭제한 일정 기록**

- 화면 종류: 목록
- 권한: `calendar:read` (admin)
- 기능:
    - 사용자, 일정 번호(UID), 지운 시각을 본다. 휴대폰 달력과의 동기화 문제를 찾을 때만 쓴다. 마지막 탭에 둔다.
- 대신하는 hub 경로: `GET /admin/calendar/deleted`
- 쓰는 API: `GET /api/calendar/admin/deleted-events`(새로, 2순위)

## admin: 파일

**`/admin/drive/assets` 파일 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `drive:read`, `drive:delete` (admin)
- 기능:
    - 모든 사용자의 파일이다. 이름 검색, 사용자, 폴더, 저장 위치, 올림 상태(준비, 올리는 중, 완료, 실패) 필터와 크기, 조회 수, 마지막 조회, 이름, 날짜 정렬이 있다.
    - 저장 위치는 "빠른 저장소" 와 "Google Drive" 로 적는다. 두 곳에 모두 있는 파일은 어느 쪽으로 걸러도 나온다.
    - 삭제하면 사용자의 저장소에서도 사라지고 되돌릴 수 없다. 확인 창에 파일 이름, 소유자, 크기, 공개 여부를 적는다.
    - 빠른 보기 패널에서 이 파일의 이동 기록으로 간다. 미리 보기와 내려받기는 없다.
- 대신하는 hub 경로: `GET /admin/drive/assets`, `POST /admin/drive/assets/{id}/delete`
- 쓰는 API: `GET /api/drive/admin/assets`(새로, 2순위), `DELETE /api/drive/admin/assets/{id}`(새로, 2순위)
- 공통 파일: `src/shared/lib/format-file-size.ts`

**`/admin/drive/folders` 폴더 목록**

- 화면 종류: 목록
- 권한: `drive:read` (admin)
- 기능:
    - 사용자, 전체 경로, 파일 수, 크기, 만든 날을 본다. 행을 누르면 그 폴더로 거른 파일 목록으로 간다.
- 대신하는 hub 경로: `GET /admin/drive/folders`
- 쓰는 API: `GET /api/drive/admin/folders`(새로, 2순위)

**`/admin/drive/lifecycle-logs` 저장 위치 이동 기록**

- 화면 종류: 목록
- 권한: `drive:read` (admin)
- 기능:
    - 시각, 파일 이름, 소유자, 동작(올리기, 내리기), 전과 후의 위치, 사유를 본다. 파일, 사용자, 동작으로 거른다.
- 대신하는 hub 경로: `GET /admin/drive/lifecycle-logs`
- 쓰는 API: `GET /api/drive/admin/lifecycle-logs`(새로, 2순위)

## admin: 이력서

**`/admin/resumes` 이력서 목록**

- 화면 종류: 목록
- 권한: `resume:read`, `resume:write`, `resume:delete` (admin)
- 기능:
    - 모든 사용자의 이력서다. 제목 검색, 종류, 공개 여부 필터가 있다.
    - 이력서 사이트에 나오는 것에 "사이트에 표시 중" 을 붙인다. 이 이력서를 지우거나 공개 여부를 바꿀 때는 결과를 적어 묻는다.
    - 공개 여부만 바꾸면 수정 시각이 그대로다. 사이트에 표시되는 이력서가 바뀌지 않는다.
- 대신하는 hub 경로: `GET /admin/resumes`, `POST /admin/resumes/{id}/visibility`, `POST /admin/resumes/{id}/delete`
- 쓰는 API: `GET /api/resume/admin`(새로, 1순위), `PATCH /api/resume/admin/{id}`(새로, 1순위), `DELETE /api/resume/admin/{id}`(새로, 1순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/resumes/[resumeId]` 이력서 상세**

- 화면 종류: 편집 상세
- 권한: `resume:read`, `resume:write`, `resume:delete` (admin)
- 기능:
    - `/manage/resume/[resumeId]` 와 같은 화면을 읽기 전용으로 쓴다. 내용은 고치지 않는다.
    - 속성 열에 사용자, 종류, 공개 여부, 만든 시각, 수정 시각을 둔다. 내용은 JSON 으로 보고, web 이력서는 미리 보기도 있다.
    - 연락처와 생년월일은 기본으로 가리고 눌러야 보인다.
    - 공개 전환과 삭제가 있다. 없는 이력서는 화면으로 알린다.
- 대신하는 hub 경로: `GET /admin/resumes/{id}`
- 쓰는 API: `GET /api/resume/admin/{id}`(새로, 1순위), `PATCH /api/resume/admin/{id}`(새로, 1순위), `DELETE /api/resume/admin/{id}`(새로, 1순위)
- 공통 파일: `src/features/web-resume/*.tsx`

## admin: Spotify

**`/admin/spotify/accounts` Spotify 계정 목록**

- 화면 종류: 목록
- 권한: `spotify:read` (admin)
- 기능:
    - 이메일 검색과 사용 여부 필터가 있다. 열은 사용자, 표시 이름, Spotify 이메일, 사용 여부, 로그인 연결 상태, 키와 위젯 수다.
    - 키와 위젯 수를 누르면 그 계정으로 거른 탭으로 간다.
- 대신하는 hub 경로: `GET /admin/spotify/accounts`
- 쓰는 API: `GET /api/spotify/admin/accounts`(새로, 2순위)

**`/admin/spotify/keys` Spotify API 키 목록**

- 화면 종류: 목록
- 권한: `spotify:read`, `spotify:delete` (admin)
- 기능:
    - 이름과 이메일 검색, 계정 필터, 폐기가 있다. 열은 사용자, 계정 이름, 키 이름, 만료, 마지막 사용, 만든 날이다.
    - 폐기하면 이 키를 쓰는 프로그램이 바로 멈춘다고 알린다.
- 대신하는 hub 경로: `GET /admin/spotify/keys`, `POST /admin/spotify/keys/{id}/revoke`
- 쓰는 API: `GET /api/spotify/admin/keys`(새로, 2순위), `DELETE /api/spotify/admin/keys/{id}`(새로, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/spotify/widget-tokens` 위젯 토큰 목록**

- 화면 종류: 목록
- 권한: `spotify:read`, `spotify:write` (admin)
- 기능:
    - 사용자, 계정 이름, 이름, 사용 여부, 만든 날을 본다. 스위치로 켜고 끈다. 끄면 이 위젯을 넣은 곳에 그림이 나오지 않는다고 적는다.
- 대신하는 hub 경로: `GET /admin/spotify/widget-tokens`, `POST /admin/spotify/widget-tokens/{id}/toggle`
- 쓰는 API: `GET /api/spotify/admin/widget-tokens`(새로, 2순위), `PATCH /api/spotify/admin/widget-tokens/{id}`(새로, 2순위)

## admin: 날씨

**`/admin/weather/keys` 날씨 API 키 목록**

- 화면 종류: 목록
- 권한: `weather:read`, `weather:write`, `weather:delete` (admin, operator)
- 기능:
    - 이메일과 이름 검색, 최근 24시간 사용량 정렬이 있다. 사용량과 한도를 숫자와 막대로 보이고 80% 를 넘으면 경고 색으로 표시한다.
    - 하루 한도 바꾸기(1~100,000)와 폐기가 있다. 폐기 확인에 최근 24시간 호출 수를 적는다.
    - 사용자 상세의 링크는 사용자를 볼 권한이 있을 때만 건다.
- 대신하는 hub 경로: `GET /admin/weather/keys`, `POST /admin/weather/keys/{id}/revoke`
- 쓰는 API: `GET /api/weather/admin/keys`(새로, 2순위), `PATCH /api/weather/keys/{id}/limit`(고침, 2순위), `DELETE /api/weather/admin/keys/{id}`(새로, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/weather/logs` 날씨 요청 기록**

- 화면 종류: 목록
- 권한: `weather:read` (admin, operator)
- 기능:
    - 주소, 응답 코드, 실패만, 키, 사용자, 기간 필터가 있다. 열은 시각, 주소, 격자(nx, ny), 응답 코드, 걸린 시간, 오류 코드, 키 이름이다.
    - 소유자 이메일과 IP 는 사용자를 볼 권한이 있는 사람에게만 보인다.
    - `/admin/logs/requests` 와 같은 표를 쓴다.
- 대신하는 hub 경로: `GET /admin/weather/logs`
- 쓰는 API: `GET /api/weather/admin/logs`(새로, 2순위)

**`/admin/weather/cache` 예보 캐시**

- 화면 종류: 목록
- 권한: `weather:read`, `weather:delete` (admin, operator)
- 기능:
    - hub 화면이 읽던 표 세 개는 이제 쓰지 않는 자료다. 대신 실제로 쓰는 메모리 캐시의 종류, 격자, 발표 시각, 만료를 보이고 비우기 버튼을 둔다.
    - 뺄지는 "정할 것" 4 에서 정한다. 정하기 전에는 마지막에 만든다.
- 대신하는 hub 경로: `GET /admin/weather/cache`, `POST /admin/weather/cache/{nx}/{ny}/drop`
- 쓰는 API: `GET /api/weather/admin/cache`(새로, 4순위), `DELETE /api/weather/admin/cache`(새로, 4순위)

## admin: AI

상태 배지는 [AI 문서](./shared/ai.md)의 `ai-connection-status-badge.tsx` 를 쓴다. 대화와 프롬프트의 내용은 보이지 않는다.

**`/admin/ai/providers` AI 연결 목록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `ai:read`, `ai:write`, `ai:delete` (admin)
- 기능:
    - 이메일 검색, 제공자(codex, anthropic, ollama), 상태 필터가 있다. 다시 로그인해야 하는 연결의 수를 위에 보인다.
    - 사용 중지와 재개, 삭제가 있다. 다시 로그인해야 하는 연결은 관리자가 켤 수 없다고 알린다.
    - 삭제하면 대화는 남고 사용자가 다시 연결해야 쓸 수 있다고 적는다. 상태 설명 전문은 빠른 보기 패널에 둔다.
- 대신하는 hub 경로: `GET /admin/ai/providers`, `POST /admin/ai/providers/{id}/status`, `POST /admin/ai/providers/{id}/delete`
- 쓰는 API: `GET /api/ai/admin/providers`(새로, 2순위), `PATCH /api/ai/admin/providers/{id}`(새로, 2순위), `DELETE /api/ai/admin/providers/{id}`(새로, 2순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/admin/ai/sessions` AI 대화 목록**

- 화면 종류: 목록
- 권한: `ai:read` (admin)
- 기능:
    - 사용자, 제목, 제공자, 모델, 기능, 메시지 수, 마지막 메시지 시각을 본다. 이메일, 제공자, 기능으로 거른다. 읽기 전용이다.
- 대신하는 hub 경로: `GET /admin/ai/sessions`
- 쓰는 API: `GET /api/ai/admin/sessions`(새로, 2순위)

**`/admin/ai/prompts` AI 프롬프트 목록**

- 화면 종류: 목록
- 권한: `ai:read` (admin)
- 기능:
    - 사용자, 이름, 설명, 단계, 기능, 순서, 사용 여부를 본다. 단계와 사용 여부로 거른다. 읽기 전용이다.
- 대신하는 hub 경로: `GET /admin/ai/prompts`
- 쓰는 API: `GET /api/ai/admin/prompts`(새로, 2순위)

## admin: 로그와 수집

**`/admin/logs` 로그 이벤트**

- 화면 종류: 목록
- 권한: `log:read`, `log:write` (admin, operator)
- 기능:
    - 서비스, 심각도, 기기, 오류 코드, 해결 여부, 기간 필터가 있다. 처음에는 미해결이고 ERROR 이상인 것을 보인다.
    - 해결 표시와 되돌리기가 있다. 확인을 묻지 않고 알림에 "되돌리기" 를 둔다. 여러 건을 골라 한 번에 처리한다.
    - 행은 상세 화면으로 이어진다. 보관 기간(INFO 7일, WARN 30일, ERROR 180일)을 적는다.
- 대신하는 hub 경로: `GET /admin/logs`, `POST /admin/logs/{id}/resolve`
- 쓰는 API: `GET /api/logs`(고침, 2순위), `GET /api/logs/stats`(새로, 2순위), `PATCH /api/logs/{id}/resolve`, `DELETE /api/logs/{id}/resolve`(새로, 3순위), `POST /api/logs/resolve`(새로, 3순위)
- 공통 파일: `src/shared/ui/date-input.tsx`

**`/admin/logs/[eventId]` 로그 이벤트 상세**

- 화면 종류: 레코드 상세
- 권한: `log:read`, `log:write` (admin, operator)
- 기능:
    - hub 에 없던 상세 화면이다. 현황의 "먼저 처리할 것" 이 이 주소로 온다.
    - 서비스, 오류 코드, 설명, 심각도, 기기, 펌웨어, 분류, 상관 ID, 재시도 수, 발생과 수신 시각을 속성으로 보이고 자세한 내용은 JSON 으로 보인다.
    - 상관 ID 를 누르면 같은 요청의 이벤트만 거른 목록으로 간다. 해결 표시와 되돌리기, 이전과 다음이 있다.
- 대신하는 hub 경로: 없음. 새로 만든다
- 쓰는 API: `GET /api/logs/{id}`(새로, 2순위), `PATCH /api/logs/{id}/resolve`, `DELETE /api/logs/{id}/resolve`(새로, 3순위), `GET /api/logs`(고침, 2순위)

**`/admin/logs/requests` API 요청 기록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: `log:read` (admin, operator)
- 기능:
    - 시각, 방법, 주소, 응답 코드, 걸린 시간, 오류 코드를 본다. 주소, 응답 코드, 실패만, 사용자, 기간으로 거른다.
    - 사용자 이메일과 User-Agent 는 사용자를 볼 권한이 있는 사람에게만 보인다.
    - hub 가 요청 기록을 다시 쌓는다. 90일 동안 보관하고, 상태 확인과 기기의 전송처럼 늘 오는 요청은 기록하지 않는다. 로그인 경로의 기록에는 사용자가 없다.
- 대신하는 hub 경로: `GET /admin/api/logs`
- 쓰는 API: `GET /api/admin/requests`(새로, 4순위)

**`/admin/metrics/tokens` 수집 토큰**

- 화면 종류: 목록
- 권한: `metrics:read`, `metrics:write`, `metrics:delete` (admin, operator)
- 기능:
    - 별칭, 범위, 하루 한도, 만료, 마지막 사용, 상태를 본다. 상태는 유효, 만료, 폐기 셋이다. 폐기한 것은 기본으로 숨긴다.
    - 발급은 대화상자에서 한다. 별칭, 범위(수집 전용, 관리), 만료(30일, 90일, 1년, 무기한), 하루 한도를 받는다. 관리 범위를 고르면 할 수 있는 일을 알린다. 발급한 값은 한 번만 보인다.
    - 폐기 확인에 이 토큰으로 보내는 기기 수를 적는다.
    - 수집 기능이 설정되지 않았으면(503) 안내만 보인다.
- 대신하는 hub 경로: `GET /admin/metrics/tokens`, `POST /admin/metrics/tokens`, `POST /admin/metrics/tokens/{id}/revoke`
- 쓰는 API: `GET /api/metrics/tokens`(고침, 2순위), `POST /api/metrics/tokens`(고침, 2순위), `DELETE /api/metrics/tokens/{id}`(고침, 2순위), `GET /api/metrics/devices`(고침, 2순위)
- 공통 파일: `src/features/issued-secret/issued-secret.tsx`, `src/shared/ui/confirm-dialog.tsx`

## manage: 현황

**`/manage` 내 현황**

- 화면 종류: 개요
- 권한: 로그인
- 기능:
    - 확인할 연결을 맨 위에 둔다. AI 다시 로그인, 메일 동기화 실패, 만료가 가까운 키다. 끊긴 연결을 "연결됨" 으로 세지 않는다.
    - 서비스마다 상태와 다음에 할 일을 버튼 하나로 보인다. 저장 용량은 막대로 보인다.
    - 이메일, 이름, 역할을 보인다. AI 기능이 설정되지 않았으면 안내한다.
- 대신하는 hub 경로: `GET /manage`
- 쓰는 API: `GET /api/me/overview`(새로, 2순위)

## manage: 메일

**`/manage/mail/messages` 받은 메일**

- 화면 종류: 나누어 보기
- 권한: 로그인(본인 계정만)
- 기능:
    - 왼쪽 목록 칸에서 고르고 오른쪽 본문 칸에서 읽는다. 폴더는 목록 칸의 머리에서 계정별로 고르고 안 읽은 수를 함께 보인다. 1024px 미만에서는 목록만 보인다.
    - 검색, 계정, 읽음, 별표, 첨부, 기간 필터가 있다.
    - 검색어, 첨부, 기간 가운데 하나라도 있으면 검색 API 를 부른다. 목록 API 는 이 조건을 받지 않는다. 폴더를 골랐으면 `excludeJunk=false` 를 보낸다. 전체 검색이면 "휴지통과 스팸 제외" 를 표시한다.
    - 여러 통을 골라 읽음, 별표, 이동, 삭제를 한다. 한 번에 100통까지다. 여러 계정의 메일을 함께 고르면 이동을 막고 이유를 보인다.
    - 폴더 메뉴에 "모두 읽음" 과 "이전 메일 가져오기" 를 둔다. 폴더 번호를 입력하지 않는다.
    - Gmail 은 휴지통으로 옮기고 다른 서버는 완전히 지운다. 확인 문구에서 둘을 구분한다. 메일 서버에서 실패한 메일은 응답의 `remoteFailedIds` 로 알아 목록에 남기고 알린다. 하나도 처리하지 못해도 상태는 200 이다.
    - 초안은 표시하고 누르면 이어 쓰기로 연다.
- 대신하는 hub 경로: `GET /manage/mail/messages`, `POST /manage/mail/messages/mark-read`, `POST /manage/mail/messages/mark-unread`, `POST /manage/mail/messages/star`, `POST /manage/mail/messages/unstar`, `POST /manage/mail/messages/delete`, `POST /manage/mail/messages/mark-all-read`, `POST /manage/mail/messages/move`
- 쓰는 API: `GET /api/mail/accounts`, `GET /api/mail/folders`, `GET /api/mail/messages`, `GET /api/mail/messages/search`, `POST /api/mail/messages/mark-read`(고침, 3순위), `POST /api/mail/messages/mark-unread`(고침, 3순위), `POST /api/mail/messages/star`(고침, 3순위), `POST /api/mail/messages/unstar`(고침, 3순위), `POST /api/mail/messages/delete`(고침, 3순위), `POST /api/mail/messages/move`(고침, 3순위), `POST /api/mail/messages/mark-all-read`, `POST /api/mail/sync`(고침, 3순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/manage/mail/messages/[messageId]` 메일 상세**

- 화면 종류: 나누어 보기
- 권한: 로그인(본인 메일만)
- 기능:
    - 제목, 보낸 사람, 받는 사람, 참조, 받은 시각, 본문, 첨부, 같은 대화의 메일을 본다.
    - HTML 본문은 정화한 뒤 스크립트를 막은 프레임 안에 그린다. 외부 그림은 눌러야 보인다. HTML 이 없으면 글자 본문을 보인다.
    - 처음 열 때만 읽음으로 바꾼다. 다시 불러올 때는 `markRead=false` 를 보낸다. 안 읽음으로 바꾸면 목록으로 돌아간다.
    - 첨부는 이름과 크기를 보이고 내려받는다. 본문에 쓰인 그림은 첨부 목록에서 뺀다.
    - 답장, 전체 답장, 전달은 같은 작성 조각을 쓴다. 실패해도 쓴 글을 유지한다. 원문의 첨부와 합계 크기를 보이고 25MB 를 넘으면 보내기 전에 알린다.
    - 이동과 삭제, 이전과 다음이 있다.
- 대신하는 hub 경로: `GET /manage/mail/messages/{id}`, `POST /manage/mail/messages/{id}/reply`, `POST /manage/mail/messages/{id}/forward`
- 쓰는 API: `GET /api/mail/messages/{id}`, `GET /api/mail/messages/thread`, `GET /api/mail/messages/{id}/attachments/{attachment_id}`, `POST /api/mail/messages/{id}/reply`(고침, 3순위), `POST /api/mail/messages/{id}/forward`(고침, 3순위), `POST /api/mail/messages/mark-unread`(고침, 3순위), `POST /api/mail/messages/star`(고침, 3순위), `POST /api/mail/messages/unstar`(고침, 3순위), `POST /api/mail/messages/move`(고침, 3순위), `POST /api/mail/messages/delete`(고침, 3순위)

**`/manage/mail/compose` 메일 쓰기**

- 화면 종류: 편집 상세
- 권한: 로그인(본인 계정만)
- 기능:
    - 계정, 받는 사람, 참조, 숨은 참조, 제목, 본문, 첨부를 입력한다. 받는 사람은 `이름 <주소>` 형식을 받고 주고받은 사람을 자동으로 찾는다. 틀린 주소는 그 자리에서 표시한다.
    - 첨부는 끌어 놓거나 골라 바로 올린다. 형식과 크기는 올리기 전에 확인한다.
    - 하단 바에 임시 저장 상태와 보내기를 둔다. 실패해도 쓴 글을 유지한다. 제목, 본문, 첨부가 모두 비면 보내지 않는다.
    - 초안은 `/manage/mail/compose?draftId=` 로 이어 쓴다. `GET /api/mail/messages/{id}?markRead=false` 로 내용을 채운다. 보내는 데 성공하면 초안을 지운다.
    - 받는 사람 입력은 Sharpening 에 없어 `InputGroup` 과 `Badge` 로 만든다. Sharpening 의 `Editor` 는 마크다운용이라 본문에는 `Textarea` 를 쓴다.
- 대신하는 hub 경로: `POST /manage/mail/messages/send`
- 쓰는 API: `GET /api/mail/accounts`, `GET /api/mail/messages/senders`, `POST /api/mail/uploads`, `DELETE /api/mail/uploads/{id}`, `POST /api/mail/drafts`, `PUT /api/mail/drafts/{id}`, `DELETE /api/mail/drafts/{id}`, `GET /api/mail/messages/{id}`, `POST /api/mail/messages/send`(고침, 3순위)
- 공통 파일: `src/shared/hooks/use-file-drop.ts`, `src/shared/hooks/use-unsaved-changes-warning.ts`

**`/manage/mail/accounts` 메일 계정 목록**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 이메일, 이름, 제공자, 상태, 마지막 동기화, 안 읽은 수를 본다. 순서를 바꾼다. 계정은 상세 화면으로 이어진다.
    - Gmail 은 OAuth 로만 연결한다. 연결이 끝나면 이 화면으로 돌아와 결과를 알리고 주소에서 지운다.
    - naver, daum, imap 은 대화상자에서 직접 연결한다. 제공자를 먼저 고르면 필요한 칸만 보인다. 저장하기 전에 연결을 확인하고 실패 이유를 칸 아래에 보인다.
    - "올린 첨부" 보기에서 남은 첨부를 파일 이름과 크기로 고르고 지운다. 번호를 입력하지 않는다.
- 대신하는 hub 경로: `GET /manage/mail/accounts`, `POST /manage/mail/accounts`, `POST /manage/mail/messages/uploads/delete`
- 쓰는 API: `GET /api/mail/accounts`, `GET /api/mail/folders`, `POST /api/mail/accounts`, `PUT /api/mail/accounts/order`, `GET /api/mail/providers`(새로, 3순위), `POST /api/mail/accounts/test`(새로, 3순위), `GET /api/mail/accounts/connect/google`(고침, 1순위), `GET /api/mail/accounts/connect/google/callback`(고침, 1순위), `GET /api/mail/uploads`(새로, 2순위), `DELETE /api/mail/uploads/{id}`
- 공통 파일: `src/shared/ui/form-field.tsx`

**`/manage/mail/accounts/[accountId]` 메일 계정 상세**

- 화면 종류: 레코드 상세
- 권한: 로그인(본인 것만)
- 기능:
    - hub 의 목록 행 안에 있던 편집을 상세 화면으로 옮긴다. `/admin/mail/accounts/[accountId]` 와 같은 화면을 쓴다.
    - 이름, 서명, 사용 여부를 고친다. 이름은 비울 수 있다. 끄면 동기화와 발송이 멈춘다.
    - 연결 정보(비밀번호와 서버)를 바꾼다. 비밀번호는 "저장됨" 으로만 보인다. 계정을 지우지 않고도 앱 비밀번호를 바꿀 수 있다. 서버의 주소나 포트를 바꾸거나 암호화를 끌 때는 비밀번호를 다시 입력받는다. 받는 서버나 아이디가 바뀌면 저장된 메일이 비워진다고 알린다. Gmail 계정에는 이 칸이 없다.
    - 연결 테스트는 받기와 보내기를 따로 확인하고 이유를 그 자리에 남긴다.
    - "지금 동기화", 지난 메일 가져오기, 최근 동기화 기록이 있다.
    - 삭제 확인에 이메일, 함께 지워지는 메일 수, "메일 서버의 원본은 남는다" 를 적는다. 메일 수는 폴더별 건수의 합이다.
- 대신하는 hub 경로: `POST /manage/mail/accounts/{id}/update`, `POST /manage/mail/accounts/{id}/test`, `POST /manage/mail/accounts/{id}/delete`
- 쓰는 API: `GET /api/mail/accounts/{id}`(고침, 3순위), `PATCH /api/mail/accounts/{id}`, `PATCH /api/mail/accounts/{id}/connection`(새로, 3순위), `POST /api/mail/accounts/{id}/test`(고침, 3순위), `DELETE /api/mail/accounts/{id}`(고침, 3순위), `GET /api/mail/folders`, `GET /api/mail/sync/status`(고침, 2순위), `GET /api/mail/sync/logs`(새로, 2순위), `POST /api/mail/sync`(고침, 3순위), `POST /api/mail/sync/historical`(고침, 3순위)
- 공통 파일: `src/shared/ui/confirm-dialog.tsx`

**`/manage/mail/sync` 동기화 기록**

- 화면 종류: 목록, 빠른 보기 패널
- 권한: 로그인(본인 것만)
- 기능:
    - 모든 계정의 상태와 기록을 한 화면에서 본다. 실패한 기록은 빠른 보기 패널에서 이유를 읽는다. JSON 원문은 보이지 않는다.
    - "지금 동기화" 를 누르면 바로 "동기화 중" 이 되고 끝나면 새 메일 수를 알린다. 이미 돌고 있으면 그렇게 알린다.
    - 지난 메일 가져오기는 더 받을 것이 없을 때까지 이어서 받는다. 진행률, 멈추기, 이어서 받기가 있다. 이어받을 작업이 있는지는 상태의 `hasMore` 로 안다. 이어받을 위치와 묶음 크기는 입력받지 않는다.
    - 동기화 중일 때만 상태를 주기적으로 다시 읽는다.
- 대신하는 hub 경로: `GET /manage/mail/sync`, `POST /manage/mail/sync`, `POST /manage/mail/sync/historical`
- 쓰는 API: `GET /api/mail/sync/status`(고침, 2순위), `GET /api/mail/sync/logs`(새로, 2순위), `POST /api/mail/sync`(고침, 3순위), `POST /api/mail/sync/historical`(고침, 3순위)

## manage: 달력

데이터와 폼은 [일정 문서](./shared/calendar-schedule.md)의 `src/entities/hub-calendar`, `src/features/calendar-event-form`, `src/features/calendar-group-form` 을 쓴다.

**`/manage/calendar/events` 일정 목록**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 반복을 펼치지 않은 내 일정이다. 제목 검색, 그룹("그룹 없음" 포함), 기간 필터가 있다.
    - 열은 제목, 시작과 끝, 그룹(색과 이름), 반복이다. 제목은 상세 화면으로 이어진다.
    - 새 일정은 대화상자에서 만든다. 끝이 시작보다 빠르면 저장되지 않는다.
- 대신하는 hub 경로: `GET /manage/calendar/events`, `POST /manage/calendar/events`
- 쓰는 API: `GET /api/calendar/events/search`(새로, 2순위), `POST /api/calendar/events`, `GET /api/calendar/groups`(고침, 3순위)
- 공통 파일: `src/features/calendar-event-form/calendar-event-fields.tsx`

**`/manage/calendar/events/[uid]` 일정 상세**

- 화면 종류: 편집 상세
- 권한: 로그인(본인 것만)
- 기능:
    - 제목, 종일, 시작과 끝, 그룹, 장소, 설명을 고친다. 속성 열에 반복 규칙, 상태, 만든 시각, 수정 시각을 둔다.
    - 이 화면은 펼치지 않은 원본을 고친다. 반복 일정이면 모든 회차에 적용된다고 알린다. 한 회차만 고치는 일은 calendar 에서 한다.
    - 비운 칸을 저장하면 다시 열었을 때 비어 있다. 종일 일정의 끝 날짜 보정은 `src/entities/hub-calendar` 에만 있다.
    - 격자로 편집하려는 사람을 위해 calendar 사이트로 가는 링크를 둔다.
- 대신하는 hub 경로: `GET /manage/calendar/events/{uid}`, `POST /manage/calendar/events/{uid}/update`, `POST /manage/calendar/events/{uid}/delete`
- 쓰는 API: `GET /api/calendar/events/detail/{uid}`, `PATCH /api/calendar/events/{uid}`(고침, 1순위), `DELETE /api/calendar/events/{uid}`, `GET /api/calendar/groups`(고침, 3순위)
- 공통 파일: `src/features/calendar-event-form/calendar-event-fields.tsx`, `src/shared/ui/confirm-dialog.tsx`

**`/manage/calendar/groups` 일정 그룹**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 이름, 색, 일정 수, 보임, 순서를 본다. 추가, 이름과 색 바꾸기, 보임 전환, 순서 바꾸기, 삭제가 있다.
    - 색은 글자로 입력하지 않고 정해진 색에서 고른다.
    - 일정이 있는 그룹을 지울 때는 일정을 "그룹 없음" 으로 둘지 다른 그룹으로 옮길지 고른다.
- 대신하는 hub 경로: `GET /manage/calendar/groups`, `POST /manage/calendar/groups`, `POST /manage/calendar/groups/{id}/update`, `POST /manage/calendar/groups/{id}/delete`
- 쓰는 API: `GET /api/calendar/groups`(고침, 3순위), `POST /api/calendar/groups`(고침, 3순위), `PATCH /api/calendar/groups/{id}`(고침, 3순위), `PUT /api/calendar/groups/order`(새로, 3순위), `DELETE /api/calendar/groups/{id}`(고침, 1순위)
- 공통 파일: `src/features/calendar-group-form/calendar-group-fields.tsx`, `src/shared/ui/color-picker.tsx`

**`/manage/calendar/subscription` 구독 주소**

- 화면 종류: 레코드 상세
- 권한: 로그인(본인 것만)
- 기능:
    - 구독이 없으면 만들기 버튼을 보인다. 화면을 여는 것만으로 만들지 않는다.
    - 이름, CalDAV 주소(읽기와 쓰기), ICS 주소(읽기만), 사용 여부, 마지막 접속을 본다. 주소는 기본으로 가리고, 보기와 복사 버튼을 둔다.
    - 두 주소를 따로 다시 만든다. 연결된 기기에서 다시 등록해야 한다고 알린다.
    - 관리자가 끊은 구독이면 그 사실을 알린다. 본인이 다시 켤 수 있는지는 "정할 것" 6 에서 정한다.
    - iOS 등록 정보는 calendar 와 같은 대화상자를 쓴다.
- 대신하는 hub 경로: `GET /manage/calendar/subscription`, `POST /manage/calendar/subscription`, `POST /manage/calendar/subscription/regenerate`, `POST /manage/calendar/subscription/regenerate-ics`
- 쓰는 API: `GET /api/calendar/subscription`(고침, 2순위), `POST /api/calendar/subscription`(고침, 2순위), `PATCH /api/calendar/subscription`(새로, 2순위), `POST /api/calendar/subscription/regenerate`(고침, 2순위), `POST /api/calendar/subscription/regenerate-ics`(고침, 2순위)
- 공통 파일: `src/features/caldav-profile-dialog/caldav-profile-dialog.tsx`, `src/shared/lib/copy-text.ts`

## manage: 파일

데이터는 storage 와 함께 쓰는 `src/entities/drive` 에 둔다. 올리기와 탐색은 storage 로 보낸다.

**`/manage/drive/assets` 파일 목록**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 사용량 막대, 이름 검색, 종류, 폴더, 정렬이 있다. 폴더는 번호가 아니라 이름으로 고른다.
    - 열은 이름, 종류, 크기, 폴더, 공개, 상태, 만든 날이다. 이름은 상세 화면으로 이어진다.
    - 여러 개를 골라 이동, 공개 전환, 삭제를 한다. 일부가 실패하면 실패한 파일을 알린다. 공개로 바꾸면 주소를 아는 사람은 누구나 볼 수 있다고 묻는다.
- 대신하는 hub 경로: `GET /manage/drive/assets`
- 쓰는 API: `GET /api/drive/assets`(고침, 3순위), `GET /api/drive/quota`(고침, 1순위), `GET /api/drive/folders`(고침, 2순위), `PATCH /api/drive/assets/{id}`(고침, 3순위), `POST /api/drive/items/delete`(새로, 3순위), `POST /api/drive/items/move`(새로, 3순위), `POST /api/drive/items/visibility`(새로, 3순위)
- 공통 파일: `src/features/folder-picker/folder-picker.tsx`, `src/shared/ui/confirm-dialog.tsx`

**`/manage/drive/assets/[assetId]` 파일 상세**

- 화면 종류: 레코드 상세
- 권한: 로그인(본인 것만)
- 기능:
    - 미리 보기, 형식, 크기, 폴더 경로, 저장 위치, 공개 여부, 마지막 조회, 만든 시각을 본다.
    - 내려받기, 공개 주소 복사, 이름 바꾸기, 폴더 이동, 공개 전환, 삭제가 있다. 공유할 수 있는 주소가 없으면(`publicUrl` 이 `null`) 복사 버튼을 끄고 이유를 적는다. 비공개로 바꾸거나 지우지 못하면 파일이 공개된 채로 남으므로 다시 시도하라고 알린다.
    - 이 화면을 여는 것은 조회 수에 넣지 않는다. 조회 수는 저장 위치 이동의 기준이다.
    - 폴더 고르기는 새로 만드는 조각이다. storage 에는 원본이 없다. 만든 뒤 storage 의 이동 메뉴도 함께 쓴다.
- 대신하는 hub 경로: `GET /manage/drive/assets/{id}`, `POST /manage/drive/assets/{id}/update`, `POST /manage/drive/assets/{id}/delete`
- 쓰는 API: `GET /api/drive/assets/{id}`(고침, 3순위), `GET /api/drive/assets/{id}/download-url`(새로, 1순위), `GET /api/drive/folders`(고침, 2순위), `PATCH /api/drive/assets/{id}`(고침, 3순위), `DELETE /api/drive/assets/{id}`(고침, 3순위)
- 공통 파일: `src/features/folder-picker/folder-picker.tsx`, `src/features/name-dialog/name-dialog.tsx`

**`/manage/drive/folders` 폴더**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 경로를 따라 들어가며 폴더와 파일 수와 크기를 본다. 만들기, 이름 바꾸기, 이동, 삭제가 있다.
    - 이동할 곳에서 자기 자신과 하위 폴더는 고를 수 없다.
    - 삭제 확인에 함께 지워지는 폴더 수, 파일 수, 크기를 적는다. 폴더 번호는 보이지도 입력받지도 않는다.
- 대신하는 hub 경로: `GET /manage/drive/folders`, `POST /manage/drive/folders`, `POST /manage/drive/folders/{id}/update`, `POST /manage/drive/folders/{id}/delete`
- 쓰는 API: `GET /api/drive/folders`(고침, 2순위), `POST /api/drive/folders`(고침, 3순위), `PATCH /api/drive/folders/{id}`(고침, 3순위), `DELETE /api/drive/folders/{id}`(고침, 3순위)
- 공통 파일: `src/features/name-dialog/name-dialog.tsx`, `src/features/folder-picker/folder-picker.tsx`, `src/shared/ui/confirm-dialog.tsx`

## manage: 이력서

**`/manage/resume` 이력서 목록**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 제목, 종류(일본식 이력서, 경력 기술서, 웹), 공개 여부, 수정 시각을 본다. 제목 검색과 종류 필터가 있다.
    - 사이트에 나오는 web 이력서에 "사이트에 표시 중" 을 붙인다. 제목은 상세 화면으로 이어진다.
- 대신하는 hub 경로: `GET /manage/resume`
- 쓰는 API: `GET /api/resume`(고침, 3순위)

**`/manage/resume/new` 새 이력서**

- 화면 종류: 편집 상세
- 권한: 로그인(본인 것만)
- 기능:
    - 종류, 제목, 공개 여부, 내용을 입력한다. 빈 틀이나 기존 이력서의 복사로 시작한다.
    - 내용의 형식이 틀리면 줄 번호와 항목을 알리고 저장을 막는다. 저장에 실패해도 입력을 유지한다.
- 대신하는 hub 경로: `POST /manage/resume`
- 쓰는 API: `POST /api/resume`, `GET /api/resume/{id}`(고침, 1순위)
- 공통 파일: `src/shared/hooks/use-unsaved-changes-warning.ts`

**`/manage/resume/[resumeId]` 이력서 상세**

- 화면 종류: 편집 상세
- 권한: 로그인(본인 것만)
- 기능:
    - 폼, JSON, 미리 보기를 전환한다. 폼은 제목과 공개 여부, JSON 은 내용이다. 미리 보기는 web 이력서만 있다.
    - 바뀐 항목만 보낸다. 다른 곳에서 먼저 바뀌었으면 알리고 다시 불러오게 한다.
    - 공개 여부나 제목만 바꾸면 수정 시각이 그대로다. 내용을 고친 때만 바뀐다. 사이트가 가장 최근에 고친 web 이력서를 보이기 때문이다.
    - 사이트에 표시 중인 이력서(`isShownOnSite`)를 지울 때는 그 사실을 적고 JSON 내려받기를 함께 보인다.
    - Sharpening 에 코드 편집기가 없어 고정폭 `Textarea` 를 쓴다. 입력란은 화면 높이를 채운다.
- 대신하는 hub 경로: `GET /manage/resume/{id}`, `POST /manage/resume/{id}/update`, `POST /manage/resume/{id}/delete`
- 쓰는 API: `GET /api/resume/{id}`(고침, 1순위), `PATCH /api/resume/{id}`(고침, 1순위), `DELETE /api/resume/{id}`
- 공통 파일: `src/features/web-resume/*.tsx`, `src/shared/hooks/use-unsaved-changes-warning.ts`, `src/shared/lib/download-blob.ts`

## manage: 연결과 키

**`/manage/connections/spotify` Spotify 연결**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 연결한 계정의 이름, 이메일, 사용 여부, 연결 상태, 키와 위젯 수를 본다. 지금 듣는 곡으로 연결을 확인한다.
    - 연결이 끝나면 이 화면으로 돌아와 결과를 알리고 주소에서 지운다. 기능이 설정되지 않았으면 버튼을 끄고 안내한다.
    - 끄면 이 계정의 키와 위젯이 모두 멈춘다고 적는다. 삭제 확인에는 함께 사라지는 키와 위젯 수를 적는다.
    - 이름은 비울 수 있고, 다시 연결해도 사용자가 정한 이름이 남는다. 이름이 비었으면 `spotifyUserId` 를 보인다.
- 대신하는 hub 경로: `GET /manage/spotify/accounts`, `POST /manage/spotify/accounts/{id}/update`, `POST /manage/spotify/accounts/{id}/delete`
- 쓰는 API: `GET /api/me/overview`(새로, 2순위), `GET /api/spotify/accounts`(고침, 3순위), `GET /api/spotify/accounts/connect`(고침, 1순위), `GET /api/spotify/accounts/connect/callback`(고침, 1순위), `PATCH /api/spotify/accounts/{id}`(고침, 3순위), `DELETE /api/spotify/accounts/{id}`(고침, 3순위), `GET /api/spotify/now-playing`
- 공통 파일: `src/features/name-dialog/name-dialog.tsx`, `src/shared/ui/confirm-dialog.tsx`

**`/manage/connections/ai` AI 연결**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - 제공자 셋의 자리를 늘 보이고 연결하지 않은 것은 "연결 안 됨" 으로 표시한다. 상태 설명, 마지막 사용, 모델 수와 갱신 시각을 본다.
    - 연결과 다시 로그인은 대화상자에서 한다. 제공자마다 필요한 칸만 보인다. codex 는 토큰 하나를 넣는 방식과 세 개를 넣는 방식을 나누고, 일부만 넣으면 저장하기 전에 알린다.
    - 이름 바꾸기, 사용 중지, 삭제가 있다. 삭제하면 대화는 남지만 이어서 쓸 수 없다고 적는다.
    - 자격증명이 틀려 온 401 을 로그아웃으로 다루지 않는다. AI 기능이 설정되지 않았으면 안내한다.
- 대신하는 hub 경로: `GET /manage/ai/providers`, `POST /manage/ai/providers`, `POST /manage/ai/providers/{id}/delete`
- 쓰는 API: `GET /api/me/overview`(새로, 2순위), `GET /api/ai/providers`, `POST /api/ai/providers`(고침, 1순위), `PATCH /api/ai/providers/{id}`, `DELETE /api/ai/providers/{id}`, `GET /api/ai/{provider}/models`, `POST /api/ai/{provider}/models/refresh`(고침, 1순위)
- 공통 파일: `src/entities/ai/ai.query.ts`, `src/features/gumyo/ai-connection/ai-connection-status-badge.tsx`

**`/manage/keys` 내 키**

- 화면 종류: 목록
- 권한: 로그인(본인 것만)
- 기능:
    - API 토큰, 날씨 키, Spotify 키, 위젯 토큰을 한 목록에서 본다. 종류로 거른다. 거른 종류는 주소의 `kind` 에 남는다.
    - 열은 종류, 이름, 연결한 계정, 최근 24시간 사용량과 한도(날씨), 마지막 사용, 만료, 만든 날이다. 없는 값은 비운다.
    - 발급은 대화상자 하나로 한다. 종류, 이름, 만료(위젯은 없음), Spotify 계정을 받는다. 값은 한 번만 보이고 쓰는 방법의 예시를 함께 보인다. 종류마다 20개까지이고, 넘으면 만료된 것부터 폐기하라고 알린다. 위젯은 붙여 넣을 주소 세 개를 보인다.
    - 폐기 확인에 이름, 마지막 사용, 최근 사용량을 적는다. 위젯은 스위치로 켜고 끈다.
    - API 토큰의 발급 버튼은 "정할 것" 2 가 정해질 때까지 두지 않는다.
- 대신하는 hub 경로: `GET /manage/tokens`, `POST /manage/tokens`, `POST /manage/tokens/{id}/delete`, `GET /manage/weather/keys`, `POST /manage/weather/keys`, `POST /manage/weather/keys/{id}/delete`, `GET /manage/spotify/keys`, `POST /manage/spotify/keys`, `POST /manage/spotify/keys/{id}/delete`, `GET /manage/spotify/widget-tokens`, `POST /manage/spotify/widget-tokens`, `POST /manage/spotify/widget-tokens/{id}/toggle`, `POST /manage/spotify/widget-tokens/{id}/delete`
- 쓰는 API: `GET /api/auth/token`(고침, 2순위), `POST /api/auth/token`(고침, 3순위), `DELETE /api/auth/token/{id}`(새로, 2순위), `GET /api/weather/keys`, `POST /api/weather/keys`(고침, 3순위), `DELETE /api/weather/keys/{id}`(고침, 2순위), `GET /api/spotify/keys`, `POST /api/spotify/keys`(고침, 3순위), `DELETE /api/spotify/keys/{id}`(고침, 2순위), `GET /api/spotify/widget-tokens`, `POST /api/spotify/widget-tokens`(고침, 3순위), `PATCH /api/spotify/widget-tokens/{id}/active`(고침, 2순위), `DELETE /api/spotify/widget-tokens/{id}`(고침, 2순위), `GET /api/spotify/accounts`(고침, 3순위)
- 공통 파일: `src/features/issued-secret/issued-secret.tsx`, `src/shared/ui/confirm-dialog.tsx`

## 새로 만들거나 고치는 API

관리 화면이 쓰는 API 가운데 새로 만드는 것은 77개, 고치는 것은 72개다. 방법과 경로로 셌다. `GET /api/mail/admin/messages` 하나를 빼고 모두 hub 의 작업 브랜치에 구현했다. 표에 없는 API 는 hub 에 있는 것을 그대로 쓴다. 입력, 응답, 오류 코드, 구현 방법, 시험은 [hub API 문서](./hub-api.md)의 같은 이름 항목에 있다. 두 문서가 다르면 hub API 문서를 따른다.

순위는 hub API 문서의 것이다.

- 1순위: 다른 사이트를 옮길 때도 필요하거나 지금 결과를 바로잡는 것이다
- 2순위: 관리 화면에 반드시 필요하다
- 3순위: 없어도 화면은 열린다. 그 기능이나 안내만 빠진다
- 4순위: 나중에 해도 되는 것이다. `GET /api/mail/admin/messages` 는 "정할 것" 3 이 정해진 뒤에 만든다

본인과 현황

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/auth/get-session` | 공개 | 고침 | 1순위 | 세션과 권한 |
| `POST /api/auth/sign-in/social` | 공개 | 고침 | 1순위 | 로그인과 연결 뒤 돌아가기 |
| `GET /api/auth/error` | 공개 | 고침 | 1순위 | 로그인과 연결 뒤 돌아가기 |
| `GET /api/admin/dashboard` | `dashboard:read` | 새로 | 2순위 | 관리 현황 |
| `GET /api/me/overview` | 로그인 | 새로 | 2순위 | 내 현황 |

사용자, 세션, 토큰

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/admin/users` | `user:list` | 새로 | 2순위 | 사용자 관리 |
| `GET /api/admin/users/{id}` | `user:get` | 새로 | 2순위 | 사용자 관리 |
| `PATCH /api/admin/users/{id}` | `user:update` | 새로 | 2순위 | 사용자 관리 |
| `POST /api/auth/admin/set-role` | `user:set-role` | 고침 | 2순위 | 역할 변경 |
| `POST /api/auth/admin/ban-user` | `user:ban` | 고침 | 2순위 | 역할 변경 |
| `GET /api/admin/sessions` | `session:list` | 새로 | 2순위 | 세션 관리 |
| `DELETE /api/admin/sessions/{id}` | `session:revoke` | 새로 | 2순위 | 세션 관리 |
| `GET /api/admin/api-tokens` | `api-token:read` | 새로 | 2순위 | API 토큰 관리 |
| `DELETE /api/admin/api-tokens/{id}` | `api-token:delete` | 새로 | 2순위 | API 토큰 관리 |
| `GET /api/auth/token` | 로그인 | 고침 | 2순위 | 내 토큰과 키의 폐기 |
| `DELETE /api/auth/token/{id}` | 로그인(본인 것만) | 새로 | 2순위 | 내 토큰과 키의 폐기 |
| `POST /api/auth/token` | 로그인 | 고침 | 3순위 | 토큰과 키 발급 |

로그와 수집

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/logs/stats` | `log:read` | 새로 | 2순위 | 이벤트 로그 집계 |
| `GET /api/logs` | `log:read` | 고침 | 2순위 | 이벤트 로그 |
| `GET /api/logs/{id}` | `log:read` | 새로 | 2순위 | 이벤트 로그 |
| `GET /api/metrics/tokens` | `metrics:read` | 고침 | 2순위 | metrics 관리 |
| `POST /api/metrics/tokens` | `metrics:write` | 고침 | 2순위 | metrics 관리 |
| `DELETE /api/metrics/tokens/{id}` | `metrics:delete` | 고침 | 2순위 | metrics 관리 |
| `GET /api/metrics/devices` | `metrics:read` | 고침 | 2순위 | metrics 관리 |
| `DELETE /api/logs/{id}/resolve` | `log:write` | 새로 | 3순위 | 이벤트 로그의 해결 처리 |
| `POST /api/logs/resolve` | `log:write` | 새로 | 3순위 | 이벤트 로그의 해결 처리 |
| `GET /api/admin/requests` | `log:read` | 새로 | 4순위 | 요청 기록 |

블로그와 메시지

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/blog/admin/categories` | `taxonomy:read` | 새로 | 1순위 | 분류 관리 |
| `PATCH /api/blog/admin/comments/{id}` | `comment:write` | 고침 | 1순위 | 댓글의 수정 시각 |
| `PATCH /api/blog/admin/categories/{id}` | `taxonomy:write` | 새로 | 1순위 | 분류 관리 |
| `DELETE /api/blog/admin/tags/{id}` | `taxonomy:delete` | 새로 | 1순위 | 분류 관리 |
| `GET /api/blog/admin/site-settings` | `site:read` | 고침 | 1순위 | 블로그 사이트 설정 |
| `PUT /api/blog/admin/site-settings` | `site:write`. 지우는 행이 있으면 `site:delete` | 고침 | 1순위 | 블로그 사이트 설정 |
| `GET /api/blog/posts` | 관리자 결과는 `post:read` | 고침 | 2순위 | 글 목록의 정렬과 revision |
| `GET /api/blog/admin/comments` | `comment:read` | 고침 | 2순위 | 댓글 관리 |
| `GET /api/blog/admin/images` | `image:read` | 새로 | 2순위 | 블로그 이미지 관리 |
| `DELETE /api/blog/admin/images/{id}` | `image:delete` | 새로 | 2순위 | 블로그 이미지 관리 |
| `GET /api/blog/admin/messages` | `message:read` | 새로 | 2순위 | 블로그 로그 관리 |
| `DELETE /api/blog/admin/messages/{id}` | `message:delete` | 새로 | 2순위 | 블로그 로그 관리 |
| `POST /api/blog/admin/messages/{id}/restore` | `message:write` | 새로 | 2순위 | 블로그 로그 관리 |
| `GET /api/blog/admin/messages/{id}` | `message:read` | 새로 | 2순위 | 블로그 로그 관리 |
| `DELETE /api/blog/admin/categories/{id}` | `taxonomy:delete` | 새로 | 3순위 | 태그 이름 변경과 카테고리 삭제 |
| `POST /api/blog/categories` | `taxonomy:write` | 고침 | 3순위 | 태그와 카테고리 만들기 |
| `POST /api/blog/tags` | `taxonomy:write` | 고침 | 3순위 | 태그와 카테고리 만들기 |
| `PATCH /api/blog/admin/tags/{id}` | `taxonomy:write` | 새로 | 3순위 | 태그 이름 변경과 카테고리 삭제 |
| `GET /api/blog/admin/follows` | `message:read` | 새로 | 4순위 | 팔로우 목록 |

이력서

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/resume/admin` | `resume:read` | 새로 | 1순위 | 이력서 관리 |
| `PATCH /api/resume/admin/{id}` | `resume:write` | 새로 | 1순위 | 이력서 관리 |
| `DELETE /api/resume/admin/{id}` | `resume:delete` | 새로 | 1순위 | 이력서 관리 |
| `GET /api/resume/admin/{id}` | `resume:read` | 새로 | 1순위 | 이력서 관리 |
| `GET /api/resume/{id}` | 로그인(본인 것만) | 고침 | 1순위 | 내 이력서 한 건 |
| `PATCH /api/resume/{id}` | 로그인(본인 것만) | 고침 | 1순위 | 내 이력서 한 건 |
| `GET /api/resume` | 로그인 | 고침 | 3순위 | 이력서 목록 요약 |

메일

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/mail/accounts/connect/google` | 로그인 | 고침 | 1순위 | 로그인과 연결 뒤 돌아가기 |
| `GET /api/mail/accounts/connect/google/callback` | 로그인 | 고침 | 1순위 | 로그인과 연결 뒤 돌아가기 |
| `GET /api/mail/admin/accounts` | `mail:read` | 새로 | 2순위 | 메일 계정 관리 |
| `PATCH /api/mail/admin/accounts/{id}` | `mail:write` | 새로 | 2순위 | 메일 계정 관리 |
| `POST /api/mail/admin/accounts/{id}/sync` | `mail:write` | 새로 | 2순위 | 메일 계정 관리 |
| `GET /api/mail/admin/accounts/{id}` | `mail:read` | 새로 | 2순위 | 메일 계정 관리 |
| `GET /api/mail/admin/sync-logs` | `mail:read` | 새로 | 2순위 | 메일 동기화 기록 관리 |
| `GET /api/mail/admin/sync-sessions` | `mail:read` | 새로 | 2순위 | 메일 동기화 기록 관리 |
| `GET /api/mail/admin/uploads` | `mail:read` | 새로 | 2순위 | 올린 첨부 관리 |
| `GET /api/mail/admin/uploads/summary` | `mail:read` | 새로 | 2순위 | 올린 첨부 관리 |
| `DELETE /api/mail/admin/uploads/{id}` | `mail:delete` | 새로 | 2순위 | 올린 첨부 관리 |
| `GET /api/mail/uploads` | 로그인(본인 것만) | 새로 | 2순위 | 내가 올린 첨부 |
| `GET /api/mail/sync/status` | 로그인(본인 것만) | 고침 | 2순위 | 내 메일 동기화 상태와 기록 |
| `GET /api/mail/sync/logs` | 로그인(본인 것만) | 새로 | 2순위 | 내 메일 동기화 상태와 기록 |
| `POST /api/mail/messages/mark-read` | 로그인(본인 것만) | 고침 | 3순위 | 메일 여러 건 처리의 결과 |
| `POST /api/mail/messages/mark-unread` | 로그인(본인 것만) | 고침 | 3순위 | 메일 여러 건 처리의 결과 |
| `POST /api/mail/messages/star` | 로그인(본인 것만) | 고침 | 3순위 | 메일 여러 건 처리의 결과 |
| `POST /api/mail/messages/unstar` | 로그인(본인 것만) | 고침 | 3순위 | 메일 여러 건 처리의 결과 |
| `POST /api/mail/messages/delete` | 로그인(본인 것만) | 고침 | 3순위 | 메일 여러 건 처리의 결과 |
| `POST /api/mail/messages/move` | 로그인(본인 것만) | 고침 | 3순위 | 메일 여러 건 처리의 결과 |
| `POST /api/mail/sync` | 로그인(본인 것만) | 고침 | 3순위 | 지금 동기화의 결과 |
| `POST /api/mail/messages/{id}/reply` | 로그인(본인 것만) | 고침 | 3순위 | 메일 보내기, 답장, 전달 |
| `POST /api/mail/messages/{id}/forward` | 로그인(본인 것만) | 고침 | 3순위 | 메일 보내기, 답장, 전달 |
| `POST /api/mail/messages/send` | 로그인(본인 것만) | 고침 | 3순위 | 메일 보내기, 답장, 전달 |
| `GET /api/mail/providers` | 로그인 | 새로 | 3순위 | 메일 계정의 연결 정보 |
| `POST /api/mail/accounts/test` | 로그인 | 새로 | 3순위 | 메일 계정의 연결 정보 |
| `GET /api/mail/accounts/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 메일 계정의 연결 정보 |
| `PATCH /api/mail/accounts/{id}/connection` | 로그인(본인 것만) | 새로 | 3순위 | 메일 계정의 연결 정보 |
| `POST /api/mail/accounts/{id}/test` | 로그인(본인 것만) | 고침 | 3순위 | 메일 계정의 연결 정보 |
| `DELETE /api/mail/accounts/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 메일 계정의 연결 정보 |
| `POST /api/mail/sync/historical` | 로그인(본인 것만) | 고침 | 3순위 | 지금 동기화의 결과 |
| `GET /api/mail/admin/messages` | `mail:read` | 새로 | 4순위 | 메일 제목 목록 |

달력

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `PATCH /api/calendar/events/{uid}` | 로그인(본인 것만) | 고침 | 1순위 | 일정의 시작과 끝 검사 |
| `DELETE /api/calendar/groups/{id}` | 로그인(본인 것만) | 고침 | 1순위 | 일정이 든 그룹 삭제 |
| `GET /api/calendar/admin/events` | `calendar:read` | 새로 | 2순위 | 캘린더 관리 |
| `GET /api/calendar/admin/groups` | `calendar:read` | 새로 | 2순위 | 캘린더 관리 |
| `GET /api/calendar/admin/subscriptions` | `calendar:read` | 새로 | 2순위 | 캘린더 관리 |
| `PATCH /api/calendar/admin/subscriptions/{id}` | `calendar:write` | 새로 | 2순위 | 캘린더 관리 |
| `GET /api/calendar/admin/deleted-events` | `calendar:read` | 새로 | 2순위 | 캘린더 관리 |
| `GET /api/calendar/events/search` | 로그인(본인 것만) | 새로 | 2순위 | 일정 검색 |
| `GET /api/calendar/subscription` | 로그인(본인 것만) | 고침 | 2순위 | 캘린더 구독 |
| `POST /api/calendar/subscription` | 로그인(본인 것만) | 고침 | 2순위 | 캘린더 구독 |
| `PATCH /api/calendar/subscription` | 로그인(본인 것만) | 새로 | 2순위 | 캘린더 구독 |
| `POST /api/calendar/subscription/regenerate` | 로그인(본인 것만) | 고침 | 2순위 | 캘린더 구독 |
| `POST /api/calendar/subscription/regenerate-ics` | 로그인(본인 것만) | 고침 | 2순위 | 캘린더 구독 |
| `GET /api/calendar/groups` | 로그인(본인 것만) | 고침 | 3순위 | 그룹의 일정 수와 순서 |
| `POST /api/calendar/groups` | 로그인(본인 것만) | 고침 | 3순위 | 그룹의 일정 수와 순서 |
| `PATCH /api/calendar/groups/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 그룹의 일정 수와 순서 |
| `PUT /api/calendar/groups/order` | 로그인(본인 것만) | 새로 | 3순위 | 그룹의 일정 수와 순서 |

파일

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/drive/quota` | 로그인 | 고침 | 1순위 | 끊긴 업로드 정리와 사용량 |
| `GET /api/drive/assets/{id}/download-url` | 로그인(본인 것만) | 새로 | 1순위 | 파일 내려받기 주소 |
| `GET /api/drive/admin/assets` | `drive:read` | 새로 | 2순위 | 드라이브 관리 |
| `DELETE /api/drive/admin/assets/{id}` | `drive:delete` | 새로 | 2순위 | 드라이브 관리 |
| `GET /api/drive/admin/folders` | `drive:read` | 새로 | 2순위 | 드라이브 관리 |
| `GET /api/drive/admin/lifecycle-logs` | `drive:read` | 새로 | 2순위 | 드라이브 관리 |
| `GET /api/drive/folders` | 로그인(본인 것만) | 고침 | 2순위 | 폴더 전체 조회 |
| `GET /api/drive/assets` | 로그인(본인 것만) | 고침 | 3순위 | 파일 목록과 상세 |
| `PATCH /api/drive/assets/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 공개 링크 |
| `DELETE /api/drive/assets/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 공개 링크 |
| `DELETE /api/drive/folders/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 공개 링크 |
| `POST /api/drive/items/delete` | 로그인(본인 것만) | 새로 | 3순위 | 여러 파일과 폴더 처리 |
| `POST /api/drive/items/move` | 로그인(본인 것만) | 새로 | 3순위 | 여러 파일과 폴더 처리 |
| `POST /api/drive/items/visibility` | 로그인(본인 것만) | 새로 | 3순위 | 여러 파일과 폴더 처리 |
| `GET /api/drive/assets/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 파일 목록과 상세 |
| `POST /api/drive/folders` | 로그인 | 고침 | 3순위 | 이름 변경과 이동의 결과 |
| `PATCH /api/drive/folders/{id}` | 로그인(본인 것만) | 고침 | 3순위 | 이름 변경과 이동의 결과 |

Spotify

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/spotify/accounts/connect` | 로그인 | 고침 | 1순위 | 로그인과 연결 뒤 돌아가기 |
| `GET /api/spotify/accounts/connect/callback` | 로그인 | 고침 | 1순위 | 로그인과 연결 뒤 돌아가기 |
| `GET /api/spotify/admin/accounts` | `spotify:read` | 새로 | 2순위 | Spotify 관리 |
| `GET /api/spotify/admin/keys` | `spotify:read` | 새로 | 2순위 | Spotify 관리 |
| `DELETE /api/spotify/admin/keys/{id}` | `spotify:delete` | 새로 | 2순위 | Spotify 관리 |
| `GET /api/spotify/admin/widget-tokens` | `spotify:read` | 새로 | 2순위 | Spotify 관리 |
| `PATCH /api/spotify/admin/widget-tokens/{id}` | `spotify:write` | 새로 | 2순위 | Spotify 관리 |
| `DELETE /api/spotify/keys/{id}` | 로그인(본인 것만) | 고침 | 2순위 | 내 토큰과 키의 폐기 |
| `PATCH /api/spotify/widget-tokens/{id}/active` | 로그인(본인 것만) | 고침 | 2순위 | 내 토큰과 키의 폐기 |
| `DELETE /api/spotify/widget-tokens/{id}` | 로그인(본인 것만) | 고침 | 2순위 | 내 토큰과 키의 폐기 |
| `GET /api/spotify/accounts` | 로그인(본인 것만) | 고침 | 3순위 | Spotify 계정 목록 |
| `PATCH /api/spotify/accounts/{id}` | 로그인(본인 것만) | 고침 | 3순위 | Spotify 계정 목록 |
| `DELETE /api/spotify/accounts/{id}` | 로그인(본인 것만) | 고침 | 3순위 | Spotify 계정 목록 |
| `POST /api/spotify/keys` | 로그인 | 고침 | 3순위 | 토큰과 키 발급 |
| `POST /api/spotify/widget-tokens` | 로그인 | 고침 | 3순위 | 토큰과 키 발급 |

날씨

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `GET /api/weather/admin/keys` | `weather:read` | 새로 | 2순위 | 날씨 키와 호출 기록 관리 |
| `PATCH /api/weather/keys/{id}/limit` | `weather:write` | 고침 | 2순위 | 내 토큰과 키의 폐기 |
| `DELETE /api/weather/admin/keys/{id}` | `weather:delete` | 새로 | 2순위 | 날씨 키와 호출 기록 관리 |
| `GET /api/weather/admin/logs` | `weather:read` | 새로 | 2순위 | 날씨 키와 호출 기록 관리 |
| `DELETE /api/weather/keys/{id}` | 로그인(본인 것만) | 고침 | 2순위 | 내 토큰과 키의 폐기 |
| `POST /api/weather/keys` | 로그인 | 고침 | 3순위 | 토큰과 키 발급 |
| `GET /api/weather/admin/cache` | `weather:read` | 새로 | 4순위 | 날씨 예보 캐시 |
| `DELETE /api/weather/admin/cache` | `weather:delete` | 새로 | 4순위 | 날씨 예보 캐시 |

AI

| API | 권한 | 구분 | 순위 | hub API 문서의 항목 |
| --- | --- | --- | --- | --- |
| `POST /api/ai/providers` | 로그인 | 고침 | 1순위 | AI 연결 직후의 모델 목록 |
| `POST /api/ai/{provider}/models/refresh` | 로그인 | 고침 | 1순위 | AI 연결 직후의 모델 목록 |
| `GET /api/ai/admin/providers` | `ai:read` | 새로 | 2순위 | AI 관리 |
| `PATCH /api/ai/admin/providers/{id}` | `ai:write` | 새로 | 2순위 | AI 관리 |
| `DELETE /api/ai/admin/providers/{id}` | `ai:delete` | 새로 | 2순위 | AI 관리 |
| `GET /api/ai/admin/sessions` | `ai:read` | 새로 | 2순위 | AI 관리 |
| `GET /api/ai/admin/prompts` | `ai:read` | 새로 | 2순위 | AI 관리 |

## API 를 붙일 때 놓치기 쉬운 것

공통

- 메뉴와 버튼은 `GET /api/auth/get-session` 의 `permissions` 로 정한다. `/api/me` 는 만들지 않는다.
- 관리자용 필드의 이름과 형은 본인용과 같다. 목록 API 는 토큰, 해시, 자격증명을 주지 않는다.
- `userEmail`, `ip`, `userAgent` 는 `user:get` 이 없는 사람에게 `null` 로 올 수 있다. 요청 기록, 날씨 요청 기록, 팔로우가 해당한다. 화면은 빈 칸으로 그린다.
- `GET /api/logs` 는 쪽 번호가 아니라 `limit` 과 `offset` 을 받는다. 화면이 계산해 넘긴다.
- `GET /api/logs` 에 `path` 나 `userId` 를 보내면 `from` 도 보낸다. 없으면 400 이다.
- 검증 오류의 `error.fields` 는 없을 수 있다. 칸을 모르는 오류는 양식의 위나 알림으로 보인다.
- 429 에 `Retry-After` 가 없을 수 있다. 최근 24시간을 세는 키의 한도다. 이때는 남은 시간 없이 알린다.

현황

- `GET /api/admin/dashboard` 의 `counts`, `todo`, 나머지 묶음은 볼 권한이 있는 것만 온다. 없는 값을 0 으로 그리지 않는다.
- 시간별 요청 수는 `GET /api/admin/dashboard` 의 `requestsByHour` 다. `GET /api/logs/stats` 에는 로그 이벤트만 있어 요청 수로 쓸 수 없다.

블로그와 메시지

- 프로필과 링크는 `site-settings` 로 읽고 저장한다. `site-links` 는 쓰지 않는다. 두 API 의 판본 값은 다르다.
- 규칙에 어긋난 링크는 응답의 `invalid` 에 따로 온다. 지우려면 `removeInvalidIds` 에 번호를 넣는다. 넣지 않으면 저장해도 남는다.
- 규칙에 어긋난 링크를 고치려면 그 번호를 `about` 이나 `tools` 에 넣고 `isHide` 를 받은 값대로 보낸다. 같은 번호를 `removeInvalidIds` 에도 넣으면 400 이다.
- `GET /api/blog/admin/comments` 는 `page` 를 보내야 쪽 목록을 준다. 다른 조건만 보내면 400 이다.
- 글 목록의 `status` 와 `isHide` 는 함께 적용된다.
- 같은 이름의 카테고리나 태그를 추가하면 409 가 아니라 이미 있는 항목이 온다. 돌아온 번호가 목록에 있으면 "이미 있는 이름" 이라고 알린다.
- 메시지 유형은 `kind`(post, reply, retweet)로 거른다.

이력서

- 공개 여부만 바꿀 때 `data` 를 보내지 않는다. 보내면 수정 시각이 바뀌어 사이트에 표시되는 이력서가 달라질 수 있다.
- 저장할 때 읽은 `revision` 을 함께 보낸다. 다르면 409 `RESUME_CONFLICT` 다.
- 본인용 삭제는 표시 중이어도 거절하지 않는다. 상세의 `isShownOnSite` 를 보고 지우기 전에 알린다. 관리자용 삭제는 `force` 가 없으면 409 다.

메일

- `GET /api/mail/messages` 는 검색어, 첨부, 기간 조건을 조용히 무시한다. 이 조건이 있으면 `GET /api/mail/messages/search` 를 부른다.
- 검색 API 는 휴지통과 스팸을 기본으로 뺀다. 그 폴더를 볼 때는 `excludeJunk=false` 를 보낸다.
- `GET /api/mail/sync/status` 는 `accountId` 를 넣으면 객체 하나, 빼면 배열을 준다. 연결 테스트는 `success` 옆에 `imap` 과 `smtp` 가 온다. 있는 계정의 `success` 는 받기 서버의 결과이므로 보내기는 `smtp` 로 확인한다. hub 를 쓰는 다른 앱이 객체와 `success` 를 읽으므로 모양을 바꾸지 않는다.
- 새 메일은 제목, 본문, 첨부가 모두 비면 400, 답장은 본문과 첨부가 모두 비면 400 이다. 전달은 비어도 보낸다.
- 초안을 보내면 화면이 `DELETE /api/mail/drafts/{id}` 를 부른다. 보내기 API 에는 초안 번호가 없다.
- 첨부의 합계 용량은 목록에 없고 `GET /api/mail/admin/uploads/summary` 로 따로 받는다.
- 여러 건 처리는 하나도 하지 못해도 200 이다. `updatedIds` 와 `remoteFailedIds` 를 보고 알린다.
- 꺼진 계정의 동기화와 발송은 409 `MAIL_ACCOUNT_INACTIVE` 다.
- 지난 메일 가져오기는 분당 120회, 연결 확인과 연결 변경과 동기화는 각각 분당 20회까지다.

달력

- 그룹을 지울 때 일정이 있으면 `moveTo` 를 보낸다. 다른 그룹의 번호이거나 `none`(그룹 없음)이다.
- 그룹 순서의 본문은 `groupIds` 다. 하나만 옮길 때는 있는 `PATCH /api/calendar/groups/{id}` 의 `sortOrder` 로도 된다.
- 그룹의 색은 달력의 9개 값과 `#rrggbb` 만 받는다. 저장된 값을 그대로 다시 보내는 것은 된다.
- 관리자용 일정 목록의 `status` 는 거를 때 대문자(`CONFIRMED`)로 보내고 소문자로 받는다.
- 구독의 `isActive` 는 읽기만 한다. 본인이 바꾸는 입력은 "정할 것" 6 이 정해질 때까지 없다.

파일, 키, 날씨

- 파일 상세는 `track=false` 로 연다. 넣지 않으면 조회 수가 올라 저장 위치 이동에 영향을 준다.
- 내려받기 주소는 5분 뒤에 끝난다. 누를 때마다 새로 받는다.
- 여러 파일을 옮길 때 `targetFolderId` 를 빼면 400 이다. 맨 위로 옮길 때도 `null` 을 보낸다.
- 폴더의 파일 목록은 `folderId` 로 거른다. 맨 위는 `root` 다.
- 위젯 토큰에는 만료가 없다. 발급 화면에서 만료 칸을 숨긴다.
- 날씨 요청 기록의 `nx`, `ny` 는 hub 가 기록을 고친 뒤의 행에만 있다. 예전 행은 비어 있다.

## 새 앱이 갖춰야 할 것

로그인과 권한

- admin 과 manage 의 레이아웃이 서버에서 세션과 `permissions` 를 읽는다. 화면마다 필요한 권한을 다시 확인한다. `proxy.ts` 는 주소만 나누고 권한을 판단하지 않는다. 마지막 판단은 hub 가 한다.
- 로그인하지 않았으면 `/admin/login?next=` 이나 `/manage/login?next=` 로 보낸다. 로그인했지만 권한이 없으면 이메일과 이유, 다른 계정으로 로그인하는 버튼을 보인다.
- `next` 는 `/admin` 또는 `/manage` 자신과 그 아래 경로만 받는다. 이름의 앞부분만 같은 경로와 다른 사이트의 주소는 버린다. 검사는 `src/shared/lib/login-path.ts` 한 곳에 둔다.
- 로그인 요청의 `callbackURL` 과 `errorCallbackURL` 은 `https://gumyo.net/...` 절대 주소로 넘긴다. 상대 경로는 hub 의 주소로 풀린다.
- Gmail 과 Spotify 연결도 돌아올 절대 주소를 넘긴다. 돌아온 뒤 결과를 알리고 주소에서 지운다. 돌아온 주소에는 `success` 나 `error` 만 있고 연결한 이메일과 `spotifyUserId` 는 없다. 계정은 목록을 다시 읽어 보인다.
- 연결하는 중에 로그인이 끊기면 hub 가 `/manage/login` 으로 보낸다. `next` 는 돌아올 주소가 `/admin` 이나 `/manage` 아래일 때만 있으므로 없을 때도 열려야 한다.
- 로그아웃하면 조회 캐시를 비운다. 뒤로 가기로 이전 목록이 보이지 않아야 한다.

hub 를 부르는 방법

- 서버에서는 `src/shared/api/hub-server-fetch.ts` 를 쓴다. 방문자의 주소를 `X-Forwarded-For` 로 넘겨 요청 횟수 제한과 조회수가 방문자마다 따로 계산되게 한다. hub 의 공개 주소로 부르면 넘긴 값이 앱 서버의 주소로 바뀌어 모든 방문자가 하나로 세어지므로 내부 주소(`HUB_API_URL`)로 부른다.
- 서버에서 `/api/auth/*` 에 쿠키로 쓸 때는 `Origin` 을 넣는다. 없으면 거절된다. 다른 경로에는 넣지 않아도 된다.
- 서버가 hub 로 넘기는 쿠키는 hub 의 로그인 쿠키뿐이다. 다른 사이트의 쿠키를 넘기지 않는다.
- 서버에서 세션을 읽을 때는 연장하지 않는다. 셸이 브라우저에서 `get-session` 을 한 번 불러 쿠키를 연장한다.
- 브라우저에서는 `src/shared/api/client-fetch.ts` 로 hub 의 공개 주소를 쿠키와 함께 부른다.
- blog 와 resume 의 캐시에 영향을 주는 변경은 서버 액션으로 보내 태그를 비운다. 글, 댓글, 카테고리, 태그, 메시지, 사이트 설정, web 이력서가 해당한다.
- 서버 액션과 route 는 세션, 권한, 입력을 스스로 확인한다.
- `/api/auth/*` 는 봉투가 없고 오류가 `message` 와 `code` 다. 나머지와 나눠 해석한다. JSON 이 아닌 본문은 여기에서는 415, 다른 경로에서는 400 이다.
- 로그인 화면으로 보내는 것은 오류 코드가 `UNAUTHORIZED` 일 때뿐이다. 상태 401 은 AI 와 메일의 자격증명 오류에도 온다.
- 요청이 한도를 넘으면 `Retry-After` 를 읽어 남은 시간을 알린다. 없으면 시간 없이 알린다.

응답과 캐시

- `/admin` 과 `/manage` 의 응답은 저장되지 않게 하고(`private, no-store`) 검색에서 막는다.
- 두 경로에 CSP 를 둔다. 스크립트는 nonce 가 있는 것만 실행하고, 연결은 자기 사이트와 hub 로 제한하고, 다른 사이트의 프레임에 들어가지 않는다. 설정은 `src/shared/proxy/site-proxy-config.ts` 에 둔다.
- 메일 본문은 정화한 뒤 스크립트와 같은 출처 권한이 없는 `sandbox` 프레임에만 그린다. 외부 그림은 사용자가 눌러야 불러온다.
- 비밀 값과 개인정보를 주소, 로그, 분석 도구에 남기지 않는다.

## hub 가 갖춰야 할 것

아래에서 "확인한다" 고 적은 것을 빼고 hub 의 작업 브랜치에 구현했다. 자세한 규칙은 [hub API 문서](./hub-api.md)의 "공통 규칙" 에 있다.

출처

- 로그인, 로그아웃, 역할 변경, 차단 요청과 로그인 뒤 돌아갈 주소에 `https://gumyo.net` 을 신뢰하는 출처로 받는다. 하위 도메인과 최상위 도메인을 모두 시험한다.
- 쿠키로 로그인을 확인하는 쓰기 요청은 신뢰하는 출처에서 온 것만 받는다. 앱 서버가 보내는 요청에는 출처 머리글이 없으므로 그대로 받는다. `/api/auth/*` 만 쿠키로 쓰는 요청에 출처가 있어야 한다.
- JSON 본문을 받는 API 는 쿠키가 있는 요청이면 `application/json` 만 받는다. 파일 올리기는 뺀다.
- 관리 기능은 관리 화면의 주소와 시험 주소에서 온 요청만 받는다. 대상은 주소의 이름이 아니라 "로그인과 역할로 여는 기능인가" 로 정한다.
- 다음이 모두 대상이다: `/api/admin/*`, `/api/<도메인>/admin/*`, `/api/auth/admin/*`, `/api/logs` 의 조회와 해결과 기기 키, `/api/metrics` 의 `tokens`, `devices`, `logs`, `series`, `PATCH /api/weather/keys/{id}/limit`.
- 다른 사이트가 직접 부르는 관리 기능은 그 사이트의 주소만 더한다. 블로그 관리와 글쓰기는 blog, web 이력서 저장은 resume 이다. 블로그 관리 가운데 `/api/blog/admin/users` 는 blog 에서도 받지 않는다.
- 블로그의 공개 경로는 blog 와 `gumyo.net` 이 아닌 출처에 방문자용 응답을 준다. 로그인한 편집자여도 같다.
- 기기와 수집기가 토큰으로 부르는 요청은 출처와 쿠키가 없다. 지금처럼 받는다.

로그인과 세션

- 로그인 쿠키는 `gumyo.net` 과 그 하위 도메인에서 함께 쓴다.
- 관리 화면의 주소는 환경변수 `CONSOLE_URL` 로 받는다. 로그인 실패, 돌아갈 주소가 없는 로그인과 연결은 이 주소의 화면으로 보낸다. 비우면 전과 같다.
- 연결을 시작하거나 마치는 주소에서 로그인이 끊겨 있으면 로그인 화면으로 보낸다.
- 세션 연장은 쿠키를 다시 주는 `get-session` 에서만 한다. 다른 API 는 연장하지 않는다. 원본 서버와 다른 동작이다.
- 자기 자신의 차단과 삭제, 마지막 admin 의 역할 빼기와 차단과 삭제는 서버도 거절한다.

응답에 싣는 것

- 토큰, 해시, 세션 토큰, 자격증명은 목록과 상세 어디에도 일부라도 싣지 않는다. 본인에게 주는 발급 응답과 본인의 달력 구독 주소만 예외다.
- 화면에서 링크를 숨기는 것과 별개로 응답에서도 뺀다. `user:get` 이 없는 사람에게는 다음을 `null` 로 준다: 요청 기록의 `userEmail` 과 `userAgent`, 날씨 요청 기록의 `userEmail` 과 `ip`, 팔로우의 두 이메일.
- 오류 문장에 든 서버 주소는 가린다. 실패 기록의 주소에 든 토큰도 가린다.
- 메일 첨부는 로그인한 본인만 내려받을 수 있어야 한다. 전환하기 전에 확인한다.
- 비공개로 바꾸거나 지운 파일은 예전 주소로 열리지 않아야 한다.

제한과 캐시

- 로그인한 사용자의 정보와 관리 API 의 응답은 `private, no-store` 다.
- 브라우저가 `Retry-After` 와 남은 횟수 머리글을 읽을 수 있게 한다. 사전 요청이 매번 반복되지 않게 유지 시간을 둔다.
- 외부 서버를 부르는 API(메일 연결 시험, 동기화, 지난 메일 받기, AI 연결)에는 요청 횟수 제한을 둔다. 관리자용 동기화도 같다.
- 키와 토큰은 종류마다 사용자당 20개까지다. 이름 길이는 서버가 확인한다.

## 시험

- 새 API 마다 비로그인, 일반 사용자, editor, operator, admin 의 결과를 시험한다. 여러 역할을 가진 사용자도 넣는다.
- `tools/compare/src/permissions.ts` 와 권한 표는 원본 서버의 경로 목록으로 만들어진다. 원본에 없는 새 API 는 `tools/compare/src/endpoints/<영역>.ts` 의 목록에 경로와 기대하는 역할을 적고, 원본 없이 도는 시험(`bun run api`)이 이 목록으로 확인한다.
- 권한 시험은 관리 경로를 `https://gumyo.net` 출처로 보낸다. 다른 사이트의 출처로 보내면 거절되는 사례도 있다.
- 요청 기록, 날씨 요청 기록, 팔로우는 operator 와 editor 로 불러 개인정보 필드가 `null` 인지 확인한다.
- 본인용 API 는 다른 사용자의 번호로 불러 404 인지 확인한다.
- 응답을 바꾼 API 는 hub 를 쓰는 다른 앱의 연동 시험(`consumers`, `browser`)을 통과해야 한다. 메일 동기화 상태의 객체 모양과 연결 테스트의 `success` 가 특히 중요하다.
- 새 화면은 역할마다 메뉴, 주소로 바로 열기, 버튼을 확인한다. 390px 폭과 두 테마를 함께 본다.

시험 주소

- 관리 화면의 로그인도 시험 호스트에서 확인한다. 호스트 이름은 환경변수 `GUMYO_SITE_URL` 로 넣고 코드와 문서에 적지 않는다. 시험 호스트에서는 로그인 뒤 돌아갈 주소도 이 값으로 만든다.
- 로컬에서는 `docs/utils/local-hub` 의 중계에 `gumyo` 사이트를 더해 쓴다.

## 만드는 순서

1. 공통 틀, 로그인, 정책 화면. 역할마다 메뉴가 맞는지 확인한다.
2. 로그 이벤트(목록, 상세)와 사용자(목록, 상세, 세션). 목록과 레코드 상세의 틀을 여기에서 확정한다.
3. 블로그와 메시지. blog 와 함께 쓰는 조각과 캐시 비우기, 나누어 보기의 틀을 확인한다.
4. 이력서와 달력. 편집 상세의 틀을 확정한다.
5. 파일과 메일. 메일은 계정, 받은 메일, 쓰기, 동기화 기록 순서로 만든다.
6. 연결과 키, Spotify, 날씨, AI, 수집 토큰.
7. 두 현황 화면. 다른 화면의 주소와 필터가 정해진 뒤에 만든다.
8. 4순위 API 를 기다리는 화면: 요청 기록, 사용자의 메일 목록, 팔로우, 예보 캐시.

## hub 화면 코드를 지우는 순서

1. 관리 API 를 더하고 권한 시험을 통과한다. hub 의 화면은 그대로 둔다. API 는 구현했고 영역을 합친 뒤의 전체 시험이 남았다.
2. 새 화면을 운영에 올리고 역할마다 동작을 확인한다.
3. 화면이 아닌 것을 옮긴다. 아래 "먼저 옮길 것" 이다.
4. hub 의 `GET /admin/*`, `GET /manage/*` 를 `gumyo.net` 으로 보내는 302 로 바꾼다. 주소가 바뀐 화면은 아래 표의 새 주소로 바로 보낸다. `GET /policy` 는 308 로 보낸다. POST 주소는 옮기지 않는다.
5. 화면 코드, 화면만 쓰던 함수와 의존성, 화면 시험을 지운다. 이 변경은 되돌릴 수 있게 커밋 하나로 나눈다.
6. 예전 주소로 오는 요청이 없는 것을 확인하고 302 를 지운다. `/policy` 의 308 은 남긴다.

먼저 옮길 것

- 달력 찾기: 루트 주소의 PROPFIND 와 OPTIONS 를 `src/pages/mod.rs` 가 받고 있다. `src/routes/caldav.rs` 의 라우터에 `/` 를 등록하고 `src/routes/mod.rs` 의 재수출을 지운다. 빠뜨리면 주소만 넣어 등록하는 휴대폰 달력이 동작하지 않는다. 옮긴 뒤 `GET /` 는 404 다.
- 그림 파일: `src/pages/files.rs` 의 favicon 과 `/icon/{name}` 을 `src/routes` 로 옮긴다. 외부에서 쓰는지 확인하기 전에는 주소를 유지한다.
- 목록 조회 도구: 조건, 쪽 나누기, 하루 끝 처리는 관리 API 도 쓰므로 `src/listing.rs` 로 옮겼다. 더 옮길 것은 없다.

지울 것

- `src/pages/` 전체(파일 37개, 약 8,600줄)와 `assets/pages.css`. `assets/fonts` 는 이미지 생성이 쓰므로 남긴다.
- `src/lib.rs` 의 `mod pages`, `src/routes/mod.rs` 의 `pages::router()`, `src/state.rs` 의 `Csrf`.
- `src/middleware/security_headers.rs` 의 `PAGE_POLICY`, `PAGE_PREFIXES`, `EMBEDDABLE_PATHS`. `EMBEDDABLE_PREFIXES` 는 Spotify 위젯과 CalDAV 가 쓰므로 남긴다.
- 화면만 쓰던 함수: `src/blog/edit.rs` 의 `Blog::toggle_post` 와 `PostFlag` 와 `PostChanges::toggling`, `src/blog/tool.rs` 전체, `src/mail/sync.rs` 의 `Mail::synchronize_for_owner`. `Storage::delete_quietly` 는 파일과 메일 첨부가 계속 쓰므로 남긴다.
- `src/blog/mod.rs` 의 재수출 가운데 `PostFlag`, `Direction`, `ToolContent`, `ToolRow`. CI 가 쓰지 않는 코드를 오류로 다루므로 하나라도 남으면 실패한다.
- 의존성은 `maud` 하나다. `include_dir`, `takumi`, `hex`, `hmac`, `percent-encoding`, `url`, `strum` 은 다른 곳에서 쓴다.
- `tools/compare/src/cases` 의 `admin-content.ts`, `admin-pages.ts`, `admin-services.ts`, `manage-mail.ts`, `manage-pages.ts`, `pages.ts` 와 `index.ts` 의 등록, `src/page-requests.ts`. 지우기 전에 같은 사례를 새 API 의 시험으로 옮긴다.

새 API 가 이어서 쓰는 함수: `Ai::is_configured`, `Drive::delete_asset_of_anyone`, `ApiTokens::delete`, `Resource::viewing`.

고칠 것

- `tools/compare/src/permissions.ts` 와 `ownership.ts` 의 화면 경로와 화면용 토큰 처리
- `tools/compare/src/routes.ts` 와 `permissions.ts` 의 `LEFT_OUT`. 원본 서버에는 화면 경로가 남아 있으므로 지운 경로를 여기에 넣는다
- `docs/memory/endpoint-permissions.md` 다시 만들기, `docs/PROCESS.md` 의 화면 관련 항목
- `markup.ts` 와 `parse5` 는 Spotify 위젯 페이지를 비교하는 데 쓰는지 확인하고 정한다

남기는 것

- 로그인과 Gmail, Spotify 연결의 시작과 콜백, `/api/auth/*` 전체. 제공자에 등록한 콜백 주소가 바뀌지 않는다
- Spotify 위젯(`src/spotify/widget`)과 `/api/spotify/playing/*`. 외부 사이트에 넣는 것이라 관리 화면이 아니다
- CalDAV, `/.well-known`, `/principals`, `/calendar/dav`, ICS 주소
- 배지와 글 표지 이미지, `public/icon`, 글꼴
- DB 테이블. 쓰지 않는 표의 삭제는 "정할 것" 11 이다

주소가 바뀐 화면

이 표에 없는 화면은 주소가 같다. 필터는 이름이 바뀌었으므로 옮기지 않는다.

| hub 의 예전 주소 | 새 주소 |
| --- | --- |
| `/admin/api/tokens` | `/admin/api-tokens` |
| `/admin/blog/categories` | `/admin/blog/taxonomy` |
| `/admin/blog/tags` | `/admin/blog/taxonomy` |
| `/admin/blog/tools` | `/admin/blog/links` |
| `/admin/blog/tools/{id}/edit` | `/admin/blog/links/[linkId]` |
| `/admin/mail/sync-logs` | `/admin/mail/sync` |
| `/admin/mail/sync-sessions` | `/admin/mail/sync` |
| `/admin/api/logs` | `/admin/logs/requests` |
| `/manage/spotify/accounts` | `/manage/connections/spotify` |
| `/manage/ai/providers` | `/manage/connections/ai` |
| `/manage/tokens` | `/manage/keys?kind=api-token` |
| `/manage/weather/keys` | `/manage/keys?kind=weather` |
| `/manage/spotify/keys` | `/manage/keys?kind=spotify` |
| `/manage/spotify/widget-tokens` | `/manage/keys?kind=widget` |

## 정할 것

답이 없으면 추천안으로 준비하되 운영 데이터와 정책이 바뀌는 것은 확인을 받고 한다. hub API 에서 추천안으로 만든 것은 항목에 적었다.

1. **요청 기록.** 추천은 hub 가 요청 기록을 다시 쌓는 것이다. 현황의 시간별 요청, 사용자 상세의 요청 탭, 요청 기록 화면이 여기에 달려 있다. 추천안으로 만들었다. 쌓지 않기로 하면 실패한 요청만 로그 이벤트로 보고 요청 기록 화면을 뺀다.
2. **API 토큰.** 이 토큰으로 인증하는 기능이 hub 에 아직 없다. 추천은 인증을 만들 때까지 발급을 열지 않고 목록과 폐기만 두는 것이다. 만든다면 만료 확인, 마지막 사용 기록, 쓸 수 있는 API 의 범위를 함께 만든다.
3. **관리자가 다른 사용자의 제목을 볼지.** 메일 제목은 보이지 않고 폴더별 건수로 바꾸는 쪽을 추천한다. 일정과 AI 대화는 지금처럼 제목까지만 보인다.
4. **새 자료가 쌓이지 않는 화면을 뺄지.** 팔로우, 좋아요와 북마크 수, 예보 캐시다. 기본안은 메뉴에 남기고 마지막에 만드는 것이다. U12 의 완료 기준이 모든 hub 경로에 대응하는 화면이기 때문이다. 팔로우와 예보 캐시의 API 는 만들었다. 빼기로 하면 `docs/acknowledge` 에 기록한다.
5. **이력서의 "공개" 와 "사이트에 표시 중" 을 하나로 맞출지.** 두 값은 따로 정해진다. 맞추면 운영 데이터에 따라 사이트가 비어 보일 수 있으므로 표시 중인 이력서의 값을 먼저 확인한다. 정하기 전에는 둘을 따로 보인다.
6. **관리자의 중지와 본인의 끄기를 나눌지.** 대상은 메일 계정과 AI 연결이다. 나누면 관리자가 중지한 것은 관리자만 풀고, 본인 화면에는 그 사실을 알린다. 추천은 구독처럼 관리자가 끈 것을 본인이 켤 수 없게 하는 것이다. 구독에 본인 스위치를 둘지도 함께 정한다. 구독은 관리자만 켜고 끄고, 끊겼다는 사실을 본인 화면에 알리는 것을 추천한다. 구독은 추천안으로 만들었고, 메일 계정과 AI 연결은 전과 같다.
7. **스키마 변경.** 카테고리와 태그의 유일 제약(겹치는 값을 먼저 정리), 관리자가 가린 댓글과 비밀글의 구분, 관리자 작업 기록, 초안의 첨부다. 위젯 토큰에 만료를 넣으려면 이것도 여기에 든다. 운영 DB 를 바꾸므로 사용자 확인을 받는다. 유일 제약, 숨김과 비밀글의 구분, 같은 글을 두 번 만들지 않는 키는 hub 의 코드가 준비됐다. 반영하는 순서는 [hub API 문서](./hub-api.md)의 "스키마 변경" 에 있다. 나머지는 정한 뒤에 만든다.
8. **정책 문서의 내용.** 로그인 제공자와 연결 권한(Gmail, Google Drive, Spotify)이 문서와 맞는지 확인하고 고친다. 본인 탈퇴 기능을 만들지도 함께 정한다.
9. **일정 그룹 색의 형식.** calendar 가 쓰는 아홉 색의 저장값으로 통일한다. 이미 저장된 다른 형식의 값은 수를 센 뒤 가까운 색으로 한 번에 바꾸는 것을 추천한다. 자세한 것은 [일정 문서](./shared/calendar-schedule.md)에 있다.
10. **보관 기간.** 지운 메시지를 완전히 지우는 시점이다. 추천은 30일이다. 30일로 만들었고 확인을 받기 전에는 정기 작업에 등록하지 않는다. 기한은 "되돌리기" 알림에 적는다. 남은 메일 첨부는 자동으로 지우지 않고 화면에서 지운다.
11. **쓰는 곳이 없는 것의 삭제.** `GET /api/blog/admin/users`, `GET /api/blog/admin/posts` 는 이 레포의 앱이 부르지 않는다. 예보용 표 `weather_current`, `weather_ultra`, `weather_short` 는 화면만 읽는다. hub 를 쓰는 다른 앱을 확인하고 사용자 확인을 받은 뒤 지운다.
12. **시간별 막대 그래프.** 직접 만들지 Sharpening 의 `Chart` 에 추가할지 정한다. 추천은 상세 화면 예시와 함께 Sharpening 에 추가하는 것이다.
13. **`/manage` 에 더할 것.** 이름 변경, 로그인 계정 연결과 끊기, 내 세션이다. 이름 변경과 계정 연결은 API 가 있다. 계정 연결을 끊으려면 로그인한 지 하루가 지나지 않아야 하므로 다시 로그인하라는 안내가 필요하다. 내 세션은 `/api/me/sessions` 를 만들어야 한다.
14. **Google 동의 화면의 주소.** 개인정보처리방침 주소가 hub 를 가리키면 `gumyo.net/policy` 로 바꾼다. 루트가 비어 있으므로 홈페이지 주소를 무엇으로 할지 정한다.
15. **기사 수집 상태.** trender 의 출처별 마지막 수신 시각을 admin 현황의 "먼저 처리할 것" 에 넣을지 정한다. 볼 수 있는 역할은 trender 스키마 스펙에서 정한다.

## 이번에 만들지 않는 것

- 다른 사용자로 보기, 사용자 만들기와 삭제: API 는 있지만 hub 화면에도 없던 기능이다. 다른 사용자로 보기는 로그인 쿠키를 모든 사이트가 함께 쓰므로 넣으려면 모든 화면에 표시와 끝내기 버튼이 필요하다.
- 기기 키 관리, 수집 기기 현황과 추이 그래프, AI 사용량 집계, 태그 합치기, 휴지통. 필요해지면 따로 정한다.
- 파일 올리기와 폴더 탐색은 storage, 글 편집은 blog, 달력 격자는 calendar 가 맡는다.

## 확인하지 못한 것

- 운영 hub 의 환경변수 값과 신뢰하는 출처의 설정
- Google 동의 화면에 등록된 홈페이지와 방침 주소
- `/icon/{name}` 을 외부에서 쓰는지
- 운영 DB 의 예전 자료: 팔로우, 규칙에 어긋난 링크, 예전 형식의 이미지 키, 그룹 색의 형식
- 실제 화면의 치수와 동작. 시안과 상세 화면 예시가 승인된 뒤 브라우저에서 잰다

## 완료 기준

- [ ] "대신하는 hub 경로" 168개를 새 화면에서 하나씩 해 보았다. 빼기로 한 것은 결정 기록이 있다
- [ ] hub 에 있던 상세 화면 8개가 주소로 바로 열린다
- [ ] 역할마다 열리지 않아야 할 화면과 API 가 막힌다
- [ ] `https://gumyo.net` 에서 로그인, 실패, 권한 없음, 원래 주소로 돌아가기, 로그아웃이 동작한다
- [ ] Gmail 과 Spotify 연결을 마치면 관리 화면으로 돌아온다
- [ ] 제목 줄, 하단 바, 사이드바 푸터, 나란한 행의 높이를 브라우저에서 재어 차이가 0px 이다
- [ ] 관리 화면에서 바꾼 글, 댓글, 링크, 이력서가 blog 와 resume 에 바로 보인다
- [ ] hub 를 쓰는 다른 앱의 연동 시험이 통과한다
- [ ] hub 의 화면 코드를 지운 뒤에도 휴대폰 달력의 새 등록, 배지, 위젯이 동작한다
- [ ] `gumyo.net/` 은 404 다
