# memo

## 대상 파일

- `src/app/sites/memo/`, `src/widgets/memo/`, `src/features/memo/`, `src/entities/memo/`, `src/shared/memo/`
- `src/shared/proxy/site-proxy-config.ts` 의 `memo`

## 리포트

계정마다 쓰는 메모장이다. 폴더와 메모의 나무를 기기에 두고 hub 와 맞춘다. 화면은 기기에 있는 것만 읽으므로, 연결이 끊겨도 열리고 고칠 수 있다. 본문은 Yjs 문서이고 두 곳에서 함께 고쳐도 둘 다 남는다. 앱에는 DB 가 없다.

2026-12-29 의 화면이다. 자료는 지어낸 것이다.

![메모를 연 화면](../images/2026-12-29-memo-desktop.jpg)

![블록 넣기 메뉴와 접은 머리말](../images/2026-12-29-memo-editor.jpg)

![찾기](../images/2026-12-29-memo-search.jpg)

![본문의 태그 메뉴와 태그로 고른 목록](../images/2026-12-29-memo-tags.jpg)

![스마트 폴더의 조건](../images/2026-12-29-memo-smart.jpg)

![정렬 메뉴와 설정](../images/2026-12-29-memo-sort.jpg)

![본문의 사진과 북마크](../images/2026-12-29-memo-picture.jpg)

![본문의 손그림, 파일, 소리](../images/2026-12-29-memo-files.jpg)

![그리는 화면](../images/2026-12-29-memo-drawing.jpg)

![펜, 도형, 글 상자와 골라 옮기기](../images/2026-12-30-memo-draw-tools.jpg)

![사진에 그리기](../images/2026-12-30-memo-draw-photo.jpg)

![사진 자르기와 돌리기](../images/2026-12-30-memo-draw-crop.jpg)

![본문에 펼친 PDF](../images/2026-12-30-memo-pdf-view.jpg)

![PDF 의 쪽 정리하기](../images/2026-12-30-memo-pdf-pages.jpg)

![첨부 모아 보기](../images/2026-12-29-memo-files-list.jpg)

![사진의 메뉴](../images/2026-12-29-memo-picture-menu.jpg)

![올리지 못한 파일](../images/2026-12-29-memo-file-refused.jpg)

![휴대전화의 사진과 첨부 모아 보기](../images/2026-12-29-memo-files-phone.jpg)

![줄 끝의 계산](../images/2026-12-29-memo-calculation.jpg)

![다른 앱이 나눈 주소로 연 빠른 메모](../images/2026-12-29-memo-quick-note.jpg)

![휴대전화의 계산과 빠른 메모](../images/2026-12-29-memo-calculation-phone.jpg)

![배포한 메모의 배포 창](../images/2026-12-29-memo-publish.jpg)

![배포 창에서 더 정하기](../images/2026-12-29-memo-publish-more.jpg)

![배포한 메모의 목록](../images/2026-12-29-memo-publications.jpg)

![배포한 메모를 보는 사람의 화면](../images/2026-12-29-memo-public.jpg)

![휴대전화의 배포한 화면과 배포 창](../images/2026-12-29-memo-public-phone.jpg)

![웹훅과 보낸 기록](../images/2026-12-29-memo-webhook.jpg)

![새 웹훅](../images/2026-12-29-memo-webhook-new.jpg)

![한 번만 보이는 서명 비밀](../images/2026-12-29-memo-webhook-secret.jpg)

![받지 못하는 웹훅](../images/2026-12-29-memo-webhook-failing.jpg)

![휴대전화의 웹훅](../images/2026-12-29-memo-webhook-phone.jpg)

![질문하기](../images/2026-12-29-memo-ask.jpg)

![메모 옆의 질문하기](../images/2026-12-29-memo-ask-side.jpg)

![답을 쓰는 중](../images/2026-12-29-memo-ask-running.jpg)

![AI 고르기](../images/2026-12-29-memo-ask-setup.jpg)

![휴대전화의 질문하기](../images/2026-12-29-memo-ask-phone.jpg)

![편집 이력에서 고른 시점](../images/2026-12-29-memo-history.jpg)

![바뀐 것만 본 시점](../images/2026-12-29-memo-history-changes.jpg)

![메모의 메뉴](../images/2026-12-29-memo-page-menu.jpg)

![휴지통 비우기와 보관](../images/2026-12-29-memo-archive-trash.jpg)

![휴대전화의 편집 이력](../images/2026-12-29-memo-history-phone.jpg)

![휴대전화의 태그 목록과 찾기](../images/2026-12-29-memo-search-phone.jpg)

![휴대전화의 스마트 폴더와 정렬](../images/2026-12-29-memo-smart-phone.jpg)

![휴대전화의 폴더, 목록, 메모](../images/2026-12-29-memo-phone.jpg)

![휴대전화의 본문과 글을 쓸 때의 도구 막대](../images/2026-12-29-memo-editor-phone.jpg)

![데이터베이스의 표](../images/2026-12-29-memo-database.jpg)

![표 옆에 연 행](../images/2026-12-29-memo-database-row.jpg)

![여러 칸 고르기](../images/2026-12-29-memo-database-range.jpg)

![속성 고치기](../images/2026-12-29-memo-database-property.jpg)

![휴대전화의 표와 행](../images/2026-12-29-memo-database-phone.jpg)

![보드](../images/2026-12-29-memo-view-board.jpg)

![거르기와 조건 색](../images/2026-12-29-memo-view-filter.jpg)

![묶은 표](../images/2026-12-29-memo-view-group.jpg)

![열 아래의 계산](../images/2026-12-29-memo-view-table.jpg)

![리스트](../images/2026-12-29-memo-view-list.jpg)

![갤러리](../images/2026-12-29-memo-view-gallery.jpg)

![모양 바꾸기](../images/2026-12-29-memo-view-layout.jpg)

![휴대전화의 보드](../images/2026-12-29-memo-view-phone.jpg)

![캘린더](../images/2026-12-29-memo-view-calendar.jpg)

![타임라인](../images/2026-12-29-memo-view-timeline.jpg)

![묶은 타임라인](../images/2026-12-29-memo-view-timeline-group.jpg)

![타임라인의 모양](../images/2026-12-29-memo-view-timeline-layout.jpg)

![휴대전화의 캘린더와 타임라인](../images/2026-12-29-memo-view-dates-phone.jpg)

![관계와 롤업, 수식이 있는 표](../images/2026-12-29-memo-relation-table.jpg)

![이어질 행 고르기](../images/2026-12-29-memo-relation-picker.jpg)

![관계 만들기](../images/2026-12-29-memo-relation-new.jpg)

![롤업 만들기](../images/2026-12-29-memo-relation-rollup.jpg)

![수식 쓰기](../images/2026-12-29-memo-relation-formula.jpg)

![이어진 행이 있는 페이지](../images/2026-12-29-memo-relation-row.jpg)

![휴대전화의 이어진 행](../images/2026-12-29-memo-relation-phone.jpg)

![메모 안의 데이터베이스](../images/2026-12-29-memo-embedded.jpg)

![메모 안의 보드](../images/2026-12-29-memo-embedded-board-dark.jpg)

![데이터베이스 넣기](../images/2026-12-29-memo-embedded-insert.jpg)

![표를 데이터베이스로 바꾸기](../images/2026-12-29-memo-embedded-convert.jpg)

![휴대전화, 메모 안의 데이터베이스](../images/2026-12-29-memo-embedded-phone.jpg)

![본문의 날짜와 리마인더](../images/2026-12-29-memo-reminder-body.jpg)

![데이터베이스의 날짜와 리마인더](../images/2026-12-29-memo-reminder-cell.jpg)

![저절로 행을 만드는 템플릿](../images/2026-12-29-memo-template-rules.jpg)

![저절로 행 만들기](../images/2026-12-29-memo-template-repeat.jpg)

![가져오기](../images/2026-12-29-memo-import.jpg)

![고른 파일](../images/2026-12-29-memo-import-pick.jpg)

![가져오는 중](../images/2026-12-29-memo-import-send.jpg)

![가져온 뒤, 빠진 것](../images/2026-12-29-memo-import-done.jpg)

![어두운 화면, 가져온 뒤](../images/2026-12-29-memo-import-done-dark.jpg)

![휴대전화의 가져오기](../images/2026-12-29-memo-import-phone.jpg)

![내보내기](../images/2026-12-29-memo-export.jpg)

![공유, 함께 보는 사람](../images/2026-12-29-memo-share.jpg)

![공유, 만든 초대 링크](../images/2026-12-29-memo-share-link.jpg)

![공유, 웹에 배포](../images/2026-12-29-memo-share-web.jpg)

![함께 보는 메모와 받은 초대](../images/2026-12-29-memo-shared.jpg)

![보기만 할 수 있는 메모](../images/2026-12-29-memo-shared-read.jpg)

![휴대전화의 공유](../images/2026-12-29-memo-share-phone.jpg)

![어두운 화면, 공유](../images/2026-12-29-memo-share-dark.jpg)

![댓글과 수정 제안](../images/2026-12-29-memo-comments.jpg)

![고른 글에 댓글 달기](../images/2026-12-29-memo-comment-new.jpg)

![고치기 제안](../images/2026-12-29-memo-comment-suggest.jpg)

![휴대전화의 댓글](../images/2026-12-29-memo-comments-phone.jpg)

![어두운 화면, 댓글](../images/2026-12-29-memo-comments-dark.jpg)

![표 옆에 연 행의 댓글, 속성의 댓글과 첨부](../images/2026-12-30-memo-row-comments.jpg)

![목록의 안 읽은 점](../images/2026-12-30-memo-news.jpg)

![이 메모의 알림](../images/2026-12-30-memo-notify.jpg)

![사람마다 색으로 본 시점](../images/2026-12-30-memo-authors.jpg)

![아래에 새 글을 넣자는 제안](../images/2026-12-30-memo-suggest-insert.jpg)

![함께 보는 사람의 커서](../images/2026-12-29-memo-peers.jpg)

![휴대전화의 커서](../images/2026-12-29-memo-peers-phone.jpg)

![어두운 화면, 커서](../images/2026-12-29-memo-peers-dark.jpg)

![사람 고르기](../images/2026-12-29-memo-people.jpg)

![사람으로 나눈 보드](../images/2026-12-29-memo-people-board.jpg)

![데이터베이스의 자동화 목록](../images/2026-12-29-memo-automations.jpg)

![자동화를 만드는 창](../images/2026-12-29-memo-automation-form.jpg)

![휴대전화에서 만드는 창](../images/2026-12-29-memo-automation-phone.jpg)

![표의 버튼 속성](../images/2026-12-29-memo-button-table.jpg)

![본문의 버튼](../images/2026-12-29-memo-button-body.jpg)

![어두운 화면, 새 버튼](../images/2026-12-29-memo-button-new.jpg)

![세로 막대 차트](../images/2026-12-29-memo-chart-column.jpg)

![꺾은선 차트](../images/2026-12-29-memo-chart-line.jpg)

![도넛 차트](../images/2026-12-29-memo-chart-donut.jpg)

![가로 막대 차트](../images/2026-12-29-memo-chart-bar.jpg)

![표로 본 차트](../images/2026-12-29-memo-chart-table.jpg)

![차트의 모양을 정하는 창](../images/2026-12-29-memo-chart-style.jpg)

![휴대전화의 차트](../images/2026-12-29-memo-chart-phone.jpg)

![대시보드](../images/2026-12-29-memo-dashboard.jpg)

![함께 쓰는 조건, 어두운 화면](../images/2026-12-29-memo-dashboard-filter.jpg)

![칸에 보일 것 고르기](../images/2026-12-29-memo-dashboard-edit.jpg)

![칸 더하기](../images/2026-12-29-memo-dashboard-add.jpg)

![휴대전화의 대시보드](../images/2026-12-29-memo-dashboard-phone.jpg)

![양식 만들기](../images/2026-12-29-memo-form.jpg)

![닫힌 양식, 어두운 화면](../images/2026-12-29-memo-form-closed.jpg)

![양식에 답하는 화면](../images/2026-12-29-memo-form-answer.jpg)

![휴대전화에서 빠진 답을 알릴 때](../images/2026-12-29-memo-form-answer-phone.jpg)

![휴대전화에서 양식 만들기](../images/2026-12-29-memo-form-phone.jpg)

![지도. 지도 그림은 자리만 보인 것이다](../images/2026-12-29-memo-map.jpg)

![어두운 화면의 지도](../images/2026-12-29-memo-map-dark.jpg)

![장소 적기](../images/2026-12-29-memo-map-place.jpg)

![휴대전화의 지도](../images/2026-12-29-memo-map-phone.jpg)

![이름으로 장소 찾기. 찾은 곳은 만든 것이다](../images/2026-12-31-memo-place-search.jpg)

![찾아서 고른 장소. 찾은 곳은 만든 것이고 지도 그림은 비워 두었다](../images/2026-12-31-memo-found-place.jpg)

![Apple 지도의 핀과, 지도를 쓸 수 없을 때. 지도 그림은 비워 두었다](../images/2026-12-31-memo-apple-map.jpg)

![피드](../images/2026-12-29-memo-feed.jpg)

![휴대전화의 피드](../images/2026-12-29-memo-feed-phone.jpg)

![캘린더와 메모의 날짜](../images/2026-12-29-memo-calendar.jpg)

![어두운 화면의 캘린더](../images/2026-12-29-memo-calendar-dark.jpg)

![일정과 이은 메모](../images/2026-12-29-memo-calendar-event.jpg)

![일정 고치기](../images/2026-12-29-memo-calendar-form.jpg)

![메모에 이은 일정](../images/2026-12-29-memo-calendar-memo.jpg)

![캘린더를 쓴 적이 없는 계정](../images/2026-12-29-memo-calendar-ask.jpg)

![메모에 일정 잇기](../images/2026-12-29-memo-calendar-connect.jpg)

![휴대전화의 캘린더](../images/2026-12-29-memo-calendar-phone.jpg)

![휴대전화의 일정](../images/2026-12-29-memo-calendar-event-phone.jpg)

![메모의 제목 아래에 이은 것](../images/2026-12-29-memo-links.jpg)

![어두운 화면의 이은 것](../images/2026-12-29-memo-links-dark.jpg)

![휴대전화의 이은 것](../images/2026-12-29-memo-links-phone.jpg)

![메일 잇기](../images/2026-12-29-memo-links-mail.jpg)

![저장소의 파일 잇기](../images/2026-12-29-memo-links-files.jpg)

![블로그 초안으로 보내기](../images/2026-12-30-memo-blog-draft.jpg)

![메일을 메모로 보내기](../images/2026-12-29-memo-links-clip-mail.jpg)

![기사를 메모로 보내기](../images/2026-12-29-memo-links-clip-article.jpg)

![확인 속성](../images/2026-12-30-memo-verification.jpg)

![속성의 기본값](../images/2026-12-30-memo-property-default.jpg)

![표를 다른 데이터베이스로 옮기기](../images/2026-12-30-memo-source-move.jpg)

![보드의 가로 묶음](../images/2026-12-30-memo-board-lanes.jpg)

![밝은 화면의 가로 묶음](../images/2026-12-30-memo-board-lanes-light.jpg)

![표지가 있는 갤러리와 카드의 버튼](../images/2026-12-30-memo-card-cover.jpg)

![열의 줄바꿈과 행 옮기기](../images/2026-12-30-memo-table-wrap.jpg)

![휴대전화의 리스트에서 누르는 버튼](../images/2026-12-30-memo-list-button-phone.jpg)

![옆에서 열기](../images/2026-12-30-memo-open-beside.jpg)

![가운데로 열기](../images/2026-12-30-memo-open-middle.jpg)

![홈](../images/2026-12-30-memo-home.jpg)

![휴대전화의 홈](../images/2026-12-30-memo-home-phone.jpg)

![라이브러리](../images/2026-12-30-memo-library-dark.jpg)

![바로 가기 탭과 템플릿 목록](../images/2026-12-30-memo-nav-shortcuts.jpg)

![같은 폴더의 메모](../images/2026-12-30-memo-siblings.jpg)

![메모 확인](../images/2026-12-30-memo-page-check.jpg)

![줄의 메뉴](../images/2026-12-30-memo-row-menu.jpg)

![설정 페이지](../images/2026-12-30-memo-settings-page.jpg)

![어두운 화면, 글쓰기 설정](../images/2026-12-30-memo-settings-writing.jpg)

![AI 설정](../images/2026-12-30-memo-settings-ai.jpg)

![알림 설정](../images/2026-12-30-memo-settings-notifications.jpg)

![이 기기에 둘 메모](../images/2026-12-30-memo-settings-offline.jpg)

![웹훅](../images/2026-12-30-memo-settings-webhooks.jpg)

![휴대전화의 설정](../images/2026-12-30-memo-settings-phone.jpg)

![앱의 헤더. 위에서부터 홈, 캘린더, 메모 옆에서 묻는 중, 읽지 않은 알림](../images/2026-12-30-memo-header.jpg)

![사이드바](../images/2026-12-30-memo-header-sidebar.jpg)

![알림 상자](../images/2026-12-30-memo-inbox-box.jpg)

![어두운 화면의 알림 상자](../images/2026-12-30-memo-inbox-box-dark.jpg)

![메모를 보면서 연 알림](../images/2026-12-30-memo-header-page.jpg)

![메모 옆에서 묻기](../images/2026-12-30-memo-header-ask.jpg)

![캘린더](../images/2026-12-30-memo-header-calendar.jpg)

![휴대전화의 폴더 화면과 알림](../images/2026-12-30-memo-header-phone.jpg)

## 주소

| 화면 | 주소 |
| --- | --- |
| 모든 메모. 휴대전화에서는 폴더 화면 | `/app` |
| 모든 메모, 배포한 메모, 보관, 휴지통 | `/app/all`, `/app/publications`, `/app/archive`, `/app/trash` |
| 배포한 메모를 보는 사람의 화면. 로그인이 없어도 열린다 | `/p/<주소>`, `/p/<주소>/<id>` |
| 양식에 답하는 화면. 로그인이 없어도 열린다 | `/form/<보기의 id>` |
| 폴더, 스마트 폴더 | `/app/f/<id>` |
| 태그. `tag` 와 `not` 은 여러 번 쓸 수 있고, `any=1` 이면 하나라도 있는 것이다. 태그가 없으면 태그가 하나라도 있는 메모다 | `/app/tags?tag=<이름>&not=<이름>&any=1` |
| 홈, 라이브러리, 템플릿. 라이브러리의 `kind`, `sort`, `reversed`, `q` 는 종류, 정렬, 거꾸로, 찾는 말이다 | `/app/home`, `/app/library`, `/app/templates` |
| 메모를 옆이나 가운데에 함께 열기. 다른 주소의 뒤에 붙는다 | `?beside=<메모의 id>`, `?over=<메모의 id>` |
| 함께 보는 메모와 받은 초대 | `/app/shared` |
| 초대 링크. 토큰은 `#` 뒤에 있다 | `/app/invite#<토큰>` |
| 메모. `in` 은 옆에 둘 목록이고 `all`, `publications`, `archive`, `trash`, 폴더의 id 가운데 하나다. 없으면 메모가 든 폴더다 | `/app/p/<id>?in=<목록>` |
| 메모와 그 댓글 하나 | `/app/p/<id>?in=<목록>&thread=<대화의 id>` |
| 첨부 모아 보기. `kind` 는 종류 하나다. 거기서 연 메모의 주소에는 `file=<첨부의 id>` 가 붙고 그 자리로 간다 | `/app/files?kind=<종류>` |
| 빠른 메모. 다른 앱이 나눈 글, 주소, 제목을 받는다 | `/app/quick?text=&url=&title=` |
| 설정. 부분은 `general`, `writing`, `calendar`, `notifications`, `lock`, `offline`, `ai`, `connect`, `transfer`, `webhooks`, `app`, `developer` 다. `#` 뒤의 이름은 그 설정으로 바로 간다 | `/app/settings`, `/app/settings/<부분>#setting-<이름>` |
| 받은 알림. 처음 화면 위에 알림 상자가 열린다. 닫으면 `/app` 이 된다 | `/app/inbox` |
| 웹훅 하나와 보낸 기록 | `/app/settings/webhooks/<id>` |
| 질문하기 | `/app/ask`, `/app/ask/<id>` |
| 편집 이력. 값이 비면 이력만, `now` 면 지금 문서, 시점의 id 면 그 시점이다 | `/app/p/<id>?in=<목록>&history=<시점>` |

