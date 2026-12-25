# trip 인증 메일 Worker

trip 앱이 가입 확인 메일을 보낼 때 부르는 Cloudflare Worker 다. 앱과 따로 배포한다. 비밀 값이 맞는 JSON `POST` 만 받고, 보내는 주소가 `EMAIL_FROM` 과 같을 때만 `SEND_EMAIL` 바인딩으로 보낸다.

## 설정

| Worker                         | 앱의 환경변수             | 값                   |
| ------------------------------ | ------------------------- | -------------------- |
| 배포한 주소                    | `TRIP_EMAIL_WORKER_URL`   | Worker 의 https 주소 |
| `SEND_SECRET` (secret)         | `TRIP_EMAIL_WORKER_TOKEN` | 같은 비밀 값         |
| `EMAIL_FROM` (`wrangler.toml`) | `TRIP_EMAIL_FROM`         | 같은 보내는 주소     |

- 보내는 도메인을 Cloudflare Email Service 에 먼저 등록한다. 가입한 사람의 주소로 보내려면 임의의 주소로 보낼 수 있는 요금제가 필요하다.
- `send_email` 바인딩에 `destination_address` 를 넣지 않는다. 넣으면 그 주소로만 보낼 수 있다.
- `SEND_SECRET` 이 비어 있으면 모든 요청을 401 로 거절한다.

## 응답

| 상태 | 뜻                                                       |
| ---- | -------------------------------------------------------- |
| 200  | 보냈다                                                   |
| 400  | JSON 이 아니거나 칸, 주소, 제목이 잘못됐다               |
| 401  | 비밀 값이 다르다                                         |
| 405  | `POST` 가 아니다                                         |
| 502  | Cloudflare 가 보내지 못했다. 로그에는 오류 코드만 남는다 |

## 시험과 배포

앱의 타입 검사, lint, 시험은 이 폴더를 보지 않는다. 이 폴더에서 따로 돌린다.

```sh
bun test
bunx wrangler secret put SEND_SECRET
bunx wrangler deploy
```
