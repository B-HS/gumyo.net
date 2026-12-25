# AI 공통화

기준일: 2026-12-25. calendar 와 trip 의 AI 대화 화면, hub AI 를 부르는 코드, 그 과정에서 함께 만드는 선택 상자와 키 처리를 정리한다. 파일 이름은 [구조 문서](../structure.md) 의 공통 파일 이름표를 따른다. 표에 없는 이름은 모두 사이트 폴더 안의 것이고 이 문서에서 정했다.

코드를 읽어 확인했다. 실행하지는 않았다.

## 전체 그림

- 화면 조각은 함께 쓴다. 대화 목록, 말풍선, 입력창, 선택 상자가 여기에 든다.
- 데이터는 합치지 않는다. calendar 는 hub AI 를 부르고 답변을 스트림으로 받으며 대화를 저장하지 않는다. trip 은 자기 DB 에 작업과 대화를 저장하고 화면이 주기적으로 조회한다.
- hub AI 를 부르는 코드는 calendar 와 관리 화면(gumyo)이 함께 쓴다.

| 만들 것 | 자리 | 만드는 단계 |
| --- | --- | --- |
| Enter 판정 | `src/shared/lib/keyboard.ts` | 4단계 |
| 선택 상자 | `src/shared/ui/option-select.tsx` | 5단계 |
| hub AI 데이터 | `src/entities/ai/` | 6단계 |
| 대화 화면 조각 | `src/features/ai-chat/` | 8단계 |
| trip 작업 실행과 조회 | `src/entities/trip/ai/` | 9단계 |
| AI 연결 상태 배지 | `src/features/gumyo/` | 13단계 |

체크박스는 두 가지다. "지킬 동작" 은 합치면서 사라지기 쉬운 지금의 동작이다. "바꿀 동작" 은 새 모양에서 함께 고쳐야 하는 것이다.

## 대화 목록과 말풍선

새 파일:

- `src/features/ai-chat/ai-chat-message-list.tsx`
- `src/features/ai-chat/ai-chat-message.tsx`

원본:

- `apps/calendar/features/ai-chat/ai-chat-message.tsx`
- `apps/calendar/features/ai-chat/ai-chat-panel.tsx` (스크롤 영역과 빈 화면)
- `apps/calendar/shared/constant/ai.ts` (마크다운 클래스와 이미지 정규식)
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` (메시지 목록)

모양:

```ts
type AiChatMessageItem = { id: string; role: 'user' | 'assistant'; content: string }
type AiChatMessageListProps = { messages: readonly AiChatMessageItem[]; isPending: boolean; labels: { pending: string; user: string; assistant: string; empty?: string }; className?: string }
type AiChatMessageProps = { message: AiChatMessageItem; roleLabel: string }
```

사이트마다 다른 것:

| 속성 | calendar | trip |
| --- | --- | --- |
| `isPending` | 첫 글자가 오기 전 | 작업이 `queued` 나 `running` |
| `labels.pending` | 생각하는 중… | `ai.queued`, `ai.running` |
| `labels.user`, `labels.assistant` | 상수로 새로 추가 | `ai.messageRoleUser`, `ai.messageRoleAssistant` |
| `labels.empty` | 지금 문구 | 넘기지 않음 |
| `className` | 남은 높이를 채움 | 최대 높이를 정함 |

만드는 방법:

- 말풍선은 Sharpening 의 `Bubble`, 답변은 `Markdown`, 빈 화면은 `Empty` 를 쓴다.
- 스크롤 영역은 직접 둔다. Sharpening 의 `MessageScroller` 는 스크롤 위치를 밖에서 다룰 수 없고 버튼 이름이 한국어로 고정돼 있다.
- `labels.empty` 가 없고 메시지도 대기도 없으면 아무것도 그리지 않는다. trip 의 지금 동작이다.
- 화면용 타입 `AiChatMessageItem` 과 hub 로 보내는 타입 `AiChatMessage` 를 나눈다. `id` 는 화면에서만 쓴다.
- 마크다운 클래스와 이미지 정규식은 `ai-chat-message.tsx` 위쪽의 상수로 둔다.

지킬 동작:

- [ ] 답변의 이미지 문법을 지우고 그린다. 한 번 지운 결과에 다시 생기는 중첩 문법도 지운다
- [ ] 사용자 메시지는 마크다운으로 해석하지 않고 줄바꿈까지 그대로 보인다
- [ ] 답변의 HTML 은 글자로만 나오고, 실행되는 주소의 링크는 링크가 되지 않는다
- [ ] 긴 단어와 주소는 말풍선 안에서 줄이 바뀌고, 표와 코드 블록은 말풍선 안에서 가로로 스크롤된다
- [ ] 답변 제목 옆의 링크 기호를 숨긴다. 이 링크의 이름은 한국어로 고정돼 있다
- [ ] trip 의 "나" 와 "AI" 표시가 세 언어로 남는다. 말풍선 앞에 `sr-only` 로 넣는다
- [ ] trip 의 "대기 중" 과 "처리 중" 이 대기 말풍선에 나온다
- [ ] 대기 말풍선의 `Spinner` 는 `aria-hidden` 이다. 기본 이름이 한국어다

바꿀 동작:

- [ ] 질문을 보낸 직후에는 맨 아래로 내려간다. 답변이 이어지는 동안에는 사용자가 맨 아래에 있을 때만 내려간다
- [ ] `key` 에 배열 순서 대신 `id` 를 쓴다
- [ ] calendar 는 빈 assistant 메시지를 만들지 않는다. 첫 글자가 오기 전에 중지해도 "생각하는 중" 이 남지 않고 다음 질문이 전송된다
- [ ] trip 의 변경 제안 답변은 JSON 원문 대신 안내 문구로 보인다. trip 화면이 메시지의 `jobId` 와 작업의 `kind` 를 보고 바꿔 넘긴다. 메시지 타입에 `jobId` 를 더하고 안내 문구를 세 언어에 추가한다

제약: `Markdown` 의 체크리스트는 "완료: ", "미완료: " 를 한국어로 읽는다. trip 의 일본어와 영어 화면에 남는다. Sharpening 에 문구 속성을 추가하기 전까지 제약으로 기록한다.

## AI 질문 입력창

새 파일: `src/features/ai-chat/ai-chat-input.tsx`

원본:

- `apps/calendar/features/ai-chat/ai-chat-input.tsx`
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` (입력칸과 버튼 두 개)

