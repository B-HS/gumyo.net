# 나머지 공통 조각

기준일: 2026-12-25. 다른 문서의 주제에 들지 않는 묶음을 정한다. 클래스 합치기, 사이트 표의 이름과 주소, 새 탭 링크, 줄을 채우는 버튼, 비밀 값 상자, 웹 이력서의 스키마와 조회와 저장, 테스트 준비 파일이 여기에 든다. 파일 이름과 자리는 [구조 문서](../structure.md)의 이름표를 따른다.

원본 경로는 지금 레포의 `apps/` 기준이고 새 경로는 합친 앱의 `src/` 기준이다. 코드와 Sharpening 0.3.0 의 소스를 읽고 정했다. 화면은 띄우지 않았다. 테스트 준비 파일은 임시 복사본에서 실행해 확인했고 결과를 "테스트 실행과 준비 파일" 절에 적었다.

## 만드는 파일

| 새 파일 | 쓰는 사이트 | 만드는 단계 |
| --- | --- | --- |
| `src/shared/constants/site.ts` | 모두 | 2 |
| `src/shared/lib/copy-text.ts` | badge, blog, keyboard-studio, trip | 4 |
| `src/shared/lib/download-blob.ts` | badge, calendar, keyboard-studio, scan-cropper, storage, trip | 4 |
| `src/shared/lib/format-file-size.ts` | scan-cropper, storage | 4 |
| `src/shared/lib/decode-html-entities.ts` | keyboard-studio, trender | 4 |
| `src/shared/ui/github-icon.ts` | blog, calendar, scan-cropper, storage | 5 |
| `src/shared/ui/external-anchor.tsx` | iidx-rank, resume, trip | 5 |
| `src/shared/ui/fact-tiles.tsx` | blog, iidx-rank, keyboard-studio, trip | 5 |
| `src/shared/ui/cell-button.tsx` | trip | 5 |
| `src/entities/web-resume/web-resume.{type,server}.ts` | gumyo, resume | 6 |
| `src/entities/web-resume/web-resume.{api,query,action}.ts` | resume | 6 |
| `src/features/web-resume/new-tab-hint.constant.ts` | gumyo, resume | 7 |
| `src/features/storage/quota-bar/quota-bar.tsx` | storage | 8 |
| `src/features/issued-secret/issued-secret.tsx` | gumyo, trip | 9 |

- 단계 번호는 구조 문서의 구현 순서다.
- `cell-button.tsx` 는 trip 만 쓴다. trender 는 `bar-link.tsx` 를 쓴다.
- `new-tab-hint.constant.ts` 는 새로 정한 이름이다. 구조 문서의 표에 없으면 만들기 전에 더한다.

## 먼저 정할 것

| 정할 것 | 추천 | 걸리는 절 |
| --- | --- | --- |
| calendar 의 이름 표기 | BCalendar | 사이트 이름과 주소 |
| resume 의 떠 있는 버튼에 Sharpening 컴포넌트를 쓸지 | 쓴다 | resume 의 버튼과 구분선 |

- calendar 는 화면에 bcalendar, 메타데이터에 BCalendar 를 쓴다. 하나로 맞추면 한쪽이 바뀐다.
- `docs/acknowledge/2026-12-23-sharpening-direction.md` 와 `AGENTS.md` 는 resume 에 토큰만 쓴다고 적었다. 이력서 본문은 그대로 토큰만 쓰고, 본문 위에 떠 있는 버튼만 바꾸는 안이다. 받아들이면 두 문서의 문장을 함께 고친다.

## 클래스 합치기

새 파일은 없다. 모든 사이트가 `@sharpening/core/lib/cn` 을 바로 가져온다.

```ts
import { cn } from '@sharpening/core/lib/cn' // (...inputs: ClassValue[]) => string
```

원본:

- `apps/calendar/shared/lib/utils.ts`
- `apps/iidx-rank/src/shared/lib/utils.ts`
- `apps/keyboard-studio/lib/utils.ts`
- `apps/luck/lib/utils.ts`
- `apps/resume/shared/lib/utils.ts`
- `apps/scan-cropper/src/shared/lib/utils.ts`
- `apps/storage/shared/util/utils.ts`
- `apps/trender/lib/utils.ts`
- `apps/trip/shared/lib/utils.ts`

앞의 여덟 앱은 구현이 Sharpening 과 같다. trip 만 npm 패키지 `cn` 을 다시 내보낸다. blog 는 이미 81개 파일이 Sharpening 것을 쓴다. 나머지에서 바꿀 import 는 131개 파일이고, trip 의 두 파일은 패키지를 직접 가져온다.

- `apps/trip/shared/ui/calendar.tsx`
- `apps/trip/app/[locale]/(shell)/boards/[key]/[postId]/page.tsx`

같은 파일에 있던 다른 함수의 자리:

| 함수 | 새 자리 |
| --- | --- |
| calendar `resolveGroupColor` | `src/shared/constants/event-color.ts` |
| calendar `createPointerVirtualRef` | `pointer-popover-anchor.tsx` 안 |
| trender `getHostname`, `sourceLabel`, `sourceBadges` | `src/shared/trender/lib/source-label.ts` |
| trender `decodeEntities` | `src/shared/lib/decode-html-entities.ts` |

확인할 것:

- [x] `src` 에 `cn` 을 새로 정의하거나 다시 내보내는 파일이 없다
- [ ] `package.json` 에서 `cn` 을 지웠다. `clsx`, `tailwind-merge`, `class-variance-authority` 는 Sharpening 이 요구하므로 남긴다
- [ ] trip 에서 바깥의 `className` 을 받는 컴포넌트의 모양이 그대로다. 파일에 적힌 클래스 문자열은 두 구현의 결과가 같다. 다른 결과가 나온 것은 `animate-sp-overlay-in` 과 `animate-none` 이 겹칠 때뿐이고 trip 에는 이 조합이 없다
- [x] `apps/calendar/tests/shared/lib/utils.test.ts` 는 옮기지 않는다. 지우는 함수만 시험한다

## 사이트 이름과 주소

새 파일: `src/shared/constants/site.ts`

```ts
type SiteConfig = {
    name: string
    origin: string
    envPrefix: string
    originOverride: 'always' | 'development' | null
    defaultLocale: Locale
    localePathPrefix: Partial<Record<Locale, string>>
}
export type SiteId = keyof typeof SITES
```

`SITES` 는 `as const satisfies Record<string, SiteConfig>` 다. 호스트와 접두사는 구조 문서의 사이트 표를 그대로 옮긴다. 언어 칸과 주소를 덮어쓰는 `getSiteOrigin` 은 [검색 노출 문서](./seo-metadata.md)를 따른다. 여기서는 이름을 정하고, 표로 바꿀 곳을 모두 적는다.

이름의 원본:

| 사이트 | 이름 | 지금 있는 곳 |
| --- | --- | --- |
| blog | `BLOG_NAME` 의 값 | `apps/blog/entities/owner.constant.ts` |
| calendar | BCalendar(확인받을 것) | `apps/calendar/app/layout.tsx`, `apps/calendar/shared/constant/app.ts` |
| iidx-rank | IIDX Rank | 번역 파일의 `app.name` |
| keyboard-studio | Keyboard Studio | `apps/keyboard-studio/app/layout.tsx` |
| resume | `SITE_NAME` 의 값 | `apps/resume/shared/constants/seo.ts` |
| scan-cropper | Photo Scanner & Cropper | `apps/scan-cropper/src/shared/seo/site.ts` |
| storage | Storage | `apps/storage/shared/constant/brand.ts` |
| trender | Trender | `apps/trender/app/layout.tsx` |
| trip | Trip | `apps/trip/shared/constant/site.ts` |

