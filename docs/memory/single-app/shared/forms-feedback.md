# 폼과 알림의 공통화

기준일: 2026-12-25. 확인 대화상자, 오류와 로딩 화면, 폼 필드, 버튼 상태처럼 여러 사이트가 되풀이해 만든 조각을 합치는 방법이다. 경로와 이름은 `structure.md` 의 "공통 파일 이름표" 를 따른다. 둘이 다르면 이름표를 따른다.

파일을 읽고 정한 것이다. 빌드와 화면은 실행하지 않았다. 실행해서 확인할 것은 그렇게 적었다.

같은 공통 파일이 다른 문서에도 나오면 파일은 하나만 만들고 확인할 동작은 두 문서를 모두 본다. 파일 고르기는 [업로드 문서](./upload-media.md), 이어 불러오기와 blog 의 선택 상자는 [목록 문서](./lists-filters.md), 확인 대화상자와 조회 실패는 [게시판과 댓글 문서](./community.md), 비밀번호 입력은 [로그인 문서](./auth-session.md), 토스트 영역은 [API 문서](./api-client.md)에도 있다. 제목이 있는 구역은 [화면 틀 문서](./shell-navigation.md)가 정하고 여기서는 가리키기만 한다.

## 공통 규칙

- 문구는 모두 속성으로 받는다. 공통 컴포넌트는 번역 함수를 부르지 않는다. 번역 방식이 사이트마다 다르다.
- 아이콘은 `lucide-react` 를 쓴다.
- Sharpening `Spinner` 는 이름을 주지 않으면 한국어 "불러오는 중" 으로 읽힌다. 항상 `label` 을 주거나 `aria-hidden` 으로 숨긴다.
- 클래스는 `@sharpening/core/lib/cn` 으로 합친다.
- "원본 (블록만)" 에 적은 파일은 전체를 옮기는 것이 아니라 그 파일 안의 해당 블록만 공통 컴포넌트로 바꾼다.
- `features` 에서 직접 부르던 action 과 mutation 은 `widgets` 로 올린다. 공통 컴포넌트에는 콜백만 넘긴다.
- 컴포넌트를 만들 때마다 가장 가까운 Sharpening 컴포넌트와 쓰지 못하는 이유를 대조표에 적는다.

만드는 순서:

1. `busy-button.tsx`, `retry-button.tsx`, `load-error.tsx`, `page-notice.tsx`, `loading-region.tsx`, `confirm-dialog.tsx`, `use-unsaved-changes-warning.ts`
2. `form-field.tsx`, `password-input.tsx`, `switch-field.tsx`, `checkbox-field.tsx`, `character-count.tsx`, `segmented-control.tsx`, `action-alert.tsx`, `close-bar-button.tsx`, `file-picker-input.tsx`, `copy-text.ts`, `use-load-more-sentinel.ts`
3. 사이트 폴더에 두는 묶음은 그 사이트를 옮길 때 만든다.

## 연동 검사가 쓰는 이름

hub 저장소의 `tools/compare` 는 화면의 역할과 이름으로 요소를 찾는다. 합치면서 아래 이름이 바뀌면 검사가 실패한다. 이름을 바꿔야 하면 검사도 함께 고친다.

- [ ] 확인 대화상자는 `alertdialog` 이고 버튼 이름이 "삭제", "예약 취소", "작업본 버리기" 와 정확히 같다
- [ ] storage 의 이름 대화상자는 입력 이름이 "폴더 이름" 과 "새 이름", 버튼이 "저장" 이다
- [ ] storage 의 보기 전환과 blog 의 발행 시점은 `radio` 이고 이름이 "목록 보기" 와 "예약" 이다
- [ ] blog 의 선택 상자는 여는 버튼이 `combobox` "카테고리", "태그" 이고 검색창이 `combobox` "카테고리 검색", "태그 검색" 이다. 항목은 `option` 이다
- [ ] blog 편집기의 이미지 입력은 이름이 "올릴 이미지 선택" 이다. 로그 작성의 파일 입력은 `data-slot='log-attach-input'` 을 유지한다
- [ ] blog 댓글의 체크박스 이름은 "비밀 댓글", calendar 일정 폼의 체크박스 이름은 "종일" 이다
- [ ] blog 설정 화면의 "저장" 버튼은 바뀐 것이 없으면 비활성으로 읽힌다

## 확인 대화상자

새 파일: `src/shared/ui/confirm-dialog.tsx`

```ts
type ConfirmDialogProps = { title: string; description: ReactNode; cancelLabel: string; confirmLabel: string; pendingLabel?: string; isDestructive?: boolean; onConfirm: () => void | boolean | Promise<void | boolean>; onCloseAutoFocus?: (event: Event) => void } & ({ trigger: ReactElement } | { open: boolean; onOpenChange: (open: boolean) => void })
```

원본 (파일 전체):

- `apps/scan-cropper/src/shared/ui/confirm-dialog.tsx` (바탕)
- `apps/blog/features/comment/comment-delete-dialog.client.tsx`
- `apps/blog/features/editor/editor-confirm-dialog.client.tsx`
- `apps/blog/features/editor/editor-post-delete-button.client.tsx`
- `apps/blog/features/log/log-entry-delete.client.tsx`
- `apps/calendar/features/calendar/calendar-delete-dialog.tsx`
- `apps/iidx-rank/src/features/board-cancel-button/board-cancel-button.tsx`
- `apps/iidx-rank/src/features/board-delete-button/board-delete-button.tsx`
- `apps/storage/features/storage/delete-confirm-dialog.tsx`
- `apps/trip/widgets/trips/trip-delete-dialog.tsx`

원본 (블록만):

- `apps/blog/features/editor/editor-image-grid.client.tsx`
- `apps/blog/features/post-detail/post-admin-menu.client.tsx`
- `apps/calendar/features/calendar/calendar-sidebar.tsx`
- `apps/iidx-rank/src/features/user-name-menu/user-name-menu.tsx`
- `apps/trip/features/trip-editor/day-list.tsx`
- `apps/trip/features/trip-editor/members-panel.tsx`
- `apps/trip/features/trip-editor/share-panel.tsx`
- `apps/trip/widgets/community/comments-widget.tsx` (세 개)
- `apps/trip/widgets/community/post-detail-widget.tsx` (두 개)
- `apps/trip/widgets/developer-api/developer-api-settings.tsx` (`window.confirm`)
- `apps/trip/widgets/profile/profile-moderation-widget.tsx`
- `apps/trip/widgets/trip-viewer/trip-viewer-widget.tsx`

사이트마다 다른 것:

- 닫히는 때를 `onConfirm` 의 반환값으로 정한다. 동기 함수면 누르는 즉시 닫힌다. Promise 면 끝날 때까지 기다린다. `false` 를 돌려주거나 실패하면 열린 채 두고, 그 밖에는 닫는다.
- 즉시 닫히는 곳: calendar, scan-cropper, storage, trip 의 `day-list`, `members-panel`, `trip-viewer-widget`.
- 성공할 때만 닫히는 곳: blog 의 `editor-confirm-dialog`, iidx-rank 의 삭제와 차단, trip 의 나머지. iidx-rank 는 지금 누르는 즉시 닫힌다. `onConfirm` 과 `onBlock` 을 `() => Promise<boolean>` 으로 바꾼다.
- 실패해도 닫히는 곳: blog 의 글, 댓글, 이미지 삭제. 값을 돌려주지 않는다.
- `log-entry-delete` 는 창을 먼저 닫고 목록의 버튼에 진행 표시를 보였다. 열린 채 기다리는 방식으로 바꾼다.
- 폭은 기본값으로 통일한다. calendar 두 곳, scan-cropper, `day-list`, `members-panel` 의 `max-w-sm` 을 없앤다.
- `day-list` 와 `members-panel` 은 확인 버튼에 `CellButton` 을 쓴다. 기본 버튼으로 바꾼다.
- 확인 버튼은 Sharpening `AlertDialogAction` 이라 기본이 위험 모양이다. `isDestructive` 의 기본값도 참이다. 댓글 채택, 가져오기, 작성 취소처럼 지우는 일이 아닌 곳은 거짓을 넘길 수 있다. 이때 버튼 클래스를 `className` 으로 덮는다.

확인할 동작:

- [ ] Promise 를 기다리는 동안 두 버튼이 잠기고 Esc 로도 닫히지 않는다. trip 은 처리 중에 Esc 로 닫혔다
- [ ] 동기 `onConfirm` 은 `preventDefault` 를 부르지 않고 바로 닫힌다
- [ ] `onConfirm` 이 reject 되면 열린 채로 있고 잠금이 풀린다
- [ ] 글을 지우면 목록 화면이 나올 때까지 잠금이 유지된다. `onConfirm` 을 기다리는 일과 닫는 일을 같은 `useTransition` 안에서 한다. blog 와 trip 의 글 삭제에서 실행해 확인한다
- [ ] blog 편집기에서 다른 작업이 진행 중이면 글 삭제 버튼이 눌리지 않는다
- [ ] blog 편집기에서 글을 지우면 `markDeleted` 가 불려 자동 저장이 멈추고 브라우저 백업이 지워진다
- [ ] blog 의 로그 삭제 버튼은 관리자에게만 보이고, 성공하면 목록에서 바로 빠진다. 권한은 서버의 action 에서도 확인한다
- [ ] calendar 에서 그룹을 지우거나 취소하면 포커스가 그룹 줄로, 줄이 없으면 추가 버튼으로 간다. `onCloseAutoFocus` 로 넘긴다
- [ ] `trigger` 로 여는 곳은 `AlertDialogTrigger` 를 쓴다. 여는 버튼에 `aria-haspopup` 과 `aria-expanded` 가 남는다
- [ ] `pendingLabel` 이 있으면 진행 중에 읽힌다. blog 의 "삭제 중", trip 의 삭제, 차단, 채택, 가져오기 진행 문구를 옮긴다
- [ ] trip 의 `mutate` 는 `async () => { await mutation.mutateAsync(id) }` 로 바꾼다. 오류 알림은 mutation 훅이 이미 띄우므로 두 번 띄우지 않는다
- [ ] `description` 은 `p` 안에 들어간다. 블록 요소를 넣지 않는다

