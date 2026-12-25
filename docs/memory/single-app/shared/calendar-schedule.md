# 일정과 날짜의 공통 코드

기준일: 2026-12-25. hub 일정 데이터, 일정과 그룹의 입력 필드, 색 고르기와 색 견본, 날짜만 있는 값, 오늘 날짜를 합치는 작업을 적는다. 새 경로는 [단일 앱의 이름과 구조](../structure.md) 의 공통 파일 이름표를 따른다.

- `apps/` 로 시작하는 경로는 지금 파일, `src/` 로 시작하는 경로는 새 파일이다. hub 저장소의 파일은 앞에 hub 라고 적고 그 저장소 기준의 경로를 쓴다.
- 코드를 읽어 확인한 내용이다. 화면은 띄우지 않았다. 화면으로 확인할 것은 체크박스에 그렇게 적었다.
- `calendar-01` 같은 번호는 `docs/quality-assurance/2026-12-23-local-hub-integration.md` 의 점검 번호다.
- calendar 의 결정 기록(`apps/calendar/docs/memory/sharpening-redesign/decisions.md`) 가운데 세 가지가 바뀐다. 견본 라디오로 그룹을 고르던 것(D-14), 폼에 `useState` 를 쓰던 것(D-24), 검증 문구를 스키마 밖에 두던 것(D-45)이다. 구현할 때 기록을 함께 고친다.

## 묶음과 만드는 순서

아래로 갈수록 앞의 파일을 쓴다.

| 순서 | 새 파일 | 쓰는 사이트 |
| --- | --- | --- |
| 1 | `src/shared/lib/date-only.ts` | blog, calendar, iidx-rank, trip |
| 2 | `src/shared/hooks/use-today.ts` | calendar, trip |
| 3 | `src/shared/ui/date-input.tsx` | blog, gumyo |
| 4 | `src/shared/constants/event-color.ts` | calendar, gumyo |
| 5 | `src/shared/ui/color-swatch.tsx` | calendar, gumyo, iidx-rank, keyboard-studio, scan-cropper, trip |
| 6 | `src/shared/ui/swatch-radio-item.tsx`, `src/shared/ui/color-picker.tsx` | calendar, gumyo |
| 7 | `src/entities/hub-calendar/hub-calendar.{api,query,type,validate}.ts` | calendar, gumyo |
| 8 | `src/features/calendar-event-form/calendar-event-fields.tsx` | calendar, gumyo |
| 9 | `src/features/calendar-group-form/calendar-group-fields.tsx` | calendar, gumyo |
| 10 | `src/features/caldav-profile-dialog/caldav-profile-dialog.tsx` | calendar, gumyo |

calendar 의 일정 폼은 네이티브 날짜 입력을 유지하므로 `date-input.tsx` 를 쓰지 않는다. 이유는 "합치지 않는 것" 에 있다.

calendar 와 gumyo 는 한국어만 쓴다. 7번부터 10번까지의 라벨, 알림, 검증 문구는 그 파일이나 `src/entities/hub-calendar` 안에 한국어로 둔다. `src/shared/ui` 의 문구는 속성으로 받는다.

## 날짜만 있는 값

새 파일은 `src/shared/lib/date-only.ts` 다. `YYYY-MM-DD` 문자열의 형식, 검사, `Date` 변환, 더하기를 맡는다. 시각이 있는 값은 `src/shared/lib/date.ts` 가 맡고 여기에 섞지 않는다.

원본 파일:

- `apps/calendar/shared/constant/date.ts`: `DATE_FORMAT`
- `apps/calendar/shared/lib/calendar-utils.ts`: `formatDate`, `parseDate`
- `apps/calendar/entities/calendar/api.ts`: 종일 일정의 끝 날짜에 하루 더하고 빼기
- `apps/calendar/entities/calendar/validate.ts`: 날짜 정규식 네 곳
- `apps/calendar/features/calendar/calendar-grid.tsx`: 방향키 이동과 끌어 옮기기의 날짜 더하기
- `apps/calendar/widgets/ai-chat/ai-chat-widget.tsx`: 조회 기간 계산
- `apps/blog/features/editor/editor-schedule-fields.client.tsx`: `toCalendarDate`, `toDateValue`
- `apps/blog/widgets/site-settings/site-profile-section-editor.client.tsx`: `toCalendarDate`, `toDateOnly`
- `apps/blog/entities/site-settings.schema.ts`: `isDateOnlyString`
- `apps/blog/features/site-settings/site-settings-form.schema.ts`: `isDateOnlyString` 을 쓰는 곳
- `apps/trip/shared/lib/date-range.ts`, `apps/trip/widgets/trip-editor/trip-editor.mapper.ts`, `apps/trip/features/trip-viewer/day-picker.tsx`: 형식 상수와 날짜 변환
- `apps/trip/shared/lib/trip-template.ts`: 날짜 정규식
- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx`, `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx`: 날짜 정규식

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

뒤의 세 개는 화면 표기 `2026.10.01`, `10.01`, `2026.12.25 – 12.27` 이다.

인자로 받을 것은 오늘을 구할 시간대 하나다. 나머지 함수는 모든 사이트에서 같은 결과를 낸다. `formatDate` 라는 이름은 쓰지 않는다. blog 에서는 ISO 시각을 한국 시각의 점 표기로 바꾸는 다른 함수다.

확인할 동작:

- [x] `fromDateOnly` 는 빈 문자열, `null`, 형식이 틀린 값, `2026-02-31` 에 `undefined` 를 준다. 잘못된 `Date` 를 만들지 않는다
- [x] `toDateOnly(fromDateOnly(값))` 이 처음 값과 같다. `toISOString` 으로 자르지 않는다. `TZ=UTC` 와 `TZ=Asia/Seoul` 에서 시험한다
- [x] `isDateOnly` 는 없는 날짜를 거른다. blog 의 `isDateOnlyString` 과 결과가 같다
- [x] `addDaysToDateOnly` 가 월말, 연말, 2월 29일을 넘긴다
- [ ] `parseDate` 를 쓰던 `use-calendar.ts` 는 `fromDateOnly(today) ?? new Date()` 로 바꿨다
- [x] Zod 스키마는 `z.string().refine(isDateOnly)` 로 쓰고 오류 문구를 직접 준다. `refine` 의 오류 코드는 `custom` 이라 `invalid_format` 으로 문구를 고르던 코드에는 걸리지 않는다
- [ ] trip 의 날짜 네 곳(`date`, `startDate`, `endDate`, `verifiedOn`)이 `validation.` 으로 시작하는 문구 키를 준다. 지금 문구에는 날짜 형식용 키가 없어 세 언어에 새로 넣는다. 템플릿 가져오기와 공개 API 의 검사가 엄격해지는 것도 시험한다
- [ ] iidx-rank 의 두 곳은 날짜만 있는 값에 `T00:00:00Z` 를 붙이고 Asia/Tokyo 로 보이는 동작이 그대로다
- [x] `isSameDay` 와 `generateId` 는 시험에서만 쓰므로 시험과 함께 지웠다

## 오늘 날짜

새 파일은 `src/shared/hooks/use-today.ts` 다. 서버에서 쓰는 `getTodayDateOnly` 는 `date-only.ts` 에 둔다.

원본 파일:

- `apps/trip/widgets/trips/use-today.ts`
- `apps/trip/widgets/trip-viewer/trip-viewer-widget.tsx`, `apps/trip/widgets/trip-viewer/use-mounted.ts`
- `apps/trip/widgets/community/community-home.tsx`
- `apps/calendar/app/(app)/calendar/page.tsx`

모양: `useToday(): string | null`. 브라우저의 시간대로 구하고 서버와 hydration 중에는 `null` 이다.

사이트마다 다른 것:

- trip 의 여행 화면은 `useToday` 를 쓴다. 여행 중인 사람에게는 현지 날짜가 맞으므로 한국 시간으로 고정하지 않는다.
- trip 의 커뮤니티 홈은 서버에서 `getTodayDateOnly('Asia/Seoul')` 을 쓴다. 방문자마다 다른 값이 필요하지 않다.
- calendar 는 서버에서 사용자의 시간대로 구한 값을 첫 화면에 쓴다. hub 세션이 시간대를 주기 전에는 hub 의 기본값과 같은 `Asia/Seoul` 을 넘긴다. 브라우저에서는 `useToday() ?? today` 를 쓴다.

확인할 동작:

- [ ] 한국 시각 0시부터 9시 사이에 calendar 의 오늘이 맞다(`calendar-06`). 컨테이너의 시간대는 UTC 이므로 시간대 없는 `dayjs()` 나 `toISOString` 으로 서버의 오늘을 구하지 않는다
- [ ] calendar 의 월 격자, 작은 달력, "오늘" 버튼, AI 문맥이 같은 값을 쓴다. 격자 칸마다 `dayjs()` 를 다시 부르지 않는다
- [ ] trip 뷰어는 오늘이 `null` 이면 첫날을 고른다. 서버가 그린 화면과 hydration 직후의 화면이 같다
- [ ] trip 뷰어는 오늘이거나 오늘 뒤인 첫날을 고르고, 여행이 끝났으면 첫날을 고른다
- [ ] 주소에 `day` 가 있거나 사용자가 날짜를 골랐으면 오늘보다 그 값이 먼저다
- [ ] `use-mounted.ts` 는 쓰는 곳이 없어지므로 지웠다

## 날짜 입력

새 파일은 `src/shared/ui/date-input.tsx` 다. Sharpening 의 `DatePicker` 를 `YYYY-MM-DD` 문자열로 쓰게 감싼다.

원본 파일:

- `apps/blog/features/editor/editor-schedule-fields.client.tsx`
- `apps/blog/widgets/site-settings/site-profile-section-editor.client.tsx`

모양:

```ts
type DateInputProps = Omit<DatePickerProps, 'value' | 'onChange' | 'ariaLabel'> & { ariaLabel: string; value: string | null; onChange: (value: string) => void; clearLabel?: string; onClear?: () => void }
```

속성으로 받을 것:

- `ariaLabel`: 필수다. `DatePicker` 는 이 값이 있을 때만 `시작일, 2026-12-25` 처럼 고른 날짜를 이름에 넣는다. `FieldLabel` 의 `htmlFor` 만으로는 날짜가 읽히지 않는다.
- `onClear` 와 `clearLabel`: 비울 수 있는 곳만 넘긴다. blog 의 시작일과 관리 화면의 기간 필터가 해당한다. blog 의 예약 날짜는 넘기지 않는다.
- `placeholder`: blog 의 시작일은 `비어 있음` 이다.

확인할 동작:

- [ ] 비우기 버튼은 값이 없으면 누를 수 없고 자리는 그대로 있다
- [ ] 비우면 blog 의 시작일은 빈 문자열이 아니라 `null` 로 저장된다
- [ ] 예약 날짜의 이름은 `예약 날짜` 이고, 처리 중에는 날짜 버튼도 잠긴다
- [ ] 오류는 `FieldLabel` 의 `data-invalid` 와 `FieldError` 로 보인다. `DatePicker` 는 `aria-invalid` 와 `aria-describedby` 를 받지 않는다. 예약 화면은 옆의 시, 분 선택이 두 속성을 계속 갖는다

관리 화면의 시안이 `DatePicker` 를 쓰지 않으면 쓰는 사이트가 blog 하나가 된다. 그때는 blog 폴더로 내린다.

## 일정 색과 색 고르기

새 파일은 셋이다.

- `src/shared/constants/event-color.ts`: 색 목록, 이름, 판별, 해석
- `src/shared/ui/swatch-radio-item.tsx`: 누르는 색 견본 하나
- `src/shared/ui/color-picker.tsx`: 정해진 9색 고르기

원본 파일:

- `apps/calendar/shared/constant/color.ts`
- `apps/calendar/shared/lib/utils.ts`: `resolveGroupColor`
- `apps/calendar/shared/ui/swatch-radio-item.tsx`
- `apps/calendar/shared/ui/color-picker.tsx`

모양:

```ts
resolveGroupColor(color?: string | null): EventColor | typeof GROUP_COLOR_FALLBACK
const SwatchRadioItem: FC<ComponentProps<typeof RadioGroupItem> & { label: string }>
const ColorPicker: FC<{ value?: string; onChange: (color: EventColor) => void; label: string }>
```

- `event-color.ts` 는 `EVENT_COLORS`, `EventColor`, `EVENT_COLOR_LABEL`, `GROUP_COLOR_FALLBACK`, `isEventColor`, `resolveGroupColor` 를 내보낸다. `validate.ts` 에서 색 상수를 다시 내보내던 줄은 옮기지 않는다.
- `SwatchRadioItem` 은 색을 스스로 해석하지 않는다. 쓰는 쪽이 `className` 이나 `style.backgroundColor` 로 준다.
- 저장하는 값은 지금처럼 `bg-blue-500` 같은 클래스 이름이다. gumyo 의 일정과 그룹 화면도 색을 글자로 입력받지 않고 같은 `ColorPicker` 를 쓴다.
- Sharpening 에는 색 고르기 컴포넌트가 없다. `RadioGroup` 과 `RadioGroupItem` 위에 만든다.

확인할 동작:

- [ ] 9색 밖의 값이 저장돼 있으면 아무 항목도 고르지 않은 상태로 보이고, 다른 필드만 고쳐 저장해도 그 값이 그대로 남는다
- [ ] 일정 색을 고르지 않은 상태로 저장할 수 있다
- [ ] 방향키로 색을 옮기고 Tab 한 번으로 지나간다. 색마다 한국어 이름이 읽힌다
- [ ] 고른 표시는 바깥 1px 링이고 가운데 점은 보이지 않는다
- [ ] 견본 가장자리의 1px 틈이 남아 포커스가 보인다. `style.background` 로 색을 주면 이 틈이 사라지므로 `backgroundColor` 를 쓴다
- [ ] 링과 견본 사이의 색은 `popover` 에 맞춰져 있다. 바탕이 다른 화면에서는 `className` 으로 바꾼다

hub 의 지금 관리 화면은 그룹 색의 기본값으로 `#3b82f6` 을 저장한다. 이런 값은 calendar 에서 회색으로 보인다. 추천은 이런 그룹의 수를 센 뒤 가까운 9색으로 한 번에 바꾸는 것이다. 운영 데이터를 고치므로 사용자 확인을 받는다. 바꾸지 않기로 하면 `ColorSwatch` 에 `style` 로 넘겨 그대로 그린다.

