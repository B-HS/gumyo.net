# 공통 화면 조각의 기준

여러 사이트가 함께 쓰는 조각의 모양과 값이다. 우선순위는 Sharpening 규칙, blog 의 모양, 그 밖의 사이트 순서이고 2026-12-25 에 사용자가 승인했다. 코드와 다르면 화면에서 재서 맞는 쪽으로 고친다. 직접 만든 조각과 이유는 [대조표](./sharpening-table.md), 선을 긋는 방법은 [선과 높이](../sharpening-layout.md), 조각을 쓸 때 주의할 점은 [공통 조각 문서](../shared-code.md)에 있다. 속성의 뜻은 파일의 JSDoc 에 있다.

## 공통 값

| 조각 | 값 |
| --- | --- |
| 머리말 | 40px, 768px 이상 44px. bg-sidebar, 아래 1px 선, 전체 폭. 오른쪽 칸은 화면 전용 동작, 테마, 언어, 계정 순서 |
| 제목 막대 | h-sub-bar 40px, bg-card, 아래 1px 선, 제목 12px/600. 끝 칸은 마지막 80px, 그 앞 44px, 640px 미만 40px |
| 구역 머리 | h-9 36px, bg-card(옆 칸 bg-sidebar), 아래 1px 선, px-3.5, 간격 10px, 제목 12px/600, 개수 11px font-mono |
| 맺음 줄, 거르기 막대, 탭, 편집기 도구 줄 | h-9 36px |
| 하단 바(저장, 쪽 이동), 사이드바 머리와 푸터 | h-sub-bar 40px. 하단 바는 bg-card 와 위 1px 선 |
| 한 줄 행, 표 본문 행, 사이드바 줄 | 36px(선 포함) |
| 두 줄 행 | 56px(선 포함) |
| 이름과 값의 행, 표 머리 | 32px(선 포함). 설정 입력 행은 45px, 사진 행은 57px |
| 숫자 칸 | 딸린 값 64px 12px/600, 두 수나 단위가 붙은 값 72px 20px/600, 핵심 숫자 76px 24px/600 |
| 좌우 여백 | 막대, 행, 레일 14px(px-3.5). 읽는 본문 16px, 640px 이상 24px |
| 막대 안의 버튼 | ghost bar-sm 11px/500 px-2.5 최소 80px, 그림 칸 bar-icon 40px, 아이콘 14px muted, border-s 하나, 모서리 0 |
| 패널 안의 버튼 | sm 28px 11px px-2.5, 간격 8px, 주 default 하나, 보조 outline, 취소 ghost. 입력과 같은 줄은 32px |
| 화면을 대표하는 버튼 | lg 36px 12px px-4 |
| 입력 | 32px 12px, 글 제목 36px 14px, 768px 미만 16px. 이름표 12px/500, 도움말과 오류 11px, 사이 6px |
| 대화상자 | 폭 448px, 머리와 본문 16px, 버튼 줄 12px bg-muted/35, 버튼 28px, 닫기 24px |
| 시트 | 메뉴 왼쪽 288px, 상세 오른쪽 320px, 대화 오른쪽 448px, 머리 40px 제목 12px/600 |
| 아바타 | 24, 32, 40, 44px. 2px 모서리, 1px 선, 머리글자 두 자까지 |
| 배지 | Badge 20px 11px |
| 날짜 | 2026.12.25, 2026.12.25 09:30, 2026.12.25 – 12.27. 11px font-mono tabular-nums |
| 개수와 비율 | 숫자만 font-mono foreground, 단위는 본문 글꼴 muted, 0 은 muted, 3 / 12 |
| 빈 화면 | 본문 전체 min-h-72 와 그림 24px, 구역 안 min-h-36, 폼 안 min-h-0 p-3.5. 제목 14px/600, 설명 12px |
| 오류 | Alert destructive, 제목 12px/600 과 그림 14px, 설명 11px, 다시 시도 outline sm |
| 진행 막대 | 6px, bg-muted 위에 bg-primary |
| 처리 중 | 글자는 그대로, 앞에 Spinner 14px, aria-disabled 와 opacity-40 |
| 알림 | 위 가운데, 머리말 아래 8px, 폭 320px |
| 선 | 구분선은 1px border-border 한 겹. 포커스도 1px 한 줄. 예외는 상태색 시작 쪽 4px |
| 반경 | 컨트롤 var(--sp-radius-control) 2px, 막대와 패널과 창 0 |
| 글자 크기 | 9px(표식), 11px, 12px, 14px, 제목 18, 20, 24, 30px. 굵기 400, 500, 600 |

## 사용자가 정한 것

- 아주 넓은 화면에서도 글의 폭을 제한하지 않는다. blog 의 모양이다.
- scan-cropper 의 언어는 세 글자가 아니라 메뉴로 고른다. 편집 바탕은 검정이 아니라 옅은 회색이고, 조정 탭은 한 줄로 밀어 본다.
- trender 의 기사는 한 열이다. 휴대폰의 날짜에도 연도를 남긴다.
- trip 과 iidx-rank 의 댓글은 최신순이고 폼이 위에 있다.
- trip 의 본문은 14px, 소개 화면의 제목은 30px(휴대폰 24px)다. 여행 기간의 요일은 남긴다.
- 휴대폰에서 저장 막대는 화면 아래가 아니라 내용 끝에 둔다.
- 저장하지 않고 링크로 나가면 모든 편집 화면이 묻는다.
- 날짜 칸은 브라우저 기본 칸이 아니라 달력 버튼이다. 직접 입력할 수 있어야 한다.
- 글자뿐인 선택 상자는 운영체제의 목록을 쓴다.
- 404 는 Sharpening 의 작은 안내다.
- calendar 의 머리말은 380px 까지만 맞춘다. 더 좁으면 월 제목이 잘린다.
- keyboard-studio 의 KiCad 결과는 어두운 바탕에 보인다.

## 사이트마다 다르게 두는 것

| 무엇 | 이유 |
| --- | --- |
| resume 의 본문 배치, 글자, 768px 가운데 폭 | 제출용 이력서다. 떠 있는 버튼과 알림만 바꾼다. |
| scan-cropper 와 resume 의 밝은 테마 고정, scan-cropper 의 warm 색 | 사이트에서 정한 값이다. 테마 칸을 두지 않는다. |
| iidx-rank 와 rbms 의 처음 테마(다크) | 지금 방문자의 화면이 바뀌지 않게 한다. 바꾸는 단계만 셋으로 맞춘다. |
| 언어 칸이 있는 사이트(trip, iidx-rank, rbms, storage, scan-cropper)와 없는 사이트 | blog, calendar, gumyo, luck, trender 는 한국어, badge 와 keyboard-studio 는 영어만 쓴다. |
| iidx-rank 의 로그인 대화상자 | 보던 난이도표와 가져온 기록을 잃지 않으려고 화면을 옮기지 않는다. 안의 버튼과 폼만 맞춘다. |
| 사이드바 셸(iidx-rank, rbms, trip, 관리 화면)과 머리말만 있는 사이트 | 메뉴 수와 쓰임이 다르다. 높이와 칸 값만 맞춘다. |
| 쪽 번호를 쓰는 목록과 이어 불러오는 목록(blog 로그, trender 기사) | 데이터를 읽는 방식이 다르다. 막대의 모양만 맞춘다. |
| 비밀 댓글(blog), 답글과 채택(trip) | 그 사이트에만 있는 기능이다. 없는 사이트에 새로 만들지 않는다. |
| storage 의 시각(방문자의 시간대) | 한국 시각으로 바꾸면 해외 방문자가 보는 파일 시각이 달라진다. 표기만 맞춘다. |
| trip 의 요일과 AI 질문의 Enter(줄바꿈) | 여행 기간에는 요일이 필요하다. trip 의 AI 는 요청마다 사용자의 요금이 나가 Enter 로 보내지 않는다. calendar 는 Enter 로 보낸다. |
| calendar 의 월 격자, iidx-rank 의 난이도표와 분포 그래프 | 다른 사이트에 같은 것이 없다. iidx-rank 의 휴대폰 표 글자 6px 도 사용자가 정한 값이라 유지한다. |
| keyboard-studio 의 40px 탭 막대와 키 글자 표의 20px 크기 선택 | 탭 막대가 옆 JSON 편집기 막대와 한 줄로 이어진다. 글자 표는 한 칸이 약 96px 라 큰 상자가 들어가지 않는다. |
| 키캡, 기판, 렌더, 보면 램프, 사진 채널의 색과 calendar, trip 의 일정 색 목록 | 사용자가 고른 데이터이거나 실물의 색이다. 견본의 모양과 테두리만 맞춘다. |
| storage 의 폴더 경로 버튼과 파일 목록 구조 | 폴더를 오가는 동작이고 행 전체를 키보드로 쓰는 결정이 있다. 높이와 글자만 맞춘다. |
| scan-cropper 첫 화면의 두 칸 비율과 24px 여백, trip 의 지구본과 모션 줄이기 설정 | 사이트에서 지적받아 정한 값과 사용자 설정이다. |
| 바로 적용되는 창과 버튼(iidx-rank 의 필터와 표시 설정, trip 의 사용자명 변경, keyboard-studio 의 Save metadata) | 화면 전체를 저장하는 일이 아니라 저장 막대로 옮기지 않는다. |
| trip 의 인쇄 화면과 iidx-rank 방침의 긴 시행일 | 종이용 문서와 법적 문서다. 인쇄는 날짜 모양만 맞춘다. |
| blog 글 상세의 정보 띠(1280px 이상)와 목차 | 다른 사이트에 같은 정보가 없다. 새로 만들지 않는다. |
| blog 의 편집 화면과 trip 의 신고 화면의 404 | 관리 주소가 있다는 것을 알리지 않으려고 로그인 안내 대신 404 를 보인다. gumyo 의 관리 화면은 로그인 화면과 이유를 보인다. |

## 고른 이유

두 가지 모양 가운데 하나를 고른 것이다.

