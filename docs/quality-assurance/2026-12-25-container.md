# 컨테이너 이미지 점검

기록일: 2026-12-25. [구조 문서](../memory/single-app/structure.md)의 3단계 완료 기준을 확인한 기록이다. 정한 것과 이유는 구조 문서의 "컨테이너" 에 있다.

이미지 두 가지로 봤다.

- 뼈대 이미지: 이 레포의 `Dockerfile` 로 만든 것
- 시험 이미지: 같은 `Dockerfile` 에 trip 의 지구본과 편집기, scan-cropper, keyboard-studio, blog 의 OG 이미지, sharp, libsql, 캐시와 Server Action 시험 화면을 넣은 복사본

Docker Desktop(Linux arm64, 4코어)에서 실행했다. amd64 는 같은 컴퓨터에서 에뮬레이션으로 만들고 실행했다. hub 주소에는 없는 주소를 넣고 만들었다.

## 확인한 것

| 항목 | 결과 |
| --- | --- |
| 사이트별 주소와 이동 | `check-sites.ts` 가 뼈대 이미지(arm64, amd64)와 시험 이미지(arm64)에서 문제 없음. nginx 를 거친 이동도 최대 두 번에 끝난다 |
| OG 이미지, sharp, libsql, `next/image` | arm64 와 amd64 에서 모두 200. OG 이미지의 한글과 글꼴을 눈으로 확인했다 |
| 브라우저 | 시험 이미지의 화면 8개에서 hydration 오류가 없다. 아직 만들지 않은 `sw.js` 의 404 와 three 의 지원 중단 경고만 있다 |
| 권한 | uid 1000, 읽기 전용 파일 시스템, 권한을 모두 뺀 상태에서 동작한다. 실행 중 이미지 안의 파일이 바뀌지 않는다 |
| 시간대 | UTC. `Asia/Seoul` 을 지정한 날짜도 맞다 |
| KiCad | 렌더 주소가 503 |
| 비밀 값 | 이미지의 모든 레이어와 설정에 Server Action 키가 없다. `.env` 파일도 없다. draft mode 키와 Server Action 키의 지문(SHA-256 앞 12자리)은 있다 |
| 키 바꾸기 | 키와 `SERVER_ACTIONS_FINGERPRINT` 를 함께 바꾸면 빌드가 다시 돌고 화면이 감싼 값을 쓰는 action 이 성공한다. 키만 바꾸면 빌드가 `CACHED` 이고 이전 키의 이미지가 나온다 |
| 키가 없는 셸 | compose 파일을 읽는 `ps`, `logs`, `stop`, `down` 은 실패하고 `docker compose -p gumyo-app` 으로 부르면 모두 된다 |
| 같은 키로 만든 다음 배포 | 이전 이미지에서 받은 양식이 다음 이미지에서도 처리된다 |
| 다른 키로 실행 | `/api/health` 를 포함한 모든 요청이 500 이다. `up --wait` 는 약 90초 뒤 unhealthy 로 실패한다. 로그에 이미지의 지문과 받은 키의 지문이 나오고 키는 나오지 않는다. 확인을 넣기 전에는 정상처럼 뜨고 빌드할 때 만든 화면의 양식만 500 이었다 |
| 종료 | 4초 걸리는 요청과 `after()` 를 마치고 143 으로 끝났다. 새 연결은 받지 않는다. 쉬는 연결만 있으면 0.2초 |
| 메모리 상한 초과 | 커널이 끝낸 경우(137)와 V8 의 힙이 모자란 경우(133) 모두 다시 떴다. 응답이 끊긴 시간은 0.4초와 0.6초 |
| 강제 종료를 알아보기 | 앱의 로그에는 시작할 때의 문구가 다시 나올 뿐이다. 다시 뜬 뒤의 `docker inspect` 는 `OOMKilled=false`, `RestartCount=1` 이다. `docker events` 에는 `oom` 과 `die`(137)가 나온다 |
| 바꾼 뒤의 기록 | 컨테이너를 새로 만들면 이전 `docker logs` 가 없어진다. 그 전에 `docker logs --timestamps` 를 파일로 저장하면 남는다 |
| 오류 기록 | hub 가 없을 때 blog, trender, resume 의 500 이 host, path, route 로 구분된다. route 와 Server Action 의 오류도 남는다. 쿼리와 쿠키는 없다 |
| 그림 캐시 | 다시 시작한 뒤에도 HIT. 상한을 20MB 로 줄이면 20MB 에 머문다. 576MB 를 채워 두고 시작하면 517MB 로 줄인다 |
| 같은 이름으로 바꾼 그림 | 같은 볼륨에서 `public` 의 빨간 그림을 파란 그림으로 바꿔 다시 띄우면 HIT 이고 빨간 그림이 나온다. import 한 그림의 주소는 `/_next/static/media/<이름>.<해시>.png` 다 |
| 그림 캐시 볼륨의 소유자 | root 소유이고 `lost+found` 가 있는 볼륨에서는 같은 그림이 계속 MISS 이고 로그에 `EACCES` 가 나온다. 응답은 200 이다. 최상위 폴더를 1000:1000 으로 바꾸면 두 번째부터 HIT 다 |
| GitHub Actions | `actionlint` 통과. 값 확인, 이미지 만들기, 검사 단계의 명령은 로컬에서 실행했다. 워크플로 자체는 실행하지 않았다 |

