# scan-cropper 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 72개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

모두 옮긴 코드에서 확인했다. 승인된 [화면 규칙](../ui-spec.md)에 맞추느라 아래 항목은 "바꿀 것" 과 다르게 끝났다.

| 항목 | 새 화면 |
| --- | --- |
| `not-found.tsx`, `brand-mark.tsx`, 머리말의 238, 246행과 `pwa-guide.tsx` 53, 59행 | 공통 `NotFoundNotice`, `SiteHeader`, `BrandLink`, `BarButton`. 앱 그림, 설명 글, 1600px 여백 규칙은 없다 |
| 작은 대문자 이름표(`save-panel.tsx` 385행, `adjustment-slider.tsx` 23행 등) | 막대 제목과 `FieldLabel` 의 12px 글자 |
| `save-panel.tsx` 388행 | `Badge` 가 아니라 `Marker` |
| `save-panel.tsx` 565행 | 4열 격자가 아니라 한 줄 탭 |
| `document-scanner.tsx` 282행 | 세로선 대신 붙은 칸의 테두리 |
| `document-scanner.tsx` 303행 | 어두운 바탕이 아니라 `bg-sidebar` |
| `document-scanner.tsx` 338행 | `Marker` 가 아니라 제목 아래 14px 줄 |
| `document-scanner.tsx` 350행, `pwa-guide.tsx` 143행 | 글자 링크가 아니라 테두리 버튼과 아래 막대의 칸 |

## `apps/scan-cropper/src/app/[locale]/not-found.tsx`

- [x] 5행. 404 표시를 p 와 text-3xs 계열 클래스로 직접 만들었다.
    - 바꿀 것: <Typography variant='eyebrow' className='font-mono text-2xs text-signal'>404</Typography>
- [x] 6행. 404 화면의 제목과 설명을 h1, p 와 글자 클래스로 직접 꾸몄다(6-9). blog 의 not-found-panel.tsx 는 같은 자리에 Typography variant='display' 를 쓴다.
    - 바꿀 것: 제목은 Typography variant='display'(h1 로 그려진다), 설명은 Typography variant='muted' className='max-w-[36ch]'. 제목 굵기는 500 에서 600, 넓은 화면 크기는 text-3xl 로 바뀐다.
- [x] 10행. Link 에 테두리, 배경, 높이를 직접 줘 버튼 모양을 만들었다(10-14).
    - 바꿀 것: @sharpening/core/components/button 의 <Button asChild className='mt-6'><Link href='/'>...</Link></Button>

## `apps/scan-cropper/src/app/globals.css`

- [x] 5행. .range-edge 는 직접 만든 range 입력이다. 쓰는 곳은 adjustment-slider.tsx:26-35 와 save-panel.tsx:497-507 두 곳이다. docs/memory/sharpening-components.md 에 Slider 를 못 쓰는 이유가 없으므로 제약이 아니라 빠진 것이다. iidx-rank 는 이미 Sharpening Slider 를 쓴다(display-settings.tsx:58).
    - 바꿀 것: @sharpening/core/components/slider 의 Slider 로 바꾼다. value={[value]}, onValueChange={([next]) => onChange(next ?? value)}, aria-label 을 준다. 선 두께가 2px 에서 1px 로 바뀌고 채워진 구간이 signal 색으로 보인다. Slider 루트는 touch-none 이라 휴대폰에서 슬라이더가 이어진 보정 패널을 세로로 밀 수 없으므로 className='touch-pan-y' 를 준다(tailwind-merge 가 touch-none 을 지우는 것을 확인했다). 이름, 값, 슬라이더 묶음이 scan-cropper 두 곳과 iidx-rank display-settings.tsx 에 반복되므로 src/features/labeled-slider 로 공통화할 수 있다.
- [x] 9행. outline: none 이 레이어 밖에 있어 @sharpening/css/reset 의 :focus-visible 외곽선(@layer base)을 이긴다. 대신할 초점 표시도 없어 키보드로 옮겨 가면 어느 슬라이더인지 보이지 않는다.
    - 바꿀 것: Slider 로 바꾸고 `LabeledSlider` 에서 손잡이에 1px, 간격 2px 의 ring 색 초점선을 더한다. thumb 의 focus-visible:border-ring 만으로는 부족하다. warm 팔레트에서 ring 과 signal 이 같은 색이라 테두리가 바뀌어도 보이지 않는다. input 을 남겨야 하면 @sharpening/css/components 의 .sp-range 를 쓴다. components.css:392-398 에 초점 링이 있다.