- 테마 단계: 모두 시스템, 라이트, 다크 세 단계. blog 가 세 단계다. iidx-rank 와 rbms 의 처음 테마는 다크를 유지한다.
- 사이드바 푸터의 테마와 언어 칸: 40px. 막대가 40px 라 정사각형이 된다. 머리말은 blog 처럼 640px 이상 44px 다.
- 계정 메뉴 안의 테마와 언어: 뺀다. blog 의 계정 메뉴에 없고, 로그인해도 같은 자리에 있어야 찾기 쉽다.
- trip 휴대폰의 테마 버튼: 위쪽 막대를 따로 두지 않고 메뉴 시트에 넣는다. Sharpening 은 휴대폰에서 위에 붙는 막대를 하나만 둔다.
- trip 의 시작하기: 채우지 않는다. blog 의 글쓰기 칸이 ghost 다. 640px 미만에서는 숨긴다.
- trender 의 북마크: 테마 앞의 칸. blog 의 글쓰기 칸과 같은 자리이고 한 번에 간다.
- trender 의 로그인: 로그인 화면. blog 와 같고 실패를 보일 자리가 있다. 버튼은 GitHub 하나다.
- 고른 거르기와 정렬: 채움. blog 의 카테고리 칩이 반전이다. 밑줄은 화면을 바꾸는 탭에만 쓴다. trip /explore 의 정렬도 채운다.
- 툴팁을 붙이는 곳: 글자 없이 늘 그림만 있는 칸. 쪽 이동, 닫기, 계정, 메뉴 열기는 blog 처럼 붙이지 않는다. 메뉴 칸은 `DropdownMenuTrigger` 안에 `TooltipTrigger` 를 둔다. 반대로 하면 열림 표시가 사라진다.
- 막대 버튼의 글자: 11px(bar-sm). blog 의 제목 막대가 11px 다. 관리 콘솔 예시는 12px 이지만 규칙에 적힌 값은 아니다.
- 하단 바의 배경: bg-card. blog 의 쪽 이동과 제목 막대가 bg-card 다. 저장 막대와 쪽 이동을 같게 한다.
- blog 편집기의 높이 고정: 768px. Sharpening 은 768px 이상에서 셸 높이를 고정하게 한다.
- 저장 상태 문구: 저장 안 된 변경. blog 의 문구다.
- trip 의 좋아요: 36px 줄의 칸, 그림만 채움. trender 의 북마크와 같은 조각이라 목록 행에서 반전하면 너무 무겁다.
- 편집기 도구 줄의 고정 칸: 링크와 이미지. 링크 해제, 이미지 설명, 유튜브는 스크롤되는 묶음의 끝에 둔다. 휴대폰에서는 도구 줄을 위에 붙이지 않는다.
- 편집기의 링크 입력: `rich-text-url-popover.tsx` 하나.
- 글 머리의 작성자: 32px 두 줄. blog 의 로그 작성자와 같다. 24px 한 줄은 공개 여행 카드와 /s/[slug] 에만, 목록 행은 이름만 쓴다.
- 아바타의 머리글자: 두 자까지. blog 머리말과 로그가 두 자다.
- 사용자 행: 이름 굵기 500, 좌우 14px, 28px outline 버튼. 아이디가 없으면 이름만 둔다.
- trip 의 구성원: 56px 행. 표로 그리면 390px 화면에서 메일이 보이지 않는다. 삭제 버튼은 권한 선택과 같은 32px 다.
- trip 의 신고: 56px 행과 빠른 보기 Sheet. Sharpening 은 목록의 행 높이를 고정한다. 자주 쓰는 기각과 숨김은 640px 이상에서 버튼으로 보인다. 계정 정지는 차단이 아니라 이용 정지로 쓴다.
- 프로필의 신고와 차단: 띠의 동작 칸에 28px 더보기 메뉴.
- 숫자 칸의 크기: 핵심 숫자 하나 24px, 두 수나 단위가 붙은 값 20px, 딸린 값 12px. Sharpening 의 metric, submetric 과 blog 의 12px 다. keyboard-studio 는 여덟 칸 모두 20px, iidx-rank 의 가져온 직후 결과는 24px, 설정의 최근 결과는 12px, trip 프로필은 12px.
- 이름과 값 목록의 이름 크기: 12px. Sharpening LogInfoList 와 blog 로그 정보가 12px 다.
- scan-cropper 의 도구 줄과 결과 머리: 40px. 화면의 제목 막대 자리이고 두 줄의 선이 이어진다.
- 옆 패널과 시트의 제목: 12px/600. blog 의 막대 제목이 모두 12px 이고 옆 막대와 나란하다. 메뉴 시트의 사이트 이름은 로고 글자 모양이다.
- 404: 제목 14px. Sharpening 의 규칙이 blog 의 모양보다 앞선다.
- trip 빈 목록의 버튼: 새 트립 하나. blog 의 첫 글 쓰기와 뜻이 같다. 예시 만들기는 제목 막대에 남는다.
- 날짜 입력: `DatePicker` 를 감싼 `date-input.tsx`. 값은 2026.12.25 로 보인다.
- iidx-rank 게시판의 날짜: 2026.12.25 09:30. 112px 칸에 들어간다.
- trip 의 AI 선택 상자: 36px 막대. calendar 와 같다. 글자뿐인 항목이라 NativeSelect 를 쓴다.
- trip 의 예약 첨부: 보기 96px, 편집 32px. 편집 행은 옆 입력칸과 높이가 같아야 한다. 원본은 이름 링크로 연다.
- 설정 화면의 입력: 이름표 왼쪽. 관리 화면의 프로필과 링크와 같다. 다른 폼은 이름표를 위에 둔다. 두 열은 1024px 가 아니라 세 칸 행이 들어가는 1536px 부터다.
- storage 올리기 막대: 행 안 6px. 막대 높이가 하나가 되고 행이 36px 를 유지한다.
- 맨 위로 버튼: 넣는다. Sharpening 은 창이 스크롤되는 화면에 문서 끝 레일과 함께 두게 하고 blog 도 그렇다. 알림이 위 가운데로 가므로 겹치지 않는다.
- resume 버튼의 자리와 글자: 16px, 11px. blog 의 맨 위로 버튼과 같다. 순서는 다른 언어 메뉴처럼 KO, JP, EN 이다.
- 약관의 폭: 제한 없음.
- trender 의 키워드와 리포트: 홈에 두지 않는다. 기사 상세의 키워드는 태그로 남고, 리포트는 메뉴에 없지만 공유된 주소는 열린다.
- 저장 이름과 토큰 앞자리: 방침 표와 개발자 안내는 코드 표시, 목록 행의 토큰 앞자리는 테두리 없는 고정폭.
- scan-cropper 의 색 견본: 8px. 11px 글자 옆의 견본을 모두 8px 로 정했다.

## 머리말, 사이드바, 화면 틀

### 머리말과 메뉴

sticky top-0 z-30, 40px(768px 이상 44px), bg-sidebar, 아래 1px 선만, 전체 폭, data-sticky-chrome='header'. 왼쪽(로고, 메뉴)만 overflow-x-auto overflow-y-hidden 으로 스크롤하고 오른쪽 칸은 고정한다. 로고 칸은 w-36 md:w-rail, px-3.5, border-e, font-mono 12px/600 tracking-tight 이고 문서에는 원래 표기를 두고 CSS 로만 대문자로 보인다. 메뉴 칸은 Button ghost bar-sm 11px, min-w-10 px-2 md:min-w-11 md:px-2.5 xl:w-bar-cell xl:justify-start xl:px-3.5, border-e(마지막 칸도 유지). 지금 메뉴는 bg-foreground text-background 와 aria-current. 로그인과 404 화면에도 머리말을 둔다. 인쇄 도구 막대도 같은 높이와 배경이다.

- 이름은 문서에 원래 표기로 두고 CSS 로만 대문자로 보인다. 글자 그대로 대문자로 저장하면 화면 낭독기가 한 글자씩 읽을 수 있다.
- 머리말 아래의 본문에 화면 높이를 다시 주면 머리말만큼 스크롤이 생긴다. 머리말을 뺀 높이(`src/shared/styles/shell.css`)를 쓴다.

### 테마, 언어, 로그인, 계정 칸

머리말 순서는 화면 전용 동작(글쓰기, 시작하기, 북마크), 테마, 언어, 로그인 또는 계정. 칸은 h-full, border-s, text-muted-foreground, hover bg-muted/60. 테마와 언어는 bar-icon w-10 sm:w-11, 아이콘 14px. 테마는 Monitor, Sun, Moon 으로 지금 상태를 그리고 system, light, dark 로 돈다. 언어는 Languages 아이콘과 DropdownMenuRadioGroup(한국어, 日本語, English, 28px 행). 메뉴를 여는 칸의 툴팁은 DropdownMenuTrigger 안에 TooltipTrigger 를 둔다. 로그인은 bar-sm w-10 sm:w-20, LogIn 14px 과 11px 글자, /login?next= 로 간다. 화면 전용 동작은 채우지 않는다(ghost). trip 의 시작하기는 640px 미만에서 숨긴다. 계정 칸은 w-10 sm:w-20, 아바타 24px, 화살표 12px. 메뉴는 w-64: 사용자 요약 56px(아바타 32px, 이름 12px/500, 다를 때만 @사용자명, 이메일 11px), 선, 사이트 항목 28px, 선, 로그아웃. 테마와 언어는 메뉴에 넣지 않는다. 사이드바 셸에서는 푸터 40px 안에 테마 40px, 언어 40px, 계정(나머지, 이름 11px) 순서로 둔다. 세션을 확인하는 동안 같은 폭의 빈 칸을 둔다.

- 그림은 바뀔 상태가 아니라 지금 상태를 보인다. 이름과 툴팁에 지금 상태와 다음 상태를 함께 적는다. 시스템과 같은 밝기로 넘어가는 한 번은 화면이 그대로여서 이것으로만 알 수 있다.
- 사이드바가 접히거나 폭이 좁으면 글자가 숨는다. 계정 버튼의 이름에 사용자 이름을 넣고 로그인 칸에는 `aria-label` 을 늘 둔다.
- 언어를 바꿔도 주소의 쿼리가 남아야 한다. scan-cropper 의 사진과 storage 의 업로드 목록도 남아야 한다.
- iidx-rank 는 프로필과 세션의 사용자가 같을 때만 사진을 쓰고 내 페이지를 켠다.
- calendar 의 `/` 와 `/about` 에서 로그인하면 `next` 를 붙이지 않고 달력으로 보낸다.
- 선을 `gap-px` 와 바탕색으로 그리는 틀에 투명한 칸을 넣으면 칸이 선 색으로 칠해진다.

### 사이드바와 왼쪽 레일

