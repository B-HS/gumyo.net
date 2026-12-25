# 공통화: 색, 슬라이더, 그림 만들기

기준일: 2026-12-25. 색 입력, 색 견본, 슬라이더, 파일 내려받기, OG 이미지, 3D 뷰어를 하나의 앱으로 옮길 때 합칠 것과 남길 것을 정한다. 파일 이름과 자리는 [구조 문서](../structure.md)의 이름표를 따른다.

원본 코드와 Sharpening, Radix Slider 의 소스를 읽고 정했다. 화면을 띄우거나 테스트를 돌리지는 않았다. "화면에서 확인한다" 고 적은 항목은 실행해야 답이 나온다.

## 만드는 파일

| 새 파일 | 쓰는 사이트 | 만드는 단계 |
| --- | --- | --- |
| `src/shared/lib/hex-color.ts` | keyboard-studio, trip | 4 |
| `src/shared/lib/download-blob.ts` | badge, calendar, keyboard-studio, scan-cropper, storage, trip | 4 |
| `src/shared/lib/og/*` | blog, luck, resume, trip | 4 |
| `src/shared/ui/color-swatch.tsx` | calendar, gumyo, iidx-rank, keyboard-studio, scan-cropper, trip | 5 |
| `src/shared/ui/swatch-radio-item.tsx` | calendar, gumyo | 5 |
| `src/shared/ui/color-picker.tsx` | calendar, gumyo | 5 |
| `src/shared/ui/labeled-slider.tsx` | iidx-rank, scan-cropper | 5 |
| `src/features/keyboard-studio/keyboard/hex-color-input.tsx` | keyboard-studio | 7 |
| `src/features/keyboard-studio/number-field/number-field.tsx` | keyboard-studio | 7 |
| `src/features/scan-cropper/save-panel/color-range-group.tsx` | scan-cropper | 7 |

- 단계 번호는 구조 문서의 구현 순서다.
- Sharpening 에는 색 선택, 색 견본, 이름이 붙은 슬라이더가 없다. 색 견본과 네이티브 색 입력은 직접 만들고, 나머지는 Sharpening 의 `RadioGroup`, `Slider`, `ToggleGroup`, `Input` 위에 만든다. Sharpening 대조표에 이 이유를 적는다.
- badge 와 luck 은 새 시안이 승인되기 전이다. 두 사이트의 화면은 승인된 시안에 해당 요소가 있을 때만 이 파일들을 쓴다.

## hex 색 검증

새 파일: `src/shared/lib/hex-color.ts`

```ts
export const normalizeHexColor: (raw: string) => string | null
```

원본:

- `apps/keyboard-studio/lib/kle-field.ts` 의 `normalizeHexColor`. 이 함수를 그대로 옮긴다
- `apps/keyboard-studio/features/keyboard/cap-colors.ts` 의 정규식 두 개
- `apps/trip/shared/ui/three/css-color.ts` 의 `HEX_PATTERN`
- `apps/badge/public/client.ts` 의 정규식 두 개. 새 화면이 `HexColorInput` 을 쓰면 없어진다

앞뒤 공백을 지우고, `#rgb` 는 `#rrggbb` 로 늘리고, 소문자로 바꾼다. 형식이 틀리면 `null` 이다. 정규식은 내보내지 않는다.

사이트마다 다른 것:

- 없다. 색 이름이나 `oklch()` 를 받아야 하는 곳은 그 사이트의 함수가 먼저 처리한다.

확인할 것:

- [x] `apps/keyboard-studio/lib/kle-field.test.ts` 의 `normalizeHexColor` 시험을 `tests/shared/lib/hex-color.test.ts` 로 옮겨 통과한다
- [x] `kle-field.ts` 의 나머지 함수(`parseNumericInput`, `clampToRange`, `formatNumeric`, `setLabelSlot`, `sharedValue`)는 keyboard-studio 폴더에 남아 있다
- [x] `cap-colors.ts` 는 hex 가 아닌 색을 받으면 밝기를 바꾸지 않고 그대로 돌려준다. KLE 파일에는 hex 가 아닌 색도 들어올 수 있다
- [x] `cap-colors.ts` 의 글자색은 hex 가 아닌 배경에서 검정이다. 하지 않음: 기본 글자색이 항상 있어 이 계산이 쓰이지 않아 뺐다
- [x] trip 의 `resolveCssColor` 는 hex 를 판별만 하고, 넘기는 값은 원래 문자열 그대로다

badge 의 서버 검증(`apps/badge/utils/validation.ts`)은 옮기지 않는다. 그림을 hub 가 그리므로 검증도 hub 가 한다. hub 저장소의 `src/badge/style.rs` 는 `#rgb`, `#rrggbb`, 색 이름, `transparent` 를 이미 받는다.

## hex 색 입력칸

새 파일: `src/features/keyboard-studio/keyboard/hex-color-input.tsx`

지금 쓰는 사이트가 keyboard-studio 하나다. 승인된 badge 시안에 hex 입력이 있으면 `src/shared/ui/hex-color-input.tsx` 로 올린다.

```ts
type HexColorInputProps = { id?: string; value: string; label: string; pickerLabel: string; placeholder?: string; onCommit: (hex: string) => void; onPreview?: (hex: string) => void; className?: string }
```

원본:

- `apps/keyboard-studio/features/keyboard/key-appearance-fields.tsx` 의 `HexColorInput`. 이것을 바탕으로 한다
- `apps/keyboard-studio/features/keyboard/key-legend-grid.tsx`. 같은 컴포넌트를 팝오버 안에서 쓴다
- `apps/badge/components/color-field.tsx`, `apps/badge/public/client.ts` 의 `setupColorPicker`