## 캐시를 기본값으로 두었을 때

`.next/cache` 를 볼륨에 두고 태그를 비운 뒤 다시 시작했다.

| | 다시 시작한 뒤 | 디스크 |
| --- | --- | --- |
| Next 의 기본값 | 비운 값이 그대로 나왔다 | 조회 300가지(하나에 200KB)와 화면 200개에 75MB. 상한 없음 |
| `cache-handler.mjs` | 새 값이 나왔다 | 쓰지 않는다 |

위의 결과는 요청마다 실행하는 route 의 조회 캐시로 본 것이다. 빌드 때 만든 화면은 `cache-handler.mjs` 를 써도 이미지에 든 값으로 돌아간다. 태그를 붙인 `unstable_cache` 를 읽는 정적 화면으로 확인했다.

| 때 | 화면의 값 |
| --- | --- |
| 빌드 | 07:53:43 |
| 태그를 비운 뒤 | 08:01:06 |
| 다시 시작한 뒤, 8초 동안 세 번 | 07:53:43. 세 번 모두 `x-nextjs-cache: HIT`, `s-maxage=31536000` |

## 이전 배포의 정적 파일

Chrome 에서 v1 의 화면에 글을 입력하고 컨테이너를 v2 로 바꾼 뒤 지연 로딩하는 버튼을 눌렀다. 두 이미지는 화면 코드 한 줄만 다르고 v1 의 정적 파일 246개 가운데 8개가 v2 에 없다.

| `/_next/static/` | 결과 |
| --- | --- |
| 앱이 보낸다 | 코드가 404, 화면은 "페이지를 불러오지 못했습니다" 로 바뀌고 입력한 글이 없어진다 |
| nginx 가 두 배포를 합친 폴더에서 보낸다 | 지연 로딩이 되고 입력한 글이 남는다. 폴더는 8.3MB 에서 9.0MB 로 늘었다 |

두 번째에 쓴 설정이다. `add_header` 를 쓰면 server 블록의 것이 빠지므로 다시 적는다. 이미지의 `.next/static` 은 `/var/www/gumyo-app/_next/static` 에 더한다.

```nginx
location ^~ /_next/static/ {
    if ($request_uri !~ "^/_next/static/[^?%]*(?:\?|$)") {
        return 404;
    }
    root /var/www/gumyo-app;
    try_files $uri @app_static;
    add_header Cache-Control "public, max-age=31536000, immutable";
    add_header X-Content-Type-Options nosniff;
    add_header Strict-Transport-Security $app_hsts;
}
location @app_static {
    include /etc/nginx/app/app-proxy.example.conf;
}
```

## 그림 캐시의 디스크가 가득 찼을 때

캐시 폴더를 1MB 로 묶고 12MP 그림을 요청했다. 첫 응답은 870,256바이트이고 로그에 `ENOSPC` 가 나왔다. 두 번째 응답은 180,224바이트로 잘린 그림이 HIT 로 나갔다. ETag 는 둘이 같다. 캐시를 비우고 다시 시작하면 정상 그림이 나오지만, 그 ETag 로 다시 확인하는 브라우저에는 304 가 나간다.

