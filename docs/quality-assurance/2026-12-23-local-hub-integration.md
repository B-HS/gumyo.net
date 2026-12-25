# 로컬 hub 연동 점검 결과

기록일: 2026-12-23. 대상: gumyo.net `b5906ac`, b-hub `rust-migration`.

## 방법

[local-hub](../utils/local-hub/README.md) 로 Rust hub 와 blog, calendar, storage, resume 를 띄우고 Chrome 으로 직접 조작했다. 앱마다 비로그인, 일반 사용자, 관리자로 읽기, 쓰기, 수정, 삭제를 해 보고 DB 행과 저장한 파일까지 확인했다. 찾은 문제는 다른 검토자가 처음부터 다시 재현했다.

## 결과

- 네 앱의 기본 동작은 모두 hub 와 맞물린다. 로그인, 권한 거절, 사용자끼리의 데이터 분리, 업로드와 내려받기의 내용 일치를 확인했다.
- 문제는 67건이고 앱 47건, hub 20건이다. 전부 재현됐다.
- 이 네 앱에서는 모노레포로 옮기거나 디자인을 바꾸면서 새로 생긴 것으로 판정된 문제가 없다. 앱 코드는 이번에 고치지 않았다.
- 정도는 세 단계다. **막음** 은 전환 전에 반드시 고칠 것, **큼** 은 데이터가 잘못되거나 기능이 동작하지 않는 것, **작음** 은 그 밖의 것이다.

앱 문제의 위치는 `apps/<앱>`, hub 문제의 위치는 b-hub 레포 기준이다.

## 먼저 고칠 것

- [x] hub-01 hub 가 MySQL 에 접속하지 못할 수 있다. 전환을 막는 문제다. 2026-12-23 해결. [bug 기록](../bug/2026-12-23-hub-mysql-auth.md)
- [x] calendar-07 반복 일정의 종료 시각이 CalDAV 로 오갈 때마다 밀린다. 2026-12-23 b-hub 에서 해결
- [x] resume-03 인쇄하면 언어 버튼이 이력서 위에 찍힌다. 제출용 문서라서 영향이 크고 고치는 일은 간단하다. 단일 앱에서 해결
- [x] resume-01 저장한 내용이 사라진다. 단일 앱에서 해결
- [x] calendar-02 앞선 일정이 사라진다. 단일 앱에서 해결
- [x] storage-01, storage-03 내려받기와 끌어 옮기기가 의도와 다르게 동작한다. 단일 앱에서 해결
- [x] storage-20 없는 기능인 엔드투엔드 암호화를 소개한다. 단일 앱에서 해결

## blog

| 번호 | 정도 | 문제 | 위치 | 고치는 방법 |
| --- | --- | --- | --- | --- |
| blog-01 | 큼 | hub 의 검색 한도(429)를 처리하지 않아 검색 화면이 오류 화면으로 바뀐다 | `lib/api/server-fetch.ts`, `widgets/article-list/load-article-list.ts` | 429 를 구분해 목록을 유지하고 잠시 뒤에 다시 시도하라고 안내한다. 한도를 방문자별로 세게 하는 방법은 hub 와 함께 정한다 |
| blog-03 | 작음 | 숨긴 글을 "주소를 아는 사람만 열 수 있습니다" 라고 안내하지만 관리자만 열 수 있다 | `widgets/post-detail/post-status-alert.tsx` | 문구를 실제 동작에 맞춘다 |
| blog-05 | 작음 | 초안을 처음 발행해도 "포스트가 수정되었습니다" 라고 알린다 | `features/editor/use-editor-controller.ts` | 이전 상태가 발행이 아니었으면 발행 문구를 쓴다 |
| blog-06 | 작음 | 편집기에서 올린 그림이 윗줄 글과 한 문단이 된다 | `features/editor/create-block-insertion.ts` | 그림 앞뒤에 빈 줄을 넣는다 |
| blog-07 | 작음 | 사이트 og 그림에서 16자가 넘는 GitHub 주소가 잘린다. 문서에 나오는 실제 주소는 15자라 잘리지 않는다 | `features/og/og-fact.tsx` | 글자 크기를 줄이거나 말줄임을 쓴다 |

