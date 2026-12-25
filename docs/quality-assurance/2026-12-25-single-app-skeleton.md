# 단일 앱의 주소와 화면 뼈대 점검

기록일: 2026-12-25. 사이트를 옮기기 전에 [주소와 화면의 뼈대](../memory/single-app/structure.md)를 확인한 기록이다. 임시 복사본에 시험 화면을 넣고 standalone 서버와 Chrome 으로 봤다. macOS, Turbopack 빌드 기준이다.

시험 화면은 keyboard-studio 첫 화면, trip 의 개발자 안내와 방침, iidx-rank 의 방침과 로고다. blog, resume, scan-cropper, storage 에는 경로만 보여 주는 화면을 넣었다. trip 과 iidx-rank 의 문구는 원본 전체를 썼다.

## 확인한 것

| 항목 | 결과 |
| --- | --- |
| 사이트마다 맞는 화면과 404 | 12개의 `<사이트>.localhost` 와 운영 Host 에서 확인 |
| `/sites/*` 와 등록되지 않은 Host | 404. 인코딩하거나 `..` 를 넣은 주소도 다른 사이트를 열지 않는다 |
| robots, favicon, icon.svg, `next/image` | 사이트마다 자기 파일. 로고는 webp 로 줄여 나온다 |
| trip 과 iidx-rank 의 문구 | 세 언어의 화면과 404 에서 섞이지 않는다. 섞어서 동시에 보낸 260건도 같다 |
| 사이트 CSS | 사이트와 레이어마다 다른 클래스를 넣었다. 자기 것과 공통만 있다 |
| root layout 의 값 | 404 응답에 실린 언어, 팔레트, 고정 테마, 테마 저장 키, 단축키, 아이콘 링크가 12개 사이트에서 기대한 값과 같다 |
| 보안 헤더 | 200, 404, 307, 308 에 있다. HSTS 는 운영 Host 에만, CSP 는 luck, scan-cropper, storage 에만 있다 |
| 기본 언어를 숨기는 사이트의 이동 | trip, iidx-rank, scan-cropper 에서 언어와 쿠키를 바꿔 144가지. 반복이 없고 최대 두 번 이동한다 |
| hydration 과 콘솔 | 운영 빌드에서 오류가 없다. 개발 서버에서도 hydration 경고가 없다 |
| 정적 화면의 `use-site-pathname` | 고친 뒤 서버와 브라우저가 같다 |
| Server Action 의 언어 | trip 의 세 언어 화면에서 화면과 같은 언어로 답한다 |

## 찾아서 고친 것

| 결함 | 원인 | 고친 곳 |
| --- | --- | --- |
| scan-cropper 의 정적 영어 화면에서 hydration 오류(React 418) | 서버 경로에 숨긴 기본 언어 `/en` 이 남았다 | `site.ts` 의 `toPublicPathname` |
| resume 의 모르는 언어와 scan-cropper 의 없는 파일에서 404 의 제목이 비었다 | root layout 의 `generateMetadata` 가 `notFound()` 를 불렀다 | 두 사이트의 `layout.tsx` |
| trip 의 `/u/a.b` 는 404, `/en/u/a.b` 는 한국어 | 점이 있는 주소를 모두 파일로 봤다 | `proxy.ts`, `site-proxy-config.ts` 의 `dottedPagePattern` |
| `/100%` 처럼 인코딩이 깨진 주소가 500 이고 보안 헤더가 없다 | Next 가 동적 라우트의 주소를 풀다가 실패했다 | `proxy.ts` 의 `isDecodable` |
| scan-cropper 의 화면을 요청마다 그렸다 | 원본 layout 의 `generateStaticParams` 를 옮기지 않았다 | scan-cropper 의 `layout.tsx` |

## 남은 것

- [ ] 첫 화면이 없는 사이트의 404 에서 홈 링크를 미리 받는 요청이 404 로 나온다. 첫 화면을 옮기면 없어진다
- [ ] 화면마다 `global-error.tsx` 의 CSS 를 미리 받고 쓰지 않았다는 콘솔 경고가 하나 남는다
- [ ] 개발 서버에서 404 를 열면 next-themes 의 script 태그 경고가 나온다. 404 본문을 브라우저가 그리기 때문이고 운영 빌드에는 없다
- [ ] 로그인한 상태와 hub 와의 연결은 보지 않았다. 컨테이너 이미지는 [따로 점검](./2026-12-25-container.md)했다