폭 256px(접으면 48px), bg-sidebar, 오른쪽 1px border-sidebar-border. 머리 h-sub-bar 40px 와 아래 선, 푸터 h-sub-bar 40px 와 위 선. 메뉴 줄은 SidebarNavItem h-9, 12px/500, px-3.5, 그림 16px. 지금 줄은 bg-sidebar-accent 와 600, 호버 bg-sidebar-accent/70. 오른쪽 개수는 11px font-mono. 미끄러지는 표시는 없다. 접힌 푸터는 40px 칸 셋을 세로로 쌓는다. 접힌 메뉴는 Tooltip side='right' 로 이름을 보인다. 켜고 끄는 줄(calendar)은 같은 높이에 Checkbox 와 색 견본을 앞에 둔다. 768px 이상에서 셸 높이를 고정하고 본문만 스크롤한다. blog 처럼 제목 막대 아래에 놓이는 레일은 첫 줄(36px)이 옆의 필터 막대(36px)와 나란하다.

- 접힌 메뉴는 `SidebarNavItem` 의 `title` 을 비우고 `Tooltip` 으로 이름을 보인다. `title` 은 초점에서 보이지 않는다.
- 거르기로 고른 항목의 `aria-current` 는 `page` 가 아니라 `true` 다. storage 의 고른 파일은 `aria-pressed` 로 알린다.
- calendar 의 그룹 줄은 Enter 로도 켜고 끈다. 창을 닫으면 그 그룹의 줄로 초점이 돌아간다.

### 화면 제목 막대와 돌아가기

h-sub-bar 40px, bg-card, border-b, 한 줄(flex-wrap 없음). 제목 h1 12px/600 말줄임, 설명은 제목 옆 11px muted 이고 768px 이상에서만 보인다. 머리말이 있는 화면은 첫 칸(w-36 md:w-rail, border-e)에 9px 영문 표식을 두고 레일이 있어도 막대는 전체 폭이다. 사이드바 셸은 표식 없이 사이드바 머리와 같은 줄에 둔다. 상세 화면의 첫 칸은 ArrowLeft 14px 과 '글 목록' 11px 링크(사이드바 셸은 40px 그림 칸과 툴팁), 다음은 Breadcrumb 11px(768px 이상). 끝 칸은 마지막 80px, 그 앞 44px, 모두 border-s. 본문에 글 제목이나 이름이 있으면 그것이 h1 이고 막대의 글자는 제목 요소가 아니다. 768px 미만에서는 메뉴 칸 다음에 돌아가기 칸이 온다. 불러오는 중과 오류에도 같은 막대를 그린다.

- 돌아가기는 같은 목록에서 왔으면 브라우저의 뒤로 가기를 쓴다. 목록의 주소로 바로 가면 보던 쪽과 조건을 잃는다.
- 영문 표식은 제목과 같은 말을 되풀이하지 않는 낱말로 정한다.
- 위치 표시의 이름은 사이트의 언어로 넘긴다. 기본은 영어다.
- iidx-rank 난이도표의 등급 머리줄은 제목 막대 아래에 붙는다. 막대의 높이를 바꾸면 목록의 scroll-padding 과 뼈대의 높이도 함께 바꾼다.

### 화면 폭

바깥 틀에 mx-auto, max-w-*, 좌우 세로선을 두지 않는다. 막대, 목록 줄, 레일의 좌우 여백은 px-3.5, 읽는 본문은 p-4 sm:p-6. 넓은 화면은 폭 제한이 아니라 열과 격자로 채운다. 약관과 방침도 폭을 제한하지 않는다. resume 은 768px 가운데 배치를 유지한다.

- 사용자가 정했다. 아주 넓은 화면에서 글 한 줄이 길어지는 것은 알고 고른 것이다.

### 휴대폰의 메뉴와 옆 창

사이드바가 있는 화면만 시트를 쓴다. 여는 칸은 제목 막대의 첫 칸, bar-icon 40px, Menu 16px, border-e, md:hidden. 시트는 왼쪽 w-72, bg-sidebar, 머리 40px(사이트 이름은 로고 글자 모양, 끝에 X 40px 칸), 푸터 40px 는 테마, 언어, 계정. 접근성 이름은 번역한 탐색 메뉴를 유지한다. 휴대폰에서 위에 붙는 막대는 하나다. 상세 시트는 오른쪽 320px, 대화 시트는 오른쪽 448px 이고 머리는 모두 40px, 제목 12px/600, X 14px 닫기 칸이다.

- 제목 막대가 없는 화면을 만들면 메뉴를 열 수 없다. 불러오는 중과 오류 화면에도 막대를 둔다.

### 떠 있는 버튼

맨 위로는 GoToTop 기본값(right-4 bottom-4, 32px outline, bg-popover, shadow-md, 200px 부터)과 문서 끝의 GoToTopRail. 창이 스크롤되는 화면은 VirtualScroll mode='window'. resume 의 언어 링크는 세로 ButtonGroup 바깥 폭 32px(칸 폭 30px, 칸 높이 32px), 11px/500, 순서 KO, JP, EN, 지금 언어는 반전과 aria-current, 맨 위로 버튼 8px 위. 편집, 저장, 취소는 outline 32px, 아이콘 14px, 간격 8px(터치 12px), 저장만 signal. 모두 print:hidden. 그림 위에는 버튼을 띄우지 않고 구역 머리의 칸에 둔다.

- resume 에는 `GoToTopRail` 을 넣지 않는다. 본문 끝을 늘려 인쇄가 달라진다. 떠 있는 것에는 모두 `print:hidden` 을 준다.
- resume 의 언어 링크는 메뉴로 묶지 않는다. 이름에 보이는 글자(KO, JP, EN)를 넣어야 음성 명령으로 누를 수 있다.

### 바닥글과 목차

저작권 줄 h-9(선 포함), border-t, bg-sidebar, px-3.5, 11px muted, 왼쪽 정렬, 연도는 서울 시간의 font-mono. 링크는 줄 끝의 bar-sm 칸. main 밖에 둔다. 링크 줄과 접힌 목차 줄은 h-9. 목차 들여쓰기는 ps-3.5, ps-7, ps-10.5.

- trip 의 개발자 API 링크는 로그인하지 않은 사람이 그 화면에 가는 길이다. 모든 폭에서 남긴다.

## 목록과 표

### 글과 기사 목록의 행

목록이 놓인 칸의 폭으로 나눈다. 칸 768px 이상: 발췌가 있으면 h-14, 없으면 h-9. 왼쪽부터 날짜(날짜만 80px, 시각까지 112px), 분류나 출처 128px 12px, 제목과 발췌 한 줄, 작성자 이름 112px, 수치(아이콘과 수 48px 칸). 칸 1664px 이상은 발췌가 따로 한 칸이고 두 줄까지. 칸 768px 미만: h-14, 왼쪽 제목 두 줄까지와 댓글 수, 오른쪽 끝에 날짜와 분류를 위아래로(80px, 시각까지면 112px). 제목 14px/600 leading-snug, 발췌 12px muted, 나머지 11px muted, 날짜와 수는 font-mono. 좌우 14px, 칸 사이 16px(좁으면 12px), bg-card, border-b 1px, 호버는 muted 35% 를 섞은 불투명 색. 행 전체가 링크이고 포커스는 안쪽 1px. 공지는 Marker 와 muted 25% 바탕. 태그는 칸 1024px 이상에서 3개와 +n. trender 는 화면 1920px 부터 2열.

- 북마크, 작성자 메뉴, 태그 링크는 행 전체의 링크 위에 올려 따로 눌리게 한다.
- 읽은 기사는 흐린 제목과 읽음 글자를 함께 쓴다. 색만으로 알리지 않는다.
- 행에서 숨긴 값(발췌, 조회, 태그)은 글 상세에 모두 있어야 한다. 그림과 수로만 보이는 값에는 `sr-only` 이름을 둔다.

### 홈과 옆 칸의 짧은 목록

제목만 있으면 h-9, 설명이 있으면 h-14(선 포함), 좌우 14px, 제목 12px/500 한 줄, 설명 11px muted 한 줄, 두 줄 사이 2px, 오른쪽 값 11px muted. 날짜와 수만 font-mono. 앞자리 간격 10px, 공지는 Marker signal. border-b 하나이고 마지막 선은 틀에서 자른다. 호버 bg-muted/45, 포커스는 안쪽 1px. 행 안의 버튼은 칸을 채우는 bar-icon. 다른 곳에서 볼 수 없는 긴 글이 든 목록만 min-h 로 두고 줄을 바꾼다. 나란한 두 목록은 같은 종류의 행만 쓴다.

- iidx-rank 홈의 높이에 맞는 목록은 모든 행의 높이가 같아야 동작한다.
- trip 옆 칸의 링크 설명은 그 자리에서만 볼 수 있으므로 자르지 않고 줄을 바꾼다.

### 여행 목록과 신고 목록의 행

h-14. 여행: 칸 1024px 이상은 별표 40px, 이름(제목 14px/600, 아래 11px), 기간, 노선, 상태와 역할 144px, 더보기 40px. 좁으면 제목, 기간과 목적지 두 줄, 상태, 더보기. 열 이름 줄은 h-8, bg-muted/45, 11px/500. 별표와 더보기는 ghost bar-icon. 신고: 첫 줄에 종류 Badge secondary, 사유 Badge outline, 대상 12px, 둘째 줄에 메모, 신고자, 시각 11px. 640px 이상은 끝에 기각과 숨김(outline sm)과 더보기, 미만은 더보기 하나에 모두 넣는다. 행을 누르면 오른쪽 320px Sheet 에 메모 전체와 신고된 글로 가는 링크를 보인다. 숨김과 이용 정지는 확인 창을 거치고 제목은 글 숨김처럼 명사형이다. 계정 정지의 글자는 차단이 아니라 이용 정지로 쓴다.

- 신고의 `이용 정지` 는 계정 정지다. 개인이 하는 `차단` 과 다른 낱말을 쓴다.
- 별표의 `aria-pressed` 와 여행 이름이 든 더보기의 이름을 유지한다.

### 사용자와 구성원의 행

h-14(선 포함), px-3.5, gap-2.5, Avatar 32px, 이름 12px/500 leading-4, 아이디나 메일 11px leading-4 muted(아이디는 font-mono), 둘 다 한 줄 말줄임. 오른쪽은 시각 11px, Button outline sm 28px, Badge 가운데 하나. 입력이 있는 행은 그 행의 컨트롤을 모두 32px 로 맞춘다. 아이디가 없으면 이름만 세로 가운데에 둔다. border-b 1px(마지막 없음), 호버 bg-muted/45 는 행이 링크일 때만. 권한과 공개 범위는 Badge outline 20px, 상태는 Badge secondary. 차단 목록은 36px 구역 머리에 사람 수, 그 아래 설명 한 줄(px-3.5 py-2.5 11px), 누른 행의 버튼만 잠근다. 대기 중인 초대는 36px 행의 따로 된 목록.

