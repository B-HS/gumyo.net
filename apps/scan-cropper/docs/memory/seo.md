# SEO 구조

## 대상 파일

- `src/shared/seo/site.ts`
- `src/shared/seo/metadata.ts`
- `src/shared/seo/structured-data.ts`
- `src/shared/seo/structured-data-script.tsx`
- `src/app/[locale]/layout.tsx`
- `src/app/[locale]/page.tsx`
- `src/app/manifest.ts`
- `src/app/robots.ts`
- `src/app/sitemap.ts`
- `src/proxy.ts`
- `src/widgets/seo-content/seo-content.tsx`
- `public/og/photo-scanner-og.png`
- `public/icons/*`
- `public/apple-touch-icon.png`
- `next.config.ts`

## URL과 언어

- `/` EN, `/ko` KO, `/ja` JA. 세 경로 모두 정적 생성되고 각자의 `<html lang>`과 metadata를 가진다.
- `/pwa`, `/ko/pwa`, `/ja/pwa`는 설치 안내 페이지다. 각 페이지가 self-canonical, hreflang, 고유 title/description을 가진다.
- `/`는 proxy에서 `/en`으로 rewrite해 `[locale]` 루트 레이아웃을 재사용한다. `/en`은 `/`로 308 redirect한다.
- canonical과 hreflang은 trailing slash 없이 통일한다. EN self-reference는 `https://photo.hyns.dev`, KO는 `https://photo.hyns.dev/ko`, JA는 `https://photo.hyns.dev/ja`, x-default는 EN이다.
- hreflang은 HTML link와 sitemap alternate 양쪽에 넣었다. canonical과 정확히 같은 URL을 쓴다.
- locale 전환은 홈에서 경로 이동, 편집 중에는 상태 유지형 클라이언트 전환이다. `localStorage`의 마지막 언어는 `/` 방문 시 비-EN 경로로 이동하는 데 사용한다.

## Metadata

- `metadataBase`, title absolute, 120–160자 description, applicationName, authors, creator, publisher, category, keywords.
- canonical, languages(en/ko/ja/x-default), OG type/site_name/locale/alternate/url/image(1200×630, alt), Twitter summary_large_image.
- robots index/follow, googleBot max-image-preview large, max-snippet -1, icons, manifest, appleWebApp, formatDetection, referrer.
- viewport: device-width, initialScale 1, viewportFit cover, themeColor `#f4f2ec`, colorScheme light.
- title EN은 30–60자, description EN은 120–160자를 목표로 한다. KO/JA는 CJK 표시 폭을 고려해 짧게 유지한다.

## JSON-LD

`@graph` 하나에 다음 엔티티를 넣는다.

- `WebSite` — 사이트 이름, URL, 설명, `inLanguage` en/ko/ja, publisher Person.
- `WebPage` — 로케일별 URL, 제목, 설명, `isPartOf`, `about` WebApplication, `primaryImageOfPage`, `inLanguage`, datePublished/dateModified.
- `WebApplication` — `UtilitiesApplication`, `Document Scanner`, `operatingSystem: Any`, 무료 Offer(USD 0), `isAccessibleForFree`, `browserRequirements`, `featureList`, screenshot, author/publisher Person, version.
- `Person` — Hyunseok Byun, `https://photo.hyns.dev`, `mailto:hs@gumyo.net`, `knowsAbout`.
- `ImageObject` — OG 이미지 URL, 1200×630, caption, creator Person.

`FAQPage`와 `HowTo`는 넣지 않는다. Google은 FAQ rich result를 2026-05-07 전면 retired했고 HowTo rich result도 2023-09에 제거했다. 검증되지 않은 rating·review·가격·수상 이력은 넣지 않는다.

## Sitemap·robots

- `src/app/sitemap.ts`는 `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa` 6 URL과 각 경로의 세 언어 + x-default alternate를 출력한다. `lastmod`는 실제 콘텐츠 갱신일 `2026-12-01`을 쓴다.
- `src/app/robots.ts`는 `*` allow `/`, `Host: photo.hyns.dev`, `Sitemap: https://photo.hyns.dev/sitemap.xml`을 출력한다. `_next`나 정적 자산을 막지 않는다.
- 404는 locale 레이아웃 안의 `not-found.tsx`에서 렌더링하고, 알 수 없는 첫 segment는 proxy가 `/en/...`으로 rewrite해 catch-all에서 404 처리한다.

## 이미지·보안 헤더

