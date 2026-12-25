# 검색 메타데이터, JSON-LD, 공유 이미지 공통화

기준일: 2026-12-25. 앱마다 따로 있는 메타데이터, robots, sitemap, llms.txt, JSON-LD, 공유 이미지(OG) 코드를 합치는 방법을 적는다. 파일 이름은 [structure.md](../structure.md) 의 공통 파일 이름표를 따른다.

- 합칠 묶음마다 절이 하나다. 원본 경로는 지금 레포의 경로다.
- "사이트에서 받는 값" 은 사이트마다 달라서 속성이나 인자로 넘길 것이다.
- "잃기 쉬운 동작" 은 구현한 사람이 하나씩 확인하고 체크한다.
- 앱 코드와 Next 16.4.6 의 소스를 읽어 확인했다. 빌드와 화면은 실행하지 않았다.

## 먼저 알아 둘 Next 의 동작

여러 절에 함께 걸리는 것만 모았다.

- `robots`, `manifest`, `favicon.ico` 는 `src/app` 최상위에서만 인식된다. 사이트 폴더에서는 route handler 나 `public/sites/<사이트>` 파일로 만든다. `sitemap.ts` 는 사이트 폴더에서도 인식된다.
- 사이트 폴더에 `icon.svg` 나 `opengraph-image.tsx` 를 두면 Next 가 만든 주소에 `/sites/<사이트>` 가 들어간다. 괄호 폴더 아래면 이름 뒤에 해시도 붙는다. 그래서 두 파일 규칙을 쓰지 않는다.
- 폴더 이름을 `opengraph-image` 로 하고 `route.tsx` 를 두어도 Next 는 메타데이터 라우트로 본다. 이미지 라우트는 `og` 폴더에 둔다.
- 메타데이터 객체에 키가 있으면 값이 `undefined` 여도 상위 layout 의 값을 지운다. `description` 과 `robots` 가 그렇다. 값이 없으면 키를 넣지 않는다.
- `openGraph`, `twitter`, `alternates` 는 통째로 바뀐다. 화면이 하나라도 정하면 layout 의 같은 묶음은 남지 않는다.
- route handler 는 기본으로 저장되지 않는다. `robots.ts` 와 `manifest.ts` 는 저장됐으므로, route 로 바꿀 때 `export const dynamic = 'force-static'` 을 적는다.
- route 에 `revalidate` 를 양수로 적거나 `generateStaticParams` 를 두면 저장 대상이 된다. 동적 구간이 없는 route 는 빌드할 때 한 번 실행된다. blog 의 `sitemap.xml`, `feed.xml`, `llms.txt`, `/og/site` 와 resume 의 `sitemap.xml` 이 이때 hub 를 부른다.
- 저장 대상인 route 는 404 응답도 같은 시간 동안 저장한다. `generateStaticParams` 를 둔 화면도 같다. 받을 값이 정해져 있으면 `dynamicParams = false` 로 막는다.
- `revalidate` 에는 숫자를 직접 적는다. 상수나 계산식은 인식되지 않는다.

hub 를 끈 상태에서 빌드가 끝나야 하므로, 위에 적은 텍스트 route 는 `connection()` 을 부르고 조회 결과만 저장한다. blog 의 조회 함수는 이미 300초 동안 저장한다. 이 route 의 `revalidate` 는 지운다. `/og/site` 도 같은 방법으로 빌드에서 빼고, 그린 이미지는 nginx 가 저장한다.

- [x] hub 와 DB 를 끈 상태에서 빌드가 끝난다
- [x] `robots.txt`, `sitemap.xml`, `llms.txt`, `feed.xml`, `manifest.webmanifest`, `favicon.ico`, `icon.svg` 가 사이트마다 다르게 나온다
- [x] 어떤 응답에도 `/sites/` 로 시작하는 주소가 없다. HTML 의 `head`, sitemap, llms.txt, 피드를 모두 본다

## 사이트 이름, 주소, 언어

새 파일:

- `src/shared/constants/site.ts`: 모든 사이트의 표
- `src/shared/<사이트>/constants/site.ts`: 한 사이트만 쓰는 상수
- `src/shared/server/site-origin.ts`: 환경변수로 주소를 덮어쓰는 서버 전용 함수 `getSiteOrigin`

원본:

- `apps/iidx-rank/src/shared/constants/site.ts`
- `apps/scan-cropper/src/shared/seo/site.ts`
- `apps/scan-cropper/src/shared/i18n/locale.ts`
- `apps/trip/shared/constant/site.ts`
- `apps/trip/i18n/routing.ts`
- `apps/iidx-rank/src/shared/i18n/routing.ts`
- `apps/resume/shared/constants/seo.ts`
- `apps/blog/lib/constants.ts`, `apps/blog/entities/owner.constant.ts`
- `apps/storage/shared/constant/brand.ts`, `apps/storage/app/sitemap.ts`
- `apps/calendar/app/layout.tsx`, `apps/keyboard-studio/app/layout.tsx`, `apps/trender/app/layout.tsx`
- `apps/luck/ui/layout.tsx`

모양:

```ts
type SiteSeoConfig = { name: string; origin: string; defaultLocale: Locale; localePathPrefix: Partial<Record<Locale, string>> }
type SiteId = keyof typeof SITES
const OWNER: { name: string; url: string }
getSiteOrigin(site: SiteId): string
```

- `getSiteOrigin` 만 `site-origin.ts` 에 두고 나머지는 `site.ts` 에 둔다. `site-origin.ts` 는 `server-only` 를 가져온다. `site.ts` 는 `site-origin.ts` 를 가져오지 않는다.
- `SiteSeoConfig` 는 이 문서에 필요한 칸이다. 호스트와 환경변수 접두사 칸은 `structure.md` 의 사이트 표에 있다.
- `OWNER.url` 은 blog 의 주소에서 가져온다. 주소를 두 번 적지 않는다.
- 언어 코드와 `ko_KR` 같은 Open Graph 표기는 `src/shared/i18n/locale.ts` 에 하나만 둔다.
- `src/shared/i18n/routing.ts` 의 언어 목록은 `LOCALES` 다. iidx-rank 와 trip 이 함께 쓰는 기본 언어는 그 파일에 사이트 이름 없이 적고, 이 표의 두 값과 같은지 `tests/shared/constants/site.test.ts` 가 비교한다.

사이트별 언어 경로:

| 사이트 | 기본 언어 | 언어별 접두사 |
| --- | --- | --- |
| iidx-rank, trip | ko | ko 없음, ja `/ja`, en `/en` |
| scan-cropper | en | en 없음, ko `/ko`, ja `/ja` |
| resume | ko | ko `/ko`, en `/en`, ja `/jp` |
| keyboard-studio | en | 없음 |
| blog, calendar, gumyo, luck, storage, trender | ko | 없음 |

storage 는 언어가 셋이지만 주소가 하나라 접두사가 없다. badge 는 시안이 승인되면 정한다.

사이트에서 받는 값:

- iidx-rank: 확장 프로그램 주소, 방침 시행일, 이슈 주소, 문의처
- scan-cropper: `SEO_KEYWORDS`, `APP_VERSION`, `SITE_UPDATED_AT`, 소스 주소, 공유 이미지 경로
- resume: `PROFILE_SKILLS`, `PROFILE_LINKS`, 이미지 설명
- trip: `SITE_DESCRIPTION_EN`. `SITE_DESCRIPTION` 은 쓰는 곳이 없어 옮기지 않는다

주소 덮어쓰기는 `site-origin.ts` 에서만 한다.

- 덮어쓰는 때는 사이트 표의 `originOverride` 칸이 정한다. 값은 `structure.md` 의 사이트 표에 있다. 환경변수 이름은 접두사에 `SITE_URL` 을 붙인다.
- `always` 는 운영 빌드에서도 쓴다. hub 로그인을 시험할 때 시험 호스트로 띄우는 blog, calendar, gumyo, resume, storage 다.
- `development` 는 `NODE_ENV` 가 `development` 일 때만 쓴다. trip 이다. 운영 빌드의 canonical 은 항상 운영 주소다. `VERCEL_ENV` 조건만 뺀다.
- 나머지 사이트는 덮어쓰지 않는다.