속성으로 받을 것:

- `id`: hex 글자 칸에 준다. 바깥의 `FieldLabel` 이 `htmlFor` 로 가리킨다.
- `label`: hex 글자 칸의 이름. 보이는 라벨이 없는 팝오버에서도 이름이 있어야 하므로 필수다.
- `pickerLabel`: 네이티브 색 입력의 이름. 지금은 모두 `Color picker` 라 한 패널의 두 칸을 구분할 수 없다.
- `placeholder`: 여러 키의 색이 다를 때 `mixed` 를 보인다.
- `onPreview`: 색을 끄는 동안의 값. 선택 속성이다. keyboard-studio 는 그림의 색만 바꾸고 되돌리기 기록은 쌓지 않는다.

확정하는 때는 하나로 정한다. 글자 칸은 Enter 와 blur, 네이티브 색 입력은 색 창에서 고르기를 마쳤을 때다. React 의 `onChange` 는 색을 끄는 동안 계속 불리므로 여기서는 `onPreview` 만 부른다. 브라우저의 `change` 이벤트를 `addEventListener` 로 받아 확정한다.

바뀌는 동작: 색을 끄는 동안 키보드 그림의 색이 함께 바뀌는 것은 그대로다. 되돌리기 기록은 확정할 때 하나만 쌓인다.

확인할 것:

- [x] 네이티브 색 입력을 길게 끌어도 되돌리기 기록은 하나만 늘어난다. 기록 상한은 100개다
- [x] 글자를 고치지 않고 칸을 벗어나면 `onCommit` 을 부르지 않는다. 비교는 `normalizeHexColor(value)` 와 한다. 지금은 KLE 파일의 색이 대문자이면 칸을 눌렀다 나오기만 해도 기록이 쌓인다
- [x] 지금 값이 `#aabbcc` 일 때 `#ABC` 를 치고 Enter 를 누르면 칸의 글자가 `#aabbcc` 로 바뀐다. 지금은 줄인 표기가 남는다
- [x] 틀린 값을 치고 벗어나면 이전 값으로 돌아간다
- [x] 바깥에서 `value` 가 바뀌면(되돌리기, 다른 키 선택) 칸의 글자도 바뀐다
- [x] 여러 키의 색이 다르면 빈 칸에 `mixed` 가 보이고, 값을 넣으면 고른 키가 모두 바뀐다
- [x] 화면 낭독기가 글자 칸과 색 입력을 서로 다른 이름으로 읽는다. 지금 글자 칸에는 이름이 없다
- [x] 글자를 치던 중에 팝오버를 바깥 클릭이나 Escape 로 닫았을 때 값이 확정되는지 화면에서 확인한다. 확정되지 않으면 닫힐 때 확정하게 만든다
- [x] iPhone 에서 칸을 눌러도 화면이 확대되지 않는다. `src/shared/styles/mobile-input.css` 가 적용돼야 한다

badge 가 쓰게 되면 더 확인할 것:

- [x] hex 칸에서 Enter 를 누르면 값이 확정되고 창이 닫힌다. 닫는 일은 창을 가진 쪽의 `PopoverContent` 가 `onKeyDown` 에서 한다. 하지 않음: badge 의 새 화면은 색 창 없이 폼 안에 칸을 둔다
- [x] 치던 색이 창을 닫은 뒤에도 남는다. 지금은 형식이 맞으면 치는 즉시 반영한다
- [x] 스포이드 버튼은 브라우저가 지원할 때만 그린다. 지원하지 않거나 취소했을 때 네이티브 색 창을 대신 열던 두 처리는 없앤다. 네이티브 색 입력이 창 안에 보이기 때문이다
- [x] 직접 만든 열기, 닫기, 바깥 클릭, Escape 처리는 Sharpening `Popover` 로 바꾸고, 닫은 뒤 초점이 연 버튼으로 돌아간다. 하지 않음: badge 의 새 화면에 색 창이 없다

## 장식용 색 견본

새 파일: `src/shared/ui/color-swatch.tsx`

속성은 `src/shared/ui/color-swatch.tsx` 의 `ColorSwatchProps` 가 기준이다.

기본값은 `aria-hidden` 과 `block size-2.5 shrink-0` 이다. 모서리는 각지게 통일한다.

기본이 `block` 이어야 한다. calendar 의 `calendar-day-drawer.tsx` 는 견본을 Sharpening `Item` 의 `leading` 에 넣는데, 그 자리는 flex 가 아닌 `div` 다. `inline-block` 이면 줄 높이만큼 칸이 커지고 견본이 글자 기준선에 붙는다.

| 원본 | 지금 크기 | 색을 주는 방법 |
| --- | --- | --- |
| `apps/calendar/shared/ui/group-swatch.tsx` | 10px | 클래스 |
| `apps/iidx-rank/src/features/lamp-swatch/lamp-swatch.tsx` | 10px | `style.background` |
| `apps/trip/features/trip-viewer/legend.tsx` | 8px | 클래스 |
| `apps/trip/features/trip-viewer/schedule-row.tsx` | 8px | 클래스 |
| `apps/trip/features/trip-editor/kinds-form.tsx` | 8px | 클래스 |
| `apps/trip/features/trip-print/trip-print-document.tsx` | 8px | 클래스 |
| `apps/keyboard-studio/widgets/layout-panel.tsx` | 12px | `style.backgroundColor` |
| `apps/scan-cropper/src/features/save-panel/mixer-panel.tsx` | 6px | `style.backgroundColor` |
| `apps/scan-cropper/src/features/save-panel/curve-panel.tsx` | 6px | `style.backgroundColor` |
| `apps/scan-cropper/src/features/save-panel/selective-panel.tsx` | 6px | `style.backgroundColor` |
| `apps/luck/ui/number-marker.tsx` | 8px | 클래스 |
| `apps/badge/components/color-field.tsx` | 16px | `style` |