## 색 견본

새 파일은 `src/shared/ui/color-swatch.tsx` 다. 이름 옆에 붙는 장식용 사각형이다.

원본 파일:

- `apps/calendar/shared/ui/group-swatch.tsx`
- `apps/iidx-rank/src/features/lamp-swatch/lamp-swatch.tsx`
- `apps/keyboard-studio/widgets/layout-panel.tsx`
- `apps/scan-cropper/src/features/save-panel/mixer-panel.tsx`
- `apps/scan-cropper/src/features/save-panel/curve-panel.tsx`
- `apps/scan-cropper/src/features/save-panel/selective-panel.tsx`
- `apps/trip/features/trip-viewer/legend.tsx`
- `apps/trip/features/trip-viewer/schedule-row.tsx`
- `apps/trip/features/trip-editor/kinds-form.tsx`
- `apps/trip/features/trip-print/trip-print-document.tsx`

모양: `const ColorSwatch: FC<ComponentProps<'span'>>`. 기본은 `aria-hidden='true'` 와 `block size-2.5 shrink-0` 이고 모서리는 각지다. 같은 파일을 [그래픽 문서](./canvas-graphics.md) 도 다루며 모양은 같다.

속성으로 받을 것은 색과 크기다. 색은 `className` 이나 `style` 로 준다.

| 쓰는 곳 | 색을 주는 방법 | 크기 | 남길 것 |
| --- | --- | --- | --- |
| calendar | `resolveGroupColor` 의 클래스 | `size-2.5` | 일정 메뉴는 `size-2`, 상세 팝오버는 `mt-1` |
| iidx-rank | `style.background` | `size-2.5` | `border border-foreground/40` |
| keyboard-studio | `style` | `size-3` | `border border-border` |
| scan-cropper | `style` | `size-1.5` | 색 범위 견본의 `ring-1 ring-border` |
| trip | `SCHEDULE_KIND_SWATCH_CLASS` | `size-2` | 인쇄 화면의 `mt-0.5` |

- `GroupSwatch` 는 지운다. `LampSwatch` 는 램프를 배경으로 바꾸는 얇은 컴포넌트로 남기고 안에서 `ColorSwatch` 를 쓴다.
- 기본 `display` 는 `block` 이다. Sharpening `Item` 의 `leading` 은 flex 가 아닌 `div` 라서 `inline-block` 이면 글줄 높이만큼 칸이 커진다.
- Sharpening 의 `Marker` 는 색이 다섯 가지뿐이고 라벨이 필수라 쓰지 못한다.

확인할 동작:

- [ ] `kinds-form.tsx` 의 선택 항목은 견본과 이름을 `<span className='flex items-center gap-1.5'>` 로 감쌌다. `SelectItem` 이 자식을 클래스 없는 `span` 에 넣기 때문이다. 목록과 고른 값 두 곳에서 견본과 이름이 한 줄인지 화면으로 본다
- [ ] 화면 낭독기가 견본을 읽지 않는다. trip 의 `legend.test.tsx` 가 찾는 `span[aria-hidden]` 이 그대로다
- [ ] iidx-rank 의 램프는 단색이 아닌 배경도 그대로 보인다
- [ ] 흰색 견본이 흰 바탕에서 보인다
- [ ] trip 인쇄 화면에 견본의 색이 나온다. 인쇄 CSS 의 `print-color-adjust: exact` 를 남긴다
- [ ] trip 의 일정 행, keyboard-studio, scan-cropper 의 견본이 각진 모양으로 바뀐 것을 화면으로 확인했다

## hub 일정 데이터

새 파일은 `src/entities/hub-calendar/hub-calendar.{api,query,type,validate}.ts` 다.