잃기 쉬운 동작:

- [x] `SITES` 에는 운영 주소만 있다. 브라우저 코드도 이 파일을 가져오므로 환경변수를 읽지 않는다
- [x] http 나 https 가 아니거나 잘못된 주소를 환경변수에 넣으면 운영 주소를 쓴다
- [x] 환경변수의 끝 슬래시가 결과에 남지 않는다
- [ ] 시험용 blog 이미지는 빌드할 때 `BLOG_SITE_URL` 을 넣는다. 저장되는 route 와 화면에는 빌드 때의 주소가 남는다
- [x] trip 의 `NEXT_PUBLIC_APP_URL` 은 `apps/trip/shared/lib/auth-client.ts` 와 `apps/trip/features/trip-editor/share-panel.tsx` 가 브라우저에서도 읽는다. 서버 전용 이름으로 바꾸면 값이 없다. 인증 클라이언트는 주소를 빼고 같은 출처를 부르고, 공유 주소는 서버에서 `getSiteOrigin('trip')` 으로 만들어 속성으로 넘긴다. 편집 화면의 공유 주소는 사이트 표의 운영 주소를 쓴다
- [x] iidx-rank 의 이름은 세 언어 문구에서 모두 같다. 표의 `name` 하나로 바꾸고 화면의 이름이 그대로인지 본다

## 언어별 경로와 절대 주소

새 파일: `src/shared/lib/seo/localized-url.ts`

원본:

- `apps/iidx-rank/src/shared/lib/seo.ts` (기준으로 쓴다)
- `apps/trip/shared/lib/seo.ts`
- `apps/scan-cropper/src/shared/seo/site.ts`, `apps/scan-cropper/src/shared/i18n/locale.ts`, `apps/scan-cropper/src/app/sitemap.ts`
- `apps/resume/shared/constants/seo.ts`
- `apps/blog/lib/seo/json-ld/site-json-ld.ts` 의 `toAbsoluteUrl`

모양:

```ts
getSiteLocales(site: SiteId): Locale[]
getLocalizedPath(site: SiteId, path: string, locale?: Locale): string
getLocalizedPaths(site: SiteId, paths: readonly string[]): string[]
getAbsoluteUrl(site: SiteId, pathOrUrl: string, options?: { origin?: string }): string
getLocalizedUrl(site: SiteId, path: string, options?: { locale?: Locale; origin?: string }): string
getLanguageAlternates(site: SiteId, path: string, options?: { origin?: string }): Record<string, string>
```

- 언어를 주지 않으면 기본 언어를 쓴다. 경로 규칙은 사이트 표의 `localePathPrefix` 에서 읽는다. `getSiteLocales` 는 접두사가 있는 언어의 목록을 주고, 없으면 기본 언어 하나를 준다.
- 앞에 `/` 가 없는 경로에는 붙인다.
- `origin` 을 주지 않으면 운영 주소를 쓴다. 서버의 메타데이터 코드는 `getSiteOrigin(site)` 의 값을 넘긴다. 이 파일은 브라우저에서도 쓰므로 `server-only` 를 가져오지 않는다.
- `getLocalizedPaths` 는 경로마다 모든 언어의 주소를 만든다. robots 의 차단 목록에 쓴다.
- iidx-rank 의 함수는 언어가 첫 인자였다. 옮길 때 인자 순서를 모두 고친다.
- trip 의 `toAbsoluteSiteUrl` 은 쓰는 곳이 없어 지운다.

사이트에서 받는 값: 사이트 이름과 경로뿐이다.

잃기 쉬운 동작:

- [x] 루트 주소는 끝 슬래시 없이 나온다. 기본 언어는 `https://trip.gumyo.net`, 영어는 `https://trip.gumyo.net/en` 이다
- [x] trip 의 영어와 일본어 홈이 `/en/`, `/ja/` 에서 `/en`, `/ja` 로 바뀐다. canonical, hreflang, sitemap, JSON-LD 가 모두 같은 표기다
- [x] blog 의 루트도 끝 슬래시를 뗀다. Next 가 만드는 canonical 은 지금도 슬래시가 없고 sitemap 과 JSON-LD 에만 있다
- [x] `getAbsoluteUrl` 은 언어를 붙이지 않는다. 파일 주소와 `/sitemap.xml` 에 쓴다. resume 에서 `/ko/sitemap.xml` 이 되지 않는다
- [x] `getAbsoluteUrl` 은 이미 완성된 주소를 그대로 돌려준다. blog 로그의 이미지가 이 동작을 쓴다
- [x] 쿼리가 있는 경로도 된다. 예: `/board?page=2` 는 `/en/board?page=2` 가 된다
- [x] `x-default` 는 기본 언어의 주소다. resume 은 `/ko` 다
- [x] resume 의 hreflang 은 `ja` 이고 주소는 `/jp` 다
- [x] 언어가 하나인 사이트에서는 `getLanguageAlternates` 가 빈 객체를 돌려주고 hreflang 이 나오지 않는다

옮길 테스트: `apps/iidx-rank/src/shared/lib/__tests__/seo.test.ts` 의 경로 부분, `apps/trip/tests/shared/seo.test.ts`. trip 테스트의 canonical 기대값은 절대 주소로 바뀐다.

## 페이지 메타데이터

새 파일: `src/shared/lib/seo/create-page-metadata.ts`

원본:

- `apps/iidx-rank/src/shared/lib/seo.ts`
- `apps/trip/shared/lib/metadata.ts`
- `apps/blog/lib/seo/site-metadata.ts` 의 `createAlternates`, `createSocialMetadata`
- `apps/blog/lib/seo/home-metadata.ts`, `apps/blog/lib/seo/log-metadata.ts`, `apps/blog/lib/seo/article-list-metadata.ts`, `apps/blog/lib/seo/article-metadata.ts` (부르는 쪽)
- `apps/scan-cropper/src/shared/seo/metadata.ts`
- `apps/resume/app/[lang]/layout.tsx`
- `apps/luck/ui/layout.tsx`, `apps/luck/router/pages.tsx`
- `apps/calendar/app/layout.tsx` 의 `openGraph.url`

모양:

```ts
type SocialImage = { url: string; width?: number; height?: number; alt?: string; type?: string }
type PageMetadataInput = { path: string; title: string | { absolute: string }; description?: string; locale?: Locale; image?: SocialImage; twitterCard?: 'summary' | 'summary_large_image'; openGraph?: OpenGraphDetails; robots?: Metadata['robots']; types?: Record<string, string> }
createPageMetadata(site: SiteId, input: PageMetadataInput) // satisfies Metadata
const NO_INDEX_ROBOTS: { index: false; follow: false }
const NO_INDEX_FOLLOW_ROBOTS: { index: false; follow: true }
```

- `OpenGraphDetails` 는 `article` 과 `profile` 의 칸만 가진 union 이다. 주지 않으면 `website` 다.
- 카드를 주지 않으면 이미지가 있을 때 `summary_large_image`, 없을 때 `summary` 다.
- 반환 타입을 적지 않고 `satisfies Metadata` 로 둔다. `Metadata` 로 넓히면 iidx-rank 의 테스트가 `alternates.canonical` 을 읽지 못한다.
- 사이트 이름과 Open Graph 의 언어 표기는 사이트 표와 `locale.ts` 에서 읽는다.

사이트에서 받는 값:

- blog: RSS 주소를 `types` 로 모든 화면에 넘긴다. 글은 `text/markdown` 주소를 더 넘긴다. 홈의 제목은 `{ absolute: 사이트 이름 }` 이다.
- calendar: `/` 와 `/about` 이 `path` 를 넘긴다. 지금은 layout 의 `openGraph.url` 하나를 모든 화면이 물려받는다. 뼈대의 layout 에는 이 값이 없다.
- iidx-rank: 홈의 제목은 absolute 다. 프로필은 이미지가 있어도 `summary` 를 넘긴다.
- scan-cropper: 두 화면의 제목이 모두 absolute 다. 이미지의 `type` 과 언어별 `alt` 를 넘긴다.
- resume: 제목이 absolute 다. `profile` 에 이름, 성, 사용자 이름을 넘긴다.
- trip: 여행과 게시글은 `article` 이다. 로그인한 사람만 보는 화면은 `NO_INDEX_ROBOTS` 를 넘긴다.
- luck: canonical 과 이미지 주소를 요청 주소가 아니라 사이트 표에서 만든다.
- 색인 제외: trip 과 blog 의 로그인, 편집, 설정 화면은 `NO_INDEX_ROBOTS`, blog 의 필터된 목록과 iidx-rank 는 `NO_INDEX_FOLLOW_ROBOTS` 다. iidx-rank 의 `{ index: false }` 는 링크를 막지 않으므로 뒤의 것과 뜻이 같다.

잃기 쉬운 동작:

- [x] 설명이 없으면 `description` 키가 없다. trip 의 소개 없는 프로필과 없는 게시글이 layout 의 설명을 물려받는다
- [x] 이미지가 없으면 `openGraph.images` 와 `twitter.images` 키가 없다
- [x] 색인할 화면에는 `robots` 키가 없다. blog 의 큰 이미지 미리보기 설정이 글과 목록에 그대로 나온다
- [x] 언어가 하나인 사이트에는 `alternates.languages` 키가 없다
- [x] `openGraph.title` 과 `twitter.title` 은 absolute 여부와 관계없이 문자열이다. 사이트 이름이 두 번 붙지 않는다
- [x] blog 의 모든 화면에 RSS 링크가 남아 있다
- [x] iidx-rank 의 2쪽 이후 목록은 canonical 에 쪽 번호가 있다
- [x] trip 의 공유 이미지를 route 로 옮기는 변경과 `apps/trip/app/[locale]/(shell)/s/[slug]/page.tsx` 가 `image` 를 넘기는 변경을 같은 커밋에 둔다. 하나만 바꾸면 여행의 이미지가 사라진다
- [x] trip 의 공개 여행은 큰 카드로 나온다. 지금은 이미지가 있어도 작은 카드다
- [x] calendar 의 `/` 와 `/about` 에 `og:url` 이 있고 각각 자기 주소다
- [x] luck 의 홈 canonical 은 `/` 가 아니라 최신 회차의 주소다. 결과가 아직 없으면 바로 앞 회차를 쓴다
- [x] luck 에서 결과가 없는 화면에는 canonical, 설명, 이미지가 없다. 이 화면은 이 함수를 쓰지 않고 제목만 정한다
- [x] `alternateLocale` 에 현재 언어가 들어 있지 않다. trip 에는 새로 생긴다

옮길 테스트: `apps/iidx-rank/src/shared/lib/__tests__/seo.test.ts` 의 메타데이터 부분, `apps/luck/tests/router/pages.test.tsx` 와 `apps/luck/tests/ui/layout.test.tsx` 의 메타 태그 검사.

## 루트 메타데이터와 viewport

새 파일:

- `src/shared/lib/seo/create-root-metadata.ts`
- `src/shared/lib/seo/root-viewport.constant.ts`

원본:

- `apps/blog/lib/seo/site-metadata.ts`, `apps/blog/lib/seo/seo.constant.ts`, `apps/blog/app/layout.tsx`
- `apps/resume/app/layout.tsx`
- `apps/scan-cropper/src/shared/seo/metadata.ts`, `apps/scan-cropper/src/app/[locale]/layout.tsx`
- `apps/calendar/app/layout.tsx`
- `apps/storage/app/layout.tsx`
- `apps/trender/app/layout.tsx`
- `apps/keyboard-studio/app/layout.tsx`
- `apps/trip/app/[locale]/layout.tsx`
- `apps/iidx-rank/src/app/[locale]/layout.tsx`

모양:

```ts
createRootMetadata(site: SiteId, input?: { title?: string; description?: string; locale?: Locale; image?: SocialImage; overrides?: Metadata }): Metadata
const INDEXABLE_ROBOTS: { index: true; follow: true; googleBot: { index: true; follow: true; 'max-image-preview': 'large'; 'max-snippet': -1; 'max-video-preview': -1 } }
const ROOT_VIEWPORT: { themeColor: { media: string; color: string }[] }
```

- 시안이나 데이터에서 정할 badge, gumyo, luck, resume 의 설명은 비어 있어 `description` 을 선택 인자로 두었다. `image` 를 넘기면 공유 이미지와 큰 카드를 쓰고, 넘기지 않으면 키를 만들지 않는다.
- 채우는 것: `metadataBase`, 제목과 `%s | 사이트 이름` 틀, 설명, `applicationName`, 작성자, `robots`, `icons`, 기본 Open Graph 와 Twitter 카드.
- `overrides` 는 최상위 키 단위로 덮는다. `openGraph` 를 넘기면 그 묶음 전체를 적는다.
- canonical 과 `openGraph.url` 은 넣지 않는다. layout 에 두면 이 값을 정하지 않은 화면과 404 가 홈을 가리킨다.
- `ROOT_VIEWPORT` 의 색은 Sharpening 의 neutral 배경색이다. 밝은 테마 `#f0f0f0`, 어두운 테마 `#0e0e0e` 다. trip 의 `oklch` 값과 같은 색이다.

`ROOT_VIEWPORT` 를 쓰는 사이트는 시스템 테마를 따르는 blog, calendar, keyboard-studio, storage, trender, trip 이다. 쓰지 않는 사이트는 다음과 같다.

- resume: 밝은 테마 고정이다.
- iidx-rank: 시스템 설정을 따르지 않고 기본이 어두운 테마다. 시스템 설정으로 나눈 색을 주면 화면과 브라우저 색이 어긋난다.
- scan-cropper: warm 색과 `viewportFit: 'cover'`, `colorScheme: 'light'` 를 자기 layout 에 둔다.

사이트에서 받는 값:

- blog: 작성자, 이미지, RSS 링크, 소유 확인 값. 소유 확인 환경변수는 이름 앞에 `BLOG_` 를 붙인다. 이미지와 소유 확인 값을 만드는 함수는 `src/features/blog/seo/` 에 남긴다
- resume: `category`, `referrer`, `formatDetection`
- scan-cropper: `category`, `keywords`, `manifest`, `appleWebApp`, `formatDetection`, `referrer`, 아이콘 목록, 자기 주소를 가리키는 작성자
- trender: 색인 금지 `robots`. `nocache` 와 `googleBot` 의 `noimageindex` 까지 그대로 넘긴다
- iidx-rank, trip: 언어와 번역한 설명. iidx-rank 는 기본 제목도 넘긴다
- storage: Open Graph 설명이 본문 설명보다 짧다. 유지하려면 `overrides.openGraph` 로 넘긴다
- keyboard-studio: 언어 `en`

잃기 쉬운 동작:

- [x] resume 의 `apps/resume/app/layout.tsx` 를 지울 때 `globals.css` import 를 `[lang]/layout.tsx` 로 옮겼다. 옮기지 않으면 스타일이 모두 빠진다
- [x] blog 의 `authors`, `creator`, `publisher` 는 `OWNER` 가 아니라 설정 화면에서 바꾸는 이름이다. 설정을 바꾸면 메타데이터도 바뀐다
- [x] iidx-rank 의 Google 소유 확인 파일 `apps/iidx-rank/public/google19f71cd33313e675.html` 이 같은 주소에서 열린다. 다른 사이트의 주소에서는 404 다
- [x] blog 의 Google, Naver, Bing 소유 확인 값이 나온다. 값이 비어 있으면 태그를 만들지 않는다
- [x] trender 의 모든 화면에 `noindex, nofollow, nocache` 가 있다
- [x] scan-cropper 를 설치해 열었을 때 화면 가장자리 여백이 그대로다. `viewportFit` 과 `colorScheme` 이 남아 있다
- [x] resume, iidx-rank 의 `head` 에 시스템 설정으로 나눈 `theme-color` 가 없다
- [x] scan-cropper 홈의 canonical 과 hreflang 은 지금 layout 에 있다. 홈 `page.tsx` 에 `generateMetadata` 를 새로 만들어 옮겼다. trip 의 layout 에 있던 canonical 은 지운다
- [x] keyboard-studio, storage, trender 에 `metadataBase` 가 새로 생긴다. 상대 주소가 localhost 로 나가지 않는다
- [x] calendar 의 공유 이미지가 favicon 이 아니라 `/og` 다. 사이트 이름과 설명을 공통 `og-frame.tsx` 에 그린 한 장이다

## 검색 설명문 정리와 자르기

새 파일: 없다. `src/shared/lib/truncate-text.ts` 를 쓴다. 모양은 [본문 문서](./rich-content.md) 의 "글자 수로 자르기" 절에 있다.

원본:

- `apps/iidx-rank/src/shared/lib/seo.ts` 의 `normalizeSeoText`, `truncateSeoText`
- `apps/blog/lib/seo/article-metadata.ts` 의 `toArticleDescription`
- `apps/iidx-rank/src/entities/board/comment-excerpt.ts`

하는 일이 같으므로 검색용 파일을 따로 두지 않는다. 검색 설명문은 `truncateText(text, maxLength, { ellipsis: '…' })` 로 만든다.

사이트에서 받는 값: 최대 길이. blog 의 설명 200자, iidx-rank 의 설명 160자, iidx-rank 의 JSON-LD 본문 5000자다. 상수는 각 사이트에 둔다.

잃기 쉬운 동작:

- [x] 길이는 코드 포인트로 센다. 이모지가 반으로 잘리지 않는다. blog 는 지금 코드 단위로 자른다
- [x] 줄임표를 포함한 길이가 최대 길이를 넘지 않는다
- [x] 줄바꿈과 연속 공백이 한 칸이 된다. blog 의 llms.txt 에서 따로 하던 줄바꿈 처리를 지웠다
- [x] blog 에서 부르는 다섯 곳(메타데이터, RSS, JSON-LD, 마크다운 원문, llms.txt)을 모두 바꿨다
- [x] iidx-rank 의 댓글 발췌는 지금 줄임표가 없다. 줄임표를 넘기지 않아 기존 테스트가 그대로 통과한다
- [x] 정리한 결과가 빈 문자열이면 iidx-rank 는 대신 쓰는 문구를 넣는다. 이 분기는 화면에 남긴다

옮길 테스트: `apps/iidx-rank/src/shared/lib/__tests__/seo.test.ts` 의 설명 문구 부분.

## JSON-LD 태그와 직렬화

새 파일:

- `src/shared/ui/json-ld-script.tsx`
- `src/shared/lib/seo/serialize-json-ld.ts`

원본:

- `apps/blog/lib/seo/json-ld-script.tsx`
- `apps/iidx-rank/src/features/json-ld/json-ld.tsx`, `apps/iidx-rank/src/features/json-ld/json-ld-nodes.ts`
- `apps/trip/features/seo/json-ld-script.tsx`, `apps/trip/shared/lib/json-ld.ts`
- `apps/scan-cropper/src/shared/seo/structured-data-script.tsx`
- `apps/resume/app/[lang]/page.tsx`
- `apps/keyboard-studio/app/layout.tsx`

모양:

```ts
type JsonLdNode = { '@type': string; '@id'?: string } & Record<string, unknown>
serializeJsonLd(graph: readonly JsonLdNode[]): string
const JsonLdScript: FC<{ graph: readonly JsonLdNode[] }>
```

- 항상 `{ '@context': 'https://schema.org', '@graph': [...] }` 로 묶는다. 노드에는 `@context` 를 넣지 않는다.
- 사용자가 쓴 글이 들어가므로 `<`, `>`, `&` 를 모두 유니코드 이스케이프로 바꾼다. 다른 파일에서 JSON-LD 를 직접 직렬화하지 않는다.

사이트에서 받는 값: 노드 배열. 컴포넌트가 사이트의 노드 함수를 직접 부르지 않는다.

잃기 쉬운 동작:

- [x] `</script>` 가 든 글을 넣어도 태그가 닫히지 않고, `JSON.parse` 로 읽으면 원래 글과 같다
- [x] 값이 `undefined` 인 속성은 출력되지 않는다
- [x] trip 의 노드에서 `@context` 를 뺐다. 노드 하나를 넘기던 곳도 배열로 넘긴다
- [x] trip 의 `TouristTrip` 안에 있던 `@graph` 를 꺼내, 항공편과 숙소를 바깥 배열의 독립된 노드로 넣었다. `TouristTrip` 과 관계로 잇지 않는다
- [x] keyboard-studio 와 resume 의 인라인 `script` 를 이 컴포넌트로 바꿨다

옮길 테스트: `apps/iidx-rank/src/features/json-ld/__tests__/json-ld-nodes.test.ts` 와 `apps/trip/tests/shared/json-ld.test.ts` 의 직렬화 부분을 하나로 합친다. trip 의 항공편과 숙소 테스트는 바깥 배열을 보게 고친다.

## JSON-LD 공통 노드

새 파일: `src/shared/lib/seo/json-ld-nodes.ts`

원본:

- `apps/iidx-rank/src/features/json-ld/json-ld-nodes.ts`
- `apps/blog/lib/seo/json-ld/site-json-ld.ts`
- `apps/blog/lib/seo/json-ld/article-list-json-ld.ts`, `apps/blog/lib/seo/json-ld/log-json-ld.ts`
- `apps/blog/lib/seo/json-ld/article-json-ld.ts` 의 댓글과 작성자
- `apps/trip/shared/lib/json-ld.ts`
- `apps/scan-cropper/src/shared/seo/structured-data.ts`
- `apps/resume/app/[lang]/page.tsx`
- `apps/keyboard-studio/app/layout.tsx`

모양:

```ts
type WebSiteReference = { url: string; name: string }
type PageNodeInput = { url: string; name: string; website: WebSiteReference; description?: string; inLanguage?: string } & Record<string, unknown>
createWebSiteNode(input: WebSiteReference & { inLanguage: string | readonly string[] } & Record<string, unknown>): JsonLdNode
createWebPageNode(input: PageNodeInput): JsonLdNode
createCollectionPageNode(input: PageNodeInput & { items?: readonly { name: string; url: string }[]; startPosition?: number }): JsonLdNode
createProfilePageNode(input: Omit<PageNodeInput, 'name'> & { name?: string; person: Record<string, unknown> }): JsonLdNode
createBreadcrumbNode(input: { id?: string; items: readonly { name: string; url: string }[] }): JsonLdNode
createPersonNode(input: { name: string; url?: string } & Record<string, unknown>): JsonLdNode
createCommentNode(input: { text: string; datePublished: string; author: { name: string; url?: string } }): JsonLdNode
createWebApplicationNode(input: { url: string; name: string; description: string; applicationCategory: string; operatingSystem: string; author: Record<string, unknown> } & Record<string, unknown>): JsonLdNode
```

- 주소는 모두 완성된 절대 주소로 받는다. 이 파일은 사이트 표를 읽지 않는다.
- 정해진 칸을 먼저 넣고 나머지 값을 마지막에 펼친다. 사이트가 `@id`, `isPartOf`, `offers` 를 덮어쓸 수 있다.
- `isPartOf` 에는 `@type`, `@id`, 이름, 주소를 모두 넣는다. WebSite 의 `@id` 는 `new URL('#website', url)` 로 만든다.

사이트에서 받는 값:

- 화면의 `@id`: iidx-rank 는 화면 주소, blog 는 `#page`, scan-cropper 는 `#webpage`, resume 은 `#profile-page`
- WebSite: iidx-rank 와 trip 은 언어마다 하나, scan-cropper 와 resume 은 하나에 언어 배열. scan-cropper 와 blog 는 `publisher`, resume 과 blog 는 `alternateName` 을 더 넘긴다
- ProfilePage: iidx-rank 는 사람 노드에 팔로워 수 통계, trip 은 화면 노드에 가입일, resume 은 화면 노드에 수정일과 사람 노드에 학력, 기술 목록을 더 넘긴다
- WebApplication: scan-cropper 는 기능 목록, 버전, `availability` 가 있는 `offers` 를 더 넘긴다
- 목록의 시작 번호: blog 만 쪽을 이어서 센다. iidx-rank 는 2쪽도 1부터다

잃기 쉬운 동작:

- [x] iidx-rank 의 홈이 아닌 화면에도 `isPartOf` 안에 사이트 이름과 주소가 있다. WebSite 노드는 홈에만 있어서 `@id` 만 남기면 가리키는 것이 없다
- [x] `description` 이 없으면 칸을 만들지 않는다. blog 의 글 목록에는 설명이 없다
- [x] `items` 가 없으면 `mainEntity` 를 만들지 않는다. blog 의 로그는 CollectionPage 이지만 `hasPart` 를 쓴다
- [x] blog 의 목록은 2쪽의 첫 글 번호가 앞 쪽에서 이어진다
- [x] blog 에서 숨긴 댓글과 지운 로그를 거르는 일은 blog 코드에 남아 있다. 공통 함수는 거르지 않는다
- [x] iidx-rank 에서 비공개 프로필인 작성자는 이름만 나오고 주소가 없다. 비공개 프로필 화면에는 JSON-LD 가 없다
- [x] 무료 `offers` 는 공통 함수가 채운다. 가격은 숫자 0, 통화는 USD 다
- [x] blog 의 주인 Person 노드는 설정에서 만들므로 blog 에 남긴다
- [x] iidx-rank 기본 언어의 WebSite `@id` 는 `#website` 앞에 `/` 가 붙는다. 다른 사이트의 값은 그대로다

옮길 테스트: `apps/iidx-rank/src/features/json-ld/__tests__/json-ld-nodes.test.ts`. 게시글과 팔로워 통계 테스트는 iidx-rank 의 테스트로 남긴다.

## iidx-rank 목록 화면의 JSON-LD

새 파일: `src/features/iidx-rank/json-ld/collection-json-ld.tsx`. 한 사이트 안에서 같은 파일 둘을 합치는 것이다.

원본:

- `apps/iidx-rank/src/features/json-ld/board-list-json-ld.tsx`
- `apps/iidx-rank/src/features/json-ld/user-list-json-ld.tsx`

모양:

```ts
const CollectionJsonLd: FC<{ pathname: string; title: string; description: string; items: readonly { name: string; pathname: string }[] }>
```

화면에서 받는 값: 목록 경로, 제목, 설명, 항목. 부르는 곳은 `apps/iidx-rank/src/app/[locale]/(shell)/board/page.tsx` 와 `apps/iidx-rank/src/app/[locale]/(shell)/users/page.tsx` 다.

잃기 쉬운 동작:

- [x] 제목에 쪽 번호가 붙지 않는다. 메타데이터의 제목과 다르다
- [x] 주소에는 쪽 번호가 있다
- [x] 게시판은 공지와 글을 이어서 넘긴다
- [x] 사용자 이름은 `getProfilePageTitle` 로 만든 값이다
- [x] 홈과 목록을 잇는 BreadcrumbList 가 함께 나온다

## robots.txt

새 파일:

- `src/shared/lib/seo/create-robots-response.ts`
- `src/app/sites/<사이트>/robots.txt/route.ts` (12개 사이트 모두)

원본:

- `apps/blog/app/robots.ts`
- `apps/iidx-rank/src/app/robots.ts`
- `apps/resume/app/robots.ts`
- `apps/scan-cropper/src/app/robots.ts`
- `apps/storage/app/robots.ts`
- `apps/trender/app/robots.ts`
- `apps/trip/app/robots.ts`

모양:

```ts
createRobotsResponse(robots: MetadataRoute.Robots): Response
```

규칙 객체를 글자로 바꾸는 일만 한다. 기본 규칙을 끼워 넣지 않는다. Next 안의 변환 함수는 공개 API 가 아니라 가져오지 않는다. 출력 순서는 규칙마다 User-Agent, Allow, Disallow, Crawl-delay 이고 끝에 Host 와 Sitemap 이 온다.

사이트에서 받는 값:

- blog: 필터 주소 다섯 가지와 관리 화면. ClaudeBot 전용 규칙은 여기에 `/_next/image`, `/og/`, `/md/` 를 더하고 간격 10초를 둔다
- iidx-rank: `/api/` 를 막고 `/api/files/` 를 연다. 설정, 가져오기, 글쓰기, 글 수정은 언어마다 막는다
- trip: 로그인과 관리 경로 여섯 가지를 언어마다 막고 `/api/` 를 막는다. 손으로 적은 18줄은 `getLocalizedPaths` 로 만든다
- storage: `/storage`, `/mypage`
- trender: 전체를 막는다
- gumyo: `/admin`, `/manage` 를 막고 `/policy` 는 연다. 새로 만든다
- scan-cropper: `host` 를 그대로 넘긴다
- calendar: `/calendar`, `/login` 을 막는다. 새로 만들었다
- badge, keyboard-studio, luck: 전체를 연다. 전에는 robots.txt 가 없었다

잃기 쉬운 동작:

- [x] trender 의 응답에 `Disallow: /` 만 있고 `Allow` 줄이 없다. 둘이 함께 있으면 검색 엔진이 허용으로 읽는다
- [x] trender 의 응답에 `Sitemap` 줄이 없다. sitemap 이 없는 사이트다
- [x] blog 의 ClaudeBot 규칙에 `Crawl-delay: 10` 이 있다
- [x] scan-cropper 의 `Host` 줄이 남아 있다
- [x] iidx-rank 의 `/board/*/edit` 에서 별표가 바뀌지 않는다
- [x] storage 에는 sitemap 이 있으므로 `Sitemap` 줄을 새로 넣는다
- [x] route 마다 `dynamic = 'force-static'` 이 있고 응답 형식은 `text/plain; charset=utf-8` 이다

옮길 테스트: `apps/iidx-rank/src/app/__tests__/robots.test.ts`. route 파일은 규칙 객체를 내보낼 수 없으므로 응답의 글자를 검사하게 고친다. trender 의 전체 차단도 테스트로 만든다.

## sitemap.xml

새 파일:

- `src/shared/lib/seo/create-sitemap-entries.ts`
- `src/shared/constants/sitemap.ts`
- `src/app/sites/<사이트>/sitemap.ts` (blog, iidx-rank, resume, scan-cropper, storage, trip)

원본:

- `apps/blog/app/sitemap.ts`
- `apps/iidx-rank/src/app/sitemap.ts`, `apps/iidx-rank/src/shared/server/sitemap-cache.ts`
- `apps/resume/app/sitemap.ts`
- `apps/scan-cropper/src/app/sitemap.ts`
- `apps/storage/app/sitemap.ts`
- `apps/trip/app/sitemap.ts`

모양:

```ts
createSitemapEntries(site: SiteId, path: string, options?: Pick<MetadataRoute.Sitemap[number], 'lastModified' | 'changeFrequency' | 'priority'>): MetadataRoute.Sitemap
const SITEMAP_ENTITY_LIMIT = 2000
const SITEMAP_REVALIDATE_SECONDS = 3600
```