속성으로 받을 것:

- 색: 토큰이나 Tailwind 클래스는 `className`, hex 와 그라데이션은 `style` 로 준다.
- 크기, 위치, 테두리: `className` 으로 준다.

사이트마다 남기는 것:

- iidx-rank 의 `LampSwatch` 는 `src/features/iidx-rank/lamp-swatch/lamp-swatch.tsx` 에 남기고 안에서 `ColorSwatch` 를 쓴다. 램프를 배경으로 바꾸고 `border-foreground/40` 테두리를 준다.
- calendar 의 `GroupSwatch` 는 없앤다. 쓰던 네 곳이 `src/shared/constants/event-color.ts` 의 `resolveGroupColor` 결과를 `className` 으로 넘긴다.
- trip 의 네 곳은 `SCHEDULE_KIND_SWATCH_CLASS` 를 `className` 으로 넘긴다.
- luck 의 `NumberMarker` 와 badge 의 현재 색 칸은 승인된 시안에 있을 때만 만든다.

확인할 것:

- [x] 견본의 크기가 표와 같다. 기본 크기와 다른 곳은 모두 `className` 으로 준다. 시안에서 10px 과 8px 두 가지로 정했다
- [x] trip 의 종류 편집에서 색 선택 상자를 열면 견본과 색 이름이 한 줄에 있다. `SelectItem` 의 자식은 인라인 `span` 안에 그려지므로 `<span className='flex items-center gap-1.5'>` 로 감싼다
- [x] 같은 선택 상자를 닫은 상태에서도 고른 색의 견본과 이름이 한 줄에 보인다. 지금은 인라인 요소라 크기가 적용되지 않아 견본이 보이지 않을 것으로 코드에서 판단했다
- [x] keyboard-studio 의 색 테마 메뉴에서 견본에 `size-3 border border-border` 가 있다. 테두리가 없으면 어두운 바탕에서 검은 키캡 색이 보이지 않는다. 시안에서 8px 과 `border-muted-foreground` 로 정했다
- [x] scan-cropper 의 흰색 견본에 `ring-1 ring-border` 가 있다. 공통 견본의 테두리가 대신한다
- [x] iidx-rank 의 `EX_HARD` 와 `FULL_COMBO` 가 두 색으로 나뉘어 보인다. `backgroundColor` 로 바꾸면 그라데이션이 사라진다
- [x] iidx-rank 의 순위별 목록에서는 견본이 8px 이다
- [x] calendar 에서 그룹이 없거나 아홉 색 밖의 색이면 회색 견본이 나온다
- [x] calendar 의 일정 상세에서 견본이 여러 줄 제목의 첫 줄에 맞는다(`mt-1`)
- [x] trip 의 인쇄 화면에서 견본 색이 나온다. 인쇄 CSS 에 `print-color-adjust: exact` 가 남아 있어야 한다
- [x] `apps/trip/tests/features/trip-viewer/legend.test.tsx` 를 옮겨 통과한다. 이 시험은 `span[aria-hidden]` 과 색 클래스를 찾는다

## 누르는 색 견본과 색 고르기

새 파일: `src/shared/ui/swatch-radio-item.tsx`, `src/shared/ui/color-picker.tsx`

속성은 `src/shared/ui/swatch-radio-item.tsx` 의 `SwatchRadioItemProps`, `src/shared/ui/color-picker.tsx` 의 `ColorPickerProps` 가 기준이다.

원본:

- `apps/calendar/shared/ui/swatch-radio-item.tsx`
- `apps/calendar/shared/ui/color-picker.tsx`
- `apps/calendar/shared/constant/color.ts` 와 `apps/calendar/shared/lib/utils.ts` 의 `resolveGroupColor`. 함께 `src/shared/constants/event-color.ts` 로 옮긴다

calendar 와 gumyo 의 일정 화면이 함께 쓴다. `ColorPicker` 는 일정 색 아홉 개를 고르는 화면이고, `SwatchRadioItem` 은 그 안의 한 칸이다. 그룹을 고를 때는 `SwatchRadioItem` 이 아니라 Sharpening `Select` 와 `ColorSwatch` 를 쓴다. 관리 화면의 시안과 아홉 색 밖의 값을 다루는 방법은 [일정 문서](./calendar-schedule.md)를 따른다.

속성으로 받을 것:

- `SwatchRadioItem` 의 색: 클래스는 `className`, hex 는 `style.backgroundColor` 로 준다. 안에서 `resolveGroupColor` 를 부르지 않는다. 부르는 쪽이 정한 색을 넘긴다.
- 선택 표시의 틈 색: 기본은 `ring-offset-popover` 다. 팝오버와 대화상자가 아닌 바탕에서는 `className` 으로 바꾼다.

확인할 것:

- [x] calendar 의 일정 폼에서 그룹 항목의 `ColorSwatch` 에 `resolveGroupColor(g.color)` 를 넘긴다. 빠뜨리면 아홉 색 밖의 그룹이 투명해진다
- [x] 초점이 있을 때 견본과 테두리 사이의 1px 틈이 보인다. `style.background` 로 색을 주면 `background-clip` 이 초기화돼 틈이 사라지므로 `style.backgroundColor` 만 쓴다
- [x] 선택한 견본에 테두리와 틈이 보이고, 가운데의 기본 표시는 숨겨져 있다
- [x] Tab 한 번으로 묶음에 들어가고 방향키로 색을 옮긴다
- [x] 저장된 색이 아홉 색에 없으면 아무 것도 선택되지 않고, 고르지 않는 한 저장 값이 바뀌지 않는다
- [x] `ColorPicker` 는 `isEventColor` 를 통과한 값만 넘긴다
- [x] 견본마다 색 이름을 읽는다. badge 가 쓰게 되면 지금처럼 hex 문자열을 이름으로 쓰지 않고 색 이름을 준다

badge 의 새 시안에 견본이 있으면 `SwatchRadioItem` 을 쓴다. 견본 12개가 버튼 12개인 지금은 Tab 을 열두 번 눌러야 지나간다. 흰색 견본에는 `border-border` 를 준다.

## 이름과 값이 있는 슬라이더

새 파일: `src/shared/ui/labeled-slider.tsx`

속성은 `src/shared/ui/labeled-slider.tsx` 의 `LabeledSliderProps` 가 기준이다.

원본:

- `apps/scan-cropper/src/features/save-panel/adjustment-slider.tsx`
- `apps/scan-cropper/src/features/save-panel/save-panel.tsx` 의 품질 슬라이더. `disabled` 가 필요해 따로 만든 것이다
- `apps/scan-cropper/src/app/globals.css` 의 `.range-edge` 규칙 네 개. 지운다
- `apps/iidx-rank/src/features/display-settings/display-settings.tsx` 의 로고 불투명도 줄

첫 줄에 이름과 현재 값, 둘째 줄에 Sharpening `Slider` 를 둔다. 이름은 Sharpening `Label` 이고 `Slider` 에 `aria-labelledby` 로 잇는다. `Slider` 의 바깥 요소는 `span` 이라 `htmlFor` 로는 이어지지 않는다. `Slider` 의 높이는 안에서 `h-4` 로 정한다.

속성으로 받을 것:

- `display`: 화면에 보일 값. 부호, 단위, 소수 자리는 부르는 쪽이 만든다.
- `onCommit`: 놓았을 때 한 번 부른다. `Slider` 의 `onValueCommit` 으로 넘긴다. iidx-rank 만 쓴다.
- `hasRangeFill`: 최솟값부터 현재 값까지 채운 선을 보일지. 기본은 `true` 다. scan-cropper 는 모두 `false` 로 준다. 최솟값이 음수인지로 추측하지 않는다. 감마는 0.5~2 라 기본값 1 에서도 3분의 1 이 채워진다.

확인할 것:

- [x] scan-cropper 의 다섯 자리(색 혼합, 매개변수 곡선, 선택 색상, 기본 조정, 품질)와 iidx-rank 의 한 자리가 이 컴포넌트를 쓴다
- [x] 노출과 감마가 0.05 단위로 움직이고 `+0.05`, `1.00` 처럼 표시된다
- [x] 색조는 -180~180 이고 값에 `°` 가 붙는다
- [x] 결과가 없을 때 품질 슬라이더가 움직이지 않고 흐리게 보인다
- [x] 품질은 40~100 이고 값에 `%` 가 붙는다. 저장하는 값은 100 으로 나눈 것이다
- [x] iidx-rank 는 움직이는 동안 미리보기만 바뀌고, 놓을 때 한 번 저장한다. 방향키는 누를 때마다 저장한다
- [x] iidx-rank 는 불러오는 동안에도 이름과 현재 값이 보이고 슬라이더 자리만 `Skeleton` 이다. 부르는 쪽이 같은 높이로 그린다. `LabeledSlider` 전체를 바꿔 그리면 이름과 값이 사라진다
- [x] 화면 낭독기가 손잡이에서 이름과 값을 읽는다
- [x] 휴대폰에서 슬라이더 위를 세로로 밀면 패널이 스크롤된다. Sharpening `Slider` 는 `touch-none` 이라 그대로 두면 스크롤되지 않는다. `style={{ touchAction: 'pan-y' }}` 를 준다
- [x] 세로로 밀어 스크롤했을 때 값이 바뀌거나 저장되지 않는지 화면에서 확인한다. Radix 는 선을 누르는 순간 값을 바꾸고, 스크롤로 넘어가 포인터를 잃어도 `onValueCommit` 을 부른다. 문제가 되면 `pan-y` 를 빼고 슬라이더 옆에 스크롤할 빈 곳을 둔다
- [x] scan-cropper 패널의 다른 필드 이름(해상도, 형식, 회전 등)도 같은 `Label` 모양으로 바꿔 한 패널 안에서 글씨가 갈리지 않는다

## 만든 파일 내려받기

새 파일: `src/shared/lib/download-blob.ts`

```ts
export const downloadBlob: (blob: Blob, fileName: string) => void
export const downloadUrl: (url: string, fileName: string) => void
```

원본:

- `apps/scan-cropper/src/shared/lib/image.ts` 의 `downloadBlob`. 이것을 그대로 옮긴다
- `apps/keyboard-studio/lib/download.ts`
- `apps/calendar/features/calendar/caldav-profile-dialog.tsx` 의 `downloadFile`
- `apps/trip/widgets/trip-editor/share-tab.tsx` 의 `handleExport`
- `apps/badge/public/client.ts` 의 내려받기 버튼
- `apps/storage/entities/drive/download.ts` 의 링크를 만들어 누르는 부분