badge, luck, gumyo 의 이름은 승인된 시안을 따른다.

주소를 상수로 둔 곳:

- `apps/blog/lib/constants.ts`
- `apps/calendar/app/layout.tsx`
- `apps/iidx-rank/src/shared/constants/site.ts`
- `apps/resume/shared/constants/seo.ts`
- `apps/scan-cropper/src/shared/seo/site.ts`
- `apps/trip/shared/constant/site.ts`

주소를 코드에 직접 적은 곳:

- `apps/iidx-rank/src/shared/constants/auth.ts`: 인증을 받는 출처 목록
- `apps/luck/app.ts`, `apps/luck/ui/layout.tsx`: 허용 출처와 blog 의 favicon 주소
- `apps/resume/app/layout.tsx`, `apps/resume/shared/constants/seo.ts`: blog 주소
- `apps/storage/app/sitemap.ts`
- `apps/trip/app/[locale]/(public)/developers/page.tsx`: `curl` 예시
- `apps/trip/app/[locale]/(shell)/s/[slug]/opengraph-image.tsx`: 그림 안의 호스트 글자
- `apps/trip/features/trip-editor/share-panel.tsx`: 환경변수로 만든 공유 주소. 서버에서 정해 속성으로 받는다

사이트마다 다른 것:

- 설명, 키워드, 이슈 주소, 스토어 주소, 시행일은 `src/shared/<사이트>/constants/site.ts` 에 남긴다.
- 주소를 덮어쓰는 때는 `originOverride` 가 정한다. hub 로그인을 쓰는 다섯 사이트는 빌드 종류와 관계없이, trip 은 개발에서만 덮어쓴다.
- hub 로그인을 시험하는 호스트는 환경변수로 넣는다. 표와 문서에 적지 않는다.

확인할 것:

- [x] 사이트 12개가 모두 표에 있다. badge, luck, gumyo 를 빼면 `proxy.ts` 가 그 도메인을 404 로 답한다
- [x] `site.ts` 는 환경변수를 읽지 않는다. resume, scan-cropper, trip 의 브라우저 코드도 이름과 주소를 가져온다
- [ ] `SITE_URL` 을 준 blog 를 로컬 운영 빌드로 띄우면 canonical 과 OG 주소가 그 값이다. 새 이름은 `BLOG_SITE_URL` 이다. `docs/utils/local-hub/stack.ts` 와 `docs/HANDOFF.md` 의 이름도 바꾼다
- [ ] trip 의 공유 주소가 서버 화면과 브라우저에서 같고, 복사한 주소가 열린다
- [ ] trip 개발자 안내의 `curl` 예시는 어느 환경에서나 운영 주소다
- [ ] calendar 의 머리글, 로그인, 소개 화면의 이름이 정한 표기로 나온다
- [ ] scan-cropper 의 설치 안내 문구 아홉 줄(`apps/scan-cropper/src/shared/i18n/messages/ko.ts`, `ja.ts`, `en.ts`)에 적힌 도메인이 표와 같다
- [x] `src` 에서 `gumyo.net` 과 `hyns.dev` 를 검색하면 `site.ts`, 번역 문구, hub 와 이미지 서버 주소, proxy 설정에만 나온다

## GitHub 아이콘

새 파일: `src/shared/ui/github-icon.ts`

```ts
export const GithubIcon: LucideIcon
```

원본:

- `apps/blog/entities/github-icon.ts`. 이것을 그대로 옮긴다
- `apps/calendar/widgets/login/login-widget.tsx` 의 SVG
- `apps/scan-cropper/src/shared/ui/github-link.tsx` 의 SVG
- `apps/storage/features/auth/login-form.tsx` 의 phosphor 아이콘

blog 의 선 그림으로 통일한다. blog 의 링크 표가 `LucideIcon` 타입을 요구한다. calendar 와 scan-cropper 는 채운 로고에서 선 로고로 바뀐다. scan-cropper 의 저장소 링크를 만드는 방법과 blog 에서 import 를 바꿀 세 파일은 [셸 문서](./shell-navigation.md)에, 로그인 버튼과 Google 아이콘은 [로그인 문서](./auth-session.md)에 있다.

사이트마다 다른 것은 크기뿐이다. `className` 으로 준다.

확인할 것:

- [ ] 아이콘에 `aria-hidden` 이 있고 이름은 버튼이나 링크가 가진다
- [ ] calendar 와 storage 의 로그인 버튼에서 GitHub 와 Google 아이콘의 크기가 같다
- [x] `entities` 에 아이콘 파일이 남아 있지 않다

## 새 탭으로 여는 텍스트 링크

새 파일: `src/shared/ui/external-anchor.tsx`

```ts
type ExternalAnchorProps = Omit<ComponentProps<'a'>, 'href' | 'target' | 'rel'> & { href: string; newTabHint: string }
```

글자 뒤에 새 탭 아이콘이 붙는 링크만 합친다.

원본:

- `apps/iidx-rank/src/features/extension-store-link/extension-store-link.tsx`. 이것을 바탕으로 한다
- `apps/resume/features/resume/section.tsx` 의 프로젝트 링크
- `apps/trip/features/trip-viewer/bookings-panel.tsx` 의 예매 링크와 첨부 링크
- `apps/trip/features/trip-viewer/trip-sidebar.tsx` 의 숙소 지도 링크

`a` 안에 자식, `ExternalLink` 아이콘, 화면 낭독기용 안내를 차례로 둔다. 받은 속성을 먼저 펼치고 `href`, `target='_blank'`, `rel='noopener noreferrer'` 를 뒤에 둔다.

속성으로 받을 것:

- `newTabHint`: 새 탭에서 열린다는 안내. iidx-rank 에는 `extension.newTabHint` 가 세 언어로 있다. 이 문구를 `src/shared/messages/common` 으로 옮겨 trip 과 함께 쓴다. 웹 이력서는 번역 도구를 쓰지 않으므로 아래의 상수를 따로 둔다.
- `className`: 배치, 밑줄, 아이콘 크기. 컴포넌트는 아이콘 크기와 `display` 를 정하지 않는다.

웹 이력서의 안내 문구:

- 프로젝트 링크를 그리는 `section.tsx` 는 `src/features/web-resume/` 로 간다. 관리 화면도 쓰는 공통 파일이라 `src/shared/resume` 을 가져올 수 없다.
- 세 언어의 문구를 같은 폴더의 `src/features/web-resume/new-tab-hint.constant.ts` 에 둔다. 내용은 iidx-rank 의 세 문구와 같다.
- 키는 `ko`, `en`, `jp` 다. `section.tsx` 가 이미 받는 `lang` 으로 골라 `newTabHint` 에 넘긴다.

`ExtensionStoreLink` 는 스토어 주소와 문구를 넣는 얇은 컴포넌트로 `src/features/iidx-rank/extension-store-link/extension-store-link.tsx` 에 남긴다. 네 화면이 쓴다. iidx-rank 방침의 이슈 주소 두 개도 `ExternalAnchor` 로 그린다.

확인할 것:

- [ ] 모든 사용처가 아이콘 크기를 준다. 주지 않으면 24px 로 그려진다. trip 과 resume 은 `[&_svg]:size-3` 이다
- [ ] 안내 문구에 `sr-only` 와 `print:hidden` 이 함께 있다. resume 의 인쇄 PDF 와 trip 의 인쇄 화면에서 글자를 검색해도 나오지 않는다
- [ ] Sharpening `Button` 의 `asChild` 안에 넣어도 버튼의 클래스와 속성이 `a` 에 전달된다. iidx-rank 의 스토어 버튼 세 개가 이렇게 쓴다
- [ ] iidx-rank 첫 화면의 소개 문장 안에서 링크가 문장과 함께 줄바꿈된다. 컴포넌트가 `inline-flex` 를 정하면 깨진다
- [ ] resume 의 프로젝트 링크에도 `rel` 이 붙는다
- [ ] resume 과 관리 화면의 미리 보기에서 안내 문구가 고른 언어로 나온다. `section.tsx` 는 `src/shared/resume` 을 가져오지 않는다
- [ ] resume 을 편집하는 동안에는 링크 대신 주소 입력이 보인다
- [ ] 사용자가 입력한 링크 주소는 저장하는 서버 코드의 스키마가 http 와 https 만 받는다

