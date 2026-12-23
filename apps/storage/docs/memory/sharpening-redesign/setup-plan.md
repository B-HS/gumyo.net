# storage 에 Sharpening 패키지 설치 · 테마 · 전역 프로바이더 연결 계획 (조사 결과, 미실행)

> 2026-12-14 계획이다. tarball 설치는 npm 의 `@sharpening/core` 설치로 대체됐고 코드는 `apps/storage` 로 옮겼다. 지금 상태는 [PROCESS.md](../../PROCESS.md) 작업 6 · 7 에 있다.

작성일 2026-12-14. 대상 저장소 `/Users/hyunseokbyun/development/Storage`, 브랜치 `vercel`(HEAD `e7eadb4`). 선례는 `/Users/hyunseokbyun/development/mail/docs/memory/sharpening-redesign/setup-plan.md` · `foundation-theme.md` 이고, 결정 정본은 [../../acknowledge/2026-12-14-sharpening-redesign.md](../../acknowledge/2026-12-14-sharpening-redesign.md) 의 D-1 ~ D-10 이다.

이 문서는 계획만 담는다. 설치 · 빌드 · 타입체크 · 테스트 · 개발 서버는 한 번도 실행하지 않았다(읽기 전용 조사와 `git grep` · `tar -tzf` · tarball 을 scratchpad 에 풀어 읽기만 함). 확인하지 못한 것은 "미확인"으로 적었고 9절에 모았다.

---

## 0. 한눈에 보는 결론

| 항목 | 결론 |
| --- | --- |
| 설치 | tarball 3개(`css` · `scrollbar-toc` · `shadcn` 0.1.0)를 `vendor/sharpening/` 에 커밋하고 `dependencies` 에 `./vendor/sharpening/<파일>.tgz` 로 손으로 넣는다. `.gitignore` 가 `vendor` · `*.tgz` 를 막지 않는다(`git check-ignore -v` 가 두 경로 모두 exit 1) |
| 새 의존성 · 갱신 | `lucide-react`(storage `bun.lock` 에 0건, 지금 최신 1.91.0), `radix-ui` ^1.6.2 -> ^1.8.4, `tailwindcss` · `@tailwindcss/postcss` ^4.3.2 -> ^4.3.5. 값은 `bun info` 로 읽은 2026-12-14 시점의 최신이다 |
| 나중에 지울 의존성 | `tw-animate-css`, `shadcn`(CLI 패키지, `globals.css` 의 `shadcn/tailwind.css` 용), `@radix-ui/react-scroll-area`(`shared/ui/scroll-area.tsx` 뿐). 지금은 지우지 않는다 |
| 유지 | `next-themes`(이미 설치돼 있지만 import 0건이었음, 이번에 처음 쓴다), `class-variance-authority` · `clsx` · `tailwind-merge`(Sharpening peer 이자 `shared/util/utils.ts` 가 씀), `sonner`(2.0.7 이 peer `^2.0.0` 을 만족), `@phosphor-icons/react`(D-5), `framer-motion`(랜딩) |
| `globals.css` | 색 변수 · `@theme inline` · `@custom-variant dark` · `@layer base` · 전역 스크롤바 숨김을 모두 지우고 Sharpening import 5줄 + 전환기 import 2줄만 남긴다(2절). 스크롤바 숨김은 Sharpening `reset` 이 `html` · `body` 에 이미 걸므로 따로 두지 않는다 |
| 테마 | `<html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>`. `class` · `data-theme` 는 서버가 넣지 않고 next-themes 가 넣는다(mail `foundation-theme.md` 4절과 같은 결정). `ThemeProvider` 는 `<Suspense>` 바깥에 둔다 |
| 글꼴 | `next/font/local` 두 개와 `public/fonts/*.woff2`(2.4 MB)를 지우고 Sharpening 글꼴 목록을 쓴다. `--font-korean` 은 어디서도 쓰이지 않는 죽은 변수다 |
| 전역 프로바이더 | 새 클라이언트 파일 `shared/provider/app-ui-provider.tsx` 하나에 `TooltipProvider`(200ms) · `VirtualScroll mode='window'` · `GoToTop` · `Toaster` 를 모은다. `GoToTop` 라벨을 로케일별로 주려면 i18n 키 `goToTop` 이 필요하므로 `I18nProvider` 안쪽에 둔다 |
| CSP(`proxy.ts`) | 바꿀 것 없음. 막히는 것 없음(6절) |
| 테스트 | 테스트가 `shared/ui` · 화면 컴포넌트를 import 하는 곳 0건. 영향받는 테스트 없음. 새 i18n 키를 더하면 `tests/shared/i18n/completeness.test.ts` 가 세 로케일 동기화를 확인한다 |
| 커밋 | 3개: (1) 의존성, (2a) 테마 · 글꼴, (2b) 전역 프로바이더(8절). 정리(3)는 화면 교체 뒤 |

사용자에게 보이는 동작 변화(재디자인 전 단계에서 이미 나타남): 기본 테마가 시스템 설정 따름(지금은 라이트 고정이라 다크 OS 에서는 다크로 바뀜), 본문 기본 글자 12px(reset), 글꼴이 M PLUS 1 Code 에서 시스템 글꼴로, `toast()` 호출(6개 파일, 17줄)이 처음으로 화면에 나타남(지금 `<Toaster />` 없음), 툴팁 지연 200ms(단 `StorageLayout` 안쪽 provider 는 화면 교체 때까지 0ms 로 남음), 스크롤 위치 표시가 상호작용되는 새 막대로 바뀜.

---

## 1. 설치

### 1-1. tarball 확인과 복사

원본 `/Users/hyunseokbyun/development/sharpning/dist/packages/` 의 세 파일(빌드 시각 모두 2026-12-13 17:26, 크기 css 16046 · scrollbar-toc 12434 · shadcn 214477 바이트).

확인한 것:

- sha256 이 mail 의 `vendor/sharpening/` 사본과 같다(직접 `shasum -a 256` 으로 비교함).

| 파일 | sha256 |
| --- | --- |
| `sharpening-css-0.1.0.tgz` | `8399c4f28165c0bd4052a604e3720d386d396e5040693d536f85cc6f3df50ee9` |
| `sharpening-scrollbar-toc-0.1.0.tgz` | `ad08e5e04c0526572ed1ea5c8e4c5d124cf24f412f9498585b41ca7b63d5cb51` |
| `sharpening-shadcn-0.1.0.tgz` | `7bab00265f9fdd5b0f4506afe7d2d27c104c97c9da30e2d1f41f95b9ce6c0677` |

- `tar -tzf sharpening-scrollbar-toc-0.1.0.tgz` 에 `package/dist/dom/render-items.js` 가 있다(커밋 `2bdc066` 이후 빌드).
- shadcn tarball 을 scratchpad 에 풀어 읽음: `dist/components/*.js` 첫 줄이 `'use client';`(toast · tooltip · virtual-scroll · go-to-top 모두), 내부 import 는 `'../lib/cn.js'` 같은 상대 `.js`, `package.json` `exports` 의 `./components/*` 가 `types` 와 `default` 를 `dist/components/*` 로 푼다, `peerDependencies` 는 `@sharpening/css ^0.1.0`, `@sharpening/scrollbar-toc ^0.1.0`, `class-variance-authority ^0.7.1`, `clsx ^2.1.1`, `lucide-react ^1.0.0`, `radix-ui ^1.0.0`, `react ^19`, `sonner ^2.0.0`, `tailwind-merge ^3.0.0`.
- scrollbar-toc `package.json` 에 `scripts.prepare: "bun run build"`, `files: ["dist", "LICENSE"]`. tarball 에는 `dist` 만 있어 설치 때 `prepare` 가 도는지는 미확인(mail 락은 `"hasInstallScript": true` 로 기록되고 설치는 통과했다). storage `package.json` 에는 `trustedDependencies` 가 없고, 넣지 않는다.

```bash
cd /Users/hyunseokbyun/development/Storage
mkdir -p vendor/sharpening
cp /Users/hyunseokbyun/development/sharpning/dist/packages/sharpening-css-0.1.0.tgz \
   /Users/hyunseokbyun/development/sharpning/dist/packages/sharpening-scrollbar-toc-0.1.0.tgz \
   /Users/hyunseokbyun/development/sharpning/dist/packages/sharpening-shadcn-0.1.0.tgz \
   vendor/sharpening/
shasum -a 256 vendor/sharpening/*.tgz
git check-ignore -v vendor/sharpening/sharpening-css-0.1.0.tgz; echo "exit=$? (1 이면 무시되지 않음)"
```

`.gitignore` 내용(확인함): `node_modules` · `.next` · `*.pem` · `.env*.local` · `*.tsbuildinfo` · `next-env.d.ts` · `.agents` · `.claude` 등이고 `vendor` · `*.tgz` · `dist` 규칙은 없다. 전역 excludes 파일은 설정돼 있지 않다(`core.excludesfile` 비어 있음).

### 1-2. package.json 에 손으로 넣을 줄과 위치