모양:

```ts
type AiChatInputAction = { label: string; icon?: ReactNode; onSubmit: (text: string) => void }
type AiChatInputProps = { value: string; onValueChange: (value: string) => void; label: string; isLabelVisible?: boolean; placeholder: string; maxLength?: number; canSubmitWithEnter: boolean; isDisabled?: boolean; isBusy?: boolean; actions: readonly [AiChatInputAction, ...AiChatInputAction[]]; cancel?: { label: string; onCancel: () => void } }
```

사이트마다 다른 것:

| 속성 | calendar | trip |
| --- | --- | --- |
| `actions` | 보내기 | 질문하기, 변경 제안 |
| `cancel` | 중지 | 없음 |
| `canSubmitWithEnter` | 참 | 거짓 |
| `isLabelVisible` | 거짓 | 참 |
| `maxLength` | 없음 | `AI_MAX_PROMPT_LENGTH` |
| `isBusy` | 답변을 받는 동안 | 작업 등록 요청 동안 |
| `isDisabled` | 고른 모델이 없음 | 고른 모델이 없음 |

만드는 방법:

- 값은 부모가 가진다. calendar 는 보낼 때 비우고 trip 은 등록에 성공한 뒤에 비운다.
- `onSubmit` 에는 앞뒤 공백을 뗀 글을 넘긴다. 빈 글이면 부르지 않는다.
- `isDisabled` 는 보내기만 막는다. 글은 계속 쓸 수 있다.
- `isBusy` 이고 `cancel` 이 있으면 보내기 대신 중지 버튼을 보인다. `cancel` 이 없으면 버튼만 끈다.
- Enter 는 첫 번째 `actions` 를 실행한다. 판정은 `src/shared/lib/keyboard.ts` 의 `isConfirmEnter` 와 Shift 확인으로 한다.
- 입력칸의 `id` 는 `useId` 로 만든다.
- 좁은 화면의 입력 글자 16px 는 `src/shared/styles/mobile-input.css` 가 맡는다. calendar 는 이 CSS 를 새로 받는다.

지킬 동작:

- [ ] calendar: Enter 로 보내고 Shift+Enter 로 줄을 바꾼다. 한글을 조합하는 중의 Enter 는 보내지 않는다
- [ ] calendar: 답변을 받는 중의 Enter 는 아무 일도 하지 않고 쓰던 글이 남는다
- [ ] calendar: 중지 버튼과 보내기 버튼은 서로 다른 `key` 를 가진다
- [ ] trip: Enter 는 줄을 바꾼다. 사용자 본인의 키로 요금이 나가고 휴대폰 키보드에는 Shift+Enter 가 없다. 전송으로 바꾸는 일은 사용자에게 확인받는다
- [ ] trip: 입력칸 위에 라벨이 보인다
- [ ] trip: 모델이 없으면 두 버튼이 꺼진다
- [ ] trip: 버튼 높이가 40px 이상이다. Sharpening `Button` 의 기본은 32px 이므로 공통 파일에서 `min-h-10` 을 준다. calendar 의 버튼도 40px 로 커진다
- [ ] trip: 등록에 실패하면 쓴 글이 남는다
- [ ] trip: 작업이 진행 중이거나 재시도를 기다리는 동안에도 다음 질문을 보낼 수 있다

바꿀 동작:

- [ ] calendar: 모델이 없을 때 보내기를 눌러 쓴 글이 지워지는 일이 없다
- [ ] trip: 최대 길이를 화면에 숫자로 적지 않는다

## 선택 상자

새 파일: `src/shared/ui/option-select.tsx`

정해진 값 가운데 하나를 고르는 상자다. AI 만 보고 만들지 않는다. Sharpening 의 `Select` 를 조립한 곳이 13개 파일에 22번 있고, 그 가운데 20번과 calendar 의 드롭다운 두 개를 이 파일로 바꾼다. 남는 두 곳은 "합치지 않는 것" 에 적었다.

원본:

| 파일 | 고르는 것 |
| --- | --- |
| `apps/calendar/features/ai-chat/ai-chat-provider-select.tsx` | 제공자 |
| `apps/calendar/features/ai-chat/ai-chat-model-select.tsx` | 모델 |
| `apps/trip/widgets/ai/ai-trip-assistant.tsx` | 제공자, 모델, 추론 강도 |
| `apps/trip/features/community/report-dialog.tsx` | 신고 이유 |
| `apps/trip/features/community/post-form.tsx` | 연결할 여행 |
| `apps/trip/features/trip-editor/kinds-form.tsx` | 대신 쓸 일정 종류 |
| `apps/iidx-rank/src/features/checker-filters/checker-filters.tsx` | 난이도, 버전, 등급 |
| `apps/iidx-rank/src/features/chart-details/chart-details.tsx` | 스코어 등급, 램프 |
| `apps/keyboard-studio/features/keyboard/key-appearance-fields.tsx` | 글자 크기 |
| `apps/keyboard-studio/features/keyboard/key-manufacturing-fields.tsx` | 부품 방향 |
| `apps/keyboard-studio/features/keyboard/key-legend-grid.tsx` | 칸별 글자 크기 |
| `apps/keyboard-studio/widgets/pcb-panel.tsx` | 스위치, 다이오드, 회전 |
| `apps/keyboard-studio/widgets/plate-panel.tsx` | 구멍과 스태빌라이저 모양 |
| `apps/keyboard-studio/widgets/studio-header.tsx` | 배열 견본 |