## 메모리

시험 이미지에 화면, OG 이미지, 12MP 그림 최적화, 섞은 요청을 차례로 15초씩 보냈다(동시 요청 4~20개). 컨테이너가 쓴 메모리이고 단위는 MiB 다. 옮기지 않은 화면이 많으므로 마지막 상한은 15단계에서 정한다.

| 상한 | `MALLOC_ARENA_MAX` | 유휴 | 최대 | 12초 쉰 뒤 | 강제 종료 |
| --- | --- | --- | --- | --- | --- |
| 1GB | 기본값 | 76 | 737 | 592 | 없음 |
| 1GB | 2 | 75 | 535 | 418 | 없음 |
| 768MB | 기본값 | 76 | 714 | 585 | 없음 |
| 768MB | 2 | 75 | 528 | 414 | 없음 |
| 512MB | 2 | 68 | 512 | 372 | 없음 |

위의 표는 그림을 줄이는 스레드 수와 `MALLOC_MMAP_THRESHOLD_` 를 정하기 전의 값이다.

그림은 파일이 작아도 픽셀 수만큼 메모리를 쓴다. 상한 1GB 인 새 컨테이너에 한꺼번에 요청했다. 최대에는 파일을 읽은 페이지 캐시가 들어 있다.

| 입력 픽셀 상한 | 그 밖의 설정 | 요청 | 최대 | 결과 |
| --- | --- | --- | --- | --- |
| Next 의 기본값(약 2억 6,800만) | 없음 | 48MP progressive JPEG(282KB) 하나를 너비 8가지로 | 상한 초과 | 다시 시작 |
| 2,500만 | 없음 | 25MP AVIF(897바이트) 하나를 너비 3가지로 | 상한 초과 | 다시 시작 |
| 2,500만 | 없음 | 24MP progressive JPEG(3.0MB) 6장, 60개. 네 번 | 1,024 | 두 번 다시 시작 |
| 1,250만 | 없음 | 12MP AVIF(4:4:4, 투명, 2.5MB) 4장을 너비 12가지로, 48개 | 상한 초과 | 다시 시작 |
| 1,250만 | `UV_THREADPOOL_SIZE=2` | 같은 요청 | 상한 초과 | 다시 시작 |
| 1,250만 | 위에 `MALLOC_MMAP_THRESHOLD_=131072` 를 더함 | 같은 요청. 세 번 | 937~1,006 | 모두 200 |
| 1,250만 | 위에 `imgOptOperationCache: false` 를 더함 | 같은 요청. 세 번 | 712~754 | 모두 200 |
| 1,250만 | 마지막 설정 | 12MP progressive JPEG(2.8MB) 6장, nginx 를 거쳐 60개. 두 번 | 487~518 | 모두 200 |
| 1,250만 | 마지막 설정 | 24MP progressive JPEG(3.0MB) 6장, nginx 를 거쳐 60개 | 473 | 원본이 그대로 200 |

마지막 설정으로 12MP 그림 여덟 가지를 48개씩 이어 보내기를 세 번 반복했다. 두 컨테이너에서 모두 200 이고 다시 시작하지 않았다. 최대는 823MiB 와 1,017MiB 다. 아래는 페이지 캐시를 뺀 프로세스의 메모리다. 하나는 새 컨테이너에서 너비 3,840 으로 한 번 요청한 값이고, 48개는 823MiB 인 컨테이너에서 세 번 가운데 가장 큰 값이다.

| 12MP 그림 | 하나 | 48개 |
| --- | --- | --- |
| AVIF 4:4:4 투명, 2.5MB | 304 | 757 |
| 16비트 interlaced PNG 투명, 1.1MB | 404 | 748 |
| WebP, 2.6MB | 231 | 597 |
| progressive JPEG 4:2:0, 2.3MB | 200 | 547 |