`dependencies` 에서 `"@radix-ui/react-scroll-area": "^1.2.14",` 다음 줄, `"@tanstack/react-query"` 앞(알파벳 순서상 `@radix-ui` < `@sharpening` < `@tanstack`)에 세 줄을 넣는다. mail 과 bblog 가 같은 표기를 쓴다(mail `package.json` 18 ~ 20줄에서 확인).

```json
"@sharpening/css": "./vendor/sharpening/sharpening-css-0.1.0.tgz",
"@sharpening/scrollbar-toc": "./vendor/sharpening/sharpening-scrollbar-toc-0.1.0.tgz",
"@sharpening/shadcn": "./vendor/sharpening/sharpening-shadcn-0.1.0.tgz",
```

`bun add ./vendor/...` 가 `package.json` 에 `file:` 접두를 붙여 기록하는지는 미확인이라 손 편집으로 mail 과 같은 결과를 보장한다.

### 1-3. 실행할 bun 명령 순서

```bash
bun install
bun add lucide-react radix-ui@latest
bun add -d tailwindcss@latest @tailwindcss/postcss@latest
git diff package.json
```

- 각 명령 뒤에 `git diff package.json` 으로 세 줄이 `./vendor/...` 그대로인지, 의도하지 않은 줄이 바뀌지 않았는지 본다.
- `bun add` 는 `^` 범위로 기록한다. 기대 값: `lucide-react ^1.91.0`, `radix-ui ^1.8.4`, `tailwindcss ^4.3.5`, `@tailwindcss/postcss ^4.3.5`(`bun info` 값, 설치 시점에 더 새 버전이 있으면 그것).
- `lucide-react` 는 Sharpening 컴포넌트가 import 한다(`ArrowUp` · `X` · `ChevronDown` 등). peer 자동 설치에 맡기지 않고 직접 선언한다(mail D-1 과 같음).
- `radix-ui` 갱신 근거: Sharpening devDependency 가 `^1.8.1`, mail 이 1.8.4 로 검증됐다. storage 의 `shared/ui` 가 `radix-ui` 에서 가져오는 이름은 `AlertDialog` · `Avatar` · `Checkbox` · `ContextMenu` · `Dialog` · `DropdownMenu` · `Label` · `Separator` · `Slot` · `Tooltip` · `VisuallyHidden`(`git grep -n "from 'radix-ui'"` 로 열거)이고, mail 의 설치된 `radix-ui` 1.8.4 `dist/index.d.ts` 에 `VisuallyHidden` · `Slot` 이 있다. 나머지 이름과 `shared/ui` 타입이 깨지지 않는지는 `bunx tsc --noEmit` 으로 본다(미확인).
- `tailwindcss` 갱신 근거: Sharpening 이 `inset-s-*` · `inset-e-*`(4.2+)를 쓰고 검증된 최소가 4.3.3 이다. storage 는 지금 4.3.2.
- `next-themes` 는 `package.json` 에 `^0.4.6`, `node_modules/next-themes` 0.4.6 으로 이미 있다. `git grep next-themes -- '*.ts' '*.tsx'` 0건이라 지금까지 쓰이지 않았다.

### 1-4. 의존성 후보 표 (사용처 `git grep` 근거)

| 패키지 | 사용처 | 판단 |
| --- | --- | --- |
| `lucide-react` | 없음(`bun.lock` 에도 0건) | 추가. Sharpening 컴포넌트가 import 함 |
| `radix-ui` | `shared/ui/{alert-dialog,avatar,badge,breadcrumb,button,checkbox,context-menu,dialog,dropdown-menu,label,separator,sheet,tooltip}.tsx`, `features/storage/{create-folder,rename}-dialog.tsx`(`VisuallyHidden`) | 갱신. Sharpening 도 같은 패키지를 peer 로 쓴다. 사본이 하나여야 Tooltip 컨텍스트가 공유된다(`bun pm ls --all` 로 확인) |
| `tailwindcss` · `@tailwindcss/postcss` | `postcss.config.mjs` | 갱신 |
| `sonner` | `toast` import 6개 파일(`entities/drive/query.ts`, `features/mypage/profile-card.tsx`, `features/storage/{action-bar,file-context-menu}.tsx`, `shared/provider/auth-provider.tsx`, `widgets/storage/storage-layout.tsx`), 호출 17줄, `<Toaster />` 0건(합의 문서는 7개 파일이라 적었으나 `git grep "from 'sonner'"` 는 6개 파일) | 유지. 갱신 불필요(Sharpening devDependency 2.0.8, peer 는 `^2.0.0`) |
| `tw-animate-css` | `app/globals.css` import 뿐. `animate-in` · `fade-in-0` · `zoom-in-95` · `slide-in-from-*` 클래스는 `shared/ui/{alert-dialog,context-menu,dialog,dropdown-menu,sheet,tooltip}.tsx` 6개 파일에서만 쓴다(그 밖 0건) | 정리 단계에서 삭제 |
| `shadcn` | `app/globals.css` 의 `shadcn/tailwind.css` import 뿐(`skills-lock.json` · `components.json` 은 도구 메타). 이 파일은 `data-open:` · `data-closed:` · `data-checked:` · `data-disabled:` 등 커스텀 변형, `no-scrollbar` · `scroll-fade` 유틸을 정의하고(`node_modules/shadcn/dist/tailwind.css` 에서 확인) 쓰는 곳은 `shared/ui/{alert-dialog,checkbox,context-menu,dialog,dropdown-menu,separator,sheet,tooltip}.tsx` 8개 파일뿐 | 정리 단계에서 삭제 |
| `@radix-ui/react-scroll-area` | `shared/ui/scroll-area.tsx` 뿐(소비처 `features/storage/file-detail-panel.tsx`, `file-tree/file-tree.tsx`) | 화면 교체로 `shared/ui/scroll-area.tsx` 가 사라진 뒤 삭제. `radix-ui` 1.6.2 의 락 항목에 `@radix-ui/react-scroll-area 1.2.14` 가 들어 있어 삭제해도 `radix-ui` 쪽은 남는다 |
| `class-variance-authority` | `shared/ui/{badge,button}.tsx` | 유지(Sharpening peer) |
| `framer-motion` | `features/landing/*` 3개 | 유지(범위 밖) |
| `@phosphor-icons/react` | 앱 코드 다수 | 유지(D-5) |

`@sharpening/native` 는 넣지 않는다(mail 과 같음).

### 1-5. 락파일 주의점

- storage `bun.lock` 머리: `"lockfileVersion": 1`, `"configVersion": 1`(확인함). mail 은 `configVersion 0`, bblog 는 1 이라 storage 는 bblog 와 같은 상태다. 로컬 bun 1.4.5 로 설치해도 `configVersion` 이 바뀔 이유가 없지만 설치 뒤 `grep -nE '"(lockfileVersion|configVersion)"' bun.lock` 으로 1 · 1 인지 확인한다.
- `node_modules/.bun` 이 없다(`ls` 오류 확인) 즉 hoisted 레이아웃이다. Sharpening `theme.css` 가 `@import '@sharpening/css/tokens.css'` 를 패키지 위치에서 풀기 때문에 `@sharpening/css` 가 `node_modules/@sharpening/css` 에 있어야 한다. 설치 뒤 `ls node_modules/@sharpening/css/tokens.css node_modules/@sharpening/shadcn/theme.css node_modules/@sharpening/shadcn/dist/components/toast.js` 로 확인한다.
- 락 항목은 mail 과 같은 모양(`"@sharpening/css": ["@sharpening/css@./vendor/sharpening/sharpening-css-0.1.0.tgz", {}, "sha512-..."]`, `scrollbar-toc` 는 `{ "hasInstallScript": true }`)이 된다. tarball 이 mail 사본과 같으므로 sha512 도 같을 것이다(mail `bun.lock` 442 ~ 446줄의 값과 대조 가능, 미확인).
- 설치 · 갱신 · 제거 뒤마다 `lockfileVersion` 이 1 인지 본다. 커밋 뒤 깨끗한 사본 확인은 `git worktree` 를 쓰지 않고 읽기 전용 `git archive` 로 한다.

```bash
CHECK_DIR="$(mktemp -d)"
git archive HEAD | tar -x -C "$CHECK_DIR"
(cd "$CHECK_DIR" && bun install --frozen-lockfile; echo "exit=$?"; diff -q bun.lock <(git -C /Users/hyunseokbyun/development/Storage show HEAD:bun.lock) && echo "lock unchanged")
rm -r "$CHECK_DIR"
```

기대: `exit=0`, `lock unchanged`.
- Vercel: `.vercel` 디렉터리가 없고 Vercel 프로젝트의 Install Command · Root Directory · bun 버전은 미확인이다. D-9 에 따라 push 하지 않으므로 이번 작업에서 Vercel 빌드는 확인하지 않는다. `./vendor/...` 상대 경로는 저장소 루트가 프로젝트 루트여야 풀린다.

---

## 2. globals.css

### 2-1. 지금 파일에서 지우는 블록과 근거 (현재 138줄)