모양:

```ts
type OptionSelectOption<T extends string> = { value: T; label: string; isDisabled?: boolean }
type OptionSelectProps<T extends string> = { options: readonly OptionSelectOption<T>[]; value: T | ''; onValueChange: (value: T) => void; placeholder?: string; isDisabled?: boolean; align?: 'start' | 'end'; className?: string } & ({ id: string; label?: never } | { label: string; id?: never })
```

사이트마다 다른 것:

- 보이는 라벨이 있으면 `id` 로 잇고, 없으면 `label` 을 `aria-label` 로 쓴다. 둘 중 하나는 반드시 준다.
- 목록을 `{ value, label }` 로 바꾸는 일은 부르는 쪽이 한다. 모델의 값은 calendar 가 `modelId`, trip 이 `id` 다.
- 막대에 붙는 모양은 `className` 으로 준다. calendar 의 두 상자와 `studio-header.tsx` 가 여기에 든다.
- `align` 은 `studio-header.tsx` 만 `end` 를 쓴다.
- 제공자가 하나면 숨기기, 모델이 없으면 갱신 버튼만 보이기는 calendar 패널이 정한다.
- 추론 강도는 trip 만 쓴다. 상자를 하나 더 두는 것이고 공통 속성을 만들지 않는다.

만드는 방법:

- 고른 값은 `options` 에서 찾아 넘긴다. 부르는 쪽의 `as` 단언이 없어진다.
- 옵션의 값에 빈 문자열을 쓰지 않는다. 빈 문자열을 고르면 라벨 대신 placeholder 가 보인다. "사용 안 함" 은 `none` 같은 값을 쓰고 저장할 때 `null` 로 바꾼다.
- `value` 의 빈 문자열은 아직 고르지 않았다는 뜻으로만 쓴다. keyboard-studio 의 `mixed` 표시가 이 방식이다.

지킬 동작:

- [ ] 막대 모양에서도 키보드 초점이 보인다. `border-0` 을 주는 곳에는 `focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring` 을 함께 준다
- [ ] 긴 이름은 말줄임으로 자르고 영문 아래쪽 획이 잘리지 않는다. `[&>span]:truncate` 와 `[&>span]:leading-normal` 을 공통 파일에 둔다
- [ ] keyboard-studio 에서 여러 키의 값이 다르면 `mixed` 가 보인다
- [ ] `post-form.tsx` 와 `chart-details.tsx` 의 "없음" 선택이 `null` 로 저장된다
- [ ] 신고 이유를 고르면 오류 문구가 사라진다
- [ ] trip 의 상자 높이가 40px 다
- [ ] calendar 의 모델 목록이 길면 펼친 목록 안에서 스크롤된다

바꿀 동작:

- [ ] `plate-panel.tsx` 의 라벨이 상자와 이어지고 `key-legend-grid.tsx` 의 상자에 이름이 생긴다
- [ ] trip: 모델이 없으면 이미 있는 문구 `ai.emptyModels` 를 보인다
- [ ] trip: 강도를 지원하지 않는 모델로 바꾸면 고른 강도를 지운다
- [ ] trip: 모델 조회가 실패하면 이전 제공자의 모델이 목록에 남지 않는다
- [ ] trip: 키를 저장하지 않은 제공자는 `isDisabled` 로 보인다

## Enter 로 확정하는 키 처리

새 파일: `src/shared/lib/keyboard.ts`

원본:

- `apps/calendar/features/ai-chat/ai-chat-input.tsx`
- `apps/calendar/features/calendar/calendar-event-edit-popover.tsx`
- `apps/calendar/features/calendar/calendar-sidebar.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-link-popover.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-image-alt-form.tsx`
- `apps/blog/features/editor/editor-title-field.client.tsx`
- `apps/storage/features/storage/create-folder-dialog.tsx`
- `apps/storage/features/storage/rename-form.tsx`

모양:

```ts
isConfirmEnter(event: KeyboardEvent<HTMLElement>): boolean
```

- Enter 이고 한글이나 일본어를 조합하는 중이 아니면 참이다.
- Shift 확인과 `preventDefault` 는 부르는 쪽이 한다. 여덟 곳의 동작이 서로 다르다.
- storage 의 두 파일은 `src/features/name-dialog/name-dialog.tsx` 로 합쳐지므로 그 파일에서 부른다.

지킬 동작:

- [ ] blog 제목에서 Enter 를 누르면 본문으로 초점이 간다
- [ ] iidx-rank 의 링크와 이미지 설명 입력에서 Enter 를 눌러도 바깥 폼이 제출되지 않는다

바꿀 동작:

- [ ] storage 에서 한글이나 일본어 이름을 조합하는 중의 Enter 로 저장되지 않는다
- [ ] Safari 에서도 조합을 끝내는 Enter 가 확정으로 처리되지 않는지 확인했다

바꾸지 않는 곳: 값을 넣고 초점을 빼는 keyboard-studio 의 입력칸, resume 의 `editable-text.tsx`, 화살표 키까지 다루는 blog 의 `creatable-combobox.client.tsx` 는 하는 일이 다르다.

## hub AI 데이터

새 파일:

- `src/entities/ai/ai.type.ts`
- `src/entities/ai/ai.api.ts`
- `src/entities/ai/ai.query.ts`

원본:

- `apps/calendar/entities/ai/types.ts`
- `apps/calendar/entities/ai/api.ts`
- `apps/calendar/entities/ai/query.ts`
- `apps/calendar/shared/constant/ai.ts` (주소 부분)

쓰는 곳은 calendar 와 `gumyo.net` 의 관리 화면이다.

모양:

```ts
type AiChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }
type AiProvider = { id: number; provider: AiProviderName; authType: string; status: AiConnectionStatus; statusDetail: string | null; displayName: string; lastUsedAt: string | null; createdAt: string }
type AiModel = { modelId: string; displayName: string }
aiProvidersQueryOptions()
aiModelsQueryOptions(provider?: string)
useRefreshAiModels(): UseMutationResult<void, Error, string>
streamAiChat(params: { provider: string; modelId: string; messages: AiChatMessage[]; featureKey?: string }, options: { signal: AbortSignal; onDelta: (text: string) => void }): Promise<void>
useAiChatStream(): { send: (params: Parameters<typeof streamAiChat>[0] & { onDelta: (text: string) => void }) => Promise<void>; cancel: () => void; isStreaming: boolean }
```

사이트마다 다른 것:

- `featureKey` 와 보내는 메시지는 부르는 쪽이 만든다. calendar 는 `calendar` 를 넘긴다.
- 관리 화면은 같은 제공자 조회에 등록, 이름 변경, 삭제를 더 쓴다. 그 화면을 만들 때 같은 파일에 더한다.

만드는 방법:

- 응답 타입은 Zod 스키마에서 `z.infer` 로 만든다. 제공자 이름과 상태의 목록도 여기에만 둔다.
- 주소는 `src/shared/api/hub-url.ts`, 조회는 `src/shared/api/client-fetch.ts` 를 쓴다. 직접 만든 오류 함수는 `src/shared/api/api-error.ts` 의 `ApiError` 로 바꾼다.
- 스트림의 해석은 쓰는 곳이 하나라 `ai.api.ts` 에 둔다.
- 조회 키는 `src/shared/query/query-key.ts` 의 `AI` 에 둔다. trip 의 키와 겹치지 않는다.
- hub 는 버퍼를 끄는 응답 머리글을 보낸다. 앞에 두는 nginx 와 로컬 중계가 압축이나 버퍼로 답변을 모으지 않는지 확인한다.

지킬 동작:

- [x] 두 조회는 실패해도 다시 시도하지 않는다. `retry: false` 를 `queryOptions` 에 옮긴다. 기본값은 1회 재시도다
- [x] 제공자가 정해지기 전에는 모델을 조회하지 않는다(`skipToken`)
- [x] 모델을 갱신하면 그 제공자의 목록을 다시 받고, 실패하면 toast 로 알린다
- [x] 계약에 없는 제공자나 상태가 오면 예외가 된다
- [x] 요청에 세션 쿠키가 함께 간다
- [x] 스트림을 열기 전의 오류와 스트림 도중의 `error` 이벤트 모두 서버의 오류 코드와 문구로 알린다
- [x] 사용자가 중지한 것은 오류로 알리지 않는다. 공통 fetch 가 중단을 다른 오류로 바꾸지 않아야 한다

바꿀 동작:

- [x] `done` 이벤트 없이 연결이 끊기면 오류로 처리한다. 잘린 답변이 완성된 것처럼 보이지 않는다
- [x] 이전 요청이 끝나도 새 요청이 진행 중이면 `isStreaming` 이 참이다
- [x] 화면을 떠나면 스트림을 끊는다
- [x] 조회가 실패하면 고정 문구 대신 서버의 오류 코드로 문구를 고른다
- [x] `api.test.ts` 의 오류 코드와 `types.test.ts` 의 "봉투 없이 배열로 와도 파싱한다" 를 새 규칙에 맞게 고친다

## AI 연결 상태 배지

새 파일: `src/features/gumyo/ai-connection/ai-connection-status-badge.tsx`

admin 과 manage 는 같은 사이트이므로 사이트 폴더에 둔다.

원본(hub 저장소 기준):

- `src/pages/manage/ai.rs`
- `src/pages/manage/overview.rs`
- `src/pages/admin/ai.rs`

모양:

```ts
type AiConnectionStatusBadgeProps = { status: AiConnectionStatus | null }
```

- `null` 은 아직 연결하지 않은 제공자다.
- 쓰는 화면은 manage 의 개요와 연결, admin 의 제공자다. admin 에는 세션과 프롬프트 화면도 필요하다.
- admin 의 목록, 상태 변경, 삭제는 다른 사용자의 연결을 다룬다. 본인의 연결만 다루는 지금의 JSON API 로는 만들 수 없으므로 hub 에 관리자 권한을 확인하는 API 를 만든다. `docs/PROCESS.md` 의 C6 에 넣는다.

지킬 동작:

- [ ] 상태 세 가지와 연결하지 않은 상태가 색과 글자로 구분된다
- [ ] 연결 화면에 인증 방식, 상태 설명, 이름, 마지막 사용 시각, 만든 시각이 나온다
- [ ] 이미 연결한 제공자를 다시 등록하면 자격 증명이 바뀌고, 삭제하기 전에 확인을 받는다
- [ ] codex 는 토큰 여러 칸, anthropic 과 ollama 는 API 키 한 칸을 받는다
- [ ] hub 에 AI 기능이 구성되지 않았으면 안내를 보인다
- [ ] admin 목록에서 사용자, 제공자, 상태로 거를 수 있다

## trip 의 AI 작업 실행

새 파일:

- `src/entities/trip/ai/ai-job.runner.ts`
- `src/app/sites/trip/api/cron/ai-dispatch/route.ts`

원본:

- `apps/trip/shared/lib/ai-queue.ts`
- `apps/trip/app/api/queues/ai-job/route.ts` (옮기지 않고 삭제)
- `apps/trip/app/api/cron/ai-dispatch/route.ts`
- `apps/trip/entities/ai/ai.repository.ts` (`processAiJob` 부분)

모양:

```ts
runTripAiJob(jobId: string): Promise<'done' | 'busy' | 'failed'>
runPendingTripAiJobs(limit?: number): Promise<{ attempted: number; completed: number }>
```