## calendar

| 번호 | 정도 | 문제 | 위치 | 고치는 방법 |
| --- | --- | --- | --- | --- |
| calendar-01 | 큼 | 일정이 든 그룹은 삭제되지 않는데 삭제됐다고 알린다 | `entities/calendar/api.ts` 의 두 삭제 액션 | 응답의 `success` 를 확인한다. 확인 창 문구도 hub 의 규칙에 맞춘다 |
| calendar-02 | 큼 | 반복 일정의 한 회차를 고치거나 옮기면 앞선 회차가 사라진다 | `features/calendar/calendar-event-edit-popover.tsx`, `features/calendar/calendar-grid.tsx`, `entities/calendar/types.ts` | 바뀐 항목만 보낸다. 반복 규칙을 화면까지 전달하고 전체에 적용된다는 확인을 받는다 |
| calendar-03 | 큼 | 같은 주에 여러 번 있는 반복 일정의 막대가 다른 달에 남고 중복된다 | `features/calendar/calendar-grid.tsx` | React key 에 회차 날짜를 넣는다. `calendar-day-drawer.tsx` 도 확인한다 |
| calendar-04 | 큼 | 설명과 장소를 비워 저장해도 지워지지 않는다 | `features/calendar/calendar-event-edit-popover.tsx` | 빈 문자열을 그대로 보낸다 |
| calendar-05 | 큼 | AI 가 일정을 하나도 받지 못한 채 답한다. 25개월을 조회하는데 hub 의 상한은 366일이다 | `shared/constant/ai.ts`, `widgets/ai-chat/ai-chat-widget.tsx` | 조회 범위를 366일 안으로 줄이거나 나눠 조회한다. 실패하면 알린다 |
| calendar-06 | 큼 | "오늘" 을 UTC 로 정해 한국에서는 0시부터 9시까지 어제가 오늘로 나온다 | `app/(app)/calendar/page.tsx` | 사용자의 시간대로 계산한다 |
| calendar-09 | 작음 | 숨긴 그룹이 새 일정의 기본 그룹이 된다 | `features/calendar/calendar-event-form.tsx` | 보이는 그룹을 고르고 "그룹 없음" 을 추가한다 |
| calendar-10 | 작음 | 만든 일정의 시간과 종일 여부를 바꿀 수 없다. 이전부터 없던 기능이다 | `features/calendar/calendar-event-edit-popover.tsx` | 범위를 사용자와 정한다 |
| calendar-11 | 작음 | "더보기" 목록에 숨긴 그룹의 일정이 나오고 항목을 열 수 없다 | `features/calendar/calendar-day-drawer.tsx` | 숨긴 그룹을 거르고 항목을 버튼으로 바꾼다 |
| calendar-12 | 작음 | 일정에 고른 색이 달력에 나타나지 않는다 | `features/calendar/calendar-event.tsx` | 일정 색을 먼저 쓰거나 색 선택란을 없앤다 |
| calendar-13 | 작음 | 같은 날의 일정이 시간순으로 놓이지 않는다 | `shared/lib/calendar-utils.ts` | 날짜와 기간이 같으면 시작 시간으로 정렬한다 |
| calendar-14 | 작음 | 로그아웃 버튼이 없다 | `widgets/calendar/calendar-widget.tsx` | 계정 표시와 로그아웃을 추가한다 |
| calendar-15 | 작음 | 모델 목록이 비어 있으면 질문이 안내 없이 사라진다 | `widgets/ai-chat/ai-chat-widget.tsx` | 보내기를 막고 모델 목록을 갱신하라고 안내한다 |
| calendar-16 | 작음 | 로그인이 거절되거나 세션이 끊겨도 알맞은 안내가 없다 | `widgets/login/login-widget.tsx`, `proxy.ts` | 결과의 오류를 확인하고 다시 로그인하도록 안내한다 |
| calendar-17 | 작음 | 세 언어를 지원한다고 소개하지만 언어를 바꿀 수 없다 | `shared/constant/marketing.ts` | 기능을 만들 때까지 소개에서 뺀다 |

## storage