## 이름 위, 값 아래 칸

새 파일: `src/shared/ui/fact-tiles.tsx`

```ts
FactTiles: FC<{ items: readonly { id: string; label: ReactNode; value: ReactNode; className?: string }[]; className?: string }>
```

[프로필 문서](./profile-user.md)와 [목록 문서](./lists-filters.md)에 같은 묶음이 있다. 만드는 방법과 전체 원본은 두 문서를 따른다. 여기서는 큰 숫자를 보이는 통계 칸에 필요한 것만 더한다.

원본 가운데 통계 칸:

- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx` 의 첫 번째 `dl`
- `apps/keyboard-studio/widgets/build-panel.tsx` 의 `StatTile`
- `apps/trip/features/profile/profile-header.tsx` 의 포인트와 가입일
- `apps/trip/features/trips/trip-stat-tiles.tsx`

hub 가 그리던 화면도 같은 모양을 24번 쓴다. hub 저장소의 `src/pages/widgets.rs` 에 있는 `stat` 이고, `src/pages/admin/dashboard.rs`, `src/pages/admin/weather.rs`, `src/pages/manage/drive.rs`, `src/pages/manage/overview.rs` 가 부른다. 관리 화면의 시안에 통계 칸이 있으면 이 파일을 쓴다.

사이트마다 다른 것:

- 숫자의 크기: `value` 안에서 Sharpening `Typography` 의 `metric` 이나 `submetric` 을 `asChild` 로 쓴다.
- 보조 수치: 속성을 따로 만들지 않고 `value` 안의 둘째 줄로 넣는다. hub 의 대시보드 세 칸이 쓴다.
- 선과 열 수: `className` 으로 준다. trip 은 `gap-px` 와 배경색으로, keyboard-studio 는 테두리와 음수 여백으로 선을 그린다.

확인할 것:

- [ ] 이름이 모두 `text-2xs` 다. trip 목록은 12px 에서 11px 로 작아지고, trip 프로필은 대문자 표시가 없어진다
- [ ] keyboard-studio 의 좁은 칸에서 값이 넘치지 않는다. 지금은 18px 이고 줄을 바꾸지 않는다
- [ ] 화면 낭독기가 이름과 값을 한 쌍으로 읽는다

## 줄을 채우는 버튼

새 파일: `src/shared/ui/cell-button.tsx`

```ts
type CellButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size'> & { tone?: 'default' | 'primary' | 'destructive'; isIcon?: boolean }
```

원본:

- `apps/trip/shared/ui/cell-button.tsx`. 이것을 그대로 옮긴다
- `apps/trip/features/trip-viewer/day-picker.tsx` 의 버튼. 직접 만든 것을 이 컴포넌트로 바꾼다

Sharpening `Button` 의 `ghost`, `bar` 를 감싼다. trip 의 50개 파일이 쓴다. 주소로 고르는 링크 한 칸은 `src/shared/ui/bar-link.tsx` 이고 [셸 문서](./shell-navigation.md)에 있다. 두 파일은 고른 상태를 같은 모양으로 그린다. 카드 배경과 아래쪽 1px 전경색 선이다.

속성으로 받을 것:

- `tone`: 기본, 주 동작, 위험한 동작.
- `isIcon`: 아이콘만 있는 칸. 너비가 44px 다. 편집기 도구 줄의 아이콘 버튼은 `bar-icon-button.tsx` 로 바뀌므로 남는 곳은 여행 목록 행과 순서를 바꾸는 행이다.
- `className`: 줄 높이가 40px 보다 낮으면 `min-h-0` 을 준다.

확인할 것:

- [ ] 고른 상태는 `aria-pressed` 나 `aria-current='page'` 로 알리고, 그때만 배경과 선이 바뀐다
- [ ] 막힌 버튼은 반투명해지지 않고 글자만 흐리다. 주 동작은 배경이 `bg-muted` 가 된다
- [ ] `asChild` 로 링크를 감싸거나 `TooltipTrigger`, `DropdownMenuTrigger` 안에 넣어도 동작한다
- [ ] 높이가 정해지지 않은 줄에서 옆 칸과 높이가 같다
- [ ] 폼과 대화상자 안의 버튼은 Sharpening `Button` 을 그대로 쓴다. trip 의 ADR-0042 를 따른다

`day-picker.tsx` 를 바꿀 때 확인할 것:

- [ ] 왼쪽과 오른쪽 화살표 키로 날짜를 옮긴다. 첫날과 마지막 날에서 멈춘다
- [ ] 고른 날짜가 바뀌면 그 칸이 보이도록 스크롤된다. 칸의 `ref` 를 넘긴다
- [ ] 날짜 칸의 글자가 왼쪽에 맞고 긴 이름이 잘린다. `Button` 은 가운데 맞춤과 줄 높이 1 이 기본이므로 `items-stretch`, `leading-normal`, `text-start` 를 준다
- [ ] 날짜 칸 아래의 완료 비율 막대가 남아 있다
- [ ] 화살표 칸이 36px 에서 44px 로 넓어져도 좁은 화면에서 날짜가 보인다

## 발급한 비밀 값 한 번 보이기

새 파일: `src/features/issued-secret/issued-secret.tsx`

```ts
IssuedSecret: FC<{ title: string; description: string; secret: string; copyLabel: string; onCopy: () => void }>
```

원본:

- `apps/trip/widgets/developer-api/developer-api-settings.tsx` 의 토큰 상자

hub 저장소의 `src/pages/widgets.rs` 에 있는 `revealed` 가 같은 역할이다. `src/pages/manage/credentials.rs` 의 네 화면과 `src/pages/admin/observability.rs` 가 쓴다. hub 의 상자에는 복사 버튼이 없으므로 관리 화면에서는 새로 생기는 기능이다. 시안에 넣는다.

합치는 것은 제목, 안내, 원문, 복사 버튼을 담은 상자뿐이다. 발급 폼과 목록은 각자 둔다. trip 은 이름, 권한 세 개, 만료일을 받고 관리 화면은 이름만 받거나 연결할 계정을 함께 받는다.

속성으로 받을 것:

- 문구 세 개와 원문.
- `onCopy`: 복사와 그 뒤의 일. 부르는 쪽이 `copyText` 를 쓴다. trip 은 복사에 성공하면 원문을 지운다.

확인할 것:

- [ ] 상자는 제목을 이름으로 가진 `section` 이다. 상자가 나타난 것을 화면 낭독기에 알리되 원문을 저절로 읽지 않는다
- [ ] 긴 원문이 줄바꿈되고 고정폭 글꼴로 보인다
- [ ] 원문을 조회 캐시, 브라우저 저장소, 주소, 로그에 넣지 않는다. 새로 고치면 다시 볼 수 없다
- [ ] 복사에 실패하면 원문이 화면에 남고 오류를 알린다

trip 화면에 남기는 것과 함께 고칠 것:

- 화면은 `src/widgets/trip/developer-api/developer-api-settings.tsx`, 조회와 변경은 `src/entities/trip/developer-api/` 에 둔다. 서버 코드는 [서버 문서](./server-infra.md)를 따른다.
- [ ] 화면이 쓰는 토큰 타입은 API 응답의 Zod 스키마에서 구한다. 서버의 `PublicApiToken` 은 날짜가 `Date` 이고 서버 전용 파일에 있어 그대로 쓸 수 없다
- [ ] 발급은 됐는데 목록을 다시 읽지 못했을 때 발급 실패로 보이지 않는다. 두 오류를 나눈다
- [ ] 폐기 확인은 `confirm-dialog.tsx` 로 묻는다
- [ ] 권한을 하나도 고르지 않으면 발급 버튼이 잠긴다
- [ ] 만료일은 고른 날의 23:59:59 UTC 로 보낸다
- [ ] 목록에는 토큰의 앞부분과 끝 네 자리, 상태만 나온다. 폐기한 토큰에는 폐기 버튼이 없다
- [ ] `apps/trip/tests/widgets/developer-api/developer-api-settings.test.tsx` 를 옮겨 통과한다

## 웹 이력서 스키마

새 파일: `src/entities/web-resume/web-resume.type.ts`

```ts
export const localizedTextSchema // z.object({ ko, en, jp })
export const webResumeDataSchema // z.object({ profile, seo, labels, workExperiences, personalProjects, skillGroups, additionalExperiences, customSections })
export const webResumeResponseSchema // z.object({ webResume: webResumeDataSchema, updatedAt: z.string() })
export type LocalizedText = z.infer<typeof localizedTextSchema>
export type WebResumeData = z.infer<typeof webResumeDataSchema>
export type WebResumeResponse = z.infer<typeof webResumeResponseSchema>
```

원본:

- `apps/resume/entities/web-resume/web-resume.type.ts`

그대로 옮기고 `localizedTextSchema` 와 `webResumeDataSchema` 에 `export` 를 붙인다. 타입 두 개(`LocalizedText`, `WebResumeResponse`)를 더한다. 원본에 있던 나머지 타입도 그대로 내보낸다. 스키마 변수에 `z.ZodType<WebResumeData>` 같은 타입을 적지 않는다. `WebResumeData` 를 이 스키마에서 구하므로 자기 자신을 가리키는 타입 오류가 난다. 조회와 저장은 다음 절을, 언어별 문자열은 [언어 문서](./theme-locale.md)를 따른다.

사이트마다 다른 것:

- resume 은 공개 응답 전체를 `webResumeResponseSchema` 로 검사한다.
- gumyo 의 이력서 화면은 종류가 `web` 인 문서의 내용을 `webResumeDataSchema` 로 검사한다.
- 종류가 `resume` 과 `cv` 인 문서는 모양이 전혀 다르다. hub 저장소의 `src/resume/content.rs` 에 있는 `JapaneseResume` 와 `CareerHistory` 에 맞춰 `src/entities/gumyo/` 아래에 스키마를 따로 만든다.

확인할 것:

- [x] `customSections` 가 없는 예전 데이터도 열린다. 기본값이 빈 배열이다
- [x] 언어 키는 `ko`, `en`, `jp` 그대로다. 앱의 언어 코드 `ja` 로 바꾸지 않는다
- [ ] `resume` 과 `cv` 의 필드 이름은 `name_furigana` 처럼 밑줄로 잇는다. `web` 은 `workExperiences` 처럼 쓴다
- [ ] 관리 화면에서 형식이 틀리면 어느 항목인지 보인다. `safeParse` 오류의 경로를 쓴다

## 웹 이력서 조회와 저장

새 파일:

- `src/entities/web-resume/web-resume.api.ts`: 브라우저의 조회와 조회 옵션
- `src/entities/web-resume/web-resume.server.ts`: 서버의 조회, 캐시 태그, 재검증 주기. `server-only` 를 가져온다
- `src/entities/web-resume/web-resume.action.ts`: 저장. `'use server'` 파일이다
- `src/entities/web-resume/web-resume.query.ts`: 화면이 쓰는 hook. `'use client'` 파일이다

```ts
// web-resume.api.ts
fetchWebResume(): Promise<WebResumeResponse>
webResumeQueryOptions(queryFn: () => Promise<WebResumeResponse> = fetchWebResume)
// web-resume.server.ts
WEB_RESUME_CACHE_TAG = 'web-resume'
getWebResume(): Promise<WebResumeResponse>
// web-resume.action.ts
updateWebResumeAction(input: unknown): Promise<ActionResult<{ success: true }>>
// web-resume.query.ts
useGetWebResume()
useUpdateWebResume()
```

원본:

- `apps/resume/entities/web-resume/web-resume.api.ts`
- `apps/resume/entities/web-resume/web-resume.query.ts`
- `apps/resume/shared/constants/api.ts`

나누는 자리:

| 원본의 이름 | 새 자리 |
| --- | --- |
| `fetchWebResume` (서버가 부르던 것) | `web-resume.server.ts` 의 `getWebResume` |
| `fetchWebResume` (브라우저가 부르던 것) | `web-resume.api.ts` 의 `fetchWebResume` |
| `webResumeQueryOptions` | `web-resume.api.ts` |
| `updateWebResume` | `web-resume.action.ts` 의 `updateWebResumeAction` |
| `useGetWebResume`, `useUpdateWebResume` | `web-resume.query.ts` |
| `WEB_RESUME_CACHE_TAG`, `WEB_RESUME_REVALIDATE_SECONDS` | `web-resume.server.ts` |
| `QUERY_KEY.WEB_RESUME` | `src/shared/query/query-key.ts` |

`web-resume.api.ts` 는 남긴다. 조회 옵션은 서버의 화면과 브라우저의 hook 이 함께 쓴다. `'use client'` 파일에서 내보낸 함수는 서버 컴포넌트가 부를 수 없으므로 `web-resume.query.ts` 에 넣지 않는다.

조회:

- 두 조회 모두 `GET /api/resume/public/web` 을 부르고 `webResumeResponseSchema` 로 검사한다.
- 서버는 `fetchPublic` 에 `web-resume` 태그와 60초를 넘긴다. 언어별 레이아웃의 메타데이터와 sitemap 은 `getWebResume` 을 바로 부른다. 언어별 화면은 `fetchQuery(webResumeQueryOptions(getWebResume))` 로 받아 브라우저에 넘긴다.
- 브라우저는 `clientFetch` 로 hub 를 바로 부른다. Next 의 캐시를 거치지 않으므로 저장한 뒤 다시 받으면 새 값이 온다.

저장:

1. `useUpdateWebResume` 이 `runServerAction` 으로 action 을 부르고 `unwrapActionResult` 로 결과를 푼다. 지금처럼 브라우저가 hub 에 `PATCH` 를 바로 보내지 않는다.
2. action 은 `runHubAction` 을 쓴다. 입력을 `webResumeDataSchema` 로 다시 검사하고 `PATCH /api/resume/web` 을 보낸다. 권한은 hub 가 `resume:write` 로 확인한다.
3. hub 가 성공을 답하면 action 이 `web-resume` 태그를 비운다.
4. hook 의 `onSuccess` 가 저장한 값을 캐시에 먼저 넣고, `QUERY_KEY.WEB_RESUME.DETAIL` 의 무효화를 `await` 로 기다린 뒤 성공을 알린다. 다시 받기가 실패해도 저장한 값이 화면에 남는다. 화면은 그다음에 편집 상태를 끝낸다.
5. 실패하면 hook 의 `onError` 가 알린다. 두 알림의 문구는 원본과 같다.

실행기와 fetch 함수의 모양은 [API 문서](./api-client.md)에 있다.

사이트마다 다른 것:

- `updateWebResumeAction` 과 `web-resume.query.ts` 의 hook 은 resume 만 쓴다.
- gumyo 는 부르는 주소와 권한이 다르므로 이력서 action 을 `src/entities/gumyo/` 아래에 따로 둔다. web 이력서를 만들거나, 내용을 고치거나, 지울 때 `web-resume.server.ts` 의 `WEB_RESUME_CACHE_TAG` 를 비운다. 사이트는 가장 최근에 고친 web 이력서를 보이므로 세 경우 모두 공개 이력서가 바뀔 수 있다.
- hub 가 `revision` 을 주기 시작하면 응답 스키마와 저장 입력에 더한다. 모양과 충돌 코드는 [hub API 문서](../hub-api.md)의 "사이트에 표시하는 이력서" 를 따른다.

확인할 것:

- [x] `web-resume.api.ts` 에 `'use client'` 가 없고, 이 파일이 `web-resume.server.ts` 를 가져오지 않는다. 가져오면 브라우저 빌드가 실패한다
- [ ] 두 화면 가운데 어디에서 저장해도 공개 이력서가 바로 바뀐다. 새로 고쳐도 고친 내용이 나온다
- [ ] 저장한 직후 이전 값이 잠깐 보이지 않는다(점검 resume-06)
- [ ] 저장하고 바로 새로 고친 뒤 다시 편집해도 앞서 저장한 내용이 남는다(점검 resume-01)
- [ ] 저장에 실패하면 고치던 내용이 화면에 남고 실패를 알린다. 이때 태그를 비우지 않는다
- [ ] 저장하는 동안 저장 버튼이 잠기고, 연결이 끊겨도 다시 풀린다

## 저장 용량 막대

새 파일: `src/features/storage/quota-bar/quota-bar.tsx`

```ts
QuotaBar: FC<{ used: number; total: number; label: string; className?: string }>
```

원본:

- `apps/storage/features/storage/file-tree/quota-bar.tsx`

지금 쓰는 곳은 storage 의 파일 목록 사이드바 하나다. hub 의 보관함 화면은 막대 없이 사용량, 전체, 남은 양을 통계 칸으로 보인다. 관리 화면의 시안에 막대가 있으면 `src/features/quota-bar/quota-bar.tsx` 로 올린다. 처음부터 속성으로 값을 받게 만들어 두면 올릴 때 파일만 옮긴다.

속성으로 받을 것:

- `used` 와 `total`: 바이트 수. `DriveQuota` 타입을 가져오지 않는다.
- `label`: 막대의 이름. storage 는 번역한 `storageUsage` 를 넘긴다.
- `className`: storage 는 `h-sub-bar` 와 사이드바 테두리를 넘긴다.

80%, 95% 의 색 단계와 크기 표기는 안에 둔다. 크기는 공통 `formatFileSize` 로 쓴다.

확인할 것:

- [ ] `total` 이 0 이면 0% 다
- [ ] `used` 가 `total` 보다 커도 100% 에서 멈춘다
- [ ] 80% 부터 경고색, 95% 부터 위험색이다
- [ ] 막대의 `aria-describedby` 가 사용량 글자를 가리킨다
- [ ] 화면에 보이는 비율과 막대가 알리는 값이 같다

## 클립보드 복사

새 파일: `src/shared/lib/copy-text.ts`

```ts
copyText: (text: string, messages: { success: string; error: string }) => Promise<boolean>
```

원본 여덟 곳과 기본 확인 목록은 [폼 문서](./forms-feedback.md)의 "클립보드 복사와 알림" 절에 있다.

- `apps/badge/public/client.ts`
- `apps/blog/features/editor/editor-image-tile.client.tsx`
- `apps/blog/features/editor/use-editor-controller.ts`
- `apps/keyboard-studio/widgets/keeb-studio.tsx`
- `apps/keyboard-studio/widgets/studio-header.tsx`
- `apps/trip/features/trip-editor/share-panel.tsx`
- `apps/trip/widgets/developer-api/developer-api-settings.tsx`
- `apps/trip/widgets/trip-viewer/public-trip-actions.tsx`

문구는 부르는 쪽이 넘긴다. 복사한 뒤의 일은 돌려받은 값으로 정한다.

더 확인할 것:

- [x] 누른 처리 안에서 다른 요청을 기다리지 않고 바로 부른다. Safari 는 사용자가 누른 직후에만 복사를 허용한다
- [ ] trip 의 `developerApi` 문구에 실패 문구를 세 언어로 추가했다
- [ ] keyboard-studio 의 잘라 내기는 복사에 성공한 뒤에 키를 지운다. 기다리는 동안 선택이 바뀌어도 처음 고른 키를 지운다
- [ ] keyboard-studio 의 붙여넣기(`readText`)는 이 함수로 바꾸지 않는다
- [ ] trip 의 공유 이벤트 기록은 Vercel 통계와 함께 지운다

## 만든 파일 내려받기

새 파일: `src/shared/lib/download-blob.ts`

```ts
downloadBlob: (blob: Blob, fileName: string) => void
downloadUrl: (url: string, fileName: string) => void
```

원본:

- `apps/scan-cropper/src/shared/lib/image.ts` 의 `downloadBlob`. 이 구현을 남긴다
- `apps/calendar/features/calendar/caldav-profile-dialog.tsx`
- `apps/keyboard-studio/lib/download.ts`
- `apps/trip/widgets/trip-editor/share-tab.tsx`

badge 와 storage 까지 포함한 전체 원본과 사이트별 확인 목록은 [올리기와 파일 문서](./upload-media.md)를 따른다.

- [x] 링크를 문서에 붙이고 누른 뒤 떼며, 주소는 1초 뒤에 해제한다. 누른 직후에 해제하던 세 곳도 이 방식이 된다
- [ ] keyboard-studio 는 인자 순서가 바뀐다. 옛 함수는 파일 이름이 첫 번째였다

## 파일 크기 표시

새 파일: `src/shared/lib/format-file-size.ts`

```ts
formatFileSize: (bytes: number) => string
```

원본:

- `apps/storage/shared/util/format-file-size.ts`
- `apps/scan-cropper/src/shared/lib/file-size.ts`

단위 규칙과 시험의 기대값은 [올리기와 파일 문서](./upload-media.md)를 따른다. 관리 화면도 hub 저장소의 `src/pages/format.rs` 에 있는 `bytes` 대신 이 함수를 쓴다.

- [x] 언어 인자를 받지 않는다. 용량 막대와 파일 목록이 같은 표기를 쓴다

## HTML 문자 참조 풀기

새 파일: `src/shared/lib/decode-html-entities.ts`

```ts
decodeHtmlEntities: (text: string) => string
```

원본:

- `apps/trender/lib/utils.ts` 의 `decodeEntities`
- `apps/keyboard-studio/features/keyboard/key-legends.tsx` 의 `decodeEntities`

푸는 방법과 확인 목록은 [본문 문서](./rich-content.md)를 따른다.

- [ ] keyboard-studio 의 `toLabelLines` 는 태그를 먼저 지우고 참조를 푼다. 순서를 바꾸면 `&lt;b&gt;` 로 적은 글자가 사라진다

## resume 의 버튼과 구분선

새 파일은 없다. Sharpening 컴포넌트를 바로 쓴다.

```tsx
<Button variant='secondary' size='icon-lg' aria-label={label} className='border-primary/10 print:hidden' />
<Separator />
```

원본:

- `apps/resume/shared/ui/button.tsx`. 지운다
- `apps/resume/shared/ui/separator.tsx`. 지운다

쓰는 곳:

- `apps/resume/widgets/resume-edit-controls.tsx` 의 버튼 세 개. 옮길 자리는 [폼 문서](./forms-feedback.md)의 "이력서 편집 조작" 을 따른다
- `apps/resume/widgets/layout/go-to-top.tsx` 의 맨 위로 버튼. `src/shared/ui/page-scroll-tools.tsx` 로 바꾸고 언어 전환은 따로 남긴다. [셸 문서](./shell-navigation.md)를 따른다
- `apps/resume/features/common/section-header.tsx` 의 구분선. import 만 바꾼다

Tailwind 가 컴포넌트의 클래스를 찾으려면 `src/app/sites/resume/globals.css` 가 `@sharpening/core/theme` 을 가져와야 한다. 이 파일은 색, 글꼴, 모서리도 정하므로 그 뒤의 `@theme inline` 에서 resume 의 값을 다시 적는다.

| 값 | resume 이 유지할 값 |
| --- | --- |
| `--color-background` | `var(--sp-card)` |
| `--font-sans` | Noto Sans KR 로 시작하는 지금 목록 |
| `--radius-xs` | `var(--sp-radius-control)` |

`--breakpoint-xs` 는 쓰는 클래스가 없다. 435px 이하에서 글자를 줄이는 규칙은 미디어 질의라 그대로 남는다.

확인할 것:

- [ ] 본문 글꼴이 Noto Sans KR 이다. 지금처럼 `:root` 에 `--font-sans` 를 적으면 적용되지 않는다. theme 이 글꼴을 클래스에 직접 넣는다
- [ ] 바탕이 카드 색이고 기술 배지의 모서리가 2px 다
- [ ] 바꾸기 전과 후의 인쇄 PDF 가 같다. 쪽수와 줄바꿈을 세 언어에서 비교한다
- [ ] 인쇄에 편집 버튼, 언어 전환, 맨 위로 버튼이 나오지 않는다
- [ ] 편집 버튼은 36px 그대로다. 아이콘은 16px 에서 14px 로 준다
- [ ] 키보드로 이동했을 때 초점이 보인다. 3px 링이 테두리 색 변화로 바뀐다. 잘 보이지 않으면 `focus-visible:ring-1 focus-visible:ring-ring` 을 더한다
- [ ] 저장하는 동안 저장과 취소 버튼이 잠긴다
- [ ] 맨 위로 버튼이 숨어 있을 때 Tab 으로 초점이 가지 않는다
- [ ] 글자를 선택했을 때의 배경색이 바뀐다. theme 이 정하는 색이다. 그대로 둘지 화면을 보고 정한다

## trip 의 진행 막대

새 파일: `src/shared/trip/ui/animated-progress.tsx`

```ts
AnimatedProgress: FC<{ value: number; label: string; className?: string }>
```

원본:

- `apps/trip/shared/ui/motion/animated-progress.tsx`

쓰는 곳은 `apps/trip/features/intro/intro-showcase.tsx`, `apps/trip/features/trip-viewer/bookings-panel.tsx`, `apps/trip/features/trip-viewer/trip-sidebar.tsx` 다.

`div` 로 만든 막대를 Sharpening `Progress` 로 바꾸고, 화면에 들어오면 값을 0 에서 목표 값으로 바꾸는 일만 남긴다. `Progress` 에 0.2초 전환이 있어 막대가 채워진다. trip 은 움직임을 적극적으로 쓰기로 했으므로(ADR-0007) 이 효과를 남긴다.

확인할 것:

- [ ] 화면에 들어오기 전에도 화면 낭독기가 목표 값을 읽는다. `aria-valuenow` 와 `getValueLabel` 에 반올림한 목표 값을 따로 넘긴다. `getValueLabel` 을 빠뜨리면 `aria-valuetext` 가 0% 로 남는다
- [ ] 값이 0 보다 작거나 100 보다 커도 막대가 넘치지 않는다
- [ ] 높이가 4px 이다. `Progress` 의 기본은 6px 이므로 `h-1` 을 준다
- [ ] 채움 색이 전경색에서 `primary` 로 바뀐 것을 두 테마에서 본다
- [ ] 체크를 바꾸면 막대가 바로 따라 움직인다

## 테스트 실행과 준비 파일

새 파일. 구조 문서의 1단계에서 만든다.

- `bunfig.toml`: 준비 파일을 지정한다
- `tests/setup.ts`: 주소 환경변수 지우기, happy-dom 등록, `server-only` 대체, `afterEach(cleanup)` 만 한다
- `tests/support/`: 필요한 파일이 부르는 함수. 번역 모의는 `tests/support/next-intl.ts` 다

```ts
GlobalRegistrator.register({ url: 'http://localhost:3000/', settings: { navigation: { disableChildFrameNavigation: true } } })
```

원본:

- `apps/calendar/tests/setup.ts`, `apps/luck/tests/setup.ts`: 등록만 한다. 없앤다
- `apps/storage/tests/setup.ts`: 가짜 서버를 모든 시험 앞뒤에서 켜고 끈다
- `apps/trip/tests/setup.ts`: 번역, 링크, 이동을 한국어 고정 모의로 바꾼다
- `apps/calendar/bunfig.toml`, `apps/luck/bunfig.toml`, `apps/storage/bunfig.toml`, `apps/trip/bunfig.toml`
- `apps/keyboard-studio/vitest.config.ts`. 지운다

실행 명령은 `bun test --isolate` 다.

임시 복사본에서 앱마다 위의 준비 파일 하나로 돌린 결과다. 테스트 코드는 고치지 않았다. badge 는 다시 만들므로 뺐고 blog 와 resume 에는 테스트가 없다.

| 앱 | 지금 통과 | 준비 파일을 바꾼 뒤 |
| --- | --- | --- |
| calendar | 131 | 131 |
| iidx-rank | 242 | 242 |
| keyboard-studio | 409 | 409 |
| luck | 46 | 46 |
| scan-cropper | 54 | 54 |
| storage | 108 | 108 |
| trender | 11 | 11 |
| trip | 616 | 425 |

- 표의 값은 `--isolate` 없이 돌린 것이다. calendar, iidx-rank, keyboard-studio, storage 는 `--isolate` 로 돌려도 같다. luck, scan-cropper, trender 는 `--isolate` 로 돌려 보지 않았다.
- keyboard-studio 는 vitest 에서 가져오는 줄을 고치지 않아도 `bun test` 로 돈다. 건너뛴 2개는 KiCad 가 있어야 한다. KiCad 를 끈 상태로만 확인했다.
- storage 의 시험은 가짜 서버를 쓰지 않는다. 켜지 않아도 모두 통과한다. `apps/storage/tests/msw/` 는 옮기지 않고 `msw` 를 지운다.
- trip 은 41개 파일의 191개가 번역 모의가 없어 실패한다. 모의를 함수로 옮겨 41개 파일의 import 바로 아래에서 부르고 아래의 세 파일을 고치면 `--isolate` 로 616개가 모두 통과한다.
- `--isolate` 를 빼면 앞 파일의 모의가 다음 파일에 남는다. 함수로 옮긴 뒤 빼고 돌리면 3개가 실패하고 19개는 실행되지 않는다.

사이트마다 다른 것:

- 번역 모의는 문구 파일과 언어를 인자로 받는다. trip 은 한국어 문구를 넘긴다.
- 링크와 이동 모의의 대상은 `@/i18n/navigation` 에서 `@shared/i18n/navigation` 으로 바뀐다.

확인할 것:

- [ ] 옮긴 뒤 사이트마다 통과한 수가 표의 "지금 통과" 보다 적지 않다
- [ ] 번역 모의 함수는 import 문 다음, 그 파일의 `mock.module` 과 `await import` 앞에서 부른다. 부르는 일을 import 한 줄로 대신하면 13개 파일이 실패한다. 파일 끝에서 부르면 그 파일의 모의를 덮는다
- [ ] 모의의 치환을 실제 next-intl 의 번역 함수로 바꾼 뒤 없는 키가 오류로 드러난다
- [ ] 아래 세 파일에 `MotionGlobalConfig.skipAnimations = true` 를 넣는다. 지금도 따로 돌리면 5개가 실패한다. 다른 파일의 `motion/react` 모의가 남아 있어 전체 실행에서만 통과한다. 넣은 뒤에는 따로 돌려도, `--isolate` 로 돌려도 통과한다
    - `apps/trip/tests/features/trip-editor/basics-form.test.tsx`
    - `apps/trip/tests/features/trip-editor/bookings-form.test.tsx`
    - `apps/trip/tests/features/trip-editor/sidebar-form.test.tsx`
- [ ] keyboard-studio 의 31개 파일이 `bun:test` 에서 가져온다. 바꿀 이름은 `describe`, `expect`, `test` 뿐이다
- [ ] `apps/keyboard-studio/entities/pcb/generate-kicad.test.ts` 는 새 환경변수 이름 `KEYBOARD_KICAD_CLI` 를 읽는다. KiCad 가 있는 컴퓨터에서 건너뛰던 2개를 한 번 돌린다
- [ ] `package.json` 에 `vitest` 와 `msw` 가 없다

## Vercel 통계 코드 삭제

옮기지 않고 지운다. 사용자가 Vercel 을 쓰지 않기로 했고 이 코드는 Vercel 밖에서 기록하지 않는다.

지울 것:

| 원본 | 내용 |
| --- | --- |
| `apps/blog/app/layout.tsx` | `Analytics` |
| `apps/iidx-rank/src/app/[locale]/layout.tsx` | `Analytics`, `SpeedInsights` |
| `apps/resume/app/[lang]/layout.tsx` | `Analytics`, `SpeedInsights` |
| `apps/scan-cropper/src/app/[locale]/layout.tsx` | `Analytics`, `SpeedInsights` |
| `apps/scan-cropper/src/instrumentation.ts` | 파일 전체 |
| `apps/trender/app/layout.tsx` | `Analytics` |
| `apps/trip/app/[locale]/layout.tsx` | `Analytics`, `SpeedInsights` |
| `apps/trip/shared/lib/analytics.ts` | 파일 전체 |

trip 의 `trackEvent` 를 부르는 일곱 곳도 지운다.

- `apps/trip/entities/community/community.query.ts` 한 곳
- `apps/trip/entities/trip/trip.query.ts` 네 곳
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` 한 곳
- `apps/trip/widgets/trip-viewer/public-trip-actions.tsx` 한 곳

