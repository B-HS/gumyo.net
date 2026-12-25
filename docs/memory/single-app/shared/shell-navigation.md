# 셸과 탐색의 공통화

기준일: 2026-12-25. 문서 틀, 머리글, 바닥글, 사이드바, 제목 막대, 구역, 시트처럼 화면의 틀을 이루는 코드를 합치는 작업 문서다. 파일 이름은 `structure.md` 의 공통 파일 이름표를 그대로 쓴다. 원본 경로는 지금 레포의 `apps/` 기준이다.

코드를 읽고 정리한 것이다. 화면을 띄워 확인하지 않았으므로 스크롤, 붙는 막대, 선 겹침은 구현할 때 눈으로 확인한다.

## 모든 절에 적용하는 것

- 공통 컴포넌트는 번역 함수를 부르지 않는다. 문구는 속성으로 받는다.
- 공통 컴포넌트는 next-intl 의 `Link` 를 가져오지 않는다. 링크는 자식 요소나 `linkComponent` 로 받는다. iidx-rank 와 trip 은 next-intl `Link`, 나머지는 `next/link` 를 넘긴다. `bar-link-group.tsx` 는 `linkComponent` 를 넘기지 않으면 `next/link` 를 쓴다. `site-nav.client.tsx` 와 `site-footer.tsx` 는 `next/link` 를 직접 쓴다.
- 현재 경로는 `src/shared/hooks/use-site-pathname.ts` 로 읽는다. iidx-rank 와 trip 은 같은 처리를 거치는 `src/shared/i18n/navigation.ts` 의 `usePathname` 을 쓴다. next-intl 의 원래 hook 은 언어만 떼고 `/sites/<사이트>` 는 떼지 않는다.
- 아이콘은 `lucide-react` 로 바꾼다. calendar 의 hugeicons 와 storage 의 phosphor 는 옮기면서 없앤다.
- 높이와 폭은 Sharpening 토큰만 쓴다. 숫자를 직접 적지 않는다.

| 자리 | 클래스 | 크기 |
| --- | --- | --- |
| 머리글, 모바일 | `h-header-mobile` | 40px |
| 머리글, `md` 이상 | `h-header` | 44px |
| 제목 막대, 도구 줄, 사이드바 머리와 바닥, 시트 머리 | `h-sub-bar` | 40px |
| 구역 제목 줄, 메뉴 한 줄 | `h-nav-item` | 36px |
| 사이드바 | `w-rail` | 256px |
| 접힌 사이드바 | `w-rail-icon` | 48px |

- 사이드바의 바닥과 화면 아래 막대는 같은 높이로 둔다. 눈으로 보지 않고 브라우저에서 잰다.

## 만드는 순서

`structure.md` 의 단계에 맞춘 것이다. 앞줄이 있어야 뒷줄을 만들 수 있다.

| 단계 | 만드는 것 |
| --- | --- |
| 2단계 | 문서 틀, provider, 테마 단축키, 전역 404 와 오류 화면, 화면 높이 CSS |
| 4단계 | 메뉴 활성 판정, 사이드바 쿠키, 화면 폭 hook, 칸 폭과 터치 영역 상수 |
| 5단계 | `src/shared/ui` 의 막대, 구역, 머리글, 시트, 아이콘 |
| 8단계 | 앱 셸, 사이드바 메뉴, 화면 틀, 머리글 메뉴, 바닥글, 계정 메뉴 |

## 사이트 문서 틀

html 과 body 의 공통 속성을 한 곳에서 정한다. 메타데이터, 글꼴, provider, JSON-LD 는 사이트의 root layout 에 남긴다.

새 파일: `src/shared/ui/site-document.tsx`. 조립은 `src/app/sites/<사이트>/layout.tsx` 이고 언어 경로가 있는 사이트는 그 아래 `[locale]/layout.tsx` 다.

원본 파일:

- `apps/badge/components/layout.tsx`
- `apps/blog/app/layout.tsx`
- `apps/calendar/app/layout.tsx`
- `apps/iidx-rank/src/app/[locale]/layout.tsx`
- `apps/keyboard-studio/app/layout.tsx`
- `apps/luck/ui/layout.tsx`
- `apps/resume/app/layout.tsx`
- `apps/resume/app/[lang]/layout.tsx`
- `apps/scan-cropper/src/app/[locale]/layout.tsx`
- `apps/storage/app/layout.tsx`
- `apps/trender/app/layout.tsx`
- `apps/trip/app/[locale]/layout.tsx`

모양:

```ts
type SiteDocument = FC<PropsWithChildren<{ lang: string; palette?: 'neutral' | 'warm'; fixedTheme?: 'light'; className?: string; bodyClassName?: string }>>
```

badge, gumyo, luck 의 값은 시안 전의 것이다. badge 의 언어는 지금 화면처럼 `en` 으로 두었다.

안에서 정하는 것은 `data-scroll-behavior='smooth'`, `data-radius='micro'`, `suppressHydrationWarning` 이다. `palette` 의 기본값은 `neutral` 이다.

사이트에서 받는 것:

- `lang`: resume 은 `LANGUAGE_CONFIG` 의 `htmlLang`, 언어 경로가 있는 사이트는 경로의 언어, badge 와 keyboard-studio 는 `en`, 나머지는 `ko` 다.
- `palette`: scan-cropper 만 `warm` 이다.
- `fixedTheme`: resume 과 scan-cropper 만 `light` 다.
- `className`: 글꼴 변수. resume 은 Noto Sans KR, 나머지는 `src/shared/ui/fonts.ts` 의 고정폭 글꼴이다.
- `bodyClassName`: 아래 표의 값이다. 없는 사이트는 비워 둔다.

| 사이트 | body 클래스 |
| --- | --- |
| blog | `flex min-h-dvh flex-col bg-background text-foreground antialiased` |
| badge, luck, trender, trip | `flex min-h-dvh flex-col` |
| calendar | `tabular-nums` |
| gumyo | iidx-rank 와 같은 배치 |
| iidx-rank | `min-h-dvh bg-background md:h-dvh md:overflow-hidden font-sans text-foreground antialiased` |
| resume | `max-w-3xl mx-auto min-h-dvh w-full antialiased` |
| scan-cropper | `min-h-dvh` |

확인할 동작:

- [x] scan-cropper 는 `warm` 과 밝은 테마, resume 은 밝은 테마로 고정돼 있다
- [x] 테마를 켜는 사이트에서 hydration 경고가 나오지 않는다
- [ ] storage 에서 언어를 바꾸면 html 의 `lang` 도 바뀐다
- [ ] calendar 의 숫자가 고정폭으로 나온다
- [ ] iidx-rank 는 `md` 이상에서 창이 아니라 화면 안쪽이 스크롤된다
- [x] resume 의 `metadataBase`, `robots`, `referrer`, `formatDetection` 이 새 root layout 에 있다. 지금은 `apps/resume/app/layout.tsx` 에 따로 있다
- [ ] trip 의 `themeColor`, trip 과 keyboard-studio 의 JSON-LD, scan-cropper 의 `PwaRegistration` 이 남아 있다
- [ ] blog 의 GTM 과 GA 태그가 body 안에 있다. 지금은 body 밖에 있는데 이 컴포넌트는 자식을 body 안에만 넣는다
- [ ] GTM 과 GA 를 켜는 조건이 `VERCEL` 이 아니라 `BLOG_ANALYTICS_ENABLED` 이고, 운영의 blog 에서만 켜진다
- [ ] Vercel Analytics 와 Speed Insights 가 어느 사이트에도 없다

## 전역 404 와 오류 화면

Next 는 `global-not-found` 와 `global-error` 를 `src/app` 최상위에서만 찾고 앱에 하나씩만 둔다. 지금 iidx-rank 와 blog 에 있는 파일을 사이트 폴더로 옮기면 동작하지 않는다. 사이트의 없는 주소는 사이트가 직접 그린다.

새 파일:

- `src/app/global-not-found.tsx`
- `src/app/global-error.tsx`
- `src/app/global-fallback.css`
- `src/app/sites/<사이트>/[...rest]/page.tsx`. 언어 경로가 있으면 `[locale]/[...rest]/page.tsx` 다. `notFound()` 만 부른다.
- `src/app/sites/<사이트>/not-found.tsx`. 언어 경로가 있으면 `[locale]/not-found.tsx` 다.

원본 파일:

- `apps/iidx-rank/src/app/global-not-found.tsx`
- `apps/iidx-rank/src/features/not-found-notice/not-found-notice.tsx`
- `apps/iidx-rank/src/features/page-notice/page-notice.tsx`
- `apps/iidx-rank/src/app/[locale]/not-found.tsx`
- `apps/blog/app/global-error.tsx`
- `apps/blog/app/not-found.tsx`
- `apps/scan-cropper/src/app/[locale]/not-found.tsx`
- `apps/storage/app/not-found.tsx`
- `apps/trip/app/[locale]/not-found.tsx`

모양:

```ts
type GlobalNotFound = FC
type GlobalError = FC<{ error: unknown; retry: () => void }>
type SiteRestPage = () => never
```

사이트에서 받는 것은 없다. 두 전역 화면은 사이트를 알 수 없으므로 사이트 이름, 문구, 테마 저장 키를 넣지 않는다. 사이트의 404 화면은 `src/shared/ui/page-notice.tsx` 에 문구와 버튼을 넘겨 만든다.

- `not-found.tsx` 를 새로 만들 사이트: badge, calendar, gumyo, keyboard-studio, luck, resume, trender.
- `next.config` 에 `experimental.globalNotFound` 가 필요하다. 지금은 iidx-rank 에만 있다.
- 사이트의 `globals.css` 를 가져오지 않는다. 가져오면 그 사이트의 전역 규칙이 다른 사이트에 섞인다. 두 파일은 `src/app/global-fallback.css` 만 가져온다. 이 파일은 Sharpening 의 토큰과 reset, 두 화면이 쓰는 색만 담는다. 모든 화면이 이 CSS 를 미리 받으므로 `base.css` 를 넣지 않는다. 넣으면 157KB, 빼면 37KB 다(압축 전).
- root layout 이 부른 `notFound()` 를 위해 `src/app/not-found.tsx` 를 둔다. 없으면 Next 의 기본 404 가 나온다. 내용은 `global-not-found.tsx` 를 다시 내보내는 한 줄이다.
- `not-found-notice.tsx` 는 브라우저에서 주소를 보고 언어를 고르던 컴포넌트다. 사이트의 `[locale]/not-found.tsx` 가 언어를 알게 되므로 지운다.

확인할 동작:

- [x] iidx-rank 의 없는 주소가 한국어, 일본어, 영어 주소에서 각 언어로 나오고 기본 테마가 어둡다
- [ ] 언어 경로가 없는 잘못된 주소는 기본 언어로 나온다
- [ ] trip 의 없는 주소에 지구본과 버튼 두 개가 나온다
- [x] 없는 주소의 응답 상태가 404 이고 `noindex` 가 있다
- [ ] root layout 이 실패하면 다시 시도 버튼이 나온다
- [ ] 전역 오류 화면의 홈 링크는 클라이언트 이동이 아니라 전체 새로고침이다. blog 의 `isHardHomeNavigation` 과 같은 동작이다
- [x] 두 전역 화면이 밝은 테마로 고정된 resume 과 scan-cropper 에서도 읽힌다
- [x] 두 전역 화면의 CSS 가 다른 화면에 섞이지 않는다