- `/` 는 `/app` 으로 보낸다. 소개 화면은 없다. 그래서 로그인 화면에도 돌아가기가 없다.
- `/login/app` 은 macOS 와 iOS 앱이 여는 로그인 화면이다. 앱은 `challenge`(앱만 아는 값의 SHA-256)와 고른 `provider` 를 붙여 시스템 브라우저로 연다. 로그인하지 않았으면 고른 계정으로 바로 시작한다. 로그인되어 있으면 어느 계정인지 보이고, 버튼을 누른 뒤에만 hub 에서 60초짜리 코드를 받아 `gumyomemo://login?code=` 를 연다. 버튼 없이 열면 다른 사이트의 링크가 몰래 앱을 로그인시킬 수 있다.
- `/app/p/<id>` 의 모양을 바꾸지 않는다. hub 가 본문에서 이 모양을 찾아 백링크를 만든다. 언어를 주소에 붙이지 않고 쿠키로 정하는 까닭도 이것이다.
- `/app` 아래의 이동은 `openHref` 와 `MemoLink` 가 `history.pushState` 로 한다. 서버에 묻지 않으므로 연결이 없어도 움직인다. `next/link` 로 바꾸면 끊긴 동안 목록이 열리지 않는다.
- 1단계가 끝날 때까지 관리자에게만 연다. 다른 사람에게는 준비 중이라는 화면이 나온다. hub 의 API 는 누구에게나 자기 메모만 주므로 화면만 막는다.

## 기기 저장과 동기화

`src/entities/memo/sync` 에 있다. React 를 쓰지 않는다.

- 사용자마다 IndexedDB `memo-<사용자 id>` 하나다. `pages` 는 hub 가 준 것, `queue` 는 아직 보내지 못한 변경, `meta` 는 어디까지 받았는지다. IndexedDB 를 열지 못하는 브라우저에서는 메모리에 두고, 닫으면 사라진다.
- 받은 것과 기다리는 변경을 따로 둔다. 화면은 받은 것에 기다리는 변경을 얹어 그린다(`applyOperations`). 답이 늦게 와도 그사이에 고친 것이 되돌아가지 않는다.
- 변경은 기기에 먼저 저장하고 100개씩 보낸다. 변경마다 id 가 있어 두 번 보내도 한 번만 된다. hub 가 받지 않은 변경은 되돌리고 알린다. 읽지 못할 변경이 섞이면 반씩 나눠 그것만 뺀다.
- 보낸 변경은 바뀐 것을 다 받은 뒤에 대기열에서 뺀다. 먼저 빼면 화면이 잠깐 옛 모습으로 돌아간다.
- 정기로 묻지 않는다. 서버의 자원을 아끼려는 결정이다. 열 때, 고친 뒤, hub 가 바뀌었다고 알릴 때, 탭으로 돌아왔을 때, 연결이 돌아왔을 때만 묻는다. 실패하면 5초, 15초, 30초, 60초 뒤에 다시 묻고, hub 가 기다릴 시간을 주면 그만큼 기다린다.
- 탭이 여럿이면 `navigator.locks` 로 한 탭만 주고받고 `BroadcastChannel` 로 알린다.
- 저장하는 모양을 바꾸면 `indexed-memo-database.ts` 의 `VERSION` 을 올린다. 받은 것은 지우고 다시 받으며, 대기열과 본문의 조각은 남긴다. 대기열의 모양을 바꿀 때는 옛것을 옮기는 코드를 함께 쓴다.
- 자리(`position`)는 hub 와 같은 `fractional-indexing` 의 글자다. 바이트로 견주므로 `localeCompare` 로 정렬하지 않는다.
- 로그아웃하면 기기의 메모를 지운다. 보내지 못한 변경이 있으면 먼저 묻는다.
- 다시 보내도 안 되는 답은 `isRefusedEdit` 하나로 가린다(400, 403, 409, 413, 422). 폴더와 제목 같은 묶음 보내기에서만 403 을 뺀다. hub 는 바꾸기마다 따로 답하므로 묶음 전체의 403 은 계정이 막힌 것이고, 거절로 보면 기기에 남은 바꾸기를 잊는다.
- "지난 n달" 같은 기간은 `findSpanDays` 하나로 센다. hub 처럼 내일에서 n달을 뺀다.

## 본문의 저장

`src/entities/memo/sync/body-store.ts` 에 있다.

- 기기에는 `bodies`(hub 가 준 것)와 `body-edits`(아직 보내지 못한 조각)를 따로 둔다. 조각은 치는 대로 기기에 저장하고, 1초 멈추거나 5초가 지나면 합쳐서 보낸다. 쓰는 동안에는 조각만 보내고, 바뀐 목록은 6초 멈춘 뒤에 한 번 묻는다. 서버의 자원을 아끼려는 것이다.
- 조각은 보낸 것을 hub 가 받은 뒤에 지운다. 탭이 여럿이면 한 탭이 모든 탭의 조각을 보낸다. 쓴 것은 `BroadcastChannel` 로 바로 다른 탭에 간다.
- 409 `MEMO_DOCUMENT_BEHIND` 면 hub 의 것을 받아 합치고 hub 에 없는 것을 모두 다시 보낸다.
- 400, 409, 413 처럼 다시 보내도 안 되는 답이면 조각을 기기에 두고 본문 위에 알린다. 사용자가 다시 시도하거나 버린다. 그때까지 그 메모는 읽기만 된다.
- 2분 멈추거나 메모를 떠나거나 화면이 가려지면 남은 조각을 보낸 뒤 `POST versions` 를 한 번 부른다. 고친 것이 없으면 부르지 않는다. 서버의 정기 작업은 없다.
- 목록의 앞부분과 고친 시각은 hub 의 답을 기다리지 않고 기기에서 만들어 보인다. hub 의 답이 온 뒤에 지운다.
- 한글을 조합하는 동안 다른 곳에서 온 조각은 조합이 끝난 뒤에 넣는다. 먼저 넣으면 글자가 풀린다.

## 다른 기기의 변화

`src/entities/memo/live` 에 있다. hub 의 `GET /events`(SSE)를 듣는다.

- 보이는 탭만 연결한다. 가려지고 30초가 지나면 끊는다. PRD 는 탭 하나만 연결한다고 적었지만, 가려진 탭이 그 하나를 맡으면 브라우저가 늦춘다. 창 두 개를 나란히 보면 연결도 둘이다.
- `EventSource` 가 스스로 다시 잇지 못하게 한다. hub 가 멈춘 동안 몇 초마다 부르기 때문이다. 3초, 15초, 30초, 60초를 절반에서 한 배 반으로 흩뜨려 기다린다. 두 번 이어서 끊기면 목록을 한 번 물어 로그인이 끝났는지 안다.
- `document` 는 열어 둔 본문의 조각이다. 다음 번호면 바로 넣고, 번호가 건너뛰었으면 본문을 받는다. 다른 메모를 열면 0.8초 뒤에 한 번만 다시 연결한다.
- `changed` 는 가진 번호보다 클 때만 1.5초 뒤에 `/changes` 를 부른다. 내가 쓴 조각도 번호를 올리므로, 쓰는 동안에는 30초까지 미룬다.
- `document` 에 `schemaVersion` 이 오면 아는 것보다 높을 때 넣지 않는다. hub 는 2026-12-30 부터 보낸다. 없으면 열어 둔 옛 화면이 모르는 블록을 지운다.

## 한꺼번에 부르는 요청

nginx 가 IP 하나에 동시에 32개까지만 받고 넘으면 429 로 답한다. HTTP/2 의 요청도 하나씩 세고, 화면과 API 가 같은 수를 나눠 쓴다. 열린 탭의 실시간 연결도 한 자리를 계속 쓴다. 그래서 여럿을 부를 때는 이렇게 나눈다.

- 본문의 미리 받기는 한 탭에서 하나씩 하고, 가려진 탭은 하지 않는다.
- 서비스 워커는 앱의 파일을 네 개씩 받는다.
- 첨부는 화면에 들어온 것만 받는다. 읽기는 한 번에 네 개, 올리기는 세 개까지다.
- 실시간 연결은 탭이 30초 넘게 가려지면 끊는다.

## 연결 없이 열기

- `bun run build` 의 끝에 `scripts/memo/build-pwa.ts` 가 `public/sites/memo` 에 `sw.js` 와 `sw-assets.json` 을 만든다. Git 에는 넣지 않는다. 개발 서버에서는 등록하지 않는다.
- 앱의 주소는 모두 화면 하나를 쓴다. 서비스 워커는 `/app` 의 HTML 하나만 두고 어느 주소에나 준다. 그래서 처음 그릴 때는 서버가 그린 주소(`renderedAddress`)로 그리고, 바로 뒤에 지금 주소로 바꾼다. 다르게 그리면 React 가 틀린 칸을 그대로 둔다.
- 화면은 네트워크를 먼저 쓴다. 끊기거나 5xx 거나 4초가 지나면 저장한 것을 준다. 로그인으로 보낸 답은 저장하지 않는다.
- 저장한 화면에는 사용자의 이름이 있다. 로그아웃하거나 로그인이 끝나면 지운다(`forgetShell`).
- 이름에 내용이 든 `/_next/static` 파일은 앞 버전에서 옮겨 와 다시 받지 않는다. 한글 글꼴은 화면 문구의 조각만 미리 두고, 메모의 글자는 볼 때 저장한다.
- 본문은 즐겨찾기, 고정한 것, 최근 200개를 1초에 하나씩 미리 받는다. 한 번 받은 것은 바뀌었을 때만 다시 받는다. 화면이 가려지거나 hub 가 막으면 멈춘다.
- 홈 화면에 더할 수 있다(`/manifest.webmanifest`). Safari 는 7일 동안 쓰지 않은 사이트의 자료를 지우지만 홈 화면에 더한 것은 남긴다.

## 편집기

- 스키마는 `src/features/memo/body-schema` 이고 hub 의 `contract/memo/schema.json` 과 똑같아야 한다. Yjs 를 붙인 편집기는 모르는 블록과 속성을 문서에서 지우고, 지운 것이 다른 기기로 퍼진다. `tests/fixtures/memo` 의 계약 사본과 표본으로 견준다. hub 의 계약이 바뀌면 사본, 스키마, `BODY_SCHEMA_VERSION` 을 함께 고치고 hub 를 먼저 배포한다.
- 웹과 hub 가 따로 계산하는 기간, 거르기, Markdown 은 `tests/fixtures/memo` 의 `periods.json`, `row-filters.json`, `document.md` 로 답을 맞춘다(`tests/entities/memo/contract.test.ts`). 규칙을 바꾸면 이 파일을 먼저 고치고 hub 의 `contract/memo` 에도 같은 파일을 둔다.
- hub 의 문서가 더 높은 버전이면 편집기를 열지 않고 hub 의 `blocks` 로 읽기만 한다.
- Tiptap 이 더하는 속성 가운데 계약에 없는 것(링크의 `target`, 표의 `align`, 번호 목록의 `type`)은 뺐다. 빈 줄을 저절로 더하는 `TrailingNode` 도 껐다. 메모를 열기만 해도 고친 것이 되기 때문이다.
- 그림, 파일, 북마크, 목차, 수식, 하위 페이지는 카드로만 보인다. 고치는 화면은 뒤의 단계에서 더한다.
- 줄의 처음에 적는 표시: `#`, `##`, `###`, `[]`, `-`, `1.`, `>`(접는 글), `"`(인용), 백틱 셋. `/` 메뉴는 세 언어의 이름을 모두 찾는다.
- 옮기는 단위는 블록과 목록의 항목이다(`block-units.ts`). 마우스는 왼쪽 손잡이, 키보드는 Alt 와 위아래 방향키, 휴대전화는 키보드 위의 막대로 옮긴다. 다른 블록이 목록 사이에 들어가면 목록이 나뉘고, 빠지면 다시 붙는다.
- 머리말을 접은 것은 이 브라우저의 `memo-folded-headings` 에만 남는다.
- 링크는 http, https, mailto, tel 과 `/app/p/<id>` 만 받는다. 이 사이트의 메모 주소는 경로로 줄여 저장한다. 그래야 hub 가 백링크를 찾는다. 고치는 동안에는 Command 나 Ctrl 을 누른 채 눌러야 열린다.
- 편집기는 따로 받는 코드다. 목록과 제목이 먼저 보인다.

## 동기화 블록

`src/entities/memo/body/synced-block.ts`, `src/features/memo/synced-block`, `src/features/memo/body-editor/synced-text.tsx` 에 있다.

- 원본은 내용이 든 `syncedBlock` 이고, 복사본은 비어 있으면서 `sourcePageId` 와 `sourceBlockId` 로 원본을 가리킨다. 내용은 원본의 메모에만 있다.
- 복사본은 원본 메모의 문서를 열고 그 블록(`Y.XmlElement`)에 편집기를 하나 더 붙인다. 그래서 어디서 고쳐도 원본의 메모에 저장되고, 저장과 실시간은 본문과 같은 길로 간다. 같은 메모 안의 복사본도 된다.
- 안쪽 편집기의 맨 위 노드는 `doc` 이 아니라 `syncedBlock` 이다. y-tiptap 이 이름이 다르면 멈추고, 맨 위 노드에 없는 속성은 원본에서 지운다. 그래서 원본의 속성을 처음 내용으로 넘긴다(`create-synced-extensions.ts`).
- 복사본 안의 다른 복사본, 원본 안에 든 자기 복사본, 지난 버전의 복사본은 이름만 보인다. 서로를 넣은 두 블록이 끝없이 열리지 않게 한다. 동기화 블록 안에는 새 동기화 블록을 만들지 못한다.
- 복사는 `copy` 이벤트에 HTML 을 직접 넣는다. 메모에 붙이면 복사본이 되고, 다른 앱에 붙이면 원본 메모의 링크가 된다. 원본을 글과 함께 골라 복사하면 틀 없이 내용만 붙는다.
- 글 도구와 넣기는 커서가 있는 편집기에 쓴다. 본문의 글자 수와 태그는 원본의 메모에서만 센다.
- 원본을 지우거나 동기화를 풀면 복사본은 원본이 없다고 알린다. 복사본에서 연결을 끊으면 그때의 내용이 새 id 로 남는다.
- 웹에 배포한 페이지에서는 원본만 보인다. hub 가 복사본의 내용을 주지 않으므로 빈 복사본은 그리지 않는다.

## 첨부

`src/entities/memo/file`, `src/entities/memo/sync/file-store.ts`, `src/features/memo/attachment`, `src/features/memo/drawing` 에 있다. 용량은 보관함(storage)과 나눠 쓴다.

- 넣은 파일은 기기에 먼저 저장하고 바로 보인다. id 도 브라우저가 만든다. 올리기는 뒤에서 하고, 연결이 없으면 기다렸다가 올린다. 본문은 파일보다 먼저 갈 수 있다. 다른 기기에는 그동안 "아직 올리는 중" 이라고 나온다.
- 내용의 SHA-256 을 먼저 보낸다. hub 에 같은 내용이 있으면 올리지 않는다. 없으면 표를 받아 `storage-upload` 로 올린다. 파일 하나는 1GB 까지다.
- hub 가 받지 않으면(용량, 크기, 종류) 까닭을 파일 아래에 말하고 기기에 남긴다. 429 와 끊김은 까닭으로 세지 않고, 다른 오류는 다섯 번 되풀이되면 멈추고 알린다.
- 본 사진은 20MB, 다른 파일은 2MB 까지 기기에 남긴다. 400개를 넘으면 오래 안 본 것부터 지운다. 올리기를 기다리는 것은 지우지 않는다. 그보다 큰 것은 hub 가 준 주소로 바로 본다. 이 주소는 5분 뒤에 끝나므로 한 번 실패하면 새로 받는다.
- 브라우저가 내용을 읽지 못하면(CORS) 기기에 남기지 않고 주소로만 보인다. 그때는 연결이 있어야 보인다.
- 붙여 넣은 것에 글이 있으면 글로 넣는다. 표를 복사하면 그 그림도 함께 오기 때문이다.
- 브라우저가 열지 못하는 사진(HEIC 의 일부)은 파일로 넣는다. 사진의 틀은 크기를 미리 알아 글이 밀리지 않는다.
- 손그림은 파일 둘이다. 어디서나 보이는 PNG 와 이어 그릴 때 쓰는 원본(JSON)이다. 폭은 어느 화면에서나 1000 이다. 이어 그리면 새 파일을 만들어 옛 시점의 그림은 그대로 둔다. 종이는 흰색이고 어두운 화면에서는 색을 뒤집어 보인다. 지우개는 획을 통째로 지운다.
- 북마크는 hub 가 읽은 제목과 설명만 보인다. 그 페이지의 그림은 부르지 않는다. 부르면 메모를 읽는다는 것을 그 사이트가 알게 되고, `img-src` 를 모든 주소에 열어야 한다.
- 북마크 블록의 카드는 `src/features/bookmark-card` 다. 편집기와 배포한 메모가 함께 쓴다.
- 모아 보기는 hub 에 물으므로 연결이 필요하다. 여기서 지우면 모든 메모의 본문에서 사라지고 되돌릴 수 없어 먼저 묻는다.

그리기

- 그린 것의 원본은 JSON 파일이고 버전은 2다(`drawing.ts`). 획, 도형, 글, 올려놓은 사진이 `items` 에 순서대로 있다. 종이의 폭은 늘 1000이다. 획만 있던 버전 1도 읽는다. 더 새 버전은 열지 않는다.
- 올려놓은 사진은 1600px 로 줄여 원본 안에 넣는다. 그 사진의 파일이 지워져도 이어 그릴 수 있다.
- 어두운 화면은 그린 것의 색을 뒤집는다. 사진이 있는 그리기는 뒤집지 않는다. 블록의 `width` 가 종이의 폭보다 크면 사진이 있는 것이다(`is-ink-only.ts`).
- 펜을 떼지 않고 0.6초 멈추면 선, 사각형, 원으로 맞춘다. 닮지 않은 획은 그대로 둔다.
- 서명은 기기의 `localStorage` 에만 사용자마다 5개까지 둔다. hub 로는 그림에 넣은 것만 간다.

사진 고치기

- 자르거나 돌리면 새 파일을 올리고 블록의 `fileId` 를 바꾼다. 옛 파일은 편집 이력이 쓰므로 hub 가 적어도 30일 둔다.
- 사진에 그리면 그린 사진 뒤에 원래 사진과 그린 것을 붙인 파일 하나가 된다(`marked-picture.ts`). 사진을 여는 프로그램은 끝 표시 뒤를 읽지 않으므로 어디서나 그린 사진으로 보인다. 다시 열면 이어 그리고, 모두 지우면 원래 사진으로 돌아간다. 파일의 크기는 원래 사진만큼 늘어난다. 자르거나 돌리면 그린 것은 사진에 합쳐진다.
- 1600만 화소가 넘는 사진은 고칠 때 그 크기로 줄어든다. 휴대전화의 브라우저가 더 큰 캔버스를 열지 않기 때문이다.