- [x] 12행. thumb 의 10px, 14px, --sp-radius-thumb, --sp-signal 을 webkit(12-18줄)과 moz(20-26줄)에 두 번 적었다. Sharpening 이 같은 모양을 이미 제공한다.
    - 바꿀 것: 두 규칙을 지운다. Slider 의 thumb 이 h-3.5 w-2.5 rounded-[var(--sp-radius-thumb)] bg-signal 로 크기, 모서리, 색이 같다. .sp-range 의 thumb(components.css:374-390)도 같은 값이다.
- [x] 28행. .range-edge:disabled 의 투명도 0.35 를 직접 적었다. save-panel.tsx:504 의 화질 슬라이더가 쓴다.
    - 바꿀 것: Slider 의 disabled 속성을 쓴다. data-[disabled]:opacity-40 이 적용돼 0.35 가 0.40 으로 바뀐다.
- [x] 32행. .wide-flush-left 와 .wide-flush-right 는 1600px 이상에서 헤더의 좌우 여백을 0 으로 만든다. 항상 둘을 함께 쓴다(document-scanner.tsx:238, pwa-guide.tsx:53). 전역 클래스를 둘 이유가 없다.
    - 바꿀 것: min-[100rem]:px-0 으로 바꾼다. min-[1600px]:px-0 은 쓰면 안 된다. Sharpening 의 중단점이 rem 이라 Tailwind 4.3.5 가 px 규칙을 sm:px-4 보다 앞에 놓아 덮이는 것을 컴파일해 확인했다. 두 헤더의 마크업이 같으므로 src/features/scan-cropper 의 헤더 컴포넌트 하나로 합친다. Sharpening 중단점에는 1600px 이 없다(2xl 96rem, 3xl 120rem).

## `apps/scan-cropper/src/features/corner-editor/corner-editor.tsx`

- [x] 432행. outline-none 으로 기본 포커스 선을 끄고 1px, 간격 2px, signal 색 선을 다시 만들었다(432-433). @sharpening/css/reset 의 :focus-visible 이 같은 1px, 간격 2px 선을 --sp-ring 으로 이미 그린다. signal 과 ring 은 warm 팔레트에서만 같고 neutral 에서는 다르다.
    - 바꿀 것: outline-none 과 focus-visible 클래스를 지워 reset 의 포커스 선을 쓴다. reset 을 가져오지 않는 구조가 되면 focus-visible:outline-ring 을 쓴다.

## `apps/scan-cropper/src/features/photo-dropzone/photo-dropzone.tsx`

- [x] 79행. 작은 대문자 표시줄을 클래스로 직접 만들었다.
    - 바꿀 것: <Typography asChild variant='eyebrow' className='flex items-center justify-between'><div>...</div></Typography>
- [x] 84행. 네 모서리 표시, 아이콘, 제목, 설명, 버튼 묶음을 직접 만들었다(84-108). 모서리 표시는 span 4개다(86-89).
    - 바꿀 것: Empty hasReticle 에 icon, title, description, action={Button 과 103-107행 형식 안내}, className='flex-1 min-h-0 bg-transparent'. 앱 CSS 에 @import '@sharpening/css/layout' 을 함께 넣는다.
- [x] 90행. Loader2 에 animate-spin 을 직접 붙였다. 100행도 같다.
    - 바꿀 것: 90행은 <Spinner label={t('dropzone.preparing')} className='size-7 text-signal' />, 100행 버튼 안은 <Spinner aria-hidden='true' className='size-3.5 text-current' />

## `apps/scan-cropper/src/features/save-panel/adjustment-slider.tsx`

- [x] 23행. 이름표를 span 과 tracking-[0.12em] 로 직접 만들었다. save-panel 462, 478, 492, 514, 591, 607, 627, 651, 687 과 selective-panel 51 에도 같은 클래스가 되풀이된다.
    - 바꿀 것: Typography variant='eyebrow'(블록이면 'mb-1'). 입력과 이어지는 607행과 687행만 FieldLabel htmlFor