확인할 것:

- [ ] 가져오는 코드를 모두 지운 다음에 `package.json` 에서 `@vercel/analytics`, `@vercel/speed-insights`, `@vercel/otel` 을 뺀다. 순서가 바뀌면 빌드가 실패한다
- [ ] blog 의 Google Analytics 와 Tag Manager 는 남는다. 지금은 `VERCEL` 환경변수로 켜지므로 그대로 옮기면 오류 없이 꺼진다. 조건을 blog 의 환경변수로 바꾸고, 개발과 시험용 운영 빌드에서는 켜지지 않게 한다
- [ ] scan-cropper 의 CSP 에서 Vercel 통계 주소 두 개를 뺀다
- [ ] iidx-rank 의 개인정보처리방침에서 처리 업체와 수집 항목의 Vercel 문구를 세 언어 모두 고친다. 화면은 `apps/iidx-rank/src/widgets/privacy-policy/privacy-policy.tsx` 다. 고치는 날은 도메인을 옮기는 날에 맞춘다
- [ ] trip 에서 여행 만들기, 샘플로 만들기, 가져오기, 즐겨찾기, 공유 링크 복사, 글쓰기, AI 요청의 집계가 더는 남지 않는다. 사용자에게 알린다

## Sharpening 대조표에 더할 제약