`board-cancel-button` 은 공통 글 작성 폼 `src/features/board/post-form.tsx` 에 들어가므로 지운다. "바뀐 것이 없으면 링크, 있으면 확인" 분기도 그 폼이 맡는다. `board-delete-button` 은 버튼 모양만 가진 iidx-rank 파일로 남기고 안쪽을 바꾼다. `editor-confirm-dialog` 를 쓰던 `apps/blog/features/editor/editor-publish-actions.client.tsx` 와 `apps/blog/features/editor/editor-discard-draft-dialog.client.tsx` 는 `ConfirmDialog` 를 바로 쓴다. `apps/trip/features/trip-editor/kinds-form.tsx` 는 본문에 대체 항목 선택 상자가 있어 `AlertDialog` 를 직접 쓴다.

## 이름 입력 대화상자

새 파일: `src/features/name-dialog/name-dialog.tsx`

```ts
type NameDialogProps = { open: boolean; title: string; label: string; initialName?: string; placeholder?: string; submitLabel: string; cancelLabel: string; closeLabel: string; busyLabel?: string; onSubmit: (name: string) => Promise<boolean>; onOpenChange: (open: boolean) => void }
```

원본:

- `apps/storage/features/storage/create-folder-dialog.tsx`
- `apps/storage/features/storage/rename-dialog.tsx`
- `apps/storage/features/storage/rename-form.tsx`

사이트마다 다른 것:

- 새 폴더는 빈 값, 이름 변경은 `initialName` 으로 시작한다.
- 파일과 폴더를 나눠 부르는 mutation 과 이름을 바꿀 대상의 상태는 `src/widgets/storage` 에 둔다. 관리 화면은 자기 widget 에서 연결한다.
- 머리 줄은 `src/shared/ui/overlay-bar.tsx` 를 쓴다. 지금 모양이 유지된다.

확인할 동작:

- [ ] 입력 상태는 `DialogContent` 안쪽의 폼 컴포넌트에 둔다. 닫으면 사라지고 다시 열면 `initialName` 으로 시작한다. 대화상자 전체에 `key` 를 주지 않는다
- [ ] 대상이 없어져도 닫히는 애니메이션이 나온다
- [ ] 열리면 입력창에 포커스가 간다
- [ ] 앞뒤 공백을 자르고 보낸다. 이름 변경은 자르지 않고 보냈다
- [ ] 빈 이름이거나 처리 중이면 제출되지 않는다
- [ ] `form` 의 submit 으로 받아 한글을 조합하는 중의 Enter 로 제출되지 않는다
- [ ] 성공할 때만 닫힌다. 원본은 요청을 보내고 바로 닫혀 실패를 알기 어려웠다
- [ ] `onSubmit` 은 `mutateAsync` 의 실패를 잡아 `false` 를 돌려준다. 오류 알림과 로그인 화면 이동은 `apps/storage/entities/drive/query.ts` 의 공통 처리에 있다
- [ ] 고정 id `folder-name-input` 과 `rename-input` 은 `useId` 로 바꾼다

## 옮길 폴더 고르기

새 파일: `src/features/folder-picker/folder-picker.tsx`. 옮길 원본이 없는 새 파일이다. storage 는 지금 끌어서만 옮긴다.

```ts
type FolderPickerItem = { id: string | null; name: string; depth: number; isDisabled?: boolean }
type FolderPickerProps = { open: boolean; title: string; items: readonly FolderPickerItem[]; submitLabel: string; cancelLabel: string; closeLabel: string; emptyLabel: string; busyLabel?: string; onSubmit: (folderId: string | null) => Promise<boolean>; onOpenChange: (open: boolean) => void }
```

사이트마다 다른 것:

- 폴더 목록의 조회와 옮기는 요청은 `src/widgets/storage` 와 관리 화면의 widget 이 맡는다.
- 최상위는 `id` 가 `null` 인 항목이다. 이름은 부르는 쪽이 번역해 넘긴다.

확인할 동작:

- [ ] 지금 있는 폴더, 옮기려는 폴더 자신과 그 아래 폴더는 고를 수 없다
- [ ] 방향키로 폴더를 고르고 Enter 로 옮긴다. 고른 항목을 보조기기가 알 수 있다
- [ ] 성공할 때만 닫힌다. 실패하면 고른 폴더가 남는다
- [ ] 여러 개를 옮길 때 일부만 실패하면 실패한 수를 알린다
- [ ] 끌어서 옮기는 동작이 그대로 남아 있다

## 닫기 문구를 받는 대화상자

Sharpening 에 문구 속성을 추가하지 않기로 했을 때만 만든다. 추가하면 `DialogContent` 를 바로 쓴다.

새 파일: `src/shared/ui/localized-dialog-content.tsx`

```ts
type LocalizedDialogContentProps = Omit<ComponentProps<typeof DialogContent>, 'hasCloseButton'> & { closeLabel: string }
```

원본:

- `apps/iidx-rank/src/shared/ui/localized-dialog-content.tsx`

사이트마다 다른 것:

- 쓰는 곳은 iidx-rank 의 `auth-dialog`, `chart-details`, `checker-workspace`(두 개)다. `closeLabel` 에 번역한 문구를 넘긴다.
- trip 의 `rich-editor-url-dialog` 와 `report-dialog` 는 닫기 버튼을 껐다. 취소 버튼이 이미 있으므로 이 컴포넌트로 바꾸지 않고 `hasCloseButton={false}` 를 유지한다.
- iidx-rank 의 모바일 사이드바는 닫기 버튼을 CSS 로 숨겼다. `hasCloseButton={false}` 로 바꾼다.

확인할 동작:

- [ ] `data-has-close-button` 을 `true` 로 넘겨 머리글 오른쪽 여백이 유지된다
- [ ] 제목이 길어도 닫기 버튼과 겹치지 않는다

## 머리 줄의 닫기 칸

새 파일: `src/shared/ui/close-bar-button.tsx`

```ts
type CloseBarButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'aria-label'> & { label: string }
```

원본 (파일 전체):

- `apps/storage/shared/ui/close-bar-button.tsx`

원본 (블록만):

- `apps/calendar/features/ai-chat/ai-chat-panel.tsx`
- `apps/calendar/widgets/calendar/calendar-widget.tsx`

사이트마다 다른 것:

- 옆 메뉴에서는 선 색이 `border-sidebar-border` 다. `className` 으로 넘긴다.
- 시트 안에서는 `SheetClose asChild` 로 감싸고, 넓은 화면의 패널에서는 `onClick` 을 넘긴다.

확인할 동작:

- [ ] 툴팁을 붙이지 않는다. 시트가 Esc 한 번에 닫힌다. 그래서 `bar-icon-button.tsx` 와 합치지 않는다
- [ ] `SheetClose` 와 `DialogClose` 가 넘기는 속성과 ref 가 버튼까지 전달된다

## 저장하지 않은 변경 경고

새 파일: `src/shared/hooks/use-unsaved-changes-warning.ts`

```ts
export const useUnsavedChangesWarning: (isEnabled: boolean) => void
```

원본 (파일 전체):

- `apps/iidx-rank/src/shared/hooks/use-unsaved-changes-warning.ts`
- `apps/trip/shared/hooks/use-unsaved-changes.ts` (바탕)

원본 (블록만):

- `apps/blog/features/editor/use-editor-controller.ts`
- `apps/blog/widgets/site-settings/site-settings-form.client.tsx`

사이트마다 다른 것:

- 조건은 호출하는 쪽이 정한다. blog 편집기는 바뀐 것이 있을 때, 저장 중일 때, 다른 작업 중일 때 모두 켠다.

확인할 동작:

- [x] `preventDefault` 와 `event.returnValue = ''` 를 함께 쓴다. trip 에만 있던 처리이고 예전 브라우저에 필요하다
- [x] 꺼지면 `beforeunload` 처리를 떼어 낸다
- [ ] blog 편집기는 저장이 끝나기 전에 창을 닫아도 경고한다

`next/link` 로 이동할 때는 원본 네 곳 모두 막지 않는다. 지금 동작을 유지한다.

## 화면 전체 안내

새 파일: `src/shared/ui/page-notice.tsx`

```ts
type PageNoticeProps = PropsWithChildren<{ title: ReactNode; description?: ReactNode; eyebrow?: string; media?: ReactNode; role?: 'alert'; className?: string }>
```

원본 (파일 전체):

- `apps/iidx-rank/src/features/page-notice/page-notice.tsx` (바탕)
- `apps/blog/widgets/not-found/not-found-panel.tsx`
- `apps/blog/widgets/state/route-error-panel.tsx`
- `apps/calendar/features/calendar/calendar-error.tsx`
- `apps/luck/ui/not-found-page.tsx` (문구만)
- `apps/storage/features/system/not-found-panel.tsx`

원본 (블록만):

- `apps/blog/app/error.tsx`
- `apps/blog/app/not-found.tsx`
- `apps/calendar/app/(app)/calendar/error.tsx`
- `apps/iidx-rank/src/app/[locale]/error.tsx`
- `apps/iidx-rank/src/app/[locale]/not-found.tsx`
- `apps/scan-cropper/src/app/[locale]/not-found.tsx`
- `apps/storage/app/error.tsx`
- `apps/storage/app/not-found.tsx`
- `apps/trip/app/[locale]/not-found.tsx`

사이트마다 다른 것:

- 2단계에서는 404 와 전역 오류가 쓰는 `title`, `description`, `role`, `children` 만 가장 단순한 모양으로 만들었다. 모양과 나머지 속성은 시안이 정해지면 맞춘다.
- `section` 과 `h1` 만 그린다. `main` 과 화면 높이는 라우트 파일이 정한다. blog 는 `site-main.tsx` 안에 넣는다.
- 버튼은 `children`, 그림은 `media` 로 넘긴다. `media` 의 크기는 부르는 쪽이 정한다. blog 는 64px 칸, trip 은 지구본이다.
- 오류 화면은 blog 와 storage 의 카드 모양을 버리고 가운데 정렬로 맞춘다. 경고 아이콘을 `media` 에 넣고 `retry-button.tsx` 를 쓴다.
- luck 은 새 시안으로 다시 만든다. `not-found.tsx` 는 props 를 받지 않으므로 회차 번호는 `useParams` 를 쓰는 작은 클라이언트 컴포넌트로 `title` 에 넣는다.