- `차단 해제` 처럼 행마다 같은 버튼에는 사람 이름을 넣은 `aria-label` 을 준다. 요청 중에는 누른 행만 잠근다.
- 이름의 프로필 링크는 사용자명이 있을 때만 둔다.

### 카드 격자

LineClipFrame 안의 칸마다 border-e border-b 1px, p-4, gap-2, bg-card, 호버 muted 35% 를 섞은 불투명 색. 위 줄에 Badge secondary 와 11px 값, 제목 14px/600 leading-snug 두 줄, 설명 12px leading-relaxed muted 두 줄, 바닥 줄 border-t bg-muted/20 px-4 py-2. 칸 폭 768px 부터 2열, 1024px 3열, 1408px 4열, 2048px 5열. 카드 행은 화면 높이에 맞춰 늘리지 않는다.

- 작성자 링크는 카드 링크 밖의 바닥 줄에 둔다. 그림을 뺀 값에는 `sr-only` 이름을 남긴다.

### 이름과 값의 목록

dl. 행 min-h-8(선 포함), px-3.5, border-b 1px(마지막 없음). 이름 12px muted, 값 12px foreground 오른쪽 정렬 tabular-nums, 날짜와 식별자는 11px font-mono. 영문 코드 이름만 9px eyebrow. 바탕은 본문이면 bg-card, 옆 칸이면 bg-sidebar. 두 열이면 가운데 세로선 하나. 긴 값은 자르지 않고 줄을 바꾸며 그 행만 높아진다.
- `dl`, `dt`, `dd` 를 쓴다. Sharpening 의 `LogInfoList` 는 `ul` 이고 긴 값을 자른다.
- storage 의 공개 여부처럼 이름을 눌러 값이 바뀌는 행은 이름 자리에 `Label` 을 넣는다.

### 표

Sharpening Table. 머리 h-8, bg-muted/45, 11px/500 muted. 본문 [&_td]:h-9 [&_td]:py-0, 12px, border-b 1px(마지막 없음), 호버 bg-muted/40. 첫 칸과 끝 칸은 좌우 14px, 나머지 12px. 수와 날짜는 11px font-mono, 숫자 열은 줄 끝 정렬. 행 안의 버튼과 선택 상자는 칸을 채운다. 긴 문장이 든 표(약관, 하루 요약)는 머리만 맞추고 높이는 내용을 따른다. 좁은 화면에서 두 줄이 필요하면 모든 행을 56px 로 한다.

- 잘리는 이름은 `title` 에 전체를 넣는다. 좁은 화면에서 머리를 숨기면 값 옆에 `sr-only` 이름을 둔다.
- storage 의 파일 목록은 행 전체를 키보드로 쓰려고 표 요소를 쓰지 않는다.

## 게시글과 댓글

### 댓글 목록

구역 머리 36px(댓글, 개수) 다음에 폼, 그다음 목록. 맨 위 단계는 최신순, 답글은 오래된 순. 한 줄은 p-4, gap-3, border-b, Avatar 32px, 이름 12px/600, 4px 아래 시각 11px font-mono 2026.12.25 09:30, 8px 아래 본문 12px leading-relaxed whitespace-pre-wrap wrap-anywhere. 채택됨은 이름 옆 Badge success, 지운 댓글은 12px muted 이고 기울이지 않는다. 내 댓글은 24px 수정(blog 만)과 삭제 아이콘, 남의 댓글은 24px 더보기 메뉴(신고, 차단, 선, 삭제). 답글은 640px 이상 왼쪽 60px, 미만 32px 들여쓰고 색 띠를 두지 않는다. 답글과 채택은 본문 아래 24px 버튼. 목록의 마지막 선은 잘라 낸다.

- trip 의 조회는 댓글과 답글을 함께 준다. 맨 위 단계만 최신순으로 뒤집는다.
- 답글과 채택은 자주 쓰므로 메뉴에 넣지 않는다. 채택은 질문 게시판의 글쓴이에게만 보인다.
- 목록 이름 `댓글`, 버튼 이름 `댓글 수정`, `댓글 삭제` 는 hub 의 브라우저 시험이 찾는다.

### 댓글 폼과 로그인 안내

p-4, 최소 166px. Textarea h-24 resize-none 12px, 이름표는 sr-only. 아래 줄은 오른쪽 정렬로 글자 수 12 / 2000(11px font-mono), 취소 ghost sm, 등록 default sm. 새 댓글과 답글은 등록, 수정은 수정. 한도를 넘으면 자르지 않고 글자 수가 destructive 가 되며 등록이 잠긴다. 오류는 FieldError 11px. 비밀 댓글은 blog 만. 로그인 안내는 같은 166px 칸에 제목 12px/500, 설명 11px, outline sm 버튼을 왼쪽 정렬로 둔다.

- 폼, 로그인 안내, 세션을 확인하는 동안의 자리가 모두 166px 라야 아래 내용이 움직이지 않는다. 입력칸을 줄 수로 정하면 휴대폰의 16px 글자에서 어긋난다.
- 저장에 실패하면 쓴 글을 지우지 않는다. 비로그인 안내는 버튼이 아니라 새 탭으로도 열 수 있는 링크다.

### 글 화면의 머리와 동작

머리 bg-card p-4 sm:p-6 gap-4. 배지 줄, 제목 h1 display 24px(640px 이상 30px)/600, 작성자 묶음 h-8(Avatar 32px, 이름 12px/600, 시각 11px font-mono), 정보 줄 12px muted(값은 font-mono foreground, 0 은 흐리게). 같은 날 고친 글은 게시판에서 수정됨으로 보인다. 제목 막대 끝에 더보기(bar-icon w-10 sm:w-11)와 수정(bar-sm, 최소 80px, 640px 미만 그림만). 더보기는 신고, 차단, 선, 삭제 순서이고 할 수 있는 일이 없으면 그리지 않는다. 24px 아바타 한 줄은 공개 여행 카드와 /s/[slug] 의 36px 줄에만 쓴다. 목록 행의 작성자는 이름만 쓴다.

- 화면의 `h1` 은 글 제목 하나다. 막대에 목록 이름이 있어도 제목 요소로 그리지 않고, 댓글은 `h2`, 본문의 제목은 그 아래 단계로 둔다.
- trip 관리자는 남의 글을 지울 수만 있고 고칠 수 없다. iidx-rank 의 공지는 관리자만 고치고 지운다.
- iidx-rank 는 프로필이 비공개인 사람의 이름을 링크로 만들지 않는다.

### 글 본문

sp-prose 바탕의 공통 Prose. 14px, 줄 높이 1.7, 블록 간격 16px, p-4 sm:p-6, 폭 제한 없음. 제목 1단계 20px mt-8 과 아래 선, 2단계 18px mt-8 과 아래 선, 3단계 16px mt-6, 4단계 14px mt-5. 인용은 1px 테두리와 시작 쪽 4px, bg-muted/30, 12px muted. 링크는 border 색 밑줄. 코드는 CodeBlock(1px, bg-sidebar, 머리 32px, 줄 번호, 복사, 11px, 가로 스크롤), 언어를 모르면 text 와 강조 끔. 문장 안의 코드는 12px, 1px 테두리와 bg-muted(`prose.css` 가 Sharpening 의 0.875em 을 덮는다). 표는 1px 상자 안의 Table 이고 행은 36px, 머리는 normal-case. 그림은 1px 틀과 bg-sidebar, 여백 없음, 설명은 1px 선 아래 12px, 불러오는 중과 실패 표시. 태그는 본문 끝의 Badge outline 20px, 11px font-mono, 앞에 #, 간격 6px. 편집기 안은 머리와 줄 번호 없이 같은 바탕과 테두리만 쓴다.

- 게시판과 기사의 그림에는 blog 의 300px 높이 제한을 넘기지 않는다. 화면 캡처를 읽을 수 없게 된다. 글자와 같은 줄에 있는 그림에는 틀을 주지 않는다.
- trender 의 키워드는 거르는 화면이 없어 링크로 만들지 않는다.

### 글쓰기 화면

본문을 쓰는 영역의 바탕은 bg-background, 도구 줄과 안내 띠와 상태 줄은 bg-card 위에 둔다. 제목 막대 40px, (오류가 있으면) Alert, 제목 구역 p-3.5(이름표와 글자 수, 8px 아래 입력 36px 14px), 도구 줄 36px, 본문 최소 384px px-3.5 py-3, 안내 띠, 상태 줄 32px, 하단 바 40px. 도구 줄은 bg-muted/30, 칸 36px border-e, 간격 0, 아이콘 14px muted, 켜지면 bg-foreground text-background(aria-pressed). 순서는 실행 취소, 다시 실행, 글자 서식, 제목, 목록, 인용, 코드, 링크 해제, 이미지 설명, 유튜브이고 이 묶음만 가로로 스크롤한다. 링크(w-10 sm:w-11)와 이미지(w-10 sm:w-20)는 끝에 고정한다. radix Toolbar 로 화살표 키 이동. 링크, 이미지 설명, 유튜브 주소는 320px Popover 에 취소와 적용이 있는 아래 줄. 줄을 바꾸지 않고 768px 미만에서는 위에 붙이지 않는다. 글 종류처럼 두 값은 36px ToggleGroup. 768px 이상에서 화면 높이를 고정한다. blog 의 /write 와 /edit/[id] 는 첫 칸이 글 목록 링크이고 글 번호는 제목 옆 11px 다.

- blog 의 발행은 바뀐 것이 없어도 켠다. 자동 저장이 끝난 초안은 바뀐 것이 없는 상태다.
- 줄이 여러 개가 되는 안내와 오류는 32px 상태 줄이 아니라 띠에 두고 `aria-describedby` 로 편집기에 잇는다.
- iidx-rank 는 그림을 올리면 대체 텍스트 입력이 저절로 열린다. 공지를 고칠 때는 글 종류를 바꿀 수 없다.

### 첨부 이미지와 크게 보기