| 없는 것 | 지금 대신 쓰는 파일 |
| --- | --- |
| `popover` 의 `Anchor` | `pointer-popover-anchor.tsx` |
| `dropdown-menu`, `context-menu`, `menubar` 의 하위 메뉴 | `dropdown-submenu.tsx` |
| 방향, 최소 크기, 문구를 받는 크기 조절 패널 | `resizable.tsx` |
| 통계 칸 | `fact-tiles.tsx` |
| 부모 높이를 채우는 버튼 크기 | `cell-button.tsx` |

- `ResizableSplit` 은 가로로만 나누고, 비율이 20~80% 로 고정이고, 손잡이 이름이 한국어다. `lg` 보다 좁으면 손잡이가 사라진다.
- 앞의 두 개를 Sharpening 에 추가하면 직접 만든 파일 두 개를 지울 수 있다.

## 사이트 폴더로 옮길 때 지킬 것

### calendar 의 좌표에 붙는 팝오버

`apps/calendar/shared/ui/popover-anchor.tsx` 를 `src/shared/calendar/ui/pointer-popover-anchor.tsx` 로 옮긴다. `PointerPopoverAnchor: FC<{ x: number; y: number }>` 이고 `createPointerVirtualRef` 를 안에 넣는다. 쓰는 곳은 `apps/calendar/features/calendar/calendar-event-detail.tsx` 와 `apps/calendar/features/calendar/calendar-event-edit-popover.tsx` 다.

