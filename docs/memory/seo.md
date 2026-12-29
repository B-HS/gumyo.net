# 검색 노출과 공유

검색 엔진, AI 도구, 메신저가 사이트를 읽는 방법이다. 공통 함수는 `src/shared/lib/seo` 에 있다. 사이트의 이름과 대표 주소는 `src/shared/constants/site.ts` 에 있다.

## 사이트별 값

| 사이트 | 색인 | sitemap | JSON-LD |
| --- | --- | --- | --- |
| badge | 한다 | 없음 | 없음 |
| blog | 글, 로그, 카테고리 목록 | 있음 | `Blog`, `BlogPosting`, `CollectionPage`, `BreadcrumbList`, `Person` |
| calendar | 소개 화면만 | 없음 | 없음 |
| gumyo | 정책 화면만 | 없음 | 없음 |
| iidx-rank | 홈, 난이도표, 사용자, 게시판, 방침 | 있음 | `DiscussionForumPosting`, `ProfilePage`, `CollectionPage`, `BreadcrumbList` |
| keyboard-studio | 한다 | 없음 | `WebApplication` |
| luck | 한다 | 없음 | 없음 |
| mail | 모두 막는다 | 없음 | 없음 |
| memo | 모두 막는다 | 없음 | 없음 |
| portfolio | 홈과 프로젝트. 두 언어 | 있음 | `CollectionPage`, `WebPage`, `BreadcrumbList`, `Person` |
| rbms | 공개 화면. 난이도표 넷, 리플레이, 로그인해야 하는 화면은 뺀다 | 있음 | 없음 |
| resume | 세 언어 | 있음 | `ProfilePage` |
| rirekisyo | 모두 막는다 | 없음 | 없음 |
| scan-cropper | 홈과 설치 안내 | 있음 | `WebApplication`, `Person`, `ImageObject` |
| storage | 소개와 로그인 | 있음 | 없음 |
| trender | 모두 막는다 | 없음 | 없음 |
| trip | 공개한 여행, 글, 프로필, 안내 | 있음 | `TouristTrip`, `Article`, `QAPage`, `ProfilePage` |

trender, mail, memo, rirekisyo 는 `robots.txt` 가 `Disallow: /` 이고 화면에도 noindex 가 있다. trender 는 다른 곳의 기사를 모은 화면이고 mail, memo, rirekisyo 는 개인 자료다. `llms.txt` 는 blog 와 trip 에만 있다.

사이트마다 무엇을 빼는지는 [blog](./sites/blog.md), [iidx-rank](./sites/iidx-rank.md), [rbms](./sites/rbms.md), [trip](./sites/trip.md) 문서에 있다.

## 만드는 자리

- robots, manifest, `llms.txt`, 공유 그림은 route handler 로 만든다. Next 의 메타데이터 파일을 사이트 폴더에 두면 주소에 내부 경로가 들어가거나 인식되지 않는다. `sitemap.ts` 만 그대로 쓴다.
- 공유 그림의 route 는 `og` 폴더에 둔다. 폴더 이름이 `opengraph-image` 면 그 안에 `route.tsx` 를 두어도 Next 가 메타데이터 파일로 다룬다.
- route handler 는 기본으로 저장되지 않는다. 자료를 읽지 않는 robots 와 manifest 에는 `dynamic = 'force-static'` 을 적는다.
- 검색 엔진의 확인 파일과 아이콘은 `public/sites/<사이트>` 에 둔다. 공개 주소는 proxy 가 잇는다.
- iidx-rank 의 확인 파일은 그 사이트의 주소에서만 보여야 한다. blog 는 파일이 아니라 환경변수로 태그를 넣는다. scan-cropper 는 아직 넣지 않았다.
- `htmlLimitedBots` 는 모든 요청에 걸려 있다. 메타데이터를 늘 `<head>` 에 넣는다. Next 의 기본값은 모르는 봇에게 메타데이터를 본문 뒤에 보낼 수 있다.

## 색인