보기: 96px 정사각형(640px 미만 네 칸, 1920px 이상 128px), 간격 8px, 1px 테두리, object-cover, 누르면 ImageLightbox. 이름은 그림 아래 11px 이고 원본을 새 탭으로 여는 링크다. 창은 90dvh, 최대 1024px, 양옆 16px, 머리 40px 에 1 / 3 과 이름, 끝에 40px 닫기 칸. 편집: 36px 구역 머리에 링크 추가와 이미지 올리기 칸(bar-sm, 640px 미만 그림만), 행은 32px 작은 그림과 32px 입력칸, 끝에 32px 삭제. 실패하면 문구를 보인다. 인쇄에서는 이름과 주소를 글자로 남긴다.

- 예매 확인서처럼 읽어야 하는 그림은 96px 로 볼 수 없다. 이름을 원본을 새 탭으로 여는 링크로 두고, 잘린 이름의 전체를 `title` 에 넣는다.

## 소개, 약관, 도구 화면

### 소개 화면의 첫 구역

LandingHero. flex flex-col gap-3 bg-card p-4 sm:p-6, 왼쪽 정렬, 최소 높이 없음. 9px font-mono 영문 표식, h1 display 24px(640px 이상 30px)/600 한 색, 6px 아래 한 줄 소개 14px, 설명 12px muted, 버튼 lg 36px(첫 버튼 default, 나머지 outline, 간격 8px, 640px 미만 세로). xl 부터 왼쪽 487px 와 나머지를 1px 선으로 나누고 두 칸이 남는 화면 높이를 받아 세로선이 바닥글까지 이어진다. 구역 사이는 페이지 바깥의 gap-px 하나. 좌우를 나누는 격자에는 gap-px bg-border 를 두지 않고 왼쪽 칸이 xl 부터 border-e, 좁은 폭에서 border-b 를 갖는다. scan-cropper 는 lg 부터 1.06fr 와 0.94fr 두 칸과 안쪽 여백 24px, 화면을 채우는 높이를 유지한다. trip 의 지구본과 모션 설정도 유지한다.

- 제목은 언어마다 완성된 문구 하나로 둔다. 조각을 이으면 일본어와 한국어의 띄어쓰기가 틀린다.
- scan-cropper 첫 구역의 두 칸 비율, 24px 여백, 특징 세 칸의 선은 지적받아 정한 값이다. [지적 기록](../../feedback/2026-12-01-layout-regressions.md)
- trip 은 구역의 면과 선을 움직이지 않고 안쪽 내용만 나타나게 한다.

### 소개 화면의 구역, 단계, 시작 유도

구역은 전체 폭 SectionBar 36px(제목 12px/600)로 시작하고 아래 글 칸은 px-3.5 py-4 에 첫 문장 14px/600, 설명 12px muted. xl 부터 왼쪽 487px 글 칸, 오른쪽 내용. 기능 칸은 LineClipFrame 안의 bg-card p-4 gap-2, 아이콘 14px muted 또는 번호 11px, 제목 14px/600, 설명 12px muted, 1열, 640px 2열, 1024px 3열, 6칸은 2560px 에서 6열. 단계는 ol 안의 min-h-14 행, 번호 01 은 11px font-mono muted, 제목 12px/500, 설명 11px muted, 말줄임 없음. 시작 유도는 p-4 sm:p-6, md 부터 왼쪽 글(14px/600, 12px)과 오른쪽 36px 버튼. 좌우를 나누는 격자에는 gap-px bg-border 를 두지 않고 왼쪽 칸이 xl 부터 border-e, 좁은 폭에서 border-b 를 갖는다. 등장 효과는 칸의 면과 선이 아니라 안쪽 내용에만 준다.

- 막대 제목이 `h2` 다. 한 줄에서 말줄임하므로 문구를 바꾸면 세 언어를 380px 폭에서 잰다.
- 단계의 설명은 자르지 않는다. scan-cropper 는 파일 형식의 이름이 여기에만 있다.

### 약관과 개인정보처리방침

머리 bg-card p-4 sm:p-6 gap-4: 제목 display 24px(640px 이상 30px), 설명 14px muted, 시행일 12px(값은 time 요소, 숫자만이면 font-mono). 1px 선 아래 본문은 공통 Prose 14px 줄 높이 1.7, 폭 제한 없음. 절은 section mt-8 first:mt-0 gap-4, 절 제목 18px/600 과 아래 선, 소제목 16px 과 위 간격 24px. 표는 Table 이고 머리 32px, 칸 px-3 py-2 align-top, 행 머리글은 normal-case 와 줄바꿈. 저장 키와 쿠키 이름은 Typography code 11px 에 box-decoration-clone wrap-anywhere. h1 은 하나이고 한 화면에 문서가 둘이면 h2, h3 으로 내린다. trip 은 sp-prose 가 든 @sharpening/css/components 를 가져온다.

- 시행일과 trip 의 동의 버전은 모양을 바꾸면서 고치지 않는다. 버전이 바뀌면 가입이 거절될 수 있다.
- 표의 저장 이름은 실제로 저장하는 코드와 같은 상수에서 읽는다. 손으로 다시 적지 않는다. 대소문자를 바꾸는 머리글 모양이 이름에 걸리지 않게 한다.
- iidx-rank 의 표는 640px 미만에서 업체 열을 26% 로 넓힌다. 그보다 좁으면 이름이 낱말 가운데에서 끊긴다.

### 개발자 안내와 설치 안내

왼쪽 487px(xl)에 LandingHero, 오른쪽에 첫 내용. 개발자 안내는 오른쪽이 빠른 시작: SectionBar 36px, 설명 12px, CodeBlock bash(아래 선 하나만). 아래는 5칸 격자(1열, 768px 2열, 1280px 3열, 1920px 5열), p-4, 제목 14px/600, 설명 12px, 코드 한 줄은 Typography code 11px. 설치 안내는 오른쪽 bg-background 칸 가운데에 화면 그림 195px, 기기 구역은 SectionBar 와 3칸(번호 11px muted, 제목 14px, 단계 12px), 안내 3칸, 맨 아래 36px 맺음 줄에 돌아가기 칸.

- OpenAPI 링크에는 언어가 붙지 않고, 로그인과 토큰 관리 링크에는 붙는다. 예시 토큰은 자리 표시만 쓴다.
- `CodeBlock` 을 감싼 칸에 `min-w-0` 이 없으면 390px 에서 화면이 옆으로 밀린다.

### AI 대화

머리는 옆 패널 40px, 화면 안 구역 36px, 제목 12px/600. 모델 막대 h-9: 제공자, 모델, 추론 강도 칸을 1px 선으로 나눈 테두리 없는 NativeSelect 12px, 안쪽 1px 포커스. 목록은 bg-background, p-3, gap-3, 스크롤 영역에 relative. Bubble user 와 assistant, 최대 min(85%, 40rem), 12px leading-relaxed, 답변은 Markdown 12px. 보낸 쪽은 sr-only. 기다리는 동안 왼쪽 말풍선에 14px Spinner 와 상태 글자, 실패하면 목록 끝에 Alert 와 다시 보내기(outline sm), 없으면 Empty. 입력은 p-3.5 안의 Textarea 최소 80px, 최대 128px, 14px, resize-none, 이름표 sr-only. 맺음 줄 h-9 border-t: 글자 수 11px 는 버튼 바로 앞, 끝 칸 보내기 signal bar-sm, 나머지 ghost border-s, 받는 동안 같은 칸이 중지. 제안의 거절, 승인, 적용도 36px 맺음 줄의 칸이고 지금 할 수 있는 다음 동작 하나만 default.

- 다시 보내기는 실패한 질문을 다시 보낸다. 같은 질문을 목록에 한 번 더 쌓지 않는다.
- trip 은 사용자의 키로 요금이 나간다. 서버가 실패로 끝낸 뒤에만 다시 보내기를 보이고 Enter 는 줄을 바꾼다. calendar 는 Enter 로 보낸다.
- 누가 보냈는지는 `sr-only` 로도 읽힌다.

### 그림을 보는 바탕과 색 견본

그림이 놓이는 면은 bg-sidebar, 가운데, object-contain. 사진과 파일을 보이는 틀은 여백 없음, 고치거나 확인하는 작업 면은 여백 16px. 패널 안에서는 테두리 없이 좌우 끝까지 채우고 따로 놓인 그림만 1px 테두리. 틀 위의 머리는 36px. 불러오는 중 Skeleton, 실패는 image-fallback, 그릴 것이 없으면 Empty. 그림 위에 버튼을 띄우지 않는다. storage 상세는 16:9. 색 견본은 각진 네모, 12px 글자 옆 10px, 11px 이하 옆 8px, 간격 6px(행과 선택 상자는 8px). 바탕과 같아질 수 있는 색이 섞인 묶음은 모두 1px border-muted-foreground.

- 키캡, 기판, 구리, 3D 재질의 색은 실물의 색이라 토큰으로 바꾸지 않는다.
- 노랑, 초록, 흰색 견본은 `border-border` 로는 가장자리가 흐리다.

## 로그인, 프로필, 설정

### 로그인과 가입

머리말을 유지하고 그 아래를 gap-px bg-border 두 칸으로 나눈다. 소셜만 있으면 768px 이상 256px 와 나머지, 1280px 이상 487px 와 나머지. 폼이 있는 trip 은 1280px 미만에서 한 칸. 왼쪽: SectionBar 36px(AUTH, 계정 종류), h1 display 24px(640px 이상 30px), 설명 12px, 상태 Alert, 버튼이나 폼(max-w-md). 오른쪽: SectionBar 와 56px 두 줄 행. 소셜 버튼은 lg 36px, 아이콘 14px 한 색, 소셜만 있으면 모두 default, 폼이 있으면 outline 두 열이고 폼 위에 둔다. 그 아래 또는 구분선, 이름표 12px, Input 32px, 비밀번호는 InputGroup 안의 보기 칸, 제출 lg 36px default 와 그 옆 돌아가기 outline lg(640px 미만은 아래). 소셜만 있는 화면에도 돌아가기를 둔다. 서버 오류는 제출 위의 Alert. 누르면 Spinner 와 함께 모든 제공자 버튼이 잠긴다. 이미 로그인했으면 Alert 와 돌아가기, 로그아웃. trender 는 GitHub 버튼 하나만 둔다.