- [ ] 누른 자리에서 팝오버가 열리고 화면 끝에서 잘리지 않는다
- [ ] `radix-ui` 가 한 버전만 설치돼 있다. 버전이 둘이면 Sharpening 의 `Popover` 와 이어지지 않는다
- [ ] Sharpening 에 `PopoverAnchor` 가 생기면 이 파일을 지운다

### keyboard-studio 의 하위 메뉴

`apps/keyboard-studio/ui/dropdown-submenu.tsx` 를 `src/shared/keyboard-studio/ui/dropdown-submenu.tsx` 로 옮긴다. 쓰는 곳은 `apps/keyboard-studio/widgets/layout-panel.tsx` 의 색 테마 메뉴 하나다.

- [ ] 치수를 Sharpening 메뉴에 맞춘다. 항목 높이는 `h-7`, 최소 폭은 `min-w-44`, `collisionPadding` 은 8 이다. 부르는 쪽의 `min-w-44` 는 지운다
- [ ] 오른쪽 화살표 키로 열고 왼쪽 화살표 키로 닫는다

### keyboard-studio 의 크기 조절 패널

`apps/keyboard-studio/ui/resizable.tsx` 를 `src/shared/keyboard-studio/ui/resizable.tsx` 로 옮긴다. 쓰는 곳은 `apps/keyboard-studio/widgets/keeb-studio.tsx` 하나다. `react-resizable-panels` 를 남긴다.