## 화면 도구 provider

테마, 조회, 툴팁, 알림, 테마 단축키를 한 파일에서 조립한다.

새 파일:

- `src/shared/providers/site-providers.client.tsx`
- `src/shared/providers/theme-hotkey.client.tsx`

원본 파일:

- `apps/blog/lib/providers/app-providers.client.tsx`
- `apps/calendar/app/layout.tsx`
- `apps/calendar/shared/ui/theme-provider.tsx`
- `apps/iidx-rank/src/shared/providers/app-providers.tsx`
- `apps/iidx-rank/src/shared/providers/app-toaster.tsx`
- `apps/keyboard-studio/app/layout.tsx`
- `apps/keyboard-studio/lib/providers/theme-provider.tsx`
- `apps/storage/shared/provider/app-ui-provider.tsx`
- `apps/storage/shared/provider/theme-provider.tsx`
- `apps/trender/app/layout.tsx`
- `apps/trender/lib/providers/theme-provider.tsx`
- `apps/trip/app/[locale]/layout.tsx`
- `apps/trip/shared/ui/theme-provider.tsx`

모양:

```ts
type SiteTheme = { storageKey: string; defaultTheme: 'system' | 'light' | 'dark'; hasHotkey?: boolean }
type SiteProviders = FC<PropsWithChildren<{ theme: SiteTheme | null; hasQuery?: boolean; hasTooltip?: boolean; toaster?: ToasterProps }>>
type ThemeHotkey = FC
```

- next-themes 의 `attribute` 는 `['class', 'data-theme']`, `disableTransitionOnChange` 는 켠 상태로 고정한다. `enableSystem` 은 `defaultTheme` 이 `system` 일 때만 켠다.
- 툴팁의 지연은 200ms 하나로 둔다. iidx-rank 와 trip 은 기본값을 쓰고 있어 지금보다 빨리 뜬다. keyboard-studio 와 trender 는 툴팁 provider 가 새로 생긴다.
- storage 의 언어 provider, iidx-rank 의 `IdentityTransitionProvider` 와 `SocialProvidersProvider`, trip 의 `MotionProvider` 는 사이트 layout 에서 `SiteProviders` 안쪽에 둔다.

사이트에서 받는 것:

| 사이트 | 테마 저장 키 | 기본값 | 단축키 | 알림 위치 | 조회 | 툴팁 |
| --- | --- | --- | --- | --- | --- | --- |
| badge | `theme` | system | 없음 | 시안에서 정한다 | 시안에서 정한다 | 시안에서 정한다 |
| blog | `theme` | system | 없음 | 위 가운데 | 있음 | 있음 |
| calendar | `theme` | system | 있음 | 오른쪽 아래 | 있음 | 있음 |
| gumyo | `theme` | system | 없음 | 시안에서 정한다 | 있음 | 있음 |
| iidx-rank | `iidx-rank-theme` | dark | 없음 | 오른쪽 아래 | 있음 | 있음 |
| keyboard-studio | `theme` | system | 없음 | 오른쪽 아래 | 없음 | 있음 |
| luck | `theme` | system | 없음 | 시안에서 정한다 | 시안에서 정한다 | 시안에서 정한다 |
| resume | 테마 없음 | 없음 | 없음 | 위 가운데 | 있음 | 없음 |
| scan-cropper | 테마 없음 | 없음 | 없음 | 위 가운데 | 없음 | 없음 |
| storage | `theme` | system | 없음 | 오른쪽 아래 | 있음 | 있음 |
| trender | `theme` | system | 없음 | 위 가운데 | 있음 | 있음 |
| trip | `theme` | system | 있음 | 오른쪽 아래 | 있음 | 있음 |

확인할 동작:

- [ ] iidx-rank 에서 전에 고른 테마가 유지되고, 처음 온 사람에게는 어두운 테마가 나온다
- [x] iidx-rank 는 OS 의 테마 설정을 따르지 않는다
- [ ] badge 와 luck 에서 전에 고른 테마가 유지된다. 지금 스크립트도 `theme` 키에 `dark` 와 `light` 를 저장한다
- [ ] calendar 와 trip 에서 `d` 를 누르면 테마가 바뀐다
- [ ] 입력창, 여러 줄 입력창, 선택 상자, 편집기 안에서는 `d` 가 글자로 들어간다
- [ ] 조합키를 함께 누르거나, 누른 채 반복되거나, 다른 코드가 이미 처리한 키는 무시한다
- [ ] blog 의 알림이 머리글 아래에 뜬다. 여백은 머리글 높이에 0.5rem 을 더한 값이고 모바일은 따로 준다
- [ ] storage 의 알림이 아래 쪽 이동 막대를 가리지 않는다. 여백은 `--sp-dim-sub-bar-height` 에 16px 을 더한 값이다
- [ ] iidx-rank 알림 영역의 이름이 언어마다 번역돼 있다
- [ ] resume 의 성공과 실패 알림이 색으로 구분된다. 지금은 sonner 의 `richColors` 를 쓴다
- [ ] trip 의 `MotionProvider` 가 남아 있어 OS 의 모션 줄이기 설정과 관계없이 전환이 움직인다

## 스크롤 표시와 맨 위로

직접 만든 스크롤 막대와 맨 위로 버튼을 Sharpening 의 `VirtualScroll` 과 `GoToTop` 으로 바꾼다. 창 스크롤용 묶음만 공통 파일로 만든다.

새 파일: `src/shared/ui/page-scroll-tools.tsx`. 화면 안쪽 스크롤은 `@sharpening/core/components/virtual-scroll` 을 바로 쓴다.

원본 파일:

- `apps/blog/lib/providers/app-providers.client.tsx`
- `apps/iidx-rank/src/shared/hooks/use-scroll-thumb.ts`
- `apps/iidx-rank/src/shared/lib/scroll-thumb.ts`
- `apps/iidx-rank/src/shared/ui/scroll-container.tsx`
- `apps/iidx-rank/src/shared/ui/scroll-indicator.tsx`
- `apps/resume/features/theme/virtual-scroll.tsx`
- `apps/resume/widgets/layout/go-to-top.tsx`
- `apps/storage/shared/provider/app-ui-provider.tsx`
- `apps/trender/app/layout.tsx`

모양:

```ts
type PageScrollTools = FC<{ hasGoToTop?: boolean; goToTopLabel?: string; goToTopClassName?: string }>
```

사이트에서 받는 것:

- blog, trender: 기본값을 쓴다.
- storage: 맨 위로 버튼의 이름. 브라우저에서 고른 언어를 따라야 하므로 `src/widgets/storage/app-shell/page-scroll-tools.client.tsx` 가 번역을 읽어 넘긴다. 서버 layout 에서 문자열로 넘기면 언어를 바꿔도 그대로 남는다.
- iidx-rank: `hasGoToTop={false}`. 셸 안에 두고 모바일 창 스크롤의 표시만 쓴다.
- resume: 버튼 이름과 `right-9 bottom-9` 위치.

iidx-rank 의 `ScrollContainer` 는 아래처럼 바꾼다.

| 쓰는 곳 | 바꾼 모양 |
| --- | --- |
| 화면 틀 일곱 곳 | `page-frame.tsx` 가 맡는다 |
| 체커 목록과 로딩 화면 | `VirtualScroll` 에 `max-md:overflow-visible` 을 준다 |
| 체커의 대화상자 두 곳 | `VirtualScroll` 에 `min-h-0 flex-1` 만 준다 |

함께 지울 것은 `apps/iidx-rank/src/shared/lib/__tests__/scroll-thumb.test.ts`, `SCROLL_INDICATOR_*` 상수, `--z-scroll-indicator` 다.

확인할 동작:

- [ ] iidx-rank 는 모바일에서 창이 스크롤되고 스크롤 표시가 보인다. 기본 스크롤 막대는 CSS 로 숨겨져 있다
- [ ] iidx-rank 체커의 등급 머리줄이 모바일에서 제목 막대 바로 아래에 붙는다. `VirtualScroll` 은 늘 `overflow-y-auto` 를 주므로 풀지 않으면 붙는 기준이 바뀐다
- [ ] 목록에 항목이 늘거나 두 번째 이후 자식의 높이가 변하면 막대 길이가 따라 바뀐다. `VirtualScroll` 은 첫 자식만 관찰하므로 여러 자식은 `div` 하나로 감싼다
- [ ] iidx-rank 의 `md` 이상 화면에서 가로로 넘치는 내용이 잘리지 않는다. 세로 방향 `VirtualScroll` 은 가로 넘침을 숨기므로 필요한 곳에는 `viewportClassName` 으로 `md:overflow-auto` 를 준다. `orientation='both'` 는 마우스로 끌어 스크롤하는 동작과 손 모양 커서까지 켜므로 쓰지 않는다
- [ ] resume 의 언어 전환과 맨 위로 버튼이 겹치지 않는다. 언어 전환을 버튼 높이와 간격만큼 위에 둔다
- [ ] resume 인쇄 결과에 스크롤 막대, 언어 전환, 맨 위로 버튼이 없다
- [ ] resume 에서 스크롤 막대가 보인다. 토큰만 가져오는 사이트라 `sp-virtual-track` 의 CSS 와 `@source` 를 따로 넣어야 한다
- [ ] resume 은 머리글이 없는데 창 스크롤 막대는 머리글 높이만큼 아래에서 시작한다. 그대로 둘지 화면을 보고 정한다
- [ ] blog 와 storage 의 문서 끝에서 맨 위로 버튼이 내용을 가리지 않는다. `GoToTopRail` 은 지금처럼 각 화면에 둔다

## 화면 폭 hook

앱 셸, 상세 패널, 편집기가 기대는 hook 이다.

새 파일: `src/shared/hooks/use-media-query.ts`, 질의 상수는 `src/shared/constants/media-query.ts`

원본 파일:

- `apps/blog/features/editor/use-media-query.ts`
- `apps/calendar/shared/hooks/use-media-query.ts`
- `apps/iidx-rank/src/shared/hooks/use-mobile.ts`
- `apps/storage/shared/hook/use-media-query.ts`
- `apps/trender/lib/hooks/use-mobile.ts`
- `apps/trip/shared/hooks/use-mobile.ts`

모양:

```ts
type UseMediaQuery = (query: string) => boolean
type UseIsMobile = () => boolean
```

모바일의 기준은 `(max-width: 767px)` 하나다. calendar 의 `(min-width: 48rem)` 과 storage 의 `(max-width: 1023px)` 는 질의 상수로 옮겨 인자로 넘긴다. trender 의 파일은 쓰는 곳이 없어 옮기지 않는다.

확인할 동작:

- [ ] 서버와 첫 화면에서는 `false` 를 돌려준다. 모바일에서 데스크톱 모양이 잠깐 보이지 않게 CSS 로도 숨긴다
- [x] 폭이 정확히 768px 일 때 CSS 의 `md` 와 hook 의 판정이 같다
- [x] `apps/storage/tests/shared/hook/use-media-query.test.ts` 가 옮겨져 통과한다