| 줄 | 블록 | 근거 |
| --- | --- | --- |
| 5 | `@custom-variant dark (&:is(.dark *))` | `theme.css` 가 `@custom-variant dark (&:is(.dark *, [data-theme='dark'] *, :root:not([data-theme='light']):not(.light) *))` 를 정의한다. 두 번 정의하면 충돌한다 |
| 7 ~ 48 | `@theme inline { ... }` | `theme.css` 가 같은 이름을 전부 `--sp-*` 로 매핑한다: `--color-{background,foreground,card,popover,primary,secondary,muted,accent,destructive,border,input,ring}(-foreground)`, `--color-sidebar*`, `--color-chart-1..5`(storage 목록의 모든 이름이 theme 에 있음을 줄 단위로 대조함). 반경은 `--radius-sm/md` = 컨트롤 2px, `--radius-lg..3xl` = 구조 0px 로 다시 매핑되고 `--radius-4xl` 은 없어지는데 `git grep rounded-4xl` 0건이다. `--font-sans: var(--font-sans)`(자기 참조)와 `--font-heading` 은 `--font-sans: var(--sp-font-sans)`, `--font-heading: var(--sp-font-sans)` 로 대체된다. `font-heading` 클래스를 쓰는 `shared/ui/{alert-dialog,card,dialog,sheet}.tsx` 는 계속 동작한다 |
| 50 ~ 83 | `:root { --background: oklch(...) ... --radius: 2px ... }` | `tokens.css` 가 `:root` · `[data-palette='neutral'][data-theme='dark']`(다크 기본) · `[data-theme='light'], .light, [data-palette='neutral'][data-theme='light']`(라이트)에 `--sp-*` 와 접두 없는 별칭을 정의한다. 앱 코드가 `var(--...)` 를 직접 쓰는 곳은 0건(`git grep 'var(--' -- '*.ts' '*.tsx'` 0건)이라 별칭이 필요한 소비처도 없다. `--radius` 는 이 블록과 `@theme inline` 의 `calc(var(--radius) * ...)` 에서만 쓰였다 |
| 85 ~ 117 | `.dark { ... }` | 위와 같음. 다크 선택자는 next-themes 가 `class` · `data-theme` 에 넣는 값으로 맞는다 |
| 119 ~ 129 | `@layer base { * { @apply border-border outline-ring/50 } body { bg-background text-foreground } html { font-sans } }` | `theme.css` 의 `@layer base` 가 `* { border-border outline-ring/50 }` 와 `html, body { bg-background text-foreground font-sans antialiased }` 를 준다 |
| 131 ~ 135 | `html, body { scrollbar-width: none; scroll-behavior: smooth !important }` | `reset.css` 가 `html` 에 `scroll-behavior: smooth` + `scrollbar-width: none`, `body` 에 `scrollbar-width: none` 을 건다(2-3절) |
| 136 ~ 138 | `::-webkit-scrollbar { display: none }` | 2-3절 |

남기는 줄: 1(`@import 'tailwindcss'`), 전환기에 2 · 3(`tw-animate-css`, `shadcn/tailwind.css`).

### 2-2. 새 app/globals.css 전체 — 전환기 판 (단계 2a 에서 적용)

Sharpening 규칙상 CSS 주석을 쓰지 않는다. `@import` 는 다른 규칙보다 앞에 둔다. 순서는 mail 과 같다.

```css
@import 'tailwindcss';
@import '@sharpening/shadcn/theme';
@import '@sharpening/css/reset';
@import '@sharpening/css/layout';
@import '@sharpening/css/components';
@import 'tw-animate-css';
@import 'shadcn/tailwind.css';
```

### 2-3. 새 app/globals.css 전체 — 정리 뒤 판 (단계 3 에서 적용)

```css
@import 'tailwindcss';
@import '@sharpening/shadcn/theme';
@import '@sharpening/css/reset';
@import '@sharpening/css/layout';
@import '@sharpening/css/components';
```

storage 에는 `@tailwindcss/typography`(`prose` 사용 0건) · `streamdown` · tiptap 이 없어 mail 의 `.prose` · `.tiptap-editor` · `scrollbar-none` 블록이 필요 없다. `git grep -nE "prose|scrollbar-none|no-scrollbar"` 로 확인했고 `*.tsx` 에서 0건이다.

### 2-4. 전역 스크롤바 숨김 처리 방안

소스로 확인한 것:

- `reset.css`(`@layer base`): `html { scrollbar-width: none; scroll-behavior: smooth; ... }`, `body { scrollbar-width: none; ... }`, `html::-webkit-scrollbar, body::-webkit-scrollbar { display: none }`. PITFALLS E-27 이 이 동작을 계약으로 적는다("스크롤 위치 표시가 필요하면 앱이 `VirtualScroll mode='window'` 를 전역에 둔다").
- `VirtualScroll` 컨테이너 모드는 뷰포트 요소에 `[scrollbar-width:none] [&::-webkit-scrollbar]:hidden` 을 직접 붙인다(`virtual-scroll.tsx` 742줄). `tabs.tsx` · `editor.tsx` 도 같은 임의값 클래스로 직접 숨긴다. 즉 Sharpening 은 `scrollbar-none` 유틸을 정의하지 않고 컴포넌트마다 자기 요소를 숨긴다.
- storage 의 지금 전역 규칙 `::-webkit-scrollbar { display: none }` 은 모든 요소에 걸리지만 Firefox 는 `::-webkit-scrollbar` 를 지원하지 않아 `html` · `body` 외에는 원래 숨겨지지 않았다.
- storage 에서 `overflow-*` 로 네이티브 스크롤을 만드는 코드는 `shared/ui` 의 메뉴 두 곳(`dropdown-menu.tsx` · `context-menu.tsx` 의 `max-h-... overflow-y-auto`)과 Radix `ScrollArea`(`shared/ui/scroll-area.tsx`, 소비처 `file-detail-panel.tsx` · `file-tree.tsx`)뿐이다(`git grep overflow-` 로 열거, `app` · `widgets` · `features` 에는 `overflow-hidden` 만 있음). Radix `ScrollArea` 는 뷰포트에 `scrollbar-width:none; ... [data-radix-scroll-area-viewport]::-webkit-scrollbar{display:none}` 을 스스로 주입한다(`node_modules/@radix-ui/react-scroll-area/dist/index.mjs` 에서 확인).

방안: 전역 숨김을 따로 두지 않고 모두 지운다.

- `html` · `body` 는 `reset` 이 숨긴다. 문서 스크롤 화면(랜딩 · 로그인 · 마이페이지 · 404 · 오류)의 위치 표시는 전역 `VirtualScroll mode='window'`(5절)가 맡는다.
- `/storage` 패널별 스크롤(D-4)은 화면 교체 단계에서 컨테이너 모드 `VirtualScroll` 이나 Sharpening `ScrollArea` 를 쓰면 네이티브 막대가 숨겨진다. 직접 `overflow-y-auto` 를 쓰는 곳이 필요하면 Sharpening 과 같은 `[scrollbar-width:none] [&::-webkit-scrollbar]:hidden` 임의값을 그 요소에 붙인다(`@utility scrollbar-none` 은 storage 에 사용처가 없어 만들지 않는다. mail 은 5곳에서 썼다).
- 전환기에 사라지는 것: Chrome · Safari 에서 메뉴가 `max-h` 를 넘길 때 보이던 숨김이 풀려 네이티브 막대가 보일 수 있다(메뉴 항목이 적어 거의 닿지 않음, 화면 확인 항목). 이를 막으려고 전역 규칙을 남기지 않는다(Sharpening 규칙 · 선례와 어긋나고 화면 교체 때 어차피 지워야 함).
- `scroll-behavior: smooth !important` 도 같이 사라진다. `reset` 의 `html { scroll-behavior: smooth }` 와 `prefers-reduced-motion` 규칙(`scroll-behavior: auto !important`)이 이를 대신한다.

### 2-5. 전환기에 남겨야 하는 import 와 지우는 게이트

`shared/ui` 원본이 남아 있는 동안은 `tw-animate-css` 와 `shadcn/tailwind.css` 가 필요하다. 이유는 위 1-4절의 클래스 · 변형이 이 두 파일에서 오고, 쓰는 곳이 `shared/ui` 6 ~ 8개 파일이기 때문이다. `shared/ui` 원본을 모두 교체한 뒤 아래 두 게이트가 0건이면 두 import 와 의존성을 지운다.

```bash
git grep -nE "animate-in|animate-out|fade-in-0|fade-out-0|zoom-in-95|zoom-out-95|slide-in-from-|slide-out-to-" -- '*.ts' '*.tsx'
git grep -nE "data-(open|closed|checked|unchecked|selected|disabled|active|horizontal|vertical):|no-scrollbar|scroll-fade|shimmer|accordion-(down|up)" -- '*.ts' '*.tsx'
```

현재 두 게이트의 결과는 모두 `shared/ui` 안에서만 나온다(첫째 6개 파일, 둘째 8개 파일). `data-disabled:` 같은 축약형은 Tailwind 기본 변형으로도 존재하지만 뜻이 다르다(기본은 속성 존재 여부, shadcn 정의는 `="false"` 제외). 둘째 게이트가 0건일 때만 지운다. 새 코드는 Sharpening 처럼 `data-[disabled]:` · `data-[state=open]:` 대괄호 형식을 쓴다.

추가 정리 게이트:

```bash
git grep -n "@radix-ui/react-scroll-area" -- '*.ts' '*.tsx'
git grep -n "@shared/ui/" -- '*.ts' '*.tsx'
```