- 버튼 줄에는 `max-w-md` 를 주지 않는다. 영어에서 세 버튼이 넘친다.
- 제공자가 하나도 없으면 구분선까지 숨긴다. 제공자 화면에서 뒤로 돌아오면 잠긴 버튼이 풀려야 한다.
- `autoComplete`, `aria-invalid`, `ref` 가 입력까지 전달돼야 비밀번호 관리자가 동작한다. 보기 버튼은 `type="button"` 이다.

### 프로필 머리와 아바타

본문 칸 768px 이상: 띠 64px, bg-card, border-b. 신원 칸 256px(px-3.5 py-3 gap-3, Avatar 40px, 이름 14px/600, 아이디 11px font-mono), 사실 칸 64px 이 남는 폭을 나누고(1024px 이상 232px 씩), 끝에 동작 칸(outline sm). 본인은 프로필 설정, 다른 사람은 28px 더보기 메뉴(신고, 차단)이고 차단했으면 차단 해제 버튼을 보인다. iidx-rank 의 팔로우는 버튼으로 남는다. 대문이 있으면 위에 h-32, 없으면 그리지 않는다. 소개는 띠 아래 한 칸 12px. 좁으면 신원 줄 오른쪽 끝에 동작, 그 아래 사실 칸 두 열. 이름은 trip 에서 h1, iidx-rank 에서 h2. 아바타는 24, 32, 40, 44px 네 가지, 모서리 2px, 1px 선, 머리글자는 낱말마다 두 자까지 대문자 11px font-mono(24px 는 9px). 불러오는 자리도 같은 사각형이다.

- 화면 폭이 아니라 본문 칸의 폭으로 나눈다. 사이드바가 있으면 768px 화면의 본문은 512px 뿐이다.
- 대문 미리보기는 실제 화면과 같은 폭에 둬야 잘리는 부분이 같다.
- 아바타의 `alt` 는 비어 있다. 이름이 옆에 없는 자리에는 `sr-only` 이름을 둔다.

### 숫자 칸

dl grid gap-px bg-border, 칸 bg-card. 이름 11px muted leading-4, 값과 간격 4px. 딸린 값: h-16(64px), px-3.5, 값 12px/600(날짜, 수, 식별자는 font-mono). 핵심 숫자 하나: px-3.5 py-3, Typography metric 24px/600 줄 높이 32px, 76px. 두 수나 단위가 붙은 값: submetric 20px/600 줄 높이 28px, 72px. 0 은 muted. 줄 끝에 빈 칸이 남지 않게 마지막 칸이 남은 열을 차지한다. 핵심 24px: trip /trips 네 칸, trender 기업별 기사 수, iidx-rank 보면 수와 /import 결과. 20px: keyboard-studio 여덟 칸, iidx-rank 플레이 수, scan-cropper 예상 크기. 12px: trip /u, iidx-rank /settings 와 홈의 가져오기 수, 기록 상세, blog 글 정보와 로그.

- 영문 코드 이름만 9px 을 쓴다. 한글과 일본어 이름에는 작다.
- 격자 안에 격자가 들어가는 trip 은 불투명한 선 색(`--seam`)을 쓴다. 어두운 테마의 선 색은 반투명이다.

### 설정 화면

제목 막대 40px, 구역 머리 36px, 전체 폭 행, 하단 저장 바 40px. 행은 본문 칸 768px 이상에서 세 칸: 이름표 256px(border-e, px-3.5, 12px/500), 입력 232px(px-2 py-1.5, Input 32px), 설명 11px muted. 45px, border-b. 좁으면 세로로 쌓는다. 오류는 입력 아래 FieldError 11px. Switch 는 입력 칸 왼쪽, Textarea 와 체크박스 묶음은 남는 폭까지. 따로 처리하는 동작은 행 끝 80px 칸(ghost bar-sm, border-s, 지우는 일은 올릴 때만 빨강). 사진 행은 57px: Avatar 44px, outline sm 사진 선택(Upload 14px)과 제거, 지울 것이 없으면 제거는 비활성. 대문 미리보기는 구역 전체 폭의 h-32. 본문 1536px 이상은 구역을 두 열로 놓는다. 프로필 폼만 저장 바에 묶고 사용자명 변경, 차단 해제, 가져오기는 바로 처리한다.

- 사진과 대문의 상태도 바뀐 것에 넣는다. 올리는 동안에는 저장과 제거를 막는다. 늦게 끝난 업로드가 되살아난다.
- 업로드를 쓸 수 없어도 이미 있는 그림은 지울 수 있다.
- 사용자명 변경, 차단 해제, 가져오기는 바로 처리하므로 저장 상태에 세지 않는다.
- 저장 막대는 폼 밖에 있으므로 버튼에 `form` 속성을 준다. 그래야 Enter 제출과 검증이 그대로 된다.

## 구역 머리, 거르기, 쪽 이동, 날짜와 숫자

### 구역 머리와 전체 보기

h-9(선 포함), border-b 1px, bg-card(옆 칸은 bg-sidebar), px-3.5, gap-2.5. 제목 h2 12px/600 말줄임, 개수 11px font-mono, 설명 11px muted 는 제목 뒤 한 줄이고 640px 미만에서 숨긴다. 상태를 알리는 설명은 숨기지 않는다. 긴 설명은 본문 첫 줄에 둔다. 끝은 막대를 채우는 칸(bar-sm 최소 80px, bar-icon 40px, border-s). 전체 보기는 '전체' 와 화살표 12px. 나란한 목록과 글 끝은 목록 아래 h-9 border-t 맺음 줄에 '<구역> 모두 보기' 와 화살표. 높이가 정해진 iidx-rank 홈의 칸은 머리에 둔다. 읽는 이름에는 구역 이름을 넣는다. 구역 안의 작은 소제목은 24px 줄 11px.

- 640px 미만에서 숨는 설명에 상태나 꼭 필요한 뜻을 담지 않는다. 필요하면 본문의 첫 줄로 옮긴다.
- trender 의 언어별 구역은 `lang` 을 목록에만 건다. 한국어 맺음 줄이 다른 언어로 읽히지 않게 하려는 것이다.

### 검색과 거르기, 정렬

h-9, border-b, bg-card, 칸 사이 간격 0. 검색: 돋보기 14px, 테두리 없는 Input 12px, 안쪽 1px 포커스, 끝 80px 칸에 '검색'. 하나만 고르기: 칸 px-2.5(1024px 이상 px-3), 11px/500 muted, 고르면 bg-foreground text-background, 칸마다 border-e(마지막도), 넘치면 가로 스크롤. 주소가 바뀌면 링크와 aria-current, 화면 상태면 ToggleGroup flush. 펼쳐 고르기: 막대 안은 테두리 없는 NativeSelect 칸 92~128px, 막대 끝은 ghost bar-sm 에 아이콘과 지금 값(최소 80px, 좁으면 40px 그림), 기본값은 muted, 고르면 foreground, 그림만 남는 폭에서는 bg-muted. 메뉴 항목 28px. 조건 줄: 조건이 있을 때만, bg-muted/20 px-3.5 py-2, Badge secondary 와 X, 결과 수 11px, 초기화 ghost xs. 고른 수는 Badge 20px. 제출 없이 바로 거르는 iidx-rank 난이도표 검색만 다르다.

- JavaScript 없이도 GET 으로 검색되고 다른 조건이 남는다. 숨긴 입력을 지우지 않는다.
- 고른 칸을 다시 누르면 `ToggleGroup` 이 빈 값을 준다. 하나는 꼭 골라야 하는 자리에서는 무시한다.
- 정렬의 방향은 읽는 이름에 넣는다. 조건을 빼는 버튼에도 조건 이름을 넣는다.

### 탭과 보기 전환

탭: TabsList h-9, bg-muted/35, border-b, 칸 px-3.5 12px/500 muted, 고르면 bg-card foreground 600 과 아래 1px 선, 칸마다 끝 선. 주소가 바뀌는 탭도 같은 모양의 링크. 넘치면 가로 스크롤, 고른 탭이 보이게 옮긴다. 전환: 본문과 패널은 ToggleGroup default 32px, 칸 사이 1px, 11px/500, 고른 칸 반전. 막대 안은 variant='flush' 로 막대를 채운다. 켜고 끄는 하나는 Toggle. 여러 줄로 놓는 색 고르기는 같은 32px 칸의 격자. 묶음에 이름을 준다. 거르기와 정렬에는 탭 모양을 쓰지 않는다. JSON 편집기 막대와 이어지는 keyboard-studio 의 탭은 40px 를 유지한다.

- 고른 탭이 주소에 남는 화면(trip 의 여행 보기)은 공유 화면에서 주소를 바꾸지 않는다.
- scan-cropper 는 값을 바꾼 조정 탭에 점을 찍는다. 옆으로 밀려 보이지 않는 탭의 변경을 알린다.

### 쪽 이동과 목록의 끝

화면 끝은 h-sub-bar 40px(위 선 포함), 구역 안은 h-9. bg-card. 왼쪽 총 개수 11px, 오른쪽 Pagination flush: 첫 쪽과 끝 쪽 44px, 이전과 다음 80px(글자와 화살표), 번호 최소 36px, 끝에 1 / 5쪽 최소 80px. 칸마다 border-s, 지금 쪽 bg-primary. 목록 칸 768px 미만은 번호를 숨기고, 640px 미만은 40px 이전과 다음, 최소 40px 의 1 / 5 만 둔다. 포커스 안쪽 1px. 사이드바가 있으면 푸터와 같은 줄. 이어 불러오는 목록은 h-9 막대: 왼쪽 보인 수, 끝 80px 칸에 더 불러오기(640px 미만 그림만), 불러오는 중 Spinner 14px 와 글자, 끝나면 마지막 기사입니다, 실패는 Alert 와 다시 시도. 실패 뒤에는 자동으로 다시 부르지 않는다.

- 실패한 뒤에는 자동으로 다시 요청하지 않는다. 사람이 누를 때만 한다.
- blog 의 더 불러오기는 다음 쪽 주소로 가는 링크라 JavaScript 없이도 된다. trender 는 커서를 쓰므로 버튼이고 전체 수를 모른다.
- storage 의 총 개수에는 폴더가 들어 있지 않다.

### 날짜와 시각

날짜 2026.12.25, 날짜와 시각 2026.12.25 09:30(24시간), 방금 저장한 시각만 09:30. time 요소와 dateTime, 숫자는 font-mono tabular-nums, 목록과 댓글 11px muted, 속성 값 12px. 시간대는 한국 시각, storage 만 방문자의 시간대. 날짜만 보이는 행은 title 에 시각까지. 기간은 2026.12.25 – 12.27, 해가 바뀌면 뒤에도 연도, 하루면 날짜 하나. 요일이 필요한 trip 은 뒤에 (금–일)을 본문 글꼴로. 월 제목 2026.12, 읽는 이름은 2026년 12월. DatePicker 의 값도 점으로 쓴다. 상대 시각은 만들지 않는다. 법적 문서의 시행일은 긴 표기를 쓴다.