지금은 대기열 행 잡기, Vercel Queue 로 보내기, 되돌아온 요청에서 실행하기의 세 단계다. 보내기와 되돌아오기를 없애고 한 함수가 잡기, 실행, 완료 기록을 한다. 쓰는 사이트가 trip 하나이므로 사이트 폴더에 둔다.

만드는 방법:

- 작업을 등록하면 바로 응답하고, 실행은 Next 의 `after` 로 이어서 한다. Next 문서에 `next start` 로 직접 실행할 때도 지원한다고 적혀 있다.
- 실행 결과가 `done` 일 때만 `trip_ai_dispatch` 를 `sent` 로 바꾼다. 다른 실행이 잡고 있으면 `busy` 이고 대기열에 남긴다.
- 대기열의 임대 시간을 2분에서 10분으로 늘려 작업의 임대 시간과 맞춘다. 제공자 호출의 시간 제한은 임대 시간보다 짧게 둔다. 지금의 실행 상한은 300초다. `generateText` 의 `abortSignal` 로 끊는다.
- 시도 횟수는 `trip_ai_dispatch.attempts` 로 센다. `trip_ai_job` 에도 같은 이름의 컬럼이 있으므로 섞지 않는다.
- cron 은 1분마다 부른다. 재시도는 cron 이 부를 때만 일어나므로 지금의 5분 주기로는 60초 뒤 재시도가 되지 않는다. 같은 주소의 정리 작업 두 개도 매분 실행된다. 조건에 맞는 행이 없으면 하는 일이 없으므로 주소를 나누지 않는다.
- 서버 한 대에서 실행하므로 동시에 실행하는 수에 상한을 둔다. 처음 값은 2 이고 상수로 둔다. 15단계의 부하 시험에서 메모리를 재고 고친다. 상한을 넘으면 대기열에 두고 cron 이 이어서 한다.
- `VERCEL_QUEUE_REGION`, `VERCEL_QUEUE_TOKEN`, `VERCEL_QUEUE_URL`, `VERCEL_ENV`, `@vercel/queue`, `apps/trip/vercel.json` 의 설정은 옮기지 않는다.
- 테이블 이름과 컬럼은 바꾸지 않는다.

지킬 동작:

- [ ] 작업과 대기열 행을 한 트랜잭션에서 저장한다. 첫 실행이 실패해도 작업이 남는다
- [ ] 실패하면 60초 뒤 다시 실행하고 네 번째 실패에서 그만둔다
- [ ] 임대를 잃은 실행은 답변, 사용량, 제안을 저장하지 않는다. 같은 작업의 결과는 한 번만 저장된다
- [ ] 제공자 호출은 SDK 안에서 다시 시도하지 않는다(`maxRetries: 0`)
- [ ] cron 주소는 비밀 값을 확인하고, 만료된 API 기록 정리와 버려진 업로드 삭제를 계속한다
- [ ] 브라우저를 닫아도 작업이 끝난다

바꿀 동작:

- [ ] 재시도가 남아 있으면 작업을 `failed` 가 아니라 `queued` 로 되돌린다. 화면이 조회를 멈추지 않는다
- [ ] 작업을 건너뛴 실행이 대기열을 완료로 바꾸지 않는다. `running` 으로 영원히 남는 작업이 없다
- [ ] 임대가 끝났고 시도 상한에 닿은 작업은 cron 이 `failed` 로 바꾼다
- [ ] 밀린 작업을 찾는 조건에 시도 상한을 넣는다. 지금 조건은 다음 시각이 빈 `failed` 행을 바로 실행할 것으로 본다
- [ ] cron 주소는 실행이 끝나기를 기다리지 않고 응답한다
- [ ] 작업은 `user_message_id` 가 가리키는 질문에 답하고, 대화도 그 질문까지만 넘긴다. 지금은 실행하는 시점의 마지막 질문에 답하므로 대화를 이어 쓰면 뒤에 보낸 질문과 섞인다
- [ ] 실행 도중 프로세스를 끊으면 임대가 끝난 뒤 다시 실행된다
- [ ] 도메인을 옮길 때 Vercel Queue 에 남은 작업을 확인한다. 대기열은 `sent` 인데 작업이 끝나지 않은 행은 새 서버가 찾지 못한다. 운영 DB 를 고치는 일은 사용자 확인을 받는다

## trip 의 AI 조회

새 파일:

- `src/entities/trip/ai/ai.query.ts`
- `src/app/sites/trip/api/ai/conversations/[conversationId]/route.ts`
- `src/app/sites/trip/api/ai/models/route.ts`

원본:

- `apps/trip/app/api/ai/conversations/[conversationId]/route.ts`
- `apps/trip/app/api/ai/models/route.ts`
- `apps/trip/app/api/ai/jobs/[jobId]/route.ts` (옮기지 않고 삭제)
- `apps/trip/widgets/ai/ai-trip-assistant.tsx` (effect 안의 fetch 두 개)

모양:

```ts
tripAiConversationQueryOptions(conversationId: string | null)
tripAiModelsQueryOptions(provider: AiProvider)
```

만드는 방법:

- 대화 조회 하나가 메시지, 작업, 제안을 모두 돌려준다. 작업 조회와 `getAiJob` 은 지운다.
- 세 route 에 되풀이된 세션 확인과 오류 변환은 `src/shared/server/with-session.ts` 와 `src/shared/server/route-handler.ts` 로 바꾼다.
- 화면은 `src/shared/api/client-fetch.ts` 에 응답 스키마를 넘긴다. 시각은 문자열로 온다.
- 조회 키는 `src/shared/trip/query/query-key.ts` 에 둔다.
- hub AI 의 `aiModelsQueryOptions` 와 이름이 겹치지 않게 `trip` 을 붙인다. 함수와 조회 키에만 붙이고 타입 이름에는 붙이지 않는다.

