# 테마와 언어의 공통 코드

기준일: 2026-12-25. 테마 전환, 언어 코드, 언어 경로, 번역 문구, 언어 메뉴를 앱 하나에서 함께 쓰게 만드는 작업 문서다. 파일 이름은 [이름과 구조](../structure.md) 의 공통 파일 이름표를 따른다. 이 문서와 다르면 이름과 구조 문서를 따른다.

- 원본 경로는 병합 전 레포 기준이다. 파일의 일부만 옮기는 곳은 어느 부분인지 적었다.
- 체크박스는 합칠 때 잃기 쉬운 동작이다. 구현한 사람이 코드와 화면에서 하나씩 확인하고 체크한다.
- 코드를 읽고 쓴 문서다. 화면과 빌드는 실행하지 않았다. 문구 변환과 문구 타입은 지금 문구 파일로 따로 실행해 확인했고, 그 부분에 결과를 적었다.
- 공통 컴포넌트는 번역 함수를 부르지 않는다. 문구는 사이트가 만들어 속성으로 넘긴다.
- 라이브러리 동작은 설치된 버전에서 확인했다: Next 16.4.6, next-intl 4.17.4, next-themes 0.4.6.

## 만드는 순서

앞의 것이 없으면 뒤의 것을 옮길 수 없다.

1. `src/shared/i18n/locale.ts`, `src/shared/lib/seo/localized-url.ts`
2. `src/shared/i18n/routing.ts`, `src/shared/i18n/navigation.ts`, `src/shared/i18n/rewrite-locale.ts`, `src/shared/proxy/locale-step.ts`
3. 문구 파일, `src/app/i18n/request.ts`, `src/app/i18n/next-intl.d.ts`
4. `src/shared/i18n/client-locale-provider.tsx`, `src/shared/i18n/use-set-locale.ts` 와 두 사이트의 연결 파일
5. `src/shared/ui/radio-menu-group.tsx`, `src/shared/ui/locale-dropdown.tsx`, `src/shared/i18n/use-switch-locale.ts`

테마 파일은 언어와 관계없이 따로 만들 수 있다. `site-providers.client.tsx`, `use-theme-cycle.ts`, `theme-hotkey.client.tsx`, `theme-button.tsx` 순서다.

## 테마 provider

새 파일: `src/shared/providers/site-providers.client.tsx`

이 파일은 조회, 툴팁, 토스트도 함께 감싼다. `SiteTheme` 타입과 기본값(`theme`, system)은 서버의 layout 도 읽으므로 `src/shared/constants/site-theme.ts` 에 둔다. `'use client'` 파일에서 내보낸 상수는 서버에서 값으로 읽을 수 없다. 사이트별 설정 표와 나머지 확인 항목은 [화면 틀 문서](./shell-navigation.md) 의 "화면 도구 provider" 절에 있다. 여기에는 테마에 관한 것만 적는다. 테마만 담은 provider 파일을 따로 만들지 않는다.

원본:

- `apps/blog/lib/providers/app-providers.client.tsx`
- `apps/calendar/shared/ui/theme-provider.tsx`, `apps/calendar/app/layout.tsx`
- `apps/iidx-rank/src/shared/providers/app-providers.tsx`, `apps/iidx-rank/src/shared/constants/ui.ts` 의 테마 상수 두 개
- `apps/keyboard-studio/lib/providers/theme-provider.tsx`, `apps/keyboard-studio/app/layout.tsx`
- `apps/storage/shared/provider/theme-provider.tsx`, `apps/storage/shared/provider/app-ui-provider.tsx`
- `apps/trender/lib/providers/theme-provider.tsx`, `apps/trender/app/layout.tsx`
- `apps/trip/shared/ui/theme-provider.tsx`, `apps/trip/app/[locale]/layout.tsx`
- `apps/badge/public/theme.ts`, `apps/luck/ui/theme.ts`, `packages/theme-script/theme-script.ts`

모양:

```ts
type SiteTheme = { storageKey: string; defaultTheme: 'system' | 'light' | 'dark'; hasHotkey?: boolean }
SiteProviders: FC<PropsWithChildren<{ theme: SiteTheme | null; hasQuery?: boolean; hasTooltip?: boolean; toaster?: ToasterProps }>>
```

사이트에서 받을 것:

- `theme`: iidx-rank 는 `iidx-rank-theme` 와 dark 다. resume 과 scan-cropper 는 `null` 이다. 나머지는 `theme` 와 system 이다.
- `hasHotkey`: calendar 와 trip 만 켠다.

`attribute={['class', 'data-theme']}` 와 `disableTransitionOnChange` 는 모든 사이트가 같으므로 안에 고정한다. `enableSystem` 은 기본값이 system 일 때만 켠다. iidx-rank 는 지금도 시스템 설정을 따르지 않는다.

확인할 것:

- [x] `SiteProviders` 를 사이트 레이아웃에 한 번만 둔다. next-themes 는 바깥에 provider 가 있으면 안쪽 설정을 무시한다
- [ ] iidx-rank 의 저장 키 이름이 개인정보처리방침의 표(`apps/iidx-rank/src/widgets/privacy-policy/privacy-policy.tsx`)와 같다. 상수 하나를 함께 쓴다
- [ ] badge 와 luck 에서 이전에 고른 테마가 이어진다. 저장 키 `theme` 과 값 `light`, `dark` 가 next-themes 의 기본값과 같다
- [ ] `packages/theme-script` 와 `apps/badge/components/layout.tsx`, `apps/luck/ui/layout.tsx` 의 script 태그를 함께 없앴다. next-themes 와 같이 두면 테마를 두 곳에서 바꾼다
- [x] 테마를 쓰는 사이트의 `html` 에 `suppressHydrationWarning` 이 있다
- [x] resume 과 scan-cropper 의 `html` 에 `data-theme='light'` 가 남아 있다. Sharpening 토큰의 기본값은 어두운 쪽이다
- [ ] keyboard-studio 의 3D 플레이트 색과 JSON 편집기 테마가 버튼을 누르면 함께 바뀐다. `mesh-viewer.tsx` 와 `json-editor-panel.tsx` 가 `resolvedTheme` 을 읽는다
- [ ] trip 의 지구본 색이 바뀐다. 지구본은 `html` 요소의 속성만 지켜본다
- [ ] resume 의 토스트 모양을 이전 화면과 비교했다. 지금은 `sonner` 를 직접 쓰고 `richColors` 를 켠다. Sharpening 의 `Toaster` 는 모양이 다르다

## 테마 단축키

새 파일: `src/shared/providers/theme-hotkey.client.tsx`

원본:

- `apps/calendar/shared/ui/theme-provider.tsx` 의 `ThemeHotkey`
- `apps/trip/shared/ui/theme-provider.tsx` 의 `ThemeHotkey`

모양: `ThemeHotkey: FC`

두 파일의 동작이 같다. `SiteProviders` 가 `hasHotkey` 일 때만 그린다. 안에서 `src/shared/hooks/use-keyboard-shortcut.ts` 를 쓴다. 단계가 light 와 dark 둘뿐이라 `use-theme-cycle.ts` 는 쓰지 않는다. 사이트에서 받을 것은 없다.

확인할 것:

- [ ] `input`, `textarea`, `select`, 편집 가능한 요소에서 d 를 눌러도 테마가 바뀌지 않는다
- [x] Ctrl, Alt, Command 와 함께 누르면 무시한다
- [x] d 를 누르고 있어도 한 번만 바뀐다
- [x] 다른 코드가 이미 처리한 키 입력(`defaultPrevented`)은 무시한다
- [x] Caps Lock 이 켜져 있어도 동작한다
- [ ] Shift 와 함께 누르면 바뀌지 않는다. 지금은 바뀐다. 공통 단축키 hook 의 규칙을 따르는 변경이다
- [ ] keyboard-studio 에서 켜지 않았다. 캔버스는 입력 요소가 아니라서 d 를 누를 때마다 테마가 바뀐다

## 테마 전환 버튼

새 파일:

- `src/shared/hooks/use-theme-cycle.ts`
- `src/shared/ui/theme-button.tsx`

원본:

- `apps/blog/features/site-header/theme-cycle-button.client.tsx`
- `apps/keyboard-studio/features/theme/theme-changer.tsx`
- `apps/storage/features/header/theme-cycle-button.tsx`
- `apps/trender/features/theme/theme-changer.tsx`
- `apps/trip/shared/ui/theme-toggle.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx` 의 `ThemeControl` (hook 만 쓴다)
- `apps/badge/components/icon-generator.tsx`, `apps/luck/ui/layout.tsx` 의 버튼 (새 시안으로 다시 만들 때 이 버튼을 쓴다)

모양:

```ts
type ThemeMode = 'system' | 'light' | 'dark'
useThemeCycle(modes: readonly ThemeMode[]): { isHydrated: boolean; currentMode: ThemeMode; nextMode: ThemeMode; cycleTheme: () => void }
ThemeButton: FC<{ options: readonly { mode: ThemeMode; label: string }[]; placeholderLabel?: string } & Pick<ComponentProps<typeof Button>, 'variant' | 'size' | 'className'>>
```

- `label` 은 그 `mode` 로 바꾸는 버튼의 이름이다. blog 의 "테마: 시스템, 누르면 라이트" 는 `mode: 'light'` 의 `label` 이 된다. 함수가 아니라 문자열이라 서버 컴포넌트에서도 넘길 수 있다.
- 단계 목록에 system 이 없으면 저장값이 system 일 때 `resolvedTheme` 을 현재 값으로 쓴다.
- `variant` 의 기본값은 ghost, `size` 의 기본값은 bar-icon 이다.
- 툴팁은 Sharpening 의 `Tooltip` 이다. trip 의 `title` 속성은 뺀다.
- 아이콘은 `lucide-react` 의 Monitor, Sun, Moon 이고 현재 상태를 그린다.
- 하이드레이션 전에는 빈 버튼을 비활성으로 그린다. 확인은 `src/shared/hooks/use-is-hydrated.ts` 로 한다. `placeholderLabel` 을 받으면 그 이름을 붙이고, 받지 않으면 `aria-hidden` 과 `tabIndex={-1}` 로 둔다.

사이트에서 받을 것:

| 사이트 | 단계 | 모양 |
| --- | --- | --- |
| blog | system, light, dark | 머리글 칸 폭과 왼쪽 선을 `className` 으로 |
| keyboard-studio | light, dark | 기본값 |
| storage | light, dark, system | 왼쪽 선을 `className` 으로 |
| trender | light, dark | 기본값 |
| trip | light, dark | `icon-sm`, 계정 메뉴 안에서는 outline |

blog 와 storage 의 순서는 시작점만 다르고 같은 순환이다.

blog 의 지연 로딩은 사용자가 지시한 것이다(`apps/blog/docs/acknowledge/2026-12-16-redesign-v2-implementation.md`). `next/dynamic` 의 `ssr: false` 를 쓰는 `apps/blog/features/site-header/theme-cycle.client.tsx` 와 스피너가 있는 `apps/blog/features/site-header/theme-cycle-placeholder.tsx` 를 `src/features/blog/site-header/` 로 옮기고, 불러오는 대상만 `ThemeButton` 으로 바꾼다. 쓰는 사이트가 하나라 공통 파일로 만들지 않는다.

확인할 것:

- [ ] blog 의 첫 HTML 에 스피너 버튼이 있고 불러온 뒤 실제 버튼으로 바뀐다
- [ ] blog 의 자리표시는 자기 모양을 스스로 정한다. `dynamic` 의 `loading` 은 버튼에 넘긴 속성을 받지 못한다
- [ ] 자리표시 파일이 `theme-button.tsx` 를 가져오지 않는다. 가져오면 지연 로딩이 되지 않는다
- [ ] 불러오는 동안 버튼의 테두리 선이 흐려지거나 깜빡이지 않는다. 비활성 상태에 `disabled:opacity-100` 을 준다
- [ ] storage 는 하이드레이션 전에도 버튼 이름이 "테마" 다. trip 은 그동안 보조기기와 탭 순서에서 빠진다
- [x] 저장값이 system 인 채로 두 단계 버튼을 누르면 지금 보이는 밝기의 반대로 바뀐다
- [ ] blog 의 버튼에 `data-theme-mode` 값(system, light, dark, loading)이 남아 있다. blog 문서가 화면 확인의 기준으로 적은 속성이다
- [ ] trip 의 모바일 상단 막대(`apps/trip/features/app-shell/mobile-top-bar.tsx`)에서 사이드바 색이 유지된다
- [ ] trip 의 계정 메뉴 안에서 버튼을 눌러도 메뉴가 닫히지 않는다
- [ ] trip 의 계정 메뉴에서 툴팁이 열린 채 Esc 를 눌렀을 때의 동작을 확인했다. 툴팁만 닫힐 수 있다
- [ ] iidx-rank 는 사이드바 버튼 모양을 유지하고, 사이드바가 접히면 툴팁이 옆에, 펼치면 위에 나온다
- [ ] storage 의 아이콘은 사이트 전체의 아이콘 교체와 함께 바꾼다. 이 버튼만 먼저 바꾸면 머리글의 아이콘이 섞인다

## 언어 코드와 이름

새 파일: `src/shared/i18n/locale.ts`

원본:

- `apps/iidx-rank/src/shared/constants/locale.ts`
- `apps/iidx-rank/src/shared/lib/seo.ts` 의 `OPEN_GRAPH_LOCALE`
- `apps/storage/shared/constant/locale.ts`
- `apps/storage/shared/i18n/type.ts` 의 `Locale`
- `apps/scan-cropper/src/shared/i18n/locale.ts` 의 `LOCALES`, `Locale`, `LOCALE_NAME`
- `apps/scan-cropper/src/shared/seo/site.ts` 의 `OG_LOCALE`
- `apps/trip/i18n/routing.ts` 의 `AppLocale`, `openGraphLocale`
- `apps/resume/shared/constants/seo.ts` 의 `openGraphLocale` 값

모양:

```ts
LOCALES: readonly ['ko', 'ja', 'en']
type Locale = (typeof LOCALES)[number]
LOCALE_NAME: Record<Locale, string>
LOCALE_OPTIONS: readonly { value: Locale; label: string; lang: Locale }[]
OPEN_GRAPH_LOCALE: Record<Locale, string>
```

