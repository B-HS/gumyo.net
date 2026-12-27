# 사이트별 응답과 화면 검사

띄운 서버에 Host 를 바꿔 요청해 사이트 16개의 응답을 검사하고, 브라우저로 화면을 열어 오류를 모은다.

## 응답 검사

```sh
bun docs/utils/site-check/check-sites.ts http://localhost:3000
```

운영 빌드를 볼 때는 서버를 `NEXT_PUBLIC_HUB_API_URL` 에 hub 주소를 넣고 띄운다. 없으면 mail, storage, trender 의 모든 주소가 500 이라 문제로 나온다. 이 검사는 hub 를 부르지 않으므로 `http://127.0.0.1:9` 같은 가짜 주소도 된다. 서버는 이미지와 같이 `HOSTNAME=0.0.0.0` 으로 띄우고 `localhost` 로 부른다. `127.0.0.1` 로 띄우면 앱이 자기에게 요청을 되돌려 보내 멈춘다.

배포가 이 검사로 막히므로 404, 메타데이터, 머리글, 언어 이동을 고쳤으면 push 하기 전에 돌린다. 404 의 검색 설정을 바꾸고 돌리지 않아 배포가 한 번 실패했다(2026-12-27).

404 와 제목, 404 를 저장하지 않는지, 검색 노출 설정, root layout 의 언어와 팔레트와 고정 테마와 테마 설정, 아이콘 링크, 인코딩이 깨진 주소, `/sites/*` 와 등록되지 않은 Host, robots, 아이콘 파일, 보안 헤더, 404 의 스크립트에 CSP 의 nonce 가 있는지, 끝 슬래시, 언어 이동, trip, iidx-rank, mail, portfolio, rbms 의 문구, 로컬 그림의 최적화를 본다. 문제가 있으면 1 로 끝난다.

CSP 가 있는 사이트의 목록과 사이트별 팔레트, 테마의 기대값은 스크립트에 있다. 사이트를 옮기면서 CSP 를 더하거나 layout 의 값을 바꾸면 함께 고친다. layout 의 값은 404 응답에 실린 React 데이터에서 읽는다. Next 를 올린 뒤 이 값이 비어서 나오면 `SITE_HTML` 과 `PROVIDER_THEME` 이 새 형식과 맞는지 먼저 본다.

## 화면 검사

Chrome 이 필요하다. 처음 한 번 `bun install --no-save` 를 한다.

```sh
cd docs/utils/site-check
bun check-pages.ts http://localhost:3000 trip/ trip/ja/nope keyboard-studio/
```

화면마다 상태, 주소, 언어, 제목을 적고 hydration 오류, 콘솔의 오류와 경고, 실패한 요청을 모은다. 첫 화면이 없는 사이트의 404 에서는 홈 링크를 미리 받는 요청이 404 로 나온다. `global-error.tsx` 의 CSS 를 미리 받았다는 경고는 알려진 것이라 세지 않는다.

## scan-cropper 의 오프라인 검사

운영 빌드에서만 된다. 개발 서버는 서비스 워커를 켜지 않는다. Next 를 올리거나 `scripts/scan-cropper` 를 고친 뒤에 돌린다.

```sh
cd docs/utils/site-check
bun check-scan-cropper-offline.ts http://scan-cropper.localhost:3000
```

저장 목록의 모든 주소가 200 인지, 목록이 너무 크지 않은지, 여섯 화면이 오프라인에서 온라인과 같은 그림인지, HEIC 와 TIFF 를 오프라인에서 열어 스캔하고 저장하는지 본다. 두 번째 인자로 폴더를 주면 화면 그림을 둔다.