| 번호 | 정도 | 문제 | 위치 | 고치는 방법 |
| --- | --- | --- | --- | --- |
| storage-01 | 큼 | 텍스트와 이미지의 "다운로드" 가 저장되지 않고 화면을 바꾸며, 진행 중인 업로드가 끊긴다 | `entities/drive/download.ts`, b-hub `src/storage.rs` | hub 가 파일 이름이 든 내려받기 전용 서명 주소를 준다. 앱과 hub 를 함께 고친다 |
| storage-02 | 큼 | 브라우저가 종류를 모르는 파일(`.hwp`, `.log`, `.toml` 등)을 올릴 수 없다 | `entities/drive/upload.ts` | 종류가 비었으면 `application/octet-stream` 으로 보낸다 |
| storage-03 | 큼 | 끌어 옮기면 가리킨 폴더가 아니라 그 위의 폴더로 들어간다 | `widgets/storage/storage-layout.tsx` | `collisionDetection` 에 `pointerWithin` 을 지정한다 |
| storage-04 | 큼 | 폴더 안의 항목을 홈으로 옮길 방법이 없다 | `features/storage/file-tree/` | 홈 버튼과 경로에 놓을 수 있게 하고 메뉴에 "이동" 을 추가한다 |
| storage-05 | 작음 | 실패 이유 대신 "오류가 발생했습니다" 만 나온다 | `shared/api/fetch.ts`, `entities/drive/error.ts` | 서버 액션이 오류를 던지지 않고 결과로 돌려준다. 세션이 없으면 로그인 화면으로 보낸다 |
| storage-06 | 작음 | 세션이 끝난 뒤 이름 저장이 실패해도 성공이라고 알린다 | `features/mypage/profile-card.tsx` | `updateUser` 가 돌려준 `error` 를 확인한다 |
| storage-07 | 작음 | 비로그인으로 `/mypage` 를 열면 빈 화면이 나온다 | `app/(main)/mypage/page.tsx` | 세션이 없으면 `/login` 으로 보낸다 |
| storage-08 | 작음 | 로그아웃한 뒤 뒤로 가기를 누르면 이전 목록이 보인다 | `shared/provider/auth-provider.tsx` | 로그아웃할 때 페이지를 새로 열거나 조회 캐시를 비운다 |
| storage-11 | 작음 | 열어 둔 폴더를 트리에서 지워도 그 화면에 머문다 | `widgets/storage/storage-layout.tsx` | 상위 폴더나 홈으로 옮긴다 |
| storage-12 | 작음 | 다른 폴더의 파일을 트리에서 고르면 상단의 삭제와 이름 변경이 동작하지 않는다 | `features/storage/action-bar.tsx` | 고른 항목 자체를 함께 보관한다 |
| storage-13 | 작음 | 이름을 바꿔도 열린 상세 정보에 옛 이름이 남는다 | `features/storage/rename-dialog.tsx` | 상세 정보도 함께 갱신한다 |
| storage-14 | 작음 | 이름 변경에서 공백만 넣고 Enter 를 누르면 이름이 "file" 이 된다 | `features/storage/rename-form.tsx` | Enter 에도 같은 검사를 적용한다 |
| storage-15 | 작음 | 마지막 쪽의 파일을 모두 지우면 빈 폴더라고 나온다 | `widgets/storage/storage-layout.tsx` | 전체 쪽수보다 크면 마지막 쪽으로 옮긴다 |
| storage-16 | 작음 | 가져올 수 없는 파일을 내려받으면 JSON 오류 화면으로 바뀐다 | `entities/drive/download.ts` | 현재 화면을 유지한 채 받는다. storage-01 과 함께 고친다 |
| storage-18 | 작음 | 폴더를 지울 때 안의 파일도 지워진다는 안내가 없다 | `features/storage/delete-confirm-dialog.tsx` | 폴더용 문구를 세 언어로 추가한다 |
| storage-19 | 작음 | "문서" 필터에 txt, md, csv 가 나오지 않는다 | `features/storage/view-toggle.tsx` | `text/` 필터를 추가한다 |
| storage-20 | 작음 | 없는 기능인 파일 검색과 엔드투엔드 암호화를 소개한다 | `shared/i18n/` 의 세 언어 | 사실에 맞게 고친다 |
| storage-21 | 작음 | 서버에서 미리 받은 목록이 쓰이지 않아 다시 요청한다 | `features/storage/storage-content.tsx` | 화면이 쓰는 조건으로 미리 받는다 |
| storage-22 | 작음 | 새로고침하면 열어 둔 폴더 대신 홈이 나온다 | `shared/store/storage-store.ts` | 현재 폴더를 주소에 넣는다 |