- 값을 좁힐 때는 next-intl 의 `hasLocale(LOCALES, value)` 를 쓴다. `isLocale`, `resolveLocale`, `isValidLocale` 은 옮기지 않는다.
- 기본 언어는 이 파일에 두지 않는다. scan-cropper 는 en, trip 과 iidx-rank 는 ko 다.
- 경로를 만드는 함수도 여기에 두지 않는다. `localized-url.ts` 한 곳에 둔다.

사이트에 남길 것:

- resume: 주소와 hub 데이터의 `jp`. `jp` 를 `ja` 로 바꾸는 표를 resume 폴더에 두고 `html` 의 `lang`, hreflang, Open Graph 값을 구할 때만 쓴다.
- scan-cropper: 짧은 이름 EN, KO, JP 와 저장 키 `photo-scanner.locale`. `src/shared/scan-cropper/constants/locale.ts` 에 둔다.

확인할 것:

- [x] storage 에 `LOCALE_HTML_LANG`, `LOCALE_TO_LANG` 같은 변환표가 남아 있지 않다. 코드가 `ja` 이므로 필요 없다
- [ ] trip 에서 모르는 언어의 주소를 열면 404 다. `openGraphLocale` 은 모르는 값에 `ko_KR` 을 줬지만 표로 바꾸면 `undefined` 가 된다. root layout 의 `generateMetadata` 에서는 `notFound()` 를 부르지 않고 `getLocale()` 의 값을 쓴다. 이유는 [구조 문서](../structure.md)의 "주소와 proxy" 에 있다
- [x] trip 의 `createPageMetadata` 가 `locale` 을 `string` 이 아니라 `Locale` 로 받는다
- [ ] trip 의 문구 `common.localeSwitcher.names` 를 지우고 `LOCALE_NAME` 을 쓴다. 세 언어 모두 글자가 같다
- [ ] iidx-rank 가 `Intl.DisplayNames` 로 구하던 현재 언어 이름도 `LOCALE_NAME` 과 같다
- [ ] resume 의 `/jp` 에서 `html` 의 `lang` 이 `ja`, Open Graph 값이 `ja_JP` 다
- [ ] scan-cropper 머리글의 순서가 EN, KO, JP 그대로다. 공통 목록의 순서와 달라 자기 목록을 넘긴다

## 언어별 주소와 hreflang

새 파일: `src/shared/lib/seo/localized-url.ts`

함수 전체와 메타데이터에서 쓰는 방법, 사이트별 접두어 표는 [검색과 메타데이터 문서](./seo-metadata.md) 에 있다. 여기에는 언어 경로를 합칠 때 지킬 것만 적는다.

원본:

- `apps/trip/shared/lib/seo.ts`, `apps/trip/app/sitemap.ts` 의 `alternates`
- `apps/iidx-rank/src/shared/lib/seo.ts` 의 `getLocalizedPath`, `getAbsoluteUrl`, `getLocalizedUrl`, `getLanguageAlternates`
- `apps/scan-cropper/src/shared/i18n/locale.ts` 의 `LOCALE_PATH`, `localizedPath`
- `apps/scan-cropper/src/shared/seo/site.ts` 의 `LOCALE_URL`, `localePageUrl`
- `apps/scan-cropper/src/shared/seo/metadata.ts`, `apps/scan-cropper/src/app/sitemap.ts` 의 언어 목록
- `apps/resume/shared/constants/seo.ts` 의 `LANGUAGE_ALTERNATES`, `getLanguageUrl`

모양:

```ts
getLocalizedPath(site: SiteId, path: string, locale?: Locale): string
getLocalizedUrl(site: SiteId, path: string, options?: { locale?: Locale; origin?: string }): string
getLanguageAlternates(site: SiteId, path: string, options?: { origin?: string }): Record<string, string>
```

기본 언어와 언어별 접두어는 `src/shared/constants/site.ts` 의 사이트 표에서 읽는다. 기본 언어의 접두어를 숨기는 규칙을 코드에 고정하지 않는다. resume 은 기본 언어인 ko 에도 `/ko` 가 붙고 일본어가 `/jp` 다. scan-cropper 는 en 에 접두어가 없다.

확인할 것:

- [x] 루트 경로가 `/en/` 이 아니라 `/en` 이다. trip 은 지금 `/en/` 과 `/ja/` 를 만든다. canonical, hreflang, sitemap 이 함께 바뀌는 의도한 수정이다. trip 의 `apps/trip/tests/shared/seo.test.ts` 에 이 경우를 추가한다
- [x] 인자 순서를 바꿨다. trip 은 경로가 먼저였고 iidx-rank 와 scan-cropper 는 언어가 먼저였다
- [x] 앞에 `/` 가 없는 경로를 고쳐 준다. trip 이 하던 처리다
- [x] 쿼리가 붙은 경로를 넘겨도 쿼리가 남는다. iidx-rank 의 목록이 쓴다
- [x] `x-default` 가 기본 언어의 주소다. resume 은 `/ko` 다
- [x] resume 의 일본어 주소는 `/jp` 이고 hreflang 은 `ja` 다
- [x] 언어가 하나인 사이트는 hreflang 을 내지 않는다
- [x] `server-only` 를 넣지 않았다. scan-cropper 는 브라우저 코드에서도 경로를 만든다
- [x] iidx-rank 의 `apps/iidx-rank/src/shared/lib/__tests__/seo.test.ts` 를 옮겨 통과한다

## 언어 경로 설정과 이동

새 파일:

- `src/shared/i18n/routing.ts`
- `src/shared/i18n/navigation.ts`

원본:

- `apps/iidx-rank/src/shared/i18n/routing.ts`, `apps/iidx-rank/src/shared/i18n/navigation.ts`
- `apps/trip/i18n/routing.ts`, `apps/trip/i18n/navigation.ts`

모양:

```ts
createLocaleRouting(options: { defaultLocale: Locale; localeDetection?: boolean; localeCookie?: boolean; alternateLinks?: boolean }): ReturnType<typeof defineRouting>
routing = createLocaleRouting({ defaultLocale: SHARED_DEFAULT_LOCALE })
{ Link, redirect, usePathname, useRouter, getPathname } // navigation.ts
```

- 언어 목록은 `LOCALES`, 접두어 방식은 `as-needed` 로 고정한다. 기본 언어는 사이트 표의 값과 같아야 한다.
- iidx-rank 와 trip 은 설정값이 같아 `routing` 과 `navigation.ts` 를 함께 쓴다. 공통 파일에 사이트 이름을 쓰지 않도록 두 사이트의 기본 언어 `ko` 를 `routing.ts` 의 상수로 두고, 사이트 표와 같은지 `tests/shared/constants/site.test.ts` 가 비교한다.
- scan-cropper 는 기본 언어가 en 이다. 브라우저 언어 감지, 언어 쿠키, `Link` 머리글을 지금 쓰지 않으므로 셋을 모두 끈다. 이 설정은 `src/shared/proxy/site-proxy-config.ts` 에서 만든다. `navigation.ts` 는 쓰지 않는다.

next-intl 의 `usePathname` 은 경로 맨 앞의 언어 접두어만 뗀다. 서버에서는 `/sites/<사이트>/ko/...` 가 오므로 아무것도 떼지 못하고 브라우저와 값이 달라진다. `navigation.ts` 에서 `src/shared/hooks/use-site-pathname.ts` 로 사이트 경로와 숨긴 기본 언어를 먼저 떼고 그다음 언어 접두어를 뗀 값을 돌려준다.

