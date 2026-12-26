# 보조 도구

앱에 들어가지 않는 스크립트다. 타입 검사, lint, 포맷의 대상이 아니다.

| 폴더                                       | 하는 일                                                                                                                                                                               | 쓰는 때                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [local-hub](./local-hub/README.md)         | hub, 옛 앱, 새 앱을 같은 자료로 띄우고 화면을 찍어 비교한다                                                                                                                           | 실제 hub 와 맞는지 볼 때                                       |
| [visual-qa](./visual-qa/README.md)         | 가짜 hub 로 calendar, storage 의 화면을 찍고 잰다. mail 은 [따로](./visual-qa/mail/README.md) 있다                                                                                    | 실패, 지연, 빈 자료처럼 실제 hub 로 만들기 어려운 상태를 볼 때 |
| [site-check](./site-check/README.md)       | 띄운 서버의 사이트별 응답과 화면, scan-cropper 의 오프라인을 검사한다                                                                                                                 | 주소, 머리글, layout 을 고치거나 Next 를 올린 뒤               |
| [deploy-check](./deploy-check/README.md) | 이미지 두 개를 차례로 띄워 배포하는 동안의 응답과 옛 화면의 정적 파일을 검사한다 | `Dockerfile`, `deploy/nginx`, 배포하는 순서를 바꾼 뒤 |
| [badge-compare](./badge-compare/README.md) | 배지 그림을 옛 앱과 비교한다                                                                                                                                                          | 배지를 그리는 방법을 바꾼 뒤                                   |
| [luck-compare](./luck-compare/README.md) | luck 의 공개 응답을 두 앱에서 비교한다 | luck 의 API, 그림, hub 를 읽는 코드를 고친 뒤 |
| `blog`                                     | [`crop-log-banner.ts`](./blog/crop-log-banner.ts) 가 로그 배너의 원본을 3072x256 으로 자른다. 레포 루트에서 `bun docs/utils/blog/crop-log-banner.ts` 로 실행한다. `sharp` 가 필요하다 | 배너 그림을 바꿀 때                                            |

브라우저를 쓰는 도구는 `docs/utils/local-hub` 에서 `bun install --no-save` 를 먼저 한다. site-check 는 그 폴더에서 따로 한다. 결과와 그림은 레포 밖의 임시 폴더에 쌓인다.