- 여유가 작다. PNG 만 따로 되풀이하면 810MiB 까지 갔다. 유휴 때 약 65MiB 인 이미지로 잰 값이라 사이트를 옮기면 상한을 넘을 수 있다. 15단계에서 이 요청들로 상한을 다시 정한다.
- 그림을 줄이는 동안 앱이 보내는 정적 파일은 기다린다. 파일 읽기가 같은 스레드에서 차례를 기다리기 때문이다. 12MP JPEG 48개를 줄이는 동안 CSS 하나가 최대 6.7~7.8초 걸렸다. 설정을 바꾸기 전에도 1.6~5.2초였다. 2.5MB AVIF 48개에서는 20초 안팎까지 갔다. 상태 확인과 요청마다 그리는 화면은 0.3초 안에 답했다. nginx 가 정적 파일을 직접 보내면 이 줄을 서지 않는다.
- 512MB 에서는 상한에 닿았다. 그림 캐시를 읽은 페이지 캐시가 비워져서 버텼다.
- V8 의 힙 상한은 컨테이너의 상한을 따라 정해진다. 1GB 에서 536MiB, 512MB 에서 268MiB 다.
- 빌드는 메모리를 3,800MiB 로 묶고 쟀다. 타입 검사를 넣고 끝난 빌드는 최대 3,436~3,601MiB 를 썼다. 네 번 중 한 번은 타입 검사 중에 메모리가 모자라 끝났다. 제한이 없을 때의 최대는 macOS 에서 약 6.0GB 다. 구조 문서의 "번들러 비교" 에 있다.

## nginx 예시

`deploy/nginx/` 의 예시를 nginx 1.30.9 로 실행했다. 도메인만 이 레포의 사이트 주소로 바꾸고 로컬로 연결했다.

| 항목 | 결과 |
| --- | --- |
| `X-Forwarded-Host` 를 꾸민 요청 | 앱에 직접 보내면 `Link` 머리글이 꾸민 주소로 나오고 다른 출처의 Server Action 이 처리된다. nginx 를 거치면 둘 다 막힌다 |
| 내부 주소가 든 머리글 | 앱의 응답에는 `x-middleware-rewrite`, `x-nextjs-rewrite` 에 hub 주소가 있다. nginx 를 거치면 없다 |
| `/_next/data/` | 404. `/_next/%64ata/` 와 `//_next/data/` 도 같다 |
| 인코딩한 주소 | 아래 "인코딩한 주소" 표 |
| 접속 기록 | 요청마다 JSON 한 줄이고 호스트, 상태, 앱이 보낸 상태가 있다. 쿼리와 Referer 에 넣은 로그인 code 와 메일 인증 token 은 나오지 않는다. 80번 포트의 이동 응답도 같다 |
| `_next/static`, `_next/image` | `X-Content-Type-Options` 와 HSTS 가 한 번씩 있다. 앱이 붙인 응답에 겹치지 않는다 |
| 본문 크기 | 기본은 2MB, `/api/files` 와 `/api/uploads` 는 10MB 까지 앱에 간다. `/missing` 의 10MB 와 `/api/uploads` 의 11MB 는 413 |
| 동시 요청 수 제한 | 아래 표 |
| draft mode 쿠키 | 쿠키 하나, 앞에 `0` 이나 빈 값을 둔 것, 머리글 두 개로 나눈 것이 HTTP/1.1 과 HTTP/2 에서 모두 400. 다른 쿠키는 200 |
| nginx 의 버전 | `Server` 머리글과 404, 400 의 본문에 버전이 없다 |
| 요청 수 제한 | luck 은 한꺼번에 60번 보내면 21번만 통과한다. 거절은 429, `Retry-After`, `{"error":"Too many requests"}` 다. 정적 파일과 다른 사이트는 세지 않는다 |
| `/og/` 저장 | 두 번째 요청부터 HIT. 사이트가 다르면 따로 저장한다 |
| 등록하지 않은 도메인 | 앱까지 가지 않고 연결이 끊긴다 |

IP 하나에서 본문의 마지막 1바이트를 남긴 POST 400개를 쌓아 두었다가 한꺼번에 끝냈다. 상한은 1,024MiB 이고 줄마다 새 컨테이너로 쟀다.

| 설정 | 경로 | 본문 | 앱까지 간 수 | 최대(MiB) |
| --- | --- | --- | --- | --- |
| 제한 없음 | `/missing` | 10MB | 400 | 978 |
| 제한 없음 | `/og/x` | 10MB | 400 | 1,006 |
| 제한 없음 | `/_next/image`, `/_next/static/x` | 10MB | 400 | 110, 101 |
| 예시 | `/missing` | 2MB | 32 | 156 |
| 예시 | `/api/auth/slow` | 2MB | 32 | 146 |
| 예시 | `/og/x` | 2MB | 32 | 161 |
| 예시 | `/api/uploads` | 10MB | 8 | 157 |