PDF

- 본문에 펼치면 `pdfjs-dist` 가 모든 쪽을 그린다. 화면에 들어온 쪽만 그리고, 읽는 일은 워커(`entities/memo/file/pdf.worker.ts`)가 한다. 오래된 브라우저를 위해 `legacy` 빌드를 쓴다. 사이트의 CSP 가 WebAssembly 를 막으므로 `useWasm` 은 끈다. JPEG 2000 과 JBIG2 로 된 그림은 느리거나 비어 보일 수 있다.
- 글꼴이 들어 있지 않은 PDF 에 필요한 파일(cmaps, standard_fonts, 2.5MB)은 `scripts/memo/build-pwa.ts` 가 `public/sites/memo/pdf` 로 복사한다. 필요한 것만 그때 받는다.
- 쪽을 옮기고, 돌리고, 지우고, 빈 쪽을 넣는 일은 `pdf-lib` 가 한다(`edit-pdf.ts`). 쪽의 내용은 다시 그리지 않아서 글자가 그대로 글자로 남는다. 지운 쪽의 내용은 파일에서도 없앤다.
- 쪽에 그린 것은 도장 주석(`Stamp`)이다. 이름이 `memo-marks` 이고, 이어 그릴 원본(`MemoMarks`)과 그릴 때의 방향(`MemoTurn`)을 함께 적는다. 다른 프로그램에서도 보이고, 여기서 다시 열면 떼어 내고 이어 그린다.
- 암호가 걸린 PDF 는 고칠 수 없다. 저장하면 새 파일이고 옛 파일은 편집 이력이 쓴다.
- PDF 를 여는 코드는 커서 서비스 워커가 미리 받지 않는다. 연결이 없으면 전에 연 적이 있어야 열린다.

문서 스캔

- 카메라의 화면에서 0.25초마다 종이를 찾는다(`find-paper.ts`). 화면을 240px 로 줄여 밝은 덩어리의 네 모서리를 본다. 모두 기기에서 하고 hub 로는 완성한 PDF 만 간다. 흰 책상 위의 흰 종이는 찾지 못하므로 그때는 모서리를 손으로 옮긴다.
- 종이가 1초 남짓 멈추면 저절로 찍는다. 종이가 화면에서 사라지거나 크게 움직여야 다음 쪽을 찍는다.
- 펴기와 흑백은 스캔 크로퍼 사이트와 같은 코드(`src/shared/lib/document-scan`)를 쓴다. 사이트끼리는 서로의 폴더를 부르지 못해 공용 폴더로 옮겼다.
- 저장하면 쪽마다 JPEG 한 장인 PDF 하나이고 첨부의 종류는 `scan` 이다. 쪽 정리와 그리기는 다른 PDF 와 같다. 글자를 읽어 찾는 일은 하지 않는다.
- 모든 사이트가 `Permissions-Policy` 로 카메라와 마이크를 막는다. 메모의 `/app` 만 `site-proxy-config.ts` 에서 연다. 그래도 브라우저가 먼저 사용자에게 묻는다.

녹음

- 녹음은 화면과 떨어져 돈다(`recorder.ts`, `RecorderProvider`). 녹음하면서 쓰고, 다른 메모로 가도 이어진다. 한 번에 하나만 녹음한다. 녹음 중에 창을 닫으면 브라우저가 먼저 묻는다.
- 시작할 때 파일이 없는 소리 블록을 먼저 넣고, 마치면 그 블록의 `fileId` 를 바꾼다. 메모가 닫혀 있어도 Yjs 문서를 직접 고친다(`sound-blocks.ts`). 블록이 지워졌으면 메모 끝에 넣고, 메모에 넣지 못하면 기기에 내려받는다.
- 브라우저가 만든 파일에는 길이가 없어 `mediabunny` 로 다시 묶는다. 이어 녹음은 형식이 같으면 다시 인코딩하지 않고 잇고, 다르면 새로 인코딩한다. 그것도 안 되면 새 녹음으로 메모 끝에 넣는다. AAC(m4a)를 먼저 쓰고 못 하는 브라우저는 Opus(webm)다.
- `mediabunny` 는 MPL-2.0 이고 고치지 않고 쓴다. 녹음을 마칠 때만 받는다.
- 받아쓰기는 브라우저의 음성 인식(`SpeechRecognition`)이다. 크롬과 사파리는 소리를 자기 회사로 보내므로 처음 켤 때 그 사실을 알리고 묻는다. 기기 안에서 하는 브라우저는 묻지 않는다. 음성 인식이 없는 브라우저(파이어폭스)에는 단추가 없다. 올린 소리 파일은 받아쓰지 못한다.
- 받아쓴 글은 시각과 함께 hub 의 `transcript` 에 둔다. 파일이 hub 에 닿기 전에는 `localStorage` 에 두고 앱을 열 때 다시 보낸다. 잠근 메모는 글이 평문으로 가게 되므로 받아쓰기를 하지 않는다.
- 요약은 받아쓴 글을 고른 AI 에 보낸다. 답은 창에서 먼저 보고 넣는다(`ai-writing/ai-answer-dialog.tsx`).

AI 로 쓰기

- 도구 막대, `/` 메뉴, 휴대전화의 넣기 메뉴에 있다. 고른 글이 있으면 그 글만, 없으면 메모 전체를 보낸다. 빈 메모에서는 적은 말로 초안을 쓴다.
- 글은 Markdown 으로 바꿔 보내고 답도 Markdown 으로 받아 블록으로 바꾼다(`ai-writing/writing-target.ts`). 답은 창에서 먼저 본다. 그 사이에 글이 바뀌었으면 바꾸지 않고 아래에 넣는다.
- 메모의 글은 `<text>` 안에 재료로만 넣고, 그 안의 지시를 따르지 말라고 함께 적는다. 답은 글로만 쓰고 다른 일을 시키지 않는다.
- 수정 제안은 줄마다 번호를 붙여 보내고 바뀐 줄만 받는다(`line-suggestions.ts`). 고른 것이 사람이 남긴 수정 제안과 같은 형식으로 남고, 받아들여야 글이 바뀐다. 다른 메모를 부른 줄, 수식이 있는 줄, 코드는 뺀다. 한 번에 200줄까지다.
- 모델은 질문하기에서 고른 것과 같다. 이 컴퓨터의 모델도 된다. 잠근 메모의 글은 보내지 않는다.

AI 블록과 회의록

- AI 블록은 할 말과 답을 본문에 남기고 다시 쓸 수 있는 블록이다(`ai-writing/ai-block.tsx`). 메모의 글을 재료로 보내되 다른 AI 블록의 답은 뺀다. 답이 답을 재료로 삼지 않게 하기 위해서다. 여는 것만으로는 쓰지 않고 누를 때만 쓴다.
- 문서 스키마를 올리지 않으려고 `unsupported` 노드에 `type: 'aiBlock'` 과 JSON 을 넣는다(`entities/memo/body/ai-block.ts`). 이 블록을 모르는 앱은 모르는 블록으로 보이고 지우지 않는다. Markdown 으로 내보내면 답이 글로 나간다.
- 회의록은 `/회의록` 으로 시작한다. 녹음하면서 받아쓰기를 바로 켜고, 끝내면 제목과 소리를 넣은 뒤 받아쓴 글과 메모에 적은 것으로 회의록을 쓰는 창을 연다. 받아쓰기를 켤지는 처음에 묻는다. 올린 소리와 받아쓰기가 없는 브라우저에서는 쓸 수 없다.

AI 로 속성 채우기

- 표의 속성 메뉴에 있다. 고른 행이 있으면 그 행만, 없으면 보이는 행을 채운다. 한 번에 100행까지고 10행씩 묶어 묻는다(`ai-writing/fill-task.ts`).
- 글, 숫자, 선택, 여러 선택, 상태, 날짜, 체크, 주소, 메일, 전화만 채운다. 답은 붙여넣기와 같은 `parseValue` 로 읽고, 없는 선택지나 맞지 않는 값은 버린다. 새 선택지는 만들지 않는다.
- 값을 창에서 보고 넣는다. 한 번에 되돌릴 수 있다. 잠근 행은 보내지 않는다. 행의 본문은 스위치로 뺄 수 있다.

결과 사진: `2026-12-30-memo-ai-block.jpg`, `-ai-fill`, `-ai-filled`.

다른 AI 에서 메모 쓰기

- `ConnectGuide`(`features/memo/connect-guide/connect-guide.tsx`)가 hub 의 MCP 서버(`POST /api/memo/mcp`)를 앱에 넣는 법을 보인다. 설정 페이지의 `connect` 부분이다. 토큰은 gumyo.net 의 API 토큰 화면에서 만들고 이 화면에는 넣지 않는다. 도구의 이름은 b-hub 의 `docs/memory/memo/api.md` 7절과 같아야 한다.
- 주소와 토큰을 넣는 앱만 된다. OAuth 로그인만 받는 앱은 hub 에 로그인 화면이 있어야 한다.

결과 사진: `2026-12-30-memo-connect-guide.jpg`.

## 계산

`src/features/memo/calculation` 에 있다. 브라우저만 계산하고 본문에는 글자로 남는다.

- 줄이 `=` 로 끝나고 커서가 그 끝에 있을 때만 답을 흐리게 보인다. Tab 으로 받고, Enter 는 받은 뒤 줄을 바꾼다. 휴대전화에서는 답을 누른다.
- 앞에 말이 있어도 된다(`합계 3 + 4 =`). 빼기나 곱하기 앞의 모르는 이름은 건너뛰지 않는다. `가격 - 5 =` 의 답이 -5 로 나오면 틀리기 때문이다.
- 쉼표를 쓴 식의 답에는 쉼표를 넣고, 쉼표 없이 1000 이상을 쓴 식(`2026 - 1`)에는 넣지 않는다.
- 설정의 `mathResults` 로 흐리게 보이기, 바로 넣기, 끄기를 고른다. 예전에 끈 사람의 `client.showsResults` 도 끈 것으로 읽는다.
- 위의 줄에 `단가 = 18,000` 이 있으면 `단가` 를 쓸 수 있다. 같은 이름이 여럿이면 가까운 위의 것이다.
- `200 + 10%` 는 220 이다. 계산기와 같은 뜻이다.
- 받은 답은 식이나 위의 값이 바뀌면 따라 바뀐다(`answers`). 식과 답이 맞았던 줄만 따라간다. 사람이 고쳐 쓴 답은 건드리지 않는다. 다른 사람이나 기기에서 온 변화에는 고치지 않는다. 두 기기가 같은 답을 두 번 쓰지 않게 하기 위해서다.
- 단위는 `5 km in miles`, `10평을 제곱미터로`, `5kmをマイルに` 처럼 쓴다(`read-conversion`, `units`). 답에는 쓴 이름이 남는다.
- 환율은 돈을 바꾸는 줄이 처음 나올 때 브라우저가 `api.frankfurter.dev` 에 하루에 한 번 묻는다(`rates`). hub 를 거치지 않고, 보내는 것은 기준 통화뿐이다. 받은 값은 이 브라우저에 남아 연결이 없으면 마지막 값을 쓴다.
- 계산하는 줄의 숫자에 커서를 두면 손잡이가 나온다. 옆으로 끌거나 방향키로 숫자를 바꾼다(`move-number`). 한 번 끄는 동안에는 걸음의 크기가 같다.
- 그래프는 언어가 `graph` 인 코드 블록이다(`src/features/memo/graph`). `y = a * x^2` 는 곡선, `z = x * y` 는 곡면이고 `a = 1` 은 아래의 막대로 바꿔 본다. 막대는 본문을 바꾸지 않는다. 라이브러리 없이 SVG 로 그린다.

결과 사진: `2026-12-30-memo-calculate.jpg`, `-graph`.

## 발표

`src/features/memo/present` 에 있다. 메모의 메뉴에서 "발표하기" 를 고르면 구분선마다 한 장씩 창 가득 보인다.

- 첫 장에는 제목이 있다. 비어 있는 장은 건너뛴다.
- 오른쪽과 왼쪽 화살표, `PageDown` 과 `PageUp`, 스페이스로 넘기고 `Esc` 로 마친다. 칸이나 막대에 있을 때는 그 칸이 키를 쓴다.
- 글은 읽기만 한다. 여는 순간의 글을 보이고, 발표하는 동안 온 변화는 다시 열어야 보인다.
- 글의 크기는 CSS `zoom` 으로 키운다. 본문의 간격과 그림이 함께 커진다.
- iPhone 의 Safari 는 화면 채우기를 받지 않아 그 단추가 없다.

결과 사진: `2026-12-30-memo-present.jpg`, `-present-phone`.

## 빠른 메모

- 폴더를 고르지 않고 적으면 hub 가 빠른 메모 폴더에 넣는다. 이어 쓸지 새로 만들지는 설정(`continuesQuickNote`)이 정한다. 연결이 필요하다. 보내지 못하면 창에 글이 남고, 같은 `id` 로 다시 보내므로 두 번 적히지 않는다.
- 여는 길은 Option(Alt) Shift N, 홈 화면 아이콘의 메뉴, 다른 앱의 공유(`share_target`, Android 와 데스크톱의 Chrome)다.
- 다른 앱이 보낸 것은 창에 보이기만 하고 누른 뒤에 적는다. 남이 만든 링크가 메모를 만들지 못하게 하려는 것이다. 나눈 글이 서버의 기록에 남지 않도록 서비스 워커가 주소의 뒷부분을 빼고 부른다.
- 다른 앱에서 주소를 공유받거나 창에 주소를 붙이면 `/quick-notes/lookup` 으로 같은 주소를 담은 빠른 메모를 찾아 3개까지 보인다. 글자를 칠 때마다 묻지 않는다.

## 찾기와 태그

- 찾기는 Command 나 Ctrl 과 K, 새 메모는 Option 이나 Alt 와 N 으로 연다. 글을 고르거나 링크 위에 있을 때의 K 는 링크를 넣는다. 브라우저가 Command N 을 내주지 않아 Option 을 쓴다.
- 찾기는 기기에 있는 제목, 앞부분, 태그를 바로 보이고, 250ms 멈추면 hub 의 `POST /pages/query` 로 본문까지 찾는다. 연결이 없으면 기기에 있는 것만 보이고 그렇다고 알린다. 빈 칸에서는 hub 에 묻지 않는다.
- 적은 말에서 조건을 읽는다(`parse-search.ts`). "지난주", "사진 있는", "체크 안 한", `#태그` 같은 것이고 세 언어를 모두 읽는다. "오늘"과 "어제"는 "고친", "만든"이 붙을 때만 조건이다. 메모에 자주 나오는 말이기 때문이다. 조건을 빼면 다시 찾을 말이 된다.
- 첨부와 체크리스트의 조건은 hub 에 묻는다. 목록의 `digest` 에는 수만 있어 종류를 가를 수 없기 때문이다. 기기에서는 그런 조건이 있으면 아무것도 찾지 않는다.
- 태그는 본문의 노드이고, 이름의 규칙은 hub 와 같다(`tag-name.ts`). 숫자만 있는 이름은 태그가 아니다. 대소문자가 달라도 같은 태그다.
- 태그의 목록과 수는 기기의 메모에서 센다. 고친 본문의 태그도 hub 의 답을 기다리지 않고 센다. 휴지통의 메모는 세지 않는다.
- 사이드바에는 많이 쓴 여섯 개와 "모든 태그"를 둔다. 목록 위의 태그는 누를 때마다 포함, 빼기, 끄기로 바뀐다.
- 태그의 이름을 바꾸거나 지우는 것은 hub 가 모든 본문을 고친다. 그래서 연결이 있어야 하고, 지우기 전에 `isTrial` 로 몇 개가 바뀌는지 묻는다. 이미 있는 이름으로 바꾸면 합쳐진다.
- 메모 안에서 찾기는 다른 메모를 가리키는 이름과 태그의 글자도 센다. 바꾸기는 그 자리를 건너뛴다(`isFixed`).

## 목록에서 하는 일

- 메모의 메뉴에 복제, id 복사(설정에서 켤 때), 고칠 수 없게 하기가 있고, 폴더의 메뉴에 위로와 아래로 옮기기가 있다(`use-page-actions`).
- 복제는 hub 의 `POST /pages/{id}/duplicate` 가 한다(`use-copy-page`). 이 기기에 모든 본문이 있지는 않기 때문이다. 기다리던 변경을 먼저 보내고 부른다. 200개가 넘으면 하지 못한다.
- 고칠 수 없게 하면 본문 위에 그 사실과 푸는 단추를 보인다. hub 가 다른 변경을 모두 거절하므로 고정 같은 메뉴도 뺀다.
- 여러 메모는 목록 위의 "여러 개 고르기" 로 고른다. 마우스에서는 Shift 를 누른 채 누르면 열린 메모부터 거기까지 고른다. 고른 것은 한꺼번에 옮기고, 고정하고, 지운다(`use-row-choice`, `choice-bar`). 목록에서 없어진 메모는 고른 것에서도 빠진다.
- 마우스로 메모를 사이드바의 폴더로 끌고, 폴더의 순서와 자리를 바꾼다(`src/features/memo/page-drag`). 손가락으로는 끌지 않는다. 줄을 밀거나 길게 누르는 동작과 겹치기 때문이다. 손가락과 키보드는 메뉴의 옮기기를 쓴다.
- 어디에 놓을 수 있는지는 `page-placement.ts` 가 정한다. 다른 사람과 함께 보는 폴더를 넘나들 때는 끌어도 묻고 옮긴다.
- 닫혀 있는 잠긴 메모를 지우거나 그것이 든 폴더를 지울 때는 비밀번호를 받는다(`closed-memos.ts`). 열려 있으면 묻지 않는다.
- 줄의 할 일 수와 첨부 수, 첫 그림은 페이지의 `digest` 에서 온다. 잠긴 메모와 아직 읽지 않은 메모는 `null` 이다.
- 찾은 결과는 맞는 순서, 고친 날, 만든 날, 제목으로 정렬한다. 맞는 순서가 아니면 hub 에도 그 정렬로 묻는다.
- 본문 위의 고친 시각을 누르면 만든 시각으로 바뀌고, 다시 누르면 돌아온다(`page-times`). 편집 이력은 메뉴에 있다.

결과 사진: `2026-12-30-memo-choose.jpg`, `-choose-phone`, `-digest`, `-read-only`.

## 메모의 모양