- `public/og/photo-scanner-og.png`는 1200×630, 약 63KB다. `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/apple-touch-icon.png`를 함께 제공한다.
- `scripts/generate-assets.ts`가 sharp로 아이콘과 OG 이미지를 생성하고 `src/app/icon.svg`도 같은 디자인으로 쓴다.
- `next.config.ts`는 CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, X-DNS-Prefetch-Control을 설정한다. Vercel에서는 HSTS와 upgrade-insecure-requests를 추가한다.
- HEIC 디코더가 eval을 사용해 `script-src`에 `unsafe-eval`을 허용한다. `default-src`, `object-src 'none'`, `frame-ancestors 'none'`, 외부 script 제한은 유지한다.

## 콘텐츠

- 홈 아래 `SeoContent`가 사용 방법 4단계, 개인정보, 형식, 읽기 좋은 페이지, 4점 보정 원리, 스캔 팁, 지원 형식, 문의 이메일을 서버 렌더링한다.
- H1은 홈의 히어로, H2는 SEO 콘텐츠 제목, H3는 단계·상세 항목이다. 편집 상태에서는 히어로가 사라지고 에디터 H1 하나만 남는다.
- 작성자 byline과 업데이트 날짜를 화면에 표시해 schema의 Person/dateModified와 맞춘다. 이메일은 화면과 schema에 동시에 노출한다.

## 검증

- `test-pwa-seo.ts`: title 49자(HTML escape 포함), description 158자, JSON-LD 5타입, WebApplication 무료 Offer, Person 이메일, ImageObject 1200×630, manifest 3아이콘, OG 63KB, sitemap 6 URL, robots host, canonical/hreflang 일치, 3 로케일 `<html lang>`.
- `test-refinements.ts`: 1920px 레이아웃과 홈 모달, PNG 품질 숨김, 단일 구분선, 모바일 390px.
- `test-pwa-guide.ts`: `/pwa`, `/ko/pwa`, `/ja/pwa` canonical/hreflang, sitemap 6 URL, install card 3개, 모바일 overflow, 언어 전환.
- `test-flagship.ts`: HEIC·저장 옵션·다국어·다운로드 회귀.
- Vercel 프로덕션 배포에서 `/`, `/ko`, `/ja`, `/pwa`, `/ko/pwa`, `/ja/pwa`, sitemap, robots, OG, 아이콘 200. CSP에 `upgrade-insecure-requests`, HSTS, X-Frame-Options DENY, X-Content-Type-Options nosniff가 포함된다. Analytics/Speed Insights 스크립트도 200이다.
- `photo.hyns.dev`는 연결되어 있다. Search Console·Naver 소유 확인과 실제 색인 확인만 남아 있다.

## 남은 위험

- Search Console·Naver Search Advisor 소유 확인 코드는 아직 넣지 않았다. 도메인이 연결됐으므로 사용자가 발급해 metadata `verification`에 추가해야 한다.
- Twitter/X handle이 없어 `twitter:site`·`twitter:creator`는 넣지 않았다. 계정이 생기면 추가한다.
- OG 이미지는 영어 카피 하나만 있다. KO/JA 전용 OG 이미지가 필요하면 `og:image`를 locale별로 분기한다.
- `unsafe-eval`은 HEIC 디코더 때문에 필요하다. HEIC 디코더를 eval 없는 빌드로 교체하면 제거할 수 있다.
- sitemap의 `lastmod`는 수동 상수다. 콘텐츠를 크게 바꾸면 `SITE_UPDATED_AT`을 갱신해야 한다.

## 근거

- claude-seo `2.7.1` 저장소: `https://github.com/AgriciDaniel/claude-seo`, 확인일 2026-12-01.
- `skills/seo-technical/SKILL.md`, `skills/seo-schema/SKILL.md`, `skills/seo-sitemap/SKILL.md`, `skills/seo-hreflang/SKILL.md`, `skills/seo-images/SKILL.md`, `skills/seo-page/SKILL.md`.
- `skills/seo/references/quality-gates.md`, `schema-types.md`, `skills/seo-schema/references/deprecated-types-2024-2026.md`.
- Google FAQ rich result retirement: `https://developers.google.com/search/updates#removing-faq-rich-result` (2026-05-07).
- Google HowTo retirement: `https://developers.google.com/search/blog/2023/08/howto-faq-changes`.
- Schema.org WebApplication: `https://schema.org/WebApplication`.
- Google localized versions: `https://developers.google.com/search/docs/specialty/international/localized-versions`.
- Next.js metadata: `https://nextjs.org/docs/app/api-reference/functions/generate-metadata`.