원본 파일:

- `apps/calendar/entities/calendar/api.ts`
- `apps/calendar/entities/calendar/query.ts`
- `apps/calendar/entities/calendar/types.ts`: 일정, 그룹, 구독 타입과 변환. 격자와 끌기 타입은 "사이트 폴더로 옮기며 고칠 것" 을 따른다
- `apps/calendar/entities/calendar/validate.ts`
- `apps/calendar/shared/constant/api.ts`
- `apps/calendar/shared/lib/i18n.ts`: 알림과 검증 문구만
- `apps/calendar/tests/entities/calendar/api.test.ts`, `apps/calendar/tests/features/calendar/lib/event-schema.test.ts`

`hub-calendar.api.ts` 의 모양:

```ts
type DateRange = { startDate: string; endDate: string }
getEvents(range: DateRange, request?: HubRequest): Promise<CalendarEvent[]>
getEventList(query: { page: number; limit: number }): Promise<{ data: CalendarEvent[]; pagination: Pagination }>
getEvent(id: string): Promise<CalendarEvent>
createEvent(values: CalendarEventFormValues): Promise<CalendarEvent>
updateEvent(id: string, changes: CalendarEventChanges): Promise<CalendarEvent>
deleteEvent(id: string): Promise<void>
getGroups(request?: HubRequest): Promise<CalendarGroup[]>
createGroup(values: CalendarGroupFormValues): Promise<CalendarGroup>
updateGroup(id: string, changes: Partial<Omit<CalendarGroup, 'id'>>): Promise<CalendarGroup>
deleteGroup(id: string): Promise<void>
getSubscription(): Promise<CalendarSubscription | null>
createSubscription(name?: string): Promise<CalendarSubscription>
regenerateToken(): Promise<void>
regenerateIcsToken(): Promise<void>
```

`hub-calendar.type.ts` 의 모양:

```ts
type CalendarEventPeriod = Pick<CalendarEvent, 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'isAllDay'>
type CalendarEventChanges = Partial<Pick<CalendarEvent, 'title' | 'description' | 'location' | 'groupId' | 'color' | 'status'>> & (CalendarEventPeriod | { [Key in keyof CalendarEventPeriod]?: never })
type CalendarGroup = { id: string; name: string; color: string; sortOrder: number; isVisible: boolean }
toCalendarEventFormValues(event: CalendarEvent): CalendarEventFormValues
toCalendarEventChanges(openedWith: CalendarEventFormValues, values: CalendarEventFormValues): CalendarEventChanges
```

`hub-calendar.query.ts` 의 hook: `useCalendarEvents`, `useCalendarEventList`, `useCalendarEvent`, `useCreateEvent`, `useUpdateEvent`, `useDeleteEvent`, `useCalendarGroups`, `useCreateGroup`, `useUpdateGroup`, `useDeleteGroup`, `useCalendarSubscription`, `useOrCreateCalendarSubscription`, `useCreateSubscription`, `useRegenerateToken`, `useRegenerateIcsToken`. `queryOptions` 도 이 파일에 둔다. 조회 키는 `src/shared/query/query-key.ts` 의 `HUB_CALENDAR` 에 두고 지금 값을 바꾸지 않는다. 키에 새로 더하는 것은 원본 일정 목록과 일정 하나다.

변경 hook 은 모두 내보내지 않는 `useCalendarMutation` 으로 만든다. `queryKey` 는 여러 조회의 앞부분이어도 된다. 겹친 변경의 수, 되돌릴 값, 마지막에 한 번 다시 받기는 `optimisticMutationOptions` 의 `onMutate` 와 `onSettled` 가 맡고, 응답 전에 키 아래의 모든 조회를 고치는 일만 여기서 한다. `update` 를 넘기지 않으면 화면을 미리 바꾸지 않는다.

데이터의 규칙:

- `CalendarEvent` 의 `id` 는 hub 의 `uid` 다. `rrule` 을 버리지 않고 남긴다. 수정과 삭제가 반복 전체에 적용된다는 안내에 쓴다. `groupId` 는 `string | null` 이고 `null` 이 "그룹 없음" 이다.
- 구독의 `name` 은 `string | null` 이다. hub 가 이름 없는 구독을 줄 수 있다.
- 응답은 모두 Zod 스키마로 검사한다. `as` 로 단언하지 않는다.
- 길이 한도는 hub 와 맞춘다. 제목 500자, 설명 5000자, 장소 500자, 그룹 이름 255자, 그룹 색 50자다. 지금 앱의 한도는 더 짧아 다른 곳에서 만든 긴 일정을 고칠 수 없다. 근거는 hub 의 `src/routes/calendar/events.rs` 와 `src/calendar/group.rs` 다.
- `id` 는 1자 이상 255자 이하의 문자열이다. 외부 캘린더 앱이 만든 `uid` 도 받아야 하므로 문자의 종류를 제한하지 않는다. 주소에는 `encodeURIComponent` 를 거쳐 넣고, 값 전체가 `.` 이거나 `..` 이면 거절한다.

사이트마다 다른 것:

- 요청 함수: 브라우저에서는 `client-fetch.ts` 로 hub 를 바로 부른다. calendar 가 첫 화면을 서버에서 채울 때는 `hub-server-fetch.ts` 의 `fetchAsViewer` 를 `request` 로 넘긴다. 타입과 기본값인 `fetchHub` 는 `client-fetch.ts` 에 있다. `HubRequest` 는 경로와 스키마를 받아 검사한 값을 돌려주는 함수 타입이다. 이 데이터에는 Server Action 을 두지 않는다. 로그인과 권한은 hub 가 요청마다 확인하고, 화면의 로그인 확인은 `require-viewer.server.ts` 가 맡는다.
- 구독: calendar 는 구독이 없으면 만든다. `useOrCreateCalendarSubscription` 이 조회 함수 안에서 `(await getSubscription()) ?? (await createSubscription())` 를 한다. gumyo 는 `useCalendarSubscription` 으로 없다는 것을 보이고 이름을 받아 `useCreateSubscription` 으로 만든다.
- 목록: calendar 는 기간으로 조회하고 반복 일정이 회차마다 한 줄씩 온다. gumyo 는 펼치지 않은 원본 일정을 쪽으로 나눠 보고, 수정 화면은 `getEvent` 로 원본을 읽는다.

