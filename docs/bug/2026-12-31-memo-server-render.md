# 메모 앱의 첫 화면을 서버가 그리지 못함

- 증상: 로그인한 사람이 `/app` 아래의 주소를 새로 열면 서버의 답이 500 이고, 브라우저가 처음부터 다시 그린 뒤에야 화면이 나온다.
- 원인: `page-drag-area.tsx` 의 `followCursor` 가 `activatorEvent instanceof MouseEvent` 를 먼저 물었다. dnd-kit 의 `DragOverlay` 는 끄는 것이 없어도 그릴 때마다 `modifiers` 를 부르고, 서버에는 `MouseEvent` 가 없다. 2026-12-30 의 끌어 옮기기부터다.
- 함께 생긴 일: 서비스 워커는 5xx 를 저장하지 않으므로, 연결 없이 여는 화면(`SHELL_CACHE`)이 그동안 새로 저장되지 않았다. 저장한 화면이 있는 기기는 500 대신 예전 화면을 받았다.
- 해결: 끄는 것이 있는지(`draggingNodeRect`)를 먼저 묻는다.
- 막는 것: `tests/widgets/memo/memo-server-render.test.tsx` 가 브라우저에만 있는 이름을 지우고(`withoutBrowser`) 주소 16개를 서버처럼 그린다. 다른 테스트는 happy-dom 위에서 돌아 이런 것을 알 수 없다.