확인할 것:

- [ ] 세 언어에서 `usePathname` 의 서버 값과 브라우저 값이 같다. 하이드레이션 경고가 없고 현재 메뉴 표시가 깜빡이지 않는다
- [ ] 브라우저 언어가 일본어인 방문자가 한국어로 바꾼 뒤 새로 열어도 한국어다. 언어를 바꿀 때는 next-intl 의 `useRouter` 를 쓴다. 이것이 `NEXT_LOCALE` 쿠키를 함께 고친다
- [x] `NEXT_LOCALE` 이라는 쿠키 이름이 그대로다. iidx-rank 의 개인정보처리방침에 적혀 있다
- [ ] trip 의 `/en` 화면에서 로그인이 필요하면 `/en/login` 으로 간다

## 주소에서 언어 정하기

새 파일:

- `src/shared/i18n/rewrite-locale.ts`
- `src/shared/proxy/locale-step.ts`

`rewrite-locale.ts` 는 언어가 주소에 있는 사이트, `locale-step.ts` 는 쿠키에 있는 storage 의 처리다. 어느 것을 쓸지는 `site-proxy-config.ts` 의 `resolveLocale` 칸이 정한다. proxy 전체의 순서는 [인증 문서](./auth-session.md) 의 "사이트별 proxy" 절에 있다.

원본:

- `apps/iidx-rank/src/proxy.ts`
- `apps/trip/proxy.ts` 의 언어 부분
- `apps/scan-cropper/src/proxy.ts`
- `apps/storage/proxy.ts` 의 언어 부분
- `apps/storage/shared/i18n/index.ts` 의 `detectBrowserLocale`

모양:

```ts
createLocaleRewriter(options: { routing: ReturnType<typeof createLocaleRouting>; redirectStatus?: 307 | 308 }): (request: NextRequest) => LocaleStepResult
createCookieLocaleReader(options: { cookieName: string; defaultLocale: Locale; renamedValues?: Record<string, Locale> }): (request: NextRequest) => LocaleStepResult
```

처리 순서:

1. 공개 주소가 담긴 요청을 바꾸지 않고 next-intl 의 middleware 에 넘긴다. `Link` 머리글을 이 주소로 만들기 때문이다.
2. 결과가 이동이면 `redirect` 로 돌려준다. `redirectStatus` 를 받았으면 상태 코드만 바꾼다.
3. 결과에 rewrite 주소가 있으면 그 경로를, 없으면 요청의 경로를 `pathname` 에 담는다. next-intl 은 `/en` 처럼 접두어가 있는 주소에 rewrite 가 아니라 통과 응답을 준다. rewrite 주소만 보면 영어와 일본어 화면이 열리지 않는다.
4. 경로의 첫 칸에서 언어를 읽는다. `Link` 머리글과 `NEXT_LOCALE` 쿠키는 `responseHeaders` 에 담는다. `x-middleware-` 로 시작하는 Next 의 내부 머리글은 버린다.
5. `proxy.ts` 가 언어를 `x-locale` 요청 머리글에 넣고, 경로 앞에 사이트와 언어를 붙여 마지막 응답을 만든 뒤 `responseHeaders` 를 옮긴다.

사이트에서 받을 것:

- iidx-rank, trip: 공통 `routing`. 이동은 307 이다.
- scan-cropper: 기본 언어 en 인 설정. 이동은 지금처럼 308 이다.
- storage: 쿠키 이름 `storage-locale` 과 요청 머리글 `x-locale`. 주소는 바꾸지 않는다.

확인할 것:

- [x] trip 과 iidx-rank 에서 `/`, `/en`, `/ja` 와 그 아래 화면이 모두 열린다
- [x] `/ko/...` 를 열면 접두어 없는 주소로 이동하고 쿼리가 남는다
- [x] 브라우저 언어가 일본어면 trip 과 iidx-rank 의 첫 방문이 `/ja` 로 간다. scan-cropper 는 이동하지 않는다
- [ ] 응답에 hreflang `Link` 머리글이 있고 주소가 `https` 인 공개 주소다. nginx 가 `X-Forwarded-Proto` 를 넘겨야 한다. scan-cropper 에는 이 머리글이 없다
- [x] `NEXT_LOCALE` 쿠키가 마지막 응답에도 있다
- [ ] 서버 코드는 언어를 `cookies()` 가 아니라 요청 머리글에서 읽는다. `Set-Cookie` 머리글만 옮긴 응답에서는 같은 요청의 `cookies()` 에 새 값이 보이지 않는다
- [x] `/api` 와 점이 있는 파일 주소는 언어 처리를 건너뛴다. trip 의 `/u/<이름>` 은 점이 있어도 언어를 처리한다
- [ ] Server Action 요청에도 언어 요청 머리글이 있다. 시험용 action 은 세 언어에서 화면과 같은 언어로 답했다. trip 은 여행을 만들 때 이 언어로 기본 일정 종류를 저장한다. 영어와 일본어 화면에서 만들어 확인한다
- [ ] trip 에서 언어 이동이 로그인 이동보다 먼저다. 로그인 주소와 돌아올 주소에 언어 접두어가 붙는다
- [ ] trip 의 `/en` 게시판에서 검색해도 영어 화면이 유지된다. 검색 폼의 주소에는 언어 접두어가 없다
- [x] scan-cropper 의 `/en` 과 `/en/pwa?x=1` 이 308 로 이동하고 쿼리가 남는다
- [ ] scan-cropper 의 서비스 워커가 미리 저장하는 `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa` 가 이동 없이 열린다
- [x] storage 는 쿠키의 `jp` 를 `ja` 로 바꾸는 일을 유효성 검사보다 먼저 한다. 순서가 바뀌면 저장한 언어가 브라우저 언어로 덮인다
- [x] storage 의 쿠키는 1년, 경로 `/`, `SameSite=Lax`, 운영에서 `Secure` 다
- [ ] storage 의 언어 판정이 proxy 한 곳에만 있다. 쿠키가 없으면 브라우저의 첫 번째 언어를 보고 ja 와 en 이 아니면 ko 다

## 번역 요청 설정과 문구 타입

새 파일:

- `src/app/i18n/request.ts`
- `src/app/i18n/next-intl.d.ts`

원본:

- `apps/iidx-rank/src/shared/i18n/request.ts`, `apps/iidx-rank/src/shared/i18n/types.d.ts`
- `apps/trip/i18n/request.ts`
- `apps/iidx-rank/next.config.ts`, `apps/trip/next.config.ts` 의 next-intl plugin 경로

모양:

```ts
getRequestConfig(async ({ locale, requestLocale }) => ({ locale: Locale, messages: AbstractIntlMessages, timeZone: string }))
interface AppConfig { Locale: Locale; Messages: typeof iidxRank & typeof trip & typeof storage & typeof scanCropper & { ui: typeof common } }
```