확인할 동작:

- [ ] 오류 화면에만 `role='alert'` 를 준다. 404 에는 주지 않는다
- [ ] `section` 이 `aria-labelledby` 로 제목과 이어진다. id 는 `useId` 로 만든다
- [ ] `error.tsx` 는 `reset` 이 아니라 데이터를 다시 가져오는 `retry` 를 쓴다. storage 만 `reset` 을 썼다
- [ ] 오류 화면은 정해 둔 문구만 보인다. 오류 객체의 메시지를 화면에 넣지 않는다
- [ ] storage 의 404 문구는 서버에서 언어 쿠키를 읽어 넘긴다. `not-found.tsx` 가 가져온 클라이언트 코드는 그 아래 모든 화면에 실린다
- [ ] scan-cropper 의 404 는 번역한 문구를 쓰고, 홈으로 가도 언어가 유지된다. 링크는 Sharpening `Button` 으로 바꾼다
- [ ] blog 와 trip 의 버튼 두 개가 그대로 있다
- [ ] blog 의 404 문서 제목을 유지한다

`not-found.tsx` 를 새로 만들 사이트: badge, calendar, gumyo, keyboard-studio, luck, resume, trender. `error.tsx` 를 새로 만들 사이트: badge, gumyo, keyboard-studio, luck, resume, scan-cropper, trender, trip. 사이트의 `error.tsx` 가 없으면 오류가 사이트 이름도 없는 `global-error.tsx` 까지 올라간다.

Sharpening `Empty` 는 제목이 `p` 라 페이지 제목에 쓸 수 없다.

## 영역 오류와 다시 시도

새 파일: `src/shared/ui/load-error.tsx`, `src/shared/ui/retry-button.tsx`

```ts
type LoadErrorProps = { title: string; description?: string; retryLabel: string; busyLabel?: string; onRetry: () => void | Promise<unknown>; isRetrying?: boolean; variant?: 'page' | 'inline'; className?: string }
type RetryButtonProps = { label: string; busyLabel?: string; onRetry: () => void | Promise<unknown>; isRetrying?: boolean }
```

원본 (파일 전체):

- `apps/blog/features/state/retry-button.client.tsx`
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-error.tsx`
- `apps/iidx-rank/src/features/profile-records-status/profile-records-status.tsx`
- `apps/storage/shared/ui/load-error-alert.tsx`
- `apps/trip/features/trips/trip-error-state.tsx`

원본 (블록만):

- `apps/blog/features/editor/editor-image-grid.client.tsx`
- `apps/iidx-rank/src/app/[locale]/(shell)/error.tsx`
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-edit.tsx`
- `apps/iidx-rank/src/widgets/board-list/board-list.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-post.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` (설정 대화상자의 오류)
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-latest.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list.tsx`
- `apps/iidx-rank/src/widgets/user-page/user-page.tsx`
- `apps/trender/widgets/article/article-list.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx`
- `apps/trip/widgets/community/comments-widget.tsx`
- `apps/trip/widgets/trip-editor/trip-editor-widget.tsx`
- `apps/trip/widgets/trip-viewer/trip-viewer-widget.tsx`

사이트마다 다른 것:

- `page` 는 Sharpening `Empty` 와 `RetryButton` 으로 만든다. `inline` 은 한 줄 글과 버튼이다. 경고 아이콘은 둘 다 안에서 그린다.
- `Empty` 의 아이콘 칸은 56px 로 고정돼 있어 `className` 으로 줄지 않는다. 한 줄이던 여섯 곳(`profile-records-status`, `blocked-users`, `board-comments`, `eamusement-import-latest`, `admin-reports-widget`, `comments-widget`)과 iidx-rank 홈의 좁은 패널은 `inline` 을 쓴다.
- `RetryButton` 은 `onRetry` 가 돌려준 Promise 를 기다리며 처리 중을 보인다. 다른 곳에서 시작한 재조회만 `isRetrying` 으로 받는다.

확인할 동작:

- [ ] 두 모양 모두 `role='alert'` 가 있다
- [ ] 다시 시도하는 동안 버튼이 잠긴다. trip 의 `comments-widget` 과 `admin-reports-widget` 은 잠그지 않았다
- [ ] 진행 이름을 `busyLabel` 로 옮긴다. storage 의 `loadingLabel`, trip 의 `retrying`, blog 의 "다시 불러오는 중" 이다
- [ ] 재조회에 실패해도 이미 보이던 내용이 있으면 오류로 바꾸지 않는다. 조건은 `!data && isError` 다. `profile-settings`, `user-page`, trip 의 `comments-widget`, `admin-reports-widget`, `trip-list-widget` 은 `isError` 만 보았으므로 맞춘다
- [ ] `user-page` 의 "볼 수 없는 프로필" 은 오류가 아니다. 홈 링크가 있는 `Empty` 로 남긴다
- [ ] `trip-editor-widget` 과 `trip-viewer-widget` 의 오류에 다시 시도 버튼이 생긴다
- [ ] trender 목록은 빈 화면을 판단하기 전에 `isError` 를 먼저 본다. 원본은 조회에 실패해도 "조건에 맞는 기사가 없습니다" 가 나왔다
- [ ] `apps/iidx-rank/src/widgets/eamusement-handoff/eamusement-handoff-upload.tsx` 의 다시 시도는 조회가 아니라 업로드다. `RetryButton` 만 쓴다

`profile-records-status` 는 둘로 나눈다. 오류는 `LoadError` 로 바꾸고 뼈대는 `src/features/iidx-rank/profile-records-skeleton/profile-records-skeleton.tsx` 에 남긴다. blog `RetryButton` 의 기본 동작인 `router.refresh` 는 쓰는 곳이 없어 뺀다. `apps/blog/features/login/login-retry-button.client.tsx` 는 [로그인 문서](./auth-session.md)에 따라 지운다. 바로 아래의 로그인 버튼과 같은 동작이다.

## 없는 주소와 루트 오류

새 파일: `src/app/global-not-found.tsx`, `src/app/global-error.tsx`, `src/app/global-fallback.css`, `src/app/sites/<사이트>/[...rest]/page.tsx`. 언어 경로가 있는 사이트는 `[locale]/[...rest]/page.tsx`

```ts
const CatchAllPage = () => { notFound() }
```

원본:

- `apps/blog/app/global-error.tsx`
- `apps/iidx-rank/src/app/global-not-found.tsx`
- `apps/iidx-rank/src/features/not-found-notice/not-found-notice.tsx` (삭제)
- `apps/scan-cropper/src/app/[locale]/[...rest]/page.tsx` (바탕)

사이트마다 다른 것:

- 사이트를 아는 404 는 `[...rest]` 가 `notFound()` 를 불러 그 사이트의 `not-found.tsx` 로 그린다. 사이트의 layout, 언어, 테마가 적용된다.
- 사이트를 모르는 404 만 `global-not-found.tsx` 가 맡는다. 문구만 있는 최소 화면이다. `experimental.globalNotFound` 설정을 유지한다.
- 세 언어를 함께 싣는 iidx-rank 의 `not-found-notice` 는 필요 없어진다.

확인할 동작:

- [ ] 없는 주소의 HTTP 상태가 404 다. 스트리밍이 시작된 뒤에는 200 이 되므로 사이트마다 실제 응답을 확인한다
- [ ] iidx-rank 의 세 언어에서 그 언어의 404 가 나온다. 문서 제목은 `not-found.tsx` 의 `metadata` 로 옮긴다
- [ ] resume 은 `[lang]` 의 `dynamicParams` 가 `false` 다. 목록에 없는 언어 값에서도 resume 의 404 가 나오는지 확인하고, 안 되면 이 설정을 빼고 `notFound()` 로 처리한다
- [ ] `global-error.tsx` 는 어두운 테마를 따른다. 루트 layout 이 없으므로 안에서 `ThemeProvider` 를 직접 쓰고 기본값을 `system` 으로 둔다
- [ ] `global-error.tsx` 에 `title` 과 `main` 이 있다
- [ ] `global-error.tsx` 의 홈 링크는 `next/link` 가 아니라 `a` 다. 화면을 새로 불러온다
- [ ] 두 전역 파일에 특정 사이트의 이름, 문구, 글꼴이 없다

## 로딩 구역

새 파일: `src/shared/ui/loading-region.tsx`

```ts
type LoadingRegionProps = PropsWithChildren<{ label: string; className?: string }>
```

원본 (파일 전체):

- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-loading.tsx`

원본 (블록만):

- `apps/iidx-rank/src/features/checker-skeleton/checker-records-skeleton.tsx`
- `apps/iidx-rank/src/features/profile-records-status/profile-records-status.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-editor.tsx`
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-editor-skeleton.tsx`
- `apps/iidx-rank/src/widgets/board-list/board-list-skeleton.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-post-skeleton.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx`
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-latest.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-dashboard-skeleton.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-skeleton.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list-skeleton.tsx`
- `apps/iidx-rank/src/widgets/user-page/user-page-skeleton.tsx`
- `apps/storage/features/storage/file-grid/file-grid.tsx`
- `apps/storage/features/storage/file-grid/file-list.tsx`
- `apps/storage/features/storage/file-tree/file-tree.tsx`
- `apps/trender/widgets/article/article-list.tsx`
- `apps/trip/features/trip-editor/trip-editor-skeleton.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx`

사이트마다 다른 것:

- 바깥 틀만 합친다. 안쪽 뼈대는 화면마다 다르므로 `children` 으로 넘긴다. 목록 모양의 뼈대는 `src/shared/ui/list-skeleton.tsx` 가 이 틀 안에 그린다.

확인할 동작:

- [ ] `role='status'`, `aria-label`, `aria-busy='true'` 가 모두 있다
- [ ] trip 의 편집기 뼈대, trender 의 목록, storage 의 두 목록에 빠져 있던 이름이나 `aria-busy` 가 생긴다
- [ ] 안에 `Spinner` 를 넣으면 숨긴다. `status` 가 겹치면 두 번 읽힌다

## 버튼이 있는 알림 띠

새 파일: `src/shared/ui/action-alert.tsx`

```ts
type ActionAlertProps = { variant: AlertProps['variant']; icon?: ReactNode; title: string; description: ReactNode; actions: ReactNode; className?: string }
```

원본 (파일 전체):

- `apps/blog/features/editor/editor-notice.tsx` (바탕)

원본 (블록만):

- `apps/blog/features/log/log-feed-end.client.tsx`
- `apps/blog/widgets/post-detail/post-status-alert.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` (기록 조회 오류)

사이트마다 다른 것:

- 바깥 띠의 여백과 배경은 각자 남긴다. `data-slot` 과 `data-status` 도 바깥 요소에 남긴다.
- iidx-rank 는 아이콘이 없고 버튼이 설명 안에 들어 있다. 버튼을 `actions` 로 옮긴다.

확인할 동작:

- [ ] 제목은 `p` 로 그린다. Sharpening `AlertTitle` 은 `h5` 라 제목 단계가 건너뛴다
- [ ] 넓은 화면에서는 글이 왼쪽, 버튼이 오른쪽이다. 좁은 화면에서는 버튼이 아래로 내려간다
- [ ] `description` 은 `p` 안에 들어간다. 예약 글의 `time` 요소는 그대로 넣을 수 있다

`editor-notice` 는 blog 편집기의 다섯 파일과 사이트 설정 폼이 쓴다. 편집기에는 띠의 여백만 가진 얇은 파일로 `src/features/blog/editor/editor-notice.tsx` 에 남긴다. 사이트 설정 폼은 관리 화면과 함께 쓰는 공통 폴더에 있어 blog 파일을 가져올 수 없으므로 `ActionAlert` 를 바로 쓴다.

## 폼 필드

새 파일: `src/shared/ui/form-field.tsx`. trip 의 번역 연결은 `src/features/trip/form-field/form-field.tsx` 의 `TripFormField`

```ts
type FormFieldProps = PropsWithChildren<{ label: ReactNode; htmlFor: string; labelAside?: ReactNode; hint?: ReactNode; error?: string; className?: string }>
```

원본 (파일 전체):

- `apps/trip/features/trip-editor/editor-field.tsx`
- `apps/trip/shared/ui/translated-field-error.tsx`
- `apps/badge/components/field.tsx` (모양만)

원본 (블록만):

- `apps/blog/features/editor/editor-category-field.client.tsx`
- `apps/blog/features/editor/editor-schedule-fields.client.tsx`
- `apps/blog/features/editor/editor-tag-field.client.tsx`
- `apps/blog/features/editor/editor-title-field.client.tsx`
- `apps/calendar/features/calendar/caldav-profile-dialog.tsx`
- `apps/calendar/features/calendar/calendar-event-form.tsx`
- `apps/iidx-rank/src/features/auth-dialog/auth-dialog.tsx`
- `apps/iidx-rank/src/features/board-comment-form/board-comment-form.tsx`
- `apps/iidx-rank/src/features/chart-details/chart-details.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-image-alt-form.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-link-popover.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
- `apps/keyboard-studio/widgets/build-panel.tsx`
- `apps/storage/features/mypage/profile-card.tsx`
- `apps/trip/features/auth/login-form.tsx`
- `apps/trip/features/auth/signup-form.tsx`
- `apps/trip/features/community/report-dialog.tsx`
- `apps/trip/features/editor/rich-editor-url-dialog.tsx`
- `apps/trip/features/trips/trip-create-form.tsx`
- `apps/trip/widgets/auth/verify-email-widget.tsx`
- `apps/trip/widgets/developer-api/developer-api-settings.tsx`
- `apps/trip/widgets/profile/username-change-widget.tsx`

사이트마다 다른 것:

- trip 은 오류를 번역 키로 넘긴다. `TripFormField` 가 `translateMessage` 로 바꾼 문장을 `FormField` 에 넘긴다. `EditorField` 를 쓰는 15개 파일은 import 만 바뀐다.
- blog 와 iidx-rank 는 라벨 오른쪽에 필수 표시, 글자 수, 선택 개수, 시간대를 둔다. `labelAside` 로 넘긴다.
- 라벨 모양은 Sharpening `FieldLabel` 의 기본값으로 맞춘다.
- badge 는 `hono/jsx` 로 쓰여 코드를 옮길 수 없다. 새 화면에서 이 컴포넌트를 쓴다.

확인할 동작:

- [ ] 도움말과 오류의 id 는 `${htmlFor}-hint`, `${htmlFor}-error` 다. 입력의 `aria-describedby` 에는 화면에 있는 id 만 넣는다
- [ ] 오류가 있으면 `FieldLabel` 에 `data-invalid` 를 준다. 이 값이 있어야 라벨이 빨갛게 바뀐다. blog 와 calendar 의 지금 동작이다
- [ ] trip 과 calendar 의 입력에도 오류와 `aria-describedby` 가 이어진다
- [ ] 도움말은 입력 아래에 둔다. `trip-create-form` 의 나라 선택은 위에 있었으므로 `Field` 를 직접 쓰거나 아래로 옮긴다
- [ ] 입력이 여러 개인 묶음의 제목에는 쓰지 않는다. `board-post-form` 의 본문, `display-settings`, `editor-publish-fields` 는 `aria-labelledby` 를 유지한다
- [ ] blog 제목 입력에서 Enter 를 누르면 본문으로 간다. 한글을 조합하는 중에는 움직이지 않는다
- [ ] blog 의 태그와 카테고리는 오류일 때 여는 버튼으로 포커스가 간다. `ref` 를 유지한다
- [ ] `report-dialog` 의 오류는 번역한 문장으로 나온다. 원본은 번역 키가 그대로 보였다
- [ ] `username-change-widget` 은 지금 이름이 입력창에 보인다. `defaultValue` 와 `value` 를 함께 주던 것을 `value` 하나로 바꾼다
- [ ] calendar 일정 폼의 날짜는 `type='date'` 입력을 유지한다
- [ ] 폼 파일 첫머리의 `'use no memo'` 를 지우지 않는다. React Compiler 와 `register()` 를 함께 쓰면 값이 저장되지 않은 적이 있다. 근거는 `apps/trip/docs/acknowledge/0018-rhf-register-react-compiler-opt-out.md` 다
- [ ] `apps/trip/tests/features/auth/auth-form-errors.test.tsx` 를 옮겨 통과시킨다

## 비밀번호 입력

새 파일: `src/shared/ui/password-input.tsx`

```ts
type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & { showLabel: string; hideLabel: string }
```

원본 (블록만):

- `apps/iidx-rank/src/features/auth-dialog/auth-dialog.tsx`
- `apps/trip/features/auth/login-form.tsx`
- `apps/trip/features/auth/signup-form.tsx`

사이트마다 다른 것:

- iidx-rank 에는 보이기 버튼이 없었다. 합치면 생긴다. 세 언어에 문구 두 개를 추가한다.
- trip 가입 폼은 버튼 하나로 비밀번호와 확인 칸을 함께 보였다. 칸마다 버튼이 하나씩 생긴다.
- 로그인 폼 전체의 모양은 [로그인 문서](./auth-session.md)를 따른다.

확인할 동작:

- [ ] 버튼을 눌러도 폼이 제출되지 않는다
- [ ] 버튼의 이름이 상태에 따라 보이기와 숨기기로 바뀐다
- [ ] 입력한 글이 버튼 밑으로 들어가지 않는다
- [ ] `autoComplete` 와 `aria-invalid`, `ref` 가 입력까지 전달된다
- [ ] trip 가입 폼의 확인 칸에도 보이기 버튼이 있다

`apps/trip/widgets/ai/ai-settings-widget.tsx` 의 키 입력은 비밀번호가 아니므로 넣지 않는다.

## 라벨이 있는 스위치

새 파일: `src/shared/ui/switch-field.tsx`

```ts
type SwitchFieldProps = Omit<ComponentProps<typeof Switch>, 'id' | 'aria-describedby'> & { id: string; label: ReactNode; description?: string; fieldClassName?: string }
```

원본 (파일 전체):

- `apps/keyboard-studio/features/keyboard/key-flags-fields.tsx`

원본 (블록만):

- `apps/blog/features/editor/editor-visibility-fields.client.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
- `apps/keyboard-studio/widgets/layout-panel.tsx`
- `apps/keyboard-studio/widgets/pcb-panel.tsx`
- `apps/trip/features/app-shell/user-menu.tsx`
- `apps/trip/features/trip-editor/info-section-row.tsx`
- `apps/trip/features/trip-editor/share-panel.tsx`

사이트마다 다른 것:

- 라벨이 왼쪽, 스위치가 오른쪽이다. trip 의 `share-panel` 과 `info-section-row` 는 반대였으므로 순서가 바뀐다.
- 바깥 여백은 `fieldClassName` 으로 넘긴다. `info-section-row` 의 `me-auto`, `user-menu` 의 좌우 여백이다.
- react-hook-form 연결은 부르는 쪽의 `Controller` 에 남긴다.

확인할 동작:

- [ ] `description` 이 있을 때만 `aria-describedby` 가 붙는다
- [ ] 라벨을 누르면 스위치가 바뀐다. `key-flags-fields` 의 스위치에도 이름이 생긴다
- [ ] 여러 키의 값이 다르면 보이는 "mixed" 를 `label` 로 넘긴다
- [ ] `ref`, `onBlur`, `data-slot` 이 `Switch` 까지 전달된다
- [ ] `apps/trip/tests/features/app-shell/user-menu.test.tsx` 를 옮겨 통과시킨다

`key-flags-fields` 와 `editor-visibility-fields` 는 항목 목록만 가진 사이트 파일로 남는다.

## 라벨이 있는 체크박스