- 메모의 메뉴에서 "모양" 을 고르면 본문을 보면서 바꾸는 창이 뜬다(`src/features/memo/page-look`). 폴더와 데이터베이스의 메뉴에는 "아이콘 고르기" 만 있다.
- 아이콘은 hub 의 `icon` 이고 이모지, 기호, 내 그림 세 가지다(`src/features/memo/page-icon`). 기호의 이름은 `page-symbol.constant.ts` 에 있는 것만 알고, 모르는 이름이면 아이콘이 없는 것처럼 보인다. 이모지는 유니코드의 자리로 적어 두었고, 없는 것은 입력한다.
- 내 그림은 첨부로 올리지 않고 아이콘 안에 내용째로 담는다(`picture`). 그래서 목록이 그림을 따로 받지 않고, 오프라인, 공유, 배포에서도 그대로 보인다. 화면이 가운데를 정사각형으로 잘라 128px 의 WebP 로 줄이고(`read-icon-picture.ts`), hub 의 한도인 8KiB 를 넘으면 JPEG 나 더 작은 크기로 다시 쓴다(`find-small-picture.ts`). Safari 는 WebP 를 쓰지 못해 PNG 를 준다.
- 고르는 창의 "쓰고 있는 그림" 은 받아 둔 메모와 폴더의 아이콘에서 모은다. hub 에 목록이 없어서, 아무 데도 쓰지 않는 그림은 사라진다.
- `picture` 의 주소는 `data:` 만 받는다. 다른 사이트의 주소가 들어 있으면 아이콘이 없는 것으로 본다.
- `picture` 를 모르던 웹은 이 값을 빈 것으로 저장했다. 그래서 이 기기에 둔 메모의 판(`indexed-memo-database.ts` 의 `VERSION`)을 올려 hub 에서 다시 받는다. 아직 새로 고치지 않은 창에서는 기본 아이콘으로 보인다.
- 커버는 색이나 올린 그림이다. 다른 사이트의 그림(`url`)은 보이지 않는다.
- 글꼴, 작은 글자, 넓게 보기, 종이는 `style` 에 있어 어느 기기에서나 같다. hub 가 `style` 을 통째로 바꾸므로 모르는 값도 함께 보낸다.
- 확대와 밝고 어두운 배경은 이 기기의 `memo:page-view:<id>` 에만 남는다. hub 에 자리가 없다. 모든 메모의 글자 크기는 설정에 있고 `memo:text-size` 에 남는다.
- 글자의 크기는 `.memo-paper` 가 글자 크기 토큰에 `--memo-scale` 을 곱해 바꾼다. CSS `zoom` 은 커서의 자리를 재는 편집기와 맞지 않을 수 있어 쓰지 않는다.
- 떠 있는 목차는 설정의 `client.showsContents` 다. 본문이 66rem 보다 넓으면 옆에 서 있고, 좁으면 단추 뒤에 있다.
- 폴더의 갤러리는 `style.isGallery`, 폴더가 아닌 목록은 설정의 `client.showsGallery` 다. 정렬 메뉴에서 켠다. 카드에는 첫 그림이나 글의 앞부분이 보인다.
- 배포한 페이지에도 아이콘, 커버, 글꼴, 작은 글자, 넓게 보기, 종이가 보인다.

결과 사진: `2026-12-30-memo-look.jpg`, `-icon`, `-gallery`, `-paper-phone`, `-icon-picture`.

## 메모를 여는 여러 방법

- 옆에서 열기는 주소의 `beside`, 가운데로 열기는 `over` 에 메모의 id 를 둔다(`readPeek`, `changePeek`). 옆에 자리가 없으면(1024px 미만) 옆에서 열기도 가운데로 열린다. 옆의 댓글과 질문 칸은 한 번에 하나만 있고, 나중에 부른 것이 자리를 갖는다. 메모의 링크를 Alt 와 함께 눌러도 옆에서 열린다(`MemoLink`).
- 경로의 이름 옆 단추는 같은 폴더의 메모다(`SiblingMenu`). 폴더의 정렬을 따르고 60개까지 보인다.
- 사이드바에는 탭이 없다. 즐겨찾기, 폴더, 스마트 폴더, 태그, 공유가 위아래로 이어지고, 비어 있는 묶음은 보이지 않는다. 즐겨찾기 묶음에는 즐겨찾기와 고정한 보기가 함께 있다. 폴더 제목의 + 는 만들 수 있는 것을 이름으로 보인다(`CreatePlaceMenu`). 펼칠 폴더가 없으면 화살표 자리를 비우지 않아 아이콘이 다른 줄과 나란하다. 너비는 이 브라우저에만 둔다(`shared/memo/constants/device-key.ts`). 너비를 바꾸는 선은 `AppShell` 의 `resize` 를 준 사이트에만 있다. 결과 사진: `2026-12-30-memo-sidebar-sections.jpg`, `-full`, `-phone`, `2026-12-30-memo-home-recent.jpg`.
- 고정한 보기는 앱의 주소이고 설정의 `client.pins` 에 30개까지 둔다. 이름은 주소에서 그때마다 만든다(`useAddressName`). 메모나 보기가 없어지면 보이지 않는다.
- 최근은 홈에만 있고 이 기기에서 연 순서다. 여덟 개를 보이고 더 보기로 30개까지 보인다. hub 에 `isVisited` 를 보내면 메모를 열 때마다 요청이 하나씩 생기므로 보내지 않는다.
- 라이브러리는 기기에 있는 페이지로 그린 표다. 종류, 정렬, 찾는 말이 주소에 있어서 그대로 고정할 수 있다. 데이터베이스의 행은 넣지 않는다.
- 앱을 열 때 보일 화면은 설정의 `client.startPage` 다. `/app` 을 처음 열었을 때 한 번만 옮긴다(`useStartPage`). 휴대전화에서 `/app` 은 폴더 화면이라, 되돌아온 때까지 옮기면 폴더를 볼 수 없다.

## 템플릿과 메모 확인

- 템플릿은 `isTemplate` 인 메모다. 목록, 찾기, 수에는 나오지 않고 `/app/templates` 에 있다. "템플릿으로 저장"은 hub 가 메모를 복제하고 그 사본을 템플릿으로 바꾼다. 잠긴 메모와 행은 할 수 없다. 템플릿으로 만들기는 `POST /pages` 의 `templateId` 이고 연결이 있어야 한다.
- 담당은 `ownerId`, 확인은 `verification` 이다. 누가 언제 확인했는지는 hub 가 적으므로, 바뀐 것이 없으면 `verification` 을 보내지 않는다. 기한의 그날까지는 유효하고, 지난 것은 메모와 홈에 보인다(`page-check.ts`).

## 이 기기에 둘 메모

- 고른 메모와 폴더의 id 를 이 브라우저에 두고, 동기화가 끝난 뒤 다른 것보다 먼저 하나씩 받는다(`listKeptPageIds`, `readChosenIds`). 고르지 않아도 즐겨찾기, 고정한 메모, 최근에 고친 200개는 받는다. 그림과 파일은 연 것만 남는다.
- 설정의 "이 기기에 둘 메모"는 기기의 `bodies` 만 센다(`measureBodies`). hub 에는 묻지 않는다.

## 설정

`src/widgets/memo/settings-pane`(부분마다 파일 하나), `src/features/memo/settings`(줄의 모양), `src/shared/memo/constants/settings-section.ts` 에 있다.

- 앱 전체에 적용되는 설정은 모두 이 페이지에 있다. 새 설정도 여기에 넣고 창을 따로 만들지 않는다. 메모, 폴더, 데이터베이스 하나에만 적용되는 정렬, 보기, 모양, 공유는 그 자리에 둔다.
- 다른 화면에는 그 설정으로 가는 링크만 둔다. 주소는 `createSettingsHref(부분, 설정)` 이 만든다. 부분을 열면 그 설정으로 내려가고 초점을 옮긴다.
- 목록 자리에 부분이, 본문 자리에 고른 부분이 온다. 웹훅은 목록과 웹훅 하나가 차례로 본문 자리에 온다. 휴대전화에서는 한 번에 하나씩 보인다.
- 줄은 다른 사이트의 설정과 같은 `SettingsRow` 다. 좁으면 이름, 고르는 칸, 설명이 위아래로 선다.
- 고르면 바로 저장된다. 저장 단추는 없다. 기기에만 두는 것(글자 크기, 이 브라우저의 알림, 이 기기에 둘 메모, 이 컴퓨터의 AI)은 설명에 그렇게 적는다.

## 스마트 폴더, 정렬

- 스마트 폴더는 `kind` 가 `smart_folder` 인 페이지이고 `filter` 에 조건이 있다. 나무에 들어가지 않고 사이드바의 묶음 하나에 모인다. 주소는 폴더와 같다.
- 조건은 `filter.ts` 가 기기에서 먼저 본다. 답은 맞다, 아니다, 모른다 셋이다. 모르는 메모가 하나라도 있으면 hub 에 물어 id 만 받고, 500개에서 멈춘다. 첨부, 체크리스트, 본문의 말이 그런 조건이다.
- 사이드바의 수는 hub 에 묻지 않는다. 기기에서 셀 수 없는 폴더는 한 번 연 뒤에 그때의 수를 보인다.
- 앱이 모르는 조건과 묶음은 받은 그대로 둔다. 창에는 뺄 수만 있는 줄로 나온다.
- 만드는 곳은 찾기 창과 태그 목록의 메뉴다. 찾던 조건과 낱말이 그대로 들어간다.
- 정렬은 폴더의 `style.sort` 와 `style.groupsByDate` 이고, 없으면 설정을 따른다. hub 가 `style` 을 통째로 바꾸므로 앱이 모르는 값도 함께 보낸다.
- 모든 메모와 태그의 목록에서 정렬을 바꾸면 설정의 `defaultSort` 가 바뀐다. 설정에는 차례가 없어 날짜는 최근 것부터, 제목은 가나다순이다.
- 날짜로 묶을지는 설정의 `client.groupsLists` 에 둔다. hub 의 `groupsByDate` 는 고르지 않은 것과 끈 것을 가를 수 없는데, 시안은 처음부터 묶기 때문이다.
- 제목으로 정렬하면 묶지 않는다. 만든 날로 정렬하면 만든 날로 묶고 줄에도 만든 날을 보인다.
- 설정은 바뀔 때만 `changes` 의 답에 통째로 온다. 온 적이 없으면 고른 것이 없는 것이다. 바꾸는 일은 대기열에 넣지 않아 연결이 있어야 한다.
- 새 메모의 첫 줄 모양은 hub 의 `firstLine` 이다. 웹은 제목이 따로 있어서, 제목에서 Enter 를 눌러 빈 본문으로 갈 때만 그 모양을 준다. `title` 은 고르기 전의 값이고 본문과 같다(`startText`).

## 글의 모양

- 색은 데이터베이스의 선택지와 같은 이름(`OPTION_COLORS`) 9개로만 저장한다. 테마마다 다른 값은 CSS 가 정한다. 글자는 고른 색 70%에 글자색을 섞어 두 테마에서 모두 읽힌다. 이름의 뜻은 `src/entities/memo/body/body-style.ts` 한 곳에 있고, 편집기와 배포한 페이지가 같은 `data-ink`, `data-paint`, `data-font`, `data-size`, `data-align`, `data-list-style` 을 쓴다.
- 다른 프로그램이 API 로 넣은 색(`#ff0000` 같은 값)은 보이지 않을 뿐 본문에 남는다. 다른 곳에서 복사한 글은 색과 크기를 들여오지 않고, 앱 안에서 복사한 글과 블록(콜아웃, 단, 탭, 목차, 북마크 등)은 그대로 옮겨진다.
- 칸 배경은 옮길 수 있는 블록 하나, 또는 표의 칸 하나에 들어간다. 정렬은 본문과 머리말에만 있다.
- 형광펜 단추는 이 기기에서 마지막에 고른 색을 쓴다. 고른 적이 없으면 hub 의 기본값인 노랑이다.
- 모양 복사(`Cmd+Alt+C`)와 붙이기(`Cmd+Alt+V`)는 글자의 꾸밈, 줄의 종류와 정렬, 칸 배경을 옮긴다. 링크는 옮기지도 지우지도 않는다.
- 콜아웃, 단, 탭은 커서가 있는 블록을 감싼다. 목록은 통째로, 표의 칸 안에서는 그 칸의 글만 감싼다. 단은 2~5개이고 둘에서 하나를 지우면 틀이 풀린다. 768px 보다 좁으면 단이 아래로 쌓인다.
- 탭은 편집기의 상태(`body-layout/tabs.ts`)로 하나만 보인다. 누른 탭이나 커서가 들어간 탭이 열리므로, 찾기나 되돌리기로 간 곳이 가려지지 않는다. 어느 탭이 열렸는지는 저장하지 않는다. 인쇄와 예전 판, 배포한 페이지는 모든 탭을 보인다.
- Tiptap 의 React 블록은 꾸밈(decoration)만 바뀌면 다시 그리지 않는다. 그래서 열린 탭은 `useEditorState` 로 읽는다.
- 체크리스트 도구는 커서가 있는 목록에, 목록 밖이면 메모의 모든 목록에 쓴다. "체크한 항목을 아래로" 설정은 hub 의 `sortsCheckedItems` 다.
- 접기 단추는 본문의 가장 바깥 머리말에만 있다.
- 블록의 배치를 정하는 CSS 는 `:where` 로 감싸 힘을 낮춘다. 그렇지 않으면 접은 제목 아래의 목록과 닫은 탭의 `display: none` 을 이긴다.

결과 사진: `2026-12-30-memo-style.jpg`, `-style-open`, `-style-tools`, `-style-dark`, `-style-contents`, `-style-phone`.

## 편집 도구

`src/features/memo/body-editor`, `find`, `detected`, `backlink`, `table` 에 있다.

- `[[`, `>>`, `@` 로 메모를 부른다. 이름이 없으면 같은 폴더에 새 메모를 만들어 부른다. 본문에는 메모의 id 만 남으므로 이름을 바꾸면 함께 바뀐다. `@` 는 사람, 날짜, 메모를 함께 찾는다.
- 블록 링크는 `/app/p/<메모>#<블록>` 이다. hub 가 이 모양에서만 블록을 읽으므로 쿼리를 붙이지 않는다. `#` 가 바뀌어도 Next 의 라우터는 알리지 않아 `openHref` 가 `hashchange` 를 낸다.
- "이 메모를 가리키는 곳"은 펼칠 때에만 hub 에 묻는다. 메모를 읽는 것만으로 서버를 부르지 않으려는 것이다.
- 주소 하나만 붙이면 그대로, 제목, 화면, 북마크를 고르는 칸이 나온다. 화면은 펼칠 수 있는 곳에만 나온다. 사이트의 제목은 고른 뒤에만 묻는다. 이 앱의 메모 주소면 메모 이름으로 바꾼다.
- 글로만 된 Markdown 을 붙이면 블록이 된다. 모양(HTML)이 함께 오거나, Shift 를 누르고 붙이거나, 코드 안이면 그대로 둔다. 읽는 코드는 처음 붙일 때 받는다.
- 메모 안에서 찾기는 `Cmd(Ctrl)+F` 다. 접힌 머리말과 닫힌 글 속의 것도 열어 보인다. 모두 바꾸기는 되돌리기 한 번으로 돌아간다. 동기화 블록의 사본은 다른 메모의 글이라 찾지 않는다.
- 여러 블록은 `BlockRange`(`block-range.ts`)로 고른다. Esc 로 커서의 블록을, 방향키로 옆 블록을, Shift 와 함께면 여러 개를 고른다. 손잡이를 Shift 와 함께 눌러도 된다. 손잡이의 메뉴와 끌기, 복제와 옮기기 단축키는 고른 것 모두에 쓴다. 다른 사람이 고른 블록을 지우면 가까운 글의 커서가 된다.
- 다른 메모로 옮기기는 hub 의 `blocks/move` 가 한다. 두 문서를 한꺼번에 고쳐야 하기 때문이다. 기다리던 글을 먼저 보내고, 한 번에 100개까지다. 잠긴 메모에는 없다.
- 표의 손잡이는 커서가 있는 행과 열에 나온다. 머리 행과 머리 열은 자리를 지키고, 다른 행과 열도 그 앞으로 가지 못한다. 글로 바꾸면 칸 사이에 탭이 들어가고, 고른 줄로 표를 만들 때는 모든 줄에 있는 탭, 세로줄, 쉼표로 칸을 나눈다.
- 날짜와 전화번호는 본문을 바꾸지 않고 밑줄만 긋는다. 누르면 날짜 블록으로 바꾸기, 일정 만들기, 전화 걸기가 나온다. "내일" 처럼 낱말만 있으면 알아보지 않고 시각이 함께 있어야 한다.
- 단축키는 메모(macOS)와 Notion 가운데 고른다. hub 의 `client.shortcuts` 에 있다. 띄어쓰면 태그로 바꾸기는 `detectsTags` 다.

결과 사진: `2026-12-30-memo-tools.jpg`, `-tools-find`, `-tools-link`, `-tools-blocks`, `-tools-table`, `-tools-detected`, `-tools-phone`.

## 수식, 코드, 다이어그램, 넣은 화면, 지도

`src/features/memo/math`, `code`, `embed`, `map` 에 있다. 본문의 구조는 hub 의 버전 4 다(`BODY_SCHEMA_VERSION`). 버전 4 는 지도 블록의 `placeId` 다. 낮은 버전을 아는 화면이 그보다 높은 버전의 메모를 고치면 hub 가 `MEMO_CLIENT_OUTDATED` 를 답하고, 앱은 읽기만 하며 새로 고치라고 한다.

- 내용을 물어야 하는 블록(수식, 임베드, 지도)은 `insertUnfinished` 로 넣는다. 넣은 사람의 화면에서만 칸이 저절로 열린다. 비워 둔 채 닫으면 블록이 사라진다. 고른 블록(`NodeSelection`)인지로 열지 않는다. 브라우저가 선택을 다시 알리면 칸이 닫히기 때문이다.
- 수식은 KaTeX 다. 주소와 그림을 넣는 명령은 막는다(`trust: false`). 틀린 수식은 쓴 글자가 색으로 나온다. 줄 안의 수식은 `$$x$$` 로 쓴다. 달러 하나는 돈의 표시와 구별할 수 없어 쓰지 않는다.
- 코드의 색은 본문을 바꾸지 않는 장식이다. 언어가 있는 코드가 처음 나올 때 `highlight-code` 를 받고, 바뀐 블록만 다시 읽는다. 2만 자가 넘으면 색을 넣지 않는다. 색은 `memo-body.css` 가 글자색과 같은 방법으로 정한다.
- `mermaid` 코드는 그림으로 그린다. 파일 하나(2.6MB)로 된 배포본을 처음 그릴 때 받는다. 나눈 배포본은 조각이 수백 개라 서비스 워커의 목록이 커진다. 이 파일은 `leftOutMark` 로 목록에서 빼므로, 한 번도 그리지 않은 기기에서 연결이 없으면 코드만 보인다. 색은 `.memo-diagram` 의 CSS 변수로 준다.
- 임베드는 `createEmbedSource` 가 아는 곳(YouTube, Vimeo, Google Maps, Figma, Spotify, CodePen)만 펼친다. 주소를 그대로 `iframe` 에 넣지 않고 정해 둔 모양으로 다시 만든다. 곳을 더하면 `EMBED_ORIGINS` 에도 더해야 CSP 가 받는다. YouTube 는 쿠키를 두지 않는 주소를 쓴다. Gist 는 스크립트로만 펼칠 수 있어 북마크로 둔다.
- 지도 블록은 데이터베이스의 지도와 같은 `MapCanvas` 와 장소 칸을 쓴다.
- 글의 방향은 보통 글자를 보고 정한다(`unicode-bidi: plaintext`). 글 꾸미기에서 고르면 `dir` 에 남는다. 오른쪽 정렬은 방향과 관계없이 오른쪽이다.
- 배포한 메모에서는 수식과 코드의 색을 서버가 그린다. 다이어그램과 지도만 브라우저가 그린다.

결과 사진: `2026-12-30-memo-math.jpg`, `-code`, `-code-dark`, `-embed`, `-code-phone`.

## trend 북마크 인용

`src/features/article-picker`(고르는 창), `src/entities/hub-article`(북마크와 기사 읽기, 요약), `src/features/bookmark-card`(카드)