## 사이트 머리글

위에 붙는 머리글의 틀만 합친다. 메뉴와 버튼은 사이트가 넣는다.

새 파일: `src/shared/ui/site-header.tsx`. 조립은 `src/widgets/<사이트>/site-header/` 에 둔다.

원본 파일:

- `apps/badge/components/icon-generator.tsx`
- `apps/blog/widgets/site-header/site-header.tsx`
- `apps/calendar/features/calendar/calendar-header.tsx`
- `apps/calendar/widgets/about/about-widget.tsx`
- `apps/calendar/widgets/home/home-widget.tsx`
- `apps/keyboard-studio/widgets/studio-header.tsx`
- `apps/luck/ui/layout.tsx`
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx`
- `apps/scan-cropper/src/widgets/pwa-guide/pwa-guide.tsx`
- `apps/storage/widgets/header/app-header.tsx`
- `apps/trender/widgets/layout/header.tsx`
- `apps/trip/features/app-shell/public-header.tsx`

모양:

```ts
type SiteHeader = FC<{ brand: ReactNode; children?: ReactNode; end?: ReactNode; className?: string; contentClassName?: string }>
```

왼쪽은 `brand` 와 `children` 이 들어가는 가로 스크롤 영역이고 오른쪽 `end` 는 고정이다. 기본값은 `sticky top-0 z-30`, `border-b`, `bg-sidebar`, `data-sticky-chrome='header'` 다. blog 의 `data-slot` 이름 네 개(`site-header`, `site-header-scroll`, `site-header-brand`, `site-header-actions`)를 유지한다. 이 컴포넌트는 `nav` 를 만들지 않는다. 이름이 있는 `nav` 는 사이트가 `children` 이나 `end` 안에 넣는다.

사이트에서 받는 것:

- `className`: keyboard-studio, scan-cropper, trender, trip 은 `bg-background` 다.
- `contentClassName`: trip 은 `mx-auto max-w-7xl`, scan-cropper 는 1600px 폭과 `wide-flush-left wide-flush-right` 다.
- `brand`: blog, storage, calendar 의 달력 화면은 `md` 이상에서 사이드바 폭에 맞춘다. keyboard-studio 와 badge 는 `h1` 이다. calendar 는 모바일의 메뉴 열기 버튼을 브랜드 앞에 함께 넣는다.
- `children`: calendar 의 월 제목, blog 와 trender 의 메뉴, luck 의 구역 링크.
- `end`: 테마, 언어, 계정, 글쓰기, 달 이동, 프리셋과 가져오기와 내보내기.

확인할 동작:

- [ ] trip 공개 머리글에 번역된 이름의 주 메뉴가 있다
- [ ] calendar 의 달 이동 버튼 묶음이 이름 있는 toolbar 다
- [ ] calendar 에서 달을 옮기면 화면 읽기 프로그램이 새 월 제목을 읽는다. 제목은 `h1` 이고 `aria-live='polite'` 다
- [ ] trender 와 keyboard-studio 는 지금 오른쪽 버튼까지 함께 가로로 스크롤된다. 오른쪽이 고정된 뒤에도 320px 폭에서 브랜드와 메뉴를 쓸 수 있다
- [ ] keyboard-studio 의 프리셋 선택 상자가 640px 미만에서 좁아지고 버튼은 아이콘만 남는다. 이름은 화면 읽기 프로그램에 남는다
- [ ] scan-cropper 에서 작업 중에 브랜드를 누르면 이동하기 전에 묻는다
- [ ] trip 머리글의 쌓임 순서가 `z-50` 에서 `z-30` 으로 바뀐 뒤에도 머리글이 본문의 붙는 막대(`z-20`) 위에 있다
- [ ] scan-cropper 의 머리글 높이가 바뀌므로 `apps/scan-cropper/src/features/save-panel/save-panel.tsx` 의 `lg:top-12` 를 `lg:top-header` 로 바꿨다

## 머리글과 제목 막대의 불러오는 중 화면

새 컴포넌트를 만들지 않는다. 각 사이트의 로딩 화면이 `site-header.tsx` 와 `page-bar.tsx` 에 `Skeleton` 을 넣어 그린다. 따로 그린 높이와 칸 폭이 남으면 불러온 뒤 화면이 움직인다.

원본 파일:

- `apps/calendar/features/calendar/calendar-loading.tsx`
- `apps/keyboard-studio/app/page.tsx`
- `apps/storage/features/mypage/mypage-loading.tsx`

확인할 동작:

- [ ] 세 화면에서 불러오기 전과 뒤의 머리글 높이, 배경, 칸 폭이 같다
- [ ] calendar 의 로딩 화면은 모바일에서 메뉴 버튼 자리, `md` 이상에서 브랜드 자리가 보인다

## 브랜드 표시 칸

사이트 이름 옆의 사각 칸만 합친다. 이름, 강조 글자, 한 줄 설명은 사이트의 머리글 조립에 남긴다.

새 파일: `src/shared/ui/brand-mark.tsx`

원본 파일:

- `apps/scan-cropper/src/shared/ui/brand-mark.tsx`
- `apps/storage/shared/ui/brand-mark.tsx`

모양:

```ts
type BrandMark = FC<PropsWithChildren<{ className?: string }>>
```

전경색 배경, 배경색 글자, `aria-hidden` 을 안에서 정한다.

사이트에서 받는 것:

- storage: 글자 `B` 와 `size-5`. 머리글과 로그인 옆면(`apps/storage/features/auth/auth-sidebar.tsx`) 두 곳에서 쓴다.
- scan-cropper: SVG 와 `size-6 rounded-sm`.

확인할 동작:

- [ ] scan-cropper 의 브랜드 링크에 번역된 이름(`aria-label`)이 있다
- [ ] scan-cropper 의 한 줄 설명은 `md` 이상에서만 보인다
- [ ] 브랜드 링크의 누르기 처리(작업 중 이동 확인)가 감싸는 링크에 남아 있다

## 메뉴 활성 판정

사이드바와 머리글이 같은 함수로 현재 메뉴를 정한다.

새 파일: `src/shared/lib/nav-active.ts`

원본 파일:

- `apps/trip/features/app-shell/nav-active.ts`
- `apps/iidx-rank/src/widgets/app-shell/shell-nav-menu.tsx`
- `apps/blog/features/site-header/site-nav.client.tsx`
- `apps/trender/widgets/layout/header.tsx`

모양:

```ts
type NavActiveTarget = { href: string; shouldMatchPrefix?: boolean }
type ResolveNavCurrent = (pathname: string, item: NavActiveTarget) => 'page' | 'true' | undefined
type IsNavItemActive = (pathname: string, item: NavActiveTarget) => boolean
type IsNavParentActive = (pathname: string, item: NavActiveTarget & { children?: readonly NavActiveTarget[] }, isCollapsed: boolean) => boolean
type HasNavChildren = (item: { children?: readonly NavActiveTarget[] }) => boolean
```

경로가 같으면 `page`, `shouldMatchPrefix` 항목의 하위 경로면 `true` 다. `isNavItemActive` 는 `resolveNavCurrent` 의 결과가 있는지만 본다. `/` 은 정확히 같을 때만 활성이다.

사이트에서 받는 것: `shouldMatchPrefix`. iidx-rank 는 지금 모든 항목이 하위 경로까지 활성이므로 홈을 뺀 항목에 적는다. blog 와 trender 의 머리글 메뉴도 하위 경로까지 본다.

확인할 동작:

- [x] trip 의 `apps/trip/tests/features/app-shell/nav-active.test.ts` 에 있는 세 묶음이 모두 옮겨져 통과한다
- [x] `/boardsx` 같은 주소가 `/boards` 메뉴를 켜지 않는다
- [x] 하위 메뉴가 활성이면 펼친 상태에서 부모는 활성이 아니다
- [x] 접힌 상태에서는 하위 경로에 있어도 부모가 활성이다
- [ ] trip 의 `/trips/new` 에서 `/trips` 메뉴가 함께 켜지지 않는다

## 막대 안의 링크와 링크 묶음

주소로 고르는 탭과 거르기 링크를 합친다.

새 파일:

- `src/shared/ui/bar-link.tsx`
- `src/shared/ui/bar-link-group.tsx`

원본 파일:

- `apps/trender/features/common/bar-link.tsx`
- `apps/trender/features/article/article-filter-bar.tsx`
- `apps/trender/features/report/report-filter-bar.tsx`
- `apps/trip/features/profile/profile-tabs.tsx`
- `apps/trip/widgets/community/explore-list.tsx`

모양:

```ts
type BarLink = FC<{ isActive: boolean; className?: string; children: ReactElement }>
type BarLinkGroup = FC<{ label: string; items: readonly { value: string; label: string; href: string }[]; value?: string; linkComponent?: ElementType; className?: string; itemClassName?: string }>
```

- `BarLink` 는 Sharpening `Button` 의 `asChild`, `ghost`, `bar` 로 만들고 링크를 자식으로 받는다. 활성이면 `aria-current='page'` 를 준다. 자식 링크에 `aria-current` 가 이미 있으면 자식의 값이 남는다.
- 활성 모양은 카드 배경과 아래 1px 전경색 선이다. `src/shared/ui/cell-button.tsx` 의 활성 모양과 같은 값을 쓴다. `CellButton` 은 `aria-[current=page]` 만 보므로 `BarLink` 는 `aria-[current]` 로 받아 `true` 에도 모양이 나오게 한다.
- `BarLinkGroup` 은 이름 있는 `nav` 와 `BarLink` 묶음이다. 거르기, 정렬, 탭에만 쓰고 항상 스크롤을 유지한다(`scroll={false}`). 다른 화면으로 가는 메뉴는 `site-nav.client.tsx` 가 그린다.
- `bar-link-group.tsx` 에는 `'use client'` 를 붙이지 않는다. 붙이면 서버 컴포넌트가 `linkComponent` 로 함수를 넘길 때 실행 오류가 난다.

사이트에서 받는 것:

- `value`: trender 홈은 고른 언어가 없으므로 비워 둔다.
- `linkComponent`: 기본값은 `next/link` 다. trip 의 두 곳은 `?sort=` 같은 상대 주소라 기본값으로도 언어가 유지된다. 주소가 `/` 로 시작하면 `src/shared/i18n/navigation.ts` 의 `Link` 를 넘긴다.
- `className` 과 `itemClassName`: trip 은 묶음의 `gap-px bg-seam` 이 선을 그린다. 묶음에 이 클래스를 주고, 칸에는 `border-e-0 bg-background` 를 준다. `BarLink` 는 배경이 투명해 그대로 두면 칸이 선 색으로 보인다.

확인할 동작:

- [ ] trender 의 거르기와 trip 의 정렬, 프로필 탭을 눌러도 스크롤 위치가 유지된다
- [ ] trender 홈의 언어 링크가 `/article?...` 로 이동한다. `?lang=` 만 쓰면 홈에 머문다
- [ ] trender 에서 언어를 바꾸면 고른 소스가 지워지고 검색어와 기간은 남는다
- [ ] 각 묶음에 이름이 있다: 언어, 주기, 정렬, 프로필 탭
- [ ] `apps/trip/tests/features/profile/profile-tabs.test.tsx` 와 `apps/trip/tests/widgets/community/explore-list.test.tsx` 의 `aria-current` 확인이 통과한다

## 머리글 메뉴

새 파일: `src/features/site-header/site-nav.client.tsx`

원본 파일:

- `apps/blog/features/site-header/site-nav.client.tsx`
- `apps/trender/widgets/layout/header.tsx`

모양:

```ts
type SiteNav = FC<{ label: string; items: readonly { href: string; label: string }[]; itemClassName?: string }>
```

경로는 `use-site-pathname.ts`, 판정은 `resolveNavCurrent`, 칸은 `BarLink` 를 쓴다. 메뉴 항목 배열은 사이트의 머리글 조립에 둔다.

사이트에서 받는 것:

- `label`: blog 는 사이트 메뉴, trender 는 주 메뉴다.
- `itemClassName`: blog 의 반전 모양과 `SITE_TRACK.NAV_CELL` 폭. 활성 배경, 글자색, hover 색과 함께 `aria-[current]:shadow-none` 까지 덮어야 지금 모양이 된다.

확인할 동작:

- [ ] blog 의 `/article` 에서는 `aria-current` 가 `page`, `/article/1` 에서는 `true` 다
- [ ] blog 메뉴의 활성 칸이 반전 배경이고 아래 선이 겹쳐 보이지 않는다
- [ ] 메뉴로 다른 화면에 가면 스크롤이 맨 위로 간다

## 바닥글

저작권 줄이 기본이고, 구역을 넘기면 blog 의 링크 격자를 위에 그린다.

새 파일: `src/features/site-footer/site-footer.tsx`. 주소 표기는 `src/shared/lib/format-link-host.ts` 를 쓴다.

원본 파일:

- `apps/blog/widgets/site-footer/site-footer.tsx`
- `apps/blog/lib/format/link-host.ts`
- `apps/calendar/widgets/about/about-widget.tsx`
- `apps/calendar/widgets/home/home-widget.tsx`
- `apps/storage/features/landing/landing-footer.tsx`
- `apps/trip/features/app-shell/public-footer.tsx`

모양:

```ts
type SiteFooterSection = { id: string; title: string; eyebrow?: string; links: readonly LinkGroupItem[]; gridClassName?: string; hostClassName?: string }
type SiteFooter = FC<{ copyright: ReactNode; tagline?: ReactNode; links?: readonly LinkGroupItem[]; navLabel?: string; sections?: readonly SiteFooterSection[]; className?: string }>
```

`LinkGroupItem` 은 `@sharpening/core/components/link-group` 의 타입이다. 내부 주소는 `next/link`, `isExternal` 인 주소는 새 탭의 `a` 로 그린다.

사이트에서 받는 것:

- blog: `sections` 두 개. `src/widgets/blog/site-footer/site-footer.tsx` 가 `getSiteSettings` 로 만들고 묶음마다 열 수와 주소를 보이는 폭을 함께 넘긴다.
- calendar, storage: `copyright` 만 넘긴다.
- trip: `tagline`, 개발자 화면 링크 하나, `navLabel`. 링크 주소에는 next-intl 의 `getPathname` 으로 언어를 붙여 넘긴다.
- `copyright`: 연도는 서버에서 서울 시간으로 계산해 넘긴다. calendar 의 두 화면은 클라이언트 컴포넌트라 안에서 계산하면 해가 바뀔 때 서버와 브라우저의 값이 달라질 수 있다. storage 의 문구 세 개와 calendar 의 두 곳에 적힌 고정 연도를 없앤다.

확인할 동작:

- [ ] blog 의 소개 묶음은 `lg` 부터, 도구 묶음은 `xl` 부터 주소가 보인다
- [ ] blog 의 도구 묶음 열 수가 폭마다 지금과 같다: `sm` 2, `md` 1, `lg` 2, `2xl` 3, `3xl` 4, `4xl` 5
- [ ] 링크가 하나도 없는 묶음은 그리지 않고, 묶음이 하나면 한 열이 된다
- [ ] blog 의 메일 링크는 새 탭으로 열리지 않는다
- [ ] trip 의 개발자 링크가 전체 새로고침 없이 이동하고, 묶음에 이름이 있다
- [ ] 바닥글이 `main` 밖에 있다. storage 는 지금 `main` 안에 있다
- [ ] `apps/trip/tests/features/app-shell/public-frame.test.tsx` 의 바닥글 확인 두 개가 통과한다

## 공개 화면 본문 틀

본문 마지막 아래 선 1px 을 잘라 바닥글의 위 선과 겹치지 않게 한다.

새 파일: `src/shared/ui/site-main.tsx`

원본 파일:

- `apps/blog/lib/layout/site-main.tsx`
- `apps/blog/app/(editor)/layout.tsx`
- `apps/blog/app/(editor)/preview/[id]/page.tsx`
- `apps/storage/app/(main)/layout.tsx`
- `apps/trip/features/app-shell/public-frame.tsx`
- `apps/trip/app/[locale]/(public)/layout.tsx`
- `apps/trip/app/[locale]/(shell)/layout.tsx`
- `apps/trip/app/[locale]/(public)/developers/page.tsx`

모양:

```ts
type SiteMain = FC<ComponentProps<'main'>>
```

`className` 은 바깥 `main` 이 아니라 안쪽 틀에 붙는다. `data-page` 같은 나머지 속성은 `main` 에 붙는다.

사이트에서 받는 것은 본문 배치 클래스뿐이다. trip 의 공개 화면은 머리글, 본문, 바닥글을 놓는 `src/widgets/trip/app-shell/public-shell.tsx` 를 만들어 `(public)` layout 과 로그인하지 않은 `(shell)` layout 이 함께 쓴다. trender 와 luck 의 `main` 은 바닥글이 없어 바꾸지 않아도 된다.

확인할 동작:

- [ ] 본문 끝과 바닥글 사이에 선이 한 줄만 보인다
- [ ] trip 공개 화면의 제목 막대가 머리글 아래에 붙는다. `overflow-y-clip` 은 스크롤 영역을 만들지 않는다
- [ ] trip 의 `surface-public` 클래스가 공개 셸의 가장 바깥에 있다. 제목 막대가 붙는 위치를 정하는 클래스다
- [ ] 한 화면에 `main` 이 하나다. trip 의 개발자 화면은 안쪽 `main` 을 `div` 로 바꾼다
- [ ] blog 의 편집기 layout 을 바꾸면 미리보기 화면이 직접 그린 같은 틀을 지운다. 둘 다 있으면 선이 두 번 잘린다
- [ ] 바닥글이 없는 storage 화면에서 마지막 선이 필요한 곳이 잘리지 않았다

## 앱 셸

접히는 사이드바와 모바일 메뉴 시트를 합친다. 공통은 접힘 상태, 쿠키, 단축키, 데스크톱 `aside`, 모바일 시트다. 메뉴, 즐겨찾기, 세션, 로그아웃은 사이트가 넣는다.

새 파일:

- `src/features/app-shell/app-shell.tsx`
- `src/features/app-shell/app-sidebar-trigger.tsx`
- `src/features/app-shell/use-app-sidebar.tsx`
- `src/shared/lib/sidebar-state-cookie.ts`

조립은 `src/widgets/{gumyo,iidx-rank,trip}/app-shell/` 에 둔다. gumyo 의 관리 화면 두 곳은 같은 조립을 쓰고 메뉴 항목만 다르게 넘긴다.

원본 파일:

- `apps/iidx-rank/src/shared/ui/sidebar.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx`
- `apps/iidx-rank/src/app/[locale]/(shell)/layout.tsx`
- `apps/trip/features/app-shell/mobile-top-bar.tsx`
- `apps/trip/features/app-shell/rail-header.tsx`
- `apps/trip/widgets/app-shell/app-frame.tsx`
- `apps/trip/widgets/app-shell/app-shell.constant.ts`
- `apps/trip/widgets/app-shell/app-shell.tsx`

모양:

```ts
type AppShellLabels = Record<'navigation' | 'description' | 'open' | 'close' | 'expand' | 'collapse', string>
type AppShell = FC<PropsWithChildren<{ brand: ReactNode; nav: ReactNode; footer: ReactNode; mobileHeader?: ReactNode; labels: AppShellLabels; cookieName: string; defaultCollapsed?: boolean; className?: string; mainClassName?: string }>>
type AppSidebarTrigger = FC<{ className?: string }>
type UseAppSidebar = () => { isCollapsed: boolean; isMobile: boolean; labels: AppShellLabels; toggle: () => void; openMobile: () => void; closeMobile: () => void }
type IsSidebarCollapsed = (cookieValue: string | undefined) => boolean
type WriteSidebarState = (cookieName: string, isCollapsed: boolean) => void
```

- Sharpening 의 `Sidebar` 는 쓰지 않는다. 접기, 닫기, 메뉴 이름이 한국어로 고정돼 있고, 메뉴를 `aside` 와 시트에 두 번 그린다.
- `nav` 와 `footer` 는 한 번만 그린다. `isMobile` 이면 시트 안에, 아니면 `aside` 안에 그린다. 두 번 그리면 iidx-rank 의 빈 자리 `ref` 가 시트를 닫을 때 비워져 체커의 거르기 패널이 사라진다.
- `aside` 에는 `hidden md:flex` 를 함께 준다. 서버는 화면 폭을 모르므로 CSS 가 없으면 모바일 첫 화면에 데스크톱 사이드바가 먼저 보인다.
- 셸은 `nav` 요소를 만들지 않는다. 이름 있는 `nav` 는 `sidebar-nav.tsx` 가 만든다. 셸이 전체를 감싸면 iidx-rank 의 거르기 패널과 개인정보 링크까지 메뉴가 된다.
- 메뉴 영역은 `VirtualScroll` 로 감싼다. 자식은 `div` 하나로 묶는다.
- 모바일 시트는 `src/shared/ui/bar-sheet.tsx` 를 쓴다. `labels.navigation` 을 화면에 보이지 않는 이름으로, `brand` 를 보이는 제목으로 넣는다.
- `isCollapsed` 는 모바일에서 늘 `false` 다.
- 쿠키 값은 `collapsed` 와 `expanded`, 유효 기간은 7일이다. 쓰기는 `src/shared/lib/write-browser-cookie.ts` 를 쓴다.

사이트에서 받는 것:

| 사이트 | 쿠키 이름 | 모바일 메뉴 열기 | 본문 스크롤 |
| --- | --- | --- | --- |
| iidx-rank | `sidebar_state` | 화면 제목 막대 안 | 모바일은 창, `md` 이상은 화면 안쪽 |
| trip | `trip_sidebar_state` | `mobileHeader` | 늘 `main` 안 |
| gumyo | `sidebar_state` | 화면 제목 막대 안 | iidx-rank 와 같다 |

- `mobileHeader`: trip 만 쓴다. `site-header.tsx` 를 `md:hidden` 으로 넣고 열기 버튼, 이름, 테마 버튼을 담는다.
- `mainClassName`: 기본은 iidx-rank 의 배치다. trip 은 `main` 이 스크롤하는 배치를 넘긴다.
- `labels`: iidx-rank 는 접기와 펼치기에 같은 문구 하나를 쓰고, 닫기는 `common.close` 를 쓴다. trip 은 닫기 문구를 새로 추가한다.
- `defaultCollapsed`: 사이트의 서버 layout 이 쿠키를 읽어 넘긴다. gumyo 의 admin 과 manage 는 도메인이 같아 접힘 상태를 함께 쓴다.

확인할 동작:

- [ ] iidx-rank 와 trip 에서 접고 새로 고치면 접힌 채로 나온다. iidx-rank 는 지금 쿠키를 쓰기만 하고 읽지 않는다
- [ ] 방문할 때마다 쿠키의 7일이 다시 시작된다. trip 의 지금 동작이다
- [ ] Cmd+B 와 Ctrl+B 가 데스크톱에서는 접기, 모바일에서는 메뉴 열기다
- [ ] 편집기에서 굵게 단축키를 눌러도 사이드바가 접히지 않는다. `event.defaultPrevented` 를 확인한다
- [ ] 메뉴, 즐겨찾기, 브랜드 링크를 누르면 모바일 시트가 닫힌다
- [ ] 화면이 넓어지면 열린 시트가 닫힌다
- [ ] 접힌 iidx-rank 사이드바의 바닥에 테마, 언어, 계정 세 칸이 모두 보인다. 바닥은 `h-sub-bar` 가 아니라 `min-h-sub-bar` 다
- [ ] trip 화면을 인쇄하면 사이드바와 위 막대가 없고 본문이 끝까지 나온다. 바깥은 `print:h-auto print:overflow-visible`, 위 막대와 `aside` 는 `print:hidden`, `main` 은 `print:overflow-visible` 이다
- [ ] 모바일 시트에 번역된 이름과 설명이 있다
- [ ] trip 의 즐겨찾기가 첫 화면부터 채워져 있다. `app-frame.tsx` 의 미리 읽기를 사이트 조립에 남긴다
- [ ] iidx-rank 의 셸 안에 소셜 로그인 오류 알림과 로그인 전환 동기화가 남아 있다
- [ ] iidx-rank 방침의 쿠키 표가 이름을 직접 적지 않고 사이트 상수를 가져온다

## 사이드바 메뉴

새 파일: `src/features/app-shell/sidebar-nav.tsx`. trip 의 즐겨찾기 묶음은 `src/features/trip/favorite-nav/favorite-nav.tsx` 에 남긴다.

원본 파일:

- `apps/iidx-rank/src/widgets/app-shell/shell-nav-menu.tsx`
- `apps/iidx-rank/src/widgets/app-shell/shell-nav.ts`
- `apps/trip/features/app-shell/nav-item.tsx`
- `apps/trip/features/app-shell/nav-rail.tsx`
- `apps/trip/features/app-shell/nav-sub-item.tsx`
- `apps/trip/features/app-shell/rail-favorite-item.tsx`
- `apps/trip/features/app-shell/rail-favorites.tsx`

모양:

```ts
type NavChild = { href: string; label: string; shouldMatchPrefix?: boolean }
type NavItem = NavChild & { icon: LucideIcon; children?: readonly NavChild[] }
type SidebarNav = FC<{ label: string; items: readonly NavItem[]; activePath: string; linkComponent: ElementType<{ href: string }> }>
```

- 한 줄은 Sharpening `SidebarNavItem` 의 `asChild` 로 그린다. 하위 메뉴는 아이콘 없이 높이만 `h-8` 로 준다.
- 접힘 상태와 시트 닫기는 `useAppSidebar` 에서 읽는다.
- `icon` 과 `linkComponent` 는 함수라 서버 컴포넌트에서 넘길 수 없다. 부르는 widget 은 `'use client'` 다.
- 즐겨찾기도 `SidebarNavItem` 을 쓴다. 아이콘 자리에 나라 코드나 별을 넣는다.

사이트에서 받는 것: 번역한 이름, 항목 배열, 경로 hook 의 결과, 링크 컴포넌트.

확인할 동작:

- [ ] 접힌 메뉴에 마우스를 올리거나 키보드로 초점을 옮기면 이름이 뜬다. Sharpening 의 `title` 은 초점에서 보이지 않으므로 `Tooltip` 으로 감싸고 `title` 은 `undefined` 로 덮는다
- [ ] 접힌 메뉴의 링크에 접근성 이름이 있다
- [ ] 하위 메뉴를 고르면 부모의 `aria-current` 가 없다
- [ ] iidx-rank 의 활성 표시가 서버와 브라우저에서 같다. 지금은 `Suspense` 대체 화면으로 피하고 있고, 경로 hook 을 바꾼 뒤에 지운다
- [ ] trip 의 즐겨찾기는 `/trips/<id>` 와 그 아래에서만 활성이다. 지금은 앞 글자만 비교하므로 `isNavItemActive` 로 바꾼다
- [ ] 즐겨찾기가 없으면 펼친 상태에서 안내 문구가 나오고, 접힌 상태에서는 구역이 없다
- [ ] `apps/trip/tests/features/app-shell/nav-rail.test.tsx` 와 `apps/trip/tests/features/app-shell/rail-favorites.test.tsx` 가 새 자리에서 통과한다

## 셸 치수 상수

직접 적은 치수를 지우고 Sharpening 토큰을 쓴다. 새 파일은 없다. iidx-rank 의 테마 키와 기본값만 `src/shared/iidx-rank/constants/site.ts` 로 옮긴다.

원본 파일:

- `apps/iidx-rank/src/shared/constants/ui.ts`
- `apps/iidx-rank/src/app/globals.css`
- `apps/trip/widgets/app-shell/app-shell.constant.ts`

| 지금 값 | 바꿀 토큰 |
| --- | --- |
| 256px, `--sidebar-width` | `w-rail` |
| 48px, `--sidebar-width-icon` | `w-rail-icon` |
| 288px, `--sidebar-width-mobile` | `--sp-dim-sidebar-width-mobile` |
| 막대 높이 48px, `--rail-chrome-height` | `--sp-dim-sub-bar-height` |
| `--z-scroll-indicator` | `--sp-z-scroll-indicator` |

`SHELL_CONTEXT_PANEL_*`, `SHELL_PANEL_*`, `SHELL_NAV_ITEM_HEIGHT_PX`, `MOTION_*` 는 정의한 곳 말고는 쓰지 않으므로 옮기지 않는다.

확인할 동작:

- [ ] iidx-rank 의 `.checker-toolbar` 와 `.shell-page-header` 가 40px 로 함께 줄었다
- [ ] 체커의 등급 머리줄이 모바일에서 40px 아래에 붙고 틈이 없다
- [ ] 체커 목록과 html 의 `scroll-padding` 도 새 높이를 쓴다
- [ ] 편집기 도구 줄이 iidx-rank 의 CSS 변수를 읽지 않는다. 지금은 `apps/iidx-rank/src/features/rich-text-editor/rich-text-toolbar.tsx` 가 `--rail-chrome-height` 를 읽는다. 이 파일은 trip 과 함께 쓰게 되므로 붙는 위치를 속성으로 받는다
- [ ] 체커의 뼈대 두 곳(`apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx`, `apps/iidx-rank/src/widgets/checker-workspace/checker-loading.tsx`)의 `100dvh-3rem` 이 제목 막대 높이를 뺀 값으로 바뀌었다
- [ ] 접힌 바닥의 높이 상수는 앱 셸의 바닥이 세 칸을 모두 보인 뒤에 지웠다

## 계정 메뉴

메뉴의 사용자 정보와 로그아웃 줄을 합친다. 가운데 항목은 사이트가 자식으로 넣는다.

새 파일: `src/features/account-menu/account-menu.tsx`. 사용자 정보는 `src/shared/ui/user-identity.tsx` 를 쓴다.

원본 파일:

- `apps/blog/features/site-header/viewer-menu.client.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx`
- `apps/storage/features/header/user-dropdown.tsx`
- `apps/trip/features/app-shell/user-menu.tsx`

모양:

```ts
type AccountMenuUser = { name: string; email: string; avatarUrl: string | null }
type AccountMenu = FC<PropsWithChildren<{ user: AccountMenuUser; title?: ReactNode; badge?: ReactNode; trigger: ReactElement; signOutLabel: string; onSignOut: () => void; onOpenChange?: (isOpen: boolean) => void; side?: 'top' | 'bottom'; align?: 'start' | 'end'; sideOffset?: number; contentClassName?: string }>>
```

- `title` 은 이름 대신 보일 값이다. trip 은 아이디가 있으면 아이디를 보인다. 아바타의 머리글자는 늘 `name` 으로 만든다.
- 자식이 없으면 자식 뒤의 구분선을 그리지 않는다.
- 로그아웃은 `src/entities/auth/use-sign-out.ts` 로 하고, 끝난 뒤의 이동은 사이트가 정한다.

사이트에서 받는 것:

| 사이트 | 여는 요소 | 방향 | 폭 | 자식 |
| --- | --- | --- | --- | --- |
| blog | 머리글 칸 | 아래, 끝 맞춤 | `w-64` | 글 상태 네 개와 개수, 사이트 설정 |
| iidx-rank | 사이드바 줄 | 위, 끝 맞춤 | `w-60` | 내 페이지, 프로필 설정 |
| storage | 머리글 칸 | 아래, 끝 맞춤 | `w-56` | 내 정보, 저장소, 언어 |
| trip | 사이드바 줄 | 위, 시작 맞춤, 8px | `w-56` | 테마, 모션, 언어, 프로필과 설정 링크 |

확인할 동작:

- [ ] blog 에서 메뉴를 열 때마다 지금 보고 있는 글 상태에 체크와 `aria-current` 가 붙는다
- [ ] blog 의 관리자에게만 상태 항목과 `ADMIN` 배지가 보이고, 일반 사용자에게는 구분선이 한 줄이다
- [ ] blog 의 편집 화면에서 로그아웃하면 홈으로 간다
- [ ] iidx-rank 에서 로그아웃하면 계정 전환 표시가 시작되고 이전 사용자의 데이터가 보이지 않는다
- [ ] iidx-rank 의 아바타와 내 페이지 링크는 프로필의 사용자가 지금 세션의 사용자와 같을 때만 쓴다
- [ ] iidx-rank 의 이름과 이메일이 대문자로 바뀌지 않는다. `DropdownMenuLabel` 에 넣으면 대문자가 된다
- [ ] iidx-rank 의 세션을 불러오는 동안 이름 있는 로딩 표시가 나온다
- [ ] 로그아웃은 결과의 오류를 확인한다. 실패하면 알리고 화면을 옮기지 않는다
- [ ] 로그아웃한 뒤 이전 사용자의 조회 캐시가 남지 않는다
- [ ] trip 의 모션 줄이기 스위치를 눌러도 메뉴가 닫히지 않는다
- [ ] `apps/trip/tests/features/app-shell/user-menu.test.tsx` 가 새 자리에서 통과한다

## 화면 제목 막대

새 파일: `src/shared/ui/page-bar.tsx`. trip 은 `src/features/trip/page-bar/page-bar.tsx` 가 감싸 쓴다.

원본 파일:

- `apps/blog/widgets/page-bar/page-bar.tsx`
- `apps/iidx-rank/src/widgets/app-shell/shell-page-header.tsx`
- `apps/storage/widgets/mypage/mypage-layout.tsx`
- `apps/trender/app/bookmarks/page.tsx`
- `apps/trender/features/common/page-bar.tsx`
- `apps/trip/shared/ui/page-bar.tsx`

모양:

```ts
type PageBar = FC<PropsWithChildren<{ title?: string; titleId?: string; titleTag?: 'h1' | 'h2'; leading?: ReactNode; description?: string; toolbar?: ReactNode; end?: ReactNode; className?: string }>>
```

- 높이는 `h-sub-bar` 하나다. 설명은 `md` 이상에서 보인다.
- `children` 은 여백과 간격이 있는 글자 칸이다. `toolbar` 는 여백 없이 높이를 채우는 칸이다. 둘을 하나로 합치면 blog 와 trender 를 함께 그릴 수 없다.
- 위에 붙는 막대에는 `data-sticky-chrome='sub-bar'` 를 함께 준다.
- 제목 글자는 12px 하나다. 구역 막대와 같은 크기다. 지금 blog 와 trender 가 12px 이고 iidx-rank, storage, trip 은 14px 에서 준다.
- 배경의 기본값은 `bg-background` 다. blog 만 `bg-card` 를 넘긴다.

사이트에서 받는 것:

- blog: `leading` 에 영문 머리말, `children` 에 개수와 위치 표시. `src/features/blog/page-bar/blog-page-bar.tsx` 가 감싼다.
- iidx-rank, gumyo: `leading` 에 `AppSidebarTrigger`. `page-frame.tsx` 가 넣는다.
- trender: `toolbar` 에 거르기, `end` 에 갱신 버튼. 갱신 버튼은 trender 에 남는다.
- trip: `end` 에 `CellButton` 묶음. 감싸는 파일이 `sticky top-(--page-bar-top) z-20 print:hidden` 과 `border-seam` 을 준다. 13개 widget 이 이 파일을 쓴다.
- storage: 제목만 넘긴다.

확인할 동작:

- [ ] trender 의 거르기가 좁은 화면에서 끝까지 가로로 스크롤된다
- [ ] trip 의 공개 화면에서 스크롤하면 막대가 머리글 바로 아래에 붙고 틈이 없다. 모바일의 `--page-bar-top` 은 `--sp-dim-header-height-mobile` 이어야 한다. 지금은 모바일에서도 44px 이라 4px 이 빈다
- [ ] trip 의 로그인한 화면에서는 막대가 `main` 의 맨 위에 붙는다
- [ ] trip 을 인쇄하면 막대가 없다
- [ ] trip 의 선 색이 불투명한 `--seam` 이고 이웃한 칸의 선이 두 겹이 아니다
- [ ] 화면마다 `h1` 이 하나다
- [ ] 긴 제목은 한 줄에서 잘리고 오른쪽 버튼을 밀어내지 않는다

## 스크롤 본문이 있는 화면 틀

제목 막대와 스크롤 본문을 묶는다. iidx-rank 안에서 일곱 번 반복된다.

새 파일: `src/features/app-shell/page-frame.tsx`

원본 파일:

- `apps/iidx-rank/src/app/[locale]/(shell)/error.tsx`
- `apps/iidx-rank/src/widgets/board-list/board-frame.tsx`
- `apps/iidx-rank/src/widgets/eamusement-handoff/eamusement-handoff-frame.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-dashboard-frame.tsx`
- `apps/iidx-rank/src/widgets/privacy-policy/privacy-policy.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-frame.tsx`
- `apps/iidx-rank/src/widgets/user-page/user-page-frame.tsx`

모양:

```ts
type PageFrame = FC<PropsWithChildren<{ title: string; titleId?: string; description?: string; end?: ReactNode; contentClassName?: string }>>
```

- 본문은 `VirtualScroll` 이다. 보이는 영역의 기본 클래스는 `h-full max-md:overflow-visible` 이다.
- 자식은 `flex min-h-full flex-col` 인 `div` 하나로 감싼다.
- `contentClassName` 은 `viewportClassName` 으로 넘긴다.
- 막대는 모바일에서만 `sticky top-0` 다.

사이트에서 받는 것: 번역한 제목과 설명, 오른쪽 동작. iidx-rank 의 홈은 `@container/dashboard` 를 `contentClassName` 으로 넘긴다.

확인할 동작:

- [ ] iidx-rank 홈의 칸 수가 본문 폭에 따라 지금처럼 바뀐다
- [ ] 오류 화면의 안내가 세로 가운데에 있다
- [ ] 모바일에서 창이 스크롤되고 제목 막대가 위에 붙는다
- [ ] 내용이 늦게 불러와져 길어지면 스크롤 표시도 따라 바뀐다
- [ ] 메뉴 열기 버튼은 `md` 미만에서만 보이고 번역된 이름이 있다

## 구역 제목 막대와 구역

36px 제목 줄과 그 아래 본문을 합친다. 부르는 곳이 많아 사이트를 옮길 때 함께 바꾼다. blog 19곳, keyboard-studio 23곳이고 trip 이 가장 많다.

새 파일:

- `src/shared/ui/section-bar.tsx`
- `src/shared/ui/section.tsx`
- `src/shared/ui/count-text.tsx`

원본 파일:

- `apps/badge/components/settings-section.tsx`
- `apps/blog/features/state/count-text.tsx`
- `apps/blog/widgets/section-bar/section-bar.tsx`
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel.tsx`
- `apps/iidx-rank/src/features/profile-settings-section/profile-settings-section.tsx`
- `apps/keyboard-studio/features/common/panel-section.tsx`
- `apps/luck/ui/section.tsx`
- `apps/trender/features/common/section.tsx`
- `apps/trip/features/community/section-heading.tsx`
- `apps/trip/features/trip-editor/editor-panel.tsx`
- `apps/trip/features/trip-editor/editor-toolbar.tsx`
- `apps/trip/features/trip-viewer/viewer-section.tsx`
- `apps/trip/shared/ui/section-bar.tsx`