- [x] 26행. input type=range 를 쓰고 앱 전역 CSS .range-edge(globals.css 5-30)로 모양을 덮었다.
    - 바꿀 것: Slider 에 value={[value]}, onValueChange={([next]) => onChange(next)}, aria-label, className='h-4'. min 이 음수인 조절은 '[&_[data-slot=slider-range]]:hidden' 으로 채움을 숨긴다. .range-edge(globals.css 5-30)는 지운다.

## `apps/scan-cropper/src/features/save-panel/curve-editor.tsx`

- [x] 199행. 곡선 점의 포커스 선에 ring 토큰 대신 signal 색과 2px 두께를 직접 적었다.
    - 바꿀 것: outline-none 과 focus-visible 클래스를 지워 reset 의 포커스 선을 쓰거나 focus-visible:outline-ring 으로 바꾼다.
- [x] 208행. 점 테두리 색을 var(--color-background) 로 적었다. 이 이름은 Sharpening 토큰이 아니라 theme.css 의 @theme inline 이 만든 Tailwind 별칭이다. :root 에서 값이 정해져 하위 요소의 data-theme 이나 data-palette 전환을 따르지 않는다.
    - 바꿀 것: stroke='var(--sp-background)'

## `apps/scan-cropper/src/features/save-panel/curve-panel.tsx`

- [x] 29행. 곡선과 점 색을 #171717, #d94848, #3f9a5d, #4b74d0 으로 적었다(29-32, 119). SVG 라 canvas 예외가 아니다. #171717 은 어두운 테마에서 보이지 않고, 선택된 버튼(bg-foreground) 위의 RGB 점도 지금 거의 보이지 않는다.
    - 바꿀 것: RGB(29행)와 119행의 '#171717' 만 'currentColor' 로 바꾼다. 빨강, 초록, 파랑은 채널을 뜻하는 데이터라 유지한다.
- [x] 65행. 곡선 방식 선택을 button 과 aria-pressed 로 직접 만들었다(65-79).
    - 바꿀 것: shared/ui/segmented-control 의 SegmentedControl 에 options, value={mode}, onChange={onModeChange}, ariaLabel={t('adjust.curve.mode')}
- [x] 83행. 채널 선택 버튼 4개를 직접 만들었다(83-103).
    - 바꿀 것: SegmentedControl 의 label 을 ReactNode 로 넓혀 색 점과 이름을 함께 넘긴다.
- [x] 99행. rounded-full 은 Sharpening 모서리 토큰이 아니다. theme.css 에 full 이 없고 이 앱의 다른 표시 점은 모두 네모다.
    - 바꿀 것: rounded-full 을 빼 <span aria-hidden='true' className='size-1.5' /> 로 둔다.
- [x] 113행. 도움말 문장을 9px 글자와 leading-3 클래스로 직접 꾸몄다. curve-panel 141행, mixer-panel 78행, selective-panel 94행, save-panel 532행과 551행에도 비슷하게 되풀이된다.
    - 바꿀 것: @sharpening/core/components/field 의 FieldDescription(11px, muted). 가운데 정렬인 532행과 551행은 text-center 를 준다.

## `apps/scan-cropper/src/features/save-panel/mixer-panel.tsx`

- [x] 41행. 색 범위 선택 격자를 button 으로 직접 만들었다(41-61).
    - 바꿀 것: ToggleGroup type='single' className='grid h-auto w-full grid-cols-4 gap-px bg-border', ToggleGroupItem className='h-7 border-e-0 bg-background px-1'. onValueChange 의 빈 값은 무시한다.
- [x] 57행. 색 점에 토큰이 아닌 rounded-full 을 썼다.
    - 바꿀 것: rounded-full 을 뺀 네모 점. 색 값은 유지

## `apps/scan-cropper/src/features/save-panel/save-panel.tsx`

- [x] 385행. 패널 제목 h2 를 대문자 표시줄 클래스로 직접 만들었다. 451행 h3 도 같은 클래스다.
    - 바꿀 것: <Typography asChild variant='eyebrow' className='text-2xs text-foreground'><h2>...</h2></Typography>. 451행은 h3 로 같다.