- next-intl 의 요청 설정은 앱에 하나다. proxy 가 넣은 사이트 이름 머리글 `x-site` 로 문구와 시간대를 고른다. 이름은 `src/shared/constants/site.ts` 의 `SITE_REQUEST_HEADER` 를 proxy 와 함께 쓴다. 사이트 폴더를 여러 개 가져오므로 `shared` 가 아니라 `app` 에 둔다.
- 사이트마다 문구의 최상위 모양을 유지한다. 사이트 이름을 한 겹 씌우지 않는다. 이름 없이 부르는 번역 함수가 trip 에 51곳, iidx-rank 에 91곳 있다.
- 언어는 넘겨받은 `locale`, 요청 머리글 `x-locale`, 기본 언어 순서로 정한다. proxy 가 주소의 언어를 `x-locale` 에 넣는다. `requestLocale` 은 next-intl 4.17 에서 사용 중단 표시가 있고, `next/root-params` 는 Server Action 과 Route Handler 에서 오류를 던져 둘 다 쓰지 않는다.
- `/api` 에는 `x-locale` 이 없어 기본 언어가 된다. route 가 다른 언어를 써야 하면 `getTranslations({ locale })` 로 직접 넘긴다.
- 모르는 언어는 기본 언어로 둔다. 404 는 두 사이트의 레이아웃이 처리한다.
- 문구 타입은 네 사이트를 모두 넣어야 한다. 전역 선언이라 storage 와 scan-cropper 가 next-intl 로 바뀌면 두 사이트의 키도 이 타입으로 검사된다.
- 없는 키는 오류가 난다. 다른 사이트의 키를 쓰는 실수는 잡지 못한다.
- 한 사이트의 문구 이름이 다른 사이트의 묶음 이름과 같으면 그 묶음을 쓰는 화면이 타입 검사에서 실패한다. next-intl 은 문자열이기도 한 이름을 묶음으로 받지 않는다. 원래 문구를 모두 넣으면 storage 의 `home`, `save`, `language` 가 여기에 걸린다. `home` 은 iidx-rank 와 scan-cropper 의, 나머지 둘은 scan-cropper 의 묶음 이름이다. 처리는 "번역 문구 파일" 절에 있다.
- 합친 타입에서 `keyof` 로 키를 고르면 다른 사이트의 키가 섞인다. 고를 키를 직접 적는다.

사이트에서 받을 것:

- 시간대: iidx-rank 는 `Asia/Tokyo` 다. trip 은 지금 정하지 않아 서버 시간대를 쓴다. `UTC` 를 적어 고정한다.

확인할 것:

- [ ] iidx-rank 개인정보처리방침의 시행일이 세 언어에서 이전과 같다. 문구 `{date, date, long}` 이 이 설정의 시간대로 날짜를 그린다
- [x] 화면의 HTML 에 다른 사이트의 문구가 실리지 않는다
- [x] 사이트 이름 머리글이 없거나 모르는 값이면 오류를 낸다. 다른 사이트의 문구로 대신하지 않는다
- [x] 브라우저가 보낸 같은 이름의 머리글을 proxy 가 덮어쓴다
- [x] 문구 파일은 고른 사이트와 언어의 것만 불러온다
- [ ] trip 의 `setRequestLocale` 세 곳을 지웠다. 레이아웃과 인쇄 화면 두 곳(`apps/trip/app/[locale]/(print)/trips/[tripId]/print/page.tsx`, `apps/trip/app/[locale]/(print)/s/[slug]/print/page.tsx`)이다
- [ ] `apps/trip/shared/lib/session.ts` 의 `getLocale().catch(...)` 는 남긴다
- [ ] trip 은 문구 키의 타입 검사를 처음 받는다. 번역 함수의 타입을 직접 적은 `apps/trip/shared/lib/message-key.ts`, `apps/trip/widgets/app-shell/app-shell.tsx`, `apps/trip/features/trip-print/trip-print-document.tsx` 를 고쳤다
- [x] `next.config` 에 next-intl plugin 이 하나이고 경로가 `./src/app/i18n/request.ts` 다

## 번역 문구 파일

새 파일:

- `src/shared/messages/common/{ko,ja,en}.json`
- `src/shared/iidx-rank/messages/{ko,ja,en}.json`
- `src/shared/scan-cropper/messages/{ko,ja,en}.json`
- `src/shared/storage/messages/{ko,ja,en}.json`
- `src/shared/trip/messages/{ko,ja,en}.json`

원본:

- `apps/iidx-rank/src/shared/messages/ko.json`, `apps/iidx-rank/src/shared/messages/ja.json`, `apps/iidx-rank/src/shared/messages/en.json` (635개)
- `apps/trip/messages/ko.json`, `apps/trip/messages/ja.json`, `apps/trip/messages/en.json` (1,139개)
- `apps/scan-cropper/src/shared/i18n/messages/en.ts`, `apps/scan-cropper/src/shared/i18n/messages/ko.ts`, `apps/scan-cropper/src/shared/i18n/messages/ja.ts` (245개)
- `apps/storage/shared/i18n/ko.ts`, `apps/storage/shared/i18n/en.ts`, `apps/storage/shared/i18n/jp.ts` (148개)

모양: 언어마다 JSON 하나. 공통 문구는 `ui` 이름 아래에 넣어 사이트 문구와 합친다. `{ ...siteMessages, ui: commonMessages }`

공통 문구에는 공통 컴포넌트의 속성으로 넘길 낱말만 둔다. 세 언어의 글자와 뜻이 모두 같은 것만 올린다. 지금 여기에 드는 것은 아래와 같다.

| 이름 | 한국어 | 일본어 | 영어 | 지금 있는 사이트 |
| --- | --- | --- | --- | --- |
| `cancel` | 취소 | キャンセル | Cancel | iidx-rank, storage, trip |
| `close` | 닫기 | 閉じる | Close | iidx-rank, storage |
| `goHome` | 홈으로 | ホームへ | Go home | scan-cropper, storage |
| `home` | 홈 | ホーム | Home | iidx-rank, storage, trip |
| `language` | 언어 | 言語 | Language | iidx-rank, scan-cropper, storage |
| `loading` | 불러오는 중 | 読み込み中 | Loading | scan-cropper, storage |
| `next` | 다음 | 次へ | Next | storage, trip |
| `notifications` | 알림 | 通知 | Notifications | iidx-rank |
| `pagination` | 페이지 이동 | ページ移動 | Pagination | storage, trip |
| `save` | 저장 | 保存 | Save | iidx-rank, storage, trip |
| `theme` | 테마 | テーマ | Theme | storage, trip |

`notifications` 는 네 사이트의 알림 영역 이름으로 함께 쓴다. iidx-rank 의 `common.notifications` 는 옮기지 않는다.

storage 의 `home`, `save`, `language` 는 옮기지 않고 `ui.home`, `ui.save`, `ui.language` 를 쓴다. 남겨 두면 iidx-rank 와 scan-cropper 화면의 타입 검사가 실패한다. 세 언어의 글자가 공통 문구와 같다.

"다시 시도", "이전", "로그인", "로그아웃", "삭제" 는 한국어가 같아도 영어가 사이트마다 다르다. 표기를 억지로 맞추지 않고 사이트 문구에 둔다. 네 사이트의 최상위 이름에 `ui` 는 없다.

scan-cropper 는 점이 든 평면 키를 중첩 객체로 바꾼다. 앞부분이 겹치는 키가 없어 기계적으로 바꿀 수 있다. 바꾼 문구를 next-intl 로 그린 결과가 지금 함수의 결과와 세 언어에서 모두 같았다.