- 언어마다 항목을 하나씩 만들고 모두 같은 `alternates` 를 단다. 언어가 하나면 `alternates` 가 없다.
- `SITEMAP_REVALIDATE_SECONDS` 는 `unstable_cache` 에만 쓴다.
- iidx-rank 의 `SITEMAP_CACHE_LIFE` 는 `cacheLife` 전용이라 없앤다. 두 조회 함수는 `unstable_cache` 로 바꾸고 키에 사이트 이름을 넣는다.

사이트에서 받는 값: 넣을 주소와 수정 시각, 주기, 우선순위. 무엇을 넣을지는 각 사이트의 `sitemap.ts` 가 정한다.

잃기 쉬운 동작:

- [x] iidx-rank 와 trip 은 `connection()` 을 불러 빌드할 때 DB 를 읽지 않는다. iidx-rank 에는 이미 있고 trip 에는 새로 넣는다
- [x] trip 의 DB 오류를 빈 목록으로 바꾸는 처리는 저장 함수 바깥에 둔다. 안에 두면 빈 목록이 한 시간 저장된다. 오류가 나도 고정 주소 여섯 개는 나온다
- [x] trip 의 여행, 게시글, 프로필 조회에 상한 2000 을 넣는다. 프로필은 지금 오래된 순서라 내림차순으로 바꾼 뒤 자른다. 바꾸지 않으면 최근 프로필이 빠진다. 대상은 `apps/trip/entities/profile/profile.repository.ts` 의 `findPublicProfilesForSitemap` 이다
- [x] trip 의 수정 시각은 ISO 문자열로 바꿔 저장한다. `unstable_cache` 에 저장된 날짜 객체는 문자열로 돌아온다
- [x] trip 은 기본 언어만 넣던 것이 언어별 항목으로 바뀌어 주소가 세 배가 된다
- [x] blog 의 글 상한은 5000 이다. 2000 으로 줄이지 않는다. 조회 주기 300초도 유지한다
- [x] blog 는 글이 없는 카테고리를 넣지 않고, 로그는 2쪽부터 마지막 쪽까지 넣는다
- [x] iidx-rank 의 프로필은 주소 규칙에 맞는 것만 넣고, 수정 시각은 프로필과 기록 가운데 늦은 쪽이다
- [x] storage 의 `lastModified` 는 요청 시각이라 뺐다
- [x] scan-cropper 는 `SITE_UPDATED_AT` 을 쓴다
- [x] resume 의 주소 셋이 `/ko`, `/en`, `/jp` 다

## llms.txt

새 파일:

- `src/shared/lib/seo/create-llms-txt-response.ts`
- `src/app/sites/blog/llms.txt/route.ts`, `src/app/sites/trip/llms.txt/route.ts`

원본:

- `apps/blog/app/llms.txt/route.ts`
- `apps/trip/app/llms.txt/route.ts`

모양:

```ts
type LlmsTxtSection = { heading: string; links: readonly { label: string; href: string; description?: string }[] }
createLlmsTxtResponse(input: { title: string; summary: string; details?: string; sections: readonly LlmsTxtSection[] }): Response
```

사이트에서 받는 값:

- blog: 한국어 소개, 글 5000개까지, 외부 링크와 로그와 RSS. 글 설명 끝에 `(마크다운: 주소)` 를 이어 붙인다
- trip: 영어 소개, 공개 화면 다섯 개, 최근 여행 20개

잃기 쉬운 동작:

- [x] 링크 글자와 설명의 대괄호는 지우지 않고 역슬래시로 이스케이프한다. `[번역] 제목` 같은 글 제목이 그대로 보이고, 설명에 든 링크 문법이 링크가 되지 않는다
- [x] 줄바꿈 정리를 링크 글자와 설명에 모두 한다. trip 의 목적지도 포함한다
- [x] 항목이 없는 묶음은 제목도 출력하지 않는다
- [x] trip 은 DB 오류일 때 고정 소개만 내보낸다. 이 처리는 trip 의 route 에 남기고, 오류 결과를 저장하지 않는다
- [x] 조회 주기는 blog 300초, trip 3600초다
- [x] 응답 형식은 `text/plain; charset=utf-8` 이다

## OG 이미지 응답과 글꼴

새 파일:

- `src/shared/lib/og/create-og-image-response.ts`
- `src/shared/lib/og/og-fonts.ts`
- `src/shared/lib/og/og-theme.constant.ts`
- `src/shared/lib/og/og-image-size.constant.ts`
- 글꼴 파일은 `assets/og/`

원본:

- `apps/blog/features/og/create-og-image-response.ts`, `apps/blog/features/og/og-fonts.ts`, `apps/blog/features/og/og-theme.constant.ts`
- `apps/blog/lib/seo/og-image-url.ts` 의 크기 표
- `apps/blog/assets/og` 의 글꼴과 라이선스 파일
- `apps/luck/services/og-image.tsx`, `apps/luck/router/og.ts`
- `apps/resume/app/[lang]/opengraph-image.tsx`
- `apps/trip/app/[locale]/(shell)/s/[slug]/opengraph-image.tsx`, `apps/trip/app/[locale]/(shell)/s/[slug]/twitter-image.tsx`

모양:

```ts
type OgImageVariant = 'card' | 'wide' | 'standard' | 'square'
type OgImageSize = { width: number; height: number }
const OG_IMAGE_SIZE: Record<OgImageVariant, OgImageSize>
createOgImageResponse(element: ReactElement, options?: { size?: OgImageSize; cacheControl?: string }): ImageResponse
```

- 크기를 주지 않으면 1200 × 630 이다. 캐시 머리글을 주지 않으면 blog 의 값을 쓴다.
- satori 는 CSS 변수와 Sharpening 컴포넌트를 그리지 못한다. Sharpening 색을 hex 로 옮긴 `OG_THEME` 를 쓰고, 이 제약을 Sharpening 대조표에 적는다.
- 자리는 `src/app/sites/calendar/og/route.tsx`, `src/app/sites/luck/og/[episode]/route.tsx`, `src/app/sites/resume/og/[lang]/route.tsx`, `src/app/sites/trip/og/trip/[slug]/route.tsx` 다.

사이트에서 받는 값:

- luck: 캐시 머리글. 지금 값은 브라우저 1일, 중간 저장 7일이다. 회차 그림의 틀은 새 시안대로 `src/features/luck/og/` 에 둔다
- resume: 배치를 바꾸지 않으므로 JSX 를 그대로 둔다. 색만 Sharpening 의 밝은 테마 값 `#0a0a0a`, `#5d5d5d` 로 맞춘다
- trip: 아래 "OG 이미지 틀" 절을 따른다

잃기 쉬운 동작:

- [x] luck 은 한 번 그린 회차를 다시 그리지 않는다. 메모리에 쌓는 대신 route 에 `revalidate` 와 `generateStaticParams = () => []` 를 적어 서버에 저장한다. 하지 않음: 404 까지 저장되어 `force-dynamic` 과 `unstable_cache` 로 바꿨다
- [x] luck 은 1에서 9999 사이의 정수가 아니거나 결과가 없으면 404 다
- [x] luck 에서 결과가 나오기 전에 404 를 받은 회차도 결과가 들어온 뒤에는 그림이 나온다. 404 가 그림과 같은 시간 동안 저장되지 않게 한다
- [x] luck 의 공 색 구간과 `apps/luck/lib/number-range.ts` 의 구간이 표 하나에서 나온다. 하지 않음: 공 색을 쓰지 않는다
- [x] 배포 이미지에 글꼴 세 개가 들어 있다. 앞의 두 글꼴이 없으면 이미지 route 가 모두 실패한다. `next.config.ts` 의 `outputFileTracingIncludes` 에 `/sites/*/og/**` 를 적어 두었다. 임시 route 로 확인하니 이 설정이 없으면 격리 설치의 심볼릭 링크가 빠져 전체 Pretendard 를 찾지 못한다
- [x] 세 번째 글꼴인 전체 Pretendard 는 없어도 오류가 나지 않는다. 부분 글꼴에 없는 한글 한 글자로 그려 직접 확인한다
- [ ] 글꼴에 없는 한자와 이모지는 외부에서 받는다. 외부 접속이 안 될 때 한자가 든 그림은 나오지만 이모지가 든 그림은 실패한다. `src/features/og` 를 만들 때 제목과 요약에서 이모지를 뺄지 서버의 외부 접속을 허용할지 정한다
- [x] 공통 글꼴은 굵기가 600 하나다. resume 의 굵은 이름과 보통 글자의 구분이 사라지지 않는지 본다. 이름은 크기와 색으로 구분한다
- [x] resume 의 이미지 주소가 `/ko/opengraph-image` 에서 `/og/ko` 로 바뀐다. 메타데이터의 주소도 함께 바꾼다. 예전 주소는 잇지 않는다. 공유 미리보기는 화면을 다시 읽을 때 새 주소로 바뀐다. trip 의 예전 이미지 주소도 같다
- [x] `s-maxage` 는 앞에서 저장하는 서버가 있어야 효과가 있다. nginx 는 `/og/` 이미지 응답만 저장하고 화면과 API 응답은 저장하지 않는다. badge 의 그림도 저장하기로 했다
- [x] `satori`, `@resvg/resvg-wasm`, `@fontsource/noto-sans-kr` 은 badge 의 생성 코드까지 지운 뒤에 뺀다. 목록에 남은 것은 옛 앱이 쓴다

Next 16.4.6 의 `ImageResponse` 는 운영에서 `public, max-age=0, must-revalidate` 를 기본으로 보낸다. 저장이 필요한 이미지는 캐시 머리글을 직접 정한다.

옮길 테스트: `apps/luck/tests/router/og.test.ts`.

## OG 이미지 틀

새 파일:

- `src/features/og/og-frame.tsx`
- `src/features/og/og-fact.tsx`
- `src/features/og/og-frame-layout.constant.ts`
- `src/features/og/fit-og-headline.ts`
- `src/features/og/measure-og-text.ts`

원본:

- `apps/blog/features/og/og-frame.tsx`
- `apps/blog/features/og/og-fact.tsx`
- `apps/blog/features/og/og-frame-layout.constant.ts`
- `apps/blog/features/og/fit-og-headline.ts`
- `apps/blog/features/og/measure-og-text.ts`
- `apps/trip/app/[locale]/(shell)/s/[slug]/opengraph-image.tsx`

모양:

```ts
const OgFrame: FC<{ brand: string; size: OgImageSize; layout: OgFrameLayout; eyebrow: string; kind: string; isKindEmphasized?: boolean; title: string; excerpt: string; facts: readonly ReactNode[] }>
const OgFact: FC<{ label: string; width?: number; isFirst?: boolean; isSans?: boolean; children: ReactNode }>
fitOgHeadline(input: { title: string; excerpt: string; layout: OgFrameLayout; lineWidth: number; bodyHeight: number }): { title: { lines: string[]; fontSize: number }; excerpt: { text: string; lineCount: number; isBreakWord: boolean } }
measureOgTextEm(text: string, family: 'sans' | 'mono', letterSpacingEm?: number): number
```

blog 의 이름을 직접 가져오던 것을 `brand` 로 받는 것만 바꾼다. 이름 칸의 폭이 고정이라 `brand` 는 영문 열 글자까지 들어간다.

사이트에서 받는 값:

- blog: 카테고리, 글 종류, 요약, 작성일과 읽는 시간과 태그
- calendar: `title` 은 사이트 이름, `excerpt` 는 사이트 설명, `facts` 는 사이트 주소. 요청마다 달라지는 값이 없으므로 한 장만 만든다
- trip: `eyebrow` 는 목적지, `kind` 는 `TRIP`, `title` 은 여행 제목, `excerpt` 는 빈 문자열, `facts` 는 기간과 사이트 주소

trip 의 이미지 주소는 `/og/trip/<slug>?v=<수정 시각>` 이다. `v` 는 `PublicTrip` 의 `updatedAt` 으로 만든다.

잃기 쉬운 동작:

- [x] trip 은 DB 오류이거나 공개되지 않은 여행일 때 404 대신 기본 이미지를 200 으로 내보낸다
- [x] DB 오류로 만든 기본 이미지가 오래 저장되지 않는다. 복구되면 여행 제목이 나온다
- [x] 여행을 비공개로 바꾸거나 제목을 고치면 이전 이미지가 나오지 않는다. 서버와 nginx 에 저장된 것을 모두 확인한다. 이미지를 저장하는 시간을 1분으로 줄였다
- [x] `proxy.ts` 가 trip 의 `/og/` 를 언어 처리에서 뺀다. 빼지 않으면 `/ko/og/...` 로 바뀌어 404 가 된다
- [x] trip 의 이미지 route 에도 blog 와 같은 저장 설정이 있다. 저장 시간은 위의 이유로 1분이다
- [x] `twitter-image.tsx` 를 지우고 같은 주소를 Twitter 카드에도 넣었다
- [x] 한자와 가나의 폭을 1em 으로 잰다. 지금 표는 한글 기준 0.87em 이라 일본어 제목이 칸을 넘칠 수 있다
- [x] 요약이 비어 있으면 제목이 아래쪽에 붙는다
- [x] 긴 제목은 글자 크기를 줄이고, 그래도 넘치면 줄임표로 자른다

trip 의 공유 이미지는 밝은 배경에서 어두운 틀로 바뀐다. 사용자 확인을 받고 바꾼다.

## 사이트 아이콘과 favicon

새 파일:

- `public/sites/<사이트>/favicon.ico`
- `public/sites/iidx-rank/icon.svg`, `public/sites/scan-cropper/icon.svg`

원본:

- `apps/blog/app/favicon.ico`, `apps/calendar/app/favicon.ico`, `apps/keyboard-studio/app/favicon.ico`, `apps/resume/app/favicon.ico`, `apps/storage/app/favicon.ico`, `apps/trender/app/favicon.ico`, `apps/trip/app/favicon.ico`
- `apps/badge/public/icon/favicon.ico`
- `apps/luck/ui/layout.tsx` (blog 의 파일을 주소로 가져온다)
- `apps/iidx-rank/src/app/icon.svg`, `apps/scan-cropper/src/app/icon.svg`

favicon 8개는 지금 내용이 모두 같다. 결정 문서대로 사이트마다 파일을 둔다.

모양: `createRootMetadata` 가 `icons` 를 채운다. 기본값은 `{ icon: '/favicon.ico' }` 다. iidx-rank 와 scan-cropper 는 `overrides.icons` 로 자기 목록을 넘긴다.

잃기 쉬운 동작:

- [x] `public` 으로 옮기면 Next 가 아이콘 `link` 태그를 만들지 않는다. 모든 사이트의 `head` 에 태그가 있다
- [x] iidx-rank 의 태그에 `type: 'image/svg+xml'` 과 `sizes: 'any'` 가 있다
- [x] scan-cropper 의 `/icon.svg`, `/apple-touch-icon.png`, `/icons/*` 주소가 그대로 열린다. 서비스 워커가 이 주소를 저장한다
- [x] `apps/scan-cropper/scripts/generate-assets.ts` 가 새 자리에 아이콘을 쓴다
- [x] luck 이 다른 사이트의 아이콘 주소를 쓰지 않는다

## 404 화면의 메타데이터

새 파일:

- `src/app/global-not-found.tsx`
- `src/app/sites/<사이트>/not-found.tsx`. 언어 경로가 있으면 `[locale]` 아래에 둔다

원본:

- `apps/iidx-rank/src/app/global-not-found.tsx`, `apps/iidx-rank/src/features/not-found-notice/not-found-notice.tsx`, `apps/iidx-rank/src/app/[locale]/not-found.tsx`
- `apps/blog/app/not-found.tsx`
- `apps/storage/app/not-found.tsx`
- `apps/trip/app/[locale]/not-found.tsx`
- `apps/scan-cropper/src/app/[locale]/not-found.tsx`