둘 다 0건이면 `bun remove tw-animate-css shadcn @radix-ui/react-scroll-area` 와 `git rm components.json`(`style: radix-lyra`, `aliases.ui: @shared/ui` 만 있는 shadcn CLI 설정)을 한다. `skills-lock.json` 은 도구 메타라 건드리지 않는다.

---

## 3. 테마 연결

### 3-1. `<html>` 속성

`<html>` 은 `app/layout.tsx` 에 있다(storage 에는 `[locale]` 세그먼트가 없다).

```tsx
<html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>
```

| 속성 | 값 | 근거 |
| --- | --- | --- |
| `lang` | `'ko'` 고정(지금과 같음) | 3-3절 |
| `data-scroll-behavior` | `'smooth'` | `reset` 이 `html { scroll-behavior: smooth }` 를 건다. Next 16 은 이 속성이 없고 계산된 `scroll-behavior` 가 `smooth` 이면 개발 모드에서 경고를 낸다(`node_modules/next/dist/shared/lib/router/utils/disable-smooth-scroll.js` 에서 확인). 지금 storage `globals.css` 도 `scroll-behavior: smooth` 를 걸지만 속성이 없어 같은 경고가 날 것으로 보인다(실측 미확인) |
| `data-palette` | `'neutral'` 고정 | 토큰 선택자가 `[data-palette='neutral'][data-theme='dark']` 처럼 두 속성을 함께 본다(`tokens.css` 78 · 166줄). D-3 |
| `data-radius` | `'micro'` 고정 | `tokens.css` 433줄 `[data-radius='micro']`. D-3 |
| `data-theme` · `class` | 서버가 넣지 않음, next-themes 가 넣음 | mail `foundation-theme.md` 4절 · `layout-spec.md` 11절의 최종 결정과 같다. 속성이 없어도 `tokens.css` 의 `:root` 가 다크 토큰이고 dark 변형의 `:root:not([data-theme='light']):not(.light) *` 가 다크로 잡는다. 서버가 `class='dark'` 를 고정으로 넣으면 라이트 OS 사용자에게 React 가 바꾼 값을 되돌리지는 않지만 의미가 어긋나는 초기값이 남는다 |
| `suppressHydrationWarning` | 유지 | next-themes 가 하이드레이션 전에 `class` · `data-theme` · 인라인 `style="color-scheme: ..."` 를 `<html>` 에 바꾼다 |
| `className` | `antialiased` · `mplus1Code.variable` · `nanumGothic.variable` 모두 삭제 | `theme.css` 의 `@layer base` 가 `html, body` 에 `antialiased` 를 준다. 두 변수는 4절 |

### 3-2. next-themes Provider

새 파일 `shared/provider/theme-provider.tsx`(storage 는 `shared/provider/` 에 `query-provider.tsx` · `auth-provider.tsx` 처럼 클라이언트 Provider 를 둔다. 같은 파일 규칙: `'use client'`, `FC`, 끝에 `export { X }`).

```tsx
'use client'

import type { FC, PropsWithChildren } from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'

const ThemeProvider: FC<PropsWithChildren> = ({ children }) => (
    <NextThemesProvider attribute={['class', 'data-theme']} defaultTheme='system' enableSystem disableTransitionOnChange>
        {children}
    </NextThemesProvider>
)

export { ThemeProvider }
```

- 설정을 파일 안에 고정한다(`QueryProvider` 가 `QueryClient` 설정을 안에 두는 것과 같은 형태). mail 은 설정을 레이아웃에서 넘겼다.
- `attribute` 타입은 `Attribute | Attribute[]` 이다(`node_modules/next-themes/dist/index.d.ts` 의 `attribute?: Attribute | Attribute[]` 줄에서 확인).
- 토큰은 `data-theme`, Tailwind `dark:` 변형은 `class` 와 `data-theme` 를 모두 보므로 둘을 함께 바꾼다. `value` 매핑을 따로 두지 않는다. `mail/foundation-theme.md` 4절이 next-themes 0.4.6 소스에서 "system 이면 해석된 `light` / `dark` 를 `data-theme` 에 넣는다"를 확인했고 storage 도 같은 0.4.6 이다(직접 다시 읽지는 않음).
- `storageKey` 기본 `theme` 은 storage 의 다른 localStorage 키(`storage-zoom-level` 하나, `shared/store/storage-store.ts`)와 겹치지 않는다.
- 테마 순환 버튼(D-3)은 헤더 화면 교체 단계의 일이다. 하이드레이션 전에는 `theme` 이 `undefined` 이므로 아이콘 대신 같은 크기 빈 칸을 그리는 처리가 필요하다(mail `layout-spec.md` 11절).

### 3-3. `cacheComponents: true`(PPR)와 `<Suspense>` 로 감싼 `LocaleResolver` 구조의 주의점

`next.config.ts` 는 `cacheComponents: true`, `reactCompiler: true` 이고 `app/layout.tsx` 는 `<Suspense>` 안에서 `LocaleResolver`(async, `await cookies()`)가 `I18nProvider` 를 렌더한다. `<Suspense>` 에 `fallback` 이 없으므로 정적 셸에는 `<html>` · `<body>` 와 Suspense 바깥의 것만 들어간다.

1. `ThemeProvider` 는 `<Suspense>` 바깥, `<body>` 안에서 `<Suspense>` 를 감싸게 둔다. next-themes 의 하이드레이션 전 인라인 스크립트가 `ThemeProvider` 렌더 결과에 들어 있다(`dist/index.mjs` 에 `dangerouslySetInnerHTML` 확인). `LocaleResolver` 안쪽에 두면 스크립트가 쿠키 읽기가 끝난 동적 구멍과 함께 늦게 스트리밍돼 첫 페인트가 기본(다크) 토큰으로 나갈 수 있다. 바깥에 두면 정적 셸에 스크립트가 있어 본문보다 먼저 `data-theme` 이 정해진다.
2. 루트 레이아웃에서 `cookies()` · `headers()` 를 호출하지 않는다. `cacheComponents` 에서 `<Suspense>` 바깥의 동적 API 접근은 빌드 오류가 되는 것으로 알고 있다(이 저장소에서 시도해 본 것은 아님, 미확인). 그래서 로케일에 따른 `<html lang>` 을 서버에서 정할 수 없다(3-4절).
3. 클라이언트 컴포넌트의 렌더 경로에서 `new Date()` · `Math.random()` 을 쓰면 `cacheComponents` 프리렌더가 막힐 수 있다. sonner 2.0.7 의 `new Date()` 5곳(`dist/index.mjs` 588 · 591 · 598 · 685 · 702줄)은 모두 타이머 · 포인터 핸들러 안이고 `Toaster` 렌더 경로가 아니다(코드 판독). next-themes 에는 `Math.random` · `Date.now` · `new Date` 가 없다(`grep` 0건). 실제 빌드는 단계 2b 에서 확인한다(미확인).
4. `useTheme()` 를 쓰는 컴포넌트는 `ThemeProvider` 자손이어야 한다. 정적 셸 바깥(`LocaleResolver` 이하)의 모든 화면이 자손이다.
5. 개발 모드에서 React 19.2 + next-themes 0.4.6 인라인 스크립트가 "Encountered a script tag while rendering React component" 경고를 낼 수 있다. mail QA(`2026-12-13-sharpening-redesign.md` 125줄)가 같은 조합에서 이 경고를 기록했고 재디자인 전부터 있던 것이다. storage 도 React 19.2.7 + 같은 next-themes 라 같은 경고가 날 것으로 본다(미확인, 개발 모드 한정).
6. `'use client'` 모듈을 서버 컴포넌트 레이아웃에서 import 하는 것은 가능하다(패키지 `dist/components/*.js` 첫 줄이 `'use client'`). 이 계획은 패키지 컴포넌트를 클라이언트 래퍼(`app-ui-provider.tsx`) 안에서만 import 해 그 경계를 더 분명히 한다.

### 3-4. `lang` 과 로케일(ko · en · jp), reset 의 한글 줄바꿈 규칙

확인한 것:

- 지금 `<html lang='ko'>` 고정이다. `I18nProvider`(`shared/provider/i18n-provider.tsx`)가 `useEffect` 로 `document.documentElement.lang = LOCALE_TO_LANG[locale]`(`ko` → `ko`, `en` → `en`, `jp` → `ja`)을 바꾼다. 서버 로케일은 쿠키 `storage-locale`(`LocaleResolver`)이고 `proxy.ts` 가 `x-locale` 헤더와 쿠키를 심는다.
- `reset.css`: `:where([lang]:lang(ko)) { word-break: keep-all }`, `:where([lang]:not(:lang(ko))) { word-break: normal }`, `html { overflow-wrap: break-word }`. `lang` 속성이 있는 요소에만 걸리고 상속된다.

결과:

- ko 사용자: 서버 HTML 부터 `lang='ko'` 라 `keep-all` 이 처음부터 맞다.
- en 사용자: 서버 HTML 은 `lang='ko'` 이고 하이드레이션 뒤 effect 가 `en` 으로 바꾼다. 그 사이 `keep-all` 이 걸리지만 라틴 문자는 공백에서 줄이 바뀌므로 영향이 거의 없다.
- jp 사용자: 하이드레이션 전에는 `keep-all` 이라 일본어 문장(공백 없음)이 글자 사이에서 줄바꿈되지 않고 `overflow-wrap: break-word` 로만 넘침 처리된다. effect 가 `ja` 로 바꾸면 `normal` 이 되어 줄이 다시 흐른다(첫 페인트와 하이드레이션 사이 한 번 다시 흐름, 실측 미확인).
- `suppressHydrationWarning` 이 `<html>` 에 있고 effect 가 DOM 값만 바꾸며 `<html>` 의 `lang` prop 은 바뀌지 않으므로 React 가 되돌리지 않는다.

권장안: 지금 구조를 유지한다(`lang='ko'` 고정 + 기존 effect). `lang` 을 서버에서 로케일에 맞추려면 루트 레이아웃이 쿠키를 읽어야 하는데 2번 주의점 때문에 `cacheComponents` 와 맞지 않는다. 대안으로 `LocaleResolver` 안에 `<div lang={...} className='contents'>` 래퍼를 두는 방법이 있으나 포털(Radix · sonner)은 `<body>` 로 나가 래퍼 밖이고 effect 가 어차피 `<html>` 을 고치므로 이득이 첫 페인트 한 번뿐이라 권하지 않는다. 일본어 줄바꿈은 화면 확인 항목에 넣는다. 영어 · 일본어 문구 표시 중에 한국어 `aria-label` 이 남는 패키지 컴포넌트는 별도 문제(5-3절 `GoToTop`)다.

### 3-5. 선택 사항 (이번 범위 밖)

- `viewport.themeColor`: storage 는 `viewport` export 도 `manifest` 도 없다(`app/` 에 `robots.ts` · `sitemap.ts` 만 있음). 추가하지 않는다.

---

## 4. 글꼴

현재(`app/layout.tsx`): `localFont('../public/fonts/mplus1-code-variable.woff2', { display: 'swap', variable: '--font-sans' })` 와 `localFont([nanum-gothic-regular, nanum-gothic-bold], { variable: '--font-korean' })` 를 `<html className>` 에 건다.

`git grep -nE "font-(sans|korean|heading|mono)|--font-|mplus|nanum|M PLUS"`(`bun.lock` · `docs` 제외) 결과:

| 대상 | 사용처 |
| --- | --- |
| `--font-sans` | `app/layout.tsx`(정의), `app/globals.css` 8 · 9줄(`--font-heading: var(--font-sans)`, `--font-sans: var(--font-sans)`) · 127줄(`@apply font-sans`) |
| `--font-korean` | `app/layout.tsx` 뿐. CSS · TSX 어디에서도 참조하지 않는다. Nanum Gothic 은 변수만 선언되고 글꼴 스택에 들어간 적이 없다(죽은 설정) |
| `font-heading` 클래스 | `shared/ui/{alert-dialog,card,dialog,sheet}.tsx`(각 1곳). `theme.css` 가 `--font-heading: var(--sp-font-sans)` 를 정의해 계속 동작한다 |
| `font-mono` | 사용처 0건 |

지운 뒤 영향:

- `theme.css` 가 `--font-sans: var(--sp-font-sans)`, `--font-mono: var(--sp-font-mono)` 를 매핑하고 `reset.css` 가 `html { font-family: var(--sp-font-sans) }` 를 준다. `--sp-font-sans` = `'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Segoe UI', sans-serif`. `docs/foundations/design-tokens.md` 는 "앱은 글꼴 파일을 번들하지 않습니다"라고 적는다. Pretendard 를 로드하지 않으므로 대부분의 기기에서 시스템 글꼴이 보인다(macOS 는 `-apple-system`, Windows 는 `Segoe UI` + 한글 대체). 모양이 M PLUS 1 Code 와 달라지는 것이 의도다(D-2).
- 토큰 값을 앱에서 덮어쓰지 않는다(D-2).
- 빌드 산출물의 `.next/static/media/*.woff2` 와 `<link rel="preload">` 가 사라진다.

`public/fonts/*.woff2`(`mplus1-code-variable` 1,663,636 + `nanum-gothic-bold` 439,456 + `nanum-gothic-regular` 362,984 = 약 2.46 MB):

- `next/font/local` 은 빌드 때 이 파일들을 읽어 `.next/static/media/` 로 복사한다. `public/fonts/` 는 `/fonts/*` 로 서빙되지만 어디서도 URL 로 참조하지 않는다(`git grep -n "/fonts"` 는 `proxy.ts` matcher 뿐).
- 권장: 같은 커밋(2a)에서 `git rm public/fonts/*.woff2` 한다. 되돌릴 때는 revert 로 복구된다. 지우지 않으면 쓰이지 않는 2.4 MB 정적 파일이 계속 서빙된다. 삭제라서 메인 세션 확인 대상으로 10절에 둔다.
- `proxy.ts` matcher `'/((?!_next/static|_next/image|favicon.ico|fonts).*)'` 의 `|fonts` 예외는 이 디렉터리를 CSP · 로케일 쿠키 처리에서 빼려는 것이다. 디렉터리를 지우면 의미가 없어지므로 같은 커밋에서 `|fonts` 를 뺀다(보안 파일이지만 예외를 줄이는 방향이라 노출은 늘지 않는다). 파일을 남기기로 하면 이 줄도 남긴다.
- CSP `font-src 'self'`: Sharpening CSS 에 `url(` · `@font-face` 가 없다(`tokens.css` · `reset.css` · `layout.css` · `components.css` · `theme.css` 에서 `grep` 0건). 시스템 글꼴은 `font-src` 와 무관하다. `next/font` 가 쓰던 `/_next/static/media/` 요청도 사라진다. `font-src 'self'` 는 그대로 두어도 해가 없고 바꾸지 않는다.

---

## 5. 전역 프로바이더

### 5-1. 현재 상태

- `<Toaster />` 를 그리는 곳이 없다(`git grep -n Toaster` 0건). `toast.success` · `toast.error` 호출 17줄(6개 파일)가 지금은 화면에 나오지 않는다. Sharpening `Toaster` 를 두면 처음으로 나타난다(합의 문서에 기록된 동작 변경).
- `TooltipProvider` 는 `widgets/storage/storage-layout.tsx` 281줄 안에만 있고(`shared/ui/tooltip.tsx` 의 `delayDuration = 0` 기본), `Tooltip` 을 쓰는 곳은 `features/storage/{action-bar,view-toggle}.tsx` 뿐이다. 두 파일 모두 `StorageLayout` 자손이다.
- 전역 `VirtualScroll` · `GoToTop` 은 `shared/ui/` 의 자체 구현을 `app/layout.tsx` 가 `<body>` 끝에 그린다. 둘 다 이 레이아웃 외에 import 하는 곳이 없다.

### 5-2. 둘 위치

| 요소 | 위치 | 이유 |
| --- | --- | --- |
| `Toaster` | `AppUiProvider` 안 | 어느 화면의 `toast()` 든 한 곳에서 받는다. sonner `theme` prop 은 넘기지 않는다(Sharpening `Toaster` 가 `unstyled: true` + 토큰 클래스를 쓰고 `{...props}` 를 뒤에 펼치므로 `toastOptions` 를 넘기면 `classNames` 전체가 덮인다. 넘기지 않는다) |
| `TooltipProvider` | 같은 곳, `delayDuration={200}`(D-8, 쇼케이스 · bblog · mail 관례) | `StorageLayout` 안쪽 provider 는 Radix 중첩에서 안쪽이 이기므로 화면 교체 때까지 0ms 로 남는다. 단계 2 에서 `StorageLayout` 을 고치지 않는다(115줄 재들여쓰기가 되는 무관한 diff) |
| `VirtualScroll mode='window'` | 같은 곳 | E-27 계약 |
| `GoToTop` | 같은 곳 | `ariaLabel` 기본이 한국어 `'맨 위로 이동'` 이라 로케일별 문구가 필요하다. `useT()` 를 쓰려면 `I18nProvider` 안쪽이어야 한다 |

`AppUiProvider` 는 `LocaleResolver` 의 자손이라 `<Suspense>` 안(동적 구멍)에 있다. 정적 셸에는 `ThemeProvider` 만 들어가며 `<Suspense>` 가 `fallback` 이 없어 본문 전체가 같은 구멍이므로 위치 때문에 잃는 것은 없다.

새 파일 `shared/provider/app-ui-provider.tsx`:

```tsx
'use client'

import type { FC, PropsWithChildren } from 'react'
import { GoToTop } from '@sharpening/shadcn/components/go-to-top'
import { Toaster } from '@sharpening/shadcn/components/toast'
import { TooltipProvider } from '@sharpening/shadcn/components/tooltip'
import { VirtualScroll } from '@sharpening/shadcn/components/virtual-scroll'
import { useT } from '@shared/provider/i18n-provider'

const TOOLTIP_DELAY_MS = 200

const AppUiProvider: FC<PropsWithChildren> = ({ children }) => {
    const { t } = useT()

    return (
        <TooltipProvider delayDuration={TOOLTIP_DELAY_MS}>
            {children}
            <VirtualScroll mode='window' />
            <GoToTop ariaLabel={t.goToTop} />
            <Toaster />
        </TooltipProvider>
    )
}

export { AppUiProvider }
```