모양:

```ts
type SectionBarProps = { title: string; titleId?: string; headingTag?: 'h2' | 'h3'; eyebrow?: string; count?: ReactNode; countUnit?: string; description?: ReactNode; end?: ReactNode; className?: string }
type SectionBar = FC<SectionBarProps>
type Section = FC<PropsWithChildren<Omit<SectionBarProps, 'titleId' | 'className'> & { id?: string; lang?: string; className?: string; contentClassName?: string }>>
type CountText = FC<{ value: number; unit?: string; className?: string }>
```

- `Section` 은 `useId` 로 제목과 구역을 잇는다. `title` 만 제목 요소에 넣고 설명과 개수는 밖에 둔다.
- `SectionBar` 의 `end` 칸은 `*:min-h-0` 을 준다. trip 의 `CellButton` 은 최소 높이가 40px 이라 36px 줄에서 넘친다.
- `SectionHeading` 과 `EditorToolbar` 는 없앤다. `end` 만 넘기는 얇은 파일이다.

사이트에서 받는 것:

| 지금 속성 | 바꿀 속성 |
| --- | --- |
| luck, trender 의 `note` | `description` |
| iidx-rank 의 `badge` | `count` |
| blog 의 `action`, trender 의 `href`, trip 의 `moreHref` | `end` 에 `SectionMoreLink` |
| keyboard-studio, trip 의 `action` 과 자식 버튼 | `end` |
| iidx-rank 의 `actions` | `end` |
| iidx-rank 의 `bodyClassName` | `contentClassName` |