지킬 동작:

- [ ] 본인의 대화만 조회된다. 남의 대화 번호는 없는 것으로 답한다
- [ ] 작업이 `queued` 나 `running` 이면 3초마다 다시 조회하고, 끝나면 멈춘다
- [ ] 탭이 가려져 있어도 조회가 이어진다(`refetchIntervalInBackground`)
- [ ] 오류 문구가 번역돼 나온다. `error.aiKeyRequired` 같은 키가 그대로 보이지 않는다
- [ ] 모델 조회는 제공자 이름을 검증하고 `refresh=1` 을 받는다
- [ ] `next/navigation` 의 이동과 404 가 오류 응답으로 바뀌지 않는다

바꿀 동작:

- [ ] 첫 질문 전에는 대화를 조회하지 않는다(`skipToken`)
- [ ] 두 번째 질문부터 `conversationId` 를 보내 같은 대화가 이어진다. 먼저 아래 "trip 의 AI 데이터" 의 모델 저장을 고친다
- [ ] 대화가 길어져도 3초마다 전체를 다시 받지 않게 길이를 제한하거나 진행 중에는 가벼운 응답을 준다

## Sharpening 을 바로 쓰는 것

`apps/calendar/features/ai-chat/ai-chat-toggle.tsx` 는 옮기지 않는다. 쓰는 곳이 calendar 화면 한 군데다. `src/widgets/calendar` 의 calendar 화면에서 Sharpening 의 `Toggle` 을 바로 쓴다.

```tsx
<Toggle size='bar' pressed={isAiOpen} onPressedChange={setIsAiOpen} aria-label={AI_LABEL.title} className='w-10 border-s border-border px-0 text-foreground'>
```

지킬 동작:

- [ ] `text-foreground` 를 남긴다. 빼면 아이콘이 흐려진다
- [ ] 아이콘은 `aria-hidden` 이다
- [ ] 사용할 수 있는 제공자가 없으면 버튼이 보이지 않는다

## calendar 의 문맥과 패널

사이트 폴더로 옮긴다.

| 원본 | 새 파일 |
| --- | --- |
| `apps/calendar/entities/ai/context.ts` | `src/entities/calendar/ai-context.ts` |
| `apps/calendar/features/ai-chat/ai-chat-panel.tsx` | `src/features/calendar/ai-chat-panel/ai-chat-panel.tsx` |
| `apps/calendar/widgets/ai-chat/ai-chat-widget.tsx` | `src/widgets/calendar/ai-chat/ai-chat-widget.tsx` |
| `apps/calendar/widgets/ai-chat/ai-chat-sheet.tsx` | `src/widgets/calendar/ai-chat/ai-chat-sheet.tsx` |

모양:

```ts
buildCalendarContextText(events: CalendarEvent[], groups: CalendarGroup[], today: string): string
type CalendarAiMessage = { id: string; role: 'user' | 'assistant'; content: string }
buildCalendarAiMessages(input: { contextText: string; history: readonly CalendarAiMessage[] }): AiChatMessage[]
appendAssistantDelta(messages: readonly CalendarAiMessage[], delta: string, newMessageId: string): CalendarAiMessage[]
```

- `CalendarAiMessage` 는 대화 목록의 `AiChatMessageItem` 과 모양이 같다. entities 가 features 의 타입을 가져올 수 없어 따로 적는다. 모양이 같으므로 그대로 넘길 수 있다.
- `apps/calendar/shared/constant/ai.ts` 는 나눈다. 프롬프트와 조회 범위는 `ai-context.ts`, 패널 폭과 문구는 `src/features/calendar/ai-chat-panel/ai-chat-panel.constant.ts` 로 간다. 패널이 문구를 쓰므로 widgets 에 두지 않는다.
- `dropTrailingEmptyAssistant` 는 지운다. `isPending` 이 대신한다.
- 폭 제한은 `src/shared/lib/math.ts` 의 `clamp`, 닫기 칸은 `src/shared/ui/close-bar-button.tsx` 를 쓴다.
- 아이콘은 `lucide-react` 로 바꾼다.
- 크기 조절 막대는 직접 만든 것을 유지한다. Sharpening 의 `ResizableSplit` 은 비율로만 나누고 폭을 px 로 정할 수 없다.

지킬 동작:

- [ ] 사용할 수 있는 제공자만 목록에 나온다. 고른 제공자나 모델이 없어지면 첫 번째 것을 쓴다
- [ ] 제공자를 바꾸면 모델 선택이 초기화된다
- [ ] 모델이 있으면 아이콘 갱신 버튼, 없으면 글자 갱신 버튼이 보이고 갱신 중에는 꺼진다
- [ ] 1280px 이상에서는 본문 옆 패널, 그보다 좁으면 시트다. 패널 폭은 320~640px 다
- [ ] 첫 메시지는 지침, 두 번째는 일정, 그 뒤가 대화다

바꿀 동작:

- [ ] 대화와 스트림 상태를 calendar 화면으로 올린다. 패널을 닫았다 열거나 화면 폭이 1280px 을 넘나들어도 대화가 남는다
- [ ] 일정 조회를 366일 이하로 나눈다. 지금 범위는 25개월이라 hub 의 상한을 넘는다. 일정을 받지 못하면 일정 없이 답하지 않고 실패를 알린다
- [ ] 보내는 메시지는 100개 이하다. 지침과 일정이 2개를 쓰므로 오래된 대화부터 빼서 98개로 맞춘다. 메시지 하나는 10만 자까지다
- [ ] hub 로 보낼 때 `id` 와 빈 메시지를 뺀다
- [ ] 크기 조절 막대를 키보드로 움직일 수 있고 지금 폭을 `aria-valuenow` 로 알린다

## trip 의 AI 데이터

사이트 폴더로 옮기면서 501줄인 `ai.repository.ts` 를 역할로 나눈다.