[올리기와 파일 문서](./upload-media.md)에도 같은 묶음이 있다. 함수의 모양이 다르면 그 문서를 따른다.

scan-cropper 의 방식으로 맞춘다. 링크를 문서에 붙이고 눌렀다가 떼며, Blob 주소는 1초 뒤에 해제한다. Blob 을 만드는 나머지 네 곳은 누른 직후에 해제한다. `downloadUrl` 은 이미 있는 주소를 여는 storage 가 쓰고, `downloadBlob` 도 안에서 쓴다.

사이트마다 다른 것:

- 글자나 JSON 은 부르는 쪽이 `Blob` 으로 만들고 형식을 정한다.
- 실패 처리와 완료 알림은 부르는 쪽에 남긴다.
- storage 는 hub 에 상세를 물어 주소와 이름을 받는다. 이 부분은 storage 의 데이터 코드에 남기고 링크를 누르는 부분만 함께 쓴다.

확인할 것:

- [x] keyboard-studio 의 열 자리(PCB 3, 플레이트 4, 조립 2, 머리글 1)에서 파일 이름과 형식이 전과 같다. 옛 함수는 파일 이름이 첫 번째 인자이고 새 함수는 두 번째다
- [x] keyboard-studio 의 STL 과 ZIP 이 깨지지 않고 열린다
- [x] trip 의 내보내기 파일 이름은 공유 주소가 있으면 그 이름, 없으면 id 를 쓴다. 저장한 뒤 알림이 나온다
- [ ] calendar 의 CalDAV 프로필은 `.mobileconfig` 이고 형식이 `application/x-apple-aspen-config` 다. iPhone 에서 설치 화면이 열리는지 확인한다
- [x] scan-cropper 는 저장 뒤 파일 이름을 알림에 보인다
- [x] badge 는 응답이 성공일 때만 저장하고, 실패하면 오류 화면을 보인다. 오류 본문이 그림 파일로 저장되지 않게 한다

## OG 이미지 응답과 글꼴

새 파일: `src/shared/lib/og/create-og-image-response.ts`, `src/shared/lib/og/og-fonts.ts`, `src/shared/lib/og/og-theme.constant.ts`, `src/shared/lib/og/og-image-size.constant.ts`

```ts
export const createOgImageResponse: (element: ReactElement, options?: { size?: OgImageSize; cacheControl?: string }) => ImageResponse
```

원본:

- `apps/blog/features/og/create-og-image-response.ts`, `apps/blog/features/og/og-fonts.ts`, `apps/blog/features/og/og-theme.constant.ts`. 이것을 바탕으로 한다
- `apps/blog/lib/seo/og-image-url.ts` 의 `OG_IMAGE_SIZE`
- `apps/luck/services/og-image.tsx`
- `apps/trip/app/[locale]/(shell)/s/[slug]/opengraph-image.tsx`, `apps/trip/app/[locale]/(shell)/s/[slug]/twitter-image.tsx`
- `apps/resume/app/[lang]/opengraph-image.tsx`

여기서는 그림을 만드는 함수와 글꼴만 다룬다. 주소, 메타데이터, blog 와 trip 이 함께 쓰는 카드 틀은 [검색 노출 문서](./seo-metadata.md)를 따른다.

속성으로 받을 것:

- `options.size`: 기본은 1200 × 630 이다. blog 는 네 가지 크기를 쓴다.
- `options.cacheControl`: 기본은 blog 의 값이다. blog 는 1시간, luck 은 브라우저 1일과 공유 캐시 7일이다.
- 카드 그림은 사이트마다 다르다. luck 의 회차 그림은 `src/features/luck/og`, 나머지도 각자의 폴더에 둔다.

확인할 것:

- [x] blog 의 `/og/site` 와 `/og/article/[id]/[variant]` 가 크기를 `{ size }` 로 넘긴다. 옛 함수는 크기를 객체로 감싸지 않고 바로 받는다
- [x] trip 과 resume 의 한글 제목이 Pretendard 로 나온다. 지금은 글꼴을 넘기지 않는다
- [x] 공통 글꼴의 굵기는 600 하나다. 굵기 700 을 쓰던 luck, resume, trip 의 카드가 의도한 모양인지 본다
- [x] 전체 글꼴 파일이 없어도 부분 글꼴로 그림이 나온다. 부분 글꼴 두 개는 반드시 있어야 하고, 없으면 그림 주소가 모두 실패한다
- [x] 컨테이너 이미지에 `assets/og` 와 전체 Pretendard 파일이 들어 있다. `outputFileTracingIncludes` 에 새 경로를 적는다
- [x] luck 은 회차가 1~9999 의 정수가 아니거나 결과가 없으면 404 다. `apps/luck/tests/router/og.test.ts` 의 경우를 새 라우트에서도 시험한다
- [x] luck 은 한 번 그린 회차를 다시 그리지 않는다. 그린 그림은 메모리에 쌓지 않는다. blog 처럼 라우트에 `revalidate` 와 빈 `generateStaticParams` 를 둔다. `revalidate` 대신 `unstable_cache` 로 그림만 저장한다
- [x] trip 은 DB 를 읽지 못해도 기본 문구로 그림을 낸다
- [x] resume 은 지원하지 않는 언어이면 기본 언어로 그린다. 배치는 바꾸지 않는다
- [ ] `satori` 와 `@resvg/resvg-wasm` 은 luck 을 바꾸고 `apps/badge` 의 생성 코드를 지운 뒤에 뺀다. 두 앱이 모두 쓴다