- 빗금 메뉴와 더하기 메뉴의 "내 북마크에서 인용하기" 가 trend 에 저장한 북마크를 보인다. 고르면 제목, 요약, 출처가 있는 카드가 들어간다.
- 새 블록을 만들지 않고 북마크 블록(`bookmark`)에 넣는다. 그래서 본문의 구조와 `BODY_SCHEMA_VERSION` 이 그대로이고 옛 화면과 앱도 읽는다.
- 카드는 제목, 요약, 주소의 사본을 갖는다. trend 에서 북마크나 기사가 지워져도 남고, 원문이 바뀌어도 바뀌지 않는다.
- 요약은 고른 뒤 기사 하나를 받아 브라우저에서 만든다(`summarize-article.ts`). 본문의 앞 200자이고 머리말, 코드, 표는 뺀다. AI 를 부르지 않는다. 기사를 받지 못하면 카드를 넣지 않고 알린다.
- 찾기는 받은 북마크의 제목과 출처에서만 한다. hub 에 북마크를 찾는 주소가 없다. 맞는 것이 없으면 다음 쪽을 이어 받는다.
- Markdown 으로는 첫 줄이 `[제목](주소 "bookmark")` 인 인용이 된다. 다른 프로그램에서는 링크가 있는 인용으로 보이고, 다시 가져오면 카드로 돌아온다. hub 의 `markdown.rs`, `parse.rs` 와 웹의 `write-markdown.ts`, `read-html.ts` 가 같은 모양을 쓴다.

결과 사진: `2026-12-31-memo-quote-slash.jpg`, `-quote-picker`, `-quote-bookmark`.

## 편집 이력

`src/entities/memo/history`, `src/features/memo/body-compare`, `src/features/memo/version-commands` 에 있다.

- 목록 자리에 이력이, 본문 자리에 고른 시점이 온다. 53rem 보다 좁으면 이력, 시점을 차례로 본다. 이력은 hub 에만 있어 연결이 필요하다.
- 이력을 열 때 방금 쓴 글의 시점을 먼저 남긴다. 그래야 조금 전에 고친 것도 이력에 있다.
- 앱에서 쓴 것(`edited`)은 시점이 말해 주므로 줄로 보이지 않는다. 토큰으로 밖에서 고친 것만 보인다. 앱이 모르는 종류의 줄은 뺀다.
- 견주는 일은 브라우저가 한다. 두 시점의 문서를 받아 같은 블록끼리 짝을 짓고, 목록과 표는 항목과 행까지 들어가 견준다. 블록의 id 는 보지 않는다. 짝을 지을 수가 400만을 넘으면 첫 변화와 마지막 변화 사이를 모두 바뀐 것으로 본다.
- 줄 수(`+2 -1`)는 한 번 연 시점에만 보인다. 목록을 열 때 시점마다 문서를 받지 않으려는 것이다.
- "사람마다 색으로"는 줄마다 처음 나온 시점을 찾아 그 시점을 남긴 사람의 색을 입힌다(`find-authors.ts`). hub 는 글자마다 쓴 사람을 주지 않으므로 시점의 `userName` 으로 가린다. 함께 쓴 글은 시점을 남긴 한 사람의 색이 된다. 시점마다 문서 전체를 받으므로 20개까지만 거슬러 가고, 모든 줄의 사람을 찾으면 더 받지 않는다. 시점을 남긴 사람이 둘 이상일 때만 스위치가 나온다.
- 되돌리면 hub 가 지금 문서를 `restore` 시점으로 먼저 남긴다. 바로 뒤의 되돌리기는 그 시점을 다시 되돌린다.
- 이름을 붙인 시점은 hub 가 저절로 지우지 않는다.

## 보관과 휴지통

- 보관은 폴더와 메모에 모두 있고 아래에 있는 것을 함께 보낸다. 대기열로 가므로 연결이 없어도 된다. 사이드바에는 보관한 것이 있을 때만 나온다.
- 휴지통의 완전히 지우기와 비우기는 되돌릴 수 없어 대기열에 넣지 않는다. 기다리던 변경을 먼저 보내고, hub 가 답한 뒤에 목록에서 뺀다. 연결이 없으면 하지 않는다.
- 30일이 지난 것은 목록에서 빠질 뿐 저절로 지워지지 않는다. 그 수를 휴지통 위에 알리고, 비우면 함께 지운다.

## 웹에 배포

`src/entities/memo/publication`, `src/features/memo/publication`, `src/features/memo/public-body`, `src/widgets/memo/public-page` 에 있다.

- 배포는 hub 가 하므로 연결이 있어야 한다. 기다리던 글을 먼저 보낸 뒤에 배포한다.
- hub 는 배포의 설정을 통째로 바꾼다. 빠진 값은 처음 값으로 돌아가므로 받은 것을 모두 함께 보낸다. `slug` 만 빠지면 그대로 남는다.
- 배포한 뒤에는 저장 버튼이 없다. 스위치와 날짜는 바로 바뀌고, 주소만 "주소 바꾸기"를 눌러야 바뀐다. 이전 주소가 바로 닫히기 때문이다.
- 끝나는 날은 기기의 시간대로 그날의 끝이다.
- 본문 위의 "배포됨"은 메모나 그 위의 것이 `isPublished` 일 때만 배포의 목록을 물어 그린다. 하위 페이지에는 위와 함께 공개된다고 적는다.
- 보는 사람의 화면은 서버에서 그린다. 편집기를 싣지 않고 `public-body` 가 노드를 직접 그린다. 모양은 편집기와 같은 `memo-body.css` 를 쓴다. 본문에 새 노드를 더하면 여기에도 더한다. 모르는 노드는 그리지 않는다.
- 이 화면은 저장해 두지 않는다. 배포를 멈추면 다음 요청부터 404 다. hub 가 배포하지 않은 메모의 제목, 멘션, 알림을 빼고 준다.
- 첨부는 `/api/memo/public/<주소>/files/<id>` 에서 읽는다. hub 가 R2 의 짧은 주소로 보낸다.
- 로그인한 사람만 보는 메모는 401 을 받아 로그인으로 보내고 돌아온다.
- 배포한 사람이 밝기를 정하면 그 화면만 `data-theme` 으로 덮는다. 전체 테마는 바꾸지 않는다.
- 검색 엔진은 `/p/` 만 읽을 수 있고, "검색 엔진에 보이기"를 켠 것만 `index` 와 sitemap 에 나온다.
- 복제한 메모에는 첨부가 따라오지 않는다.
- 대표 그림은 hub 에 다 올라간 뒤에 저장한다. hub 에 없는 파일의 id 는 받지 않는다. 제목과 설명은 칸을 떠날 때 저장하고, 비우면 메모의 제목을 쓴다.
- 배포한 데이터베이스는 앱의 보기 부품(`ViewContent`)으로 그린다. `VisitorStoreProvider` 가 받은 행만 든 저장소를 주고, 이 저장소는 시작하지 않으므로 기기에 아무것도 남기지 않고 hub 에 묻지도 않는다. 새 부품이 보기 안에서 hub 를 부르면 로그인하지 않은 사람에게는 실패하므로 `VisitorContext` 를 본다.
- 행은 `POST /public/<주소>/query/<보기>` 로 받는다. 보기의 조건과 정렬은 hub 가 적용하고 알려 주지 않는다. 그래서 받은 순서를 그대로 쓴다. 한 번에 100개씩 이어 받고 1,000개에서 멈춘다. 사람은 id 대신 이름으로 온다. 버튼 속성은 보이지 않는다.
- 다른 사이트에 끼우는 주소는 `/embed/<주소>` 다. 이 주소만 `frame-ancestors *` 이고 `X-Frame-Options` 가 없다. 로그인이나 복제처럼 누르면 바뀌는 것을 여기에 두지 않는다. 링크는 모두 새 탭에 연다. 로그인한 사람만 보는 메모는 404 다.
- 조회 수는 방문자의 화면이 열린 뒤 `POST /public/<주소>/views` 를 한 번 보내서 센다. 주인에게는 날마다의 수만 보이고 누가 봤는지는 남기지 않는다.

![배포한 데이터베이스](../images/2026-12-30-memo-publication-database.jpg)

![배포한 데이터베이스의 보드](../images/2026-12-30-memo-publication-board.jpg)

![배포한 행의 페이지](../images/2026-12-30-memo-publication-row-phone.jpg)

![다른 사이트에 끼운 모습](../images/2026-12-30-memo-publication-embed.jpg)

![조회 수, 보일 제목과 그림, 끼워 넣는 코드](../images/2026-12-30-memo-publication-panel.jpg)

## 웹훅

`src/entities/memo/webhook`, `src/features/memo/webhook`, `src/widgets/memo/webhooks-pane` 에 있다. 설정 페이지의 한 부분이다.

- 본문 자리에 웹훅의 목록이 오고, 하나를 고르면 그 자리에 설정과 보낸 기록이 온다.
- 비밀은 만들 때와 새로 만들 때 한 번만 온다. 앱은 어디에도 저장하지 않는다. 복사하지 않고 닫으려 하면 한 번 더 묻는다.
- 범위는 만들 때만 고른다. hub 가 바꾸는 것을 받지 않는다. 고를 수 있는 것은 폴더와 "모든 메모"다.
- 앱이 모르는 사건은 이름 그대로 보이고, 고칠 때도 빼지 않는다.
- 보낸 기록은 hub 가 상태로 거른다. 보내는 중(`sending`)은 몇 초뿐이라 모두 보기에만 있다.
- 보낸 기록은 저절로 새로 읽지 않는다. 시험 보내기와 다시 보내기 뒤, 그리고 새로 읽기를 누를 때 읽는다.

## 질문하기

`src/entities/memo/ask`, `src/features/memo/ask`, `src/widgets/memo/ask-pane` 에 있다. 헤더의 단추와 `Cmd J` 로 연다. 내 메모를 보고 있으면 옆 칸에, 아니면 `/app/ask` 에 열린다. 잠긴 메모와 남의 메모에서도 `/app/ask` 다. 휴대전화에는 헤더가 없어서 본문 막대에도 단추가 있다.

- 대화의 id 는 브라우저가 짓는다. hub 에 없는 id 의 주소는 아직 묻지 않은 새 대화다. 첫 질문을 보낼 때 hub 에 만든다. 같은 id 로 다시 만들어도 하나다.
- 도는 답은 `createAskRuns` 가 화면 밖에서 갖고 있다. 다른 화면으로 가도 답이 이어지고, 끝나면 대화의 캐시에 붙는다. 멈추면 hub 에는 아무것도 남지 않고 질문은 입력 칸으로 돌아온다.
- hub 의 사건은 `sources`, `delta`, `done` 이다. `delta` 를 이은 글에는 없는 번호가 있을 수 있어 끝나면 `done` 의 글로 바꾼다. SSE 를 읽는 코드는 `src/shared/api/event-stream.ts` 에 있고 다른 사이트의 AI 대화도 이것을 쓴다.
- 답의 `[2]` 는 `#memo-source-2` 링크로 바꿔 그리고 누름을 가로챈다. 코드 안의 것과 출처가 없는 번호는 그대로 둔다. 그림은 글자만 남긴다. 그림의 주소로 글이 새어 나갈 수 있기 때문이다.
- 번호를 누르면 메모가 그 블록에서 열리고, 인용한 글이 이어지는 블록까지 색이 칠해진다. 색은 CSS 의 `::highlight` 로 칠해서 본문을 고치지 않는다. 1024px 보다 좁으면 옆 칸을 닫고 메모만 보인다.
- "메모로 저장"과 "이 메모에 넣기"는 번호를 빼고 끝에 출처의 링크를 적는다. hub 의 Markdown 으로 쓰기(`POST /pages`, `PATCH /pages/{id}/markdown`)를 쓰므로 연결되어 있어야 한다.
- 답 위의 한 줄은 hub 가 주는 `usedVectors` 와 `coverage` 로 정한다. 메모 하나를 골라 물었는데 24,000자를 넘어 다 읽지 못했으면(`cut`) "메모가 길어 일부만 읽었습니다", 뜻으로 찾지 못했으면 "글자로만 찾았습니다" 다. 메모 하나를 모두 읽었으면(`whole`) 아무것도 붙이지 않는다. 지난 답에도 붙고, hub 가 적어 두기 전(2026-12-30)의 답에는 없다. 이 컴퓨터의 AI 가 쓴 답은 `prompt` 에서 받은 두 값을 `answers` 로 돌려준다.
- 범위는 모든 메모, 지금 메모, 폴더, 태그 하나다. 다른 프로그램이 정한 범위는 "다른 범위"로 보이고 바꾸기 전에는 그대로 둔다.

결과 사진: `2026-12-30-memo-ask-cut.jpg`.

### 답을 쓰는 AI

설정 페이지의 AI 부분이다.

- Claude, OpenAI, Codex, Ollama Cloud 는 hub 의 AI 연결(`/api/ai/providers`)을 쓴다. gumyo.net 의 관리 화면, 여행, R-BMS 와 같은 연결이다. Claude, OpenAI, Ollama 는 메모에서 API 키로 잇고, ChatGPT 로그인인 Codex 는 관리 화면으로 보낸다. 키는 요청에만 있고 캐시에 남지 않는다.
- 이 컴퓨터의 AI 는 OpenAI 의 모양(`/v1/models`, `/v1/chat/completions`)으로 말한다. 주소, 키, 모델은 이 브라우저의 `localStorage` 에만 있고 로그아웃하면 지운다. hub 에서 질문의 글(`prompt`)을 받아 직접 묻고, 답을 `answers` 로 보낸다.
- 주소는 `http://localhost` 와 `http://127.0.0.1` 만 받는다. https 화면에서 다른 http 주소는 브라우저가 막고, CSP 도 이 둘만 연다. Safari 는 이 둘도 막는다. 서버에서 이 사이트의 접속(CORS)을 허용해야 한다. Ollama 는 `OLLAMA_ORIGINS` 다.
- 뜻으로 찾기는 `/api/memo/rag/settings` 의 `indexer` 다. 켤 때 글이 준비하는 서버로 간다고 묻는다.

### 옆 칸

`SidePane`(`src/features/memo/side-pane`)은 본문 옆 320px 이다. 1024px 부터 본문 옆에 서고, 좁으면 위를 덮고, 휴대전화에서는 아래에서 올라온다. 열려 있으면 1440px 보다 좁을 때 사이드바를 접고, 1280px 보다 좁을 때 목록을 숨긴다. 댓글도 여기에 놓는다.

## 데이터베이스

`src/entities/memo/database`, `src/features/memo/database`, `src/widgets/memo/database-pane` 에 있다. 데이터베이스는 폴더 나무에 폴더와 함께 서고, 누르면 목록과 본문의 자리를 모두 쓴다. 행은 메모이고 `sourceId` 가 있다.

