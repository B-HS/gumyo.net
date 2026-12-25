# 날짜, 표기, 공용 hook 공통화

기준일: 2026-12-25. 날짜와 시각 형식, 숫자와 문자열 처리, 화면 폭과 단축키 같은 hook, 브라우저 저장소, 파일 내려받기를 정리한다. 파일 이름은 [이름과 구조](../structure.md) 의 공통 파일 이름표를 따른다.

- 원본 경로는 병합 전 레포 기준이다. 파일의 일부만 옮기는 곳은 어느 부분인지 적었다.
- 체크박스는 합칠 때 잃기 쉬운 동작이다. 구현한 사람이 코드와 화면에서 하나씩 확인하고 체크한다.
- 코드를 읽고 썼다. 시간대 해석, 언어별 날짜 표기, 문자 참조 풀기는 짧은 코드를 실행해 확인했다. 화면은 실행하지 않았다.
- 테스트는 `tests/shared/` 아래로 옮긴다. 고칠 테스트가 있으면 절마다 적었다.

## 만드는 순서

모두 4단계(화면이 없는 공통 코드)에서 만든다. `src/shared/ui` 의 파일만 5단계다. 아래로 갈수록 앞의 파일을 쓴다.

| 순서 | 파일 | 함께 보는 문서 |
| --- | --- | --- |
| 1 | `@sharpening/core/lib/cn` 으로 교체 | 없음 |
| 2 | `math.ts`, `truncate-text.ts`, `decode-html-entities.ts`, `escape-markup.ts` | [본문과 편집기](./rich-content.md) |
| 3 | `date-only.ts`, `date.ts`, `use-today.ts` | [일정](./calendar-schedule.md) |
| 4 | `parse-positive-int.ts`, `search-params.ts`, `is-plain-left-click.ts` | [목록과 필터](./lists-filters.md) |
| 5 | `use-media-query.ts`, `use-is-hydrated.ts`, `use-is-mac-platform.ts`, `use-debounce.ts` | [셸과 이동](./shell-navigation.md) |
| 6 | `use-keyboard-shortcut.ts`, `use-unsaved-changes-warning.ts` | [테마와 언어](./theme-locale.md), [폼과 알림](./forms-feedback.md) |
| 7 | `parse-stored-json.ts`, `use-stored-value.ts`, `write-browser-cookie.ts` | [게시판과 댓글](./community.md) |
| 8 | `download-blob.ts`, `copy-text.ts`, `format-file-size.ts`, `format-link-host.ts` | [올리기와 파일](./upload-media.md) |
| 9 | `timestamp.tsx`, `count-text.tsx`, `shortcut-kbd.tsx` | [셸과 이동](./shell-navigation.md) |

같은 파일을 두 문서가 다루면 함수 이름과 인자는 이 표의 문서와 맞췄다. 한쪽을 고치면 다른 쪽도 고친다.

## 클래스 병합

`cn` 은 새로 만들지 않고 `@sharpening/core/lib/cn` 을 바로 쓴다. `import { cn } from '@sharpening/core/lib/cn'` 이다.

지우는 원본:

- `apps/calendar/shared/lib/utils.ts` 의 `cn`
- `apps/iidx-rank/src/shared/lib/utils.ts`
- `apps/keyboard-studio/lib/utils.ts`
- `apps/luck/lib/utils.ts`
- `apps/resume/shared/lib/utils.ts`
- `apps/scan-cropper/src/shared/lib/utils.ts`
- `apps/storage/shared/util/utils.ts` 와 `apps/storage/tests/shared/util/utils.test.ts`
- `apps/trender/lib/utils.ts` 의 `cn`
- `apps/trip/shared/lib/utils.ts`

trip 을 뺀 여덟 앱의 코드는 `twMerge(clsx(...))` 한 줄이고 Sharpening 의 것과 같다. trip 만 npm 패키지 `cn` 을 쓴다. 이 파일들을 가져오는 곳은 136개다. blog 는 이미 81개 파일이 Sharpening 의 것을 쓴다.

확인할 동작:

- [x] trip 의 `apps/trip/shared/ui/calendar.tsx` 와 `apps/trip/app/[locale]/(shell)/boards/[key]/[postId]/page.tsx` 는 `cn` 패키지를 바로 가져온다. 이 두 곳도 바꾸고 `package.json` 에서 `cn` 을 뺐다 (앞의 파일은 Sharpening `Calendar` 로 바뀌었다)
- [x] calendar 와 trender 의 `utils.ts` 에 함께 있던 함수를 옮긴 뒤에 파일을 지웠다. 자리는 "합치지 않는 것" 과 "HTML 문자 참조 풀기" 에 있다
- [x] `src` 안에 `twMerge` 를 직접 부르는 파일이 없다

## 화면 폭과 포인터 hook

새 파일:

- `src/shared/hooks/use-media-query.ts`
- `src/shared/constants/media-query.ts`

원본 파일:

- `apps/blog/features/editor/use-media-query.ts`
- `apps/calendar/shared/hooks/use-media-query.ts`
- `apps/storage/shared/hook/use-media-query.ts`, `apps/storage/shared/constant/breakpoint.ts`
- `apps/iidx-rank/src/shared/hooks/use-mobile.ts`
- `apps/trip/shared/hooks/use-mobile.ts`, `apps/trip/shared/hooks/use-pointer.ts`
- `apps/keyboard-studio/widgets/keeb-studio.tsx` 의 `isNarrow`
- `apps/trender/lib/hooks/use-mobile.ts`. 쓰는 곳이 없어 옮기지 않는다

모양:

```ts
useMediaQuery(query: string): boolean
useIsMobile(): boolean
const MOBILE_MEDIA_QUERY = '(max-width: 767px)'
const FINE_POINTER_MEDIA_QUERY = '(pointer: fine)'
const COARSE_POINTER_MEDIA_QUERY = '(pointer: coarse)'
```

사이트마다 다른 것은 질의뿐이다. 인자로 받는다.

- blog 편집기 `(min-width: 64rem)`, calendar `(min-width: 48rem)` 과 `(min-width: 80rem)`, storage `(max-width: 1023px)`, keyboard-studio 의 `NARROW_VIEWPORT_QUERY` 는 한 화면만 쓰므로 그 사이트의 파일에 상수로 둔다.
- trip 의 `useFinePointer` 는 부르는 곳이 지구본 하나라 만들지 않는다. `useMediaQuery(FINE_POINTER_MEDIA_QUERY)` 로 바꾼다.
- `(pointer: coarse)` 를 직접 적은 `apps/iidx-rank/src/shared/constants/checker.ts` 와 `apps/scan-cropper/src/shared/lib/share-image.ts` 도 공통 상수를 쓴다.

확인할 동작:

- [x] 서버와 hydration 중에는 `false` 다. keyboard-studio 도 처음에는 넓은 화면의 배치로 그린다
- [x] 폭이 정확히 768px 이면 `useIsMobile` 이 `false` 이고 CSS 의 `md` 와 맞는다
- [x] 창 크기를 바꾸면 keyboard-studio 의 패널 방향이 바로 바뀐다
- [x] 마우스가 없는 기기에서 지구본의 포인터 동작이 전과 같다
- [x] `apps/storage/tests/shared/hook/use-media-query.test.ts` 와 `apps/trip/tests/shared/use-pointer.test.ts` 를 테스트 하나로 합쳐 통과한다

## hydration 완료 여부

새 파일: `src/shared/hooks/use-is-hydrated.ts`

원본 파일:

- `apps/blog/features/editor/use-is-hydrated.ts`
- `apps/trip/widgets/trip-viewer/use-mounted.ts`
- `apps/blog/features/state/use-viewer.client.ts` 의 `isHydrated`
- `apps/trip/shared/ui/theme-toggle.tsx` 의 `isMounted`
- `apps/storage/features/header/theme-cycle-button.tsx` 의 `isMounted`
- `apps/iidx-rank/src/widgets/app-shell/shell-sidebar-portal.tsx` 의 `isHydrated`
- `apps/iidx-rank/src/entities/preferences/anonymous-preferences.client.ts` 의 `isHydrated`

모양: `useIsHydrated(): boolean`. 서버와 hydration 중에는 `false`, 끝나면 `true` 다. 일곱 곳의 코드가 같다. 사이트에서 받을 것은 없다.

- trip 뷰어는 `useToday` 로 바꾸므로 `use-mounted.ts` 는 옮기지 않고 지운다.
- `apps/iidx-rank/src/features/not-found-notice/not-found-notice.tsx` 와 `apps/scan-cropper/src/shared/lib/use-share-capability.ts` 도 비슷한 코드다. 참과 거짓이 아니라 언어와 공유 가능 여부를 돌려주므로 바꾸지 않는다.

확인할 동작:

- [x] blog 는 세션 응답이 hydration 보다 먼저 와도 처음에는 `pending` 으로 그린다
- [x] iidx-rank 의 사이드바 내용은 hydration 이 끝난 뒤에 옮겨 그린다. 서버가 그린 화면과 어긋나는 경고가 없다
- [x] 테마 버튼은 hydration 전에 테마를 짐작해 그리지 않는다
- [x] `useEffect` 와 `setState` 로 바꾸지 않았다. 한 번 더 그리면서 화면이 깜빡인다

## Mac 판별과 단축키 표기

새 파일:

- `src/shared/lib/is-mac-platform.ts`
- `src/shared/hooks/use-is-mac-platform.ts`
- `src/shared/ui/shortcut-kbd.tsx`

원본 파일:

- `apps/blog/features/editor/is-mac-platform.ts`
- `apps/blog/features/editor/use-is-mac-platform.ts`
- `apps/blog/features/editor/editor-toolbar-button.client.tsx` 의 단축키 표기
- `apps/trip/features/trip-editor/editor-save-bar.tsx` 의 `SAVE_SHORTCUT_HINT`

모양:

```ts
isMacPlatform(): boolean
useIsMacPlatform(): boolean
ShortcutKbd: FC<{ shortcutKey: string; hasShiftModifier?: boolean }>
```

화면은 Sharpening 의 `Kbd` 로 그린다. 사이트에서 받는 것은 글쇠와 Shift 여부다. Mac 이면 `⇧⌘S`, 아니면 `Ctrl+Shift+S` 모양이다. `is-mac-platform.ts` 는 blog 의 `use-keyboard-handler.ts` 도 쓰므로 따로 둔다.

확인할 동작:

- [x] iPhone 과 iPad 도 Mac 과 같은 표기다
- [x] 서버는 Mac 표기로 그리고, 다른 기기에서는 hydration 뒤에 바뀐다. 어긋남 경고가 없다
- [x] trip 의 저장 막대가 Windows 에서 `Ctrl+S` 로 보인다. 지금은 어디서나 `⌘S` 다
- [x] blog 도구 모음에서 단축키가 없는 버튼은 빈 `Kbd` 를 그리지 않는다. 이 조건은 부르는 쪽에 남긴다

## 전역 단축키

새 파일: `src/shared/hooks/use-keyboard-shortcut.ts`

원본 파일:

- `apps/storage/shared/hook/use-keyboard-shortcut.ts`
- `apps/trip/features/trip-editor/use-submit-shortcut.ts`
- `apps/calendar/shared/ui/theme-provider.tsx` 의 `ThemeHotkey`
- `apps/trip/shared/ui/theme-provider.tsx` 의 `ThemeHotkey`
- `apps/trip/widgets/app-shell/app-shell.tsx` 의 사이드바 단축키
- `apps/iidx-rank/src/shared/ui/sidebar.tsx` 의 `handleSidebarShortcut`
- `apps/keyboard-studio/widgets/keeb-studio.tsx` 의 `handleGlobalKeyDown`

모양:

```ts
type KeyboardShortcut = { key: string; hasModifier?: boolean; hasShift?: boolean; isRepeatable?: boolean; isAllowedInEditable?: boolean; onTrigger: () => void }
useKeyboardShortcut(shortcuts: readonly KeyboardShortcut[]): void
```

공통 규칙:

- `window` 의 `keydown` 을 한 번만 등록한다. `useEffectEvent` 로 늘 최신 목록을 읽는다. 지금 `sidebar.tsx` 가 쓰는 방식이다.
- `key` 는 소문자로 바꿔 비교한다. Caps Lock 이 켜져 있어도 동작한다.
- `hasModifier` 는 Ctrl 이나 Command 다. 기본값은 `false` 이고 값이 정확히 같을 때만 맞는다.
- `hasShift` 도 기본값이 `false` 이고 정확히 같을 때만 맞는다. Alt 를 누르면 항상 무시한다.
- 다른 코드가 이미 처리한 입력(`defaultPrevented`)은 무시한다.
- `isRepeatable` 이 아니면 누르고 있을 때 한 번만 실행한다. 실행하지 않는 반복 입력에도 `preventDefault` 는 부른다.
- `isAllowedInEditable` 이 아니면 `input`, `textarea`, `select`, 편집 가능한 요소, `.cm-editor` 안에서 무시한다.

사이트마다 다른 등록:

| 사이트 | 하는 일 | 등록 |
| --- | --- | --- |
| storage | 삭제 | `Delete`, `Backspace` |
| storage | 이름 바꾸기, 선택 해제 | `F2`, `Escape` |
| storage | 모두 선택 | `a`, `hasModifier` |
| trip | 저장 | `s`, `hasModifier`, `isAllowedInEditable` |
| iidx-rank, trip | 사이드바 | `b`, `hasModifier`, `isAllowedInEditable` |
| keyboard-studio | 되돌리기 | `z`, `hasModifier`, `isRepeatable` |
| keyboard-studio | 다시 실행 | `z` 에 `hasShift` 를 더한 것과 `y`. 둘 다 `hasModifier`, `isRepeatable` |
| calendar, trip | 테마 | `d` |

- 사이드바 단축키는 `src/features/app-shell/use-app-sidebar.tsx` 가, 테마 단축키는 `src/shared/providers/theme-hotkey.client.tsx` 가 등록한다.

2단계에서 테마 단축키와 함께 만들었다. 시험은 `tests/shared/hooks/use-keyboard-shortcut.test.tsx` 에 있다.

지킬 동작:

- [x] iidx-rank 에서 Ctrl+Shift+B 를 가로채지 않는다. 브라우저의 북마크 막대가 열린다
- [x] storage 에서 Ctrl+Shift+A 를 모두 선택으로 받지 않는다
- [x] d 를 누르고 있어도 테마가 한 번만 바뀐다. Alt+D 에는 바뀌지 않는다
- [x] keyboard-studio 에서 Ctrl+Z 를 누르고 있으면 계속 되돌린다
- [x] keyboard-studio 의 코드 편집기에서 검색창의 버튼에 초점이 있을 때 Ctrl+Z 가 캔버스를 되돌리지 않는다
- [x] trip 의 입력칸 안에서 Ctrl+S 로 저장된다. 누르고 있어도 브라우저의 저장 창이 뜨지 않고 저장 요청은 한 번이다
- [x] iidx-rank 와 trip 은 입력칸에 초점이 있어도 Ctrl+B 로 사이드바가 접힌다

달라지는 동작:

- [x] iidx-rank 와 trip 의 본문 편집기에서 Ctrl+B 는 굵게만 적용한다. 편집기가 먼저 처리한 입력이라 사이드바는 그대로다
- [x] storage 에서 대화상자나 메뉴를 Escape 로 닫아도 선택이 남는다. 툴팁이 열려 있으면 툴팁이 먼저 닫히고, 한 번 더 눌러야 선택이 풀린다
- [x] Shift+D 는 테마를 바꾸지 않는다. keyboard-studio 의 Ctrl+Shift+Y 는 다시 실행이 아니다. storage 의 Shift+Delete 는 삭제가 아니다
- [x] `apps/storage/tests/shared/hook/use-keyboard-shortcut.test.ts` 를 새 이름으로 옮기고 Shift, 반복, 편집 가능한 요소의 시험을 더했다

## 날짜만 있는 값

새 파일: `src/shared/lib/date-only.ts`. `YYYY-MM-DD` 문자열을 시간대 변환 없이 다룬다. 이름표에 따라 `shared/constants/date.ts` 와 `shared/lib/date-value.ts` 는 만들지 않는다.

원본 파일:

- `apps/calendar/shared/constant/date.ts` 의 `DATE_FORMAT`, `DATE_DISPLAY_FORMAT`
- `apps/calendar/shared/lib/calendar-utils.ts` 의 `formatDate`, `parseDate`
- `apps/calendar/entities/calendar/api.ts` 의 하루 더하고 빼기
- `apps/calendar/entities/calendar/validate.ts` 의 날짜 정규식
- `apps/calendar/features/calendar/calendar-event-detail.tsx`, `apps/calendar/features/calendar/calendar-day-drawer.tsx` 의 날짜 표시
- `apps/calendar/features/calendar/calendar-grid.tsx`, `apps/calendar/widgets/ai-chat/ai-chat-widget.tsx` 의 형식 변환
- `apps/blog/features/editor/editor-schedule-fields.client.tsx` 의 `toCalendarDate`, `toDateValue`
- `apps/blog/widgets/site-settings/site-profile-section-editor.client.tsx` 의 `toCalendarDate`, `toDateOnly`
- `apps/blog/entities/site-settings.schema.ts` 의 `isDateOnlyString`
- `apps/trip/shared/lib/date-range.ts`, `apps/trip/widgets/trip-editor/trip-editor.mapper.ts` 의 형식 상수
- `apps/trip/features/trip-viewer/day-picker.tsx` 의 `DATE_FORMAT` 과 날짜 변환
- `apps/trip/features/trip-viewer/trip-viewer-format.ts` 의 `formatMonthDay`, `formatVerifiedOn`
- `apps/trip/shared/lib/trip-template.ts` 의 날짜 정규식
- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx`, `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` 의 날짜 정규식

모양:

```ts
const DATE_ONLY_FORMAT = 'YYYY-MM-DD'
isDateOnly(value: string): boolean
toDateOnly(date: Date): string
fromDateOnly(value: string | null | undefined): Date | undefined
addDaysToDateOnly(value: string, days: number): string
getTodayDateOnly(timeZone: string): string
formatDateOnly(value: string): string
formatDateOnlyMonthDay(value: string): string
formatDateOnlyRange(period: { startDate: string; endDate: string }): string
```

- 앞의 여섯 개는 [일정 문서](./calendar-schedule.md)와 같다. `formatDateOnly` 와 `formatDateOnlyMonthDay` 는 화면 표기 `2026.10.01` 과 `10.01` 이다. `formatDateOnlyRange` 는 `2026.12.25 – 12.27` 이고, 해가 바뀌면 뒤에도 연도를 적고 하루면 날짜를 한 번만 적는다. 요일이 필요한 trip 은 그 뒤에 요일을 붙인다. calendar 의 날짜 표시와 trip 의 날짜 띠, 확인한 날짜가 쓴다.
- `formatDate` 라는 이름은 만들지 않는다. calendar 는 `Date`, blog 는 ISO 시각, luck 은 `yyyymmdd` 를 받는 다른 함수였다.
- `DEFAULT_START_TIME` 과 `DEFAULT_END_TIME` 은 일정 폼만 쓰므로 일정 입력 폴더로 옮긴다.

사이트에서 받을 것은 오늘을 구할 시간대 하나다.

확인할 동작:

- [x] 달력이 주는 `Date` 는 그 기기의 자정이다. `toISOString` 으로 자르지 않는다. 한국에서 하루 앞의 날짜가 된다
- [x] `fromDateOnly` 는 빈 값, 틀린 형식, `2026-02-31` 에 `undefined` 를 준다
- [x] `toDateOnly(fromDateOnly(값))` 이 처음 값과 같다. `TZ=UTC` 와 `TZ=Asia/Seoul` 에서 모두 시험한다
- [x] trip 날짜 고르기에서 일정이 없는 날은 고를 수 없다
- [x] calendar 의 종일 일정은 끝 날짜가 하루 밀리지 않는다
- [x] iidx-rank 는 날짜만 있는 값을 그날로 보인다

## 오늘 날짜

새 파일: `src/shared/hooks/use-today.ts`. 서버에서 쓰는 `getTodayDateOnly` 는 `date-only.ts` 에 있다.

원본 파일:

- `apps/trip/widgets/trips/use-today.ts`
- `apps/trip/widgets/trip-viewer/trip-viewer-widget.tsx` 의 `resolveTodayDayIndex`
- `apps/trip/widgets/community/community-home.tsx` 의 `TODAY_FORMAT`
- `apps/calendar/app/(app)/calendar/page.tsx` 의 `today`
- `apps/calendar/shared/lib/calendar-utils.ts` 의 `isToday`

모양: `useToday(): string | null`. 브라우저의 시간대로 구한다. 서버와 hydration 중에는 `null` 이다.

사이트마다 다른 것:

- trip 의 여행 목록과 뷰어는 `useToday` 를 쓴다. 여행 중인 사람에게는 현지 날짜가 맞다.
- trip 의 커뮤니티 홈과 calendar 의 첫 화면은 서버에서 `getTodayDateOnly('Asia/Seoul')` 을 쓴다.
- calendar 는 브라우저에서 `useToday() ?? today` 를 쓴다. 격자의 오늘 표시도 이 값과 비교한다.

확인할 동작:

- [x] 한국 시각 0시부터 9시 사이에 calendar 의 오늘과 trip 의 이번 주가 맞다. 컨테이너의 시간대는 UTC 다
- [x] trip 뷰어는 오늘이 `null` 이면 첫날을 고른다. 서버가 그린 화면이 지금과 같다
- [x] trip 뷰어는 오늘이거나 그 뒤인 첫 날짜를 고르고, 여행이 끝났으면 첫날을 고른다
- [x] 주소에 날짜 번호가 있거나 사용자가 날짜를 골랐으면 그 값이 먼저다

## 시각 형식

새 파일: `src/shared/lib/date.ts`. 시간대가 있는 ISO 시각을 한국 시각으로 보인다. 표기는 [화면 조각의 기준](../ui-spec.md)의 "날짜와 시각" 을 따른다. 연도를 뺀 날짜는 쓰지 않으므로 월일만 보이는 함수는 없다.

원본 파일:

- `apps/blog/lib/format/date.ts`. 이 구현을 바탕으로 한다
- `apps/blog/features/editor/format-kst-time.ts`
- `apps/blog/features/editor/create-kst-offset-iso.ts`
- `apps/blog/features/editor/to-kst-schedule-parts.ts`
- `apps/blog/features/editor/editor.constant.ts` 의 `KST_OFFSET`
- `apps/blog/widgets/site-footer/site-footer.tsx` 의 연도
- `apps/trender/lib/date.ts`
- `apps/trip/features/community/community.constant.ts` 의 `POST_DATE_FORMAT`
- `apps/trip/shared/constant/community.ts` 의 `TRIP_DATE_FORMAT`
- `apps/trip/app/[locale]/(public)/layout.tsx`, `apps/trip/app/[locale]/(shell)/layout.tsx` 의 연도

모양:

```ts
const KST_TIME_ZONE = 'Asia/Seoul'
toKstParts(iso: string): { year: string; month: string; day: string; hour: string; minute: string; second: string }
formatKstDate(iso: string): string
formatKstDateTime(iso: string): string
formatKstTime(iso: string): string
formatKstIso(iso: string): string
createKstIso(date: string, time: string): string
getKstYear(): string
formatLocalDate(iso: string): string
formatLocalDateTime(iso: string): string
```

`formatKst` 로 시작하는 함수의 결과는 차례로 `2026.12.25`, `2026.12.25 09:30`, `09:30`, `2026-12-25T09:30:00+09:00` 이다. `formatLocal` 로 시작하는 두 함수는 표기가 같고 방문자의 시간대를 쓴다. storage 만 쓴다. 서버와 결과가 다르므로 브라우저에서 그리는 곳에서만 부른다.

- 날짜 라이브러리 없이 계산한다. 서버와 브라우저의 결과가 같다.
- 사이트에서 받을 것은 없다. 언어에 따라 표기를 바꾸지 않는다.
- blog 의 예약 입력이 쓰는 `toKstScheduleParts` 는 `src/features/blog/editor/` 에 남기고 `toKstParts` 로 만든다. 화면 표기를 잘라 쓰지 않는다.
- trender 에도 `formatKstDate` 가 있었다. `-` 로 잇고 `null` 을 받는 다른 함수이므로 이름만 보고 바꾸지 않는다.

확인할 동작:

- [x] 받는 값에 시간대가 있다. trender 의 DB 는 `2026-12-22 16:30:00` 처럼 시간대가 없는 UTC 문자열을 준다. 그대로 넘기면 서버와 한국 브라우저의 결과가 9시간 다르다
- [x] hub 의 기사 API 는 시간대가 있는 ISO 8601 을 준다. `src/entities/trender` 의 스키마가 `z.iso.datetime({ offset: true })` 로 검사한다
- [x] trender 의 마지막 수집 시각도 UTC 로 받는다. 지금은 조회할 때 9시간을 빼서 맞춘다
- [x] `apps/trender/tests/date.test.ts` 의 두 시각을 `Z` 가 붙은 값으로 옮겨 통과한다. UTC 16:30 은 다음 날 01:30 이다
- [x] 값이 `null` 인 곳은 부르는 쪽이 그리지 않는다. trender 의 `article-row.tsx` 는 게시 시각이 없으면 `time` 요소를 만들지 않는다
- [x] trip 의 글 시각이 서버 시간대와 관계없이 한국 시각이다
- [x] `+09:00` 상수가 한 곳에만 있다
- [x] blog 예약에서 고른 날짜와 시각이 저장한 뒤에도 같다
- [ ] 바닥글의 연도가 한국 시각 1월 1일 0시에 바뀐다

## 시각 표시 컴포넌트

새 파일: `src/shared/ui/timestamp.tsx`

원본 파일:

- iidx-rank
    - `apps/iidx-rank/src/features/board-timestamp/board-timestamp.tsx`
    - `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx` 의 원본 날짜
    - `apps/iidx-rank/src/features/profile-record-list/profile-record-list.tsx` 의 기록 날짜
    - `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` 의 `formattedSourceDate`, `formattedTimestamp`
- trip
    - `apps/trip/features/community/author-chip.tsx`
    - `apps/trip/features/community/post-line.tsx`
    - `apps/trip/features/community/report-row.tsx`
    - `apps/trip/features/profile/profile-header.tsx`
    - `apps/trip/features/seo/trip-public-summary.tsx`
- trender
    - `apps/trender/app/page.tsx`
    - `apps/trender/app/article/[id]/page.tsx`
    - `apps/trender/app/report/[id]/page.tsx`
    - `apps/trender/features/article/article-row.tsx`
    - `apps/trender/features/home/report-summary.tsx`
    - `apps/trender/features/report/report-row.tsx`
- blog. `time` 요소가 있는 파일이다
    - `apps/blog/features/comment/comment-item.client.tsx`
    - `apps/blog/features/editor/editor-backup-alert.client.tsx`
    - `apps/blog/features/editor/editor-publish-status.client.tsx`
    - `apps/blog/features/log/log-entry-row.tsx`
    - `apps/blog/features/log/log-feed-end-marker.tsx`
    - `apps/blog/widgets/article-list/article-ledger-row.tsx`
    - `apps/blog/widgets/editor/editor-post-info-section.client.tsx`
    - `apps/blog/widgets/home/home-log-section.tsx`
    - `apps/blog/widgets/home/home-notice-section.tsx`
    - `apps/blog/widgets/login/login-recent-panel.tsx`
    - `apps/blog/widgets/post-card/post-card.tsx`
    - `apps/blog/widgets/post-detail/post-detail-facts.tsx`
    - `apps/blog/widgets/post-detail/post-pager.tsx`
    - `apps/blog/widgets/post-detail/post-related-list.tsx`
    - `apps/blog/widgets/post-detail/post-status-alert.tsx`
    - `apps/blog/widgets/post-head/post-head.tsx`

모양:

속성은 `src/shared/ui/timestamp.tsx` 의 `TimestampProps` 가 기준이다.

- `format` 의 기본값은 `dateTime` 이다. 글자는 `date.ts` 의 함수로 만든다.
- 값이 `YYYY-MM-DD` 면 시간대를 바꾸지 않는다. `dateTime` 속성에도 그대로 넣는다.
- 시각이면 `dateTime` 속성에 `formatKstIso` 결과를 넣는다.
- 시각이 있는 값을 `date` 나 `time` 으로 그리면 전체 시각을 `title` 로 붙인다. `title` 을 넘기면 그것을 쓴다.
- 시간대는 한국 시각이다. iidx-rank 의 Asia/Tokyo 와 결과가 같다.
- 기본 클래스는 `tabular-nums` 뿐이다. blog 와 trip 의 `font-mono` 는 `className` 으로 받는다.

사이트마다 다른 것:

| 쓰는 곳 | 지금 표기 | 넘길 값 |
| --- | --- | --- |
| blog 글 날짜, trip 가입일 | `2026.12.25` | `date` |
| blog 로그와 댓글, trip 작성 시각 | `2026.12.25 09:30` | `dateTime` |
| trip 압축 행 | `12-25` | `date` |
| trender 기사 목록 | `12-25 09:30` | `dateTime` |
| trender 기사 상세와 리포트 기간, trip 공개 요약 | `2026-12-25` | `date` |
| iidx-rank 게시판, 대시보드 | 언어별 날짜와 시각 | `dateTime` |
| iidx-rank 원본 날짜, 기록 날짜 | 언어별 날짜 | `date` |

표기를 숫자로 통일하기로 정했으므로 iidx-rank 의 `board-timestamp.tsx` 는 옮기지 않는다.

확인할 동작:

- [x] iidx-rank 의 한국어, 일본어, 영어 화면이 모두 `2026.12.25 09:30` 으로 보인다
- [x] iidx-rank 의 기록 날짜에 번역된 설명(`profile.recordUpdatedAt`)이 `title` 로 남는다
- [x] iidx-rank 의 원본 날짜가 비었거나 날짜가 아니면 "없음" 문구가 나온다. 이 판단은 부르는 쪽에 남긴다
- [x] trender 의 주간 리포트는 시작일과 종료일을 `Timestamp` 두 개로 그린다 (`time` 두 개로 그린다. 같은 해면 뒤의 연도를 뺀다)
- [x] trip 의 압축 행은 `sm` 보다 좁으면 시각을 숨긴다
- [x] blog 의 시각에 고정폭 글꼴이 남아 있다
- [x] 서버 시간대를 UTC 로 두어도 서버와 브라우저의 글자가 같다
- [x] `apps/trip/tests/features/community/post-row.test.tsx` 의 기대값을 `dayjs` 가 아니라 고정된 문자열로 바꿨다

## 개수 표시

새 파일: `src/shared/ui/count-text.tsx`. 개수가 0 이면 흐리게 보인다. Sharpening 에는 같은 일을 하는 컴포넌트가 없다.

원본 파일:

- `apps/blog/features/state/count-text.tsx`. blog 의 파일 11개가 쓴다
- `apps/blog/features/comment/comment-count-value.client.tsx`
- `apps/blog/features/editor/creatable-combobox.client.tsx` 의 항목별 개수
- `apps/blog/widgets/post-head/post-head.tsx`, `apps/blog/widgets/post-detail/post-detail-facts.tsx` 의 댓글 수
- `apps/trip/features/community/post-line.tsx` 의 댓글 수
- `apps/trender/features/home/vendor-summary.tsx`
- `apps/luck/ui/sales-info.tsx`, `apps/luck/ui/number-frequency.tsx`
- `apps/iidx-rank/src/features/dashboard-lamp/lamp-distribution.tsx`, `apps/iidx-rank/src/features/dashboard-lamp/score-grade-chart.tsx`

`apps/blog/widgets/post-head/post-head-facts.tsx` 에도 같은 코드가 있지만 가져오는 파일이 없어 옮기지 않는다.

모양: `CountText: FC<{ value: number; unit?: string; className?: string }>`

- 바깥에는 `shrink-0`, `tabular-nums`, 색만 둔다. 0 이면 `text-muted-foreground`, 아니면 `text-foreground` 다.
- 천 단위를 쉼표로 나눈다. 언어를 코드에 고정해 서버와 브라우저의 결과가 같게 한다.
- 단위는 숫자 뒤에 흐린 색과 본문 글꼴로 붙인다.

사이트에서 받는 것은 단위, 글꼴, 크기다.

- blog 의 지금 사용처는 `font-mono text-2xs` 를 넘긴다. 공통 파일에 크기를 넣으면 `text-xs` 자리의 글자가 작아진다.
- trender 는 `text-2xl leading-none font-medium` 이고 고정폭 글꼴이 아니다.
- iidx-rank 는 0 이 아닐 때만 `font-medium` 을 넘긴다.

확인할 동작:

- [x] `className` 에 글자색을 넘기는 곳이 없다. blog 의 글 상세는 `text-foreground` 를 넘기고 있어 그대로 두면 0 이 흐려지지 않는다
- [x] blog 의 단위 "편", "개" 는 고정폭 글꼴이 아니다
- [x] blog 의 댓글 수는 값을 모르면 아무것도 그리지 않는다. Context 를 읽는 파일은 blog 에 남긴다
- [x] trip 의 압축 행에 화면 읽기용 "댓글" 라벨이 남는다
- [x] luck 의 판매 정보는 `dd` 안에, 번호별 횟수는 "회" 를 화면 읽기용으로 둔다 (시안에서 숫자 칸과 표로 바꿔 필요 없다)
- [x] iidx-rank 의 0 이 아닌 개수가 굵다 (하지 않음: 시안에서 색으로만 구분한다)

## 파일 크기

새 파일: `src/shared/lib/format-file-size.ts`

원본 파일:

- `apps/storage/shared/util/format-file-size.ts`
- `apps/scan-cropper/src/shared/lib/file-size.ts`

모양: `formatFileSize(bytes: number): string`

- B 부터 TB 까지 1024 마다 단위를 바꾼다. KB 부터는 소수 한 자리를 늘 보인다.
- 언어 인자는 받지 않는다. 한국어, 일본어, 영어는 소수점 모양이 같다. 사이트에서 받을 것은 없다.

확인할 동작:

- [x] storage 의 1MB 이상 2MB 미만 파일이 MB 로 보인다. 지금은 2MB 까지 KB 라 1.5MB 가 `1536.0 KB` 다. 의도한 화면 변화다
- [x] 바꾸면 `apps/storage/tests/shared/util/format-file-size.test.ts` 와 `apps/storage/docs/memory/sharpening-redesign/feature-inventory.md` 의 S-25 기록도 고쳤다 (시험만 옮겼다. 옛 앱의 문서는 고치지 않는다)
- [x] scan-cropper 의 `1 MB` 는 `1.0 MB` 가 된다. 1000KB 이상에 쉼표가 붙지 않는다
- [x] 1KB 미만은 소수 없이 `512 B` 다. 음수는 `0 B` 다

## 숫자 계산

새 파일: `src/shared/lib/math.ts`

`clamp` 로 바꾸는 원본:

- `apps/scan-cropper/src/shared/lib/math.ts`. 이것을 옮긴다
- `apps/keyboard-studio/lib/kle-field.ts` 의 `clampToRange`
- `apps/keyboard-studio/widgets/plate-panel.tsx`, `apps/keyboard-studio/widgets/pcb-panel.tsx`
- `apps/keyboard-studio/features/keyboard/keyboard-canvas.tsx`, `apps/keyboard-studio/features/keyboard/cap-colors.ts`
- `apps/calendar/widgets/ai-chat/ai-chat-widget.tsx`
- `apps/iidx-rank/src/features/bar-count-list/bar-count-list.tsx`
- `apps/iidx-rank/src/features/board-pagination/get-pagination-items.ts`, `apps/iidx-rank/src/features/board-pagination/board-pagination.tsx`, `apps/trip/shared/lib/pagination.ts`. 공통 `pagination.ts` 가 쓴다
- `apps/trip/shared/ui/motion/animated-progress.tsx`
- `apps/trip/shared/ui/three/css-color.ts`, `apps/trip/shared/ui/three/globe-math.ts`
- `apps/luck/router/api.ts`

`toPercent` 로 바꾸는 원본:

- `apps/trip/features/trip-viewer/trip-viewer-format.ts`. 이것을 옮긴다
- `apps/iidx-rank/src/features/dashboard-lamp/lamp-distribution.tsx`, `apps/iidx-rank/src/features/dashboard-lamp/score-grade-chart.tsx`
- `apps/iidx-rank/src/features/profile-lamp-summary/profile-lamp-summary.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx`
- `apps/storage/features/storage/file-tree/quota-bar.tsx`, `apps/storage/entities/drive/upload.ts`
- `apps/trender/features/home/keyword-ranking.tsx`. 키워드 칸을 유지할 때만 옮긴다

모양:

```ts
clamp(value: number, min?: number, max?: number): number
toPercent(part: number, total: number): number
```

- `min` 과 `max` 의 기본값은 `-Infinity` 와 `Infinity` 다. keyboard-studio 는 한쪽만 정하는 칸이 있다.
- `toPercent` 는 전체가 0 이면 0 이다. 반올림과 100 을 넘지 않게 막는 일은 부르는 쪽이 한다.

확인할 동작:

- [x] `min` 이 `max` 보다 크면 `max` 를 따른다
- [x] trip 의 `globe-interaction.ts` 에 있는 `clampAxis` 는 바꾸지 않았다. 순서가 반대라 화면이 좁을 때 왼쪽 여백을 지킨다
- [x] scan-cropper 의 `enhance.ts` 와 `color-adjustments.ts` 에서 픽셀마다 부르는 함수는 그대로다. 함수 호출이 늘면 느려진다
- [x] storage 의 전체 용량이 0 이면 용량 막대가 0% 다. 지금은 숫자가 아닌 값이 나온다
- [x] luck 의 `/api/episodes` 는 숫자가 아닌 `limit` 과 `offset` 에 기본값을 쓴다. `clamp` 는 숫자가 아닌 값을 거르지 않는다

## 만든 파일 내려받기

새 파일: `src/shared/lib/download-blob.ts`

원본 파일:

- `apps/scan-cropper/src/shared/lib/image.ts` 의 `downloadBlob`. 이 구현을 옮긴다
- `apps/keyboard-studio/lib/download.ts`
- `apps/calendar/features/calendar/caldav-profile-dialog.tsx` 의 `downloadFile`
- `apps/trip/widgets/trip-editor/share-tab.tsx` 의 `handleExport`
- `apps/storage/entities/drive/download.ts` 의 링크를 만들어 누르는 부분
- `apps/badge/public/client.ts` 의 내려받기 버튼

모양:

```ts
downloadBlob(blob: Blob, fileName: string): void
downloadUrl(url: string, fileName: string): void
```

사이트마다 다른 내용과 MIME 은 부르는 쪽이 `Blob` 으로 만든다. storage 는 hub 에 상세를 물어 주소와 이름을 받으므로 `downloadUrl` 만 쓴다. 그 조회는 `src/entities/drive` 에 둔다.

확인할 동작:

- [x] 링크를 문서에 붙였다 떼고 Blob 주소는 1초 뒤에 해제한다. 누른 직후에 해제하지 않는다
- [x] 인자 순서는 내용, 파일 이름이다. keyboard-studio 의 옛 함수는 파일 이름이 먼저다
- [x] keyboard-studio 의 내려받기 열 곳이 전과 같은 이름과 MIME 을 쓴다
- [ ] calendar 의 `.mobileconfig` 가 iPhone 에서 설치 화면으로 열린다
- [x] storage 는 주소가 `/api/` 로 시작하면 hub 주소를 앞에 붙인다. 조회가 실패하면 내려받지 않고 알린다 (hub 가 절대 주소를 줘서 붙일 필요가 없다)

## 클립보드 복사와 알림

새 파일: `src/shared/lib/copy-text.ts`

원본 파일:

- `apps/blog/features/editor/editor-image-tile.client.tsx`
- `apps/blog/features/editor/use-editor-controller.ts` 의 `copyBackup`
- `apps/keyboard-studio/widgets/studio-header.tsx` 의 두 곳
- `apps/keyboard-studio/widgets/keeb-studio.tsx` 의 `handleCopySelection`
- `apps/trip/features/trip-editor/share-panel.tsx`
- `apps/trip/widgets/trip-viewer/public-trip-actions.tsx`
- `apps/trip/widgets/developer-api/developer-api-settings.tsx`
- `apps/badge/public/client.ts`

모양: `copyText(text: string, messages: { success: string; error: string }): Promise<boolean>`

문구는 부르는 쪽이 넘긴다. 복사한 뒤의 일은 돌려받은 값으로 부르는 쪽이 한다. Sharpening 의 복사 버튼은 코드 블록 안에서만 쓸 수 있다.

확인할 동작:

- [x] 실패하면 오류 알림을 띄우고 `false` 를 돌려준다. 예외를 던지지 않는다
- [x] trip 의 발급한 토큰은 복사에 성공했을 때만 화면에서 사라진다. 실패 문구 `copyFailed` 를 세 언어에 추가했다 (시안에서 복사 뒤에도 남기고 닫기 버튼을 두기로 바꿨다. 실패 문구는 있다)
- [x] trip 의 공유 기록(`trackEvent`)은 성공했을 때만 남는다 (하지 않음: 통계 기록을 뺐다)
- [x] keyboard-studio 의 잘라 내기는 복사에 성공한 뒤에 글쇠를 지운다. 지금은 기다리지 않아 복사에 실패해도 글쇠가 지워진다. 지킬 점은 [나머지 공통 조각](./other.md)에 있다
- [x] keyboard-studio 의 알림에 복사한 글쇠 수가 나온다
- [x] 붙여넣기의 `readText` 는 이 함수와 관계없다. 그대로 둔다

## 글자 수로 자르기

새 파일: `src/shared/lib/truncate-text.ts`

원본 파일:

- `apps/iidx-rank/src/shared/lib/seo.ts` 의 `truncateSeoText`, `normalizeSeoText`. 이 구현을 바탕으로 한다
- `apps/iidx-rank/src/entities/board/comment-excerpt.ts`
- `apps/blog/lib/seo/article-metadata.ts` 의 `toArticleDescription`
- `apps/trip/shared/lib/rich-text-document.ts` 의 `richTextPlainText` 가운데 자르는 부분

모양: `truncateText(text: string, maxLength: number, options?: { ellipsis?: string }): string`

이어진 공백과 줄바꿈을 한 칸으로 줄이고 코드 포인트 수로 자른다. 검색 설명문은 부르는 쪽이 `…` 를 넘긴다.

사이트에서 받는 것은 길이와 말줄임표다. iidx-rank 의 댓글 발췌(80자)와 trip 의 글 요약(300자)은 말줄임표가 없다. 넘기지 않으면 지금 결과와 테스트가 그대로다.

확인할 동작:

- [x] 이모지가 반으로 잘리지 않는다. blog 와 trip 은 지금 코드 단위로 자른다
- [x] 말줄임표를 포함한 길이가 상한을 넘지 않고, 상한과 같은 길이는 자르지 않는다
- [x] 자른 끝에 빈칸이 남지 않는다
- [x] trip 의 글 요약은 DB 칸의 300자를 넘지 않는다
- [x] blog 의 설명에서 줄바꿈이 한 칸이 된다. 메타 설명, RSS, `llms.txt`, 마크다운 원문이 같은 결과를 쓴다

## HTML 문자 참조 풀기

새 파일: `src/shared/lib/decode-html-entities.ts`

원본 파일:

- `apps/trender/lib/utils.ts` 의 `decodeEntities`
- `apps/keyboard-studio/features/keyboard/key-legends.tsx` 의 `decodeEntities`

모양: `decodeHtmlEntities(text: string): string`

`amp`, `lt`, `gt`, `quot`, `apos`, `nbsp` 와 10진수, 16진수 참조를 정규식 하나로 한 번에 바꾼다. 사이트에서 받을 것은 없다.

확인할 동작:

- [x] 한 번만 푼다. 키캡에 `&amp;#65;` 를 쓰면 `&#65;` 가 보이고 `A` 로 바뀌지 않는다
- [x] 글자가 될 수 없는 큰 숫자는 원문을 그대로 둔다. 키캡 글자는 입력하는 동안 그려지므로 예외가 나면 화면이 멈춘다
- [x] 모르는 이름은 원문을 그대로 둔다
- [x] trender 의 제목은 수집할 때 한 번, 보일 때 한 번 푼다. 수집을 밖으로 옮긴 뒤에도 저장된 제목에 참조가 남아 보이지 않는다
- [x] keyboard-studio 는 태그를 먼저 지우고 참조를 푼다. 이 순서는 `toLabelLines` 에 남긴다