storage 는 값이 함수인 키 9개를 아래처럼 바꾼다. 영어와 일본어도 같은 변수 이름을 쓴다. 이 모양으로 바꾼 문구와 지금 함수의 결과가 세 언어에서 같았다. 이름에 따옴표나 중괄호가 있는 경우와 1,000이 넘는 수도 넣어 봤다.

```json
{
    "selectedCount": "{count}개",
    "deleteConfirmDescription": "\"{name}\"을(를) 정말로 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.",
    "detailFileType": "{ext} 파일",
    "deleting": "삭제 중... ({current}/{total})",
    "deletePartialFail": "{total}개 중 {failed}개 삭제에 실패했습니다.",
    "themeCycleLabel": "테마: {current} (누르면 {next})",
    "selectItem": "{name} 선택",
    "removeUploadItem": "{name} 목록에서 지우기",
    "uploadSummary": "{failed, plural, =0 {업로드 {finished}/{total}} other {업로드 {finished}/{total} · 실패 {failed}}}"
}
```

옮기지 않는 것:

- storage 의 쓰지 않는 키 13개: `password`, `loginLoading`, `register`, `registerSubtitle`, `registerLoading`, `confirmPassword`, `noAccount`, `hasAccount`, `namePlaceholder`, `exportZip`, `deleteFile`, `errorLoginFailed`, `errorRegisterFailed`
- `apps/storage/shared/i18n/type.ts`, `apps/scan-cropper/src/shared/i18n/messages.ts`, `apps/scan-cropper/src/shared/i18n/translator.ts`

확인할 것:

- [x] 사이트마다 세 언어의 키가 같다. 시험으로 비교한다
- [x] 한 사이트의 문구 이름이 다른 사이트의 묶음 이름과 같으면 시험이 실패한다
- [ ] storage 의 문구를 옮길 때 `home`, `save`, `language` 를 뺐고 화면은 `ui` 의 문구를 쓴다
- [ ] storage 에서 `t.key` 를 `t('key')` 로 바꿨다. `useT` 를 부르는 파일이 37개다
- [ ] storage 에서 번역 객체를 인자로 받던 `apps/storage/entities/drive/error.ts` 와 `apps/storage/entities/drive/query.ts` 가 함수를 받는다
- [ ] storage 에서 키 이름을 값으로 다루던 `apps/storage/widgets/storage/storage-layout.tsx`, `apps/storage/features/landing/feature-section.tsx`, `apps/storage/features/storage/view-toggle.tsx` 의 타입을 고쳤다
- [ ] scan-cropper 에서 키 타입을 쓰던 `error-keys.ts`, `scan-mode-keys.ts`, `adjustment-controls.ts`, `document-scanner.tsx`, `seo-content.tsx`, `pwa-guide.tsx` 를 next-intl 의 키 타입으로 바꿨다. `Parameters<ReturnType<typeof useTranslations<never>>>[0]` 으로 구할 수 있다
- [ ] scan-cropper 의 메타데이터, 구조화 데이터, manifest 는 서버에서 JSON 을 바로 읽는다
- [ ] 자리표시자가 있는 문구에 값을 빠뜨린 곳이 없다. scan-cropper 는 자리표시자를 그대로 보였지만 next-intl 은 오류를 남기고 키 이름을 보인다

## 화면에서 언어를 바꾸는 provider

새 파일:

- `src/shared/i18n/client-locale-provider.tsx`
- `src/shared/i18n/use-set-locale.ts`
- 사이트 연결: `src/shared/storage/providers/storage-locale-provider.client.tsx`, `src/shared/scan-cropper/providers/scan-cropper-locale-provider.client.tsx`

원본:

- `apps/storage/shared/provider/i18n-provider.tsx`, `apps/storage/shared/provider/locale-resolver.tsx`
- `apps/storage/shared/i18n/index.ts`, `apps/storage/shared/i18n/server.ts`
- `apps/scan-cropper/src/shared/i18n/i18n-provider.tsx`, `apps/scan-cropper/src/shared/i18n/i18n-context.ts`, `apps/scan-cropper/src/shared/i18n/use-i18n.ts`

모양:

```ts
ClientLocaleProvider: FC<PropsWithChildren<{ initialLocale: Locale; catalogs: Record<Locale, AbstractIntlMessages>; timeZone: string; onLocaleChange: (locale: Locale) => void }>>
useSetLocale(): (locale: Locale) => void
```

- 공통 provider 는 언어 상태, `html` 의 `lang` 갱신, 문구 선택을 맡는다. 안에서 `NextIntlClientProvider` 를 쓴다. 화면은 `useTranslations` 와 `useLocale` 을 부른다.
- 두 사이트 모두 화면을 옮기지 않고 문구만 바꾼다. storage 는 업로드 상태를, scan-cropper 는 편집 중인 사진을 잃지 않기 위해서다.
- `timeZone` 은 두 사이트 모두 `UTC` 를 넘긴다. next-intl 로 날짜를 그리지 않아 화면에는 영향이 없다. 넘기지 않으면 서버에서 그릴 때 오류가 기록된다.

사이트에서 받을 것:

- storage: 처음 언어는 레이아웃이 proxy 의 `x-locale` 머리글에서 읽어 넘긴다. 바꾼 언어는 쿠키 `storage-locale` 에 쓴다. 쓰기는 `src/shared/lib/write-browser-cookie.ts` 를 쓴다.
- scan-cropper: 처음 언어는 주소에서 온다. 바꾼 언어는 localStorage 의 `photo-scanner.locale` 에 쓴다. 저장된 언어의 주소로 보내는 effect 도 이 연결 파일에만 둔다.

확인할 것:

- [ ] 연결 파일이 문구 JSON 을 직접 가져온다. 서버 레이아웃이 속성으로 넘기면 세 언어의 문구가 HTML 마다 실린다
- [x] 모듈을 불러오는 것만으로 쿠키를 읽거나 쓰지 않는다. storage 는 지금 그렇게 한다. 공통 번들에 섞이면 다른 사이트에도 쿠키가 생긴다
- [ ] storage 에서 업로드 중에 언어를 바꿔도 업로드 목록이 남는다
- [ ] scan-cropper 에서 사진을 편집하는 중에 언어를 바꾸면 문구만 바뀌고 주소와 사진은 그대로다. 사진이 없으면 그 언어의 주소로 이동한다
- [ ] storage 가 서버에서 보내는 HTML 의 `lang` 이 방문자의 언어와 같다. 지금은 문구가 맞아도 `lang` 이 늘 `ko` 로 왔다가 브라우저에서 바뀐다
- [ ] storage 의 첫 방문이 브라우저 언어로 그려진다. 지금도 그렇다. proxy 가 넣은 쿠키를 같은 요청의 `cookies()` 가 읽기 때문이다
- [ ] scan-cropper 에서 저장된 언어로 보낼 때 보던 화면을 유지한다. 지금은 `/pwa` 를 열어도 홈으로 간다. `/pwa` 는 `/ko/pwa` 로 보낸다
- [ ] scan-cropper 의 설치 안내에서 언어를 바꿀 때 이동하기 전에 저장한다. 저장하지 않으면 한국어를 저장한 방문자가 영어를 골라도 한국어로 돌아간다
- [ ] 저장된 언어로 보내는 것은 기본 언어인 en 주소에서만 한다
- [ ] localStorage 를 읽거나 쓸 수 없는 브라우저에서 오류가 나지 않고 이동도 하지 않는다
- [x] provider 밖에서 `useSetLocale` 을 부르면 알아볼 수 있는 오류가 난다

