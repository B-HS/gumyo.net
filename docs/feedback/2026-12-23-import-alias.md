# 새 코드에 상대 경로 import 를 썼다

- 무엇을 지적받았나: luck 화면을 새로 만들면서 `../lib/utils`, `./number-marker` 처럼 상대 경로로 가져왔다. 모노레포에서도 alias 를 제대로 쓰도록 요청받았다.
- 왜 틀렸나: 컨벤션(`common.md` 8절)은 상대 경로보다 alias 를 우선한다. luck 에 alias 설정이 없다는 이유로 기존 코드의 방식을 따랐는데, 컨벤션이 기존 코드 패턴보다 우선한다.
- 어떻게 고쳤나: luck 에 alias 를 추가하고 모든 앱의 상대 경로를 alias 로 바꿨다. workspace 경계 규칙을 `AGENTS.md` 에 적고 `bun run check:imports` 로 검사한다.
- 언제 적용하나: 파일을 새로 만들거나 옮길 때, 앱 사이에서 코드를 나눌 때.
