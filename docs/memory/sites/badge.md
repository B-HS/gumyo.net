# badge

README 에 넣는 배지를 묶음으로 만들고 복사하는 사이트다. 로그인과 역할이 없고 영어만 쓴다. 그림은 hub 가 그린다. 옛 앱에서 계속 유효한 내용과 옮기면서 정한 것을 적는다. 그림의 점검은 [점검 문서](../../quality-assurance/2026-12-25-badge-rendering.md), 옛 앱과의 비교는 [badge-compare](../../utils/badge-compare/README.md) 에 있다.

## 공개 주소

운영 주소는 `badge.hyns.dev` 다.

| 주소 | 응답 |
| --- | --- |
| `/` | 편집 화면. 정적 화면이라 hub 없이 빌드된다 |
| `/api/image?...` | 배지 그림. `format` 이 없으면 PNG |
| `/api/image.svg?...` | 같은 배지의 SVG. 쿼리에 `format=png` 가 있어도 SVG 다 |
| `/api/fonts` | `{ local: [{ name, weights }], googleFontsSupported: true }` |
| `/static/icon/<이름>.svg`, `/static/icon/bicon.png` | 아이콘 파일. 이름이 `icon` 값이라 바꾸지 않는다 |

여러 README 가 옛 `vercel.app` 주소로 그림을 부른다. 그 주소를 새 주소로 바꾸기 전에는 Vercel 프로젝트를 지우지 않는다.

## 그림의 파라미터

`/api/image` 의 이름과 기본값은 이미 퍼진 주소가 쓰므로 바꾸지 않는다. 앱은 쿼리를 해석하지 않고 받은 그대로 hub 에 넘긴다. 받을지 말지는 hub 만 정한다.

| 이름 | 값 | 생략하면 |
| --- | --- | --- |
| `width`, `height` | 1~4096 | 400 |
| `text` | 1000자까지 | 아이콘만 그린다 |
| `font` | 내장 글꼴 넷 또는 Google Fonts 의 이름 | Inter |
| `fontSize` | 8~500 | 높이의 절반 |
| `fontWeight` | 100~900, 100 단위 | 400 |
| `color`, `backgroundColor` | 색 | 검정, 흰색 |
| `icon` | 아이콘 이름 | 없음 |
| `iconUrl` | 아이콘 주소. `icon` 을 대신한다 | 없음 |
| `iconSize` | 아래의 픽셀 한도까지 | 글자 크기의 1.2배 |
| `tailwind`, `css` | 클래스, JSON 객체. 틀린 값은 무시하고 200 이다 | 없음 |
| `format`, `scale` | `png` 와 `svg`, 1~3. 새로 생겼다 | PNG 1배 |

- 다른 이름 `textColor`, `bgColor`, `cIcon` 도 받는다. 두 이름이 함께 있으면 다른 이름이 이긴다.
- 같은 이름이 겹치면 앞의 값을 쓴다. 그래서 `/api/image.svg` 는 `format=svg` 를 쿼리의 맨 앞에 붙인다.
- 내장 글꼴은 Inter, Noto Sans KR, JetBrains Mono(100~800), Pretendard 다. 글꼴에 없는 글자는 Pretendard 로 그린다. 한자와 이모지는 거기에도 없어 네모가 된다. 편집 화면은 내장 글꼴일 때 이것을 알린다.
- 픽셀 한도: 폭 × 높이 × 배율², 그리고 (아이콘 크기 × 배율)² 가 저마다 200만 이하다. SVG 는 배율을 1로 센다. 넘으면 400 이다. 자동 아이콘은 글자가 크면 함께 커져 걸릴 수 있다. 화면은 `src/shared/badge/constants/image-rule.ts` 로 미리 알린다. hub 의 규칙이 바뀌면 이 파일과 `font-options.ts` 를 맞춘다.
- 반경이 큰 `blur` 여러 개처럼 그리기에 너무 무거운 꾸미기도 400 이다. 이것은 hub 만 계산하므로 화면은 요청한 뒤에야 안다.

## 응답

| 경우 | 상태 | 저장 |
| --- | --- | --- |
| 완전한 그림 | 200, 가진 그림과 같으면 304 | `public, max-age=31536000, immutable` |
| 글꼴이나 아이콘이 빠진 그림 | 200 | `public, max-age=300` |
| 틀린 값 | 400. `{ error: 'Invalid parameter', details: [{ field, message }] }` | `no-store` |
| 요청이 많음 | 429. `{ error: 'Too many requests' }`, `Retry-After: 60` | `no-store` |
| 그리지 못함 | 500. `{ error: 'Image generation failed', message }` | `no-store` |
| hub 가 답하지 않거나 20초를 넘김 | 503. 500 과 같은 모양 | `no-store` |