## resume

| 번호 | 정도 | 문제 | 위치 | 고치는 방법 |
| --- | --- | --- | --- | --- |
| resume-01 | 큼 | 저장하고 약 1분 안에 새로고침해 다시 편집하면 앞서 저장한 내용이 이전 값으로 덮인다 | `widgets/resume.tsx`, `entities/web-resume/` | 편집을 시작할 때 최신 값을 다시 받는다 |
| resume-02 | 큼 | 고친 뒤 서버가 만든 HTML 본문이 이전 내용으로 남고 hydration 오류가 난다 | `app/tanstack-query-provider.tsx` | `QueryClient` 를 컴포넌트 안에서 만든다 |
| resume-03 | 큼 | 인쇄하면 언어 버튼과 편집 버튼이 쪽마다 찍힌다 | `widgets/layout/go-to-top.tsx`, `widgets/resume-edit-controls.tsx` | 고정 위치 요소에 `print:hidden` 을 준다 |
| resume-04 | 작음 | 편집 중 언어를 바꾸면 저장하지 않은 내용이 사라진다 | `widgets/resume.tsx` | 이동하기 전에 확인받는다 |
| resume-05 | 작음 | 회사 이름을 고친 직후의 Tab 과 첫 클릭이 무시된다 | `features/resume/work-experience.tsx` | 편집 중인 값을 React key 에 쓰지 않는다 |
| resume-06 | 작음 | 저장 직후 잠깐 이전 값이 보인다 | `entities/web-resume/web-resume.query.ts` | `onSuccess` 에서 다시 받기를 기다린다 |
| resume-07 | 작음 | 390px 폭에서 기술이 6개쯤 되면 화면 밖으로 넘친다 | `features/common/section-badge.tsx` | 줄바꿈을 허용한다. 인쇄 배치가 그대로인지 확인한다 |
| resume-08 | 작음 | 404 화면에 `html` 과 `body` 가 없다 | `app/layout.tsx` | `global-not-found.tsx` 를 추가한다 |

## hub