- 본문 여백: keyboard-studio 는 `flex flex-col gap-3 p-3`, badge 는 `grid grid-cols-2 gap-3 p-3`, iidx-rank 는 `px-3 pb-3`, trip 의 편집 화면은 `px-3 py-4` 다. 나머지는 여백이 없다.
- 제목 단계: 모두 기본값 `h2` 를 쓴다. keyboard-studio 는 지금 `h3` 이고 `h2` 로 바꾼다. 다른 구역 안에 든 구역만 `headingTag='h3'` 을 넘긴다.
- 막대의 배경: 기본값은 `bg-card` 다. trip 의 `bg-background` 와 blog 바닥글의 `bg-sidebar` 는 `className` 으로 넘긴다.
- trip 은 `FadeIn as='section'` 으로 구역을 감싸는 화면이 있어 그곳에서는 `Section` 대신 `SectionBar` 만 쓴다.

확인할 동작:

- [ ] trip 편집 화면의 추가 버튼이 구역 줄 밖으로 넘치지 않는다. 일정, 항공, 숙소, 예약, 사이드바, 기본 정보, 종류, 안내 화면을 본다
- [ ] trip 에서 구역의 선이 두 겹이 아니다. 바깥의 `gap-px` 를 빼거나 막대에 `border-b-0` 을 준다
- [ ] iidx-rank 홈의 구역 본문에 있던 `border-t` 를 지워 선이 한 줄이다
- [ ] luck 의 구역 제목 이름에 설명 글자가 섞이지 않는다
- [ ] luck 의 `#recent` 와 `#frequency` 로 이동할 수 있다
- [ ] trender 의 구역에 넘긴 `lang` 이 구역 요소에 붙는다
- [ ] 개수가 0 이면 흐린 색으로 보인다
- [ ] iidx-rank 의 새 댓글 배지와 모두 읽음 버튼이 보인다
- [ ] keyboard-studio 의 렌더 구역에 있는 전환 버튼이 36px 줄에 맞는다
- [ ] `apps/trip/tests/features/community/section-heading.test.tsx` 의 확인이 `SectionBar` 시험으로 옮겨졌다