## XML 과 HTML 특수문자 처리

새 파일: `src/shared/lib/escape-markup.ts`

원본 파일:

- `apps/blog/app/feed.xml/route.ts` 의 `escapeXml`
- `apps/calendar/features/calendar/caldav-profile-dialog.tsx` 의 `escapeXml`
- `apps/trip/shared/lib/email.ts` 의 `escapeText`

모양: `escapeMarkup(value: string): string`

`&`, `<`, `>`, 큰따옴표, 작은따옴표를 바꾼다. 작은따옴표는 `&#39;` 로 맞춘다. XML 과 메일의 HTML 에서 모두 쓸 수 있다. 사이트에서 받을 것은 없다.

확인할 동작:

- [x] 이미 바꾼 글자를 다시 바꾸지 않는다. 정규식 하나로 한 번에 바꾼다
- [x] blog 의 피드가 XML 검사를 통과한다. 제목에 `&` 와 작은따옴표가 있는 글로 확인한다
- [x] calendar 의 프로필 이름에 특수문자를 넣어도 iPhone 에서 열린다 (특수문자는 시험으로 확인했다. 기기에서는 열어 보지 않았다)
- [x] trip 의 인증 메일은 이름과 링크를 모두 이 함수에 통과시킨다. 글자만 있는 본문에는 쓰지 않는다

