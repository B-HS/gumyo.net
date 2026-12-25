# hub 연동에서 정한 것

기록일: 2026-07-10. hub 와 이것을 쓰는 앱을 함께 갱신할 때 사용자가 정했다. blog, calendar, storage 에 따로 있던 같은 문서에서 지금도 유효한 것만 남겼다.

## 사용자 결정

- TypeScript 는 5.x 의 최신을 쓴다. 7 로 올리지 않는다. `@types/node` 는 실행 환경의 메이저 버전에 맞춘다.
- React Compiler 를 켠다.
- AI 기능은 제공자 여러 개를 지원한다. OpenAI 와 호환되는 서버, OpenAI, Anthropic, Ollama Cloud 다.
- AI 키는 hub 가 사용자마다 암호화해 보관하고, AI 호출도 hub 가 대신한다. 브라우저에 키를 보내지 않는다. 키를 등록하는 화면은 `gumyo.net/manage` 에 둔다.
- 운영에 조금이라도 지장이 있는 보안 문제는 심각하지 않아도 바로 고친다.
- 메이저 버전을 올리기 전에 공식 문서를 확인한다.
- 새 기능은 구현하기 전에 요약한 설계를 확인받는다.
- storage 의 zustand 는 유지한다. 전역 상태 라이브러리를 걷어내는 대상에 넣었다가 사용자가 유지로 정했다. storage 에만 해당한다.

## 예외

trip 의 AI 는 hub 를 거치지 않는다. 자체 로그인을 쓰는 사이트라 키를 자기 DB 에 암호화해 저장하고 직접 부른다. [trip 문서](../memory/sites/trip.md)

커밋 언어, push 시점, lint 의 범위는 뒤의 결정으로 바뀌어 옮기지 않았다. [앱 하나로 병합](./2026-12-25-single-app.md)과 [AGENTS.md](../../AGENTS.md) 를 따른다.