| 원본 | 새 파일 |
| --- | --- |
| `apps/trip/entities/ai/ai.repository.ts` 의 키와 모델 | `src/entities/trip/ai/ai-key.repository.ts` |
| 같은 파일의 대화와 사용량 | `src/entities/trip/ai/ai-conversation.repository.ts` |
| 같은 파일의 제안 | `src/entities/trip/ai/ai-proposal.repository.ts` |
| `apps/trip/entities/ai/ai.action.ts` | `src/entities/trip/ai/ai.action.ts` |
| `apps/trip/entities/ai/ai.provider.ts` | `src/entities/trip/ai/ai.provider.ts` |
| `apps/trip/entities/ai/ai.types.ts` | `src/entities/trip/ai/ai.type.ts` |
| `apps/trip/entities/ai/ai.validate.ts` | `src/entities/trip/ai/ai.validate.ts` |
| `apps/trip/shared/constant/ai.ts` | `src/shared/trip/constants/ai.ts` |
| `apps/trip/shared/db/schema/ai.ts` | `src/shared/trip/server/db/schema/ai.ts` |
| `apps/trip/shared/lib/crypto.ts` | `src/shared/trip/server/crypto.ts` |
| `apps/trip/shared/lib/ai-capabilities.ts` | `src/shared/trip/server/ai-capabilities.ts` |

모양:

```ts
createTripAiJob(userId: string, input: z.infer<typeof aiJobInputSchema>): Promise<{ jobId: string; conversationId: string; messageId: string }>
```

지킬 동작:

- [ ] 저장된 키를 새 서버에서 풀 수 있다. 암호화 키의 환경변수는 이름에 접두사만 붙이고 값은 그대로 옮긴다
- [ ] 키의 원문은 응답과 로그에 남지 않는다. 화면에는 끝 네 자리만 보인다
- [ ] 작업을 등록할 때마다 서버가 모델과 추론 강도를 다시 확인한다
- [ ] 모델 목록은 사용자와 제공자별로 10분 동안 기억하고, 키를 바꾸거나 지우면 비운다
- [ ] 제안을 적용할 때 그 사이 여행이 바뀌었으면 거절한다. 저장이 실패하면 제안이 승인 상태로 돌아간다

바꿀 동작:

- [ ] 대화를 이어 쓸 때 새로 고른 제공자, 모델, 강도를 대화에 저장한다. 지금은 첫 질문의 값으로 계속 답한다
- [ ] 제안을 적용하면 공개 공유 화면의 캐시도 비운다. `apps/trip/entities/trip/trip.action.ts` 안의 `expireTrip` 을 `src/entities/trip/trip/expire-trip.server.ts` 로 빼서 함께 쓴다
- [ ] 키를 저장하거나 지운 뒤의 재검증은 `src/shared/server/revalidate-site-path.ts` 로 한다
- [ ] 시험용 제공자를 켜는 `AI_PROVIDER_MOCK` 을 환경변수 스키마에 넣고, 운영에서는 켜지지 않게 한다
- [ ] Anthropic 모델 목록을 끝까지 읽고 응답의 표시 이름을 쓴다
- [ ] 출력 상한 4096 을 상수로 빼고 `as never` 를 없앤다

지울 것: `getAiJob`, `getAiModelsAction`, `isAiProvider`, `isEncryptionConfigured`. 쓰는 곳이 없거나 위에서 없어진다. 월 사용량(`getAiUsageAction`, `getAiUsageSummary`)은 설정 화면에 보이기로 했지만 화면이 없다. 추천은 ADR-0029 대로 설정 화면에 만드는 것이다. 범위는 구조 문서의 "먼저 정할 것" 을 따른다. 합계는 1일 0시부터 센다. 지금은 1일의 현재 시각부터 센다.

## trip 의 AI 도우미와 변경 제안

사이트 폴더로 옮긴다. 한 컴포넌트에 있던 선택, 입력, 메시지는 공통 조각으로, 조회는 `ai.query.ts` 로 간다.

| 원본 | 새 파일 |
| --- | --- |
| `apps/trip/widgets/ai/ai-trip-assistant.tsx` | `src/widgets/trip/ai-assistant/ai-assistant.tsx` |
| 같은 파일의 제안 | `src/features/trip/ai-proposal-review/ai-proposal-review.tsx` |
| `apps/trip/widgets/trip-viewer/ai-entrypoint.ts` | `src/widgets/trip/trip-viewer/ai-entrypoint.ts` |

모양:

```ts
type AiAssistantProps = { tripId: string; canEdit: boolean; configuredProviders: readonly AiProvider[] }
type AiProposalReviewProps = { proposal: AiProposal; canEdit: boolean; isPending: boolean; onDecide: (decision: 'approve' | 'reject') => void; onApply: () => void }
```

지킬 동작:

- [ ] 공개 여행 화면과 AI 를 쓸 수 없는 서버에서는 도우미가 나오지 않는다
- [ ] 제안 목록은 `ul` 과 `li` 이고 긴 제목도 전체가 보인다. Sharpening 의 `Item` 은 한 줄로 자르므로 쓰지 않는다
- [ ] 승인한 뒤에만 적용할 수 있고, 이미 결정한 제안의 버튼은 꺼진다
- [ ] 작업이 실패하면 `Alert` 로 알린다
- [ ] 보기 권한만 있는 사용자도 질문할 수 있다

바꿀 동작:

- [ ] 편집 권한이 없으면 승인, 거절, 적용 버튼을 보이지 않는다. 권한 확인은 서버에서도 한다
- [ ] 제안을 적용하면 여행 상세와 목록을 다시 받아 바뀐 일정이 바로 보인다
- [ ] 여행 페이지가 서버에서 저장된 키의 제공자 목록을 읽어 넘긴다. 키의 원문이나 끝자리는 넘기지 않는다
- [ ] 처음 고르는 제공자는 키를 저장한 첫 번째 것이다. 저장한 키가 없으면 지금처럼 키가 필요하다는 문구를 보인다
- [ ] `trackEvent` 호출을 지운다