`tsconfig.json` 의 `paths` 에 `@/*` · `@shared/*` 등이 있고 `@sharpening/*` 는 `node_modules` 로 풀린다(`@/*` 는 `@/` 접두만 매칭).

### 5-3. 새 app/layout.tsx 전체 (단계 2b 이후)

```tsx
import type { Metadata } from 'next'
import { type FC, type PropsWithChildren, Suspense } from 'react'
import { AppUiProvider } from '@shared/provider/app-ui-provider'
import { LocaleResolver } from '@shared/provider/locale-resolver'
import { QueryProvider } from '@shared/provider/query-provider'
import { ThemeProvider } from '@shared/provider/theme-provider'
import './globals.css'

export const metadata: Metadata = {
    title: { default: 'Storage', template: '%s | Storage' },
    description: '빠르고 안전한 클라우드 스토리지. 파일을 한 곳에서 깔끔하게 관리하세요.',
    openGraph: {
        title: 'Storage',
        description: '빠르고 안전한 클라우드 스토리지',
        type: 'website',
        locale: 'ko_KR',
    },
    robots: { index: true, follow: true },
}

const RootLayout: FC<PropsWithChildren> = ({ children }) => (
    <html lang='ko' data-scroll-behavior='smooth' data-palette='neutral' data-radius='micro' suppressHydrationWarning>
        <body>
            <ThemeProvider>
                <Suspense>
                    <LocaleResolver>
                        <QueryProvider>
                            <AppUiProvider>{children}</AppUiProvider>
                        </QueryProvider>
                    </LocaleResolver>
                </Suspense>
            </ThemeProvider>
        </body>
    </html>
)

export default RootLayout
```

- `metadata` 는 바꾸지 않는다. `next/font/local` · `cn` · `@shared/ui/{go-to-top,virtual-scroll}` import 를 지운다(`cn` 은 `shared/util/utils.ts` 에서 계속 다른 파일이 쓴다).
- 단계 2a 의 중간 상태: 같은 레이아웃에서 `AppUiProvider` 줄만 없고 `<QueryProvider>{children}</QueryProvider>` 이며, 전역 `<VirtualScroll />` · `<GoToTop />`(옛 `shared/ui`)이 `<Suspense>` 뒤 형제로 남는다.

### 5-4. 옛 전역 `VirtualScroll` · `GoToTop` 을 패키지 것으로 바꿀 때의 API 차이

| | 옛 `shared/ui/virtual-scroll.tsx` | `@sharpening/shadcn/components/virtual-scroll` |
| --- | --- | --- |
| 형태 | `dynamic(..., { ssr: false })`, props 없음 | 일반 클라이언트 컴포넌트, `mode` · `orientation` · `alwaysVisible` · `hideDelayMs`(1200) · `targetRef` · `className` · `children` 등. `mode` 를 안 주면 `children` 이 있을 때 `container`, 없을 때 `window` |
| 재계산 | `usePathname()` 변경 + `scroll` · `resize` | `scroll` · `resize` + `ResizeObserver`(문서 · `body` 관찰). 경로 변경에 의존하지 않는다 |
| 모양 | `fixed right-0 top-0 h-full w-0.75`, 썸 최소 10% | 트랙 `fixed ... top-header-mobile md:top-header`(주 헤더 40/44px 아래부터), 폭 10px, 썸 6px. 트랙 클릭 · 썸 드래그가 된다 |
| 숨김 | 1000ms | 1200ms |
| SSR | 렌더하지 않음 | 트랙 마크업을 렌더(`data-visible='false'`, 투명) |

| | 옛 `shared/ui/go-to-top.tsx` | `@sharpening/shadcn/components/go-to-top` |
| --- | --- | --- |
| props | 없음 | `threshold`(기본 200) · `targetRef` · `isSmooth` · `className` · `ariaLabel`(기본 `'맨 위로 이동'`) |
| 표시 조건 | `scrollY !== 0` | `scrollY > 200` |
| 위치 · 모양 | `fixed bottom-9 right-9 z-50`, 옛 `Button variant='secondary'`, phosphor `ArrowUp` | `fixed right-4 bottom-4 z-40`, 패키지 `Button variant='outline'`, lucide `ArrowUp`, 숨김 상태는 `inert` |
| 스크롤 | 항상 `behavior: 'smooth'` | `prefers-reduced-motion` 을 읽어 `auto` 로 바꿈 |
| 이벤트 | `window.onscroll` 대입(effect 의존성 없음) | `scroll` 리스너 + rAF |

`/storage` 고정 셸(D-4)에서의 처리:

- 두 컴포넌트는 문서가 스크롤될 때만 보인다. `/storage` 셸이 뷰포트와 정확히 같은 높이(`h-dvh` + `overflow-hidden` + 패널 `min-h-0`)이면 `VirtualScroll` 트랙은 `data-scrollable='false'` 로 숨고 `GoToTop` 은 `inert` · 투명으로 남는다. 경로별 조건 렌더는 필요 없다.
- 지금 `StorageLayout` 은 `h-[calc(100svh-2.25rem)]`(헤더 `h-9` = 36px 가정)이고 헤더는 `border-b` 가 1px 더해져 문서가 뷰포트보다 1px 클 수 있다(코드 판독, 실측 미확인). 화면 교체 때 헤더 높이를 `h-header-mobile md:h-header`(40/44px, 트랙 시작 위치와 같음)로 맞추고 셸을 `h-dvh` flex 열로 짜서 이 1px 를 없앤다.
- 패널별 스크롤은 컨테이너 모드 `VirtualScroll`(`<VirtualScroll mode='container' className='min-h-0 flex-1'>`) 또는 Sharpening `ScrollArea` 를 쓴다. `window` 모드 막대와 겹치지 않는다. 구체 배치는 `layout-spec` 이 정한다.
- 문서 스크롤 화면(랜딩 · 로그인 · 마이페이지 · 404 · 오류)의 고정 헤더에는 `data-sticky-chrome='header'` 를 붙인다(`reset` 의 포커스 · 스크롤 패딩 계약, 어댑터 문서 1절).
- 우하단 겹침(화면 확인 항목): 패키지 `Toaster`(`bottom-right`, 폭 `w-80`), `GoToTop`(`bottom-4 right-4 z-40`), `widgets/storage/upload-toast.tsx`(`fixed bottom-4 right-4 z-50 w-80`), 모바일 좌하단 `widgets/storage/storage-layout.tsx` 의 `Sheet` 트리거 버튼(`fixed bottom-4 left-4 z-40`)가 같은 모서리를 쓴다. `/storage` 에서는 `GoToTop` 이 안 보이지만 `UploadToast` 와 `Toaster` 가 업로드 진행 중 같은 자리에 겹칠 수 있다. 업로드 패널 위치는 화면 교체 단계에서 정한다.
- 글자 크기: 새 `GoToTop` · `Toaster` 는 12px 기준이다. 이는 D-8 이다.

### 5-5. i18n 키

`GoToTop` 라벨용 `goToTop` 키가 필요하다. `shared/i18n/type.ts` 에 `goToTop: string`, `ko.ts`(예: `'맨 위로 이동'`), `en.ts`(예: `'Back to top'`), `jp.ts`(예: `'ページの先頭へ'`)를 더한다. 문구는 제안이고 확정은 메인 세션이 정한다. 키 추가는 PROCESS 의 "공용 조각 · 문구 키" 단계에서 할 수도 있으므로, 그쪽에서 하기로 하면 2b 는 그 키가 들어간 뒤에 한다. `tests/shared/i18n/completeness.test.ts` 가 세 로케일의 키가 같은지 확인한다. 이 키가 없으면 en · jp 사용자에게도 한국어 라벨이 읽힌다.

그 밖: sonner `Toaster` 의 `closeButtonAriaLabel`(sonner 2.0.7 타입에 있음, 기본값은 영어 `Close toast`)과 `containerAriaLabel` 은 storage i18n 에 대응 키(`close` 등)가 없어 이번에는 바꾸지 않는다(`grep` 으로 ko.ts 에 close 계열 키 없음 확인).

---

## 6. CSP (proxy.ts)