- 표(source), 보기, 행의 값은 모두 `/changes` 로 받아 기기에 둔다. 표는 기기의 자료로 그리므로 연결이 없어도 열리고, 넘기거나 정렬할 때 hub 에 묻지 않는다.
- 값(`value.set`), 새 행(`page.create`), 보기의 모양(`view.update`)은 대기열로 간다. 표, 속성, 선택지, 보기를 더하고 지우는 것은 연결이 있어야 한다. 두 기기가 따로 바꾸면 값의 뜻이 달라지기 때문이다. hub 의 답은 `store.receiveStructure` 가 받는다.
- 행은 "모든 메모"와 폴더의 목록에 나오지 않는다. 태그, 스마트 폴더, 찾기, 휴지통에는 나온다. 행을 다른 폴더로 옮기면 보통 메모가 된다.
- 주소는 `/app/p/{id}?view=&row=` 다. `row` 는 옆에 연 행이다. 1024px 보다 좁으면 행이 표의 자리를 쓴다. `/app/p/{행}` 은 행만 연다. `in` 이 붙으면 그 목록에서 연 보통 메모처럼 보인다.
- 표는 36px 의 줄 가운데 화면 가까이 있는 것만 그린다. 줄바꿈을 켠 열이 있으면 그려진 줄의 높이를 재어 두고 그것으로 자리를 잡는다(`useRowWindow`). 역할은 `grid` 이고 Tab 은 한 칸에만 멈춘다. 화살표, `Home`, `End`, `Cmd` 와 화살표로 옮기고, Shift 로 여러 칸을 고르고, Enter 나 글자로 고치고, Delete 로 비운다. `Cmd Enter` 는 행을 연다.
- 글자로 고치기를 시작할 때는 `flushSync` 로 칸을 먼저 열어 초점을 옮긴다. 그래야 한글의 첫 자모가 칸 안에서 시작한다.
- 복사와 붙여넣기는 스프레드시트의 탭 글자를 쓴다. 한 칸을 붙이면 고른 칸을 모두 채우고, 줄이 모자라면 새 행을 만든다. 500줄까지 받는다. 여러 칸을 바꾸면 8초 동안 되돌릴 수 있다.
- hub 의 새 보기는 `config.properties` 가 비어 있고 모든 속성을 보인다. 한 번 고르기 시작하면 거기 없는 속성은 숨는다. 그래서 새 속성을 더할 때 지금 보기에도 함께 넣는다.
- 속성의 종류를 바꾸기 전에 `POST /properties/{id}/type` 으로 잃는 값을 세어 보인다. 선택지의 이름을 다른 선택지와 같게 하면 hub 가 둘을 합친다.
- 보기의 순서는 `createPositionBetween` 으로 정한다. hub 의 `fractional_index` 와 같은 표기다.
- 구조를 잠그면(`isReadOnly`) 값만 고칠 수 있다.
- 거르기, 정렬, 묶기, 계산은 모두 기기의 행으로 한다. hub 의 `/rows` 를 부르지 않는다. 규칙은 `row-filter`, `row-sort`, `row-group`, `row-calculation`, `row-period` 에 있고, hub 의 `src/memo/filter/property.rs` 와 `source/query.rs` 와 뜻이 같아야 한다. 한쪽을 바꾸면 다른 쪽도 본다.
- 속성의 종류에 맞지 않는 조건은 없는 것으로 친다. 그래서 속성의 종류를 바꿔도 보기가 비지 않는다. 앱이 모르는 조건도 지우지 않고 남겨 둔다.
- 거르기와 정렬을 바꾸면 `preference.set` 으로 나에게만 남는다. "모두에게 저장"을 누르면 보기의 `config` 로 옮기고 `preference` 를 비운다. 잠긴 데이터베이스에서도 나에게만 거를 수 있다. 다 적지 않은 조건은 화면에만 두고 보내지 않는다(`pickCompleteRules`).
- 새 행은 조건이 값 하나를 가리키면 그 값으로 만든다(`createFittingValues`). 그래도 조건에 맞지 않는 새 행은 다른 보기로 갈 때까지 보인다.
- 선택지로 묶으면 행이 없는 선택지도 묶음이 된다. 선택지가 여러 개인 행은 여러 묶음에 나온다. 값이 없는 묶음은 거꾸로 놓아도 맨 뒤다.
- 보드는 묶을 속성을 정하지 않았으면 상태, 선택, 여러 선택, 체크박스의 순서로 스스로 고른다. 카드를 다른 열로 옮기면 그 열의 값이 되고, 정렬이 없으면 놓은 자리도 남는다(`createCardSteps`). 끌지 않고 옮기는 길은 카드의 메뉴에 있다.
- 묶은 표는 묶음마다 `grid` 가 하나씩이고 함께 넘어간다. 보드의 열은 25장, 목록과 갤러리는 100개씩 더 보인다.
- 조건 색은 위에 있는 규칙이 이긴다. 칸에 붙은 색이 행의 색보다 앞선다.
- 캘린더와 타임라인은 `row-bars` 가 행을 막대로 바꾼 것을 그린다. 날짜 속성을 정하지 않았으면 고칠 수 있는 첫 날짜 속성을 쓴다. 끝나는 날은 그 날짜의 끝이거나 따로 고른 속성이다. 날짜가 없는 행은 위 막대의 "날짜 없음"에 있다.
- 막대를 끌면 날짜를 하루 단위로 옮기고, 끝을 끌면 기간이 바뀐다. 시각은 그대로 둔다. 손가락으로는 화면을 넘겨야 하므로 끌지 않고, 행의 메뉴에 하루 앞당기기, 미루기, 늘리기, 줄이기가 있다. 만든 날처럼 고칠 수 없는 날짜로 볼 때는 옮길 수 없다.
- 캘린더의 한 주에는 네 줄까지 보이고 나머지는 "n개 더"로 편다. 캘린더는 묶지 않는다.
- 타임라인은 눈금마다 정한 기간만 그린다(`TIMELINE_SCALES`). 그 밖에 있는 행에는 그 날로 가는 단추가 있다. 짧은 막대의 글은 막대 옆에 쓴다.
- 관계는 `relation.change` 로 더하고 뺀 것만 보낸다. 다른 기기가 함께 고친 것을 지우지 않기 위해서다. 저쪽에서 거꾸로 보이는 속성(`mirrorOf`)도 기기에서 바로 바꾼다(`changeRelations`). hub 의 `source/relation.rs` 와 뜻이 같아야 한다. 휴지통의 행은 칩과 롤업에서 뺀다.
- 롤업과 수식은 `createMadeReader` 가 결과의 종류를 가진 속성(`madeBy`)으로 바꾼다. 그래서 거르기, 정렬, 묶기, 계산, 보기는 이 둘을 따로 알지 않는다. 속성을 고치는 대화 상자는 바꾸기 전의 속성을 쓴다.
- 롤업은 기기에 있는 행으로 바로 센다. 수식과, 수식이나 파일의 이름을 읽는 롤업만 hub 의 `/sources/{id}/query` 로 100개씩, 1,000개까지 받는다. 보내지 않은 바꾸기가 없고 `seq` 가 올라갔을 때만 다시 받고, 그동안 앞의 값을 보인다. 주기로 묻지 않는다.
- 수식은 hub 에 속성의 id 로 저장되고 화면은 이름으로 보인다(`nameProperties`). 쓰다가 0.3초 쉬면 `/formulas/check` 로 오류의 자리와 고른 행의 결과를 보인다. 오류의 글은 hub 가 한국어로 준다.
- 템플릿은 `isTemplate` 이 켜진 행이다. 표, 관계, 계산에는 나오지 않는다(`listTemplates`). 새 행 단추 옆의 메뉴에서 고르면 hub 의 `POST /pages` 가 본문과 값을 베낀다. 본문을 베끼는 일이 hub 에 있으므로 연결이 있어야 하고, 기기에 있는 바꾸기를 먼저 보낸 뒤 만든다. 연결이 없으면 알리고 빈 행을 권한다.
- 기본 템플릿은 표의 `settings.defaultTemplateId` 이고 "새 행" 단추, 표의 마지막 줄, 묶음의 머리, 보드의 열, 캘린더의 날, 하위 항목 추가가 모두 따른다(`startRow`). 묶음과 날짜의 값은 템플릿의 값보다 앞선다. 붙여넣기만 빈 행을 만든다. 여러 줄을 한꺼번에 만들기 때문이다. 만드는 날, 만드는 때, 만드는 사람은 `settings.templates[템플릿][속성]` 의 `today`, `now`, `me` 이고, 행을 만들 때 hub 가 값을 넣는다. `settings` 의 모르는 값은 지우지 않는다.
- CSV 는 기기가 줄을 나누고 hub 가 값을 읽는다. 500줄이나 900KB 씩 나눠 차례로 보내고 첫 줄을 조각마다 붙인다. UTF-8 이 아니면 EUC-KR 로 읽는다. 중간에 멈추면 이미 더한 행은 남고 그 수를 알린다. CSV 로 받기는 지금 보기의 거르기와 정렬을 따른다.
- 하위 항목, 의존 관계, 할 일은 표의 `settings` 에 있고 "모양"의 "관계, 할 일, 스프린트"에서 켠다. 새로 만들면 같은 표를 가리키는 관계 속성이 두 쪽으로 생긴다. 끄면 속성은 남고 `settings` 만 비운다.
- 행 페이지의 배치는 표의 `settings.page` 에 있다. `pinned` 의 속성 4개까지는 고른 순서대로 제목 아래에 크게 보이고, `place` 가 `side` 면 나머지가 본문 옆에 온다. 본문 옆은 행을 전체 화면으로 열고 화면이 `xl` 이상일 때만이다. 옆에 연 행과 좁은 화면에서는 늘 본문 위다.
- 스프린트는 다른 표의 행이다. 표의 `settings.sprints` 가 그 행으로 가는 관계와, 그 표의 기간과 상태를 가리킨다. 상태의 묶음이 "진행 중"인 것이 현재, "시작 전"인 것 가운데 가장 이른 것이 다음, "완료"인 것 가운데 가장 늦은 것이 지난 것이다. 읽는 곳은 `src/entities/memo/database/sprints.ts` 하나다.
- 스프린트를 시작하고 끝내는 것은 사람이 누를 때 화면이 한다. 서버의 정기 작업은 없고, 기간이 지나도 저절로 끝나지 않는다. 끝낼 때 남은 일을 다음으로 옮기거나 빼거나 그대로 두고, 다음이 없으면 같은 길이로 만든다. 모두 보통 행의 변경이라 연결이 없어도 되고 한 번에 되돌린다.
- 막대의 "현재", "다음", "지난", "백로그"는 그 화면에서만 가린다. 보기의 조건은 바꾸지 않는다. 가린 채로 만든 행은 그 스프린트에 들어간다.
- 하위 항목은 표와 리스트에서만 나무로 보인다(`createRowLines`). 위의 행이 조건에 맞지 않아 보이지 않으면 스스로 선다. 접은 행은 이 브라우저에 남는다. 접어도 열 아래의 계산은 모든 행을 센다. 표에서는 `Alt` 와 왼쪽, 오른쪽 화살표로도 접고 편다. 스스로의 아래로 넣는 것은 hub 가 거절한다.
- 의존 관계는 타임라인의 화살표다. 먼저 끝날 행보다 일찍 시작하면 붉게 보인다. 날짜를 바꾼 뒤 기다리는 행을 옮기는 일은 hub 가 하고 `/changes` 로 온다. 그래서 연결이 없을 때는 옮긴 행만 움직인다.
- 내 할 일(`/app/tasks`)은 기기의 행으로 만든다(`listTasks`). hub 의 `/my-tasks` 와 뜻이 같아야 한다. 할 일로 정한 표가 하나라도 있을 때만 사이드바에 보인다. 끝내면 완료 묶음의 첫 선택지나 켠 체크박스가 된다.
- 메모 안의 보기는 `pageLink`, `childPage` 블록의 id 를 `blockId` 로 가진 보기다(`listEmbeddedViews`). 본문에는 데이터베이스의 id 만 있고 보기는 hub 의 표에 있다. 그래서 고른 보기, 거르기, 모양은 데이터베이스의 보기와 따로다. 보기가 하나도 없으면 그 블록은 링크다. 블록을 복제하면 id 가 바뀌어 링크가 된다.
- 편집기는 `widgets` 를 알지 못하므로 화면이 `EmbeddedDatabaseContext` 로 그리는 함수를 준다. 동기화 블록의 사본 안에서는 비운다. 보기의 안에서 일어난 일은 편집기가 받지 않는다(`stopEvent`). 겉에는 `memo-apart` 가 있어 본문의 표와 목록 모양을 따르지 않는다.
- `/데이터베이스` 로 넣을 때는 보기를 먼저 만들고 블록을 넣는다. 거꾸로 하면 잠깐 링크로 보인다. 새로 만든 데이터베이스는 그 메모의 아래에 있고, 폴더 나무에는 메모가 있는 폴더 아래에 선다.
- 표와 목록은 블록 손잡이의 메뉴로 데이터베이스가 된다. hub 의 `/pages/{id}/blocks/{blockId}/convert` 가 본문을 바꾸므로 기기에 있는 바꾸기를 먼저 보낸다. 바로 위의 제목이 이름이 되고 200줄까지다. 동기화 블록 안에서는 할 수 없다.
- 속성의 기본값은 `config.default` 다. 새 행에만 넣고 있는 행은 바꾸지 않는다. hub 는 없는 선택지를 가리키는 기본값을 거절하므로 선택지를 먼저 저장하고 기본값을 보낸다(`cleanDefault`). 종류를 바꾸면 hub 가 `config` 를 비우므로 기본값은 종류를 저장한 다음에 정한다.
- 확인 속성(`verification`)은 기한만 보낸다. 누가 언제 확인했는지는 hub 가 적고, 다른 사람의 이름으로는 확인할 수 없다. 기한이 지났는지는 기기가 오늘 날짜로 정한다(`isVerificationOver`). 확인한 때로 정렬하고, 비었는지로만 거르고, 묶을 수는 없다.
- 행의 값에는 관계가 100개까지만 온다(`RELATED_SHOWN`). 100개가 차 있으면 열어 본 행에 "이어진 행 더 보기"가 나오고, 누를 때만 `GET /pages/{id}/values/{propertyId}` 로 이어서 받는다.
- 수식의 결과를 받을 때마다 표마다 하나씩 기기의 `meta` 에 남긴다(`hub-values:{표}`). 연결이 없거나 아직 답이 없을 때 그것을 보인다(`useKeptValues`). 표가 없어지면 함께 지운다.
- 표는 행과 함께 다른 데이터베이스로 옮긴다(`POST /sources/{id}/move`). 하나 남은 표, 다른 사람의 데이터베이스, 잠긴 데이터베이스로는 옮길 수 없다. 원래 데이터베이스에서 그 표를 보이던 보기는 남고, 옮긴 곳에는 hub 가 보기를 만든다.
- 보드의 가로 묶음은 보기의 `config.subgroup` 이다. 차트의 색 나누기와 같은 자리를 쓴다. 카드를 다른 줄로 끌면 열과 줄의 값을 한 번에 보낸다(`createCardSteps`). 둘 가운데 하나라도 넣을 수 없는 값이면 옮기지 않는다.
- 정렬하지 않은 표, 리스트, 갤러리에서는 행을 끌어 순서를 바꾼다(`RowDragArea`). 표는 줄 앞의 손잡이로 끌고 휴대전화에서는 행의 메뉴로 옮긴다. 하위 항목은 같은 행의 하위 항목끼리만 자리를 바꾼다. 묶은 보기에서는 묶음 안에서만 옮긴다.
- 카드 전체가 링크가 아니라 제목의 링크가 카드를 덮는다. 그래서 버튼 속성을 카드와 리스트에서도 누를 수 있다.
- 카드 그림은 표지, 본문의 첫 그림(`digest.imageId`), 파일 속성 가운데 고른다. 다른 사이트의 주소로 된 표지는 보이지 않는다. CSP 가 우리 서버의 그림만 허락하기 때문이다.

![현재 스프린트만 보인 보드](../images/2026-12-30-memo-sprint-board.jpg)

![스프린트를 끝낼 때](../images/2026-12-30-memo-sprint-finish.jpg)

![휴대전화의 스프린트 막대](../images/2026-12-30-memo-sprint-phone.jpg)

![속성을 본문 옆에 둔 행 페이지](../images/2026-12-30-memo-row-layout.jpg)

![행 페이지의 배치를 고르는 창](../images/2026-12-30-memo-row-layout-dialog.jpg)

## 리마인더와 받은 알림

`src/entities/memo/reminder`, `src/entities/memo/notification`, `src/features/memo/reminder`, `src/features/memo/notification`, `src/widgets/memo/inbox-box`, `src/widgets/memo/memo-header` 에 있다.

- 리마인더는 날짜에 딸려 있다. 데이터베이스의 날짜 값과 본문의 `dateMention` 이 같은 모양의 `reminder` 를 가진다. 예약을 만들고 때를 세는 일은 hub 가 한다. 화면은 시간을 재지 않는다.
- 날짜를 고르는 창(`DatePickerForm`)에서 언제 울릴지와 반복을 고른다. 시각이 없는 날은 아침 9시가 기준이다. 다른 앱이 적은 값(`PT15M`, 2주마다, 알람)은 "직접 정한 때", "직접 정한 반복"으로 보이고 고르기 전에는 바뀌지 않는다. 날짜를 옮겨도 리마인더는 남는다.
- 알람으로 울리기(`alert`)는 웹에서 할 수 없어 고르는 칸이 없다. 값은 지우지 않는다.
- 본문에는 `/날짜` 로 오늘을 넣고 눌러서 바꾼다. 리마인더를 정하면 `reminderId` 를 함께 둔다. 블록이 바뀌어도 같은 예약으로 남기 위해서다.
- 아침 9시는 설정 `timeZone` 으로 정해진다. 사용자가 고른 적이 없으면 리마인더를 처음 정할 때 브라우저의 시간대를 보낸다(`useReminderZone`).
- 받은 알림은 헤더의 종 아래에 상자로 열리고, 휴대전화에서는 아래에서 올라오는 창이다(`src/widgets/memo/inbox-box`). 보던 화면은 그대로 있다. 알림에서 연 메모는 제 폴더의 목록과 함께 열린다. 전의 링크에 있던 `in=inbox` 는 목록을 말하지 않은 것으로 읽는다.
- 받은 알림은 hub 에만 있어 연결이 있어야 한다. 실시간 `notification` 이 오면 다시 받는다. 주기로 묻지 않는다. 종의 표시는 받은 알림의 첫 답에 함께 오는 수로 정한다.
- hub 가 나눠 주는 목록(알림, 댓글, 첨부, 편집 이력, 지난 질문, 웹훅 기록)의 끝은 `ListEnd` 하나다. 보이면 저절로 이어 읽고, 실패하면 멈춰서 "다시 시도" 를 보인다. 결과 사진: `2026-12-30-memo-list-end.jpg`.
- hub 의 알림 종류 `webhook` 과 `transfer` 는 보내는 일이 없어 모르는 종류로 둔다. 받지 못해 꺼진 웹훅은 hub 가 운영자에게 따로 알린다(2026-12-31).
- 완료와 미루기는 `/schedules/{id}` 로 보낸다. 다른 기기의 알림도 사라진다. "예정"은 `/schedules` 의 답이다.
- 앱이 모르는 종류의 알림도 "새 소식"으로 보인다.
- 템플릿은 정한 때마다 저절로 행을 만들 수 있다(`TemplateRepeatDialog`). 행은 hub 가 만들고, 화면은 처음의 때와 반복만 보낸다. 어떤 템플릿이 그러는지는 `/schedules` 의 `kind` 가 `template` 인 것으로 안다.

## 닫혀 있을 때 오는 알림

`src/features/memo/push`, `src/entities/memo/device`, `scripts/memo/sw-template.js` 에 있다.

- 브라우저의 웹 푸시다. hub 가 `GET /devices` 로 주는 `webPushKey` 로 구독하고 `PUT /devices/{id}` 로 알린다. 기기의 id 는 브라우저가 만들어 localStorage 에 둔다. 다른 사람의 것이면(`MEMO_ID_TAKEN`) 새로 만든다.
- 브라우저가 묻는 것은 누른 뒤에만 한다. 리마인더를 처음 정할 때 한 번 권하고(`usePushOffer`), 그 뒤로는 설정 페이지의 알림에서 켠다. iPhone 과 iPad 는 홈 화면에 추가한 앱에서만 된다.
- 하루에 한 번 hub 에 아직 있다고 알린다(`keepPushAlive`). 열쇠가 바뀌었으면 그때 다시 구독한다. 서비스 워커는 주기로 하는 일이 없다.
- 서비스 워커는 환경변수도 사용자의 언어도 모른다. 앱이 열릴 때 hub 의 주소와 화면의 말을 Cache Storage(`memo-push`)에 적어 둔다. 적은 것이 없어도 알림은 꼭 보인다. 푸시를 받고 아무것도 보이지 않으면 브라우저가 구독을 거둔다.
- 리마인더의 알림에는 "완료"와 "10분 뒤에 다시"가 있고 앱을 열지 않고 hub 로 보낸다. 안 되면 알림을 다시 보인다. Safari 는 이 단추를 그리지 않는다.
- 알림을 누르면 열려 있는 앱에 주소를 알리고, 없으면 새 창을 연다. 초대는 메모가 아직 보이지 않으므로 `/app/inbox` 로 알림 상자를 연다.
- 다른 기기에서 읽은 것은 앱이 열려 있을 때 화면에서 걷는다(`closeShownNotifications`).
- 로그아웃하면 구독을 거두고 적어 둔 것을 지운다. hub 는 다음에 보낼 때 없어진 것을 안다.
- 알림에서 제목을 숨기는 것(`hidesTitles`)은 hub 의 설정이라 모든 기기에 적용된다.

## 잠긴 메모

`src/entities/memo/vault`(열쇠와 암호), `src/entities/memo/sync/locked-body-store.ts`(본문), `src/features/memo/lock`(화면)에 있다. 암호화는 모두 브라우저의 Web Crypto 로 한다. hub 는 암호문과 감싼 열쇠만 갖는다.

- 열쇠는 셋이다. 비밀번호(PBKDF2, 60만에서 200만 번 사이로 기기에서 0.5초쯤 걸리게)나 복구 키(HKDF)가 메모 열쇠를 감싸고, 메모 열쇠가 페이지마다의 열쇠를 감싼다. 연 열쇠는 탭의 메모리에만 있고 화면의 코드도 꺼내지 못한다(`extractable: false`).
- 암호문은 AES-256-GCM 의 `벡터 12바이트 + 글 + 꼬리표 16바이트` 다. AAD 는 메모 열쇠를 감쌀 때는 그 열쇠의 id, 나머지(페이지 열쇠, 본문, 첨부)는 페이지의 id 다.
- 암호화하기 전의 본문은 `머리의 길이 4바이트(빅 엔디언) + 머리(JSON) + Yjs 의 조각` 이다. 머리에는 `schemaVersion` 과 `files`(첨부의 진짜 이름, 형식, 크기)가 있다. hub 가 이 둘을 모르기 때문이다. **이 모양과 AAD 를 바꾸면 전에 잠근 메모가 열리지 않는다.** 다른 앱도 같은 모양을 써야 한다.
- 복구 키는 20바이트를 Crockford 의 32자로 적은 것이다. 소문자와 빈칸, O 와 I 로 적은 0 과 1 도 읽는다. 저장했다고 고르기 전에는 hub 로 아무것도 보내지 않는다.
- 잠긴 본문에는 조각이 없다. 고칠 때마다 통째로 암호화해 기기의 `body-edits` 에 하나만 두고, `If-Match` 로 보낸다. 412 면 받아서 풀고 합친 뒤 다시 보낸다. 합치려면 열려 있어야 하므로, 닫혔으면 기기에서 기다린다.
- 기기에도 암호문만 둔다. 다른 기기가 메모를 잠그면 이 기기에 있던 본문과 첨부의 평문을 지운다(`adopt`). 잠긴 줄 모르고 쓴 조각은 열었을 때 암호화해 합친다.
- 첨부는 암호화해 새 id 로 올리고 본문의 주소를 바꾼다. 이름은 `locked`, 형식은 `application/octet-stream` 이다. 브라우저는 파일을 통째로만 암호화하므로 200MB 까지다. 하나라도 올리지 못하면 잠그지 않는다.
- 편집기는 자기 글이 어느 메모의 것인지 안다(`body-owner.ts`). 동기화 블록의 복사본에 넣은 파일도 원본의 메모에 맞게 암호화한다.
- 데스크톱은 8분, 휴대전화는 3분 손대지 않으면 닫는다. 기기가 잠들었다 깨어도 지난 시간을 센다. 닫기 전에 쓰던 글을 암호화해 저장한다. 비밀번호는 탭마다 따로 연다.
- 비밀번호를 바꾸면 메모 열쇠만 다시 감싼다. 재설정하면 새 열쇠가 생기고, 전의 메모는 옛 비밀번호로 연다. 둘 다 연 채로 고치면 새 열쇠로 옮긴다.
- 잠긴 메모에는 버전, 웹 배포, AI 질문, Markdown 이 없다. 제목은 잠기지 않는다.
- 잠긴 메모의 파일 블록을 복사해 다른 메모에 붙이면 그 메모에서는 열리지 않는다. 열쇠가 다르다.