## trip 의 AI 키 설정

사이트 폴더로 옮긴다.

| 원본 | 새 파일 |
| --- | --- |
| `apps/trip/app/[locale]/(shell)/settings/ai/page.tsx` | `src/app/sites/trip/[locale]/(shell)/settings/ai/page.tsx` |
| `apps/trip/widgets/ai/ai-settings-widget.tsx` | `src/widgets/trip/ai-settings/ai-settings-widget.tsx` |
| 같은 파일의 입력줄 | `src/features/trip/ai-key-field/ai-key-field.tsx` |

모양:

```ts
type AiKeyFieldProps = { label: string; hint: string | null; isPending: boolean; onSave: (secret: string) => Promise<boolean>; onDelete: () => void }
```

지킬 동작:

- [ ] 저장에 실패하면 입력한 키가 남고 성공했을 때만 비운다. `onSave` 가 성공 여부를 돌려준다
- [ ] 저장된 키는 다시 보여 주지 않고 교체와 삭제만 할 수 있다
- [ ] AI 를 쓸 수 없는 서버에서는 페이지가 404 이고 메뉴에도 나오지 않는다

바꿀 동작:

- [ ] 입력줄마다 상태를 둔다. 다른 제공자의 칸을 눌러도 입력하던 키가 옮겨 가지 않는다
- [ ] 끝 네 자리는 서버가 저장한 값에서 계산해 돌려준다
- [ ] 최소 길이는 앞뒤 공백을 뗀 글로 비교하고, 검증 스키마와 같은 상수를 쓴다
- [ ] 항상 참인 `isConfigured` 와 세 언어의 `ai.encryptionUnavailable` 을 지운다

## 테스트

| 원본 | 새 자리 |
| --- | --- |
| `apps/calendar/tests/entities/ai/api.test.ts` | `tests/entities/ai/` |
| `apps/calendar/tests/entities/ai/types.test.ts` | `tests/entities/ai/` |
| `apps/calendar/tests/entities/ai/context.test.ts` | `tests/entities/calendar/` |
| `apps/calendar/tests/features/ai-chat/ai-chat-message.test.tsx` | `tests/features/ai-chat/` |
| `apps/calendar/tests/features/ai-chat/ai-chat-panel.test.tsx` | `tests/features/calendar/` |
| `apps/trip/tests/entities/ai/ai.validate.test.ts` | `tests/entities/trip/ai/` |
| `apps/trip/tests/shared/ai-capabilities.test.ts` | `tests/shared/trip/` |
| `apps/trip/tests/widgets/trip-viewer/trip-viewer-ai-entrypoint.test.ts` | `tests/widgets/trip/trip-viewer/` |

- `ai-chat-message.test.tsx` 의 "빈 답변은 생각 중 표시를 그린다" 는 목록의 `isPending` 시험으로 바꾼다. 사용자 메시지의 글자를 통째로 비교하는 시험은 `sr-only` 이름이 더해지므로 말풍선 안쪽만 비교한다.
- `context.test.ts` 의 `dropTrailingEmptyAssistant` 시험은 함수와 함께 지운다.
- 새로 쓸 시험: `isConfirmEnter`, `done` 없이 끊긴 스트림, 메시지 100개 제한, `runTripAiJob` 의 `busy` 와 시도 상한, 이어 쓴 대화에서 질문마다 맞는 답.

## 합치지 않는 것

- calendar 와 trip 의 AI 데이터: 스트림과 저장된 작업은 취소, 저장, 조회 방법이 모두 달라 하나로 묶으면 분기만 남는다.
- trip AI 를 hub AI 로 옮기는 일: 로그인과 저장된 키까지 바뀌는 정책 결정이다.
- 두 사이트의 일정 문맥과 프롬프트: calendar 는 브라우저에서 한국어 글로, trip 은 서버에서 영어 지시문과 JSON 으로 만든다.
- calendar 의 패널과 시트: 쓰는 곳이 calendar 하나이고 trip 은 여행 화면 아래의 구역이다.
- trip 의 변경 제안: 일정을 바꾸는 제안은 여행에만 있다.
- trip 의 키 설정과 관리 화면의 AI 연결: 저장하는 곳과 입력 항목이 다르다. 관리 화면의 시안이 승인되고 입력줄이 같은 모양이면 그때 올린다.
- trip 의 `crypto.ts` 와 `ai-capabilities.ts`: 쓰는 곳이 trip 하나다.
- trip 의 `ai.provider.ts` 와 trender 의 `codex.ts`: 인증, 요청, 결과의 모양이 모두 다르다.
- trender 의 AI 코드(`apps/trender/lib/ai/codex.ts`, `enrich.ts`, `keywords.ts`, `report.ts`, `apps/trender/lib/crawl/pipeline.ts`, `apps/trender/workflows/report.ts`, `apps/trender/app/api/cron/report/[kind]/route.ts`): 단일 앱으로 옮기지 않는다. 키워드와 리포트를 다시 켤지 사용자가 정한 뒤 지우거나 외부 수집기로 옮긴다. 수집기가 맡으면 webhook 본문과 hub 스키마에 번역과 키워드 항목을 더한다.
- blog 의 `apps/blog/features/site-settings/site-link-icon-select.client.tsx` 와 `kinds-form.tsx` 의 색 선택: 항목에 아이콘과 색이 들어가 Sharpening 의 `Select` 를 직접 쓴다.
- 드롭다운 메뉴 안에서 하나를 고르는 것: `src/shared/ui/radio-menu-group.tsx` 가 맡는다. calendar 의 AI 선택 두 개는 `option-select.tsx` 로 바꾸므로 그쪽에서 뺀다.
