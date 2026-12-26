# luck 의 공개 응답을 두 앱에서 비교하기

고치기 전과 후의 앱에 같은 요청 143개를 보내 상태, 약속한 머리글, 본문을 견준다. `/api` 와 `/og` 는 글자와 바이트까지, 화면은 스크립트와 빌드 파일의 이름을 뺀 HTML 을 본다.

두 앱을 같은 자료로 띄우고 작업 폴더의 루트에서 실행한다. 자료가 다르면 `id` 부터 달라진다.

```sh
bun --no-env-file docs/utils/luck-compare/compare-answers.ts http://luck.localhost:<포트> http://luck.localhost:<다른 포트>
```

- 차이가 있으면 줄마다 적고 1 로 끝난다. 상태마다의 수도 함께 나온다. 두 앱이 똑같이 500 이어도 차이가 없으므로 이 수를 본다.
- 없는 회차를 물으므로 동행복권을 가짜 서버로 돌려 둔다. 앱은 `docs/utils/local-hub/outbound-guard.cjs` 를 `NODE_OPTIONS` 의 `--require` 로 넣고, hub 는 `UPSTREAM_ORIGIN` 을 준다.
- 합치기 전의 앱(`3ceb6e3`)과 견주면 [일부러 다르게 한 것](../../memory/sites/luck.md)이 모두 차이로 나온다.