## 구역의 더 보기 링크

새 파일: `src/shared/ui/section-more-link.tsx`

원본 파일:

- `apps/blog/widgets/section-bar/section-bar.tsx`
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-link.tsx`
- `apps/trender/features/common/section.tsx`
- `apps/trip/features/community/section-heading.tsx`

모양:

```ts
type SectionMoreLink = FC<{ children: ReactElement<{ children?: ReactNode }>; className?: string }>
```

자식 링크의 내용 뒤에 화살표를 붙인다. `Button` 의 `asChild` 를 쓰고 자식을 `cloneElement` 로 감싼다. Sharpening 의 `SidebarNavItem` 과 같은 방법이다. 폭은 고정하지 않고 최소 폭만 준다. 고정하면 번역 문구가 잘린다.

사이트에서 받는 것: 링크 컴포넌트, 주소, 문구, 목적을 알려 주는 `aria-label`.

iidx-rank 의 `DashboardPanelLink` 는 쓰임에 따라 셋으로 나눈다.

| 쓰임 | 바꿀 것 |
| --- | --- |
| 제목 줄의 글자 링크 | `SectionMoreLink` |
| 제목 줄의 아이콘 링크 두 개 | `BarIconButton` 의 `asChild` |
| 본문의 테두리 버튼 | Sharpening `Button` 의 `asChild` |

확인할 동작:

- [ ] blog 의 다섯 곳에 목적을 알려 주는 이름이 남아 있다: 글 전체, 공지 전체, 로그 전체, 로그인 화면의 최근 글, 편집기의 글 보기나 미리보기
- [ ] iidx-rank 의 일본어와 영어 문구가 잘리지 않는다
- [ ] iidx-rank 의 글쓰기와 게시판 아이콘 링크에 이름과 툴팁이 있다
- [ ] trip 과 iidx-rank 의 더 보기 링크가 고른 언어를 유지한다

## 머리글과 막대의 칸 폭 상수

새 파일: `src/shared/constants/site-track.ts`

원본 파일: `apps/blog/lib/layout/site-track.constant.ts`

모양:

```ts
type SiteTrack = Record<'RAIL' | 'NAV_CELL' | 'TEXT' | 'ICON' | 'LINK', string>
type SiteSplit = Record<'XL_RAIL_CELL_WIDTH' | 'XL_RAIL_TWO_CELLS_WIDTH' | 'MD_RAIL_GRID' | 'XL_RAIL_GRID' | 'XL_RAIL_CELL_GRID' | 'XL_RAIL_TWO_CELLS_GRID', string>
```

`SITE_TRACK_SIZE` 는 쓰는 곳이 없어 옮기지 않는다. 값은 Tailwind 가 읽을 수 있게 완성된 클래스 문자열로 둔다. 사이트에서 받는 것은 없다.

확인할 동작:

- [ ] blog 의 머리글, 제목 막대, 구역 막대의 세로선이 같은 자리에 온다
- [ ] blog 홈, 로그인, 편집기 화면의 열 나눔이 지금과 같다

## 아이콘 막대 버튼과 닫기 칸

새 파일:

- `src/shared/ui/bar-icon-button.tsx`
- `src/shared/ui/close-bar-button.tsx`

원본 파일:

- `apps/calendar/features/ai-chat/ai-chat-panel.tsx`
- `apps/calendar/features/calendar/calendar-header.tsx`
- `apps/calendar/widgets/calendar/calendar-widget.tsx`
- `apps/storage/shared/ui/bar-icon-button.tsx`
- `apps/storage/shared/ui/close-bar-button.tsx`
- `apps/trender/features/common/revalidate-button.tsx`

모양:

```ts
type BarIconButton = FC<Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'aria-label'> & { label: string; hint?: string; isActive?: boolean; shortcut?: ComponentProps<typeof ShortcutKbd> }>
type CloseBarButton = FC<Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'aria-label'> & { label: string }>
```

- `BarIconButton` 은 툴팁이 있고 `CloseBarButton` 은 없다. 두 파일을 합치지 않는다.
- `BarIconButton` 은 선이 없는 것이 기본이다. 편집기 도구 모음도 쓰므로 칸 사이의 선은 부르는 곳에서 `className` 으로 준다.
- `CloseBarButton` 은 왼쪽 선(`border-s border-border`)이 기본이다. 선 색이 다르거나 필요 없으면 `className` 으로 덮는다.
- `hint`, `isActive`, `shortcut` 은 편집기 도구 모음이 쓴다. 동작과 편집기 쪽 원본은 [본문 문서](./rich-content.md)에 있다.
- 링크로 쓸 때는 `asChild` 를 준다. 이때는 `type='button'` 을 넘기지 않는다.
- storage 의 `icon` 과 `isDisabled` 는 자식과 `disabled` 로 바꾼다.

사이트에서 받는 것: 번역한 이름, 아이콘, 누르기 처리, 칸 사이의 선.

확인할 동작:

- [ ] 시트와 대화상자에서 Escape 를 한 번 누르면 닫힌다. 닫기 버튼에 툴팁이 있으면 툴팁만 먼저 닫힌다
- [ ] 시트를 열었을 때 닫기 버튼 위에 툴팁이 뜨지 않는다
- [ ] storage 의 선택 도구, 보기 전환, 테마 버튼에 툴팁이 뜬다
- [ ] storage 의 선택 도구 버튼과 확대, 축소 버튼에 왼쪽 선이 남아 있다. 지금은 버튼의 기본 모양에 선이 있어 부르는 곳에 적혀 있지 않다
- [ ] trender 의 갱신 버튼은 처리 중에 눌리지 않고 아이콘이 돈다

## 시트와 대화상자의 머리 줄

Sharpening 의 닫기 문구가 한국어로 고정돼 있어, 기본 닫기 버튼을 끄고 40px 머리 줄을 직접 그린 곳을 합친다.

새 파일:

- `src/shared/ui/overlay-bar.tsx`
- `src/shared/ui/bar-sheet.tsx`

원본 파일:

- `apps/calendar/widgets/calendar/calendar-widget.tsx`
- `apps/storage/features/storage/create-folder-dialog.tsx`
- `apps/storage/features/storage/file-detail-panel.tsx`
- `apps/storage/features/storage/image-preview.tsx`
- `apps/storage/features/storage/rename-dialog.tsx`
- `apps/storage/widgets/storage/storage-layout.tsx`

모양:

```ts
type OverlayBar = FC<{ title: ReactNode; description?: string; closeLabel: string; end?: ReactNode; variant?: 'panel' | 'sidebar'; className?: string }>
type BarSheet = FC<PropsWithChildren<{ isOpen: boolean; onOpenChange: (isOpen: boolean) => void; side: 'left' | 'right'; title: ReactNode; description?: string; closeLabel: string; variant?: 'panel' | 'sidebar'; className?: string }>>
```

- `OverlayBar` 는 `Sheet` 와 `Dialog` 안에서 모두 쓴다. 둘 다 Radix Dialog 라 제목, 설명, 닫기 요소가 서로 맞는다.
- `variant` 는 배경과 선 색을 함께 정한다. `sidebar` 는 `bg-sidebar` 와 `border-sidebar-border` 다. 클래스 하나로는 안쪽 선 색을 바꿀 수 없다.
- `description` 이 있으면 화면에 보이지 않는 설명을 그리고, 없으면 `aria-describedby` 를 비운다.

사이트에서 받는 것:

- 왼쪽 메뉴: `variant='sidebar'`, `w-72`, `md:hidden`. calendar, storage, 앱 셸이 쓴다.
- 오른쪽 상세: `variant='panel'`, `w-80 bg-card`, `lg:hidden`. storage 가 쓴다.
- `end`: storage 이미지 미리보기의 불러오는 중 표시.

확인할 동작:

- [ ] storage 의 상세는 1024px 미만에서 시트, 그 이상에서 옆 패널이다. 반응형 패널은 `src/features/storage/file-detail-panel/file-detail-panel.tsx` 에 남는다
- [ ] calendar 의 메뉴 시트는 화면이 768px 이상이 되면 닫힌다
- [ ] 닫기 이름이 storage 의 고른 언어로 나온다
- [ ] 이름 바꾸기와 새 폴더 대화상자를 열면 닫기 버튼이 아니라 입력창에 초점이 간다
- [ ] 콘솔에 제목이나 설명이 없다는 Radix 경고가 없다
- [ ] 시트를 닫으면 연 버튼으로 초점이 돌아간다

## 머리글을 뺀 화면 높이

새 파일: `src/shared/styles/shell.css`. `h-viewport-body` 와 `min-h-viewport-body` 유틸리티를 만든다.

원본 파일:

- `apps/blog/features/editor/editor-layout-class.constant.ts`
- `apps/scan-cropper/src/features/save-panel/save-panel.tsx`
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx`
- `apps/storage/features/landing/hero-section.tsx`
- `apps/storage/features/storage/storage-shell.ts`
- `apps/trip/app/[locale]/(public)/login/page.tsx`
- `apps/trip/app/[locale]/(public)/signup/page.tsx`
- `apps/trip/app/[locale]/(public)/verify-email/page.tsx`