| 번호 | 정도 | 문제 | 위치 | 고치는 방법 |
| --- | --- | --- | --- | --- |
| hub-01 | 막음 | DB 계정의 인증 캐시가 비어 있으면 MySQL 에 접속하지 못한다 | `Cargo.toml` | sqlx 에 TLS 기능이나 `mysql-rsa` 를 켠다. [bug 기록](../bug/2026-12-23-hub-mysql-auth.md) |
| calendar-07 | 큼 | 종료일이 있는 반복 일정이 CalDAV 로 오갈 때마다 종료 시각이 9시간씩 늘어난다 | `src/calendar/recurrence.rs`, `src/calendar/ics.rs` | 내보낼 때 `UNTIL` 을 UTC 로 되돌린다. `EXDATE` 에는 시간대를 붙인다 |
| blog-02 | 작음 | 로그를 지워도 붙인 그림이 남고 블로그 화면에서 지울 수 없다 | `src/routes/blog/images.rs` | 다른 곳에서 쓰지 않는 그림을 함께 지운다 |
| blog-04 | 작음 | 관리자가 댓글을 비밀로 바꾸면 "수정됨" 이 붙는다 | `src/routes/blog/admin.rs` | 본문이 바뀔 때만 수정 시각을 갱신한다 |
| storage-09 | 작음 | 이름에 `#` 이 든 파일을 공개하면 내려받을 수 없다 | `src/storage.rs` 의 `public_url` | 경로의 각 부분을 퍼센트 인코딩한다 |
| storage-10 | 작음 | 끊긴 업로드가 사용량에 계속 들어간다 | `src/drive/asset.rs`, `src/drive/upload.rs` | 오래된 미완료 행을 합계에서 빼고 정기 작업으로 지운다 |
| storage-17 | 작음 | 파일을 보기만 해도 수정일이 바뀐다 | `src/drive/asset.rs` 의 `record_access` | 갱신 항목에서 `updated_at` 을 뺀다 |
| resume-09 | 작음 | 이력서 JSON 입력란이 한 줄 높이로 보인다 | `assets/pages.css` | `textarea.input` 의 높이를 자동으로 둔다 |
| hub-02 | 작음 | 사용자 상세의 역할 저장 버튼이 옆 카드에 일부 가려진다. Rust 화면에서 새로 생겼다 | `src/pages/admin/identity.rs`, `assets/pages.css` | `.form-inline` 에 줄바꿈을 허용한다 |
| hub-03 | 작음 | 휴대폰 폭에서 메뉴가 사라진다 | `assets/pages.css`, `src/pages/page.rs` | 접히는 메뉴를 둔다 |
| hub-04 | 작음 | 휴대폰 폭에서 한 줄 양식이 화면 밖으로 넘친다 | `assets/pages.css` | hub-02 와 함께 고친다 |
| hub-05 | 작음 | `/manage` 의 일정 양식이 종료가 시작보다 빠른 일정을 저장한다 | `src/pages/manage/calendar.rs` | API 와 같은 검사를 적용한다 |
| hub-06 | 작음 | 도구 양식의 slug 패턴이 잘못된 정규식이다 | `src/pages/admin/tools.rs` | 끝의 하이픈을 이스케이프한다 |
| hub-07 | 작음 | 로그인에 실패하면 이유 없이 홈으로 간다 | `src/pages/login.rs` | 로그인 화면으로 돌려보내고 정해 둔 문구를 보여 준다 |
| hub-08 | 작음 | 세션이 끝난 뒤 버튼을 누르면 로그인한 다음 405 화면이 나온다 | `src/pages/page.rs` | GET 이 아닌 요청은 이전 화면으로 돌려보낸다 |
| hub-09 | 작음 | 검증 오류의 이유를 알려 주지 않고 이력서 양식의 입력이 사라진다 | `src/pages/manage/resumes.rs`, `src/pages/page.rs` | 항목별 문구를 두고 입력한 값으로 양식을 다시 그린다 |
| hub-10 | 작음 | 태그와 카테고리 추가 화면이 중복과 길이를 확인하지 않는다 | `src/pages/admin/blog.rs` | API 와 같은 길이 검사를 적용한다. 중복 처리는 정책을 정한다 |
| hub-11 | 작음 | 용량 칸을 비우고 저장하면 용량이 0 이 된다 | `src/pages/admin/identity.rs` | 빈 값과 음수를 거절한다 |
| hub-12 | 작음 | 관리 화면에 로그아웃 버튼이 없다 | `src/pages/page.rs` | 상단 막대에 추가한다 |
| hub-13 | 작음 | 상세 화면에서 테마를 바꾸면 목록으로 이동한다 | `src/pages/page.rs` | 돌아갈 주소에 현재 주소를 쓴다 |

## 확인하지 못한 것

- 운영 빌드와 실제 도메인의 동작. 개발 서버에서만 확인했고 resume 만 운영 빌드로도 봤다. 쿠키를 하위 도메인끼리 나누는 동작은 [배포 전환](../PROCESS.md) 때 확인한다.
- 실제 외부 서비스: Google Drive, 메일, Spotify, 날씨, AI 제공자, Google 로그인 버튼(storage)
- Safari, Firefox, 실제 휴대폰, 실제 프린터
- blog: 예약 시각이 지난 글의 자동 공개, 10MB 를 넘는 그림, 편집 중 로그인이 풀린 경우
- storage: 100MB 를 넘는 파일, 용량 한도 초과, 운영체제에서 파일을 끌어 놓는 업로드
- calendar: Apple 캘린더 등 실제 프로그램과의 동기화, 구독 토큰 재발급(앱에 버튼이 없다)
- hub: 메일 연결과 발송, 정기 작업, 관리자가 자신을 차단하거나 자기 역할을 빼는 경우
