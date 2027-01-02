# 관측 클라이언트

`@b-tel/client` 의 묶음이다. 서버의 요청, 화면 그리기, hub 호출, 오류, 메모리를 OpenTelemetry 형식으로 보낸다. npm 에 없어 파일로 둔다. 의존성이 없고 `src/shared/server/telemetry.ts` 만 쓴다.

새로 받을 때는 이 파일을 바꾸고 `bun add ./vendor/b-tel/b-tel-client.tgz` 를 실행한다. `bun.lock` 의 해시가 함께 바뀐다.