- **canonical**: 화면마다 자기 자신의 절대 주소를 적는다. 언어의 접두사까지 `getLocalizedUrl` 하나로 만든다. sitemap, hreflang, JSON-LD 의 주소도 같아야 한다.
- **메타데이터**: 화면은 `createPageMetadata` 를 쓴다. Next 는 `openGraph`, `twitter`, `alternates` 를 layout 의 값과 합치지 않고 통째로 바꾼다. 일부만 적으면 나머지가 사라진다.
- **미리보기 크기**: 색인하는 화면은 `max-image-preview: large` 와 `max-snippet: -1` 을 준다. `createRootMetadata` 가 넣는다.
- **빈 값**: 메타데이터의 키는 값이 `undefined` 여도 layout 의 값을 지운다. 설명이나 그림이 없으면 키를 넣지 않는다.
- **layout 의 메타데이터**: canonical 과 `openGraph.url` 을 두지 않는다. 두면 이 값을 정하지 않은 화면과 404 가 홈을 가리킨다.
- **언어**: 언어가 여럿이면 hreflang 에 모든 언어와 `x-default` 를 넣는다. `x-default` 는 기본 언어다. resume 의 일본어는 주소가 `/jp` 여도 hreflang 은 `ja` 다.
- **쪽 번호**: 목록의 2쪽부터도 자기 주소를 canonical 로 한다. 다음 쪽은 `<a href>` 로 잇는다. 끝없이 이어지는 목록만 있으면 뒤의 내용을 찾지 못한다. blog 의 로그에 `/log/page/{n}` 이 있는 이유다.
- **없는 화면**: 응답 상태가 404 여야 한다. 그리기를 시작한 뒤에 `notFound()` 를 부르면 200 이 된다.
- **보이지 않는 글**: 초안, 예약, 숨긴 글, 비공개 프로필은 404 다. 제목이 새는 곳을 함께 본다: 메타데이터, JSON-LD, sitemap, 피드, `llms.txt`, 마크다운 원문, 공유 그림.
- **색인하는 화면**: `robots` 를 적지 않는다. 화면의 값은 layout 의 값을 통째로 바꾸므로 `create-root-metadata.ts` 가 허용한 큰 그림 미리보기(`max-image-preview: large`)가 사라진다.
- **색인하지 않는 화면**: `NO_INDEX_ROBOTS` 나 `NO_INDEX_FOLLOW_ROBOTS` 를 쓴다. 제목과 설명에 사용자 정보를 넣지 않는다.

### robots.txt 와 noindex

robots.txt 는 요청을 막고 noindex 는 색인을 막는다. 막힌 화면의 noindex 는 검색 엔진이 읽지 못한다. 그래서 조사할 때는 필터 목록을 robots.txt 로 막지 않기로 했다.

지금 blog 는 태그, 검색어, 공지, 상태로 거른 목록을 robots.txt 로도 막는다. 태그를 덧붙인 주소가 끝없이 늘어 크롤러의 요청이 크게 몰린 뒤에 바꿨다. 주소만 검색 결과에 남을 수 있는 것을 감수한다. 조합이 끝없이 늘지 않는 화면은 noindex 만 쓴다.

- `Crawl-delay` 는 Google 이 쓰지 않는다. blog 가 ClaudeBot 에게만 준다.
- 사이트 전체를 막는 robots.txt 에는 `Allow` 줄을 함께 넣지 않는다. 허용으로 읽는 검색 엔진이 있다.
- 사용자가 시켜서 여는 AI 도구는 robots.txt 를 따르지 않을 수 있다. 비공개 내용은 로그인으로 막는다.

## sitemap

- 공개한 것만 넣는다. 비로그인으로 조회한 결과를 쓴다.
- `lastModified` 는 내용이 실제로 바뀐 시각이다. 모르면 뺀다. 배포한 시각을 넣지 않는다.
- `changeFrequency` 와 `priority` 는 Google 이 쓰지 않는다. storage 와 resume 에서 뺐다. trip 에는 옛 값이 남아 있다. 새로 넣지 않는다.
- 요청할 때 만들고 조회 결과를 저장한다. 빌드할 때 만들면 새 글이 나오지 않는다. 조회 하나가 실패해도 나머지를 내보낼지는 사이트가 정한다.
- 실패를 빈 목록으로 바꾸는 `catch` 는 `unstable_cache` 의 밖에 둔다. 안에 두면 빈 목록이 저장돼 hub 가 돌아온 뒤에도 주소가 빠진다. hub 의 조회를 `fetch` 로 저장할 때는 성공한 답만 저장된다.
- 개수를 자를 때는 최근에 바뀐 순서로 정렬한 뒤에 자른다. 오래된 순서면 새 글이 빠진다.

## JSON-LD

- 노드는 `json-ld-nodes.ts` 로 만들고 `src/shared/ui/json-ld-script.tsx` 로만 넣는다. 사용자가 쓴 글이 script 를 닫지 못하게 `serializeJsonLd` 가 `<`, `>`, `&` 를 바꾼다.
- 화면에 보이는 내용만 넣는다. 값이 없으면 속성을 뺀다. 평점, 후기, 수상처럼 없는 사실을 만들지 않는다.
- 날짜는 화면의 날짜와 같은 값에서 만든다. blog 의 `datePublished` 는 만든 날이 아니라 발행 시각이다. 작업본을 저장해도 `dateModified` 는 바뀌지 않는다.
- 같은 대상은 화면이 달라도 같은 `@id` 를 쓴다. `@id` 로만 가리킨 작성자나 사이트의 노드는 같은 화면에도 넣는다. 검색 엔진이 다른 화면의 노드를 찾아 잇는다고 기대하지 않는다.
- blog 글의 댓글은 `BlogPosting` 의 `comment` 다. `DiscussionForumPosting` 은 방문자가 쓴 글에 쓰는 것이라 주인의 글에는 맞지 않는다. iidx-rank 의 게시판에는 맞다.
- trip 의 질문 글은 `QAPage` 다. 채택한 답변은 넣지 않는다. 처음에는 넣기로 했지만 구현하면서 바꿨다.
- `FAQPage`, `HowTo`, `SearchAction` 은 쓰지 않는다. Google 이 결과에 보이는 기능을 끝냈다.
- blog 의 로그와 목록에 쓰는 타입은 뜻을 알리는 것뿐이다. 검색 결과의 모양이 달라지기를 기대하지 않는다.

