# 부하가 큰 CI 에서 화면을 기다리는 테스트가 가끔 실패

- 증상: `memo-presence.test.tsx` 의 첫 테스트가 CI 에서만 `Unable to find role="textbox" and name "메모 본문"` 으로 실패했다. 혼자 돌리면 통과한다.
- 원인: 본문 편집기는 따로 받는 묶음이라 파일의 첫 테스트가 그 모듈을 처음 읽는다. `bun test --parallel` 로 모든 코어가 바쁘면 읽는 데 1초를 넘기고, Testing Library 의 `findBy` · `waitFor` 는 기본 1초까지만 기다린다.
- 해결: `tests/setup.ts` 에서 `asyncUtilTimeout` 을 10초로 두었다. 조건이 맞으면 바로 끝나므로 통과하는 테스트의 시간은 그대로다.
