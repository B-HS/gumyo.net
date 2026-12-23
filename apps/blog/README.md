<img width="1440" height="870" alt="Hyunseok Blog 홈 화면" src="./docs/images/readme-home.png" />

https://blog.gumyo.net

## BBlog
-   Next.js 16
-   [Sharpening](https://github.com/B-HS/Sharpening) (Shadcn/ui 기반 디자인 시스템)
-   Tailwind 4
-   Tanstack query
-   API: [b-hub](https://github.com/B-HS/b-hub)

## 개발

[gumyo.net 모노레포](https://github.com/B-HS/gumyo.net)의 앱이다. 설치와 실행은 저장소 루트에서 한다.

```sh
bun install
bun run --cwd apps/blog dev
bun run --cwd apps/blog build
```

-   `dev` 와 `start` 의 주소는 http://localhost:3000 이다.
-   `build` 는 b-hub 의 공개 API 를 읽어 페이지를 만들므로 API 에 닿아야 끝난다.
-   타입 검사 스크립트는 없다. `apps/blog` 에서 `bunx next typegen` 뒤 `bunx tsc --noEmit` 을 실행한다. 라우트 타입을 만들지 않으면 `PageProps` 를 찾지 못한다.
-   b-hub 와 함께 띄우는 방법은 [docs/utils/local-hub](../../docs/utils/local-hub/README.md) 에 있다.

환경변수는 모두 선택이다.

| 이름 | 쓰는 곳 | 없을 때 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | b-hub 주소 | `https://api.gumyo.net` |
| `SITE_URL` | canonical, 사이트맵, OG 주소 | `https://blog.gumyo.net` |
| `IMAGE_DEV_ORIGIN` | 로컬에서 이미지 최적화를 허용할 주소. Vercel 에서는 무시한다 | 운영 이미지 주소만 허용 |
| `GOOGLE_SITE_VERIFICATION` · `NAVER_SITE_VERIFICATION` · `BING_SITE_VERIFICATION` | 검색 엔진의 사이트 소유 확인 메타 태그 | 태그를 넣지 않는다 |

GA · GTM · Vercel Analytics 는 Vercel 배포에서만 켜진다.

작업 상태는 [docs/PROCESS.md](./docs/PROCESS.md), 모노레포 전체 인계는 [docs/HANDOFF.md](../../docs/HANDOFF.md) 에 있다.