현재 CSP(production): `default-src 'self'`; `script-src 'self' 'unsafe-inline'`(dev 는 `'unsafe-eval'` 추가); `style-src 'self' 'unsafe-inline'`; `img-src 'self' blob: data: https://blogimg.gumyo.net https://*.r2.cloudflarestorage.com https://avatars.githubusercontent.com https://lh3.googleusercontent.com`; `font-src 'self'`; `connect-src 'self' <API> <UPLOAD> https://blogimg.gumyo.net https://*.r2.cloudflarestorage.com`; `object-src 'none'`; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`. matcher 는 `/_next/static` · `/_next/image` · `favicon.ico` · `fonts` 를 뺀다.

| 항목 | 막히는가 | 근거 |
| --- | --- | --- |
| next-themes 인라인 스크립트 | 아니오 | `script-src 'unsafe-inline'`. 인라인 스크립트가 `dangerouslySetInnerHTML` 로 나간다(`dist/index.mjs`). 미래에 nonce 기반으로 강화하면 `'unsafe-inline'` 이 무시되므로 `ThemeProvider` 에 `nonce` 를 넘겨야 한다(next-themes 가 `nonce?: string` 을 받음, `index.d.ts` 에서 확인) |
| next-themes 가 `<html>` 에 쓰는 `style="color-scheme: ..."` | 아니오 | `style-src 'unsafe-inline'` 이 `style` 속성도 포함한다 |
| Sharpening CSS(`tokens` · `reset` · `layout` · `components` · `theme`) | 아니오 | 빌드 때 `/_next/static/chunks/*.css` 로 같은 출처에서 나가고 `url(` · `@font-face` · 외부 `https?://` 가 CSS 에 없다 |
| sonner 의 런타임 `<style>` 주입 | 아니오 | `dist/index.mjs` 3줄이 `document.head` 에 `<style>` 을 붙인다. `style-src 'unsafe-inline'` 이 허용한다 |
| Radix · Sharpening 컴포넌트의 인라인 `style` 속성(`--radix-*` 변수, 썸 `transform` 등) | 아니오 | 같은 이유 |
| Sharpening 컴포넌트의 `eval` · `new Function` | 없음 | `shadcn/components` · `internal` 에서 `grep` 0건. production `script-src` 에 `'unsafe-eval'` 이 없는 지금도 문제없다 |
| 아이콘(lucide) | 아니오 | 인라인 SVG, 외부 요청 없음 |
| 외부 이미지 · 글꼴 | 해당 없음 | 이번에 쓰는 컴포넌트(`Toaster` · `TooltipProvider` · `VirtualScroll` · `GoToTop`)는 이미지 · 글꼴을 요청하지 않는다. 화면 교체에서 `media-image` · `avatar` 등을 쓸 때의 `img-src` 는 그 단계에서 본다 |

결론: CSP 변경 불필요(읽기 근거, 실제 브라우저 콘솔 확인은 미확인). 4절의 `|fonts` 예외 제거 외에는 `proxy.ts` 를 건드리지 않는다. `next-themes` 의 `<script>` 가 CSP 위반 콘솔 에러를 내지 않는지는 단계 2a 의 화면 확인에서 본다.

---

## 7. 테스트 환경 (bun test + happy-dom)

- 설정: `bunfig.toml` 은 `[test] preload = ["./tests/setup.ts"]` 만 있고, `tests/setup.ts` 가 `GlobalRegistrator.register()`(happy-dom)와 msw 서버를 연다. Sharpening PITFALLS E-25 는 파일마다 등록을 권하지만 storage 기존 방식이므로 바꾸지 않는다.
- 테스트가 import 하는 경로(`git grep -hE "^import .* from '(@|\.)" -- tests` 집계): `@entities/drive/{query-options,type,util,error}`, `@shared/{store/storage-store,i18n,i18n/ko,en,jp,util/utils,util/format-file-size,util/file-icon-map,hook/*,constant/api}`, `./msw/*`, `@testing-library/react`(훅 테스트 `renderHook`), `@happy-dom/global-registrator`. `shared/ui` · `shared/provider` · `widgets` · `features` 컴포넌트를 import 하는 곳은 0건이다(`git grep -nE "shared/ui|widgets/|features/|app/" -- tests` 0건; `tests/features/storage/storage-store.test.ts` 는 `@shared/store/storage-store` 를 import 하는 스토어 테스트).
- 따라서 영향받는 테스트는 없다. `app/layout.tsx` · `globals.css` 도 테스트가 import 하지 않는다. `@sharpening/shadcn/components/*` 를 `bun test` 에서 import 해 본 기록은 storage · mail 어디에도 없어 동작은 미확인이다(이번 계획은 테스트에서 import 하지 않는다).
- i18n: `goToTop` 키를 더하면 `completeness.test.ts`(ko · en · jp 키 동일, ko 값이 비어 있지 않음)가 그대로 걸린다.
- 테스트 부채(양식은 `docs/quality-assurance` 에 따로 적는다): 화면 컴포넌트 테스트가 처음부터 없다(102개는 모두 로직 테스트). 이번 변경은 시각 · 통합 성격이라 Playwright 화면 확인(D-10)으로 갈음하고 단위 테스트를 새로 만들지 않는다. `AppUiProvider` · `ThemeProvider` 는 설정만 담은 얇은 래퍼라 happy-dom 으로 의미 있는 단언이 어렵다.
- 기준선: `bun test` 102 pass(합의 문서). 단계 1 · 2a · 2b 뒤에도 같아야 한다.

---

## 8. 단계별 실행 순서와 커밋 경계

커밋 메시지는 D-9 에 따라 Conventional Commits + 영어 설명이다(최근 히스토리: `build(deps): update next, better-auth and shadcn for CVE fixes`, `refactor(storage): wire mimeType filter ...`, `docs: ...`). push 는 하지 않는다. 커밋은 메인 세션이 한다. 이 계획은 커밋 3개다.

### 단계 0. 기준선

```bash
cd /Users/hyunseokbyun/development/Storage
git status --short
git branch --show-current
bun --version
bunx tsc --noEmit
bun test
bun run build
```

기대: 브랜치 `vercel`, bun 1.4.5, tsc 통과, `bun test` 102 pass, 빌드 성공(합의 문서의 기준선). 되돌릴 것 없음. 작업 트리에 `docs/PROCESS.md` · 합의 문서의 변경이 남아 있으면 앱 커밋과 섞지 않는다(스테이징은 파일을 지정해서).

### 단계 1. tarball 벤더링 + 의존성 (커밋 1)

- 변경 파일: `vendor/sharpening/sharpening-css-0.1.0.tgz`, `vendor/sharpening/sharpening-scrollbar-toc-0.1.0.tgz`, `vendor/sharpening/sharpening-shadcn-0.1.0.tgz`, `package.json`, `bun.lock`.
- 명령: 1-1절 복사와 sha256 확인 → 1-2절 세 줄 손 편집 → 1-3절 `bun install` · `bun add lucide-react radix-ui@latest` · `bun add -d tailwindcss@latest @tailwindcss/postcss@latest`.
- 확인:

```bash
grep -nE '"(lockfileVersion|configVersion)"' bun.lock
grep -n '@sharpening/' package.json bun.lock
bun pm ls --all | grep -E "@sharpening/|lucide-react@|radix-ui@|sonner@"
ls node_modules/@sharpening/shadcn/dist/components/toast.js node_modules/@sharpening/shadcn/theme.css node_modules/@sharpening/css/tokens.css
bunx tsc --noEmit
bun test
bun run build
```

  기대: `lockfileVersion 1` · `configVersion 1`, `radix-ui@` · `sonner@` 가 각각 한 버전, tsc · test(102) · build 가 기준선과 같다(`radix-ui` 갱신으로 `shared/ui` 타입이 깨지면 여기서 드러난다). 아직 아무도 `@sharpening/*` 를 import 하지 않으므로 화면 동작은 그대로다. 커밋 뒤 1-5절의 `git archive` 로 `bun install --frozen-lockfile` 이 exit 0 이고 락이 같은지 본다.
- 커밋 예: `build(deps): vendor Sharpening packages and update radix-ui and tailwindcss`.
- 되돌리기: 커밋 전에는 `git checkout -- package.json bun.lock && rm -r vendor/sharpening && bun install`(vendor 가 미추적이므로 `git clean` 은 쓰지 않는다). 커밋 뒤에는 `git revert <sha> && bun install`.

### 단계 2a. 테마 · 글꼴 연결 (커밋 2)

동작하지 않는 중간 상태를 만들지 않도록 `globals.css` 와 레이아웃을 한 커밋에 둔다.

- 변경 파일:
  - `app/globals.css`: 2-2절(전환기 판)로 교체
  - `app/layout.tsx`: `<html>` 속성(3-1절), `ThemeProvider` 로 `<Suspense>` 감싸기, `next/font/local` 두 개 · `cn` import · `className` 삭제. 전역 `<VirtualScroll />` · `<GoToTop />`(옛 `shared/ui`)은 이 단계에서 남긴다
  - `shared/provider/theme-provider.tsx`: 신규(3-2절)
  - `public/fonts/*.woff2` 3개 삭제, `proxy.ts` matcher 에서 `|fonts` 삭제(4절, 10절의 결정 후)
- 확인:

```bash
bunx tsc --noEmit
bun test
bun run build
grep -rlF -- '--sp-background' .next/static
grep -rlF 'sp-radius-control' .next/static
ls .next/static/media 2>/dev/null
```

  기대: 세 검사 기준선과 같음, `--sp-background` · `sp-radius-control` 가 `.next/static` CSS 에 있음, `.next/static/media` 에 `woff2` 없음.
- 화면 확인(D-10 환경, 개발 서버 + Playwright):
  - `document.documentElement` 에 `data-palette='neutral'`, `data-radius='micro'`, 테마에 맞는 `data-theme` 와 `class` 가 붙는다. `getComputedStyle(document.documentElement).getPropertyValue('--sp-background')` 가 비어 있지 않다. OS 다크/라이트에 따라 `data-theme` 이 `dark`/`light` 로 정해지고 하이드레이션 전에 정해진다(`emulate colorScheme`).
  - `localStorage.theme = 'light'` / `'dark'` 로 바꾸면 `class` 와 `data-theme` 이 함께 바뀐다(버튼은 아직 없으므로 스토리지로 확인).
  - 콘솔에 CSP 위반이 없다. 개발 모드의 script 태그 경고(3-3절 5번)는 기록하고 넘어간다.
  - 모든 기존 화면이 토큰 색으로 칠해진다(옛 `shared/ui` 가 `bg-primary` 등을 쓰므로 깨지지 않음). 본문 글자 12px, 시스템 글꼴. 일본어 · 영어 로케일에서 줄바꿈(3-4절).
  - 개발 모드 콘솔에 `scroll-behavior: smooth` 경고가 사라진다(3-1절, 지금 있는지는 미확인).
  - 설치 확인(sharpening-setup): 임시로 패키지 `Button` 하나를 그려 높이 32px · 반경 2px 인지, `data-radius='sharp'` 로 바꾸면 0px 인지 보고 임시 코드는 지운다.
- 커밋 예: `feat(theme): connect Sharpening theme and drop bundled fonts`.
- 되돌리기: `git revert <sha>`(단계 1 은 그대로 둬도 동작에 영향 없음).

### 단계 2b. 전역 프로바이더 연결 (커밋 3)

- 변경 파일:
  - `shared/provider/app-ui-provider.tsx`: 신규(5-2절)
  - `app/layout.tsx`: 5-3절 최종 형태(`AppUiProvider` 로 감싸고 옛 전역 `VirtualScroll` · `GoToTop` import · 렌더 삭제)
  - `shared/ui/virtual-scroll.tsx`, `shared/ui/go-to-top.tsx`: 삭제(`git grep -n "ui/virtual-scroll\|ui/go-to-top" -- '*.ts' '*.tsx'` 가 `app/layout.tsx` 뿐임을 확인함, 레이아웃에서 빼면 0건)
  - `shared/i18n/{type,ko,en,jp}.ts`: `goToTop` 키(5-5절, "문구 키" 단계에서 이미 넣었다면 생략)
- 확인:

```bash
bunx tsc --noEmit
bun test
bun run build
git grep -n "ui/virtual-scroll\|ui/go-to-top" -- '*.ts' '*.tsx'
```

  기대: 검사 통과, 게이트 0건, 빌드가 `cacheComponents` 프리렌더(3-3절 3번)에서 `Date` · `Math.random` 오류를 내지 않는다.
- 화면 확인:
  - 토스트: 업로드 성공 · 오류 · 삭제 실패 시 우하단에 나오고 닫기 버튼이 있다, 종류별 시작 쪽 4px 강조선. 이전에는 나오지 않던 것이다(`entities/drive/query.ts` 의 뮤테이션 오류, `profile-card.tsx` 등).
  - 툴팁: `/storage` 도구 모음에서 안쪽 provider(0ms) 때문에 즉시 표시. 전역 200ms 는 화면 교체 뒤 적용. 이 불일치는 기록한다.
  - 문서 스크롤 화면(랜딩 등)에서 새 `VirtualScroll` 막대가 헤더 아래에 나타나고 드래그 · 클릭이 된다. `GoToTop` 이 200px 넘게 내려가야 나온다. `/storage` 에서는 둘 다 안 보이는지 확인한다(안 보이지 않으면 5-4절의 1px 문제).
  - `GoToTop` 라벨이 로케일별로 바뀐다(키를 넣은 경우).
- 커밋 예: `feat(ui): add global tooltip, toaster and scroll indicators from Sharpening`.
- 되돌리기: `git revert <sha>`.

### 단계 3. 정리 (이 문서 범위 밖, 게이트만 적음)

화면 교체가 끝난 뒤. 조건: 2-5절의 게이트 4개가 모두 0건. 명령: `bun remove tw-animate-css shadcn @radix-ui/react-scroll-area`, `git rm components.json`, `app/globals.css` 를 2-3절 판으로, `shared/ui` 원본 삭제. 확인: 게이트 0건, `tsc`, `test`, `build`, `lockfileVersion 1`, `git archive` 로 `--frozen-lockfile`, 개발 서버에서 오버레이(대화상자 · 메뉴 · 시트 · 툴팁) 열림 · 닫힘 애니메이션. 커밋 예: `refactor(ui): remove shadcn originals and unused dependencies`. 되돌리기: `git revert <sha> && bun install`.

### 기록

- `docs/memory/sharpening-redesign/decisions.md` 에 10절의 미결 사항 결정을 적는다(메인 세션 소관).
- 위 화면 확인 결과와 미확인 항목은 `docs/quality-assurance/` 에 적는다.

---

## 9. 확인하지 못한 가정

1. `bun add` 가 `package.json` 의 `./vendor/...` 문자열을 건드리지 않는지(손 편집 후 `git diff package.json` 으로 확인).
2. 로컬 bun 1.4.5 로 설치해도 `configVersion` 이 1 로 유지되는지, `scrollbar-toc` 의 `prepare` 가 설치 때 도는지 막히는지(mail 은 통과).
3. `radix-ui` 1.6.2 -> 1.8.4 갱신이 `shared/ui` 타입에 주는 영향. `bunx tsc --noEmit` 으로만 알 수 있다.
4. `radix-ui` · `sonner` 가 설치 뒤 한 사본으로 합쳐지는지(`bun pm ls --all`).
5. Tailwind 4.3.5 에서 Sharpening theme · 컴포넌트 유틸이 모두 생성되는지(Sharpening 검증은 `^4.3.3`, mail 은 4.3.5 로 빌드 통과).
6. Turbopack 빌드가 토큰 `oklch()` 를 hex + `lab()` 으로 낮추는 동작(mail 은 `lab(` 212건으로 확인, storage 는 미확인).
7. `cacheComponents` 프리렌더에서 `Toaster` · `TooltipProvider` · `VirtualScroll` · `GoToTop` · `ThemeProvider` 가 `Date` · `Math.random` 오류 없이 통과하는지(코드 판독만 함).
8. 루트 레이아웃에서 동적 API 를 호출하면 `cacheComponents` 에서 빌드 오류가 된다는 판단(공식 동작으로 알고 있으나 이 저장소에서 확인하지 않음). 3-4절의 `lang` 권장안이 이에 기댄다.
9. 개발 모드의 React 19.2 + next-themes 0.4.6 script 태그 경고가 storage 에서도 나는지.
10. 하이드레이션 전 `data-theme` 설정으로 첫 페인트 깜박임이 없는지(`<Suspense>` 바깥 배치 판단은 코드 판독).
11. 지금 `scroll-behavior: smooth` 경고가 개발 모드에서 실제로 나는지, `/storage` 문서가 뷰포트보다 1px 큰지(코드 판독).
12. 일본어 로케일의 하이드레이션 전 `keep-all` 줄바꿈 모양.
13. CSP 위반 콘솔 에러가 실제로 없는지(읽기 근거만).
14. `bun test` 에서 `@sharpening/shadcn` `dist` 를 import 할 때의 동작(이번 계획은 import 하지 않음). happy-dom 의 `IntersectionObserver` 제공 여부.
15. Vercel 프로젝트의 bun 버전 · Install Command · Root Directory(이번 작업에서 push 하지 않으므로 확인하지 않음).
16. Pretendard 를 번들하지 않아 기기별 글꼴이 달라지는 모습(사용자 확인 필요, mail 도 같은 미확인).
17. 모바일에서 sonner 가 `max-width: 600px` 이하에서 전체 폭으로 바뀌는 것과 `Sheet` 트리거 · `UploadToast` 와의 겹침(화면 확인 항목).

---

## 10. 메인 세션이 정해야 하는 것

1. `public/fonts/*.woff2` 3개(2.46 MB)와 `proxy.ts` matcher 의 `|fonts` 예외를 2a 에서 함께 지울지(권장: 지움. 삭제라서 묻는다).
2. `goToTop` i18n 키를 이 단계에서 넣을지, "문구 키" 단계에서 넣을지, 문구 값(ko · en · jp).
3. `shared/provider/app-ui-provider.tsx` 하나로 묶는 안(권장) 대신 레이아웃에 `TooltipProvider` · `Toaster` · `VirtualScroll` 을 직접 나열하고 `GoToTop` 만 래퍼로 두는 안.
4. `StorageLayout` 안쪽 `TooltipProvider`(0ms)를 단계 2 에서 지울지(권장: 화면 교체 때 지움).
5. 커밋을 3개로 나눌지(권장) 2a · 2b 를 하나로 합칠지.

## 부록. 이번 조사에서 실행하지 않은 것

설치, 빌드, 타입체크, 테스트, 개발 서버, 브라우저 확인, Vercel 빌드 모두 실행하지 않았다. 실행한 것은 읽기 전용 명령(`git grep` · `git check-ignore` · `git log` · `shasum` · `tar -tzf` · `bun info` · `bun --version`)과 tarball 을 scratchpad(`/private/tmp/claude-501/s/729188394347/scratchpad/`)에 풀어 읽은 것뿐이다. 저장소 파일은 이 문서 하나만 만들었다.
