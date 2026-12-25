# 폼을 만들 때 주의할 점

## 대상 파일

- `useForm` 을 쓰는 `src/features`, `src/widgets` 의 폼
- `src/shared/ui/form-field.tsx`, `dialog-form.tsx`, `unsaved-changes-guard.tsx`, `prevent-composing-enter.ts`
- `src/features/sortable-rows/`, `src/features/trip/sortable-rows/`, `src/features/rirekisyo/document-form/`
- `src/shared/styles/mobile-input.css`

## 리포트

폼은 react-hook-form 과 Zod 로 만든다. React Compiler 와 부딪히는 곳이 있어 규칙이 필요하다. 개발 서버에서는 드러나지 않고 저장이 틀어지는 문제다.

## register() 와 React Compiler

**증상**: 한 번 저장한 뒤 고쳐서 다시 저장하면 화면에는 새 값이 보이는데 서버로는 이전 값이 간다. 비운 필수 칸도 검사 없이 저장된다.

**원인**: `form.reset()` 은 등록된 입력을 비우고, 다음에 그릴 때 `register()` 가 다시 불리는 것에 기댄다. React Compiler 는 `register('title')` 처럼 인자가 같은 호출의 결과를 기억해 다시 부르지 않는다. 개발 서버에서는 StrictMode 가 두 번 그려 첫 편집에서 가려진다.

규칙:

- 새 공통 입력은 `Controller` 로 만든다. 이 문제가 없다.
- `register()` 를 부르는 파일은 첫 두 줄에 지시어를 둔다. 파일을 나누면 나눈 파일마다 필요하다.

    ```tsx
    'use client'
    'use no memo'
    ```

- 그런 폼에는 저장하고, 고치고, 다시 저장하는 시험을 둔다. 되돌리기와 필수 칸 검사도 함께 본다.
- 지시어를 지우려면 운영 빌드에서 같은 순서로 확인한다. 개발 서버의 결과로 판단하지 않는다.
- `reset(values, { keepFieldsRef: true })` 와 `keepValues: true` 는 해결이 아니다. 저장 직후는 되지만 되돌리기에서 입력칸의 값이 돌아오지 않는다.
- `useState` 만 쓰는 작은 창과 `Controller` 만 쓰는 폼에는 지시어를 넣지 않는다.

버그 기록은 [trip 편집기](../bug/2026-09-09-trip-editor-forms-and-print.md)에 있다.

## 정렬할 수 있는 목록

- 행이 사라지는 효과(`AnimatePresence`, `exit`)를 쓰지 않는다. `useFieldArray` 는 `reset` 할 때마다 모든 행의 key 를 새로 만든다. 모든 행이 한꺼번에 바뀌고, 하나라도 끝났다는 신호를 놓치면 투명한 행이 남아 자리를 차지하고 같은 이름의 입력이 둘이 된다. 나타나는 효과는 써도 된다.
- `DndContext` 에 `useId()` 로 만든 `id` 를 넘긴다. 없으면 서버와 브라우저의 번호가 달라 hydration 경고가 난다.
- 저장한 뒤에는 서버가 돌려준 값으로 `reset` 한다. 새 행의 id 를 받지 않으면 다음 저장이 그 행을 지우고 다시 만든다.

## 오류

- 입력마다 `FormField` 를 쓴다. 이름표, 도움말, 오류의 순서와 id 를 맞춘다. 입력에는 `aria-invalid` 와 `aria-describedby` 를 준다.
- Sharpening `FieldError` 의 `errors` 는 문장을 번역하지 않고 그대로 그린다. 검사 규칙이 문구 키를 돌려주는 사이트는 번역한 문장을 자식으로 넘긴다.
- 같은 오류를 폼 안과 알림에 두 번 보이지 않는다. 폼에 자리가 있으면 폼에만 보인다. 삭제나 좋아요처럼 폼이 아닌 동작의 실패는 알림으로 보인다.
- 저장에 실패하면 입력을 비우지 않는다.

## 바뀐 칸만 보내는 폼

- 처음 값은 폼을 연 순간에 한 번만 만든다. 조회가 다시 끝날 때마다 새로 만들면 입력칸의 옛 값이 바뀐 것으로 보여, 다른 기기에서 고친 내용을 옛 값으로 덮는다. 저장한 뒤에도 폼을 열어 두면 처음 값을 저장한 값으로 바꾼다. 예: `src/widgets/gumyo/event-detail/event-form.client.tsx`.
- 저장 함수에서 `formState.dirtyFields` 를 처음 읽지 않는다. react-hook-form 은 그릴 때 읽은 상태만 갱신해서 늘 비어 있다. 처음 값과 비교한다.
- 비교할 때 빈 글자와 없는 값을 같게 본다. 입력칸은 없는 값을 빈 글자로 바꾼다.

## 숫자와 색 입력

- `type='number'` 는 잘못 친 글자를 빈 값으로 준다. 비웠을 때 기본값으로 돌아가는 칸은 `validity.badInput` 을 먼저 본다. 치는 도중에 숫자로 바꾸면 `-0.5` 의 `-` 가 사라지므로 칸을 떠나거나 Enter 를 누를 때 바꾼다.
- React 는 `type='color'` 의 색을 끄는 동안 `onChange` 를 계속 부른다. 확정은 DOM 의 `change` 이벤트로 받는다. 그러지 않으면 되돌리기 기록이 색마다 쌓인다. `src/shared/ui/hex-color-input.tsx` 가 맡는다.

## 창 안의 폼

- 창은 화면 밖에 그려져도 React 의 `submit` 이벤트는 바깥 폼까지 올라간다. 폼이 든 창은 `dialog-form.tsx` 로 만든다. 직접 만들면 전파를 막는다.
- 한글이나 일본어를 조합하는 중의 Enter 로 제출하지 않는다. `prevent-composing-enter.ts` 를 쓴다. Safari 는 조합을 먼저 끝내므로 `isComposing` 만으로는 막지 못한다.
- 첫 초점은 [frontend-pitfalls.md](./frontend-pitfalls.md)의 "초점" 을 따른다.

## 저장하지 않은 변경

- 편집 화면은 `UnsavedChangesGuard` 를 쓴다. 링크, 새로 고침, 창 닫기에서 묻는다.
- `beforeunload` 는 앱 안의 이동을 막지 못한다. `use-unsaved-changes-warning.ts` 만 쓰면 링크로 나갈 때 입력이 사라진다.
- 링크가 아닌 이동(탭, 날짜)은 `pendingAction` 으로, 언어 바꾸기 같은 공통 동작은 `request-leave.ts` 로 묻는다.
- 브라우저의 뒤로 가기는 `isHistoryGuarded` 를 켠 화면만 묻는다. 켤지는 사이트가 정한다.

## 모바일 입력

- 글자가 16px 보다 작은 입력칸을 누르면 iPhone 이 화면을 확대한다. Sharpening 의 입력은 12px 이다. `mobile-input.css` 가 768px 미만에서 입력칸만 16px 로 키운다. 본문은 12px 을 유지한다.
- `base.css` 에 들어 있다. `base.css` 를 쓰지 않는 사이트는 따로 가져온다.
- 입력에 `text-sm` 같은 크기를 줘도 이 규칙이 이긴다. 레이어 밖에 있기 때문이다. `@layer` 안으로 옮기지 않는다.