- [ ] 폭 1023px 이하에서 위아래로 나뉘고 손잡이로 조절된다
- [ ] 크기를 `'24%'` 처럼 단위가 있는 문자열로 넘긴다. 설치된 버전은 숫자를 px 로 읽어, 지금은 편집기의 최소 크기 24 가 24px 로 적용된다
- [ ] 손잡이에 영어 이름을 `aria-label` 로 준다

### trip 의 움직임 효과

| 원본 | 새 경로 |
| --- | --- |
| `apps/trip/shared/lib/motion.ts` | `src/shared/trip/lib/motion.ts` |
| `apps/trip/shared/hooks/use-motion-preference.ts` | `src/shared/trip/hooks/use-motion-preference.ts` |
| `apps/trip/shared/ui/motion-provider.tsx` | `src/shared/trip/ui/motion-provider.tsx` |
| `apps/trip/shared/ui/motion/fade-in.tsx` | `src/shared/trip/ui/fade-in.tsx` |
| `apps/trip/shared/ui/motion/reveal.tsx` | `src/shared/trip/ui/reveal.tsx` |
| `apps/trip/shared/ui/motion/stagger-list.tsx` | `src/shared/trip/ui/stagger-list.tsx`, `src/shared/trip/ui/stagger-item.tsx` |
| `apps/trip/shared/ui/motion/animated-number.tsx` | `src/shared/trip/ui/animated-number.tsx` |
| `apps/trip/shared/ui/motion/page-transition.tsx` | `src/shared/trip/ui/page-transition.tsx` |
| `apps/trip/shared/ui/motion/text-reveal.tsx` | `src/features/trip/intro/text-reveal.tsx` |