hub 에 먼저 있어야 하는 것(`docs/PROCESS.md` 의 C6):

- 펼치지 않은 원본 일정을 쪽으로 나눠 주는 조회. 기간 상한이 없어야 한다. `getEventList` 와 `useCalendarEventList` 는 이것이 생긴 뒤에 만든다.
- 구독 응답의 `isActive` 와 `lastAccessedAt`. gumyo 의 구독 화면이 보여 준다.

확인할 동작:

- [x] 종일 일정의 끝 날짜는 보낼 때 하루를 더하고 받을 때 하루를 뺀다. 이 변환은 `src/entities/hub-calendar` 밖에 없다
- [x] 이틀 이상 이어지는 종일 일정도 받을 때 하루만 뺀다
- [x] 시각이 빠진 일정을 폼으로 열어 제목만 고치면 저장되고, 보내는 것은 제목뿐이다. 값으로 시험했다. 실제 폼으로는 `calendar-event-fields.tsx` 를 만들 때 확인한다
- [x] 받은 종일 일정의 시작과 끝이 같은 날이면 끝 날짜가 시작 날짜보다 앞서지 않는다. hub 의 지금 관리 화면이 이렇게 저장한다
- [x] 날짜를 바꾸는 요청은 시작일, 종료일, 종일 여부를 늘 함께 보낸다. 막대의 한쪽 끝만 끌어도 같다
- [x] 폼에서 날짜, 시각, 종일 여부 가운데 하나라도 바뀌면 모두 함께 보낸다. 종일을 끄고 기본 시각을 그대로 저장해도 09:00 과 10:00 으로 저장된다
- [x] 막대를 끌어 옮기거나 늘릴 때는 시각 키를 넣지 않는다. 값이 `undefined` 인 키도 넣지 않는다. 화면과 서버 양쪽에서 시각이 사라지지 않는다
- [x] 제목만 고치면 날짜, 시각, 종일 여부를 보내지 않는다. 반복 일정의 제목을 고쳐도 앞선 회차가 남는다(`calendar-02`). 반복 일정의 날짜를 옮기는 문제는 hub 의 회차별 수정이 필요하므로 이 항목으로 끝나지 않는다
- [x] 설명과 장소를 비우면 빈 문자열을 보내고, 다시 열었을 때 비어 있다(`calendar-04`)
- [x] 그룹을 바꾸지 않은 수정에는 `groupId` 키가 없다. 그룹 해제는 `null` 로 보낸다. 지금 시험 세 개를 옮겨 확인한다
- [x] 일정 수정, 일정 삭제, 그룹 수정은 화면을 먼저 바꾸고 실패하면 되돌린다. `src/shared/query/optimistic-mutation.ts` 를 쓴다. 기간이 다른 조회가 여러 개 있어도 모두 바뀌고 모두 되돌아온다
- [ ] 반복 일정은 같은 `id` 가 회차 수만큼 캐시에 있다. 날짜 변경을 모든 회차에 같은 값으로 미리 덮지 않는다. 목록의 React `key` 는 `id` 와 시작일을 함께 쓴다(`calendar-03`)
- [x] 구독이 없다는 오류 코드(`CALENDAR_SUBSCRIPTION_NOT_FOUND`)만 `null` 로 바꾼다. 다른 실패는 오류로 남아 구독을 새로 만들지 않는다
- [x] 그룹을 숨기면 응답을 기다리지 않고 바로 숨겨진다
- [x] 일정이나 그룹을 바꾼 뒤 그 종류의 조회를 모두 다시 읽는다. 토큰을 다시 발급하면 구독 조회를 다시 읽는다
- [x] 일정 만들기와 삭제, 그룹 만들기와 삭제, 토큰 재발급은 성공을 알린다. 일정 수정과 그룹 수정은 실패만 알린다
- [ ] 삭제가 거절되면 실패로 알린다(`calendar-01`). hub 는 일정이 든 그룹의 삭제를 거절한다. 그룹 삭제 확인 창의 문구도 이 규칙과 맞다
- [x] 연결 실패와 서버 오류의 알림에 오류 코드가 그대로 보이지 않는다
- [x] 로그인이 끊긴 응답은 오류 코드 `UNAUTHORIZED` 로 구분해 다시 로그인하도록 알린다. 상태 401 만 보면 AI 자격 증명 오류와 섞인다
- [x] `getEvents` 는 시작일과 종료일을 포함해 366일을 넘는 기간을 나눠 부르고 합친다. AI 패널의 25개월 조회가 일정을 받는다(`calendar-05`). 경계에 걸친 일정은 `id` 와 시작일로 한 번만 남긴다
- [ ] AI 패널은 일정 조회가 실패하면 알리고, 일정이 없는 것처럼 답하지 않는다
- [x] `validate` 와 `query` 가 `src/features` 나 사이트 폴더의 문구를 가져오지 않는다
- [ ] 로컬에서는 `docs/utils/local-hub` 의 중계를 거쳐 수정과 삭제가 된다

calendar 의 영어와 일본어 알림, 검증 문구는 화면에서 쓰지 않고 시험에서만 쓴다. 공통 데이터의 문구는 한국어 하나로 하고 언어를 넘기는 시험은 지운다. 언어 전환을 만들기로 하면 다시 정한다.

## 일정 입력 필드

새 파일은 `src/features/calendar-event-form/calendar-event-fields.tsx` 다. 필드만 공유한다. 겉 상자, 기본값, 저장, 버튼은 쓰는 쪽에 둔다.

원본 파일:

- `apps/calendar/features/calendar/calendar-event-form.tsx`
- `apps/calendar/features/calendar/calendar-event-edit-popover.tsx`

모양:

```ts
const CalendarEventFields: FC<{ control: Control<CalendarEventFormValues>; groups: readonly Pick<CalendarGroup, 'id' | 'name' | 'color'>[] }>
type CalendarEventFormValues = z.infer<typeof calendarEventFormSchema>
createCalendarEventFormSchema(openedWith?: CalendarEventPeriod)
```

