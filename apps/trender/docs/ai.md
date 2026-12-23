# AI 레이어 (codex-oauth)

> 라이브 검증 완료(2026-06-23). `CODEX_AUTH`(.env) = codex auth.json 직렬화.
> 2026-07-05 부터 워크플로와 크론이 AI 를 부르지 않는다(`docs/PROCESS.md` 13절). 코드는 `lib/ai/` 에 남아 있다.

## CODEX_AUTH 구조

```
{ auth_mode, OPENAI_API_KEY(null), tokens: { id_token, access_token, refresh_token, account_id }, last_refresh }
```

ChatGPT OAuth 모드(OPENAI_API_KEY null) → ChatGPT backend Responses API 사용.

## 호출 (`lib/ai/codex.ts`)

- 엔드포인트: `POST https://chatgpt.com/backend-api/codex/responses`
- 헤더: `authorization: Bearer {access_token}`, `chatgpt-account-id: {account_id}`, `openai-beta: responses=experimental`, `originator: codex_cli_rs`, `session_id: uuid`, `accept: text/event-stream`
- 바디: `{ model, instructions, input:[{role,content:[{type:input_text|output_text,text}]}], reasoning:{effort}, stream:true, store:false }`. effort 기본은 `low`, 리포트는 `medium`.
- 응답: SSE. `response.output_text.delta` 누적, fallback `response.completed`.
- 모델: env `TRANSLATE_MODEL`(번역과 리포트), `KEYWORD_MODEL`(한국어 기사 키워드). 기본값은 둘 다 `gpt-5.4-mini` 다(`lib/env.ts`). 검증 시 `gpt-5.4-mini`→`gpt-5.4-mini-2026-03-17` 해석됨.

## 기능

- `extractAndTranslate(title, content)`(`lib/ai/enrich.ts`) → `{ keywords, titleKo, bodyKo }`. 일본어·영어 기사의 키워드와 번역을 한 번에 받는다. 본문은 마크업을 둔 채 16,000자에서 자른다.
- `extractKeywords(title, content)`(`lib/ai/keywords.ts`) → `string[]` (3~8개, JSON 배열 파싱, 191자 컷 = keyword 컬럼 길이). 한국어 기사에 쓰고, 본문은 `htmlToText` 후 8,000자에서 자른다.
- `generateReport(kind, vendor, lang)`(`lib/ai/report.ts`) → 기간 안의 기사 30개까지로 리포트를 만들어 저장한다. 기사가 없으면 `null`.
- 기사 하나를 처리하는 함수는 `enrichArticle`(`lib/crawl/pipeline.ts`)이다. 지금은 부르는 곳이 없다.

## 알려진 제약 / TODO

- **토큰 갱신**: 401 이면 `refreshAccessToken` 이 `refresh_token` 으로 다시 받는다. 새 refresh_token 을 저장하지 않아, 다른 곳에서 토큰을 회전시키면 env 의 값이 무효화된다. 2026-07-05 에 AI 를 끈 이유다.
- rate/비용: 기사 하나에 한 번 호출한다. 한도에 걸리면 `CODEX_LIMIT` 오류를 던지고 `isCodexLimit` 으로 구분한다.
