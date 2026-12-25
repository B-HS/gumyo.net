# trip 글 상세가 배포 환경에서만 500 (2026-09-10)

옛 앱의 버그다. 지금 앱은 본문을 HTML 로 만들지 않아 같은 문제가 생기지 않는다.

## 증상

- 배포한 사이트에서 글 상세만 500 이었다. 목록, 홈, 프로필, 공유 화면은 정상이었다.
- 로컬에서는 개발 서버와 운영 빌드 모두 정상이었다.
- 서버 기록에는 `jsdom` 을 불러오다 `ERR_REQUIRE_ESM` 이 났다고 남았다.

## 원인

글 상세는 서버에서 본문을 HTML 로 바꾸고 `isomorphic-dompurify` 로 정화했다. 이 패키지는 서버에서 `jsdom` 을 쓴다. 그때의 최신 `jsdom` 은 의존성 안에서 ESM 전용 패키지를 `require()` 로 불렀다.

로컬의 Node 는 이것을 허용했고 옛 배포 환경(Vercel 함수)은 거부했다. 로컬에서는 `node --no-experimental-require-module` 로 재현됐다. 배포 환경에서 누가 이 기능을 껐는지는 찾지 못했다.

## 해결

`isomorphic-dompurify` 를 빼고 `dompurify` 와 `jsdom` 26 을 직접 썼다. `jsdom` 26 은 의존성이 모두 CommonJS 라 이 문제가 없다. 그래서 옛 앱은 버전을 26 에 고정했다.

앱을 하나로 합치면서 본문을 `src/features/rich-text/rich-text-content.tsx` 가 React 요소로 그리게 바꿨다. HTML 문자열을 만들지 않아 trip 에는 `jsdom` 과 정화가 필요 없고, 고정한 패키지도 지웠다.

## 기각한 방법

`happy-dom` 으로 정화하기. 정화에 쓰면 위험한 속성이 남는다. DOM 의 동작이 DOMPurify 가 기대하는 것과 다르기 때문이다. 테스트 환경으로만 쓴다.

## 지킬 것

- 서버에서만 불러오는 패키지는 로컬이 아니라 실제 배포 이미지에서 그 화면을 열어 확인한다. 빌드와 테스트가 통과해도 실행할 때 실패할 수 있다.
- 서버에서 HTML 을 정화해야 하면 `happy-dom` 을 쓰지 않는다.