나머지는 429 이고 강제 종료는 없었다. 제한이 없을 때 이번에는 상한에 닿지 않았지만, 같은 조건의 앞선 검토에서는 두 번 모두 강제 종료됐다. `/_next/image` 와 `/_next/static/` 은 proxy 를 거치지 않아 본문이 메모리에 쌓이지 않으므로 동시 요청 수를 제한하지 않는다.

### 인코딩한 주소

nginx 는 `%2f` 와 `%5f` 를 풀고 `..` 을 정리한 경로로 location 을 고르지만 앱에는 받은 주소를 그대로 넘긴다. 그래서 정적 파일로 보이는 주소가 앱에서는 `proxy.ts` 를 거쳤다. 이제 `/_next/static/`, `/_next/image`, 파일을 받는 경로는 `$request_uri` 가 그 경로 그대로일 때만 앱으로 넘긴다.

| 요청 | 고치기 전 | 고친 뒤 |
| --- | --- | --- |
| 본문 2MB 의 마지막 1바이트를 남긴 POST 600개, `/api/auth/slow/..%2f..%2f..%2f_next/static/x`. hub 는 15초 뒤 답한다 | 모두 502, 컨테이너가 다시 시작했다 | 모두 nginx 에서 404, 최대 92MiB |
| 같은 POST, `/api/auth/slow` | 32개만 통과 | 32개만 통과, 나머지는 429, 최대 137MiB |
| GET 2,000개, `/a/..%2f_next/static/x` 와 `/%5fnext/static/x` | 모두 앱까지 갔다 | 모두 nginx 에서 404 |
| luck 의 GET 200개, `/api/1/..%2f..%2f_next/static/x` | 모두 통과 | 모두 nginx 에서 404 |
| luck 의 GET 200개, `/api/1%2f..%2f..%2fx.png` | 분당 60회에 들지 않아 32개 통과 | 21개 통과 |
| 5MB POST, `/api/auth/x/..%2f..%2fuploads` | 200, hub 가 모두 받았다 | nginx 에서 404 |

- `%2f` 만 막으면 `/%5fnext/static/x` 와 `/_next/st%61tic/x` 가 남는다. 앱은 인코딩한 경로와 푼 경로를 모두 matcher 에 대 보고 하나라도 맞으면 `proxy.ts` 를 부른다.
- 주소 40가지를 보내 제한이 없는 location 을 거쳐 `proxy.ts` 까지 간 것이 없는지 보았다. 역슬래시와 `//` 가 든 주소는 Next 가 먼저 308 로 보낸다.
- 지금 이미지의 정적 파일 244개는 모두 nginx 를 거쳐 200 이다. `%` 가 든 정적 파일 주소는 404 이므로 import 하는 그림의 이름에 한글이나 빈칸을 쓰지 않는다.

## 찾아서 고친 것