## 주소의 숫자 해석

새 파일: `src/shared/lib/parse-positive-int.ts`

원본 파일:

- `apps/blog/features/post-detail/parse-post-id.ts`
- `apps/blog/features/editor/parse-editor-post-id.ts`
- `apps/blog/features/log/parse-log-page-param.ts`
- `apps/blog/app/og/article/[id]/[variant]/route.tsx` 의 번호 정규식
- `apps/trip/shared/lib/developer-api-handler.ts` 의 `parsePage`

모양: `parsePositiveInt(value: string): number | null`

0 으로 시작하지 않는 양의 정수만 받는다. `041`, `1.0`, `abc`, 안전한 정수 범위를 넘는 값은 `null` 이다.

사이트마다 다른 것은 상한과 실패한 뒤의 처리다. 부르는 쪽에 남긴다.

- [x] blog 의 로그 쪽 번호는 여섯 자리까지만 받는다. 로그 라우트가 상한을 비교한다
- [x] blog 의 OG 라우트는 그림 종류도 함께 검사하는 Zod 스키마를 유지한다. 번호 부분만 이 함수로 바꾼다
- [x] trip 의 공개 API 는 값이 없으면 기본값을, 틀리거나 상한을 넘으면 `error.invalidPagination` 을 준다
- [x] trender 의 기사와 리포트 화면도 이 함수로 번호를 해석하고 `null` 이면 404 로 답한다