- [x] 388행. 최신, 변경됨 상태 표시를 span 과 점으로 직접 만들었다(388-396).
    - 바꿀 것: isStale 이면 Badge variant='signal', 아니면 Badge variant='outline'
- [x] 411행. 결과가 없을 때의 화면을 직접 만들었다(411-418).
    - 바꿀 것: Empty 에 icon={<ScanLine className='size-5' />}, title, description, action={<Button variant='outline' size='sm' />}, className='absolute inset-0 min-h-0 bg-transparent'
- [x] 423행. Loader2 에 animate-spin 을 직접 붙였다. 525, 537행도 같다.
    - 바꿀 것: 423행은 <Spinner aria-hidden='true' className='size-3.5 text-signal' />, 525행과 537행은 <Spinner label={t('save.calculating')} className='size-3.5 text-current' />
- [x] 431행. 보조 표시줄에 토큰이 아닌 자간 tracking-[0.1em] 를 적었다. 464행은 tracking-[0.08em], photo-dropzone 103행은 tracking-[0.06em] 로 값이 제각각이다. Sharpening 자간 토큰은 0.025em(micro)과 0.16em(eyebrow)이다.
    - 바꿀 것: Typography variant='eyebrow' asChild. 464행은 text-signal 을 함께 준다.
- [x] 497행. JPG 품질을 input type=range 와 .range-edge 로 만들었다(491-507). AdjustmentSlider 와 같은 구조를 다시 적었다.
    - 바꿀 것: Slider 로 바꾼 AdjustmentSlider 에 disabled 를 더해 재사용. value={qualityPercent}, display={`${qualityPercent}%`}, onChange={(value) => setQuality(value / 100)}
- [x] 515행. 예상 용량 수치를 p 와 text-lg 로 직접 꾸몄다. 숫자 폭 고정(tabular-nums)도 없다.
    - 바꿀 것: Typography variant='submetric' className='mt-1 font-mono'. 크기는 18px 에서 20px 로 커진다.
- [x] 520행. 저장 실패 문구를 강조색 text-signal 로 표시해 오류인지 드러나지 않고 role 도 없다.
    - 바꿀 것: <Alert variant='destructive'>{t('errors.saveFailed')}</Alert>
- [x] 555행. 고급 설정을 details 와 summary 로 만들고 기본 표시를 CSS 로 숨겼다(555-562).
    - 바꿀 것: Collapsible, CollapsibleTrigger(className 에 flex w-full items-center justify-between), CollapsibleContent. ChevronDown 은 Trigger 의 바로 아래 자식으로 둔다.
- [x] 565행. role='tablist' 와 button 으로 탭 8개를 직접 만들었다(565-589). 방향키 이동이 없다.
    - 바꿀 것: Tabs value, onValueChange. TabsList className='grid h-auto grid-cols-4 gap-px overflow-hidden border border-border bg-border', TabsTrigger className='h-7 border-r-0 bg-background px-0.5 text-3xs', 탭마다 TabsContent
- [x] 594행. 탭 초기화 버튼을 button 과 클래스로 직접 만들었다(594-601).
    - 바꿀 것: <Button variant='ghost' size='xs' onClick={handleResetTab} disabled={!hasActiveTabAdjustments}><RotateCcw />...</Button>
- [x] 610행. 너비 입력을 input 으로 직접 만들었다(606-624). 위의 이름이 span 이라 입력과 이어지지 않아 접근성 이름이 없다.
    - 바꿀 것: Field, FieldLabel htmlFor, Input id type='number' inputMode='numeric' aria-describedby, FieldDescription id. @gumyo/mobile-input/mobile-input.css 를 가져오고 package.json 에 선언한다.
- [x] 630행. 회전 각도 선택을 button 4개로 직접 만들었다(630-647).
    - 바꿀 것: SegmentedControl options={ROTATIONS.map((degrees) => ({ value: `${degrees}`, label: `${degrees}°` }))}, onChange 에서 ROTATIONS.find 로 숫자를 되찾는다. disabled={!result}, ariaLabel={t('save.rotation')}
- [x] 655행. 좌우, 상하 반전 버튼을 aria-pressed 로 직접 만들었다(655-682).
    - 바꿀 것: Toggle size='sm' pressed={flipX} onPressedChange={setFlipX} disabled={!result} className='w-full'. 상하도 같다.