모양: 두 파일 모두 속성을 받지 않는다. 메타데이터는 `{ title: string }` 하나면 된다. `[...rest]/page.tsx` 도 같은 메타데이터를 다시 내보낸다. 그러지 않으면 브라우저가 화면을 그린 뒤 탭의 제목이 사이트 이름으로 바뀐다. 상태 코드가 404 면 Next 가 `noindex` 를 넣는다.

사이트에서 받는 값: 사이트의 `not-found.tsx` 가 제목, 문구, 돌아갈 주소를 가진다. 전역 파일은 사이트를 알 수 없는 요청에만 쓰므로 사이트 이름, 링크, 테마 설정을 넣지 않는다.

잃기 쉬운 동작:

- [x] iidx-rank 의 없는 주소는 주소의 언어에 맞는 문구로 나온다. 세 언어를 함께 싣던 화면은 필요 없어진다
- [x] 다른 사이트의 없는 주소에 iidx-rank 의 이름이나 홈 링크가 나오지 않는다
- [x] 응답 상태가 200 이 아니라 404 다. 화면만 보지 말고 상태 코드를 확인한다
- [x] 404 화면의 HTML 에 canonical 과 hreflang 이 없다. iidx-rank 와 trip 의 응답 머리글에는 next-intl 이 넣은 언어별 `Link` 가 404 에도 있다
- [x] blog 의 404 제목은 `페이지를 찾을 수 없습니다` 뒤에 사이트 이름이 붙는다

## 먼저 정할 것

| 정할 것 | 걸리는 절 |
| --- | --- |
| trip 의 공유 이미지를 어두운 공통 틀로 바꿀지 | OG 이미지 틀 |

## 합치지 않는 것

- blog 의 글, 목록, 홈, 로그 메타데이터와 이미지 주소: 글 주소, 마크다운 주소, 수정하면 바뀌는 `v` 값이 모두 blog 의 데이터 모양에 묶여 있다. `src/features/blog/seo/` 에 두고 안에서 공통 함수를 부른다.
    - 원본: `apps/blog/lib/seo/article-metadata.ts`, `apps/blog/lib/seo/article-list-metadata.ts`, `apps/blog/lib/seo/home-metadata.ts`, `apps/blog/lib/seo/log-metadata.ts`, `apps/blog/lib/seo/og-image-url.ts`, `apps/blog/lib/seo/seo.constant.ts`
- 사이트 고유 JSON-LD: 글, 게시글, 여행, 웹앱의 타입과 칸이 서로 달라 합치면 분기가 늘어난다. `src/features/<사이트>/json-ld/` 에 두고 공통 노드 함수를 쓴다.
    - 원본: `apps/blog/lib/seo/json-ld/article-json-ld.ts`, `apps/blog/lib/seo/json-ld/article-list-json-ld.ts`, `apps/blog/lib/seo/json-ld/home-json-ld.ts`, `apps/blog/lib/seo/json-ld/log-json-ld.ts`, `apps/iidx-rank/src/features/json-ld/board-post-json-ld.tsx`, `apps/iidx-rank/src/features/json-ld/home-json-ld.tsx`, `apps/iidx-rank/src/features/json-ld/profile-json-ld.tsx`, `apps/iidx-rank/src/features/json-ld/table-json-ld.tsx`, `apps/trip/shared/lib/json-ld.ts`, `apps/scan-cropper/src/shared/seo/structured-data.ts`
- blog 의 RSS 피드: 피드를 내보내는 사이트가 하나다. `src/app/sites/blog/feed.xml/route.ts` 에 둔다. trender 는 외부 피드를 읽는 쪽이라 역할이 다르다.
    - 원본: `apps/blog/app/feed.xml/route.ts`
- scan-cropper 의 manifest: 설치형 화면이 있는 사이트가 하나다. `src/app/sites/scan-cropper/manifest.webmanifest/route.ts` 로 바꾼다.
    - 원본: `apps/scan-cropper/src/app/manifest.ts`
- blog 의 이미지 카드와 태그 줄이기: 글과 프로필 데이터에 묶여 있고 쓰는 곳이 하나다. `src/features/blog/og/` 와 `src/app/sites/blog/og/` 에 둔다.
    - 원본: `apps/blog/app/og/article/[id]/[variant]/route.tsx`, `apps/blog/app/og/site/route.tsx`, `apps/blog/features/og/fit-og-tags.ts`, `apps/blog/features/og/og-article-card.tsx`, `apps/blog/features/og/og-site-card.tsx`
- blog 의 마크다운 원문: 다른 사이트에 같은 기능이 없다. `src/app/sites/blog/md/article/[id]/route.ts` 에 두고 `.md` 주소는 `proxy.ts` 가 잇는다.
    - 원본: `apps/blog/app/md/article/[id]/route.ts`, `apps/blog/next.config.ts`
- trip 의 공개 여행 요약: 여행 데이터와 문구에 묶여 있다. `src/features/trip/public-summary/trip-public-summary.tsx` 에 둔다.
    - 원본: `apps/trip/features/seo/trip-public-summary.tsx`
- badge 의 이미지 생성과 글꼴 읽기: 그림을 hub 가 그리기로 해서 옮기지 않고 지운다. `/api/image` 는 hub 로 넘긴다. `/api/fonts` 는 밖에서 쓰는지 알 수 없으므로 주소와 응답을 유지한다. 글꼴 목록 상수를 돌려주는 `src/app/sites/badge/api/fonts/route.ts` 하나면 된다.
    - 원본: `apps/badge/services/imageGenerator.ts`, `apps/badge/services/fontLoader.ts`, `apps/badge/routes/fonts.ts`

옮길 때 확인할 것:

- [x] blog 의 최신 수정일 계산이 피드와 sitemap 에 두 번 있다. `src/features/blog/seo/` 의 함수 하나로 모은다. 목록 항목에는 작성일이 없으므로 발행일로 대신한다
- [x] blog 의 `isArticleListIndexable` 은 필터 링크의 `nofollow` 에도 쓰인다. `apps/blog/widgets/article-list/article-filter-rail.tsx` 가 새 자리에서 가져온다
- [x] blog 의 피드에 카테고리와 자기 주소를 가리키는 `atom:link` 가 있고 본문이 XML 로 이스케이프된다. 이스케이프는 `src/shared/lib/escape-markup.ts` 를 쓴다
- [x] blog 의 `/og/article/<번호>/<종류>` 와 `/og/site` 주소가 그대로다. 공개되지 않았거나 숨긴 글은 404 다
- [x] 글 번호 해석은 `src/shared/lib/parse-positive-int.ts` 를 쓴다. `041` 과 `1.0` 은 404 다
- [x] blog 의 `/article/<번호>.md` 에 `X-Robots-Tag: noindex` 와 글을 가리키는 canonical `Link` 머리글이 있다. 없는 글의 404 에도 `noindex` 가 있다
- [x] trip 의 게시글은 `Article`, 질문 게시판은 `QAPage` 다. 채택된 답변이 없으면 만들어 넣지 않는다
- [x] trip 의 JSON-LD 가 `src/features/trip/json-ld/` 로 옮겨져 `shared` 가 `entities` 를 가져오는 곳이 없다
- [x] scan-cropper 의 `/manifest.webmanifest` 가 `application/manifest+json` 형식으로 나오고 `force-static` 이 있다
- [x] scan-cropper 의 `/icons`, `/screenshots`, `/og`, `/sw.js`, `/sw-assets.json` 이 그대로 열린다
- [x] `/sw.js` 에는 `Service-Worker-Allowed` 와 매번 확인하는 캐시 머리글, `/sw-assets.json` 에는 `no-store` 가 있다. 두 주소에만 붙인다
- [x] badge 의 `/api/image` 는 파라미터의 다른 이름(`bgColor`, `textColor`, `cIcon`)과 기본값을 유지한다