## 주소 쿼리 바꾸기

새 파일: `src/shared/lib/search-params.ts`. 쿼리를 읽고 만드는 함수도 이 파일에 있다. 그쪽은 [목록과 필터 문서](./lists-filters.md)가 다룬다.

원본 파일:

- `apps/trip/shared/lib/search-param.ts`
- `apps/iidx-rank/src/widgets/app-shell/social-sign-in-error-notice.tsx`
- `apps/iidx-rank/src/widgets/user-page/user-page.tsx` 의 `handleTabChange`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx` 의 `showPage`
- `apps/iidx-rank/src/widgets/board-post/board-comments-query.ts`. 합치면 지운다

모양:

```ts
mergeSearch(search: string, changes: Record<string, string | number | null | undefined>): string
updateSearchParams(changes: Record<string, string | number | null | undefined>, method?: 'replaceState' | 'pushState'): void
```

`null` 은 그 값을 지운다. `updateSearchParams` 는 서버에 다시 요청하지 않는다. 브라우저의 공개 주소를 쓰므로 `/sites/<사이트>` 가 섞이지 않는다.

사이트에서 받는 것은 기록 방식이다. iidx-rank 의 탭과 댓글 쪽 이동은 `pushState`, 나머지는 `replaceState` 다.

확인할 동작:

- [x] 주소가 바뀌지 않으면 `history` 를 부르지 않는다
- [x] 다른 쿼리는 그대로 남고, 모두 지우면 물음표 없이 경로만 남는다
- [x] 같은 이름이 여러 개면 하나로 줄인다
- [x] 첫 쪽과 기본 탭은 주소에 나타나지 않는다. 부르는 쪽이 `null` 을 넘긴다
- [ ] iidx-rank 의 댓글은 해석한 쪽 번호가 같으면 아무것도 하지 않는다. 잘못된 값도 1쪽으로 본다. 이 비교는 부르는 쪽에 남긴다
- [x] 로그인 오류 안내는 `error` 와 `error_description` 을 한 번에 지운다
- [x] 뒤로 가기를 누르면 이전 탭과 이전 댓글 쪽이 나온다
- [x] `apps/iidx-rank/src/widgets/board-post/__tests__/board-comments-query.test.ts` 와 `apps/trip/tests/shared/search-param.test.ts` 를 하나로 합쳐 통과한다

## 입력 지연

새 파일: `src/shared/hooks/use-debounce.ts`

원본 파일:

- `apps/keyboard-studio/lib/hooks/use-debounce.ts`
- `apps/trender/lib/hooks/use-debounce.ts`. 내용이 같고 쓰는 곳이 없다
- `apps/badge/public/client.ts` 의 `debounce`. 화면을 다시 만들 때 이 hook 으로 바꾼다

모양: `useDebounce<Value>(value: Value, delayMs: number): Value`

사이트에서 받는 것은 지연 시간이다. keyboard-studio 는 배열 해석과 3D 보기에서 다른 값을 쓴다. badge 는 지금 300ms 다.

확인할 동작:

- [x] 처음 그릴 때는 기다리지 않고 받은 값을 돌려준다
- [x] keyboard-studio 에서 글을 고치는 동안에는 배열을 다시 해석하지 않고, 멈추면 한 번 해석한다
- [x] 화면을 떠나면 타이머를 지운다

## 브라우저에 저장한 값

새 파일: `src/shared/hooks/use-stored-value.ts`

원본 파일:

- `apps/trip/shared/hooks/use-motion-preference.ts`
- `apps/iidx-rank/src/entities/preferences/checker-touch-hint.client.ts`
- `apps/iidx-rank/src/entities/dashboard/comments-seen.client.ts`
- `apps/iidx-rank/src/entities/preferences/anonymous-preferences.client.ts` 의 구독과 알림
- `apps/blog/features/editor/editor-backup-storage.ts` 의 읽기, 쓰기, 지우기

모양:

```ts
useStoredValue(key: string, serverValue?: string | null): string | null
readStoredValue(key: string): string | null
writeStoredValue(key: string, value: string): boolean
removeStoredValue(key: string): void
subscribeStoredValue(key: string, onChange: () => void): () => void
notifyStoredValue(key: string): void
```

공통은 `localStorage` 읽기와 쓰기, 같은 탭과 다른 탭에 알리기, 저장이 막혔을 때 메모리에 두기를 맡는다. 값의 해석은 사이트에 남긴다.

사이트마다 다른 것:

- trip 의 움직임 설정: 정해진 두 값이 아니면 `full` 로 본다.
- iidx-rank 의 터치 안내: `useMediaQuery(COARSE_POINTER_MEDIA_QUERY)` 와 닫은 기록을 함께 본다.
- iidx-rank 의 확인한 댓글: 사용자마다 키가 다르다.
- iidx-rank 의 비로그인 설정: 쿠키를 먼저 읽고, 값이 맞지 않으면 저장소를 읽는다. `useStoredValue` 로 바꾸지 않는다. 자기 스냅샷 함수를 유지하고 구독과 알림만 가져다 쓴다.
- blog 의 편집 백업: 구독하지 않는다. 읽기, 쓰기, 지우기만 쓴다.

확인할 동작:

- [x] `writeStoredValue` 는 실제로 저장했을 때만 `true` 다. 메모리에만 두면 `false` 다
- [x] iidx-rank 의 비로그인 설정을 쿠키와 저장소 모두에 저장하지 못하면 `display.storageError` 알림이 뜬다. 한쪽이라도 저장되면 뜨지 않는다
- [x] 저장이 다시 되면 메모리의 값을 지운다. 옛 값이 새 값을 가리지 않는다
- [x] 저장이 막힌 브라우저에서도 터치 안내를 닫으면 이번 방문 동안 다시 나오지 않는다
- [x] 다른 탭에서 바꾸거나 저장소를 통째로 비워도 화면이 따라 바뀐다. 비웠을 때 이벤트의 키는 `null` 이다
- [x] 저장 키와 쿠키 이름이 그대로다. iidx-rank 의 방침이 이 이름을 표로 공개한다
- [x] 서버와 hydration 중에는 `serverValue` 를 쓴다. 터치 안내는 서버에서 그리지 않는다
- [x] `apps/trip/tests/shared/use-motion-preference.test.ts` 가 옮겨져 통과한다

## 저장된 JSON 검사

새 파일: `src/shared/lib/parse-stored-json.ts`

원본 파일:

- `apps/iidx-rank/src/entities/preferences/anonymous-preferences.dto.ts`
- `apps/iidx-rank/src/entities/dashboard/comments-seen.dto.ts` 의 `parseCommentsSeen`
- `apps/blog/features/editor/editor-backup-storage.ts` 의 `parseBackup`

모양: `parseStoredJson<Schema extends z.ZodType>(value: string | null | undefined, schema: Schema): z.infer<Schema> | null`

값이 없거나 JSON 이 아니거나 스키마에 맞지 않으면 `null` 이다. 사이트에서 받는 것은 스키마다.

확인할 동작:

- [x] iidx-rank 의 비로그인 설정은 256자를 넘으면 받지 않는다. 쿠키는 방문자가 바꿀 수 있으므로 부르는 쪽이 길이를 먼저 확인한다
- [x] iidx-rank 의 확인한 댓글은 `null` 대신 빈 상태를 쓴다. `?? EMPTY_COMMENTS_SEEN` 으로 잇는다
- [x] 파일에 `'use client'` 가 없다. iidx-rank 의 서열표 화면이 서버에서 쿠키를 읽을 때도 쓴다
- [x] `anonymous-preferences.test.ts` 와 `comments-seen.test.ts` 의 해석 시험이 그대로 통과한다

## 브라우저 쿠키 쓰기

새 파일: `src/shared/lib/write-browser-cookie.ts`

원본 파일:

- `apps/storage/shared/provider/i18n-provider.tsx` 의 `writeCookieLocale`
- `apps/iidx-rank/src/entities/preferences/anonymous-preferences.client.ts` 의 쿠키 쓰기
- `apps/iidx-rank/src/shared/ui/sidebar.tsx` 의 사이드바 상태
- `apps/trip/widgets/app-shell/app-shell.tsx` 의 `writeSidebarState`

모양: `writeBrowserCookie(name: string, value: string, maxAgeSeconds: number): void`

경로는 `/`, `SameSite` 는 `Lax` 다. https 에서는 `Secure` 를 붙인다. 값은 `encodeURIComponent` 로 바꾼다. 사이트에서 받는 것은 이름, 값, 유효 기간이다.

확인할 동작:

- [x] 쿠키 이름과 유효 기간이 전과 같다. 방문자의 설정이 남는다 (iidx-rank 의 사이드바 쿠키는 값의 모양이 바뀌어 접힘이 처음 한 번 풀린다)
- [x] `localhost` 의 http 주소에서도 저장된다
- [x] iidx-rank 의 비로그인 설정은 쓴 뒤에 다시 읽어 저장됐는지 확인한다. 이 확인은 부르는 쪽에 남긴다
- [x] 서버가 읽을 때 값을 디코딩한다. 비로그인 설정은 JSON 이라 인코딩된 채로 저장된다

## 저장하지 않은 변경 경고

새 파일: `src/shared/hooks/use-unsaved-changes-warning.ts`

원본 파일:

- `apps/trip/shared/hooks/use-unsaved-changes.ts`. 이 구현을 바탕으로 한다
- `apps/iidx-rank/src/shared/hooks/use-unsaved-changes-warning.ts`
- `apps/blog/features/editor/use-editor-controller.ts` 의 `beforeunload` 처리
- `apps/blog/widgets/site-settings/site-settings-form.client.tsx` 의 `beforeunload` 처리

모양: `useUnsavedChangesWarning(isEnabled: boolean): void`

켤 조건은 부르는 쪽이 정한다.

확인할 동작:

- [x] `preventDefault` 와 `event.returnValue = ''` 를 함께 쓴다. 예전 Chromium 은 뒤쪽이 있어야 경고한다
- [x] 저장이 끝나면 경고하지 않는다
- [x] blog 편집기는 저장하는 중에도 경고한다. `isLeaveGuarded` 를 그대로 넘긴다
- [x] 화면 안의 링크로 이동할 때는 막지 않는다. 지금과 같다

## 스크롤 표시 막대

직접 만든 막대를 지우고 `@sharpening/core/components/virtual-scroll` 을 쓴다. 창 전체의 막대는 `src/shared/ui/page-scroll-tools.tsx` 에서 그린다. 그 파일의 모양은 [셸과 이동 문서](./shell-navigation.md)에 있다.

지우는 원본:

- `apps/iidx-rank/src/shared/hooks/use-scroll-thumb.ts`
- `apps/iidx-rank/src/shared/lib/scroll-thumb.ts` 와 그 테스트
- `apps/iidx-rank/src/shared/ui/scroll-indicator.tsx`
- `apps/iidx-rank/src/shared/ui/scroll-container.tsx`
- `apps/resume/features/theme/virtual-scroll.tsx`

모양:

```tsx
<VirtualScroll mode='window' />
<VirtualScroll mode='container' className='min-h-0 flex-1' viewportClassName='...'>{children}</VirtualScroll>
```

iidx-rank 의 자리마다 넘길 클래스:

| 자리 | `viewportClassName` |
| --- | --- |
| 데스크톱에서만 안쪽을 스크롤 | `md:h-full md:overflow-auto max-md:overflow-visible` |
| 대화상자 안 | `h-full` |

Sharpening 의 막대는 끌거나 눌러 이동할 수 있고 1.2초 뒤에 숨는다. 지금 막대는 보기만 하고 1초 뒤에 숨는다.

확인할 동작:

- [x] iidx-rank 서열표에서 모바일의 등급 머리줄이 제목 막대 아래에 붙는다. `max-md:overflow-visible` 을 빼면 깨진다
- [x] iidx-rank 의 넓은 화면에서 가로로 넘친 내용을 스크롤할 수 있다. 세로 방향의 기본값은 가로 넘침을 숨긴다 (하지 않음: 카드 격자가 폭에 맞춰 줄어 가로로 넘치지 않는다)
- [x] 가로 스크롤을 위해 `orientation='both'` 를 쓰지 않았다. 쓰면 마우스로 끌어 스크롤하는 동작과 손 모양 커서가 함께 켜진다
- [x] 서열표의 스크롤 영역이 남은 높이를 채운다. 바깥 요소가 flex 가 아니라서 `.checker-list-scroll` 의 `md:flex-1` 은 듣지 않는다
- [x] 자식이 여러 개면 `div` 하나로 감쌌다. 첫 자식의 크기만 관찰한다. 목록이 늘어나면 막대 길이가 바뀌는지 본다
- [x] 접힌 사이드바에서 막대가 보이지 않는다. 안쪽 막대에 클래스를 넘길 속성이 없으므로 바깥에서 `group-data-[collapsible=icon]:[&>[data-slot=virtual-scroll-track-y]]:hidden` 을 준다 (접으면 안쪽 내용을 숨겨 스크롤이 생기지 않는다. 클래스는 주지 않았다)
- [x] iidx-rank 는 모바일에서만 창의 막대를 보인다. 창 모드는 `className` 을 쓰지 않으므로 `md:hidden` 인 `div` 로 감싼다
- [x] 창의 막대가 시작하는 높이를 확인했다. `html` 의 `scroll-padding-top` 이 있으면 그 값, 없으면 머리글 높이다. iidx-rank 는 6rem 이 잡혀 있다. 머리글이 없는 resume 은 `scroll-padding-top: 0` 을 주면 맨 위에서 시작한다
- [x] resume 에서 막대가 보인다. 토큰만 가져오는 사이트라 `sp-virtual-track` 의 CSS 와 `@source` 를 따로 넣는다
- [x] resume 의 인쇄 결과에 막대가 없다

trip 의 날짜 띠(`day-picker.tsx`)에 있는 가로 막대는 바꾸지 않는다. 이전과 다음 버튼이 같은 스크롤 상태를 쓴다.

## 수정 키 없는 왼쪽 클릭

새 파일: `src/shared/lib/is-plain-left-click.ts`

원본 파일:

- `apps/blog/features/site-header/login-cell.client.tsx` 의 `isModifiedClick`. 참과 거짓이 반대다
- `apps/blog/features/comment/comment-sign-in-prompt.client.tsx` 의 조건
- `apps/blog/features/log/log-feed-end.client.tsx` 의 `isPlainLeftClick`

모양: `isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean`

공통 파일 `src/shared/ui/infinite-list-end.tsx` 가 안에서 쓰므로 `src/shared/lib` 에 둔다. blog 의 로그인 칸과 댓글 로그인 링크도 같은 파일을 쓴다. 사이트에서 받을 것은 없다.

확인할 동작:

- [x] Command, Ctrl, Shift, Alt 를 누른 클릭과 가운데 버튼은 브라우저의 기본 동작을 따른다. 새 탭과 새 창이 열린다
- [x] 로그 끝의 링크는 다른 코드가 이미 처리한 클릭(`defaultPrevented`)도 건너뛴다. 이 확인은 부르는 쪽에 남긴다
- [x] blog 의 로그인 칸에서 뜻이 뒤집히지 않았다

## 링크 주소 줄여 보이기

새 파일: `src/shared/lib/format-link-host.ts`

원본 파일: `apps/blog/lib/format/link-host.ts`

모양: `formatLinkHost(href: string): string`

쓰던 곳은 blog 뿐이다. 바닥글이 공통 `src/features/site-footer/site-footer.tsx` 가 되면서 함께 올린다. blog 의 소유자 카드, 로그 프로필, OG 카드도 이 파일을 쓴다.

확인할 동작:

- [x] `https://github.com/이름` 은 경로까지 보인다. 경로가 `/` 면 호스트만 보인다
- [x] 메일 주소는 `mailto:` 를 뗀 주소만 보인다
- [x] `/developers` 같은 내부 주소를 넘기지 않는다. 상대 주소는 예외가 난다. 바닥글은 외부 링크에만 주소를 보인다
- [x] trender 의 `getHostname` 으로 바꾸지 않았다. 그 함수는 경로를 버리고 `www` 를 뗀다