모양:

| 유틸리티 | 기준 | 빼는 값 |
| --- | --- | --- |
| `h-viewport-body` | `100dvh` | 모바일 머리글 40px, `md` 이상 44px |
| `min-h-viewport-body` | `100svh` | 같다 |

CSS 유틸리티로 두면 `lg:h-viewport-body` 처럼 앞에 조건을 붙일 수 있다. storage 의 나머지 배치 클래스는 쓰는 쪽에 적는다. 이 파일은 쓰는 사이트의 `globals.css` 가 가져온다.

사이트에서 받는 것: 조건. blog 편집기와 scan-cropper 는 `lg` 이상, storage 보관함은 모든 폭이다.

확인할 동작:

- [ ] storage 첫 화면의 높이가 모바일 주소창이 접힐 때 바뀌지 않는다. `dvh` 가 아니라 `svh` 를 쓴다
- [ ] storage 보관함과 blog 편집기에 창 스크롤이 생기지 않는다
- [ ] trip 의 로그인, 가입, 메일 확인 화면에 불필요한 스크롤이 없다. 지금 뺀 3rem 은 머리글 높이와 다르다
- [ ] scan-cropper 의 결과 패널이 머리글 아래에 붙고 화면 끝을 넘지 않는다

## 겹친 선을 잘라 내는 틀

새 파일: `src/shared/ui/line-clip-frame.tsx`

원본 파일:

- `apps/blog/lib/layout/line-clip-frame.tsx`
- `apps/luck/ui/number-frequency.tsx`
- `apps/luck/ui/section.tsx`

모양:

```ts
type LineClipFrame = FC<ComponentProps<'div'>>
```

안쪽 격자를 `-me-px -mb-px` 로 밀고 넘친 선을 자른다. 바깥 틀은 남는 높이를 차지해야 한다. Sharpening 의 `sp-grid-hairline` 은 배경색으로 선을 그려 칸이 모자라면 바탕이 보이므로 대신하지 못한다. 사이트에서 받는 것은 클래스뿐이다.

확인할 동작:

- [ ] 목록이 열보다 짧으면 마지막 줄의 아래 선이 보인다
- [ ] 목록이 열 끝에 닿으면 아래 선이 이웃한 선과 겹치지 않는다
- [ ] `SiteMain` 의 끝과 겹치는 blog 홈의 카드 격자는 `border-b` 를 유지한다. 없으면 마지막 카드가 1px 잘린다

## GitHub 아이콘

`lucide-react` 에 이 아이콘이 없어 직접 만든 것을 하나로 맞춘다.

새 파일: `src/shared/ui/github-icon.ts`

원본 파일:

- `apps/blog/entities/github-icon.ts`
- `apps/scan-cropper/src/shared/ui/github-link.tsx`
- `apps/storage/features/auth/login-form.tsx`

모양:

```ts
type GithubIcon = LucideIcon
```

blog 의 선 그림을 쓴다. scan-cropper 의 저장소 링크는 `BarIconButton` 의 `asChild` 로 만들고 주소 상수는 scan-cropper 에 남긴다. blog 에서 import 를 바꿀 파일은 셋이다: `apps/blog/entities/site-link-icon.constant.ts`, `apps/blog/features/login/login-github-button.client.tsx`, `apps/blog/features/comment/comment-sign-in-prompt.client.tsx`.

확인할 동작:

- [ ] scan-cropper 의 저장소 링크가 새 탭으로 열리고 번역된 이름이 있다
- [ ] storage 로그인 버튼의 아이콘 크기가 다른 제공자의 아이콘과 같다

## 터치 영역 클래스

새 파일: `src/shared/constants/touch-target.ts`

원본 파일: `apps/blog/lib/layout/touch-target.constant.ts`

모양:

```ts
type CoarsePointerTouchTarget = string
```