수정 폼은 폼을 연 순간의 값 하나를 세 곳에 넘긴다.

```ts
const [openedWith, setOpenedWith] = useState<CalendarEventFormValues>(() => toCalendarEventFormValues(event))
useForm({ defaultValues: openedWith, resolver: zodResolver(createCalendarEventFormSchema(openedWith)) })
updateEvent(event.id, toCalendarEventChanges(openedWith, values))
```

- 스키마는 `hub-calendar.validate.ts` 에 두고 한국어 문구를 넣는다. 폼은 `react-hook-form` 과 `zodResolver` 를 쓴다. 만들기 폼은 `calendarEventFormSchema`, 수정 폼은 `createCalendarEventFormSchema(openedWith)` 를 넘긴다. 다른 캘린더 앱이 끝과 시작이 같은 일정을 저장할 수 있어, 수정 폼은 기간을 바꾸지 않았으면 순서를 검사하지 않는다. 만들기 스키마를 그대로 쓰면 이런 일정의 제목을 고칠 수 없다. `getEventFormErrors` 는 지운다.
- `openedWith` 를 그릴 때마다 새로 만들지 않는다. 창으로 돌아오면 60초가 지난 조회를 다시 받는데, 입력칸은 처음 값 그대로다. 이때 `openedWith` 만 새 값이 되면 손대지 않은 칸이 바뀐 것으로 전송돼, 다른 기기에서 고친 제목과 시각이 오류 없이 옛 값으로 돌아간다.
- 저장한 뒤에도 폼을 열어 두는 화면은 저장에 성공하면 `openedWith` 와 폼의 기본값을 저장한 값으로 함께 바꾼다. 바꾸지 않으면 처음 값으로 되돌리는 두 번째 저장이 아무것도 보내지 않는다.
- 처음 값과 비교할 때 빈 문자열과 없는 값을 같게 보고 앞뒤 공백을 뗀다. 입력칸은 없는 값을 빈 문자열로 바꾸고 스키마는 공백을 지운다. 다르게 보면 시각이 빠진 일정의 제목을 고칠 수 없고, 건드리지 않은 설명과 장소가 함께 전송된다.
- `toCalendarEventChanges` 는 `formState.dirtyFields` 를 받지 않는다. react-hook-form 은 그릴 때 읽은 상태만 갱신하므로, 저장 처리 함수에서 처음 읽으면 늘 비어 있어 고친 내용이 오류 없이 사라진다.
- 종일 일정에는 시각이 없어 `toCalendarEventFormValues` 가 빈 시각을 준다. 종일을 껐을 때 09:00 과 10:00 을 보이려면 쓰는 쪽이 `openedWith` 의 두 시각을 채운다.
- 필드의 순서는 제목, 설명, 장소, 종일, 시작일과 종료일, 시작 시각과 종료 시각, 그룹, 색이다.
- 날짜와 시각은 Sharpening `Input` 의 `type='date'` 와 `type='time'` 을 쓴다. `DateInput` 으로 바꾸지 않는다.
- 그룹은 Sharpening `Select` 를 쓰고 항목마다 `ColorSwatch` 를 넣는다. `option-select.tsx` 는 항목에 색을 넣지 못한다.
- 종일은 `checkbox-field.tsx`, 색은 `color-picker.tsx`, 라벨과 오류는 `form-field.tsx` 를 쓴다. 색처럼 입력 하나가 아닌 묶음은 `Field` 와 `FieldLabel` 을 직접 쓴다.
- 입력의 `id` 는 `useId` 로 만든다. 만들기 대화상자와 수정 팝오버가 같은 문서에 있을 수 있다.

쓰는 쪽이 정할 것:

| 쓰는 곳 | 겉 상자 | 저장 |
| --- | --- | --- |
| calendar 만들기 | `Dialog` | `createEvent` |
| calendar 수정 | 누른 자리에 뜨는 `Popover` | `toCalendarEventChanges` 뒤 `updateEvent` |
| gumyo 만들기와 수정 | 승인된 시안의 화면 | 위와 같은 함수 |

- 만들기의 기본값은 종일, 고른 날짜, 09:00 과 10:00 이다. 기본 그룹은 보이는 그룹 가운데 첫 번째이고 없으면 "그룹 없음" 이다.
- 만들기 대화상자의 수정 모드는 쓰는 곳이 없으므로 옮기지 않는다.
- 수정 팝오버에는 지금 종일과 시각이 없다. 합치면 여기서도 바꿀 수 있다. `calendar-10` 이 사용자와 범위를 정하라고 남긴 기능이다. 추천은 함께 바꿀 수 있게 하는 것이고, 구조 문서의 "먼저 정할 것" 에 있는 이전부터 있던 문제와 함께 확인받는다.

확인할 동작:

- [ ] 폼을 연 채 일정을 다시 받아도 손대지 않은 칸을 보내지 않는다
- [ ] 저장한 뒤 열려 있는 폼에서 처음 값으로 되돌려 저장해도 그 칸이 전송된다
- [ ] 숨긴 그룹이 새 일정의 기본 그룹이 되지 않는다(`calendar-09`)
- [ ] "그룹 없음" 을 고르고 저장하면 그룹이 비고, 다시 열면 "그룹 없음" 으로 보인다. `Select` 는 빈 문자열을 고르지 않은 상태로 다루므로 항목 값은 따로 정하고 저장할 때 `null` 로 바꾼다
- [ ] 그룹의 색을 보면서 방향키로 고를 수 있다. 9색 밖의 그룹 색도 자리가 비지 않는다
- [ ] 그룹 목록이 열린 상태에서 Esc 를 누르면 목록만 닫히고 팝오버는 남는다
- [ ] 필드별 문구 일곱 가지가 모두 나온다: 제목 없음, 길이 초과(한도 숫자 포함), 날짜 형식, 시각 형식, 종료일이 시작일보다 앞, 같은 날의 종료 시각이 시작 시각보다 늦지 않음, 그 밖의 값. 지금 시험을 새 한도와 문구에 맞춰 옮기고, 스키마 문구를 영어로 고정한 시험은 지운다
- [ ] 종료일이 시작일보다 앞서면 종료일 칸에 순서 문구가 나온다. 날짜 형식 문구와 섞이지 않는다
- [ ] 종일을 켜면 시각을 검사하지 않고 보내지도 않는다. 시각을 지운 뒤 종일을 켜도 저장된다. 종일을 끄면 시각 두 개가 모두 필요하다
- [ ] 다른 날에 끝나는 일정은 종료 시각이 시작 시각보다 일러도 저장된다
- [ ] 제목의 앞뒤 공백을 지우고, 공백뿐이면 제목 없음으로 처리한다
- [ ] 오류가 있으면 라벨에 `data-invalid`, 입력에 `aria-invalid` 와 `aria-describedby` 가 있다
- [ ] `form` 으로 감싼 뒤 "취소" 버튼에 `type='button'` 이 있다. Sharpening `Button` 은 기본 `type` 을 주지 않는다
- [ ] Enter 저장이 제목뿐 아니라 장소와 날짜 칸에서도 된다. 설명에서는 줄이 바뀐다
- [ ] 한글을 조합하는 중의 Enter 는 저장하지 않는다. Chrome 과 Safari 에서 확인한다
- [ ] 필드에 `autoFocus` 가 없다. 대화상자와 팝오버를 열면 제목에 포커스가 가고, 대화상자를 닫으면 월 격자로 돌아온다
- [ ] 팝오버는 닫힐 때 포커스를 직접 정하고, Esc 를 누르면 일정 선택도 풀린다. 이 처리는 겉 상자에 남는다
- [ ] 화면 높이가 낮아도 팝오버와 대화상자의 본문만 스크롤되고 버튼 줄은 보인다

## 일정 그룹 입력 필드

새 파일은 `src/features/calendar-group-form/calendar-group-fields.tsx` 다. 이름과 색만 공유한다.

원본 파일은 `apps/calendar/features/calendar/calendar-sidebar.tsx` 의 그룹 만들기와 수정 대화상자다.

모양:

```ts
const CalendarGroupFields: FC<{ control: Control<CalendarGroupFormValues> }>
type CalendarGroupFormValues = z.infer<typeof calendarGroupFormSchema>
```

- 스키마는 `hub-calendar.validate.ts` 의 것을 화면과 요청이 함께 쓴다.
- calendar 는 사이드바의 대화상자에, gumyo 는 그룹 화면에 넣는다. 표시 여부(`isVisible`)는 gumyo 의 폼에만 있다. calendar 는 목록의 체크로 바꾼다.
- 새 그룹의 기본 색은 `bg-blue-500` 이다. 두 사이트가 같다.

확인할 동작:

- [ ] 이름의 라벨이 보이고, 이름이 비었거나 255자를 넘으면 대화상자를 닫지 않고 오류를 보인다
- [ ] 이름의 앞뒤 공백을 지우고 저장한다
- [ ] 이름만 고치면 9색 밖의 저장된 색이 그대로 남는다
- [ ] 한글을 조합하는 중의 Enter 는 저장하지 않는다
- [ ] calendar 에서 수정이나 삭제 창을 닫으면 그 그룹의 줄로 포커스가 돌아간다. 새 그룹 창을 닫거나 줄이 없어졌으면 추가 버튼으로 간다. 이 처리는 사이드바에 남는다

## CalDAV 연결 정보 대화상자

새 파일은 `src/features/caldav-profile-dialog/caldav-profile-dialog.tsx` 다. iOS 와 macOS 가 읽는 연결 프로필을 만들어 내려받는다.

원본 파일:

- `apps/calendar/features/calendar/caldav-profile-dialog.tsx`
- `apps/calendar/shared/constant/caldav.ts`

모양: `const CaldavProfileDialog: FC<{ open: boolean; onOpenChange: (open: boolean) => void; caldavUrl: string; token: string; defaultName?: string | null }>`

- calendar 의 `useCalendar` 를 쓰지 않는다. 필요한 값은 속성으로 받는다.
- 프로필에 넣는 상수는 이 파일 안에 둔다.
- 특수문자 처리는 `escape-markup.ts`, 내려받기는 `download-blob.ts` 를 쓴다. 라벨은 `FieldLabel` 로 그린다.
- 속성으로 받을 것은 주소, 토큰, 기본 이름이다. 두 사이트의 차이는 여는 버튼의 자리뿐이다.
- 토큰은 비밀 값으로 다룬다. 로그와 주소에 넣지 않는다.

확인할 동작:

- [ ] 기본 이름이 `null` 이면 `내 캘린더` 를 쓴다. 이름이 비면 저장 버튼을 누를 수 없다
- [ ] 이름과 설명에 `&`, `<`, 따옴표를 넣어도 프로필이 열린다
- [ ] 주소에 포트가 있으면 그 포트, 없으면 443 을 적는다. `https` 여부가 프로필의 SSL 값과 맞다
- [ ] 프로필에 적는 서버 주소를 바꾸는 상수(`CALDAV_PROXY_HOST`)가 화면과 파일에 똑같이 적용된다. 이미 설치한 프로필이 쓰는 주소는 계속 열어 둔다
- [ ] 식별자 접두어, 프로필 종류, 파일 확장자 `.mobileconfig` 와 MIME 형식이 그대로다
- [ ] 내려받은 파일을 iPhone 이나 Mac 에 설치해 일정이 동기화된다
- [ ] calendar 의 "ics 파일 다운로드" 링크는 대화상자와 관계없이 그대로 동작한다

## 사이트 폴더로 옮기며 고칠 것

합치지 않지만 위 파일을 쓰거나 폴더 규칙에 맞추려고 함께 고친다.

calendar:

- [ ] 격자 계산(`getMonthDays`, `getMonthGridRange`, `computeWeekLayouts`, `isSameMonth`, `addMonths`)을 `src/features/calendar/month-grid/month-grid.ts` 로 옮긴다. 원본은 `apps/calendar/shared/lib/calendar-utils.ts` 다
- [ ] 격자와 끌기 타입을 `src/features/calendar/month-grid/month-grid.type.ts` 로 옮긴다. 원본은 `apps/calendar/entities/calendar/types.ts` 다
- [ ] `apps/calendar/shared/hooks/use-calendar.ts` 와 `apps/calendar/shared/constant/calendar.ts` 를 `src/features/calendar` 아래로 옮긴다. 앞의 것은 `entities` 의 타입을 가져와 `shared` 에 둘 수 없고, 뒤의 상수는 calendar 의 격자, 막대, 팝오버만 쓴다
- [ ] `apps/calendar/features/calendar/calendar-mini-month.tsx` 는 `src/features/calendar/sidebar/calendar-mini-month.tsx` 로 옮긴다. 본 격자와 같은 `getMonthDays` 를 쓴다
- [ ] 격자는 일요일에 시작하는 6주이고 한 칸에 막대를 네 줄까지 놓는다. 지금 시험을 옮겨 확인한다

blog:

- [ ] `apps/blog/features/editor/editor-schedule-fields.client.tsx` 는 `src/features/blog/editor/editor-schedule-fields.client.tsx` 로 옮기고 날짜만 `DateInput` 으로 바꾼다
- [ ] `apps/blog/features/editor/to-kst-schedule-parts.ts` 는 화면용 문자열을 자르지 않는다. 한국 시각의 연, 월, 일, 시, 분을 따로 주는 함수로 값을 만든다. 표시 형식을 바꿔도 예약 날짜가 깨지지 않는다
- [ ] `apps/blog/features/editor/format-kst-time.ts` 의 함수는 `src/shared/lib/date.ts` 로 옮긴다. 편집기의 상태 표시와 사이트 설정 화면이 함께 쓴다
- [ ] `+09:00` 상수는 `apps/blog/lib/format/date.ts` 와 `apps/blog/features/editor/editor.constant.ts` 에 하나씩 있다. 하나만 남긴다
- [ ] 예약 시각은 5분 단위이고, 단위에 맞지 않는 기존 값도 목록에 넣는다

trip:

- [ ] 날짜 이동용 달력을 `src/features/trip/trip-viewer/trip-calendar.tsx` 로 옮긴다. 원본은 `apps/trip/shared/ui/calendar.tsx` 다. 속성은 언어 코드, 고른 날짜, 처음 보일 달, 막을 날짜, 고르는 함수만 받는다
- [ ] 범위 선택, 월과 연도 드롭다운, 주 번호용 클래스와 컴포넌트를 지운다. 달 이름, 날짜 칸, 오늘, 다른 달, 막힌 날짜의 클래스는 하나만 고를 때도 쓰므로 남긴다
- [ ] 방향키로 옮긴 날짜에 실제 포커스를 주는 처리를 남긴다
- [ ] 날짜 칸은 32px 을 유지한다
- [ ] 언어 자료는 `date-fns/locale` 이 아니라 `react-day-picker/locale` 에서 가져온다. 그래야 이전 달과 다음 달 버튼의 이름이 한국어와 일본어로 읽힌다. `date-fns` 는 `package.json` 에서 뺀다
- [ ] 여행 기간 밖의 날짜는 고를 수 없고, 날짜를 고르면 달력이 닫힌다
- [ ] `apps/trip/features/trip-viewer/legend.tsx` 는 `src/features/trip/trip-viewer/legend.tsx` 로 옮기고 견본만 `ColorSwatch` 로 바꾼다

## 합치지 않는 것

- 일정 만들기 대화상자와 수정 팝오버의 겉 상자: 위치, 포커스, Esc 처리가 서로 다르다. 필드만 공유한다.
- 일정 폼의 날짜 칸과 `DateInput`: `DatePicker` 는 한 달씩만 넘기고 직접 입력과 `aria-invalid` 를 받지 않는다. 먼 날짜를 넣기 어렵고 모바일의 기본 날짜 선택기도 잃는다.
- trip 의 날짜 입력 7곳: `DatePicker` 의 요일과 문구가 한국어로 고정돼 있어 세 언어 화면에 쓰지 못한다.
- 날짜와 시각을 묶은 입력 하나: calendar 는 분 단위이고 종일이면 시각이 없다. blog 는 5분 단위의 한국 시각이다. 합치면 분기 속성만 늘어난다.
- calendar 의 월 격자와 trip 의 `apps/trip/shared/lib/date-range.ts`: calendar 는 일요일에 시작하는 6주, trip 은 월요일에 시작하는 한 주와 그 달만 구한다.
- `apps/calendar/features/calendar/calendar-mini-month.tsx`: 누를 수 없는 표시용이고 본 달력의 달을 바꾼다. Sharpening `Calendar` 는 달이 바뀐 것을 알리지 않고, 오늘 표시와 다른 달의 날짜가 없다.
- trip 의 날짜 이동용 달력: 세 언어의 요일과 날짜 막기가 필요한데 Sharpening `Calendar` 에 없다. 속성이 생기면 이 파일을 지운다.
- trip 의 일정 종류 범례와 iidx-rank 의 램프 범례: 쓰는 곳이 하나씩이고 간격과 바탕이 다르다. 견본만 공유한다.
- trip 인쇄 화면의 일정 종류 목록: 이름, 범례, 여유 시간을 함께 보여 범례와 구조가 다르다.
- 색을 정하는 규칙: calendar 는 9색과 회색 대체, trip 은 의미 토큰, iidx-rank 는 램프별 배경이다. 결과만 `ColorSwatch` 에 넘긴다.
- trip 의 일정 종류 색 고르기와 badge 의 색 입력: 저장하는 값이 의미 토큰과 hex 라서 `ColorPicker` 와 다르다.
- luck 의 `apps/luck/ui/number-marker.tsx`: 화면을 새로 디자인한다. 승인된 시안에 견본이 있으면 `ColorSwatch` 를 쓴다.
- 관리자가 보는 모든 사용자의 일정, 그룹, 구독, 삭제 기록: 본인 데이터만 다루는 `src/entities/hub-calendar` 와 권한과 API 가 다르다. `src/entities/gumyo` 아래에 둔다.