## 공유 그림

- 크기는 1200x630 이고 PNG 로 만든다. `src/shared/lib/og` 의 함수를 쓴다. `width`, `height`, `alt` 를 함께 적고 실제 크기와 맞춘다.
- 메신저는 그림을 주소로 저장한다. 내용이 바뀌면 주소의 버전도 바뀌게 한다. blog 가 이렇게 한다.
- 그림을 그리는 satori 의 글꼴은 ttf, otf, woff 만 된다. 화면에 쓰는 woff2 를 넘기지 않는다.
- 방문자가 준 글자를 그대로 그려 주는 주소를 만들지 않는다. 없는 글과 공개하지 않은 글은 404 다.
- 메신저는 스크립트를 실행하지 않는다. 메타데이터는 서버의 HTML 에 있어야 한다.
- satori 는 CSS 변수와 Sharpening 컴포넌트를 그리지 못한다. 색은 `src/shared/lib/og/og-theme.constant.ts` 에 옮겨 적은 값을 쓴다. Sharpening 의 색이 바뀌면 함께 고친다.
- 글꼴은 실행할 때 파일로 읽는다. 컨테이너에는 `next.config.ts` 의 `outputFileTracingIncludes` 에 적은 것만 들어간다. 글꼴이나 그림의 주소를 옮기면 이 설정도 고친다. 로컬에서는 드러나지 않는다.
- 긴 제목은 satori 의 `textWrap: 'balance'` 와 `lineClamp` 를 함께 쓰면 잘린다. 줄을 직접 계산해 그린다. 폭 없는 공백(U+200B)이 있으면 글자가 겹치므로 먼저 지운다.

## AI 도구

- Google 은 AI 답변에 나오려고 따로 할 일이 없다고 밝혔다. 서버가 완성한 HTML, 분명한 제목 구조, 정확한 날짜와 작성자가 먼저다.
- `llms.txt` 는 Google 검색이 쓰지 않는다. AI 크롤러도 거의 읽지 않는다는 조사가 있다(공식 문서가 아닌 자료). 만드는 비용이 작아 blog 와 trip 에 두고, 공개한 것만 넣는다.
- blog 의 글은 `.md` 를 붙이면 원문을 준다. 메타데이터에 `text/markdown` 으로 알리고 원문 응답은 noindex 다.
- AI 학습용 크롤러는 막지 않고 사이트마다 크롤러 하나에 1분에 한 번만 받는다. 화면을 요청마다 그리는 비용이 커서 크롤러가 몰리면 방문자가 기다린다. 이름과 간격은 `src/shared/lib/seo/ai-training-crawler.constant.ts` 에 있고, `createRobotsResponse` 가 모든 `robots.txt` 에 공통 규칙과 `Crawl-delay: 60` 을 적는다.
- `Crawl-delay` 는 표준이 아니고 ClaudeBot 은 따른다고 밝혔다. 따르지 않는 크롤러는 nginx 예시가 429 와 `Retry-After: 60` 으로 돌려보낸다. `/robots.txt` 와 `/_next/static/` 은 세지 않는다. 상수와 nginx 의 이름이 다르면 시험이 실패한다.
- 답변에 인용할 글을 찾는 `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot` 과 사용자가 시켜서 여는 `ChatGPT-User`, `Claude-User` 는 이 제한에 넣지 않는다. 다른 방문자처럼 주소마다 초당 10개까지 받는다.
- `Google-Extended` 와 `Applebot-Extended` 는 robots.txt 에만 있는 이름이고 따로 요청을 보내지 않는다. 막아도 부하가 줄지 않아 적지 않았다.
- `GPTBot`, `ClaudeBot`, `meta-externalagent`, `Google-Extended` 의 쓰임은 2026-12-26 에 각 회사의 문서로 확인했다. 나머지 이름은 [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt) 의 목록에서 골랐다.

## 공식 문서로 확인하지 못한 것

- X 의 카드가 받는 그림의 비율과 최소 크기
- Facebook, LinkedIn, 카카오톡이 WebP 공유 그림을 받는지. 그래서 PNG 로 만든다
- 네이버와 카카오의 크롤러가 robots.txt 를 따르는지
- 카카오톡의 저장된 미리보기를 비우는 절차

근거로 삼은 Google 문서: [Article](https://developers.google.com/search/docs/appearance/structured-data/article), [canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing), [sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [AI 기능](https://developers.google.com/search/docs/appearance/ai-features). 2026-12-16 에 확인했다.

## 도메인을 옮긴 뒤 확인할 것

- [ ] Google 의 Rich Results Test 로 blog, iidx-rank, trip 의 글을 하나씩 본다
- [ ] Search Console 과 네이버에 sitemap 을 낸다
- [ ] 카카오톡, Slack, X 에 주소를 붙여 그림과 제목을 본다