| 결함 | 고친 곳 |
| --- | --- |
| Turbopack 이 캐시 처리기를 proxy 에도 묶는데 기본 내보내기의 모양이 Node 와 달라 모든 요청이 500 이었다 | `cache-handler.mjs` 가 두 모양을 모두 받는다 |
| 키를 정규식으로 지우니 edge 용 manifest 가 깨진 JSON 이 됐다 | `strip-build-key.ts` 가 JSON 을 풀어서 키를 뺀다. 시험을 붙였다 |
| 한 사람이 쌓아 둔 본문으로 앱의 메모리를 채울 수 있었다 | nginx 예시의 `limit_conn` 과 본문 크기 |
| 앞에 빈 쿠키를 하나 더 보내면 draft mode 쿠키를 막는 규칙을 지나갔다 | nginx 예시가 `Cookie` 머리글 전체에서 이름을 찾는다 |
| 키를 바꿔도 빌드 캐시 때문에 이전 키의 이미지가 나왔다 | `Dockerfile` 의 `SERVER_ACTIONS_FINGERPRINT` |
| 큰 progressive JPEG 하나로 컨테이너가 끝났다. 상한을 2,500만 픽셀로 낮춘 뒤에도 AVIF 하나로 끝났다 | `next.config.ts` 의 `imgOptMaxInputPixels`(1,250만)와 `imgOptOperationCache`, `Dockerfile` 의 `UV_THREADPOOL_SIZE` 와 `MALLOC_MMAP_THRESHOLD_` |
| 주소를 인코딩하면 nginx 의 요청 수, 동시 요청, 본문 크기 제한을 지나갔다 | nginx 예시의 세 location 이 `$request_uri` 를 확인한다. luck 의 제한도 `$request_uri` 로 고른다 |
| nginx 의 접속 기록에 로그인 code 와 메일 인증 token 이 남고 사이트를 알 수 없었다 | nginx 예시의 `log_format` 과 server 블록의 `access_log` |
| 다른 키로 띄워도 정상처럼 보였다 | `Dockerfile` 이 지문을 남기고 `check-server-actions-key.ts` 가 뜰 때 확인한다 |
| 로그로 어느 사이트의 오류인지 알 수 없었다 | `src/instrumentation.ts` |
| 이미지를 올리는 단계가 패키지의 공개 여부를 확인하지 않았다 | 그 단계를 뺐다. 14단계에서 다시 만든다 |

## 남은 것

- [ ] GitHub Actions 에서 이미지를 만들지 않았다. 처음 실행할 때 걸린 시간과 메모리를 적는다. secret `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` 와 variable `NEXT_PUBLIC_HUB_API_URL`, `TRIP_R2_PUBLIC_BASE_URL` 이 필요하다
- [ ] 진짜 amd64 컴퓨터에서 실행하지 않았다
- [ ] 이미지를 바꾸면 열어 둔 화면의 지연 로딩이 실패한다. 이전 배포의 정적 파일을 남기는 일은 14단계에서 만든다
- [ ] 화면 하나가 앱에 동시에 보내는 요청이 32개를 넘으면 429 가 나온다. `/api/files/` 의 그림을 `next/image` 없이 많이 그리는 화면이 해당한다. 사이트를 옮길 때 목록 화면을 열어 429 가 없는지 본다
- [ ] hub 로 넘기는 `/api/auth` 가 연결되지 않으면 Next 가 `Failed to proxy` 뒤에 쿼리까지 든 주소를 기록한다. 로그인 콜백의 `code` 가 로그에 남을 수 있다. 이 오류는 `onRequestError` 로 오지 않는다. 6단계에서 처리할지 정한다
- [ ] nginx 의 `error_log` 에는 쿼리가 남는다. 요청 수 제한에 걸리거나 앱에 연결하지 못한 요청이 그렇다. 형식을 바꿀 수 없으므로 보관 기간과 읽는 권한을 14단계에서 정한다
- [ ] 그림을 줄일 때의 메모리 여유가 작다. 사이트를 옮긴 이미지로 위의 요청을 다시 보내 15단계에서 상한을 정한다
- [ ] 그림을 한꺼번에 줄이는 동안 앱이 보내는 정적 파일이 몇 초씩 늦다. 14단계에서 `_next/static` 을 nginx 가 보내게 한 뒤 다시 잰다. `public` 의 파일과 DNS 조회는 그대로 기다린다
- [ ] 이미지를 바꾸는 동안 응답이 끊긴다. 이전 컨테이너가 끝나기를 기다리는 시간(최대 30초)과 새 서버가 뜨는 시간이다. 15단계에서 방법을 정한다
- [ ] 서버가 끝나지 않고 멈추면 도커는 unhealthy 로 표시만 한다. 알림이나 재시작을 따로 둘지 15단계에서 정한다
- [ ] luck 의 화면이 링크를 미리 받는 요청도 분당 60회에 들어간다. 12단계에서 목록 화면을 열어 429 가 나는지 본다
- [ ] Next 를 올릴 때 `cache-handler.mjs` 가 쓰는 Next 내부 파일이 그대로인지 본다. 태그를 비우고 다시 시작한 뒤 값을 확인하고, 기록에 `Failed to update prerender cache` 가 없는지 본다
- [ ] 로그인한 상태, MySQL 조회, AI 답변의 스트리밍은 이 이미지에서 보지 않았다