- 오류의 모양은 옛 앱과 같다. hub 의 오류 형식이 달라 rewrite 로 넘기지 않고 route 에서 바꾼다. 400 의 이유는 `describe-invalid-image.ts` 가 옛 문구로 만든다.
- hub 의 머리글은 목록에 적은 것만 넘긴다. `Vary: origin` 이 넘어가면 저장된 그림이 출처마다 갈라진다.
- 그림용 CSP 는 hub 의 것을 그대로 넘긴다. 화면용 CSP 를 붙이면 `maskImage` 를 쓴 SVG 를 직접 열 때 빈 화면이 된다.
- 완전한 그림은 1년 남는다. 틀린 그림이 나가면 배포를 되돌려도 남으므로 그리는 방법을 바꾸면 비교 도구를 먼저 통과시킨다.
- hub 의 한도는 방문자마다 1분에 300회다. route 가 받은 `X-Forwarded-For` 를 넘긴다. 운영의 `HUB_API_URL` 은 이 머리글을 덮어쓰는 프록시를 거치지 않는 내부 주소여야 한다. 거치면 모든 방문자가 앱의 주소 하나로 묶여 한도를 함께 쓴다.
- 앱은 그림을 저장하지 않는다. 옛 앱의 `CACHE_MAX_SIZE`, `CACHE_MAX_ITEMS` 는 없다.
- nginx 가 그림을 주소별로 저장하고, hub 가 멈추면 저장된 그림을 계속 준다. 저장되지 않은 그림은 hub 없이 나오지 않는다.

## 화면

- 묶음은 브라우저의 `localStorage` `badge:set:v1` 에만 저장한다. 맞는 값만 저장하고 결과도 저장된 묶음으로만 만든다. 테마는 `theme` 이다.
- 처음 묶음은 TypeScript, JavaScript, React, Svelte, Next, Docker 다. `Start over` 는 고친 것이 있을 때만 확인을 받는다.
- 처음 고른 결과 탭은 HTML 이다(2026-12-25 사용자 결정). Markdown 과 URL 은 크기를 적을 수 없어 HTML 의 두 배로 보인다. 공개 프로필 README 의 배지 10개를 운영 주소와 새 앱에서 받아 비교했고, 크기와 모양이 같고 가장자리의 화소만 최대 3.6% 다르다.
- Google Fonts 칸은 `serif`, `monospace` 같은 일반 이름을 받지 않는다. hub 가 Inter 로 그리기 때문이다.
- 입력의 한도는 시안이 아니라 옛 앱의 값이다. 시안에 없던 옛 설정은 `Advanced` 에 모두 두었다.
- 아이콘 여덟 개(Vue, Nuxt, Node.js, Express, Spring, GitHub, Tailwind, Sass)는 시안의 배경에서 보이지 않아 옅은 배경과 검은 글자로 바꿨다.
- `Fit width to text` 는 자간과 간격을 `css` 의 `letterSpacing`, `gap`, `columnGap`, `tailwind` 의 `tracking-*`, `gap-*` 순서로 읽는다. `gap-[10px]` 같은 임의 값은 숫자, `px`, `em`, `rem` 만 안다. 고정폭 Google 글꼴의 글자 폭은 `monospace-advance.constant.ts` 의 표에 있고, 표에 없고 이름에 Mono 도 없으면 고정폭이 아닌 글꼴로 잰다.
- 얇은 점선은 PNG 2배와 3배에서 촘촘해지고 원뿔 그라데이션은 SVG 에서 줄이 보인다. 그리는 라이브러리의 알려진 차이라 화면에서 다른 형식을 권한다.
- 스포이드는 브라우저가 지원할 때만 보인다. 내려받는 파일의 이름은 `badge.png` 다.
- 아이콘은 `img` 로 넣는다. 파일끼리 `id` 가 겹쳐 문서에 직접 넣으면 그림이 깨질 수 있다.
- 아이콘을 더하려면 `public/sites/badge/static/icon/` 에 파일을, `icon-options.ts` 에 줄을, `samples.json` 에 표본을 더하고 hub 에도 같은 이름을 넣는다. SVG 에는 `viewBox` 가 있어야 한다.

## 비교용 배지

옛 README 의 여섯 개다. 전체 주소는 `docs/utils/badge-compare/samples.json` 의 `README` 로 시작하는 표본에 있다. 모두 높이 50, JetBrains Mono 600, 32px 다.

| 이름 | 폭 | 배경 | 아이콘 |
| --- | --- | --- | --- |
| Typescript | 250 | `#007aFF` | `ts` |
| Javascript | 250 | `#EC0` | `js` |
| React | 150 | `#AEF` | `react` |
| Svelte | 150 | `#FCC` | `svelte` |
| Nextjs | 150 | `#777` | `next` |
| Honojs | 150 | `#C55` | `https://hono.dev/favicon.ico` |

## 도메인을 옮기기 전에 확인할 것

- [ ] hub 의 배지 변경을 먼저 배포했다. 그 전에는 그림이 나오지 않는다
- [x] 비교 도구의 표본이 모두 통과한다. 그리는 방법을 바꾸면 다시 돌린다
- [ ] `HUB_API_URL` 이 방문자 주소를 덮어쓰지 않는 내부 주소다
- [ ] hub 의 `FONT_DIRECTORY` 가 다시 시작해도 남는 볼륨이다
- [ ] nginx 를 거친 두 번째 요청이 앱에 가지 않는다
- [ ] 내장하지 않은 Google 글꼴의 배지 하나가 그 글꼴로 나온다. 주소는 점검 문서의 테스트 부채에 있다