Sharpening 안에 같은 문자열이 있지만 패키지가 내보내지 않아 가져올 수 없다. 내보내게 되면 이 파일을 지운다. 사이트에서 받는 것은 없다.

확인할 동작:

- [ ] 쓰는 요소에 `relative` 가 있다. 없으면 터치 영역이 엉뚱한 자리에 생긴다
- [ ] blog 의 거르기 조건 막대와 마크다운 제목 링크를 터치 기기에서 누를 수 있다

## 외부 링크 항목 타입

직접 만든 타입을 지우고 Sharpening 의 `LinkGroupItem` 을 쓴다. 변환 함수는 blog 에 남긴다.

새 파일: `src/features/blog/site-link/to-link-item.tsx`

원본 파일:

- `apps/blog/entities/owner.type.ts`
- `apps/blog/entities/to-external-link-item.ts`

모양:

```ts
type ToLinkItem = (link: SiteLink) => LinkGroupItem
```

`icon` 이 컴포넌트에서 요소로 바뀐다. 쓰는 두 곳(`apps/blog/widgets/site-footer/site-footer.tsx`, `apps/blog/widgets/owner/owner-card.tsx`)은 요소를 그대로 그리고 크기와 색은 감싸는 쪽이 준다.

확인할 동작:

- [ ] 아이콘 요소에 `aria-hidden` 이 있다
- [ ] 주인 카드의 아이콘이 14px 이고 흐린 색이다
- [ ] 메일 주소 링크는 외부 링크로 표시하지 않는다

## trip 보기 전환 탭

직접 만든 탭을 지우고 Sharpening `Tabs` 를 바로 쓴다. 같은 앱의 편집 화면이 이미 이 방식이다. 새 파일은 없다.

원본 파일:

- `apps/trip/features/trip-viewer/view-tabs.tsx`
- `apps/trip/widgets/trip-viewer/trip-viewer-widget.tsx`

모양:

```ts
type TabsProps = { value: TripView; onValueChange: (view: string) => void }
```

- `Tabs` 가 도구 줄과 본문 격자를 함께 감싼다.
- `TabsContent` 는 `value={activeView}` 하나만 두고 `AnimatePresence` 를 그 안에 둔다. `apps/trip/widgets/trip-editor/trip-editor-widget.tsx` 와 같은 모양이다.
- 완료 숨기기와 초기화 버튼은 `TabsList` 밖에 둔다.
- `TRIP_VIEW_PANEL_ID` 는 지운다.

확인할 동작:

- [ ] 탭 묶음에 번역된 이름(`viewTabsAria`)이 있다
- [ ] 화살표 키로 탭을 옮길 수 있다
- [ ] 고른 보기가 주소의 `view` 에 남고 새로 고쳐도 유지된다. 공유 화면에서는 주소를 바꾸지 않는다
- [ ] 보기를 바꿀 때 본문의 전환 효과가 남아 있다

## 의도한 화면 변화

합치면서 모양이 바뀌는 곳이다. 이전 화면과 비교할 때 결함으로 세지 않는다. trip 의 항목은 사용자가 승인한 시안과 달라지므로 구현하기 전에 확인받는다.

- trip 의 구역 막대와 제목 막대가 `gap-px` 대신 아래 선으로 나뉜다. 선 색과 머리줄 배경은 클래스로 유지한다.
- trip 의 사이드바 메뉴와 보기 탭에서 미끄러지는 활성 표시가 없어지고 색만 바뀐다.
- trip 의 제목 막대가 `md` 이상에서 44px 에서 40px 로 준다.
- iidx-rank, storage, trip 의 제목 막대 글자가 14px 에서 12px 로 준다.
- iidx-rank 의 막대가 48px 에서 40px 로, 메뉴와 구역 제목 글자가 14px 에서 12px 로 준다.
- iidx-rank 의 스크롤 막대가 3px 표시에서 끌 수 있는 6px 막대로 바뀐다.
- scan-cropper 의 머리글이 48px 에서 다른 사이트와 같은 높이로 줄고 반투명 배경이 없어진다.
- 아바타의 머리글자가 두 글자로 통일된다. iidx-rank 의 계정 메뉴에는 아바타가 새로 생긴다.
- resume 의 맨 위로 버튼이 1px 이 아니라 200px 을 내린 뒤에 나타난다.
- trip 의 정렬과 프로필 탭을 눌러도 스크롤이 맨 위로 올라가지 않는다.

알림 위치는 사이트마다 다르게 유지한다. 하나로 정하면 `toaster` 속성을 없앨 수 있다.

## 합치지 않는 것

| 원본 | 옮길 자리 |
| --- | --- |
| `apps/blog/features/site-header/account-cell.client.tsx` | `src/widgets/blog/site-header/` |
| `apps/blog/features/site-header/account-cell-placeholder.tsx` | 위 파일 안으로 합친다 |
| `apps/blog/features/site-header/login-cell.client.tsx` | `src/widgets/blog/site-header/` |
| `apps/blog/features/site-header/write-cell.client.tsx` | `src/widgets/blog/site-header/` |
| `apps/blog/features/site-header/header-cell-state-class.constant.ts` | `src/features/blog/site-header/` |
| `apps/blog/widgets/page-bar/page-bar-end-cell.tsx` | `src/features/blog/page-bar/` |
| `apps/blog/widgets/page-bar/page-bar-end-cell.constant.ts` | `src/features/blog/page-bar/` |
| `apps/blog/widgets/page-bar/page-bar-trail.tsx` | `src/features/blog/page-bar/` |
| `apps/blog/features/log/log-info-collapsible.client.tsx` | `src/features/blog/log/` |
| `apps/iidx-rank/src/widgets/app-shell/shell-sidebar-portal.tsx` | `src/widgets/iidx-rank/app-shell/` |
| `apps/iidx-rank/src/shared/hooks/use-shell-sidebar-slot.ts` | 위 파일 안으로 합친다 |
| `apps/iidx-rank/src/shared/providers/shell-sidebar-slot-context.ts` | `src/widgets/iidx-rank/app-shell/` |
| `apps/luck/ui/episode-bar.tsx` | `src/features/luck/episode-bar/` |
| `apps/resume/features/common/section-header.tsx` | `src/features/web-resume/section-header.tsx` |
| `apps/resume/widgets/layout/go-to-top.tsx` | 언어 전환만 `src/features/resume/language-switch/` |
| `apps/storage/features/storage/folder-breadcrumb.tsx` | `src/features/storage/folder-breadcrumb/` |
| `apps/trender/features/common/document.tsx` | `src/features/trender/article-document/` |
| `apps/trender/widgets/vendor/vendor-sidebar.tsx` | `src/widgets/trender/vendor-nav/` |
| `apps/trender/app/vendor/layout.tsx` | `src/app/sites/trender/vendor/layout.tsx` |
| `apps/trip/widgets/app-shell/public-header-actions.tsx` | `src/widgets/trip/site-header/` |
| `apps/trip/shared/ui/sub-bar.tsx` | `src/shared/trip/ui/sub-bar.tsx` |
| `apps/trip/app/[locale]/template.tsx` | `src/app/sites/trip/[locale]/template.tsx` |
| `apps/trip/shared/ui/motion/page-transition.tsx` | `src/shared/trip/ui/page-transition.tsx` |

이유와 옮길 때 지킬 것은 다음과 같다.

- blog 의 계정, 로그인, 글쓰기 칸: 로그인 전에 보이는 것이 사이트마다 다르다. 세 칸은 세션을 읽으므로 `features` 가 아니라 `widgets` 에 둔다. 로그인 칸은 누른 순간의 주소로 돌아올 곳을 만들고, 새 탭으로 여는 클릭은 가로채지 않는다.
- blog 제목 막대의 오른쪽 칸: 순서로 폭을 정하는 규칙을 blog 만 쓴다. 편집기가 `data-slot` 과 `data-position` 을 선택자로 쓰므로 이름을 바꾸지 않는다.
- 위치 표시 두 개: blog 는 링크이고 좁은 화면에서 뒤로 가기 하나로 바뀐다. storage 는 상태를 바꾸는 버튼이고 가로로 스크롤된다. storage 는 초점이 간 칸을 보이게 스크롤하고 폴더가 바뀌면 끝으로 간다. blog 의 목록 `key` 는 이름만 쓰므로 주소를 섞는다.
- blog 의 로그 정보 접기: 쓰는 곳이 하나이고 이미 Sharpening `Collapsible` 이다.
- iidx-rank 의 사이드바 빈 자리: 체커 화면만 쓴다. 빈 자리 `div` 는 화면에 하나만 있어야 하고 `SidebarNav` 의 `nav` 밖에 둔다. 셸 밖에서 쓰면 오류를 던지는 확인도 옮긴다.
- iidx-rank 체커의 머리 줄: 검색 입력과 도구가 있어 `PageFrame` 에 맞지 않는다. 높이만 `h-sub-bar` 로 맞춘다.
- luck 의 회차 이동 막대: 다른 앞뒤 이동과 내용이 다르다. `PageBar` 로 만들고 바깥을 이름 있는 `nav` 로 감싼다. 첫 회차와 마지막 회차의 `aria-disabled` 를 유지한다. 새 시안이 승인되면 그 배치를 따른다.
- resume 의 구역 머리글: 제목을 그 자리에서 고치는 동작이 있고, 제출용 배치를 유지하기로 했다. 관리 화면도 쓰는 이력서 본문이 이 파일을 가져오므로 `src/features/web-resume/` 에 둔다. 안에서 쓰는 `editable-text.tsx` 와 `edit-icon-button.tsx` 도 같은 폴더에 둔다.
- resume 의 언어 전환: 주소의 첫 칸으로 언어를 고르는 화면이 resume 뿐이다. 현재 언어는 `[lang]` 화면이 속성으로 넘긴다.
- trender 의 상세 문서 틀: 기사와 리포트 상세만 쓴다. 이름 `Document` 는 브라우저의 전역 타입과 같아 바꾼다.
- trender 의 기업 메뉴: 접힘과 모바일 시트가 없어 앱 셸과 동작이 다르다. 줄은 `SidebarNavItem` 으로 그리되 좁은 화면에서 가로로 스크롤되는 클래스를 남긴다.
- trip 공개 머리글의 오른쪽 묶음: 게시판 메뉴와 세션에 따라 바뀌는 칸이 trip 것이다. 탐색, 게시판, 로그인 칸만 이름 있는 `nav` 로 감싸고 테마와 언어는 밖에 둔다. 좁은 화면에서는 탐색이 게시판 메뉴 안으로 들어간다.
- trip 의 도구 줄: 남는 폭을 빈 칸으로 막는 방식이 trip 의 선 그리기에만 필요하다. 인쇄에서 숨기는 클래스를 유지한다.
- trip 의 화면 전환 효과: trip 만 쓴다. 인쇄 규칙이 `data-page-transition` 을 고르므로 속성을 유지한다.
- storage 의 상세 패널과 calendar 의 AI 채팅 시트: 넓은 화면의 배치와 너비 조절이 서로 다르다. 머리 줄과 닫기 칸만 함께 쓴다.
- 공개 화면의 셸 전체: 머리글, 본문, 바닥글을 순서대로 놓는 것이 전부라 공통 컴포넌트로 만들지 않는다.