- [x] 690행. 파일 이름 입력과 확장자 표시를 div, input, span 으로 직접 만들었다(686-702). 입력에 접근성 이름이 없다.
    - 바꿀 것: FieldLabel htmlFor 와 InputGroup 안에 Input id, InputGroupAddon. @gumyo/mobile-input 의 CSS 를 함께 가져온다.

## `apps/scan-cropper/src/features/save-panel/selective-panel.tsx`

- [x] 57행. 색 범위 선택 격자를 button 으로 직접 만들었다(57-77). mixer-panel 과 같은 모양이다.
    - 바꿀 것: mixer-panel 과 함께 쓰는 ToggleGroup 기반 색 범위 선택 컴포넌트. 열 수(4, 3)와 점 테두리 여부를 prop 으로 받는다.
- [x] 73행. 색 점에 토큰이 아닌 rounded-full 을 썼다.
    - 바꿀 것: rounded-full 을 뺀 네모 점. ring-1 ring-border 는 9개 모두에 그대로 둔다.

## `apps/scan-cropper/src/shared/lib/utils.ts`

- [x] 4행. cn 을 직접 만들었다. @sharpening/core/lib/cn 과 코드가 같다. calendar, trender, resume, storage, keyboard-studio, luck, iidx-rank 에도 같은 파일이 있고 blog 만 81곳에서 Sharpening 의 cn 을 쓴다.
    - 바꿀 것: 파일을 지우고 import { cn } from '@sharpening/core/lib/cn'

## `apps/scan-cropper/src/shared/seo/metadata.ts`