## 상태 점과 글자

새 파일은 없다. Sharpening 의 `@sharpening/core/components/marker` 를 바로 쓴다. blog 는 이미 쓰고 있다.

```ts
type MarkerProps = ComponentProps<'span'> & { tone?: 'neutral' | 'signal' | 'success' | 'warning' | 'destructive'; label: string }
```

바꿀 곳:

- `apps/scan-cropper/src/features/save-panel/save-panel.tsx` 의 결과 상태(바뀜, 최신)와 고급 설정 머리의 점
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx` 의 첫 화면 머리 문구
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` 의 자료 상태

확인할 것:

- [x] 결과가 바뀌면 `signal`, 최신이면 `neutral` 이다. 최신일 때의 점은 글자색에서 옅은 회색으로 바뀐다
- [x] 고급 설정의 점은 조정값이 있을 때만 `signal` 이다. 6px 로 조금 커진다
- [ ] iidx-rank 는 떨어져 있던 점과 "목록을 불러왔습니다" 글자가 한 줄에 모인다. 자료가 없을 때는 점 없이 글자만 보인다
- [x] iidx-rank 의 그 줄은 높이 `h-8` 을 유지해 상태가 바뀌어도 아래가 밀리지 않는다. 하지 않음: 상태를 사이드바의 제목 막대로 옮겼다. 막대의 높이는 고정이다
- [x] 글자 크기와 대문자 표기는 `className` 으로 맞춘다. `Marker` 의 기본 글자는 `text-2xs` 다

## scan-cropper 의 색 범위 고르기

새 파일: `src/features/scan-cropper/save-panel/color-range-group.tsx`

```ts
type ColorRangeGroupProps<T extends string> = { options: readonly { value: T; label: string; color: string }[]; value: T; onChange: (value: T) => void; ariaLabel: string; className?: string }
```

원본:

- `apps/scan-cropper/src/features/save-panel/mixer-panel.tsx`. 색 8개, 4열
- `apps/scan-cropper/src/features/save-panel/selective-panel.tsx`. 색 9개, 3열
- `apps/scan-cropper/src/features/save-panel/curve-panel.tsx`. 채널 4개, 4열

공통 `segmented-control.tsx` 의 `columns` 와 `ColorSwatch` 로 그린다. 여러 줄 격자이고 고른 칸은 반전한다.

`curve-panel.tsx` 의 점과 매개변수 전환은 한 줄이므로 `segmented-control.tsx` 로 바꾼다. 저장 패널의 회전 버튼 네 개도 `segmented-control.tsx` 의 대상이고, 결과가 없으면 비활성이다. 이 컴포넌트의 모양은 [폼 문서](./forms-feedback.md)를 따른다.

확인할 것:

- [x] 고른 칸을 다시 눌러도 선택이 풀리지 않는다. `ToggleGroup` 은 이때 빈 값을 보내므로 무시한다
- [x] 칸 사이에 1px 선이 있고, `ToggleGroup` 의 고정 높이가 풀려 모든 줄이 보인다
- [x] 칸마다 초점 표시가 보인다. 지금은 없다
- [x] 어두운 견본이 선택된 칸에서도 보인다. 선택된 칸의 바탕이 어두우므로 모든 견본에 `ring-1 ring-border` 를 준다. 공통 견본의 테두리가 대신한다
- [x] Tab 한 번으로 들어가고 방향키로 옮긴다. 화면 낭독기는 눌린 버튼이 아니라 라디오로 읽는다
- [ ] 한국어, 일본어, 영어에서 칸 안의 글자가 잘리지 않는다

## scan-cropper 의 조정값 표기

새 자리: `src/features/scan-cropper/save-panel/adjustment-controls.ts` 의 `formatSigned`

```ts
export const formatSigned: (value: number) => string
```

원본:

- `apps/scan-cropper/src/features/save-panel/mixer-panel.tsx` 의 `formatMixerValue`
- `apps/scan-cropper/src/features/save-panel/curve-panel.tsx` 의 `formatSigned`
- `apps/scan-cropper/src/features/save-panel/selective-panel.tsx` 의 `formatSigned`
- `apps/scan-cropper/src/features/save-panel/adjustment-controls.ts` 의 `formatAdjustmentValue` 마지막 줄

반올림하고 양수에 `+` 를 붙인다. 슬라이더를 합칠 때 함께 줄인다.

확인할 것:

- [x] 0 은 `0`, 양수는 `+12`, 음수는 `-12` 로 보인다
- [x] 노출, 감마, 색조의 표기는 `formatAdjustmentValue` 에 남아 있다

## keyboard-studio 의 도형 경로

새 자리: `src/entities/keyboard-studio/kle/geometry.ts` 의 `polygonToPath` 와 `polygonToPoints`

```ts
export const polygonToPath: (polygon: readonly Point[]) => string
export const polygonToPoints: (points: readonly Point[]) => string
```

원본:

- `apps/keyboard-studio/entities/pcb/wiring-diagram.ts` 의 `polygonPath` 와 `polylinePoints`
- `apps/keyboard-studio/entities/plate/export-svg.ts` 의 `polygonToPath`
- `apps/keyboard-studio/widgets/build-panel.tsx` 의 인라인 식과 `polygonPoints`
- `apps/keyboard-studio/widgets/plate-panel.tsx` 의 `polygonToPath`
- `apps/keyboard-studio/features/keyboard/key-shape.tsx` 의 `buildOutlinePath`