`apps/storage/shared/i18n/server.ts` 는 부르는 곳이 없어 옮기지 않는다.

## 언어 선택 메뉴

새 파일:

- `src/shared/ui/radio-menu-group.tsx`
- `src/shared/ui/locale-dropdown.tsx`
- `src/shared/i18n/use-switch-locale.ts`

`radio-menu-group.tsx` 는 정렬과 상태 필터도 함께 쓴다. 그 사용처는 [목록과 필터 문서](./lists-filters.md) 에 있다.

원본:

- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx` 의 `LanguageMenu`, `LanguageControl`
- `apps/storage/features/header/locale-dropdown.tsx`
- `apps/storage/features/header/user-dropdown.tsx` 의 언어 목록
- `apps/trip/widgets/app-shell/locale-switcher.tsx`
- `apps/trip/features/app-shell/user-menu.tsx` 의 언어 목록
- `apps/scan-cropper/src/shared/ui/language-switcher.tsx`, `apps/scan-cropper/src/shared/ui/segmented-control.tsx`

모양:

```ts
RadioMenuGroup<T extends string>(props: { value: T; options: readonly { value: T; label: ReactNode; lang?: string }[]; onChange: (value: T) => void; 'aria-label'?: string; 'aria-labelledby'?: string })
LocaleDropdown: FC<PropsWithChildren<{ value: Locale; onChange: (locale: Locale) => void; label: string; isPending?: boolean } & Pick<ComponentProps<typeof DropdownMenuContent>, 'align' | 'side' | 'className'>>>
useSwitchLocale(): { isPending: boolean; switchLocale: (locale: Locale) => void }
```

- `LocaleDropdown` 의 `children` 이 여는 버튼이다. 목록은 `LOCALE_OPTIONS` 로 그린다.
- 계정 메뉴 안에 언어 목록을 넣는 storage 와 trip 은 `RadioMenuGroup` 을 바로 쓴다.
- `useSwitchLocale` 은 iidx-rank 의 구현을 옮긴다. 쿼리를 지키고 transition 으로 감싼다. `navigation.ts` 를 쓰므로 iidx-rank 와 trip 전용이다.

사이트에서 받을 것:

- iidx-rank: 사이드바 버튼과 현재 언어 이름. 사이드바가 접히면 아이콘만 보인다. 위로 열리고 앞쪽에 맞춘다. `useSwitchLocale` 의 `isPending` 을 넘긴다.
- storage: 지구본 아이콘 버튼. 끝에 맞춘다. `useSetLocale` 을 넘긴다.
- trip: 언어 이름이 보이는 `CellButton`. 좁은 화면에서는 아이콘만 보인다. `useSwitchLocale` 을 넘긴다.
- scan-cropper: 메뉴로 바꾸지 않는다. 배치를 유지하기로 정했다(`docs/acknowledge/2026-12-23-sharpening-direction.md`). `src/shared/ui/segmented-control.tsx` 를 쓰고 항목마다 보이는 글자 EN, KO, JP 와 `ariaLabel` 을 넘긴다.

확인할 것:

- [ ] 지금 고른 언어를 다시 골라도 `onChange` 가 불리지 않는다. Radix 는 같은 값이어도 부르므로 `RadioMenuGroup` 안에서 한 번 막는다
- [ ] iidx-rank 는 언어를 바꾸는 동안 여는 버튼이 비활성이다
- [x] 언어를 바꿔도 주소의 쿼리가 남는다. 같은 이름이 여러 번 있는 쿼리도 남는다. trip 은 지금 쿼리를 버리므로 함께 고쳐진다
- [ ] trip 의 공개 머리글 메뉴에 현재 언어 표시가 생겼다. 지금은 보통 항목이라 표시가 없다
- [ ] 항목마다 `lang` 속성이 있다. storage 만 하던 일이다
- [ ] 여는 버튼의 이름이 남아 있다. trip 은 "언어 선택", iidx-rank 는 현재 언어를 담은 문장, storage 는 "언어" 다
- [ ] storage 의 계정 메뉴에서 보이는 "언어" 글자가 `aria-labelledby` 로 목록과 이어진다
- [ ] scan-cropper 는 머리글에서 한 번 눌러 바꾸고 현재 언어가 늘 보인다
- [ ] scan-cropper 의 버튼 이름이 English, 한국어, 日本語 로 읽히고 고른 언어를 보조기기가 알 수 있다
- [ ] scan-cropper 에서 고른 항목을 다시 눌러도 선택이 풀리지 않는다
- [ ] scan-cropper 의 홈과 설치 안내 두 화면에서 머리글 높이와 줄바꿈이 390px 폭에서도 이전과 같다

## 전역 404 와 오류 화면

새 파일:

- `src/app/global-not-found.tsx`
- `src/app/global-error.tsx`
- `src/app/global-fallback.css`

원본:

- `apps/iidx-rank/src/app/global-not-found.tsx`, `apps/iidx-rank/src/features/not-found-notice/not-found-notice.tsx`
- `apps/blog/app/global-error.tsx`

모양:

```ts
GlobalNotFound: FC
GlobalErrorPage: FC<{ error: unknown; retry: () => void }>
```

Next 는 두 파일을 앱 최상위에서만 찾는다. 그래서 하나씩만 두고 특정 사이트의 이름, 문구, 글꼴, 테마 설정을 넣지 않는다. 사이트별 404 와 나머지 확인 항목은 [화면 틀 문서](./shell-navigation.md) 와 [폼과 안내 문서](./forms-feedback.md) 에 있다. 여기에는 테마와 언어에 관한 것만 적는다.

두 파일은 레이아웃 없이 그려지므로 `SiteDocument` 와 `SiteProviders` 를 직접 쓴다. 저장 키는 기본값인 `theme`, 기본 테마는 system 이다.

사이트에서 받을 것은 없다.

확인할 것:

- [x] 두 파일에 iidx-rank 의 저장 키와 dark 기본값이 없다
- [x] 시스템이 어두운 테마일 때 두 화면의 글자가 읽힌다. resume 과 scan-cropper 에서 난 오류도 이 화면으로 나온다
- [ ] iidx-rank 의 없는 주소가 그 언어의 문구와 dark 테마로 나온다. 세 언어를 함께 싣던 `not-found-notice.tsx` 는 지운다
- [ ] iidx-rank 404 의 제목이 남아 있다. `[locale]/not-found.tsx` 로 옮긴다
- [ ] resume 에서 목록에 없는 언어 주소도 404 다. `apps/resume/app/[lang]/layout.tsx` 는 `dynamicParams` 가 꺼져 있어 `[...rest]` 까지 오지 않을 수 있다
- [x] `next.config` 에 `experimental.globalNotFound` 가 있다

## 따로 두면서 고칠 것

합치지 않지만 옮기면서 함께 고쳐야 하는 파일이다.

calendar 문구(`apps/calendar/shared/lib/i18n.ts`):

- [ ] 화면 문구는 `src/shared/calendar/messages/` 로 옮긴다. 함수로 된 값이 있고 번역 provider 를 쓰지 않으므로 TypeScript 파일로 둔다
- [ ] 알림과 검증 문구는 `src/entities/hub-calendar` 안에 한국어로 둔다. calendar 와 gumyo 가 함께 쓰는 코드는 사이트 폴더를 가져올 수 없다. 자세한 것은 [일정 문서](./calendar-schedule.md) 에 있다
- [ ] 타입은 `typeof ko` 에서 구하고 `apps/calendar/entities/calendar/types.ts` 의 `CalendarLocale` 을 지운다. 지금은 `shared` 가 `entities` 의 타입을 가져온다
- [ ] `apps/calendar/shared/hooks/use-calendar.ts` 도 `entities` 의 타입을 가져오므로 `shared` 밖으로 옮긴다
- [ ] 영어와 일본어의 화면 문구는 시험에서만 쓴다. 한국어만 쓰기로 정했으므로 지운다

resume 의 언어별 문자열(`apps/resume/shared/lib/localized.ts`):

- [ ] `localizedFrom` 과 `withLangValue` 를 `src/entities/web-resume/localized-text.ts` 로 옮긴다. 관리 화면의 이력서 편집도 같은 데이터를 다룬다
- [ ] 손으로 적은 타입 대신 `apps/resume/entities/web-resume/web-resume.type.ts` 의 `localizedTextSchema` 를 내보내 `z.infer` 로 구한다
- [ ] 키는 `ko`, `en`, `jp` 그대로다

resume 의 언어 링크(`apps/resume/widgets/layout/go-to-top.tsx` 의 링크 묶음):

- [ ] `src/features/resume/language-switch/` 로 나누고 현재 언어를 속성으로 받는다. 주소의 첫 칸을 그대로 읽으면 서버에서는 `sites` 가 나온다
- [ ] 링크 이름은 `LOCALE_NAME` 으로 만들고 현재 언어에 `aria-current` 를 붙인다
- [ ] 맨 위로 버튼과 겹치지 않는다. 지금은 한 묶음으로 쌓여 있다
- [ ] 인쇄한 모양이 이전과 같다

trip 의 번역 키 처리(`apps/trip/shared/lib/message-key.ts`):

- [ ] `src/shared/trip/lib/message-key.ts` 로 옮긴다. 접두사 목록에서 맞는 문구가 없는 `trip.toast.` 와 `userState.toast.` 를 뺀다. `toasts.` 는 화면이 번역 함수를 바로 부르므로 넣지 않는다
- [ ] `isMessageKey` 를 타입 가드로 바꾼다. 키 타입은 `Parameters<ReturnType<typeof useTranslations<never>>>[0]` 이다. 이 모양이 타입 검사를 통과하는 것을 확인했다
- [ ] 부르는 쪽은 지금처럼 이름 없는 `useTranslations()` 를 넘긴다

trip 의 레이아웃(`apps/trip/app/[locale]/layout.tsx`):

- [ ] `src/app/sites/trip/[locale]/layout.tsx` 로 옮기고 `SiteProviders`, `routing`, `OPEN_GRAPH_LOCALE` 을 쓴다
- [ ] `MotionProvider`, JSON-LD, `themeColor` 값은 그대로 둔다
- [ ] `@vercel/analytics` 와 `@vercel/speed-insights` 를 지운다

시험과 점검 도구:

- [ ] `apps/trip/tests/setup.ts`, `apps/trip/tests/features/app-shell/user-menu.test.tsx`, `apps/trip/tests/widgets/app-shell/public-header-actions.test.tsx` 의 모의 경로를 새 이름으로 바꾼다
- [ ] `apps/storage/tests/shared/i18n/index.test.ts` 와 `apps/storage/tests/shared/i18n/completeness.test.ts` 는 세 언어의 키 비교만 남긴다
- [ ] `apps/calendar/tests/features/calendar/lib/i18n.test.ts` 를 남긴 문구에 맞춰 고친다
- [ ] storage 의 화면 점검 도구(`apps/storage/docs/utils/sharpening-visual-qa`)가 쿠키 값 `ja` 를 쓴다. 지금은 `jp` 를 기대한다. 테마 저장 키 `theme` 은 그대로라 calendar 와 storage 의 도구에서 고칠 것이 없다

## 화면이 바뀌는 곳

합치면서 방문자에게 보이는 변화다. 사용자에게 알리고 화면으로 확인한다.

- 테마 버튼의 아이콘이 현재 상태를 그린다. trip 과 iidx-rank 는 지금 바뀔 상태를, trender 와 keyboard-studio 는 고정된 그림을 보인다.
- trender 와 keyboard-studio 의 테마 버튼에 툴팁이 생긴다. trip 은 브라우저 기본 툴팁이 Sharpening 툴팁으로 바뀐다.
- trip 의 언어 메뉴에 현재 언어 표시가 생긴다.
- iidx-rank 의 언어 메뉴에서 "KO · 한국어" 가 "한국어" 로 바뀐다.
- storage 의 언어 순서가 한국어, 日本語, English 로 바뀐다. 지금은 English 가 두 번째다.
- scan-cropper 의 언어 버튼이 밑줄 글자에서 Sharpening 의 묶음 버튼으로 바뀐다. 자리와 누르는 횟수는 같다.
- iidx-rank 의 없는 주소 화면이 세 언어 묶음에서 그 언어 하나로 바뀐다.
- calendar 와 trip 에서 Shift 와 d 를 함께 누르면 테마가 바뀌지 않는다.

두 단계 버튼을 쓰는 사이트는 한 번 바꾸면 시스템 설정으로 돌아갈 방법이 없다. 지금과 같은 동작이다. `options` 에 system 을 더하면 해결된다.

## 합치지 않는 것

- **사이트별 번역 문구**: 업로드, 여행, 기록, 사진 편집처럼 그 사이트만 쓰는 문구다. 형식만 next-intl 로 맞춘다.
- **calendar 의 화면 문구**: 언어 전환이 없어 번역 provider 가 필요 없다.
- **resume 의 언어별 문자열 함수**: 화면 번역이 아니라 hub 에 저장하는 데이터를 고치는 함수다.
- **resume 의 언어 링크**: 배치를 유지하는 이력서 화면이고, 메뉴가 아니라 주소로 가는 링크다.
- **trip 의 번역 키 처리**: 오류를 번역 키로 던지는 사이트가 trip 뿐이다. iidx-rank, storage, scan-cropper 는 오류 코드를 정해진 키로 바꾼다.
- **사이트의 root layout**: 메타데이터, provider 순서, `body` 클래스가 사이트마다 다르다. 합치면 분기 속성만 늘어난다.
- **blog 의 지연 로딩과 자리표시**: 쓰는 사이트가 blog 하나다.
- **iidx-rank 의 테마 버튼 모양**: 사이드바 메뉴 버튼이라 `ThemeButton` 으로 그릴 수 없다. hook 만 함께 쓴다.
- **scan-cropper 의 언어 버튼**: 메뉴로 바꾸면 한 번에 바꿀 수 없고 현재 언어가 보이지 않는다.
- **scan-cropper 의 저장된 언어로 보내기**: 다른 사이트는 proxy 나 쿠키가 처음 언어를 정한다.
- **resume 과 scan-cropper 의 테마 전환**: 두 사이트는 밝은 테마로 고정한다.