## 사용자에게 확인할 화면 변화

2026-12-25 에 날짜와 숫자의 표기를 blog 기준으로 맞추기로 승인받았다. 값은 [화면 조각의 기준](../ui-spec.md)에 있다. 아래는 합치면서 달라진다. 결과 화면을 보일 때 알린다.

- iidx-rank 와 storage 의 언어별 날짜가 `2026.12.25`, `2026.12.25 09:30` 으로 바뀐다. storage 는 방문자의 시간대를 유지한다.
- storage 의 1MB 이상 2MB 미만인 파일이 KB 에서 MB 로 바뀐다.
- trender 의 날짜와 trip 의 압축 행, 공개 요약의 구분자가 `-` 에서 `.` 로 바뀐다.
- trender 와 trip 의 압축 행에 연도가 보인다. 날짜만 보이는 행에 마우스를 올리면 전체 시각이 나온다.
- trip 의 기간이 목록과 여행 보기에서 `2026.12.25 – 12.27` 로 같아진다.
- trip 편집기의 최근 저장 시각에서 초가 없어진다.
- blog, trender, trip 의 1000 이상 개수에 쉼표가 붙는다.
- trip 의 저장 막대가 Windows 에서 `Ctrl+S` 로 보인다.
- iidx-rank 와 resume 의 스크롤 막대를 끌 수 있다.