## 함께 보기

`src/entities/memo/access`(권한과 받은 것), `src/features/memo/access`(화면의 상태), `src/widgets/memo/memo-dialogs/share-dialog.client.tsx`(창)에 있다.

- 역할은 `viewer`, `commenter`, `content_editor`, `editor`, `manager`, `owner` 의 순서다. `none` 은 위 폴더에서 받은 것을 이 페이지에서만 거둔 것이다. 화면은 역할을 직접 견주지 않고 `page-rights.ts` 의 함수로 묻는다.
- 다른 사람의 페이지도 내 것과 같은 저장소에 두고 `page.share`(주인과 내 역할)로 가른다. 내 것은 `share` 가 `null` 이다. **모든 메모, 폴더, 태그, 스마트 폴더, 휴지통, 할 일처럼 내 것을 세는 곳은 `isOwn` 으로 거른다.** 새 목록을 만들 때도 그렇게 한다.
- hub 는 `GET /changes` 의 `received` 로 다른 사람의 공간을 준다. 페이지가 사라졌다고는 `removed` 나 `leftSpaceIds` 로만 알리므로, 그 아래에 있던 것은 `take-received.ts` 가 찾아 기기에서 지운다. 역할이 줄어도 `isReset` 으로 통째로 다시 온다.
- 태그, 즐겨찾기, 알림은 사람마다의 것이다. 주인의 태그는 다른 사람에게 보이지 않는다.
- 초대 메일은 보내지 않는다. 이메일로 초대하면 그 사람의 받은 알림과 `/app/shared` 에 나오고, 링크도 복사할 수 있다. 링크로 초대하면 링크를 가진 사람은 누구나 7일 동안 들어온다.
- 초대의 토큰은 주소의 `#` 뒤에 있어서 서버의 기록에 남지 않는다. 로그인하고 돌아오면 `#` 뒤가 사라지므로 탭의 `sessionStorage` 에 두었다가, 받거나 닫으면 지운다. 링크를 열었다고 저절로 받아들이지 않고 묻는다.
- 함께 보는 폴더로 메모를 옮기면 그 폴더의 사람들이 새로 보게 되므로 먼저 묻는다(`findNewlyShared`).
- 초대받은 페이지는 지울 수 없고 나갈 수만 있다. 나가면 기기의 사본도 지운다. 그 안의 페이지는 고칠 수 있는 사람이면 지울 수 있고, 주인의 휴지통으로 간다.
- 다른 사람의 폴더에 만든 메모는 주인의 것이 된다. 첨부도 주인의 용량을 쓰므로 올릴 때 `pageId` 를 함께 보낸다.
- 볼 수만 있으면 편집기의 도구가 나오지 않는다. 제목 위의 줄에 주인과 내가 할 수 있는 일이 나오고, "접근 요청" 으로 더 큰 권한을 부탁한다. 부탁은 주인의 공유 창 위쪽에 나온다.
- 웹에 배포하는 것은 주인만 할 수 있다.
- 잠긴 메모, 템플릿, 스마트 폴더, 기본 폴더는 함께 볼 수 없다. 함께 보는 폴더에 든 메모는 잠글 수 없다.

## 댓글과 수정 제안

`src/entities/memo/comment`(자료와 부른 사람), `src/features/memo/comment`(글의 색과 대화 하나), `src/widgets/memo/comments-pane`(옆 칸)에 있다.

- 댓글은 `/changes` 에 없다. 메모를 열 때 열린 대화를 한 번 읽고, 그 뒤에는 `thread` 이벤트가 알린 대화만 다시 읽는다. 탭으로 돌아왔을 때 1분이 지났으면 목록을 다시 읽는다. 이 기기에 저장하지 않으므로 연결이 없으면 쓸 수 없고, 쓴 글은 칸에 남는다.
- 자리는 `thread-place.ts` 가 만들고 찾는다. Yjs 의 상대 위치, 그 블록 안의 인용, 블록의 순서로 찾고, 모두 없으면 "원래 글이 지워졌습니다" 라고 보인다. 상대 위치는 편집기의 `ySyncPluginKey` 상태에서 만들므로 편집기가 있어야 한다.
- 글의 색은 ProseMirror 의 장식이다(`thread-marks.ts`). 본문을 바꾸지 않아서 볼 수만 있는 사람에게도 보이고, 편집 이력에 남지 않는다. 다른 기기의 글이 들어오면 블록이 통째로 바뀌므로 그때는 자리를 다시 찾는다.
- 다는 길은 글 도구의 버튼, `Cmd Shift M`, 블록의 메뉴, 휴대전화의 키보드 위 막대다. 고칠 수 없고 댓글만 달 수 있는 사람에게는 고른 글 아래에 버튼이 나온다. 동기화 블록의 복사본에 쓴 글은 원본의 메모에서 단다.
- 부른 사람은 `[@이름](/app/u/<사용자 id>)` 링크다. 본문과 댓글이 같다. 칸에는 `@이름` 으로 보이고 보낼 때 링크로 바꾼다(`mention-text.ts`). 고를 수 있는 사람은 그 메모를 보는 사람과 `all` 이고, 함께 보지 않는 메모에서는 묻지도 않는다.
- 수정 제안은 한 줄의 글로 된 블록에서만 만든다. 글을 바꾸거나 블록을 지우는 두 가지다. 넣기 제안은 보이기만 한다. 받아들이기 전에 보내지 못한 글을 먼저 보낸다. 받아들인 글은 hub 가 본문에 쓰고 다른 변화처럼 돌아온다.
- 잠긴 메모, 폴더, 데이터베이스, 휴지통의 메모, 아직 hub 에 없는 메모에는 댓글이 없다.
- 데이터베이스 옆에 연 행에도 댓글이 있다. 표, 행, 댓글이 함께 서는 것은 1536px 부터이고, 그보다 좁으면 댓글을 연 동안 표를 가린다.
- 속성에 다는 댓글은 `propertyId` 를 가진 대화다. 속성의 끝에 있는 버튼으로 시작하고, 댓글이 없는 속성의 버튼은 가리키거나 초점이 갔을 때만 보인다. 터치 화면에서는 늘 보인다. 지운 속성의 대화는 "속성 하나"로 남는다.
- 댓글의 첨부는 글 끝의 `[이름](/app/f/<id>)` 링크다(`comment-files.ts`). 화면은 링크를 글에서 떼어 아래에 그림이나 이름으로 보인다. 파일은 "남기기"를 누를 때 올리고, hub 에 다 올라간 뒤에 댓글을 보낸다. 고칠 수 있는 사람(`editor`)부터 붙일 수 있다.
- 새 글을 넣자는 제안은 고른 블록의 `after` 다. 글은 마크다운이고, hub 가 받아들일 때 블록으로 바꾼다. 글이 아닌 블록에는 고치기 제안이 나오지 않는다.
- 메모마다 무엇을 알릴지는 댓글 칸의 종에서 고른다. `PUT /pages/{id}/state` 의 `notify` 이고 나에게만 적용된다. `null` 이면 기본값이라 주인은 모든 댓글, 다른 사람은 자기가 있는 대화를 받는다. 모든 메모에서 @로 부르는 알림을 끄는 것은 알림 설정의 `mutesMentions` 다.
- 옆 칸은 질문하기와 댓글 가운데 하나만 열린다. 화면이 좁으면 메모 위에 뜨고, 휴대전화에서는 아래에서 올라온다.

## 함께 보는 사람과 커서

- 함께 보는 메모만 다른 사람을 찾는다. 나만 보는 메모, 잠긴 메모, 휴지통의 메모에서는 아무것도 보내지 않는다(`use-peers.ts`).
- hub 가 그 메모를 듣는 연결에 답한 뒤에 한 번 알린다. `heardBy` 가 0 이면 누가 올 때까지 조용하다. 누가 있을 때만 커서가 옮겨지면 1초에 한 번까지, 가만히 있으면 15초마다 보낸다. 35초 동안 소식이 없는 사람은 지운다(`presence.ts`).
- 처음 보는 탭의 소식이 오면 내 자리를 한 번 답한다. 나중에 온 사람은 앞의 것을 모르기 때문이다.
- `state` 는 `{ "cursor": { "anchor", "head" } }` 를 적은 JSON 이고, 두 자리는 Yjs 의 상대 위치다. 댓글의 `anchor` 와 같은 모양이다. 앱도 이 모양을 쓴다. 읽을 수 없는 것은 커서가 없는 사람으로 본다.
- 이름과 그림은 `state` 에 없다. hub 가 넣은 `userId` 로 함께 보는 사람의 목록에서 찾는다. 남의 이름으로 보일 수 없다.
- 이름표는 커서가 옮겨지고 3초 동안 보인다. 색은 사용자 id 로 정해서 어느 기기에서나 같다.
- 동기화 블록 안의 커서는 보내지 않는다. 글자를 조합하는 동안에는 남의 커서를 옮기지 않는다.
- 데이터베이스의 사람 속성에는 그 데이터베이스를 보는 사람만 넣는다. 다른 사람이 없으면 누를 때마다 나를 넣고 뺀다. 이름은 `PeopleProvider` 가 데이터베이스마다 준다. 더 볼 수 없게 된 사람은 "다른 사람" 으로 남고 뺄 수 있다.
- 만든 사람과 고친 사람은 메모의 `createdBy`, `updatedBy` 다. 기기에서 바꾼 것은 hub 가 답하기 전까지 나로 보인다. 계정이 없어졌으면 비어 있다.

## 버튼과 자동화

`src/entities/memo/automation`(hub 의 API, 고를 수 있는 것의 규칙), `src/features/memo/automation`(만드는 창, 누르기), `automations-dialog.client.tsx`(목록)에 있다. hub 의 규칙은 b-hub `docs/memory/memo/api.md` 의 "버튼과 자동화" 다.

- 버튼과 자동화는 같은 것이고 같은 창에서 만든다. 위가 "언제", 아래가 "무엇을" 이고, 할 일은 위에서 아래로 한다.
- 할 일의 목록은 때에 따라 다르다(`listActionTypes`). 행이 없는 것(본문의 버튼, 정한 때)은 행을 고치거나 보관하지 못하고 수식도 쓰지 못한다. 묻기, 주소 열기, 본문에 넣기는 버튼에만 있다. 때를 바꿔서 할 수 없게 된 일은 지우지 않고 알리며, 그대로는 저장하지 못한다.
- 수식은 속성의 id 로 바꿔 보내고(`identifyProperties`) 이름으로 보인다. hub 가 자동화의 수식은 받은 그대로 두기 때문이다. 이름을 바꿔도 깨지지 않는다.
- 비운 글과 목록은 `null` 로 보낸다. hub 는 빈 값을 받지 않는다. 끝내지 않은 조건은 저장할 때 뺀다.
- 앱이 읽을 수 없는 자동화는 목록에서 뺀다. 저장하면 앱이 모르는 것이 사라지기 때문이다.
- 버튼을 누르면 묻고, 쓴 것을 hub 로 먼저 보내고, `run` 을 부르고, 주소를 열고, 글을 넣고, 바뀐 것을 받는다(`buttons-provider.tsx`). 같은 행의 같은 버튼은 끝날 때까지 다시 누를 수 없다. 연결이 없으면 알리기만 한다.
- 할 일은 누르기 전에 그 메모나 데이터베이스의 목록에서 찾는다. 다른 메모에서 복사해 온 버튼은 목록에 없어서 누를 수 없다. 무엇을 묻고 여는지 알 수 없기 때문이다.
- 새 탭은 빈 탭을 먼저 연 뒤에 주소로 보낸다. 브라우저가 막으면 "열기" 가 있는 알림을 띄운다. 열 수 있는 것은 본문의 링크와 같다(`toBodyLink`).
- 본문에 넣는 글은 편집기가 아니라 `POST /pages/{id}/blocks` 로 넣는다. "버튼 위" 는 앞 블록의 뒤이고, 앞이 없으면 맨 위다.
- 버튼 속성을 만들면 할 일이 없는 버튼을 먼저 만들고, 속성을 만든 뒤에 할 일을 정하는 창을 연다. 종류가 버튼인 속성은 다른 종류로 바꾸지 못한다. 표에서는 누르거나 Enter 로, 행의 페이지에서는 속성 칸에서 누른다. 카드와 목록은 전체가 링크라서 버튼을 보이지 않는다.
- 본문의 버튼은 `/app/b/<id>` 로 가는 링크이고 CSS 로 버튼 모양이 된다. 글을 쓰는 중에도 누르면 일하고, 커서가 버튼 안에 있을 때 `Mod-Enter` 로도 누른다. 배포한 페이지에는 글만 남는다. 동기화 블록 안에서는 새로 만들지 못한다.

## 차트

`src/entities/memo/database/chart.ts`(세는 일), `chart-scale.ts`(축과 선), `src/features/memo/chart`(그리는 부품), `src/widgets/memo/database-pane/database-chart.client.tsx`(화면)에 있다. 차트는 데이터베이스의 보기 가운데 하나다.

- 숫자를 hub 에 묻지 않고 기기에서 센다. 앱이 행을 모두 갖고 있어서, 연결이 없어도 나오고 서버의 일도 늘지 않는다. 세는 법은 표의 계산과 같다(`calculateRows`).
- 그림을 그리는 라이브러리를 쓰지 않는다. 막대는 CSS 의 비율이고 선과 도넛은 SVG 다. 그리는 코드는 차트를 볼 때 받는다.
- 묶을 속성을 고르지 않았으면 보드처럼 상태, 선택, 체크 가운데 하나를 찾는다. 숫자 차트는 묶지 않는다.
- 셀 것이 없어졌거나 숫자가 되지 않는 계산이면 행의 수를 센다. 아무것도 없는 묶음의 합은 0 이고 평균은 "없음" 이다. 꺾은선은 "없음" 을 잇지 않는다.
- 날짜로 묶으면 행이 없는 날, 주, 달, 해도 넣는다. 400칸을 넘으면 넣지 않는다. "빈 묶음 숨기기" 를 켜도 넣지 않는다.
- 색은 선택지의 색을 쓴다. 색이 없거나 같은 색이 둘이면 Sharpening 의 차트 색 다섯을 차례로 쓰고, 다섯을 넘는 것은 "나머지" 하나로 묶는다. 색만으로 나누지 않도록 이름을 함께 적고, 같은 숫자를 표로도 보인다.
- 막대는 언제나 0 에서 시작한다. 축의 시작이나 끝을 적었을 때만 다르다.
- 막대, 점, 조각을 누르면 그 행들이 창에 나온다. 작은 막대도 누르기 쉽게 그 칸 전체를 누를 수 있다.
- 묶음이 12개를 넘으면 이름을 몇 개마다 하나씩만 적는다. 좁은 화면에서는 축을 두고 옆으로 민다.

## 대시보드

`src/entities/memo/database/dashboard.ts`(자리의 규칙), `src/features/memo/database/use-dashboard-commands.ts`, `src/widgets/memo/database-pane/dashboard-pane.client.tsx`(화면), `dashboard-widget.client.tsx`(칸 하나)에 있다.

- 대시보드는 소스가 없는 보기다. 칸은 `blockId` 에 대시보드의 `id` 를 적은 보기이고, 데이터베이스의 다른 보기와 같은 부품으로 그린다. 표, 보드, 리스트, 갤러리, 캘린더, 타임라인, 차트를 놓는다. 다른 데이터베이스의 행도 놓을 수 있다.
- 한 줄은 12칸이고 넷까지, 모두 열둘까지다. 넓히거나 옮겨서 자리가 모자라면 남는 칸이 바로 아래의 새 줄로 간다. 어디에도 적히지 않은 칸은 맨 뒤에 놓는다. 그래서 칸을 만들 때 자리를 따로 저장하지 않는다.
- 머리의 손잡이를 끌어 다른 칸의 자리에 놓고, 오른쪽 끝을 끌어 폭을 바꾼다. 끌지 않아도 메뉴로 한 걸음씩 옮기고 "크기" 에서 고를 수 있다. 휴대전화에서는 한 줄에 하나씩 보인다.
- 함께 쓰는 조건은 소스마다 하나고 대시보드에 저장한다. 모두에게 같다. 칸의 조건과 내 조건에 더해질 뿐 덮어쓰지 않는다. 행을 기기에서 거르므로 고르는 즉시 모든 칸이 다시 센다.
- 대시보드를 다른 종류로 바꾸거나 다른 보기를 대시보드로 바꿀 수 없다. 메모 안에 끼운 보기에서는 만들지 않는다.
- 대시보드를 지우면 칸도 함께 사라지고, 복제하면 hub 가 칸까지 복제하므로 바로 동기화한다.
- 끌어서 옮기기는 실제 브라우저에서 확인하지 못했다.

## 양식

`entities/memo/form`, `features/memo/form`, `widgets/memo/database-pane/form-pane.client.tsx`, `widgets/memo/public-form`

- 양식은 소스의 보기 하나고, 질문 하나가 속성 하나, 답 하나가 행 하나다. `config.form` 에 저장한다. 손대지 않은 양식은 물을 수 있는 속성을 모두 묻는다.
- 왼쪽에서 고치고 오른쪽에서 답하는 화면을 본다. 자리가 좁으면 둘을 오간다. 폭은 화면이 아니라 칸의 폭으로 정한다. 미리 보기에 쓴 것은 어디에도 보내지 않는다.
- 새 양식은 닫혀 있다. 닫힌 채로 주소를 복사하면 답을 받지 않는다고 알린다. 마감이 지난 양식을 다시 열면 마감을 지운다.
- 조건은 앞에 있는 질문의 답에만 달 수 있다. 질문을 옮기거나 빼서 앞이 아니게 되면 조건을 버린다. hub 도 그런 양식을 받지 않는다.
- 묻지 않는 질문의 답은 없는 것으로 본다. 그 답에 달린 질문도 묻지 않고, 보내지도 않는다.
- 답하는 화면은 `/form/<보기의 id>` 다. 편집기와 기기 저장소를 받지 않는다. 검색 엔진에는 보이지 않는다. 로그인이 필요한 양식은 로그인한 뒤에 돌아온다.
- 답을 보내면 색종이를 한 번 날린다(`features/memo/form/confetti.tsx`). 라이브러리 없이 캔버스에 그리고, 움직임을 줄이라고 한 기기에서는 날리지 않는다. 끄는 설정은 없다. hub 의 양식 설정에 자리가 없기 때문이다. 결과 사진: `2026-12-30-memo-form-confetti.jpg`.
- 쓰던 답은 보내기 전까지 그 브라우저의 `localStorage` 에 둔다. 답마다 `id` 를 하나 만들어 함께 두므로, 도착했는지 모를 때 다시 보내도 행은 하나다.
- 빠진 답은 보내기 전에 화면이 찾고, hub 가 400 의 `fields` 로 알려 준 것에도 표시한다. 첫 번째 자리로 초점을 옮긴다.
- 대시보드와 메모 안에 끼운 보기에서는 양식을 만들지 않는다.

