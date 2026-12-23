# resume

https://resume.gumyo.net

웹 이력서다. 한국어(`/ko`), 영어(`/en`), 일본어(`/jp`) 페이지가 있고 `/` 는 `/ko` 로 이동한다.

- Next.js 16, Tailwind 4, TanStack Query
- 내용: [b-hub](https://github.com/B-HS/b-hub) 의 공개 API 에서 읽고 60초마다 다시 확인한다. 이 앱에는 로그인 화면이 없다. b-hub 세션이 관리자이면 편집 버튼이 나온다.
- 디자인: 제출용 이력서라 레이아웃을 바꾸지 않는다. 색과 모서리만 `@sharpening/css` 의 토큰을 쓰고, `app/globals.css` 가 토큰을 Tailwind 색 이름에 연결한다. `@sharpening/core` 컴포넌트는 쓰지 않는다. 테마는 `light` 로 고정돼 있다.

## 개발

[gumyo.net 모노레포](https://github.com/B-HS/gumyo.net)의 앱이다. 설치와 실행은 저장소 루트에서 한다.

```sh
bun install
bun run --cwd apps/resume dev
bun run --cwd apps/resume build
bun run --cwd apps/resume typecheck
bun run --cwd apps/resume format
```

- `dev` 의 주소는 http://localhost:9090 이다. `start` 는 포트를 정하지 않아 3000 을 쓴다.
- `format` 은 검사만 하고 파일을 고치지 않는다.
- b-hub 와 함께 띄우는 방법은 [docs/utils/local-hub](../../docs/utils/local-hub/README.md) 에 있다.

| 환경변수              | 쓰는 곳                               | 없을 때                 |
| --------------------- | ------------------------------------- | ----------------------- |
| `NEXT_PUBLIC_API_URL` | b-hub 주소(`shared/constants/api.ts`) | `https://api.gumyo.net` |

## 이력

- 2026-12-23: 옛 레포 `B-HS/RESUME` 의 `c499836` 을 옮겼다(커밋 `57d10f7`). 커밋 이력은 옮기지 않았다.
- 2026-12-23: 색과 모서리를 Sharpening 토큰으로 바꿨다(커밋 `cb1813a`).
- Vercel 프로젝트의 레포와 Root Directory(`apps/resume`)는 아직 바꾸지 않았다. 바꾸기 전까지 운영은 옛 레포에서 배포된다. 남은 일은 [docs/HANDOFF.md](../../docs/HANDOFF.md) 에 있다.