모양:

- `FadeIn: FC<PropsWithChildren<{ as?: 'div' | 'section' | 'span' | 'p'; delay?: number; className?: string }>>`
- `Reveal: FC<PropsWithChildren<{ as?: 'div' | 'li'; delay?: number; className?: string }>>`
- `StaggerList: FC<PropsWithChildren<{ as?: 'div' | 'ul' | 'ol'; className?: string }>>`
- `StaggerItem: FC<PropsWithChildren<{ as?: 'div' | 'li'; className?: string }>>`
- `AnimatedNumber: FC<{ value: number; className?: string }>`
- `TextReveal: FC<{ text: string; className?: string }>`

넘기는 곳이 없는 속성(`offsetY`, `duration`, `margin`, `stagger`, `format`)과 쓰는 곳이 없는 상수(`FADE_UP`, `HERO_FADE_UP`, `STAGGER_CONTAINER`, `STAGGER_CONTAINER_HERO`, `MOTION_STAGGER_HERO`)는 지운다. `TextReveal` 은 `h1` 로 고정한다.

- [ ] `MotionProvider` 는 trip 의 레이아웃에만 있다. OS 의 모션 줄이기 설정을 따르지 않는 것은 trip 의 결정이라 다른 사이트에 적용하면 안 된다
- [ ] 시간과 곡선을 Sharpening 값에 맞춘다. 나타나는 효과는 0.18초에서 0.15초, 막대는 0.24초에서 0.2초, 곡선은 `[0.2, 0, 0, 1]` 이다. `apps/trip/features/trip-viewer/day-picker.tsx` 의 `duration-240` 두 곳은 `duration-200` 이다. 조금 빨라지므로 화면에서 본다
- [ ] `use-motion-preference.ts` 는 `src/shared/hooks/use-stored-value.ts` 로 읽고 쓴다. 저장 키 `trip-motion` 을 바꾸지 않는다. 방문자의 설정이 남는다
- [ ] 앱의 모션 줄이기를 켜면 숫자가 바로 목표 값으로 나온다
- [ ] `StaggerList` 의 상태 이름을 `motion.ts` 의 상수로 내보내고 `apps/trip/widgets/trips/trip-list-widget.tsx` 가 그것을 쓴다. 지금은 `hidden` 과 `visible` 을 따로 적어 맞춘다
- [ ] `TextReveal` 의 `h1` 에 `aria-label` 이 있고 안쪽 글자는 `aria-hidden` 이다. 단어가 따로 읽히지 않는다
- [ ] `PageTransition` 의 `data-page-transition` 을 유지한다. 인쇄 규칙이 이 속성을 고른다
- [ ] `apps/trip/tests/shared/page-transition.test.tsx` 와 `apps/trip/tests/shared/use-motion-preference.test.ts` 를 옮겨 통과한다

### iidx-rank 의 램프 요약

`apps/iidx-rank/src/features/profile-lamp-summary/profile-lamp-summary.tsx` 를 `src/features/iidx-rank/profile-lamp-summary/profile-lamp-summary.tsx` 로 옮긴다. 이미 Sharpening `Progress` 를 쓴다.

- [ ] 비율 계산은 `src/shared/lib/math.ts` 의 `toPercent` 를 쓰고 파일 안의 `PERCENT_SCALE` 을 지운다
- [ ] `checker-micro-label` 은 Sharpening `Typography` 의 `micro` 로 바꾼다. iidx-rank 의 열 파일이 쓴다. `Label` 에는 `typographyVariants({ variant: 'micro' })` 를 `className` 으로 넘긴다. `sp-micro-label` 클래스는 레이어 안에 있어 `Label` 의 글자 크기와 색에 진다

## 합치지 않는 것

- **가로 막대 목록** (`apps/iidx-rank/src/features/bar-count-list/bar-count-list.tsx`, `apps/trender/features/home/keyword-ranking.tsx`): 순위 번호와 행 높이가 다르다. trender 의 키워드 칸을 유지하기로 하면 [목록 문서](./lists-filters.md)의 방법으로 합친다.
- **램프 요약** (`apps/iidx-rank/src/features/profile-lamp-summary/profile-lamp-summary.tsx`): 막대가 글자 아래에 있는 두 줄 모양이다. 합치면 막대 위치를 고르는 속성이 생긴다.
- **좌표에 붙는 팝오버** (`apps/calendar/shared/ui/popover-anchor.tsx`): 다른 사이트에는 누른 좌표에 여는 팝오버가 없다.
- **하위 메뉴** (`apps/keyboard-studio/ui/dropdown-submenu.tsx`): 쓰는 곳이 하나다. Sharpening 에 추가하는 것이 맞다.
- **크기 조절 패널** (`apps/keyboard-studio/ui/resizable.tsx`): 쓰는 화면이 하나이고 Sharpening 의 것은 위아래로 나누지 못한다.
- **움직임 상수와 provider** (`apps/trip/shared/lib/motion.ts`, `apps/trip/shared/ui/motion-provider.tsx`): `motion` 을 쓰는 사이트가 trip 뿐이고 OS 설정을 따르지 않는 결정이 묶여 있다.
- **나타나는 효과 두 개** (`apps/trip/shared/ui/motion/fade-in.tsx`, `apps/trip/shared/ui/motion/reveal.tsx`): 하나는 그려질 때, 하나는 스크롤로 들어올 때 시작한다. 합치면 시작 조건을 고르는 속성이 생긴다.
- **차례로 나타나는 목록** (`apps/trip/shared/ui/motion/stagger-list.tsx`): 다른 사이트에 같은 역할이 없다.
- **세어 올라가는 숫자** (`apps/trip/shared/ui/motion/animated-number.tsx`): trip 의 모션 설정에 묶여 있다. 공통 칸에는 값으로 넣는다.
- **단어마다 나타나는 제목** (`apps/trip/shared/ui/motion/text-reveal.tsx`): 소개 화면의 제목 한 곳만 쓴다.
- **화면 전환 효과** (`apps/trip/shared/ui/motion/page-transition.tsx`): trip 의 `template.tsx` 만 쓰고 인쇄 규칙과 이어져 있다.
- **아이콘이 앞에 오는 새 탭 버튼** (`apps/trender/app/article/[id]/page.tsx`, `apps/keyboard-studio/widgets/pcb-panel.tsx`, `apps/trip/features/trip-editor/share-panel.tsx`, `apps/blog/features/editor/editor-unconfirmed-create-alert.client.tsx`, `apps/resume/features/resume/header-list.tsx`): 넣으면 아이콘 위치를 고르는 속성이 생긴다. Sharpening `Button` 과 `a` 를 그대로 쓴다.
- **행 전체가 새 탭 링크인 목록** (`apps/trip/features/trip-viewer/trip-sidebar.tsx` 의 링크 목록): 제목과 설명 두 줄이 있고 아이콘이 오른쪽 끝에 있다.
- **토큰 발급 폼과 목록** (`apps/trip/widgets/developer-api/developer-api-settings.tsx`): 받는 값, 저장소, 목록의 칸이 관리 화면과 다르다.
- **제품 이벤트 기록** (`apps/trip/shared/lib/analytics.ts`): Vercel 밖에서 기록되지 않아 지운다.
- **iidx-rank 의 움직임 상수** (`apps/iidx-rank/src/shared/constants/ui.ts` 의 `MOTION_` 세 개): 쓰는 곳이 없어 옮기지 않는다.