새 파일: `src/shared/ui/checkbox-field.tsx`

```ts
type CheckboxFieldProps = Omit<ComponentProps<typeof Checkbox>, 'checked' | 'onCheckedChange'> & { label: ReactNode; description?: ReactNode; error?: string; checked: boolean; onCheckedChange: (checked: boolean) => void; fieldClassName?: string }
```

원본 (블록만):

- `apps/blog/features/comment/comment-form.client.tsx`
- `apps/calendar/features/calendar/calendar-event-form.tsx`
- `apps/iidx-rank/src/features/checker-filters/checker-filters.tsx` (두 개)
- `apps/trip/features/auth/signup-form.tsx` (두 개)
- `apps/trip/widgets/developer-api/developer-api-settings.tsx` (세 개)

사이트마다 다른 것:

- trip 가입의 약관 링크는 `description`, 동의하지 않은 오류는 `error` 로 넘긴다. 오류는 번역한 문장이다.
- blog 의 자물쇠 아이콘은 `label` 안에 넣는다.

확인할 동작:

- [ ] `checked === true` 로 좁히는 일을 컴포넌트가 한다
- [ ] 약관 링크를 눌러도 체크가 바뀌지 않는다. 링크는 `label` 밖에 둔다
- [ ] 오류가 있으면 `aria-invalid` 와 `aria-describedby` 가 붙는다
- [ ] `onBlur` 와 `disabled` 가 전달된다

목록에서 항목을 고르는 체크박스는 넣지 않는다. `apps/storage/features/storage/file-grid/file-list-row.tsx`, `apps/trip/features/trip-viewer/bookings-panel.tsx`, `apps/trip/features/trip-viewer/schedule-row.tsx` 가 여기에 든다.

## 글자 수 표시

새 파일: `src/shared/ui/character-count.tsx`

```ts
type CharacterCountProps = { length: number; maxLength: number; className?: string }
```

원본 (블록만):

- `apps/blog/features/comment/comment-form.client.tsx`
- `apps/blog/features/editor/editor-title-field.client.tsx`
- `apps/blog/features/log/log-composer.client.tsx`
- `apps/iidx-rank/src/features/board-comment-form/board-comment-form.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`

사이트마다 다른 것:

- 길이는 부르는 쪽이 센다. iidx-rank 댓글은 앞뒤 공백을 뺀 길이, blog 는 입력한 그대로다. `.length` 가 아니라 코드 포인트 수를 넘긴다. 서버의 Zod 검사도 코드 포인트로 센다.

확인할 동작:

- [ ] 한 글자라도 있으면 숫자가 진해진다. blog 세 곳의 지금 동작이다
- [ ] 한도를 넘으면 위험 색이 된다
- [ ] 로그 작성의 바깥 칸과 `data-slot` 은 남기고 안쪽만 바꾼다
- [ ] iidx-rank 의 번역 키 `characterCount` 를 세 언어에서 지운다. 값이 모두 같다

`apps/blog/features/editor/markdown-editor.client.tsx` 의 줄 수와 글자 수는 한도가 없어 넣지 않는다.

## 하나를 고르는 분할 버튼

새 파일: `src/shared/ui/segmented-control.tsx`

```ts
type SegmentedControlProps<T extends string> = Pick<ToggleGroupProps, 'variant' | 'size' | 'disabled' | 'className' | 'aria-label' | 'aria-labelledby'> & { options: readonly { value: T; label: ReactNode; ariaLabel?: string; isDisabled?: boolean }[]; value: T; onChange: (value: T) => void; isFullWidth?: boolean; itemClassName?: string }
```

원본 (파일 전체):

- `apps/scan-cropper/src/shared/ui/segmented-control.tsx` (바탕)
- `apps/iidx-rank/src/features/checker-mode-toggle/checker-mode-toggle.tsx`
- `apps/trip/features/trips/trip-status-filter.tsx`

원본 (블록만):

- `apps/blog/features/editor/editor-publish-fields.client.tsx`
- `apps/iidx-rank/src/features/display-settings/display-settings.tsx`
- `apps/keyboard-studio/widgets/pcb-panel.tsx`
- `apps/keyboard-studio/widgets/plate-panel.tsx`
- `apps/scan-cropper/src/features/save-panel/curve-panel.tsx` (점과 매개변수 전환)
- `apps/scan-cropper/src/features/save-panel/save-panel.tsx` (회전)
- `apps/storage/features/storage/view-toggle.tsx`

사이트마다 다른 것:

- 칸을 똑같이 나누는 곳은 scan-cropper 와 `display-settings` 다. `isFullWidth` 로 켜고 기본값은 내용 폭이다.
- 아이콘만 있는 storage 는 `label` 에 아이콘, `ariaLabel` 에 이름을 준다.
- trip 의 "전체" 는 `null` 이다. 옵션에서는 `all` 로 두고 부르는 쪽에서 되돌린다. 고른 항목의 모양이 아래 선에서 반전으로 바뀐다.
- scan-cropper 의 회전 각도는 숫자다. 문자열로 바꿔 넘기고 받을 때 되돌린다.

확인할 동작:

- [ ] 고른 항목을 다시 누르면 빈 값이 오는데 무시한다
- [ ] `as` 로 타입을 단언하지 않는다. `options` 에서 찾은 값을 넘긴다
- [ ] `variant` 가 `default` 일 때만 터치 영역을 넓힌다. 묶음의 `pointer-coarse:overflow-visible` 과 항목의 `after` 클래스를 함께 넣는다. `flush` 는 막대를 꽉 채우므로 넣지 않는다. 옆 칸의 터치를 가로챈다
- [ ] 보이는 라벨이 있으면 `aria-labelledby` 로 잇는다
- [ ] pcb 화면은 만들지 못한 그림의 항목이 비활성이다
- [ ] scan-cropper 의 직접 만든 버튼 두 곳은 화살표 키로 옮겨 다니는 `radio` 가 된다. 배치와 색이 유지되는지 화면으로 확인한다
- [ ] 결과가 없으면 scan-cropper 의 회전 버튼이 비활성이다

주소가 바뀌는 선택은 `bar-link-group.tsx`, 드롭다운 안은 `radio-menu-group.tsx`, 선택 상자는 `option-select.tsx` 를 쓴다. scan-cropper 의 색 고르기는 여러 줄이라 넓힌 터치 영역이 겹친다. 이 컴포넌트를 쓰지 않고 [캔버스 문서](./canvas-graphics.md)의 `color-range-group.tsx` 로 만든다. iidx-rank 의 글 종류도 여기에 넣지 않는다. [게시판 문서](./community.md)의 작성 폼에서 선택 상자가 된다.

## 처리 중을 보이는 버튼

새 파일: `src/shared/ui/busy-button.tsx`

```ts
type BusyButtonProps = ComponentProps<typeof Button> & { isBusy: boolean; busyLabel?: string; icon?: ReactNode }
```

원본 (파일 전체):

- `apps/blog/features/editor/editor-save-button.client.tsx` (바탕)
- `apps/blog/features/login/login-github-button.client.tsx`
- `apps/blog/features/login/login-sign-out-button.client.tsx`

원본 (블록만):

- `apps/blog/features/comment/comment-form.client.tsx`
- `apps/blog/features/editor/editor-conflict-alert.client.tsx`
- `apps/blog/features/editor/editor-save-alert.client.tsx`
- `apps/blog/features/editor/editor-unconfirmed-create-alert.client.tsx`
- `apps/blog/features/log/log-composer.client.tsx` (두 개)
- `apps/blog/widgets/site-settings/site-settings-form.client.tsx` (두 개)
- `apps/calendar/features/ai-chat/ai-chat-panel.tsx`
- `apps/iidx-rank/src/features/auth-dialog/auth-dialog.tsx` (두 개)
- `apps/iidx-rank/src/features/board-comment-form/board-comment-form.tsx`
- `apps/iidx-rank/src/features/chart-details/chart-details.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` (곡 목록 동기화 두 개)
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-upload.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx` (두 개)
- `apps/keyboard-studio/widgets/pcb-panel.tsx`
- `apps/scan-cropper/src/features/photo-dropzone/photo-dropzone.tsx`
- `apps/scan-cropper/src/features/save-panel/save-panel.tsx` (두 개)
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx` (두 개)
- `apps/storage/features/mypage/profile-card.tsx`
- `apps/trender/features/common/revalidate-button.tsx`
- `apps/trip/features/community/report-dialog.tsx`
- `apps/trip/features/profile/profile-image-field.tsx`
- `apps/trip/features/trip-editor/members-panel.tsx`
- `apps/trip/features/trip-editor/share-panel.tsx` (두 개)
- `apps/trip/features/trips/trip-create-form.tsx`
- `apps/trip/features/trips/trip-empty-state.tsx`
- `apps/trip/features/trips/trip-template-card.tsx`
- `apps/trip/widgets/profile/username-change-widget.tsx`

사이트마다 다른 것:

- 처리 중에 글자를 바꾸는 곳은 `children` 을 그대로 바꾼다. iidx-rank, keyboard-studio, scan-cropper, trip 이다.
- scan-cropper 와 keyboard-studio 는 `Loader2` 를 직접 돌린다. `Spinner` 로 바뀐다.
- `editor-save-button` 의 크기와 글자 숨김은 부르는 쪽이 정하고 파일은 지운다.
- trip 의 `CellButton` 은 지금처럼 글자만 바꾼다. 폼과 대화상자 안의 버튼은 trip 의 ADR-0042 대로 `Button` 을 쓰므로 그 자리는 `BusyButton` 이 된다.

확인할 동작:

- [ ] 처리 중에도 버튼이 포커스를 잃지 않는다. `disabled` 대신 `aria-disabled` 와 `aria-busy` 를 쓴다
- [ ] 처리 중에는 눌러도 `onClick` 이 불리지 않고 폼이 제출되지 않는다
- [ ] 폼의 `onSubmit` 도 처리 중이면 바로 끝낸다. 버튼만 막으면 Enter 와 `requestSubmit()` 을 막지 못한다
- [ ] 처리 중과 다른 이유의 비활성을 나눠 넘긴다. `disabled={!isDirty || isSaving}` 처럼 섞인 곳은 `disabled={!isDirty}` 와 `isBusy={isSaving}` 으로 나눈다. 설정 저장, 댓글, 로그 게시, 프로필 저장이 해당한다
- [ ] Sharpening `Button` 에는 `aria-disabled` 모양이 없다. 흐린 모양과 `cursor-progress` 를 여기서 준다
- [ ] `busyLabel` 이 있으면 `Spinner` 의 이름으로 읽히고 없으면 숨긴다
- [ ] 옮길 이름: "GitHub 로 이동하는 중", "로그아웃하는 중", "이미지 올리는 중", "게시하는 중", "등록 중", "수정 중", storage 의 번역된 진행 이름

버튼이 아닌 진행 표시는 `Spinner` 를 쓴다. `photo-dropzone` 의 큰 아이콘과 `save-panel` 의 "스캔 중" 덮개다. 덮개에는 `role='status'` 가 이미 있으므로 안의 `Spinner` 는 숨긴다.

blog 의 `post-admin-menu` 와 `markdown-editor` 에 있는 두 버튼은 넣지 않는다. 앞은 메뉴를 여는 버튼이라 처리 중에도 열리고, 뒤는 툴팁과 눌림 상태가 있는 편집기 도구 버튼이다. 아이콘만 이름이 있는 `Spinner` 로 바꾸는 지금 방식을 유지한다.

## 제목이 있는 설정 구획

새 파일: 없다. `src/shared/ui/section.tsx` 를 쓴다

속성, 원본, 확인할 동작은 [화면 틀 문서](./shell-navigation.md)의 "구역 제목 막대와 구역" 절에 있다. 여기에는 iidx-rank 의 설정 화면과 홈 패널, 제목 단계만 적는다.

원본:

- `apps/iidx-rank/src/features/profile-settings-section/profile-settings-section.tsx` (삭제. 파일 세 개, 네 곳에서 쓴다)
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel.tsx` (얇은 파일로 남긴다)

사이트마다 다른 것:

- 제목 옆의 배지는 `count`, 오른쪽 버튼은 `end` 로 넘긴다. 이 두 가지를 위한 속성을 따로 만들지 않는다.
- iidx-rank 의 홈 패널은 `src/features/iidx-rank/dashboard-panel/dashboard-panel.tsx` 가 `Section` 을 감싼다. `Section` 의 속성을 그대로 받고, 격자를 채우는 클래스와 본문 여백만 더한다. 머리 줄을 다르게 그려야 하면 이 파일에서만 한다. `Section` 에 머리 줄 클래스를 받는 속성을 추가하지 않는다.
- iidx-rank 의 설정 구획은 머리 줄이 있는 모양으로 바뀐다. 본문 여백은 `contentClassName` 에 `grid gap-4 p-3` 을 넘긴다.

확인할 동작:

- [ ] 제목은 badge, iidx-rank, keyboard-studio 모두 `h2` 다. keyboard-studio 의 `PanelSection` 은 `h3` 였지만 바로 위가 `h1` 이고 옆 구역의 제목이 `h2` 라 단계를 건너뛰었다. `headingTag` 를 넘기지 않는다
- [ ] iidx-rank 의 기록 가져오기 구획은 안의 `h3` 가 구획 제목 `h2` 아래에 온다
- [ ] iidx-rank 설정 구획의 설명은 길다. 390px 에서 줄이 바뀌면 머리 줄이 늘어나고 글이 잘리지 않는다
- [ ] 긴 제목은 잘리고 배지는 잘리지 않는다

## 파일 고르기

새 파일: `src/shared/ui/file-picker-input.tsx`. 여는 버튼은 부르는 쪽의 `Button` 이다

```ts
type FilePickerInputProps = Omit<ComponentProps<'input'>, 'type' | 'value' | 'hidden' | 'className' | 'onChange' | 'onSelect'> & { onSelect: (files: File[]) => void }
```

원본 (파일 전체):

- `apps/blog/features/editor/editor-image-upload-button.client.tsx`

원본 (블록만):

- `apps/blog/features/editor/markdown-editor.client.tsx`
- `apps/blog/features/log/log-composer.client.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-toolbar.tsx`
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-upload.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
- `apps/keyboard-studio/widgets/studio-header.tsx`
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx`
- `apps/storage/widgets/storage/storage-layout.tsx`
- `apps/trip/features/editor/rich-editor.tsx`
- `apps/trip/features/profile/profile-image-field.tsx`
- `apps/trip/features/trip-editor/booking-attachments-field.tsx`
- `apps/trip/features/trip-editor/share-panel.tsx`

사이트마다 다른 것:

- `accept`, `multiple`, `disabled`, `id`, `aria-*`, `data-slot` 은 그대로 전달한다.
- 파일 하나만 받는 곳은 `files[0]` 을 쓴다.
- 형식과 크기 검사, 올리기, 진행 표시는 각 사이트에 남긴다.

확인할 동작:

- [ ] 같은 파일을 다시 골라도 `onSelect` 가 불린다. 고른 뒤 `value` 를 비운다
- [ ] 선택을 취소하면 `onSelect` 가 불리지 않는다
- [ ] 목록을 복사한 뒤에 `value` 를 비운다. 순서가 바뀌면 파일이 사라진다
- [ ] 입력은 `hidden` 으로 통일하고 Tab 순서에 들어가지 않는다
- [ ] iidx-rank 의 사진 선택과 기록 파일 선택은 형식과 용량 안내를 버튼의 `aria-describedby` 로 옮긴다. 숨긴 입력의 설명은 읽히지 않는다
- [ ] 연동 검사가 찾는 `aria-label` 과 `data-slot` 을 입력에 남긴다

## 클립보드 복사와 알림

새 파일: `src/shared/lib/copy-text.ts`

```ts
export const copyText: (text: string, messages: { success: string; error: string }) => Promise<boolean>
```

원본 (블록만):

- `apps/badge/public/client.ts`
- `apps/blog/features/editor/editor-image-tile.client.tsx`
- `apps/blog/features/editor/use-editor-controller.ts`
- `apps/keyboard-studio/widgets/keeb-studio.tsx`
- `apps/keyboard-studio/widgets/studio-header.tsx` (두 개)
- `apps/trip/features/trip-editor/share-panel.tsx`
- `apps/trip/widgets/developer-api/developer-api-settings.tsx`
- `apps/trip/widgets/trip-viewer/public-trip-actions.tsx`

사이트마다 다른 것:

- 복사한 뒤의 일은 돌려받은 값으로 부르는 쪽이 한다.
- trip 의 토큰 화면에는 실패 문구가 없다. 세 언어에 추가한다.

확인할 동작:

- [x] 복사에 실패하면 `false` 를 돌려주고 오류 알림을 띄운다
- [ ] 토큰은 복사에 성공했을 때만 화면에서 사라진다
- [ ] 공유 링크 기록(`trackEvent`)은 성공했을 때만 남는다
- [ ] keyboard-studio 의 잘라 내기는 복사에 성공한 뒤에 글쇠를 지운다. 지킬 점은 [나머지 공통 조각](./other.md)에 있다

## 목록 끝에서 이어 불러오기

새 파일: `src/shared/hooks/use-load-more-sentinel.ts`

```ts
export const useLoadMoreSentinel: (options: { isEnabled: boolean; onLoadMore: () => void }) => RefObject<HTMLDivElement | null>
```

원본 (블록만):

- `apps/blog/features/log/log-feed-end.client.tsx`
- `apps/trender/widgets/article/article-list.tsx`

사이트마다 다른 것:

- `src/shared/ui/infinite-list-end.tsx` 가 이 hook 을 쓴다. 두 사이트는 끝 칸을 통해 쓴다. 끝 칸의 모양은 [목록 문서](./lists-filters.md)를 따른다.
- 다음 목록을 가져오는 방법은 각자 남긴다. blog 는 쪽 번호와 context, trender 는 `useInfiniteQuery` 다.

확인할 동작:

- [ ] 불러오는 중이거나 실패했거나 더 없으면 `isEnabled` 가 `false` 다
- [ ] 실패하면 자동 요청이 멈추고 다시 시도 버튼이 나온다. trender 는 실패한 뒤에도 관찰을 다시 시작해 요청이 되풀이될 수 있었다
- [x] 컴포넌트가 사라지면 관찰을 끊는다

## 알림 토스트 영역

새 파일: 없다. `src/shared/providers/site-providers.client.tsx` 의 속성으로 켠다

```ts
toaster?: ComponentProps<typeof Toaster>
```

원본 (파일 전체):

- `apps/iidx-rank/src/shared/providers/app-toaster.tsx`

원본 (블록만):

- `apps/blog/lib/providers/app-providers.client.tsx`
- `apps/calendar/app/layout.tsx`
- `apps/iidx-rank/src/shared/providers/app-providers.tsx`
- `apps/keyboard-studio/app/layout.tsx`
- `apps/resume/app/[lang]/layout.tsx`
- `apps/scan-cropper/src/app/[locale]/layout.tsx`
- `apps/storage/shared/provider/app-ui-provider.tsx`
- `apps/trender/app/layout.tsx`
- `apps/trip/app/[locale]/layout.tsx`

사이트마다 다른 것:

- 위 가운데: blog, resume, scan-cropper, trender. 오른쪽 아래(기본값): calendar, iidx-rank, keyboard-studio, storage, trip.
- blog 는 머리 줄, storage 는 아래 막대와 겹치지 않게 `offset` 과 `mobileOffset` 을 준다. 상수를 함께 옮긴다.

확인할 동작:

- [ ] 사이트마다 알림의 위치가 전과 같다
- [ ] iidx-rank, scan-cropper, storage, trip 은 영역 이름을 `containerAriaLabel` 로 번역해 넘긴다. iidx-rank 에만 있던 동작이다
- [ ] storage 는 화면에서 언어를 바꾸므로 이름도 함께 바뀐다
- [ ] resume 은 `sonner` 를 직접 쓰던 것을 Sharpening `Toaster` 로 바꾸고 `richColors` 를 뺀다. 효과가 없는 속성이다
- [ ] resume 의 인쇄 화면에 알림이 나오지 않는다