- 사용자가 정했다. 연도를 앞에 두는 숫자 표기라 언어가 달라도 월과 일이 뒤바뀌어 읽히지 않는다. 만드는 함수는 [공통 조각 문서](../shared-code.md)에 있다.
- calendar 의 월 제목은 보이는 글자를 `aria-hidden` 으로 두고 `2026년 12월` 을 따로 읽게 한다.

### 개수, 비율, 파일 크기

숫자 11px font-mono tabular-nums foreground, 0 은 muted, 천 단위 쉼표. 단위와 이름은 본문 글꼴 muted, 붙여 쓴다. 비율은 3 / 12, 앞의 수만 foreground, 빗금과 뒤는 muted, 백분율은 75%. 폭이 정해진 44px 칸(trip 의 달력 버튼)에서만 9px. 번역 문구는 t.rich 로 숫자만 감싼다. 파일 크기는 512 B, 1.0 KB, 1.5 MB, 2.0 GB: 1024 마다 단위를 바꾸고 KB 부터 소수 한 자리, 쉼표 없음, 11px font-mono muted.

- 번역 문구를 숫자 앞뒤로 쪼개지 않는다. 일본어와 영어의 어순이 달라 `t.rich` 로 숫자만 감싼다.
- 큰 숫자에는 고정폭 글꼴을 쓰지 않는다. 두 값이 든 칸이 390px 에서 잘린다.

## 버튼과 저장

### 저장 막대

h-sub-bar 40px(위 선 포함), bg-card, 그림자 없음. 시작 쪽 px-3.5 에 Marker(role='status', 11px): 저장 안 된 변경, 저장 중, 저장됨 14:03, 저장 실패, 저장 충돌, 입력 확인 필요. 끝 쪽에 되돌리기(ghost bar-sm)와 저장(signal bar-sm, Save 14px), 칸마다 border-s, 최소 80px, 어느 폭에서나 글자를 남긴다. 새 글은 취소와 등록, 수정은 취소와 저장. 바뀐 것이 있을 때만 켜고 비활성은 opacity-40. blog 의 발행과 초안 저장은 늘 켜 둔다. 되돌리기는 한 번 묻는다. 저장하지 않고 링크, 탭, 날짜를 옮기면 AlertDialog, 새로고침과 창 닫기는 beforeunload. 폼 안에는 저장 버튼을 두지 않고 form 속성으로 잇는다. 768px 이상은 화면 높이를 고정해 본문만 스크롤하고 사이드바 푸터와 같은 줄, 미만은 내용 끝에 두고 그 아래 GoToTopRail. 권한이 없으면 그리지 않는다.

- 탭이나 날짜를 바꿀 때도 묻는다. trip 의 편집 화면은 링크가 아니라 상태로 옮긴다.
- 폼이 둘인 화면은 저장 하나가 바뀐 폼을 차례로 저장하고, 실패한 쪽의 이름을 상태에 적고 입력을 남긴다.

### 막대 안의 버튼과 툴팁

Button ghost bar-sm: h-full, 11px/500, px-2.5, 최소 80px, 아이콘 14px(36px 구역 머리에서는 12px), muted, 올리면 foreground 와 bg-muted/60, border-s 하나, 모서리 0. 제목 막대의 아이콘 있는 칸은 640px 미만에서 40px 그림 칸과 aria-label. 그림 칸은 bar-icon 40px, 제목 막대의 끝에서 두 번째는 640px 이상 44px. 채운 칸은 막대에 하나: 저장, 발행, 게시, 보내기는 signal, 스캔과 인쇄는 default. 추가 버튼은 보이는 글자 '추가' 와 대상까지 적은 aria-label. 막대는 줄을 바꾸지 않고 넘치면 가로로 넘긴다. 툴팁은 200ms, 11px, 이름과 Kbd(Mac ⌘B, 그 밖 Ctrl+B). 글자 없이 그림만 있는 칸에 붙이고 닫기, 계정, 메뉴 열기, 쪽 이동, 좁은 폭에서만 글자가 숨는 칸에는 붙이지 않는다. 버튼에 title 속성을 주지 않는다. 막힌 이유가 있는 버튼은 aria-disabled 로 두어 툴팁을 살린다. ⌘B 는 편집기 안에서 굵게만 적용한다.

- 영어와 일본어는 80px 를 넘을 수 있다. 고정 폭이 아니라 최소 폭으로 둔다.
- 막대를 채우는 칸은 터치 영역을 따로 넓히지 않는다. 화면 끝에서 넓히면 가로로 넘친다.
- 단축키는 편집기가 이미 처리한 입력(`defaultPrevented`)이면 무시한다. 메뉴 항목 안의 글쇠에는 `aria-hidden` 을 주고 항목에 `aria-keyshortcuts` 를 둔다.

### 패널 안의 버튼과 처리 중 표시

Button sm 28px, 11px, px-2.5, 2px 모서리, 아이콘 14px 앞. 주 default 하나, 보조 outline, 취소 ghost, 간격 8px. 입력과 같은 줄이면 모두 32px. 줄 안의 작은 초기화만 xs 24px. 화면을 대표하는 동작(로그인, 내려받기, 소개의 버튼)은 lg 36px 12px px-4 이고 나란한 버튼도 36px. 640px 미만에서 두 개 이상이면 위아래. 복사는 outline sm, Copy 14px, 대상을 적은 글자(링크 복사), 성공과 실패를 토스트로 알린다. 처리 중: 아이콘 자리에 Spinner 14px text-current, 글자는 그대로, aria-disabled 와 aria-busy, opacity-40, cursor-progress, 폼 제출도 막는다. 진행 문구는 Spinner 의 이름으로 옮기고 몇 초 넘게 걸리는 일은 버튼 밖에 상태를 남긴다.

- `aria-disabled` 는 Enter 로 하는 제출을 막지 못한다. 폼의 제출 처리에서도 끝낸다.
- 한 번만 보이는 토큰은 복사에 성공해도 바로 지우지 않고 닫기 버튼을 둔다.

### 좋아요와 북마크

개수가 없으면 ghost bar-icon, 있으면 ghost bar-sm. 아이콘 14px, 꺼짐은 외곽선 muted, 켜짐은 fill-current foreground. 배경과 아래 선은 바꾸지 않는다. 개수 11px font-mono, 0 은 흐리게. 이름은 고정하고 aria-pressed 하나로 상태를 알린다. 처리 중에는 aria-disabled. 글 화면의 좋아요는 본문 끝 h-9 border-t 줄의 시작 쪽 칸(border-e). 로그인하지 않으면 로그인 뒤 돌아오는 링크.

- 로그인하지 않은 trender 목록의 북마크 자리는 누를 수 없는 그림이다. 버튼으로 두면 행마다 Tab 이 멈춘다.

## 입력, 창, 알림

### 알림의 위치

Toaster position='top-center', offset top calc(var(--sp-dim-header-height) + 0.5rem), 휴대폰은 calc(var(--sp-dim-header-height-mobile) + 0.5rem). 폭 320px(600px 이하 양옆 16px), 1px 테두리, 시작 쪽 4px 상태색 선, 제목 12px/600, 설명 11px muted, 닫기 20px. 사이트별 toastOptions 를 두지 않고 영역 이름만 언어별로 넘긴다. resume 은 위 여백 기본값 24px 과 print:hidden.

- `toastOptions` 를 넘기면 Sharpening 의 모양이 사라진다. 자리는 `SiteProviders` 가 정한다.

### 확인 창과 위험 버튼

AlertDialog max-w-md 448px. 머리 p-4 border-b-0, 제목 14px/600 명사형(댓글 삭제), 설명 12px muted 에 없어지는 것과 삭제한 뒤에는 되돌릴 수 없습니다. 버튼 줄 border-t bg-muted/35 p-3 gap-2, 취소 ghost sm, 실행 destructive sm 28px. 640px 미만은 실행이 위. 잃는 것이 없는 채택만 default. 처리 중에는 Spinner 14px 와 같은 글자, 두 버튼과 Esc 잠금, 실패하면 열어 두고 토스트. 바로 반영되는 일은 바로 닫는다. 실행 글자가 … 취소 인 창만 닫는 글자를 닫기로 한다. 본문에 입력이 있으면 p-4 칸에 두고 이때만 머리 아래 선을 남긴다. 위험 버튼: 패널에서는 destructive sm 과 Trash2, 메뉴에서는 선 아래 마지막 빨간 항목, 행과 막대에서는 흐린 그림이고 올릴 때만 빨강. 거절과 신고에는 빨강을 쓰지 않는다.

- 영어와 일본어의 제목은 명사형이 아니라 `Delete comment`, `コメントを削除` 처럼 짧은 동작으로 적는다. 대상의 이름은 설명의 첫 문장에 넣는다.
- 버튼 이름 `삭제`, `예약 취소`, `작업본 버리기` 와 `log-delete-confirm` 은 연동 시험이 찾는다.
- 확인 창을 연 행이 사라지면 초점을 목록의 제목이나 추가 버튼으로 옮긴다.
- 성공했을 때만 창을 닫고 입력을 비운다.

### 입력이 있는 대화상자

Dialog max-w-md 448px. DialogHeader p-4 와 아래 선, 제목 14px/600 명사형, 닫기 24px X 14px(끝과 위에서 12px), 이름은 사이트 언어. 본문 p-4 gap-4, 길면 안에서 스크롤. DialogFooter bg-muted/35 p-3, 취소 ghost sm, 저장 default sm 28px. form 으로 받고 성공할 때만 닫는다. 한글 조합 중의 Enter 는 무시한다. 신고 창 제목은 글 신고, 댓글 신고, 사용자 신고. 편집기의 링크 입력은 대화상자가 아니라 320px Popover.

- 다른 폼 안에서 열리는 창은 제출 이벤트가 바깥 폼으로 퍼지지 않게 막는다. 막지 않으면 글까지 저장된다.
- 입력 이름 `폴더 이름`, `새 이름` 과 버튼 `저장` 은 연동 시험이 찾는다.

### 이름표와 입력칸