## 합치지 않는 것

사이트 폴더에 두는 파일과 이유다. 경로가 둘이면 앞이 지금 파일, 뒤가 옮길 자리다. 하나면 그 사이트의 자리에 그대로 둔다.

- `apps/blog/widgets/post-head/format-updated-date.ts`: `src/features/blog/post/format-updated-date.ts`. blog 는 같은 날 고친 것을 숨기고 iidx-rank 게시판은 시각까지 보여 기준이 다르다. 안의 날짜 함수만 `formatKstDate` 로 바꾼다.
- `apps/trip/shared/lib/date-range.ts`: `src/entities/trip/` 의 `trip.repository.explore.ts` 옆. 월요일에 시작하는 한 주를 쓴다. calendar 의 격자는 일요일에 시작하는 6주다. `apps/trip/tests/shared/date-range.test.ts` 를 함께 옮긴다.
- `apps/trip/shared/lib/trip-date-range.ts` 와 `apps/trip/features/trip-viewer/trip-viewer-format.ts`: `src/shared/trip/lib/format-trip-date.ts`. 요일은 trip 만 붙인다. 날짜와 기간은 공통 `formatDateOnlyRange` 로 만들고 이 파일은 요일만 더한다. 목록과 일정 화면의 표기를 같게 맞춘다. `formatSummary` 는 쓰는 표 파일로 옮긴다. `trip-date-range.test.ts` 와 `trip-summary.derive.test.ts` 의 import 를 바꾼다.
- `apps/trip/features/trip-print/trip-print-document.tsx` 와 `apps/trip/features/trip-viewer/schedule-row.tsx` 의 `time` 요소. 시각이 아니라 일정에 적은 글자다.
- `apps/trip/features/trips/trip-stat-tiles.tsx`. 화면에 들어올 때 숫자가 올라가고 움직임 줄이기 설정을 따른다. `CountText` 로는 할 수 없다.
- `apps/storage/features/storage/file-detail-body.tsx` 와 `apps/storage/features/storage/file-grid/file-list-row.tsx` 의 날짜. 방문자의 시간대를 쓴다. 공통 `Timestamp` 는 한국 시각이므로 `formatLocalDate` 와 `formatLocalDateTime` 으로 그린다.
- `apps/luck/lib/format.ts`: `src/shared/luck/lib/format.ts`. 동행복권의 `yyyymmdd` 와 "원", "명" 단위는 luck 만 쓴다. `formatDate` 는 `formatDrawDate` 로 바꾸고 `apps/luck/services/og-image.tsx` 도 이것을 쓴다. `apps/luck/tests/lib/format.test.ts` 를 함께 고친다.
- `apps/keyboard-studio/lib/kle-field.ts`: `src/shared/keyboard-studio/lib/kle-field.ts`. 키캡 폼만 쓴다. `clampToRange` 는 `math.ts`, `normalizeHexColor` 는 `src/shared/lib/hex-color.ts` 로 나간다. `plate-panel.tsx` 의 빈 값은 "값 없음" 으로 저장하므로 숫자 해석보다 먼저 가린다.
- `apps/keyboard-studio/lib/legend-fit.ts`: `src/shared/keyboard-studio/lib/legend-fit.ts`. 글자 폭을 어림하는 방식이다. blog 의 OG 제목은 실제 폭을 잰다.
- `apps/keyboard-studio/lib/zip.ts`: `src/shared/keyboard-studio/lib/zip.ts`. 쓰는 곳이 하나다. 압축하지 않고 날짜를 고정하는 동작과 테스트를 그대로 옮긴다.
- `apps/scan-cropper/src/shared/lib/image.ts`, `share-image.ts`, `use-share-capability.ts`: `src/shared/scan-cropper/` 의 `lib` 과 `hooks`. 이미지 해석과 기기 공유는 이 사이트만 쓴다. iPad 를 터치 점 수로 가려내므로 `isMacPlatform` 이나 화면 폭 hook 으로 대신하지 않는다.
- `apps/trender/lib/utils.ts` 의 `getHostname`, `sourceLabel`, `sourceBadges`: `src/shared/trender/lib/source-label.ts`. 매체 이름표는 trender 만 쓴다. 수집을 밖으로 옮겨도 화면이 쓴다.
- `apps/calendar/shared/lib/utils.ts` 의 `createPointerVirtualRef`: `src/shared/calendar/ui/pointer-popover-anchor.tsx` 안. `pointer-virtual-ref.ts` 는 만들지 않는다. 누른 자리에 창을 붙이는 곳은 calendar 의 두 파일뿐이고, 둘 다 이 컴포넌트를 쓴다. 컴포넌트의 모양은 [나머지 공통 조각](./other.md)에 있다. 같은 파일의 `resolveGroupColor` 는 `src/shared/constants/event-color.ts` 로 옮긴다.
- `apps/storage/shared/hook/use-double-click.ts`: `src/features/storage/use-double-click/use-double-click.ts`. 한 번과 두 번 누르기를 나누는 곳은 storage 의 세 파일뿐이다. 테스트를 함께 옮긴다.
- `apps/storage/shared/store/storage-store.ts` 의 확대 단계. 화면 상태 저장소가 시작할 때 한 번 읽는 값이라 구독이 필요 없다.
- `apps/iidx-rank/src/features/rich-text-editor/create-event-channel.ts`: 공통 편집기 폴더 `src/features/rich-text/`. 편집기 하나만 쓰므로 일반 유틸로 올리지 않는다.
- `apps/trip/features/trip-editor/reorder.ts`: `src/features/trip/trip-editor/reorder.ts`. 끌어서 순서를 바꾸는 화면은 trip 편집기뿐이다. storage 의 끌기는 폴더 이동이다.
- blog 편집기의 자동 저장 타이머. 최대 대기 시간이 따로 있어 `useDebounce` 로 표현할 수 없다.
- `apps/blog/features/editor/clamp-selection.ts`. 시작과 끝의 순서까지 맞추는 함수라 `clamp` 와 하는 일이 다르다.