- [x] 107행. themeColor '#f4f2ec' 를 직접 적었다. warm 밝은 배경 토큰 oklch(0.961 0.009 84) 은 계산하면 #f5f2eb 로 조금 다르다. app/manifest.ts:16-17 에도 같은 값이 있다.
    - 바꿀 것: 팔레트별 배경색 상수 하나를 공통으로 두고(warm light = #f5f2eb) metadata 와 manifest 가 함께 쓴다. blog/lib/seo/seo.constant.ts:5 의 SITE_THEME_COLOR 와 trip/app/[locale]/layout.tsx:49-52 의 값도 같은 상수로 합친다

## `apps/scan-cropper/src/shared/ui/brand-mark.tsx`

- [x] 19행. 포커스 선을 outline-signal 로 직접 적었다. reset.css:66-69 가 모든 요소에 ring 색 1px 선을 주므로 중복이다. warm 팔레트에서만 ring 과 signal 이 같아, 다른 팔레트 사이트와 합치면 이 링크만 색이 달라진다.
    - 바꿀 것: focus-visible:* 클래스를 지우고 reset 의 포커스 선을 쓴다
- [x] 34행. 토큰이 아닌 행간 leading-[1.15]
    - 바꿀 것: leading-(--sp-leading-2xs)
- [x] 37행. 작은 대문자 라벨(brand.tagline)을 직접 만들었다. 다른 라벨과 달리 굵기 font-medium 도 빠져 있다.
    - 바꿀 것: <Typography asChild variant='eyebrow' className='hidden md:inline'><span>…</span></Typography>

## `apps/scan-cropper/src/shared/ui/github-link.tsx`

- [x] 9행. 아이콘 버튼 모양의 링크를 직접 만들었다. size-7 이고 터치 영역 확대가 없다. SVG 자체는 lucide 에 GitHub 아이콘이 없어 생긴 제약이다.
    - 바꿀 것: <Button asChild variant='ghost' size='icon-sm' className='text-muted-foreground hover:text-foreground'> 안에 a(aria-label, target, rel 유지). 아이콘은 apps/blog/entities/github-icon.ts 의 GithubIcon 을 공통으로 올려 쓴다

## `apps/scan-cropper/src/shared/ui/language-switcher.tsx`

- [x] 18행. button 을 직접 만들었다. 터치 영역 확대와 포커스 표시가 없고 aria-pressed 로 하나만 고르는 상태를 표현한다.
    - 바꿀 것: @sharpening/core/components/dropdown-menu 의 DropdownMenuRadioGroup + DropdownMenuRadioItem, 여는 버튼은 Button variant='ghost' size='icon-sm'. storage/features/header/locale-dropdown.tsx:25-41 이 이미 이 모양이라 공통으로 올린다. 세 언어를 펼쳐 두려면 같은 폴더의 SegmentedControl(ToggleGroup type='single')을 쓰고 항목별 aria-label(LOCALE_NAME)을 받게 한다
- [x] 25행. 토큰이 아닌 자간 tracking-[0.14em]
    - 바꿀 것: tracking-(--sp-tracking-eyebrow)

## `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx`

- [x] 237행. 고정 머리글에 data-sticky-chrome='header' 가 없다(pwa-guide.tsx:52 도 같다). reset.css:75-79 의 스크롤 보정이 이 속성에 걸려 있고 blog, calendar, storage, trender, luck, badge 의 머리글에는 모두 있다. 반투명 배경과 backdrop-blur-md 도 Sharpening 머리글(layout.css:83-97)에 없는 효과다.
    - 바꿀 것: 공통 머리글 컴포넌트에 data-sticky-chrome='header' 를 주고 배경은 불투명한 bg-background 로 둔다
- [x] 238행. 머리글 높이 h-12 가 토큰이 아니고, 전역 CSS 클래스 wide-flush-left/right(app/globals.css:47-55)로 여백을 덮는다. 335행의 calc(100dvh-3rem) 도 이 높이에 묶여 있다.
    - 바꿀 것: h-header-mobile md:h-header 와 min-[100rem]:px-0. 335행은 lg:min-h-[calc(100dvh-var(--sp-dim-header-height))]. src/features/save-panel/save-panel.tsx:382 의 lg:top-12 와 lg:max-h-[calc(100dvh-3rem)] 도 lg:top-header, var(--sp-dim-header-height) 로 함께 바꾼다
- [x] 246행. 세로 구분선을 span 으로 만들었다(282행도 같다)
    - 바꿀 것: <Separator orientation='vertical' className='mx-1 self-center data-[orientation=vertical]:h-4' />, 282행은 mx-0.5
- [x] 248행. Loader2 에 animate-spin 을 붙여 로딩을 직접 그렸다(297행도 같다)
    - 바꿀 것: <Spinner aria-hidden='true' className='size-3 text-current' />, 297행은 size-3.5 text-current
- [x] 263행. 편집 도구 줄의 높이가 lg:h-11 이다. 옆 패널 src/features/save-panel/save-panel.tsx:383 도 같은 값을 따로 적었다. 다른 사이트의 보조 줄은 h-sub-bar 를 쓴다(blog page-bar.tsx:41, trip sub-bar.tsx:11).
    - 바꿀 것: 두 줄을 함께 lg:h-sub-bar 로 바꾼다. 44px 에서 40px 이 되고 안의 h-8 버튼이 들어간다. 44px 를 지키려면 lg:h-header
- [x] 271행. 작은 대문자 라벨을 직접 만들고 토큰이 아닌 자간 tracking-[0.12em] 을 썼다
    - 바꿀 것: <Typography asChild variant='eyebrow'><span>…</span></Typography>
- [x] 303행. 토큰이 아닌 색 bg-[#14110f]
    - 바꿀 것: div 에 data-palette='warm' data-theme='dark' 를 주고 bg-[#14110f] 를 bg-background 로 바꾼다
- [x] 338행. signal 색 점과 라벨을 span 으로 직접 만들었다
    - 바꿀 것: <Marker tone='signal' label={t('hero.badge')} className='text-3xs tracking-(--sp-tracking-eyebrow) text-muted-foreground uppercase' />
- [x] 342행. 제목에 임의 글자 크기 text-[2rem], text-[2.8rem], text-[3.8rem] 와 토큰에 없는 text-5xl, 임의 행간과 자간을 썼다. Sharpening 글자 토큰은 2xl 까지다.
    - 바꿀 것: <Typography variant='display' className='mt-8 max-w-[20ch]'>. 기본 태그가 h1 이라 asChild 는 필요 없다. 지금 크기를 지키려면 Sharpening 에 큰 제목 토큰을 먼저 추가한다
- [x] 349행. 본문 문단 모양 text-sm leading-6 을 직접 적었다. Typography 의 doc 변형과 같다(typography.tsx:16). pwa-guide.tsx:77, seo-content.tsx:32-33 도 같다.
    - 바꿀 것: <Typography variant='doc' className='mt-6 max-w-[48ch] text-muted-foreground'>. 화면은 바뀌지 않는다
- [x] 350행. 텍스트 링크를 직접 꾸미고 토큰이 아닌 자간 tracking-[0.08em] 을 썼다. 포커스 표시가 없다.
    - 바꿀 것: <Button asChild variant='link' size='xs' className='mt-4 h-auto p-0 text-muted-foreground uppercase tracking-(--sp-tracking-micro) hover:text-foreground'> 안에 a. pwa-guide.tsx:143 과 같은 모양이라 함께 바꾼다

## `apps/scan-cropper/src/widgets/pwa-guide/pwa-guide.tsx`

- [x] 53행. document-scanner.tsx:238 과 같은 머리글을 되풀이한다. h-12 와 전역 CSS wide-flush-* 를 쓴다.
    - 바꿀 것: document-scanner.tsx:237-255 와 합쳐 머리글 컴포넌트 하나로 만들고 오른쪽 동작만 children 으로 받는다. 높이는 h-header-mobile md:h-header, 여백은 min-[100rem]:px-0
- [x] 59행. 테두리 버튼 모양의 링크를 직접 만들었다
    - 바꿀 것: <Button asChild variant='outline' size='sm'> 안에 a(aria-label 유지)
- [x] 73행. 작은 대문자 라벨을 직접 만들었다
    - 바꿀 것: <Typography variant='eyebrow'>
- [x] 74행. 임의 글자 크기 text-[2rem], text-[2.8rem] 와 토큰에 없는 text-5xl, 임의 행간과 자간
    - 바꿀 것: <Typography variant='display' className='mt-3 max-w-[18ch]'>. 기본 태그가 h1 이다
- [x] 79행. 채운 버튼 모양의 링크를 직접 만들었다. 모서리 토큰(2px)과 포커스 표시가 없다.
    - 바꿀 것: <Button asChild size='lg'> 안에 a
- [x] 103행. 구역 제목의 작은 대문자 글자를 직접 꾸몄다
    - 바꿀 것: <Typography asChild variant='micro' className='text-foreground'><h2 id='install-title'>…</h2></Typography>. src/features/save-panel/save-panel.tsx:384 아래의 h2 도 같은 클래스라 함께 바꾼다
- [x] 110행. 소제목 모양 text-sm font-medium 을 직접 적었다. 같은 파일 129, 133, 140행의 h2 도 같다.
    - 바꿀 것: <Typography variant='h3' className='mt-2'>. 129, 133, 140행은 asChild 로 h2 를 유지한다. 굵기가 medium 에서 semibold 로 바뀐다
- [x] 143행. 돌아가기 링크를 직접 꾸미고 토큰이 아닌 자간 tracking-[0.08em] 을 썼다. 포커스 표시가 없다.
    - 바꿀 것: <Button asChild variant='link' size='xs' className='mt-4 h-auto p-0 text-muted-foreground uppercase tracking-(--sp-tracking-micro) hover:text-foreground'> 안에 a

## `apps/scan-cropper/src/widgets/seo-content/seo-content.tsx`

- [x] 28행. 작은 대문자 라벨을 직접 만들었다
    - 바꿀 것: <Typography variant='eyebrow'>
- [x] 29행. 제목을 직접 꾸미고 토큰이 아닌 자간 tracking-[-0.035em] 을 썼다
    - 바꿀 것: <Typography asChild variant='display' className='mt-3 max-w-[24ch]'><h2 id='about-title'>…</h2></Typography>
- [x] 36행. 밑줄 링크를 직접 꾸몄다(80행도 같다). 포커스 표시가 없다.
    - 바꿀 것: <Button asChild variant='link' className='h-auto p-0 text-2xs'> 안에 a. 80행도 같다
- [x] 49행. 소제목 h3 의 모양 text-sm font-medium 을 직접 적었다(70, 74행도 같다).
    - 바꿀 것: <Typography variant='h3'>. 기본 태그가 h3 이다. 굵기가 medium 에서 semibold 로 바뀐다
- [x] 60행. 토큰이 아닌 자간 tracking-[0.02em](76행도 같다)
    - 바꿀 것: tracking-(--sp-tracking-micro)