Field gap-1.5: FieldLabel 12px/500 foreground(오류면 destructive), 끝에 11px muted 로 필수나 글자 수, 입력, FieldDescription 11px muted, FieldError 11px/500. 묶음 사이 16px(320px 이하 칸은 12px). Input 32px 12px, 글 제목은 36px 14px, 단위와 확장자는 InputGroupAddon. Textarea 최소 80px, resize-none, 내용만큼 320px 까지. 768px 미만은 input, textarea, select 모두 16px. 스위치 줄은 이름표와 설명 왼쪽, Switch 오른쪽 끝, 사이 16px. 체크박스는 16px, 8px, 글자 12px/400 muted. 글자를 눌러도 바뀐다. 슬라이더는 이름 왼쪽 12px, 값 오른쪽 11px font-mono, Slider h-4 와 touchAction 'pan-y'. 설정 화면은 settings-screen 의 행을 쓴다.

- trip 의 AI 키는 비밀 값이라 보이기 버튼을 넣지 않는다. 이름표가 같으므로 제공자 이름이 든 `aria-label` 을 준다.
- 동의 문장처럼 뜻이 있는 긴 이름표는 자르지 않고 줄을 바꾼다.
- `비밀 댓글`, `종일` 은 연동 시험이 찾는 이름이다.

### 날짜 고르기와 작은 달력

DatePicker 32px outline, 달력 아이콘 14px, 값 2026.12.25 font-mono, 고르기 전 문구 muted. 비울 수 있으면 옆에 28px X(값이 없으면 비활성). 시각은 한 줄에 날짜, 시 64px, : , 분 64px. 768px 미만에서 날짜가 두 열이면 달력 버튼의 끝 여백은 4px 이고, 시각은 자리가 모자라면 다음 줄로 간다. 달력은 256px p-3, 달 제목 2026.12 12px/600, 이동 버튼 24px, 요일 9px, 날짜 칸 28px 11px/500, 사이 1px, 고른 날 bg-primary. 오늘은 600 과 1px 테두리, 막힌 날 opacity-40, 다른 달 날짜는 비운다. 맨 위에 32px 직접 입력 줄. calendar 사이드바의 표시용 달력은 40px 머리와 6줄 높이를 유지하고 오늘을 채운다. trip 일정과 항공의 시각 칸은 글자 입력이다.

- 여행의 종료일은 시작일의 달에서 열린다.
- 채운 칸이 calendar 에서는 오늘, 다른 사이트에서는 고른 날이다. calendar 의 월 격자와 맞춘 것이다.
- 다른 달의 날짜를 비워도 6줄 높이는 유지한다. 달을 넘길 때 아래 목록이 움직이지 않는다.

### 선택 상자

글자뿐이면 NativeSelect, 색이나 그림이 있으면 Select, 검색이 필요하면 option-combobox. 모두 32px 12px 2px 모서리. Select 는 여는 상자와 항목(28px)에 10px 견본과 이름을 8px 간격으로 두고 말줄임, 체크는 끝 쪽, shadow-lg. 고르기 전 문구 muted. 검색 상자는 outline 버튼과 ChevronsUpDown 14px, 창은 버튼 폭(최소 224px), 맨 위 32px 검색칸이 끝까지 닿고 아래 선, 항목 28px, 목록 최대 224px, 체크 12px signal 은 오른쪽 끝, 개수는 그 왼쪽, 여러 개면 36px 맺음 줄. 없음은 별도 값 none 으로 두고 저장할 때 null.

- 검색 상자의 버튼에 초점이 있을 때 글자를 치면 그 글자로 검색이 열린다. 한글은 버튼에서 조합을 시작할 수 없어 창만 연다.
- 작은 창 안에서 목록을 열고 Esc 를 누르면 목록만 닫힌다.
- 두 사이트가 저장하는 색의 값은 다르다. calendar 는 `bg-blue-500` 같은 클래스 이름, trip 은 의미 토큰이다. 아홉 색 밖의 calendar 색은 회색 견본으로 보인다.

### 파일 고르기

막대 안은 칸 버튼, 폼 안은 outline sm 28px 과 Upload 14px. 올리는 동안 그림이 Spinner. 지우기는 옆의 같은 크기 버튼이고 지울 것이 없으면 비활성. 안내 11px muted. 이미지가 아닌 파일은 Attachment 칩 28px(이름, 크기, 제거). 끌어 놓는 자리는 Empty hasReticle: 모서리 표시 80px, 그림 24px signal, 제목 14px/600, 설명 12px, 32px default 버튼, 끄는 동안 bg-background/90 덮개.

- 형식과 용량 안내는 버튼의 `aria-describedby` 로 잇는다.
- scan-cropper 의 첫 화면은 빈 화면이 아니라 첫 동작이라 버튼이 28px outline 이 아니라 32px 기본 버튼이다.

## 빈 화면, 오류, 불러오는 중

### 불러오기 실패와 오류 안내

구역: 바깥 p-3.5(이미 여백이 있으면 0) 안의 Alert destructive(1px, 시작 쪽 4px, bg-popover, px-3 py-2.5). 제목은 p 12px/600 leading-4 와 TriangleAlert 14px, 설명 11px, 버튼 outline sm 28px 과 RotateCw. 넓으면 버튼 오른쪽, 좁은 칸은 아래 12px. 받은 내용이 있으면 지우지 않는다. 폼 전체 오류는 제출 버튼 위의 같은 Alert 이고 토스트를 겹쳐 띄우지 않는다. 화면 전체: 가운데 최대 448px Alert, px-4 py-3.5, 다시 시도(outline sm)와 홈으로(ghost sm), 최소 288px, 사이드바와 제목 막대는 남긴다. 화면에는 정해 둔 문구만 보인다. 제목은 마침표 없이, 설명은 마침표로 끝낸다.

- 다시 시도가 성공하면 버튼이 사라진다. 버튼에 초점이 있었으면 불러온 구역으로 옮긴다.
- 오류의 원문은 화면에 보이지 않고 콘솔과 서버 로그에 남긴다.
- 다시 해도 같은 결과인 실패(본문을 표시할 수 없음)에는 버튼을 두지 않는다.

### 빈 화면과 로그인 안내

본문 전체: Empty min-h-72 flex-1 bg-card, lucide 24px muted, 제목 14px/600, 설명 12px muted 한 줄, outline sm 28px 버튼 최대 하나. 아직 없음은 내용 그림, 조건에 맞는 것이 없음은 SearchX 와 필터 초기화. 구역 안: 그림 없이 min-h-36, 폼 안과 작은 칸은 min-h-0 p-3.5. 로그인 필요는 LogIn 그림과 로그인 버튼(LogIn 14px), 볼 수 없음은 Lock. 제목 막대는 남긴다. 존재를 숨기는 관리 화면은 404 다. trip 의 빈 여행 목록은 새 트립 버튼 하나이고 예시 만들기는 제목 막대에 남는다.

- 비공개 프로필과 없는 프로필은 문구와 그림이 같다. 다르면 비공개라는 것이 드러난다.
- iidx-rank 의 가져오기는 로그인 화면으로 옮기지 않고 대화상자로 로그인한다. 옮기면 받은 기록을 잃는다.
- 빈 화면이라도 제목 막대의 `h1` 은 그린다. `Empty` 의 제목은 `p` 다.

### 없는 주소(404)

bg-background, min-h-72 flex-1, 가운데, gap-2.5, p-6. SearchX 24px 를 56px 칸에 테두리 없이, 9px font-mono ERROR 404, h1 14px/600, 설명 12px muted max-w-xs, 버튼 32px default 홈으로와 outline 목록(640px 미만 세로). 머리말이 있으면 그대로 둔다. 셸 안의 없는 글은 사이드바와 제목 막대를 남기고 본문 칸에만 그린다.

- 사이트를 모르면 사이트 이름이 없는 최소 화면(`src/app/global-not-found.tsx`)을 한국어로 보인다.

### 불러오는 중

첫 로딩: 실제 머리, 칸, 선을 그리고 글 자리만 Skeleton(10~14px 막대, 아바타는 같은 크기의 2px 사각형). 행은 36px 와 56px 그대로. 댓글은 실제 여백에 맞춘다. 그림과 3D 자리만 한 덩어리. 투명도와 원을 쓰지 않는다. role='status' aria-busy 와 번역한 이름. 다시 불러올 때: 결과 영역만 opacity-60, 0.15초, aria-busy. 거르기와 쪽 이동 막대는 그대로 둔다. 틈으로 선을 그리는 격자는 바탕이 있는 칸으로 감싼다. 폴더나 계정이 바뀌면 이전 내용을 남기지 않는다.

- 뼈대의 행 높이는 실제 목록과 같은 상수(`list-row-height.constant.ts`)를 쓴다.
- 계정이나 폴더가 바뀌면 이전 내용을 남기지 않고 고른 파일도 비운다.
- 오래 걸리는 이유를 알리는 문구(iidx-rank 의 가져오기)는 뼈대 위에 보인다.

### 진행 막대

Progress 6px, bg-muted, bg-primary. 위 이름 줄은 왼쪽 11px muted, 오른쪽 백분율 11px font-mono(0% 는 흐리게), 사이 6px. 36px 행 안에서는 이름과 백분율 사이에 64px, 640px 이상 96px. 좁은 칸(trip 날짜 칸)에서는 3 / 7 옆 남은 폭. 저장 용량만 80% 부터 warning, 95% 부터 destructive 와 숫자. 화면에 들어올 때 채워지는 trip 의 효과는 남기고 aria-valuenow 에는 처음부터 실제 값을 넣는다.

- 화면에 들어올 때 채워지는 trip 의 효과에서도 화면 낭독기에는 처음부터 실제 값을 준다.

### 그림을 불러오지 못한 자리

MediaImage. 불러오는 동안 Skeleton, 실패하면 min-h-24 bg-muted/40 p-3, ImageOff 16px, 11px muted 문구. 화면에는 실패 문구, alt 는 읽는 이름으로 남긴다. 크기가 정해진 자리는 그 크기를 채우고 bg-card 칸 안에 둔다. 작은 썸네일은 파일 종류 그림으로 바꾼다.

- `MediaImage` 는 실패하면 `failureMessage`, `alt`, 기본 문구 순서로 보인다. 이유를 알리려면 `labels` 나 `LocaleProvider` 로 `failureMessage` 를 넘긴다. 줄인 주소는 `getImageProps` 로 만들어 넘긴다.