## 지도와 피드

`entities/memo/database/map.ts`(투영, 맞추기, 모으기, 자리 읽기), `features/memo/map`, `widgets/memo/database-pane/database-map.client.tsx`, `database-feed.client.tsx`

- 지도와 장소 찾기는 Apple 지도(MapKit JS 6)다. 2026-12-31 에 사용자가 정했다. **위치를 쓰는 기능은 admin 만 쓴다.** 한국에서 위치 서비스를 하려면 사업자가 있어야 해서다.
- hub 의 `GET /api/memo/maps/token` 이 admin 에게만 토큰을 준다. 토큰이 `null` 이거나 거절되면 지도 자리에 "지도를 열 수 없습니다" 가 나오고 찾기 단추가 없다. 토큰은 Apple 개발자 사이트에서 `memo.gumyo.net` 에 묶어 만든 것이고 hub 의 env 에만 있다. 이 레포에는 관련 값이 없다.
- `entities/memo/maps/load-apple-maps.ts` 가 스크립트를 한 번만 부른다. 지도가 화면에 보이거나 장소 창을 열 때 처음 부른다. 새 패키지 대신 쓰는 부분의 타입만 `apple-maps.type.ts` 에 적었다.
- Apple 은 그림만 그린다(`apple-map-layer.tsx`). 움직임, 핀, 모으기는 앱의 것이고, 보이는 부분을 `getMapRect` 로 맞춘다. 돌리기를 끄고 가장 멀리 가는 단계를 3 으로 막은 것은 핀이 어긋나지 않게 하기 위해서다. Apple 의 표시와 약관 링크는 조건이라 가리지 않는다.
- memo 의 CSP 에 `https://*.apple-mapkit.com`, `blob:`, `'wasm-unsafe-eval'` 이 있다. Apple 의 문서가 적은 것이다.
- 로그인하지 않은 사람이 보는 곳에는 지도가 없다. 배포한 메모는 장소의 이름과 Apple 지도로 가는 링크만 보인다. 양식은 장소를 묻지 않는다.
- 찾아서 고른 장소는 **장소 번호(`placeId`)와 사용자가 쓴 이름만** 저장한다. Apple 의 개발자 계약(Attachment 6, 2.5)이 받은 이름, 주소, 좌표를 오래 두지 못하게 하고 번호만 예외로 둔다(Apple 문서 "Identifying unique locations with Place IDs"). 나머지는 `useFoundPlaces` 가 볼 때마다 다시 묻고 메모리에만 둔다. 지도를 누르거나 좌표를 붙인 자리는 사용자의 것이라 그대로 저장한다.
- 장소 값은 `{ name, placeId }` 이거나 `{ name, address, latitude, longitude }` 다. 지도 블록도 같고, 번호가 있으면 `latitude` 와 `longitude` 가 `null` 이다. 예전 값에는 번호가 없고 그대로 쓴다. Apple 이 번호를 주지 않은 곳은 저장할 수 없어 찾은 곳에 보이지 않는다.
- 지도 말고 찾기나 번호로 묻는 요청은 팀 전체로 하루 25,000번까지 무료다.
- 지도는 Apple 의 옅은 색(`mutedStandard`)이고 화면의 밝고 어두움을 따른다. 진한 색은 핀의 것이다.
- 처음에는 모든 자리가 보이게 맞춘다. 끌기, 두 손가락, 휠, 방향키, `+` 와 `-` 로 움직인다. 메모 안에 끼운 지도는 글을 내리는 것을 막지 않도록 Ctrl 이나 Command 를 누른 휠에만 움직인다.
- 이름표가 겹칠 만큼 가까운 행은 하나로 모으고, 누르면 가까이 가거나 행을 고른다. 장소가 없는 행의 수는 아래에 적는다.
- 장소는 지도를 누르거나 위도와 경도, 지도 서비스의 긴 주소를 붙여 넣어 적는다. 지금 있는 곳도 쓰지 않는다. 모든 사이트가 `geolocation` 을 막아 두었다.
- 이름으로 찾기는 "찾기" 를 누르거나 Enter 를 칠 때만 묻는다. 지금 있는 곳은 보내지 않는다. 같은 이름은 다시 묻지 않는다.
- 값은 창을 닫을 때 한 번 저장한다. 이름이 비면 주소, 그것도 비면 위도와 경도를 이름으로 쓴다. hub 가 빈 이름을 받지 않는다.
- 피드는 행의 본문을 이어 보인다. 본문은 화면에 들어온 것만 `GET /pages/{id}/blocks` 로 받고, 앞의 24블록까지만 보인다. 편집기를 열지 않는다. 잠긴 메모와 연결이 없을 때는 그렇다고 적는다.
- 끌기와 두 손가락, 실제 지도 그림은 실제 브라우저에서 확인하지 못했다.

## 캘린더 일정

`entities/memo/calendar`(날마다의 할 일로 바꾸기), `features/memo/calendar`, `widgets/memo/calendar-pane`, `features/memo/database-view/month-grid.tsx`(데이터베이스의 캘린더와 함께 쓰는 달)

- 일정은 캘린더에만 있다. 메모 앱은 캘린더의 API 로 읽고 쓴다. 그래서 어느 쪽에서 고쳐도 같은 일정이다. 메모의 것으로 옮기거나 베끼지 않는다.
- 캘린더를 쓴 적이 없는 계정이면 함께 볼지 먼저 묻는다. "쓰지 않기" 를 고르면 메모의 날짜와 리마인더만 보이고, 설정의 "캘린더 일정 보기" 로 언제든 바꾼다.
- 한 화면에 일정, 데이터베이스 행의 날짜, 리마인더가 함께 보인다. 행은 그 데이터베이스의 첫 캘린더나 타임라인 보기가 쓰는 날짜에 놓는다. 그런 보기가 없으면 할 일의 마감일, 그것도 없으면 첫 날짜 속성이다. 리마인더는 다음에 울릴 때 하나만 보이고, 그 날짜가 이미 보이면 뺀다.
- 시각은 모두 캘린더에 정한 계정의 시간대로 맞춘다. 정하지 않았으면 브라우저의 시간대다. 다른 시간대로 적은 메모의 날짜도 이 시간대로 바꾸어 놓는다.
- 일정과 행을 끌어 날짜를 바꾼다. 시각과 길이는 그대로다. 되풀이하는 일정은 고치고, 옮기고, 지울 때마다 "이 일정만", "이 일정과 이후 모두", "모든 일정" 을 묻는다. 되풀이하는 규칙은 캘린더에서처럼 만들지 않는다.
- 숨긴 그룹의 일정은 보이지 않는다. 숨기는 것은 캘린더에서 한다.
- 주소는 `/app/calendar?day=&event=&on=` 이다. 일정에서 연 메모는 `in=calendar&day=` 를 달아 두어, 뒤로 가면 보던 날로 돌아온다.
- "회의 메모 만들기" 는 `POST /api/memo/clips` 로 일정의 이름을 단 메모를 만들고 잇는다. 이은 메모는 일정에서, 이은 일정은 메모의 제목 아래에서 연다. 되풀이하는 일정은 날마다 따로 잇고, 다른 날의 메모는 아래에 따로 보인다.
- 이은 것과 일정은 나에게만 보인다. 함께 쓰는 메모에서도 다른 사람에게는 보이지 않는다. hub 가 사람마다 자기 것만 준다.
- 본 일정은 기기에 남아 연결이 없을 때도 보인다. 그때는 보기만 한다. 열두 구간까지 두고 오래된 것부터 버린다.
- 다른 곳에서 고친 일정은 실시간의 `calendar` 와 `connected` 로 안다. 주기로 묻지 않는다.
- 모르는 종류의 이은 것은 버린다(`createKnownListSchema`). hub 가 종류를 먼저 늘려도 화면이 깨지지 않는다.
- 일정을 끌어 옮기는 것은 실제 브라우저에서 확인하지 못했다.

## 다른 사이트와 잇기

`entities/hub-memo`(이은 것의 모양과 API, 여러 사이트가 함께 쓴다), `features/memo-clip`(메일, trend, 저장소에서 메모로 보내는 창), `features/memo/connection`(메모 앱에서 잇기), `widgets/memo/memo-dialogs` 의 `connection-dialogs`, `stored-file-dialog`, `blog-draft-dialog`

- 이은 것은 메모의 제목 아래에 나온다. 일정은 메모 앱에서, 메일과 기사와 글은 그 사이트에서, 저장소의 파일은 창에서 연다. 원래 것이 지워졌으면 이름만 남고 열리지 않는다.
- 메모의 메뉴 "일정, 메일, 파일 잇기" 에서 찾아 잇는다. 기사는 trend 에서만 보낸다.
- 메일의 메뉴, trend 의 기사, 저장소의 파일 메뉴에 "메모로 보내기" 가 있다. 새 메모를 만들거나 있는 메모에 잇는다. 이 사이트들의 다른 동작은 그대로다. 메모 앱을 쓸 수 있는 사람(지금은 관리자)에게만 보인다.
- 새 메모의 `id` 는 창을 열 때 정한다. 답을 받지 못해 다시 눌러도 메모가 둘이 되지 않는다.
- 메일은 제목만 옮긴다. 글까지 옮길지는 보내는 사람이 고른다. 옮긴 글은 메모의 본문이라 함께 보는 사람에게도 보인다. 이은 메일은 나에게만 보인다.
- 파일은 복사하지 않는다. 저장소에서 지우면 메모에서도 열리지 않는다.
- 블로그에는 초안으로만 보낸다. 공개와 예약은 블로그에서 한다. 전에 보낸 초안이 있으면 거기에 다시 넣는다. 이미 공개한 글이면 독자가 보는 글은 그대로 두고 블로그의 고치던 글에만 들어간다. 그 사이 블로그에서 고쳤으면 물어본 뒤에만 덮어쓴다. 공개를 예약한 글에는 보내지 않고, 새 초안은 만들 수 있다.
- 그림과 첨부는 초안에 함께 간다. 댓글과 다른 메모로 가는 링크는 빠진다. 가지 못한 파일은 `missingFiles` 의 이름과 까닭을 알림에 세 개까지 보인다. 그림이 많으면 hub 가 503 과 `Retry-After` 로 답하고, 그 시간 뒤에 같은 `id` 로 다시 보내면 이어서 한다(`use-blog-command`). 한 번에 60초까지, 열 번까지 기다린다.
- 보내는 창의 글은 사이트의 메시지에 넣지 않고 창과 함께 받는다(`shared/messages/memo-clip`). 방문자 대부분은 그 창을 열지 않기 때문이다.
- `scripts/check-imports.ts` 의 `SHARED_DATA_FOLDERS` 가 `entities/hub-memo` 를 여러 사이트가 쓰는 폴더로 허용한다.

## 가져오기와 내보내기

`src/entities/memo/transfer`(읽고 쓰는 일), `src/features/memo/transfer`(화면의 상태), `src/widgets/memo/memo-dialogs/transfer-dialogs.client.tsx`(창)에 있다. ZIP 은 브라우저의 `DecompressionStream`, `CompressionStream` 으로 읽고 쓴다(`src/shared/lib/zip`). 가져오기만을 위해 더한 라이브러리는 없다.

- 둘 다 워커에서 돈다(`src/shared/lib/start-beside.ts`). 워커가 시작되지 않는 브라우저에서는 같은 코드를 페이지에서 돌린다. 멈추면 워커를 바로 끝낸다.
- 가져오기는 파일마다 id 를 먼저 정한다. id 는 작업마다의 `seed` 와 묶음 안의 자리로 만들어서, 같은 파일은 언제나 같은 id 가 된다. 끊긴 뒤에 다시 보내도 hub 가 같은 것으로 안다.
- 고른 파일과 끝낸 걸음의 수를 IndexedDB(`memo-<사용자>-import`)에 둔다. 탭을 닫았다 열면 남은 것이 있다고 알린다. 저절로 다시 시작하지는 않는다. 끝나거나 그만두거나 로그아웃하면 지운다.
- 걸음은 위의 폴더부터다. 페이지 50개씩 `POST /pages/import`, 표마다 `POST /sources/{id}/csv` 다. 글에 쓰인 첨부를 먼저 3개씩 올린다. hub 가 바쁘거나 끊기면 기다렸다가 세 번 더 보낸다.
- 새 폴더 하나에 모두 넣는다. 메모가 하나뿐이면 기본 폴더에 넣는다.
- 마크다운에는 그림의 표시만 있다. 영상, 소리, PDF 와 글 사이의 그림은 링크로 들어간 뒤, 그 메모의 본문을 받아 링크의 자리에 블록을 넣는다(`place-file-blocks.ts`). 블록이 없으면 hub 가 쓰지 않는 첨부로 보고 지운다.
- HTML 과 Evernote 의 글은 편집기의 블록과 같은 모양으로 읽고(`read-html.ts`), hub 와 같은 규칙으로 마크다운을 쓴다(`write-markdown.ts`). hub 의 `markdown.rs` 가 바뀌면 함께 고친다.
- Word(`.docx`)는 ZIP 안의 XML 을 바로 읽는다(`open-docx.ts`, `read-docx.ts`, `src/shared/lib/read-xml.ts`). 제목, 글의 모양, 링크, 목록, 체크 상자, 표, 그림, 글 상자, 각주를 옮긴다. 머리글과 바닥글, 댓글, 지운 글은 옮기지 않는다. 수식은 글자로만 들어간다. EMF 와 WMF 그림은 브라우저가 볼 수 없어 빠진다. `.doc` 는 읽지 못한다.
- PDF 는 `pdfjs-dist` 로 글자의 자리를 읽어 줄과 문단과 제목을 짐작한다(`read-pdf.ts`). 짐작이므로 원래 파일을 늘 함께 붙인다. 스캔한 PDF, 암호가 걸린 PDF, 글이 30만 자를 넘는 PDF 는 파일만 붙는다. 표는 줄마다의 글로 들어간다. 세 쪽부터는 쪽마다 되풀이되는 첫 줄과 끝 줄을 뺀다.
- 묶음에 다른 글이 있으면 그 안의 Word 와 PDF 는 그 글의 첨부다. 없으면 하나하나가 메모다.
- Notion 은 "Markdown 및 CSV" 의 ZIP 이다. 이름 끝의 32자리 id 로 링크를 잇는다. `_all.csv` 가 있으면 그것만 쓴다. CSV 를 먼저 넣고, 행의 id 를 hub 와 같은 셈(`SHA-256("<조각 id>/<순서>")`)으로 알아내 행의 본문을 `PUT /pages/{id}/markdown` 으로 넣는다. 제목이 같은 행이 여럿이면 속성의 값이 가장 많이 같은 행을 고른다. hub 가 만든 행의 수가 다르면 본문을 넣지 않고 알린다.
- 빠진 것은 이름과 이유를 모두 보인다. 쓰이지 않은 첨부, 1MB 를 넘는 글, 속성에 맞지 않는 값의 수도 든다.
- 내보내기는 `POST /pages/export` 로 50개씩 받는다. 폴더의 모양대로 두고, 첨부는 `files/` 에 모으고, 링크를 묶음 안의 상대 주소로 바꾼다. 묶음에 없는 메모의 링크는 앱의 주소로 남는다. 데이터베이스는 CSV 와 본문이 있는 행이다. 휴지통, 템플릿, 스마트 폴더는 넣지 않는다.
- HTML 은 태그를 스스로 쓴다(`write-html.ts`). 앱이 아는 태그만 남기고 나머지는 글로 적으며, `javascript:` 주소를 지운다.
- 잠긴 메모는 열려 있고 사용자가 고른 때만 넣는다. 이 기기에서 풀어 워커에 넘긴다.
- ZIP64 를 쓰지 않으므로 4GB 까지다. 읽는 쪽은 ZIP64 도 읽는다.

결과 사진: `2026-12-30-memo-import-documents.jpg`.

## 메모 하나의 Markdown 과 인쇄

- Markdown 은 hub 가 만든다. 보내지 못한 글을 먼저 보내고 받는다. Safari 는 누른 바로 그때만 클립보드에 쓰게 하므로 글이 아니라 글의 약속을 넘긴다.
- 인쇄는 브라우저의 인쇄다. 본문 칸만 남기고 어두운 화면에서도 흰 바탕으로 찍는다.

## 화면

- 맨 위의 헤더(`src/widgets/memo/memo-header`)에는 메모 하나가 아니라 앱 전체에서 쓰는 질문하기, 캘린더, 첨부, 알림이 늘 같은 차례로 있다. 사이드바에는 메모를 찾고 고르는 것만 둔다. 휴대전화에서는 헤더 대신 폴더 화면의 막대에 아이콘으로 있다.
- 저장 상태는 아래 막대의 "마지막 수정" 자리에 나온다. 잘될 때는 나오지 않고, 끊겼거나 2초 넘게 걸릴 때만 나온다.

- 칸은 사이드바 256px, 목록 320px, 본문이다. 1056px 보다 좁으면 사이드바를 접은 채로 시작하고(`AppShell` 의 `isTight`), 848px 보다 좁으면 목록과 본문 가운데 하나만, 768px 보다 좁으면 폴더, 목록, 본문 가운데 하나만 보인다.
- 목록은 고정, 오늘, 어제, 지난 7일, 지난 30일, 올해의 달, 지난 해로 묶는다. 날짜는 브라우저의 시간대로 센다. 60개씩 그린다.
- 폴더의 수와 목록에는 하위 폴더의 메모도 든다.
- 옮기기와 지우기는 줄을 밀거나, 오른쪽 버튼을 누르거나, 길게 눌러 연다. 지울 때 묻지 않고 5초 동안 되돌리기를 띄운다.
- 기본 폴더(`systemName` 이 `notes`)는 이름을 바꾸거나 옮기거나 지울 수 없다. 이름은 화면의 언어로 보인다.
- 휴지통에는 지운 것 자체만 보이고 함께 지워진 것은 보이지 않는다. 되돌리면 함께 돌아온다. `expiresAt` 이 지난 것은 숨긴다. hub 는 저절로 지우지 않으므로, 만료된 것의 용량을 알리고 비우는 화면은 hub 가 `counts.expired` 를 준 뒤에 더한다.
- 제목은 1초 멈추거나 칸을 떠나면 저장한다.
- 목록의 점은 다른 사람이 내가 본 뒤에 고친 메모다(`page-news.ts`). `updatedBy` 가 내가 아니고 `updatedAt` 이 `visitedAt` 보다 뒤면 점이 있다. 점이 있는 메모를 열고 2초가 지나거나 그 전에 떠나면 `PUT /pages/{id}/state` 의 `isVisited` 를 한 번 보낸다. 점이 없는 메모에는 보내지 않는다. 이 값은 `/changes` 에 나오지 않아서, 다른 기기의 점은 그 메모의 행을 다시 읽을 때 사라진다.

## CSP

nonce 가 있는 스크립트만 실행한다. 서비스 워커의 요청에는 `sw.js` 의 응답에 붙은 CSP 가 적용된다. `worker-src` 를 적지 않으면 `script-src` 의 `strict-dynamic` 을 따라간다. `connect-src` 는 hub, 올리는 서버, 첨부가 있는 R2, 이 컴퓨터의 AI(`localhost`, `127.0.0.1`), 환율(`EXCHANGE_RATE_ORIGIN`)이다. `img-src` 는 `data:`, `blob:`, hub, R2, GitHub 와 Google 의 프로필 그림이고, `media-src` 와 `frame-src`(PDF)는 `blob:`, hub, R2 다.