`Point` 와 `roundCoordinate` 가 이미 같은 파일에 있다. 함수는 항상 좌표를 소수 여섯 자리로 반올림한다. 반올림하지 않던 `plate-panel.tsx` 와 `key-shape.tsx` 도 화면에서 차이가 없다.

확인할 것:

- [x] `key-shape.tsx` 는 좌표에 `KEY_UNIT_PX` 를 곱해서 넘긴다
- [x] ISO Enter 처럼 두 사각형으로 된 키를 고르면 선택 테두리가 모양을 따라간다
- [x] 플레이트 미리보기에서 구멍이 뚫려 보인다. 외곽선과 구멍을 한 경로로 잇고 `fillRule='evenodd'` 를 유지한다
- [x] `apps/keyboard-studio/entities/plate/export-svg.test.ts` 와 `apps/keyboard-studio/entities/pcb/wiring-diagram.test.ts` 가 옮긴 뒤 통과한다
- [x] 내려받은 플레이트 SVG 와 배선 SVG 가 바꾸기 전과 같다. 두 파일은 이미 반올림하므로 글자까지 같아야 한다

## keyboard-studio 의 숫자 입력칸

새 파일: `src/features/keyboard-studio/number-field/number-field.tsx`

```ts
type NumberFieldProps = { label: string; value: number | null; step: number; min?: number; max?: number; unit?: string; fractionDigits?: number; placeholder?: string; disabled?: boolean; className?: string; onCommit: (value: number) => void; onClear?: () => void }
```

원본:

- `apps/keyboard-studio/features/keyboard/key-position-fields.tsx` 의 `NumberField`. `apps/keyboard-studio/features/keyboard/key-rotation-fields.tsx` 도 이것을 가져다 쓴다
- `apps/keyboard-studio/widgets/plate-panel.tsx` 의 `NumberField` 와 `OverrideField`
- `apps/keyboard-studio/widgets/pcb-panel.tsx` 의 다이오드 간격 두 칸

[폼 문서](./forms-feedback.md)에도 같은 묶음이 있다. 속성이 다르면 그 문서를 따른다. 편집 중인 글자는 `plate-panel.tsx` 처럼 따로 들고, 비어 있으면 바깥 값을 보인다. 이렇게 하면 값이 바뀔 때 `key` 로 다시 만들 필요가 없다. 이름은 `Field` 와 `FieldLabel` 로 잇는다.

속성으로 받을 것:

- `unit`, `fractionDigits`: 플레이트 화면은 단위와 고정 소수 자리를 보인다. `fractionDigits` 가 없으면 `formatNumeric` 으로 보인다.
- `onClear`: 비웠을 때 기본값으로 돌아가는 칸에만 준다. 없으면 빈 값은 이전 값으로 되돌린다.

확인할 것:

- [x] 값이 같으면 `onCommit` 을 부르지 않는다. 부르면 되돌리기 기록이 쌓인다
- [x] 범위를 벗어난 값은 가장 가까운 끝값으로 확정된다
- [x] 플레이트의 구멍 너비와 높이를 비우면 스위치 종류의 기본값으로 돌아가고, 그 값이 흐린 글자로 보인다
- [x] 숫자가 아닌 글자를 치면 이전 값으로 돌아간다. `type='number'` 는 잘못된 글자를 빈 값으로 주므로 `validity.badInput` 을 먼저 본다
- [x] 다이오드 간격에 `-0.5` 를 칠 수 있다. 지금은 `-` 를 치는 순간 0 이 된다
- [x] 플레이트 화면의 칸에 이름이 있다. 지금 `Label` 은 입력칸과 이어져 있지 않다
- [x] 엔코더의 높이 칸은 비활성이다

`layout-panel.tsx` 의 이동 거리 두 칸은 넣지 않는다. 적용 버튼을 눌러야 확정하는 다른 동작이다.

## 사이트 폴더로 옮길 때 지킬 것

합치지 않지만 옮기면서 동작을 잃기 쉬운 파일이다.

### keyboard-studio 의 키 모양 폼과 색 계산

- `apps/keyboard-studio/features/keyboard/key-appearance-fields.tsx` 는 폼만 남겨 `src/features/keyboard-studio/keyboard/` 로 옮긴다.
- `apps/keyboard-studio/features/keyboard/cap-colors.ts` 의 `darken` 과 `lighten` 은 같은 함수다. `scaleColor(color, factor)` 하나로 줄인다.

확인할 것:

- [x] `key-shape.tsx` 에서 `darken` 과 `lighten` 을 쓰는 다섯 줄과 import 를 모두 바꾼다. 엔코더 홈의 색이 빠지기 쉽다
- [x] 기본 글자 크기 선택 상자와 Profile 칸에 이름이 있다. 감싼 `label` 을 `Field` 로 바꾸면 연결이 끊기므로 `useId` 로 만든 `id` 와 `htmlFor` 를 넣는다
- [x] 같은 패널의 `apps/keyboard-studio/features/keyboard/key-manufacturing-fields.tsx` 도 `Field` 로 바꿔 모양이 갈리지 않는다

### keyboard-studio 의 3D 뷰어

- `apps/keyboard-studio/features/viewer3d/three-scene.ts`, `apps/keyboard-studio/features/viewer3d/gltf-viewer.tsx`, `apps/keyboard-studio/features/viewer3d/mesh-viewer.tsx` 를 `src/features/keyboard-studio/viewer3d/` 로 옮긴다.
- `GltfViewer` 의 문구는 `loadingLabel` 과 `errorLabel` 로 받는다.