## 빈 상태

새 파일: 없다. `@sharpening/core/components/empty` 를 바로 쓴다

```ts
<Empty title description? icon? action? className? />
```

원본 (파일 전체):

- `apps/calendar/features/calendar/calendar-empty.tsx` (쓰는 곳이 없어 삭제)
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-empty.tsx`

원본 (블록만):

- `apps/blog/widgets/article-list/article-list-empty.client.tsx` (이미 사용)
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-latest.tsx`
- `apps/trip/features/trips/trip-empty-state.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx`
- `apps/trip/widgets/community/comments-widget.tsx`
- `apps/trip/widgets/developer-api/developer-api-settings.tsx`

사이트마다 다른 것:

- 문구와 버튼은 화면마다 다르다. 감싸는 컴포넌트를 만들지 않는다.
- `dashboard-panel-empty` 를 쓰는 곳은 `apps/iidx-rank/src/widgets/home-dashboard` 의 일곱 파일, 여덟 곳이다. 좁은 패널에서는 `className` 으로 높이와 여백을 줄인다.
- trip 의 빈 목록은 지구본이 `icon` 칸보다 크다. 지구본은 위에 따로 두고 제목, 설명, 버튼만 바꾼다. `src/features/trip` 에 남긴다.

확인할 동작:

- [ ] iidx-rank 의 좁은 패널에서 글자가 굵고 커진 것이 칸을 넘지 않는다
- [ ] trip 의 빈 목록은 제목이 `h2` 에서 `p` 로 바뀐다. 바깥 `section` 에 `aria-label` 을 준다
- [ ] iidx-rank 댓글의 "이 쪽에 댓글이 없음" 은 첫 쪽으로 가는 버튼을 유지한다
- [ ] trip 댓글은 불러오는 중과 비어 있음을 구분한다. 원본은 같은 자리에 글자만 바꿔 보였다

## 진행 막대

새 파일: `src/shared/trip/ui/animated-progress.tsx`. 안에서 `@sharpening/core/components/progress` 를 쓴다. 모양과 나머지 확인 항목은 [나머지 공통 조각](./other.md) 의 "trip 의 진행 막대" 절에 있다.

```ts
<Progress value={Math.round(percent)} aria-label={label} className='h-1' />
```

원본 (파일 전체):

- `apps/trip/shared/ui/motion/animated-progress.tsx` (안쪽을 바꾼다)

원본 (블록만):

- `apps/trip/features/intro/intro-showcase.tsx`
- `apps/trip/features/trip-viewer/bookings-panel.tsx`
- `apps/trip/features/trip-viewer/trip-sidebar.tsx`

사이트마다 다른 것:

- 화면에 들어올 때 0 에서 채워지는 효과를 남긴다. 값이 바뀔 때의 전환은 `Progress` 에 있다.
- 채움 색이 전경색에서 `primary` 로 바뀐다.

확인할 동작:

- [ ] 값을 반올림해서 넘긴다. `Progress` 는 받은 값을 그대로 `aria-valuenow` 에 넣는다
- [ ] 세 곳 모두 이름이 있다
- [ ] 전체 개수가 0 이면 0% 다

trip 의 날짜 선택 버튼 안에 있는 막대는 읽히지 않는 장식이라 그대로 둔다.

## 조회 상태를 나누는 홈 패널 (iidx-rank)

새 파일: `src/features/iidx-rank/dashboard-panel/dashboard-query-panel.tsx`

```ts
type DashboardQueryPanelProps<T> = Omit<ComponentProps<typeof DashboardPanel>, 'children'> & { data: T | undefined; isError: boolean; isRetrying: boolean; onRetry: () => void | Promise<unknown>; errorMessage: string; retryLabel: string; loadingLabel: string; loadingClassName?: string; children: (data: T) => ReactNode }
```

원본 (파일 전체):

- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-loading.tsx`

원본 (블록만):

- `apps/iidx-rank/src/widgets/home-dashboard/home-board-panel.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-catalog-panel.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-guest-posts-panel.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-radar-panel.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-records-panel.tsx`

사이트마다 다른 것:

- 오류, 로딩, 본문만 고른다. 빈 상태는 `children` 이 그린다.
- 다른 사이트에는 이런 홈 격자가 없어 사이트 폴더에 둔다.

확인할 동작:

- [ ] `data` 가 있으면 재조회에 실패해도 본문을 보인다
- [ ] `home-records-panel` 은 데이터가 있어도 오류를 보인다. 부르는 쪽이 오류일 때 `data` 를 `undefined` 로 넘긴다
- [ ] `home-catalog-panel` 과 `home-records-panel` 은 조회를 연결하는 widget 으로 남는다

`apps/iidx-rank/src/widgets/home-dashboard/home-profile-panel.tsx` 는 조회 두 개를 겹쳐 쓰므로 넣지 않는다. `load-error.tsx` 와 `loading-region.tsx` 를 직접 쓴다.

## 코드로 찾는 선택 상자 (trip)

새 파일: `src/features/trip/code-combobox/code-combobox.tsx`

```ts
type CodeComboboxProps<T extends string> = { id: string; options: readonly { value: T; label: string; name: string; keywords: readonly string[] }[]; value: string | null; placeholder: string; emptyLabel: string; isInvalid?: boolean; className?: string } & ({ isClearable: true; onChange: (value: T | null) => void } | { isClearable?: false; onChange: (value: T) => void })
```

원본:

- `apps/trip/shared/ui/combobox.tsx`
- `apps/trip/features/trips/country-combobox.tsx`
- `apps/trip/features/trip-editor/airport-combobox.tsx`

사이트마다 다른 것:

- 나라는 비울 수 없고 공항은 지우기 버튼이 있다.
- 두 파일은 옵션 만들기와 문구만 가진 채 남는다.
- Sharpening `Combobox` 는 빈 결과 문구가 한국어로 고정돼 있고 `label` 만 검색해 쓰지 못한다. `@base-ui/react` 를 쓰는 곳을 이 파일로 한정한다.

확인할 동작:

- [ ] 나라는 코드, 표시 이름, 영어 이름으로 찾는다. 공항은 코드, 이름, 도시로 찾는다
- [ ] 공항의 목록에는 "이름(도시)" 가 보인다. 도시가 없으면 이름만 보인다
- [ ] 나라를 지울 수 없다
- [ ] `apps/trip/tests/features/trip-editor/airport-combobox.test.tsx` 와 `apps/trip/tests/features/trip-editor/basics-form.test.tsx` 를 옮겨 통과시킨다

## 태그와 카테고리 선택 (blog)

새 파일: `src/features/blog/option-combobox/option-combobox.tsx`

```ts
type OptionComboboxProps = { trigger: ReactElement; listboxId: string; options: readonly { value: number; label: ReactNode; searchText: string; count: number }[]; selectedValues: readonly number[]; labels: { list: string; search: string; empty: string }; isMultiple?: boolean; maxSelected?: number; isQueryKept?: boolean; footer?: ReactNode; contentClassName?: string; onSelect: (value: number) => void; onCreate?: (label: string) => void }
```

원본 (파일 전체):

- `apps/blog/features/editor/creatable-combobox.client.tsx` (바탕)
- `apps/blog/features/article-list/article-tag-picker.client.tsx`

원본 (블록만):

- `apps/blog/features/editor/editor-category-field.client.tsx`
- `apps/blog/features/editor/editor-tag-field.client.tsx`

사이트마다 다른 것:

- 새로 만들기, 선택 상한, 아래 줄은 선택 속성이다. `onCreate` 가 없으면 추가 행을 그리지 않는다.
- 편집기는 고르면 검색어를 지운다. 글 목록의 태그 필터는 남겨 여러 개를 이어서 고른다. `isQueryKept` 로 정한다.
- 글 목록의 선택 개수와 선택 해제는 `footer` 로 넘긴다.
- 다른 사이트가 쓰게 되면 `src/features/option-combobox/` 로 올린다.

확인할 동작:

- [ ] 화살표 키로 옮기고 Enter 로 고른다. 태그 필터에도 생긴다
- [ ] 한글을 조합하는 중의 Enter 는 무시한다
- [ ] 여는 버튼에 `role='combobox'`, `id`, `ref`, `aria-invalid`, `aria-describedby`, `aria-controls` 가 있다. 목록의 id 를 `listboxId` 로 받는 이유다
- [ ] 상한에 닿으면 고르지 않은 항목이 비활성이고 화살표와 Enter 가 건너뛴다
- [ ] 하나만 고르는 카테고리는 고르면 닫힌다
- [ ] 같은 이름이 이미 있으면 추가 행이 나오지 않는다
- [ ] 글 목록의 `data-picker` 표시를 유지한다

## 확정형 숫자 입력 (keyboard-studio)

새 파일: `src/features/keyboard-studio/number-field/number-field.tsx`

```ts
type NumberFieldProps = { label: string; value: number | null; step: number; min?: number; max?: number; unit?: string; fractionDigits?: number; placeholder?: string; disabled?: boolean; className?: string; onCommit: (value: number) => void; onClear?: () => void }
```

원본 (블록만):

- `apps/keyboard-studio/features/keyboard/key-position-fields.tsx`
- `apps/keyboard-studio/features/keyboard/key-rotation-fields.tsx`
- `apps/keyboard-studio/widgets/pcb-panel.tsx` (다이오드 간격 두 칸)
- `apps/keyboard-studio/widgets/plate-panel.tsx` (`NumberField`, `OverrideField`)

사이트마다 다른 것:

- 편집 중인 글자는 `null` 이면 바깥 값을 보이는 방식으로 둔다. 값이 바뀔 때 `key` 로 다시 만들 필요가 없다.
- 단위가 있는 칸은 `unit`, 비우면 기본값으로 돌아가는 칸은 `onClear` 를 넘긴다.
- `fractionDigits` 가 없으면 `formatNumeric` 으로 보인다.

확인할 동작:

- [ ] blur 와 Enter 에서만 확정한다
- [ ] 값이 같으면 `onCommit` 을 부르지 않는다. 되돌리기 기록에 같은 값이 쌓이지 않는다
- [ ] 범위를 벗어나면 가까운 끝 값으로 맞춘다
- [ ] `type='number'` 는 숫자가 아닌 글자를 빈 값으로 준다. `validity.badInput` 이면 이전 값으로 되돌리고 `onClear` 를 부르지 않는다
- [ ] `onClear` 가 없는 칸을 비우면 이전 값으로 돌아간다
- [ ] 다이오드 간격에 "-" 나 "0." 을 치는 도중에 값이 0 이 되지 않는다
- [ ] 모든 칸의 라벨이 입력과 이어진다. 라벨을 누르면 입력에 포커스가 간다
- [ ] `apps/keyboard-studio/lib/kle-field.test.ts` 가 지키는 해석과 범위 함수를 그대로 쓴다

`apps/keyboard-studio/widgets/layout-panel.tsx` 의 이동 값은 적용 버튼으로 확정하므로 넣지 않는다.

## 고칠 수 있는 문자열 목록 (웹 이력서)

새 파일: `src/features/web-resume/editable-item-list.tsx`

```ts
type EditableItemListProps = { items: string[]; variant: 'badge' | 'text'; edit?: { onItemsChange: (items: string[]) => void } }
```

원본:

- `apps/resume/features/common/section-badge.tsx`
- `apps/resume/features/resume/skill-list.tsx`

사이트마다 다른 것:

- 배지 모양은 테두리 칸이고 줄을 바꾸지 않는다. 글자 모양은 줄을 바꾼다. 클래스를 `variant` 표로 나눈다.

확인할 동작:

- [ ] `ul` 과 `li` 로 통일한다. `apps/resume/features/resume/section.tsx` 에서 목록을 감싼 `span` 은 `div` 로 바꾼다
- [ ] 항목의 `key` 는 순서와 값을 함께 쓴다. `contentEditable` 은 값이 바뀔 때 다시 만들어야 화면과 상태가 어긋나지 않는다
- [ ] 인쇄 PDF 의 배치가 전과 같다

## 합치지 않는 것

앞의 경로가 옮긴 뒤의 자리다. 옮기지 않는 것은 원본 경로만 적었다.

- 편집기 미리보기의 오류 경계(`src/features/blog/editor/editor-preview-boundary.client.tsx`, 원본 `apps/blog/features/editor/editor-preview-boundary.client.tsx`): 본문을 고치면 스스로 복구한다. Next 의 `catchError` 는 값이 바뀔 때 복구하는 기능이 없다.
- calendar 의 오류 경계(`apps/calendar/features/calendar/calendar-error-boundary.tsx`): 옮기지 않고 지운다. 같은 경로의 `error.tsx` 가 같은 화면을 그리고 데이터도 다시 가져온다. 오류 문구가 "불러오지 못함" 쪽으로 바뀐다.
- 화면별 로딩 뼈대(`src/widgets/iidx-rank/home-dashboard/home-dashboard-skeleton.tsx`, `src/features/trip/trip-editor/trip-editor-skeleton.tsx`, 원본은 "로딩 구역" 절에 있다): 자기 화면의 배치를 본뜬 것이다. 바깥 틀만 `loading-region.tsx` 로 바꾼다.
- 길게 누르기 안내(`src/features/iidx-rank/checker-touch-hint/checker-touch-hint.tsx`, 원본 `apps/iidx-rank/src/features/checker-touch-hint/checker-touch-hint.tsx`): 쓰는 곳이 하나이고 알림이 아니라 `note` 다.
- 여행 공개 전환(`src/features/trip/trip-viewer/trip-visibility-toggle.tsx`, 원본 `apps/trip/features/trip-viewer/trip-visibility-toggle.tsx`): 머리 줄의 도구 칸이다. 상태를 `aria-live` 로 알리고 좁은 화면에서 글자를 숨긴다. 테스트 `apps/trip/tests/features/trip-viewer/trip-visibility-toggle.test.tsx` 를 함께 옮긴다.
- 편집 중인 글의 브라우저 백업(`src/features/blog/editor/editor-backup-storage.ts`, 원본 `apps/blog/features/editor/editor-backup-storage.ts`): 쓰는 곳이 하나다. 저장 키 접두사 `bblog:editor-backup:` 을 바꾸지 않는다. 바꾸면 남아 있는 백업을 읽지 못한다.
- 사이트 설정 폼(`src/features/site-settings-form/`, 원본은 아래에 있다): 한 벌을 관리 화면과 함께 쓴다. 다른 폼과는 합치지 않는다. 순서 바꾸기와 삭제 예정 표시가 이 폼의 값에 묶여 있다. 옮길 때 아래를 확인한다.
- trip 의 편집 폼 틀(`src/features/trip/form/`, 원본 `apps/trip/features/trip-editor/editor-form-shell.tsx`, `apps/trip/features/trip-editor/editor-save-bar.tsx`, `apps/trip/features/trip-editor/editor-form.ts`): 아홉 폼이 쓰고 다른 사이트에는 아래에 붙는 저장 줄이 없다. 옮길 때 아래를 확인한다.
- 배지 이미지 미리보기(`src/features/badge/preview-stage/preview-stage.tsx`, 원본 `apps/badge/components/preview-stage.tsx`): 원본이 `hono/jsx` 다. 새 시안에 맞춰 다시 쓰고 `load-error.tsx` 와 `Skeleton` 을 쓴다.
- 이력서 편집 조작(`src/features/web-resume/edit-icon-button.tsx`, `src/features/web-resume/editable-text.tsx`, 원본 `apps/resume/features/edit/edit-icon-button.tsx`, `apps/resume/features/edit/editable-text.tsx`): 이력서 데이터 전용이라 `web-resume` 안에 둔다. gumyo 와 resume 이 함께 쓰는 이력서 조각이 이 두 파일을 가져온다. 편집 시작, 저장, 취소 버튼은 resume 화면에만 있어 `src/widgets/resume/resume-edit-controls/resume-edit-controls.tsx`(원본 `apps/resume/widgets/resume-edit-controls.tsx`)에 둔다. 배치는 유지한다. 옮길 때 아래를 확인한다.
- storage 상세 정보의 공개 스위치(`apps/storage/features/storage/file-detail-body.tsx`): 이름과 값 표의 한 줄이라 `switch-field.tsx` 로 바꾸지 않는다.
- 종류 삭제 대화상자(`apps/trip/features/trip-editor/kinds-form.tsx`): 본문에 선택 상자가 있어 `confirm-dialog.tsx` 로 바꾸지 않는다.
- calendar 의 그룹 대화상자(`apps/calendar/features/calendar/calendar-sidebar.tsx`)와 trip 의 주소 대화상자(`apps/trip/features/editor/rich-editor-url-dialog.tsx`): 색 선택과 주소 검증이 있어 `name-dialog.tsx` 와 합치지 않는다.

사이트 설정 폼:

- [ ] 원본 일곱 개를 모두 `src/features/site-settings-form/` 으로 옮긴다. 파일 이름은 그대로 둔다. `src/widgets/blog/` 에 남기면 공통 폼이 사이트 폴더를 가져오게 된다
    - `apps/blog/widgets/site-settings/site-settings-form.client.tsx`
    - `apps/blog/widgets/site-settings/site-link-section-editor.client.tsx`
    - `apps/blog/widgets/site-settings/site-profile-section-editor.client.tsx`
    - `apps/blog/features/site-settings/site-link-row-editor.client.tsx`
    - `apps/blog/features/site-settings/site-link-icon-select.client.tsx`
    - `apps/blog/features/site-settings/site-profile-field-row.tsx`
    - `apps/blog/features/site-settings/site-settings-form.schema.ts`
- [ ] 저장과 다시 불러오기는 부르는 화면이 넘긴다. 폼에서 `src/entities` 의 action 과 조회 함수를 부르지 않는다
- [ ] 제목 막대, 구역 막대, 칸 폭, 시각 표시는 `src/shared` 의 공통 파일을 쓴다. `src/features/blog` 와 `src/shared/blog` 를 가져오지 않는다
- [ ] 기본 프로필 값 `DEFAULT_SITE_PROFILE` 은 `src/entities/site-settings/site-settings.constant.ts` 에 둔다. 원본은 `apps/blog/entities/owner.constant.ts` 에 있고, 사이트 설정 조회와 이 폼의 스키마가 함께 쓴다
- [ ] 가로 세 칸인 프로필 행은 `form-field.tsx` 로 바꾸지 않고 오류만 `FieldError` 로 그린다

trip 의 편집 폼 틀:

- [ ] `editor-form-shell.tsx`, `editor-save-bar.tsx`, `editor-form.ts`, `use-submit-shortcut.ts` 를 함께 옮긴다. 게시글 폼과 프로필 폼도 이 폴더를 쓴다
- [ ] 저장 단축키는 처리 중이거나 바뀐 것이 없으면 제출하지 않는다. 원본은 저장 버튼이 잠겨 있어도 제출했다
- [ ] 단축키 표시는 Mac 이 아니면 Ctrl 이다. `src/shared/hooks/use-is-mac-platform.ts` 를 쓴다
- [ ] `EDITOR_INPUT_CLASS` 는 `Input` 의 기본 높이와 같으므로 15개 파일에서 지운다
- [ ] `AIRPORT_CODE_OPTION` 은 항공편 폼 옆으로 옮긴다

이력서 편집 조작:

- [ ] `EditableText` 는 값이 바뀐 때만 `onCommit` 을 부른다
- [ ] `EditableText` 에 `role='textbox'` 와 이름을 준다. `label: string` 속성을 추가하고 부르는 곳마다 넘긴다
- [ ] 쓰는 곳이 없는 `allowNewline` 을 지운다
- [ ] `EditIconButton` 을 Sharpening `Button` 으로 바꿔도 크기는 20px 이고 줄 높이가 바뀌지 않는다. 터치 영역은 이웃한 버튼과 겹치지 않게 줄인다
- [ ] 편집 버튼은 인쇄에 나오지 않는다