확인할 것:

- [x] 불러오는 중 글자가 화면에 보인다. Sharpening `Spinner` 만 쓰면 글자가 이름으로만 남는다. 기본 이름도 한국어이므로 `label` 을 넘긴다. 하지 않음: 시안에서 `Skeleton` 으로 정했다. 문구는 이름으로 남긴다
- [x] 불러오지 못하면 문구가 나오고 `role='alert'` 가 있다
- [x] 테마를 바꾸면 플레이트의 색이 바뀐다. `next-themes` 의 `resolvedTheme` 을 읽으므로 공통 provider 도 `next-themes` 여야 한다
- [x] 화면을 떠나면 장면, 재질, 텍스처가 해제된다
- [x] 재질과 격자의 색은 금속판과 장면의 색이므로 토큰으로 바꾸지 않는다

### trip 의 지구본

- `apps/trip/shared/ui/three/` 의 파일 열 개를 모두 `src/features/trip/globe/` 로 옮긴다. `trip-globe.tsx`, `trip-globe-lazy.tsx`, `trip-globe-scene.tsx`, `globe-geography.ts`, `globe-interaction.ts`, `globe-math.ts`, `globe-variant.ts`, `css-color.ts`, `use-globe-theme.ts`, `world-atlas.d.ts` 다.
- 밖에서 화면으로 쓰는 진입점은 `trip-globe-lazy.tsx` 다. `apps/trip/widgets/trips/trip-summary.derive.ts` 는 `globe-math.ts` 의 타입을 쓴다.
- `apps/trip/tests/shared/` 의 `css-color.test.ts`, `globe-geography.test.ts`, `globe-interaction.test.ts`, `globe-math.test.ts` 를 `tests/features/trip/globe/` 로 옮긴다.

확인할 것:

- [x] 모션 줄이기가 켜져 있으면 계속 그리지 않고, 화면 밖으로 나가면 멈춘다
- [x] 테마를 바꾸면 선과 점의 색이 바뀐다. 색 토큰은 `html` 요소에서 읽으므로 사이트별 토큰을 안쪽 요소에만 두지 않는다
- [x] 지구본을 불러오는 동안 같은 높이의 `Skeleton` 이 보인다

### three.js 버전과 번들

- keyboard-studio 는 `three` ^0.185.1, trip 은 0.186.0 이다. 0.186.0 으로 맞춘다.

확인할 것:

- [ ] keyboard-studio 의 GLB 와 플레이트가 0.186.0 에서 그려지고 돌리기와 확대가 된다
- [x] 세 뷰어를 모두 `next/dynamic` 의 `ssr: false` 로 불러온다. `three` 가 다른 화면의 번들에 들어가지 않았는지 빌드 결과에서 확인한다

## 합치지 않는 것

- **calendar, badge, trip 의 색 고르는 화면**: 값이 Tailwind 클래스, hex, 의미 토큰으로 다르고 trip 은 이름을 읽고 고르는 선택 상자다. 견본만 함께 쓴다.
- **키캡 색 계산(`cap-colors.ts`)**: keyboard-studio 의 두 파일만 쓴다. calendar 의 색은 hex 가 아니라 클래스 이름이다.
- **키 모양 폼(`key-appearance-fields.tsx`)**: KLE 키 구조와 여러 키를 고른 상태에 묶여 있다.
- **3D 뷰어와 지구본**: keyboard-studio 는 `three` 를 직접 쓰고 바뀐 프레임만 그린다. trip 은 `@react-three/fiber` 로 그린다. 함께 쓸 코드가 없다.
- **토큰을 WebGL 색으로 바꾸는 함수(`css-color.ts`, `use-globe-theme.ts`)**: 쓰는 곳이 trip 의 지구본 하나다.
- **scan-cropper 의 곡선 편집기와 모서리 편집기**: `apps/scan-cropper/src/features/save-panel/curve-editor.tsx` 는 SVG 곡선의 점을, `apps/scan-cropper/src/features/corner-editor/corner-editor.tsx` 는 캔버스의 네 모서리를 옮긴다. 다른 사이트에 같은 역할이 없다.
- **iidx-rank 의 램프 비율 막대**: `apps/iidx-rank/src/features/dashboard-lamp/lamp-distribution.tsx` 와 `apps/iidx-rank/src/features/dashboard-lamp/rank-lamp-list.tsx` 의 막대 조각은 너비가 값이다. 장식용 견본이 아니다.
- **trip 인쇄물의 종류 이름표**: 같은 색 클래스를 쓰지만 글자의 바탕색이다.
- **storage 의 파일 상세 조회**: `apps/storage/entities/drive/download.ts` 는 hub 에서 주소와 이름을 받은 뒤 연다. 받는 부분은 storage 와 관리 화면의 데이터에 묶여 있다.
- **blog 편집기 탭의 오류 점**: `apps/blog/features/editor/editor-panes.client.tsx` 는 글자를 화면에서 숨긴다. `Marker` 는 글자를 항상 보인다.
- **keyboard-studio JSON 편집기의 상태 줄**: `apps/keyboard-studio/widgets/json-editor-panel.tsx` 는 긴 오류를 줄이고 전체를 `title` 로 보인다. `Marker` 의 `label` 은 문자열만 받아 이 모양을 만들 수 없다.
- **badge 의 색 이름 검증**: 그림과 함께 hub 로 넘어간다.
