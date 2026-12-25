# 게시글, 댓글, 반응의 공통화

기준일: 2026-12-25. blog, iidx-rank, trip, trender 에 나뉘어 있는 게시판, 댓글, 좋아요와 북마크, 차단과 blog 의 글, 로그, 사이트 설정 데이터를 앱 하나로 합칠 때 무엇을 어떻게 합치는지 적는다. 파일 이름과 폴더 규칙은 [구조 문서](../structure.md) 를 따른다. 구조 문서와 다르면 구조 문서가 맞다.

코드를 읽고 정한 내용이다. 화면과 테스트는 실행하지 않았다.

## 읽는 법

- "원본" 은 지금 레포에 있는 경로다. 한 파일이 여러 절에 나오면 그 파일을 나눠 옮긴다는 뜻이다.
- "잃기 쉬운 동작" 은 합친 뒤 하나씩 확인하고 체크한다. 원본에 없던 동작을 새로 얻는 항목도 섞여 있다.
- 공통 컴포넌트는 번역 함수를 부르지 않는다. 문구는 모두 속성으로 받는다.
- `features` 는 데이터를 읽거나 바꾸지 않는다. 조회, 저장, 이동, 알림은 `widgets` 가 맡는다.
- 테스트는 원본과 함께 옮긴다. 자리는 `tests/<레이어>/<사이트 또는 공통 이름>/` 이다.

아래 파일은 다른 문서에도 나온다. 파일은 하나만 만들고 두 문서의 확인 항목을 함께 본다. 여기에는 커뮤니티 코드에서 볼 것만 적었다.

| 파일 | 함께 볼 문서 |
| --- | --- |
| `src/shared/ui/confirm-dialog.tsx` | `forms-feedback.md` |
| `src/shared/ui/load-error.tsx`, `src/shared/ui/retry-button.tsx` | `forms-feedback.md`, `lists-filters.md` |
| `src/shared/hooks/use-unsaved-changes-warning.ts` | `forms-feedback.md`, `date-format-hooks.md` |
| `src/shared/ui/page-nav.tsx`, `src/shared/lib/pagination.ts` | `lists-filters.md` |
| `src/shared/ui/bar-link-group.tsx`, `src/shared/ui/fact-tiles.tsx` | `lists-filters.md` |
| `src/shared/ui/user-avatar.tsx`, `src/shared/ui/author-chip.tsx` | `profile-user.md` |
| `src/shared/ui/timestamp.tsx`, `src/shared/hooks/use-stored-value.ts` | `date-format-hooks.md` |
| `src/shared/server/route-handler.ts` | `api-client.md`, `server-infra.md` |
| `src/shared/server/trusted-origin.ts`, `src/shared/server/with-session.ts` | `auth-session.md` |
| `src/shared/query/optimistic-mutation.ts`, `src/shared/query/query-key.ts` | `api-client.md` |
| `src/features/rich-text/rich-text-editor.tsx` | `rich-content.md` |

## 만드는 순서

1. 화면이 없는 것: 쪽 정보, 권한, 오류와 route 틀, 낙관적 갱신, 알림 mutation, 저장소 구독, 이탈 경고
2. 공통 UI: 아바타, 작성자 한 줄, 시각, 확인 대화상자, 더보기 메뉴, 조회 실패, 쪽 이동
3. 블로그 데이터: 글, 댓글, 카테고리, 태그, 로그, 사이트 설정
4. 댓글: 한 줄, 입력 폼, 로그인 안내, 관리 메뉴
5. 게시판: 글 행, 압축 행, 머리글, 차단 목록, 반응 버튼
6. 글 작성 폼. 공통 편집기 `src/features/rich-text/rich-text-editor.tsx` 가 먼저 있어야 한다

구조 문서의 단계로는 1번이 4단계, 2번이 5단계, 3번이 6단계, 4번이 8단계, 5번과 6번이 9단계다.

## 화면이 바뀌어 먼저 정할 것

| 정할 것 | 추천 |
| --- | --- |
| 댓글 본문의 위치 | 아바타 오른쪽 열 |
| trip 댓글의 신고, 차단, 삭제 자리 | 더보기 메뉴 |
| iidx-rank 글 종류의 모양 | 선택 상자 |
| iidx-rank 의 언어별 날짜 표기 | 유지 |

- blog 는 본문을 아바타 오른쪽 열에 두고, iidx-rank 와 trip 은 작성자 줄 아래에 전체 폭으로 둔다. Sharpening 의 `CommentThread` 는 blog 와 같은 배치다.
- trip 의 신고, 차단, 삭제는 지금 바로 보이는 버튼이다. 메뉴로 옮기면 한 번 더 눌러야 한다.
- iidx-rank 의 글 종류는 두 값을 고르는 `ToggleGroup` 이다. trip 의 여행 연결과 한 칸으로 합치면 선택 상자가 된다.

## 댓글 한 줄

새 파일: `src/features/comment/comment-item.tsx`

원본:

- `apps/blog/features/comment/comment-item.client.tsx`
- `apps/blog/features/comment/comment-view.type.ts`
- `apps/iidx-rank/src/widgets/board-post/board-comment-item.tsx`
- `apps/trip/features/community/comment-item.tsx`
- `apps/trip/features/community/comment-list.tsx`

```ts
type CommentItemProps = { avatar: ReactNode; author: ReactNode; timestamp: ReactNode; badges?: ReactNode; actions?: ReactNode; className?: string; children: ReactNode }
```

바깥은 `article` 로 그리고 `li` 는 부르는 쪽이 둔다. trip 은 같은 `li` 에 답글 폼과 답글 목록이 들어간다. `AuthorChip` 은 아바타, 이름, 시각이 한 덩어리라 여기서 쓰지 않고 셋을 따로 받는다. 본문은 `src/shared/ui/plain-text.tsx` 로 그려 `children` 으로 넘긴다.

속성으로 받을 것:

- `author`: blog 는 이름, iidx-rank 는 프로필과 차단 메뉴가 열리는 이름, trip 은 프로필 링크
- `badges`: blog 의 작성자 표시와 비밀 배지, trip 의 채택 배지
- `timestamp`: 시각. blog 는 "수정됨" 까지 넣는다
- `actions`: 작성자 줄 오른쪽의 버튼과 메뉴
- `children`: 본문. blog 는 수정할 때 입력 폼을 넣고, trip 은 본문 아래에 답글과 채택 버튼 줄을 함께 넣는다

권한 계산과 문구, 수정 중인지와 삭제 확인을 여는 상태는 사이트에 남긴다. trip 의 답글 묶음은 `src/features/trip/comment/comment-list.tsx` 에 둔다. `comment-view.type.ts` 는 쓰는 곳이 없어지므로 지운다.

잃기 쉬운 동작:

- [ ] 댓글 목록은 `ul` 과 `li` 다. blog 목록의 이름은 "댓글" 이다. hub 저장소의 브라우저 시험이 이 이름과 `listitem` 으로 댓글을 찾는다
- [ ] blog 의 버튼 이름 "댓글 수정", "댓글 삭제", "<이름> 님의 댓글 관리" 가 그대로다. 같은 시험이 쓴다
- [ ] blog 의 마지막 댓글 아래에 선이 두 겹으로 보이지 않는다. `src/shared/ui/line-clip-frame.tsx` 와 목록의 `-mb-px`, 항목의 `border-b` 가 함께 있어야 한다
- [ ] blog 의 수정과 삭제 버튼은 본인에게만, 관리 메뉴는 관리자에게 남의 댓글에만 보인다. 로그인한 사람의 댓글 목록을 받은 뒤에 나타난다
- [ ] blog 의 볼 수 없는 비밀 댓글은 본문 대신 "비밀글입니다." 로 보인다
- [ ] blog 의 버튼 간격은 터치 기기에서 넓어진다
- [ ] iidx-rank 는 지우는 중인 댓글의 버튼만 잠근다
- [ ] trip 의 지운 댓글은 남은 답글이 있을 때만 자리를 남기고 대체 문구를 보인다. 동작 버튼은 없다
- [ ] trip 의 답글은 한 단계만 있고 답글에는 답글 버튼이 없다. 자기 댓글에는 신고와 차단이 없다
- [ ] trip 의 이름은 프로필 링크다. 사용자명이 없으면 글자만 보인다
- [ ] 긴 주소가 있는 댓글이 화면 밖으로 넘치지 않는다

## 댓글 입력 폼

새 파일: `src/features/comment/comment-form.tsx`

원본:

- `apps/blog/features/comment/comment-form.client.tsx`
- `apps/blog/features/comment/comment-form-schema.ts`
- `apps/iidx-rank/src/features/board-comment-form/board-comment-form.tsx`
- `apps/trip/features/community/comment-form.tsx`

```ts
type CommentFormProps = {
    id: string
    labels: { field: string; placeholder: string; submit: string; submitting: string; cancel?: string; required: string; tooLong: string }
    maxLength: number
    defaultValue?: string
    rows?: number
    isLabelVisible?: boolean
    submitError?: string
    options?: (isSubmitting: boolean) => ReactNode
    className?: string
    onSubmit: (body: string) => Promise<boolean>
    onCancel?: () => void
}
```

react-hook-form 과 `Controller` 로 만든다. `register` 는 쓰지 않는다. `reset` 뒤에 React Compiler 와 함께 쓰면 값이 전송되지 않는 문제를 trip 에서 겪었다. 글자 수는 `src/shared/ui/character-count.tsx` 를 쓴다. iidx-rank 의 번역 키 `characterCount` 는 세 언어의 값이 같아 필요 없다.

속성으로 받을 것:

- `maxLength`: blog 5000, iidx-rank 1000, trip 2000
- `rows` 와 `className`: blog 는 새 댓글 4줄, 수정 3줄이고 최소 높이가 있다
- `isLabelVisible`: iidx-rank 만 라벨을 화면에 보인다. 나머지는 화면 낭독기에만 읽힌다
- `options`: blog 의 비밀 댓글 체크박스. 값은 blog 가 갖는다
- `submitError`: 서버가 거절한 이유를 폼 안에 보일 때 넘긴다. iidx-rank 가 쓴다

세 폼의 다른 규칙은 이렇게 맞춘다.

- 길이는 앞뒤 공백을 뺀 값으로 센다. 넘친 글은 자르지 않고 표시한 뒤 저장을 막는다.
- 저장에 성공하면 입력을 비운다. `onCancel` 이 있으면 비우지 않는다. 수정 폼은 부르는 쪽이 닫는다.
- 저장에 실패하면 입력을 남긴다.

잃기 쉬운 동작:

- [ ] 너무 길 때와 비었을 때의 오류 문장이 입력란 아래에 나오고 `aria-describedby` 로 이어진다. 색과 `aria-invalid` 만으로 대신하지 않는다
- [ ] iidx-rank 의 작성 횟수 제한 같은 서버 오류가 폼 안에 남는다
- [ ] blog 의 비밀 댓글 체크박스는 저장하는 동안 잠긴다. 저장한 뒤에는 풀린다
- [ ] 저장하는 동안 저장 버튼이 잠기고 입력란을 고칠 수 없다. trip 의 입력란에는 새로 생긴다
- [ ] 비어 있으면 저장 버튼이 잠긴다
- [ ] blog 의 입력란 이름 "댓글", 체크박스 이름 "비밀 댓글", 수정 폼의 버튼 이름 "수정" 이 그대로다. hub 저장소의 브라우저 시험이 쓴다
- [ ] 1자 이상이면 글자 수가 진하게, 한도를 넘으면 경고 색으로 보인다
- [ ] iPhone 에서 입력란을 눌러도 화면이 확대되지 않는다. `src/shared/styles/mobile-input.css` 가 필요하다
- [ ] iidx-rank 와 trip 에서 폼을 비우려고 `key` 를 바꾸던 코드를 지웠다

## 댓글 로그인 안내

새 파일: `src/features/comment/comment-sign-in-prompt.tsx`

원본:

- `apps/blog/features/comment/comment-sign-in-prompt.client.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx` 의 비로그인 칸
- `apps/trip/widgets/community/comments-widget.tsx` 의 비로그인 칸

```ts
type CommentSignInPromptProps = { title?: string; description?: string; action: ReactNode; className?: string }
```

속성으로 받을 것:

- `action`: blog 는 GitHub 로그인을 바로 시작하는 링크, iidx-rank 는 로그인 대화상자를 여는 버튼, trip 은 돌아올 주소가 붙은 로그인 링크
- `title`: trip 은 문구 없이 링크 하나뿐이라 넘기지 않아도 되게 한다
- `className`: blog 의 최소 높이

blog 의 로그인 호출과 세션 갱신은 버튼과 함께 `src/widgets/blog/comment/` 로 올린다.

잃기 쉬운 동작:

- [ ] blog 의 자리표시, 로그인 안내, 입력 폼의 최소 높이가 같다. 세션을 확인하는 동안 아래 내용이 밀리지 않는다
- [ ] blog 의 버튼을 보조 키와 함께 누르거나 가운데 버튼으로 누르면 `/login` 링크로 동작한다
- [ ] blog 의 로그인을 시작하지 못하면 알림이 나온다
- [ ] 로그인한 뒤 blog 는 그 글의 댓글 자리로, trip 은 그 글로 돌아온다

## 확인 대화상자

새 파일: `src/shared/ui/confirm-dialog.tsx`

원본:

- `apps/scan-cropper/src/shared/ui/confirm-dialog.tsx` (바탕)
- `apps/blog/features/editor/editor-confirm-dialog.client.tsx` (처리 중 상태의 기준)
- `apps/blog/features/comment/comment-delete-dialog.client.tsx`
- `apps/blog/features/log/log-entry-delete.client.tsx`
- `apps/blog/features/post-detail/post-admin-menu.client.tsx`
- `apps/iidx-rank/src/features/board-delete-button/board-delete-button.tsx`
- `apps/iidx-rank/src/features/board-cancel-button/board-cancel-button.tsx`
- `apps/iidx-rank/src/features/user-name-menu/user-name-menu.tsx`
- `apps/trip/widgets/community/comments-widget.tsx` 의 세 개
- `apps/trip/widgets/community/post-detail-widget.tsx` 의 두 개
- `apps/trip/widgets/profile/profile-moderation-widget.tsx`

다른 묶음의 원본은 `forms-feedback.md` 에 있다.

```ts
type ConfirmDialogProps = {
    title: string
    description: ReactNode
    cancelLabel: string
    confirmLabel: string
    pendingLabel?: string
    isDestructive?: boolean
    onConfirm: () => void | boolean | Promise<void | boolean>
    onCloseAutoFocus?: (event: Event) => void
} & ({ trigger: ReactElement } | { open: boolean; onOpenChange: (open: boolean) => void })
```

닫히는 규칙은 `onConfirm` 의 결과로 정한다.

- 바로 끝나는 함수면 누르는 즉시 닫힌다.
- `Promise` 면 끝날 때까지 열어 두고 버튼을 잠근다. `false` 를 돌려주거나 오류가 나면 열린 채 잠금만 푼다. 그 밖에는 닫는다.
- `onConfirm` 은 `useTransition` 안에서 실행한다. 지운 뒤 다른 화면으로 옮길 때까지 잠겨 있게 하려는 것이다.

`pendingLabel` 은 진행 표시의 이름이다. Sharpening 의 `Spinner` 는 기본 이름이 한국어라 번역한 문구를 넘긴다. 기본은 위험 모양이고 지우는 일이 아니면 `isDestructive` 로 끈다. trip 의 댓글 채택과 글 작성 폼의 취소가 여기에 든다.

속성으로 받을 것은 문구, 위험 모양, 여는 방법(`trigger` 또는 `open`)이다. iidx-rank 의 `BoardDeleteButton` 은 버튼 모양만 가진 파일로 남긴다. 이 파일의 `onConfirm` 과 `UserNameMenu` 의 `onBlock` 은 `() => Promise<boolean>` 으로 바꾼다. 지금은 끝난 시점을 알 수 없어 누르는 즉시 닫힌다.

잃기 쉬운 동작:

- [ ] 처리하는 동안 Esc 와 취소로 닫히지 않는다. trip 에는 새로 생긴다
- [ ] 처리하는 동안 진행 표시가 보이고 그 이름이 화면의 언어로 읽힌다
- [ ] 여는 버튼에 `aria-haspopup` 과 `aria-expanded` 가 있다. iidx-rank 의 삭제와 취소 버튼은 `trigger` 로 넘긴다
- [ ] 닫은 뒤 포커스가 연 버튼으로 돌아온다
- [ ] 글을 지우면 목록으로 이동할 때까지 버튼이 잠겨 있다. blog 와 iidx-rank 가 해당한다
- [ ] blog 의 댓글과 글은 삭제에 실패하면 창이 닫히고 알림이 나온다
- [ ] blog 의 로그 삭제 버튼은 관리자에게만 보이고, 지우면 목록에서 바로 빠진다
- [ ] 확인 버튼의 이름이 "삭제" 다. hub 저장소의 브라우저 시험이 쓴다

## 더보기 메뉴

새 파일: `src/shared/ui/action-menu.tsx`

원본:

- `apps/blog/features/comment/comment-manage-menu.client.tsx`
- `apps/blog/features/post-detail/post-admin-menu.client.tsx`
- `apps/trip/features/community/comment-item.tsx`
- `apps/trip/features/trips/trip-row.tsx`

```ts
type ActionMenuItem = { key: string; label: string; icon: LucideIcon; isDestructive?: boolean; isDisabled?: boolean } & ({ href: string } | { onSelect: () => void })
type ActionMenuProps = { trigger: ReactElement; label?: ReactNode; items: readonly ActionMenuItem[]; linkComponent?: ElementType; contentClassName?: string }
```

- 링크 항목은 `DropdownMenuItem asChild` 로 그린다. 언어 접두어가 붙는 trip 은 `src/shared/i18n/navigation.ts` 의 링크를 `linkComponent` 로 넘긴다.
- 위험 항목 앞에 구분선을 넣는다. 앞에 다른 항목이 없으면 넣지 않는다.
- `modal={false}` 를 기본으로 한다.

속성으로 받을 것은 여는 버튼, 메뉴 제목, 항목이다. trip 댓글은 메뉴 버튼의 이름을 세 언어로 새로 만든다.

잃기 쉬운 동작:

- [ ] blog 의 메뉴 제목 "관리" 와 "글 관리 #번호" 가 보인다
- [ ] 위험 항목은 포커스가 갔을 때도 위험 색이다
- [ ] trip 의 여행 목록에서 열기와 편집은 링크다. 새 탭으로 열 수 있다
- [ ] trip 의 삭제 항목 앞에 구분선이 있다
- [ ] trip 의 메뉴 버튼은 행 전체 링크보다 위에 있어 눌린다
- [ ] 메뉴에서 확인 대화상자를 열고 닫아도 화면이 잠긴 채로 남지 않는다

## 댓글 관리 메뉴

새 파일: `src/features/comment/comment-manage-menu.client.tsx`

원본: `apps/blog/features/comment/comment-manage-menu.client.tsx`

```ts
type CommentManageMenuProps = { label: string; isSecret: boolean; isBusy: boolean; onMakeSecret: () => void; onMakePublic?: () => void; onRequestDelete: () => void }
```

`ActionMenu` 로 만들고 blog 와 관리 화면이 함께 쓴다. `label` 은 여는 버튼의 이름이다. blog 는 비밀로 바꾸기만 한다. hub 의 관리 화면은 다시 공개하기도 하므로 `onMakePublic` 을 넘겼을 때만 그 항목을 보인다.

잃기 쉬운 동작:

- [ ] blog 에서 이미 비밀인 댓글에는 삭제만 보인다
- [ ] 처리하는 동안 여는 버튼이 잠긴다
- [ ] 항목 이름 "비밀로 전환", "삭제" 가 그대로다. hub 저장소의 브라우저 시험이 쓴다
- [ ] 관리 화면에서 다시 공개할 때, 작성자가 비밀로 쓴 댓글일 수 있다고 묻는다. 관리자가 숨긴 것과 작성자가 고른 비밀은 같은 값이다

## 글 관리 메뉴

새 파일: `src/features/post-flags/post-flags.tsx`, `src/widgets/post/post-admin-menu.client.tsx`

원본:

- `apps/blog/features/post-detail/post-admin-menu.client.tsx`
- `apps/blog/features/post-detail/post-detail.constant.ts`

```ts
type PostFlagsProps = { postId: number; flags: z.infer<typeof postFlagsSchema>; pendingFlag: 'isNotice' | 'isComment' | 'isHide' | null; extraItems?: readonly ActionMenuItem[]; onToggle: (flag: 'isNotice' | 'isComment' | 'isHide') => void; onRequestDelete: () => void }
type PostAdminMenuProps = { postId: number; initialFlags: z.infer<typeof postFlagsSchema>; commentCount: number; deletedRedirectPath?: string; hiddenRedirectPath?: string; extraItems?: readonly ActionMenuItem[] }
```

`post-flags.tsx` 는 값과 콜백만 받아 메뉴를 그린다. `post-admin-menu.client.tsx` 가 action 호출, 알림, 삭제 확인, 이동을 맡는다. 공통 파일은 blog 폴더를 가져올 수 없으므로 이동할 주소를 속성으로 받는다. 오류와 성공 문구 표는 이 widget 옆으로 옮긴다.

속성으로 받을 것:

- `deletedRedirectPath`: blog 는 글 목록. 관리 화면은 넘기지 않고 목록을 다시 받는다
- `hiddenRedirectPath`: blog 의 글 화면은 미리보기 주소. 미리보기 화면은 넘기지 않는다
- `extraItems`: 관리 화면의 공개, 비공개, 예약 취소

잃기 쉬운 동작:

- [ ] 글 화면에서 숨기면 미리보기로 이동한다
- [ ] 상태를 저장하는 동안 버튼에 진행 표시가 보이고 세 전환이 잠긴다
- [ ] 삭제 확인에 함께 지워질 댓글 수가 나온다
- [ ] 메뉴는 관리자에게만 보인다. 확인은 `src/widgets/blog/post-detail/` 의 부르는 쪽이 한다
- [ ] 버튼 이름 "글 관리 더보기", 항목 이름 "댓글 닫기" 가 그대로다. hub 저장소의 브라우저 시험이 쓴다
- [ ] 관리 화면에서 작업본이 있는 글을 비공개로 바꿀 때, 작업본이 글에 합쳐진다고 묻는다

## 블로그 글 데이터

새 파일: `src/entities/post/post{,.schema,.action,.client}.ts`, `src/entities/post/post-admin{,.schema}.ts`

원본:

- `apps/blog/entities/post.ts`, `apps/blog/entities/post.schema.ts`, `apps/blog/entities/post.action.ts`, `apps/blog/entities/post.client.ts`
- `apps/blog/entities/post-admin.ts`, `apps/blog/entities/post-admin.schema.ts`

```ts
getAdminPostList(query: PostListQuery & { status: PostListStatus }): Promise<{ data: PostListItem[]; pagination: Pagination }>
updatePostFlagsAction(postId: number, input: PostFlagsUpdateRequest): Promise<ActionResult<PostMutationResult>>
setPostPublishedAction(postId: number, isPublished: boolean): Promise<ActionResult<PostMutationResult>>
deletePostAction(postId: number): Promise<ActionResult<PostDeleteResult>>
```

blog 는 공개 조회와 편집기를, 관리 화면은 관리자 목록과 개수, 상태 전환, 삭제를 쓴다. 관리 화면은 `gumyo.net/admin` 이다. 두 사이트가 같은 action 을 써야 blog 의 캐시도 함께 비워진다.

`setPostPublishedAction` 은 새로 만든다. hub 의 `PUT /api/blog/posts/{id}` 는 본문 없이 `isPublished` 만 받을 수 있어 새 API 가 필요 없다. 지금의 상태 전환 스키마에는 이 값이 없어 보내도 빠진다. 편집기가 쓰는 공개 action 은 본문 전체와 `revision` 을 요구하므로 목록에서 쓰지 않는다. 관리 목록에 `revision` 을 보이려면 hub 의 목록 응답에 추가한다.

잃기 쉬운 동작:

- [x] 상태를 바꾸거나 지우면 blog 의 글 목록, 그 글, 카테고리, 태그 캐시가 비워진다. 지울 때는 그 글의 댓글 캐시도 비운다
- [x] 작업본 저장과 작업본 버리기는 캐시를 비우지 않는다
- [x] 공개 목록 조회에는 관리자 조건(`status`, `isPublished`, `isHide`)을 넘길 수 없다
- [x] 예약한 글을 관리 화면에서 취소하면 초안이 된다
- [ ] 서버를 부르지 못했을 때와 hub 가 거절했을 때의 문구가 다르다

## 블로그 댓글 데이터

새 파일: `src/entities/post-comment/post-comment{,.schema,.action,.client}.ts`

원본: `apps/blog/entities/comment.ts`, `apps/blog/entities/comment.schema.ts`, `apps/blog/entities/comment.action.ts`, `apps/blog/entities/comment.client.ts`

```ts
getCommentList(postId: number): Promise<CommentRecord[]>
getAdminCommentList(query: { page: number; keyword?: string; postId?: number; userId?: string; isHide?: boolean }): Promise<{ data: AdminCommentRecord[]; pagination: Pagination }>
adminHideCommentAction(commentId: number, postId: number, isHide: boolean): Promise<ActionResult<AdminCommentHideResult>>
adminDeleteCommentAction(commentId: number, postId: number): Promise<ActionResult<AdminCommentDeleteResult>>
```

iidx-rank 와 trip 의 댓글과 섞이지 않게 이름을 `post-comment` 로 한다. 관리자 목록은 새로 만든다. hub 의 `GET /api/blog/admin/comments` 에 본문 검색, 글, 사용자, 공개 여부 조건과 쪽 나누기를 추가해야 한다. 지금 hub 의 관리 화면에 있는 조건이다.

잃기 쉬운 동작:

- [x] 댓글 길이 1자 이상 5000자 이하를 action 의 입력 스키마가 검사한다. hub 의 규칙과 같다
- [x] 수정 요청은 공개 여부만 보낼 수 있다. 본문은 선택 값으로 둔다
- [x] 쓰기, 수정, 삭제, 숨김 뒤에 그 글과 그 글의 댓글 캐시가 비워진다
- [x] 글이 없을 때 댓글 조회는 빈 목록을 돌려준다
- [ ] 로그인한 사람의 목록은 브라우저에서 따로 받는다. 자기 비밀 댓글은 자기에게만 보인다

## 카테고리와 태그 데이터

새 파일: `src/entities/category/category{,.schema,.action}.ts`, `src/entities/tag/tag{,.schema,.action}.ts`

원본: `apps/blog/entities/category.ts`, `apps/blog/entities/category.schema.ts`, `apps/blog/entities/category.action.ts`, `apps/blog/entities/tag.ts`, `apps/blog/entities/tag.schema.ts`, `apps/blog/entities/tag.action.ts`

```ts
getCategoryList(): Promise<CategoryItem[]>; createCategoryAction(category: string): Promise<ActionResult<CategoryCreateResult>>
getAdminCategoryList(): Promise<AdminCategoryItem[]>; setCategoryHiddenAction(categoryId: number, isHide: boolean): Promise<ActionResult<{ categoryId: number; category: string; isHide: boolean }>>
getTagList(): Promise<TagItem[]>; getAdminTagList(): Promise<TagItem[]>; createTagAction(tag: string): Promise<ActionResult<TagCreateResult>>; deleteTagAction(tagId: number): Promise<ActionResult<{ tagId: number; removedFromPosts: number }>>
```

카테고리와 태그는 필드 이름이 달라 파일을 나눠 둔다. 변경의 응답은 [hub API 문서](../hub-api.md)를 따른다. 글 수는 오지 않으므로 화면은 목록을 다시 받는다. 이름이 같은 숨긴 카테고리가 있으면 `createCategoryAction` 이 `isHide: true` 인 항목을 돌려줄 수 있다. 관리자용 카테고리 목록, 카테고리 숨김, 태그 삭제는 hub 에 API 를 추가해야 한다. 지금은 hub 의 화면에서만 할 수 있다.

잃기 쉬운 동작:

- [x] 공개용 카테고리 스키마는 `isHide` 가 `false` 인 것만 받는다. 넓히지 않는다. 숨긴 것까지 받는 스키마는 관리자용으로 따로 둔다
- [x] 카테고리를 숨기거나 태그를 지우면 blog 의 카테고리와 태그 목록이 바뀐다. 태그를 지울 때는 글에 붙은 태그도 바뀌므로 글 캐시까지 비운다

## 블로그 로그 데이터

새 파일: `src/entities/blog-message/blog-message{,.schema,.action,.client,.constant}.ts`

원본: `apps/blog/entities/message.ts`, `apps/blog/entities/message.schema.ts`, `apps/blog/entities/message.action.ts`, `apps/blog/entities/message.client.ts`, `apps/blog/entities/message.constant.ts`

```ts
getMessagePagePath(userId: string): string
getMessagePage(userId: string, page: number): Promise<MessagePage>
messagePageQueryOptions(userId: string, page: number)
createMessageAction(input: MessageCreateRequest): Promise<ActionResult<MessageCreateResult>>
deleteMessageAction(messageId: string): Promise<ActionResult<MessageDeleteResult>>
getAdminMessageList(query: { page: number; keyword?: string; userId?: string; deleted?: 'exclude' | 'include' | 'only'; kind?: 'post' | 'reply' | 'retweet' }): Promise<{ data: AdminMessageRecord[]; pagination: Pagination }>
getAdminMessage(messageId: string): Promise<AdminMessageDetail | null>
adminDeleteMessageAction(messageId: string): Promise<ActionResult<AdminMessageDeleteResult>>
adminRestoreMessageAction(messageId: string): Promise<ActionResult<AdminMessageRestoreResult>>
```

blog 는 공개 조회와 쓰기, 삭제를 쓴다. 관리 화면은 관리자 목록과 상세, 삭제, 되돌리기를 쓴다. 관리자용 네 개는 새로 만들고 hub 에도 API 를 추가해야 한다. 요청과 응답은 [hub API 문서](../hub-api.md) 의 "블로그 로그 관리" 에 있다. 본문 검색어 `keyword` 는 hub 에 `q` 로 보낸다.

지금은 `message.constant.ts` 가 `apps/blog/lib/constants.ts` 의 주인 `id` 로 조회 주소를 만든다. 그대로 옮기면 공통 코드가 blog 폴더를 가져오게 되므로 이렇게 바꾼다.

- 조회 주소는 상수 대신 `getMessagePagePath(userId)` 로 만들고 `userId` 의 형식을 검사한다. 이 함수는 `blog-message.constant.ts` 에 둔다. 서버와 브라우저의 조회가 함께 쓴다.
- 주인의 `id` 는 `src/shared/blog/constants/site.ts` 의 `OWNER_USER_ID` 에 두고 blog 가 넘긴다. 넘기는 곳은 로그 화면, 홈, 로그인 화면, sitemap 이다. 더 보기를 맡는 `log-feed-provider.client.tsx` 는 속성으로 받는다.
- 조회 키는 `src/shared/query/query-key.ts` 의 `BLOG_MESSAGE` 에 두고 `userId` 를 더한다. `api-client.md` 는 키의 값을 바꾸지 않는다고 정했지만 이 키는 조회의 인자가 늘어 예외다.
- 캐시 태그 이름 `logs` 는 유지한다. 상수는 `blog-message.constant.ts` 에 둔다. `'use server'` 파일에서는 상수를 내보낼 수 없다.
- 본문 길이의 상한은 `blog-message.schema.ts` 에 두고 작성 폼도 이 값을 쓴다.

hub 에 글쓴이의 `id` 없이 읽는 목록이 생기면 더 보기, 홈, 로그인 화면은 그 주소로 바꾼다. 쪽 번호 화면은 지금 주소를 계속 쓰므로 `userId` 인자는 남긴다.

잃기 쉬운 동작:

- [x] 로그를 쓰거나 지우면 `logs` 태그가 비워진다. blog 의 로그 화면, 홈의 최근 로그, 로그인 화면의 로그 수, sitemap 이 바뀐다
- [x] 관리 화면에서 지우거나 되돌려도 같은 태그가 비워진다
- [x] 로그 길이 1자 이상 10000자 이하를 action 의 입력 스키마가 검사한다. hub 의 규칙과 같다
- [ ] 한 쪽은 10개이고 서버와 브라우저가 같은 상수를 쓴다. 더 보기는 이 값으로 다음 쪽 번호를 계산한다
- [ ] 더 보기는 저장된 조회 결과를 쓰지 않고 새로 받는다
- [x] 공개 목록의 쪽 정보는 `totalElements`, `totalPages`, `prev`, `next` 다. 공통 `Pagination` 은 관리자 목록에만 쓴다
- [x] `src/entities/blog-message/` 가 `src/shared/blog/` 를 가져오지 않는다

## 블로그 사이트 설정 데이터

새 파일: `src/entities/site-settings/site-settings{,.schema,.action,.client,.constant}.ts`, `src/entities/site-settings/site-link.schema.ts`, `src/entities/site-settings/site-link-icon.constant.ts`

원본:

- `apps/blog/entities/site-settings.ts`, `apps/blog/entities/site-settings.schema.ts`, `apps/blog/entities/site-settings.action.ts`, `apps/blog/entities/site-settings.client.ts`
- `apps/blog/entities/site-link.schema.ts`, `apps/blog/entities/site-link-icon.constant.ts`
- `apps/blog/entities/owner.constant.ts` 의 `DEFAULT_SITE_PROFILE`

```ts
const DEFAULT_SITE_PROFILE: SiteProfile
const SITE_LINK_ICON_COMPONENT: Record<SiteLinkIcon, LucideIcon>
getSiteSettings(): Promise<{ profile: SiteProfile; about: SiteLink[]; tools: SiteLink[]; githubHref: string | null }>
getAdminSiteSettings(): Promise<AdminSiteSettings>
fetchAdminSiteSettings(): Promise<AdminSiteSettings>
saveSiteSettingsAction(input: SiteSettingsSaveRequest): Promise<ActionResult<AdminSiteSettings>>
```

blog 는 공개 조회와 편집을, 관리 화면은 편집을 쓴다. `fetchAdminSiteSettings` 는 저장이 충돌했을 때 브라우저에서 최신 값을 받는 함수다.

지금은 `site-settings.ts` 와 편집 폼의 스키마가 `owner.constant.ts` 의 기본 프로필을 가져온다. 이 파일은 `src/shared/blog/constants/owner.ts` 로 가므로 기본 프로필만 떼어 낸다.

- `DEFAULT_SITE_PROFILE` 은 `site-settings.constant.ts` 에 둔다. 조회 함수의 인자로 받지 않는다. 관리 화면의 폼도 같은 값이 필요한데 blog 폴더를 가져올 수 없기 때문이다. `site-settings.ts` 는 서버 전용이라 폼이 가져올 수 없다.
- 캐시 태그 이름 `site-settings` 는 유지한다. 상수는 `site-settings.ts` 에 두고 action 이 가져다 쓴다.
- `isDateOnlyString` 은 `src/shared/lib/date-only.ts` 의 `isDateOnly` 로 바꾼다. 제어 문자 검사는 폼도 쓰므로 `site-settings.schema.ts` 에 남긴다.
- GitHub 아이콘은 `src/shared/ui/github-icon.ts` 에서 가져온다.
- 저장 요청에 `force` 와 `removeInvalidIds` 를, 관리자 조회의 응답에 `invalid` 를 더한다. 저장 응답에는 `invalid` 가 없으므로 선택 값으로 둔다. 뜻은 [hub API 문서](../hub-api.md) 의 "블로그 사이트 설정" 에 있다.

편집 폼은 `src/features/site-settings-form/` 이고 `forms-feedback.md` 와 `profile-user.md` 에서 다룬다. 링크를 화면 항목으로 바꾸는 함수는 blog 에 남기고 `shell-navigation.md` 의 "외부 링크 항목 타입" 을 따른다.

잃기 쉬운 동작:

- [x] blog 와 관리 화면 어느 쪽에서 저장해도 `site-settings` 태그가 비워진다. blog 의 홈, 바닥글, 로그 프로필, 공유 이미지, `llms.txt` 가 바뀐다
- [ ] 저장된 프로필이 없으면 blog 의 화면과 편집 폼이 같은 기본 프로필을 쓴다
- [x] 공개 설정을 불러오지 못하면 기본 프로필과 빈 링크로 화면을 그리고 서버 로그에 남긴다. Next 가 화면 이동 등에 쓰는 오류는 `unstable_rethrow` 로 먼저 넘긴다
- [x] 조회할 때 모르는 아이콘은 `link` 로 바꾼다. 저장할 때는 정해진 22개만 받는다
- [x] 소개 구역은 https 와 mailto 를, 도구 구역은 https 만 받는다. 구역마다 30개까지다
- [ ] 저장할 때 읽은 `version` 을 함께 보낸다. 다른 곳에서 먼저 저장했으면 `BLOG_SITE_LINK_CONFLICT` 로 충돌을 알리고 입력은 남긴다
- [x] 로그 프로필의 GitHub 주소는 소개 링크 가운데 GitHub 아이콘이 붙은 것에서 온다
- [ ] `src/entities/site-settings/` 와 `src/features/site-settings-form/` 이 `src/shared/blog/` 를 가져오지 않는다. `owner.ts` 는 `src/entities` 를 가져오지 않는다

## 게시글 목록 행

새 파일: `src/features/board/post-row.tsx`

원본: `apps/iidx-rank/src/widgets/board-list/board-post-list-item.tsx`, `apps/trip/features/community/post-row.tsx`

```ts
type PostRowProps = { href: string; title: string; badges?: ReactNode; excerpt?: string; commentCount: number; commentLabel: string; meta: ReactNode; className?: string }
```

바깥은 `article` 이고 `li` 는 목록이 둔다. 링크는 `src/shared/i18n/navigation.ts` 의 것을 쓴다. 넓은 화면에서는 왼쪽에 제목과 발췌, 오른쪽에 `meta` 를 놓는다.

속성으로 받을 것:

- `badges`: iidx-rank 는 공지, trip 은 게시판 종류와 채택
- `excerpt`: trip 만 있다
- `meta`: iidx-rank 는 작성자 메뉴와 시각, trip 은 작성자 한 줄과 조회, 좋아요 수

잃기 쉬운 동작:

- [ ] 행 어디를 눌러도 글이 열린다. trip 에는 새로 생긴다
- [ ] `meta` 안의 버튼과 링크는 따로 눌린다. iidx-rank 는 버튼, trip 은 작성자 프로필 링크다. 둘 다 `pointer-events-auto` 로 살린다
- [ ] 댓글이 0개면 수를 숨긴다. trip 도 이렇게 맞춘다
- [ ] 댓글 수에 화면 낭독기용 이름이 있다
- [ ] 키보드로 이동하면 행 전체에 포커스 표시가 보인다

## 게시글 압축 행

새 파일: `src/features/board/post-line.tsx`

원본: `apps/iidx-rank/src/features/dashboard-activity/dashboard-post-row.tsx`, `apps/trip/features/community/post-line.tsx`

```ts
type PostLineProps = { href: string; title: string; badge?: ReactNode; commentCount: number; commentLabel: string; meta?: ReactNode; className?: string }
```

높이는 행을 감싸는 `li` 가 정하고 행은 `h-full` 로 채운다. iidx-rank 는 두 곳에서 쓰므로 `src/features/iidx-rank/dashboard-activity/dashboard-post-row.tsx` 를 값만 바꿔 넘기는 파일로 남긴다.

속성으로 받을 것:

- `badge`: iidx-rank 는 공지, trip 은 게시판 종류
- `meta`: iidx-rank 는 작성자 이름과 줄인 시각, trip 은 날짜
- `className`: 글자 크기. iidx-rank 는 12px, trip 은 14px 이다

잃기 쉬운 동작:

- [ ] iidx-rank 대시보드의 28px 과 32px 줄에 맞는다. trip 홈은 36px 이다
- [ ] trip 은 640px 미만에서 날짜를 숨긴다
- [ ] iidx-rank 의 줄인 시각에 마우스를 올리면 전체 시각이 나온다
- [ ] iidx-rank 는 비로그인 화면의 최근 글에만 작성자 이름을 보인다. 공지에는 보이지 않는다

## 게시글 머리글

새 파일: `src/features/board/post-header.tsx`

원본: `apps/iidx-rank/src/widgets/board-post/board-post.tsx`, `apps/trip/features/community/post-header.tsx`

```ts
type PostHeaderProps = { title: string; headingTag: 'h1' | 'h2'; badges?: ReactNode; author: ReactNode; meta?: ReactNode; actions?: ReactNode; className?: string }
```

속성으로 받을 것:

- `headingTag`: iidx-rank 는 위에 게시판 제목이 있어 `h2`, trip 은 `h1`
- `author`: `src/shared/ui/author-chip.tsx` 로 만든 작성자와 작성 시각
- `meta`: iidx-rank 는 수정한 시각, trip 은 조회, 좋아요, 댓글 수와 "수정됨"
- `actions`: iidx-rank 의 수정과 삭제

trip 의 연결된 여행 줄은 넣지 않는다. 머리글 아래에 따로 둔다.

잃기 쉬운 동작:

- [ ] iidx-rank 의 수정 시각은 좁은 화면에서 다음 줄로 내려간다. `author` 가 아니라 `meta` 로 넘긴다
- [ ] iidx-rank 의 수정과 삭제는 로그인하고 권한이 있을 때만 보인다. 조건은 widget 에 남긴다
- [ ] trip 의 좋아요와 댓글 수는 누르거나 쓴 뒤 바로 바뀐다
- [ ] 비공개 여행은 링크 없이 이름만 보인다

## 게시글 작성 폼

새 파일: `src/features/board/post-form.tsx`

원본:

- `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`
- `apps/iidx-rank/src/features/board-cancel-button/board-cancel-button.tsx`
- `apps/trip/features/community/post-form.tsx`
- `apps/trip/features/community/post-form.schema.ts`

```ts
type PostFormValues = { title: string; body: RichTextDocument; option: string | null }
type PostFormProps = {
    defaultValues: PostFormValues
    labels: { title: string; titlePlaceholder?: string; titleRequired: string; titleTooLong: string; body: string; submit: string; submitting: string; cancel: string; discardTitle: string; discardDescription: string; discardConfirm: string; discardCancel: string }
    titleMaxLength: number
    optionField?: { label: string; items: readonly { value: string | null; label: string }[] }
    notice?: ReactNode
    bodyHint?: ReactNode
    validateBody: (body: RichTextDocument) => string | null
    editor: Pick<ComponentProps<typeof RichTextEditor>, 'labels' | 'policy' | 'imageUpload'>
    submitError?: string
    cancelHref: string
    onSubmit: (values: PostFormValues) => Promise<boolean>
}
```

편집기는 `src/features/rich-text/rich-text-editor.tsx` 를 폼 안에서 바로 쓴다. 폼이 제출 중 잠금, 오류 표시, 안내문 연결을 편집기에 넘긴다. 필드는 모두 `Controller` 로 만들고 trip 의 `'use no memo'` 를 뺀다. 취소 확인은 `ConfirmDialog` 로 폼 안에 넣는다. `board-cancel-button.tsx` 는 따로 남기지 않는다.

속성으로 받을 것:

- `titleMaxLength`: iidx-rank 100, trip 120
- `optionField`: iidx-rank 관리자의 글 종류, trip 의 여행 연결. trip 에는 값이 `null` 인 "연결 안 함" 이 있고 iidx-rank 에는 빈 값이 없다. `src/shared/ui/option-select.tsx` 로 그린다
- `notice`: 공지를 고칠 때 iidx-rank 가 보이는 글 종류 배지. 화면 제목 옆으로 옮기지 않는다. 제목은 글을 읽기 전에 먼저 그려진다
- `bodyHint`: iidx-rank 의 이미지 제한 안내, trip 의 업로드를 쓸 수 없다는 안내
- `validateBody`: 사이트마다 다른 본문 규칙. 번역한 오류 문장을 돌려준다
- `editor`: 편집기의 문구, 문서 규칙, 이미지를 올리는 함수와 형식, 크기 제한

서버 스키마로 바꾸는 일과 이미지를 올리는 일은 각 widget 이 맡는다.

잃기 쉬운 동작:

- [ ] iidx-rank 는 이 게시판에 올리지 않은 이미지가 든 본문을 막고 이유를 보인다
- [ ] 빈 본문을 막는다. trip 의 오류가 번역 키가 아니라 문장으로 나온다
- [ ] 본문 안내와 오류가 `aria-describedby` 로 편집기에 이어진다
- [ ] 저장하는 동안 제목, 선택, 편집기가 모두 잠긴다
- [ ] 이미지를 올리는 동안 저장 버튼이 잠긴다. trip 에는 새로 생긴다
- [ ] 저장에 성공하면 이동할 때까지 버튼이 잠겨 있다. `onSubmit` 이 `true` 를 돌려준 뒤 폼이 맡는다
- [ ] iidx-rank 의 작성 횟수 제한 같은 서버 오류가 폼 안에 남는다
- [ ] 바뀐 내용이 있으면 취소할 때 묻고 창을 닫을 때 경고한다. 저장한 뒤에는 묻지 않는다
- [ ] iidx-rank 의 서버 스키마는 모르는 항목이 있으면 거절한다. 새 글은 `kind`, `title`, `content` 만, 수정은 `title`, `content` 만 보낸다
- [ ] iidx-rank 에서 글 종류는 관리자에게만 보인다. 서버도 권한을 다시 확인한다
- [ ] 제목 글자 수가 보인다. trip 에는 새로 생긴다

## 차단한 사용자 목록

새 파일: `src/features/blocked-user-list/blocked-user-list.tsx`

원본: `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`, `apps/trip/features/profile/blocked-users-section.tsx`

```ts
type BlockedUserListProps = { users: readonly { id: string; name: string; handle: string | null; imageUrl: string | null; href?: string | null }[]; pendingId: string | null; unblockLabel: string; emptyLabel: string; onUnblock: (id: string) => void; className?: string }
```

속성으로 받을 것:

- `id`: iidx-rank 는 핸들, trip 은 사용자 id
- `href`: trip 은 프로필 주소, iidx-rank 는 `null`
- 문구 두 개

불러오는 중과 재시도는 iidx-rank 의 widget 에, 제목과 설명 막대는 trip 의 프로필 설정 widget 에 남긴다.

잃기 쉬운 동작:

- [ ] 누른 행의 버튼만 잠긴다. trip 은 지금 모든 행을 잠근다
- [ ] trip 의 이름은 프로필 링크다. 사용자명이 없으면 글자만 보인다
- [ ] trip 은 해제한 뒤 서버에서 목록을 다시 받는다(`router.refresh()`)
- [ ] 목록이 비면 안내 문구가 나온다

## 좋아요와 북마크 버튼

새 파일: `src/features/reaction-toggle/reaction-toggle.tsx`

원본:

- `apps/trip/features/community/like-cell.tsx`
- `apps/trip/features/trips/trip-row.tsx` 의 즐겨찾기 버튼
- `apps/trender/features/common/bookmark-button.tsx`

```ts
type ReactionToggleProps = { icon: LucideIcon; label: string; isActive: boolean; count?: number; isPending?: boolean; onToggle: () => void; className?: string }
```

로그인한 사람에게 보이는 버튼만 맡는다. 비로그인 모양은 각 widget 이 그린다. trip 은 언어 접두어가 붙는 로그인 링크이고 trender 는 누를 수 없는 흐린 그림이다. trender 에는 next-intl 이 없어 trip 의 링크를 공통에 넣으면 오류가 난다. trender 의 조회와 변경은 `src/widgets/trender/` 로 올린다.

속성으로 받을 것은 아이콘, 이름, 수, 모양이다. trip 은 `src/shared/ui/cell-button.tsx` 와 같은 크기와 배경을 `className` 으로 넘긴다.

잃기 쉬운 동작:

- [ ] 켜진 상태를 `aria-pressed` 와 채운 아이콘으로 함께 알린다. trip 의 좋아요에는 채운 아이콘이, trender 에는 `aria-pressed` 가 새로 생긴다
- [ ] trip 의 비로그인 링크는 로그인한 뒤 보던 글이나 여행으로 돌아온다
- [ ] trender 의 비로그인 목록에는 행마다 Tab 이 멈추는 요소가 늘지 않는다
- [ ] trender 의 기사와 리포트 행에서 북마크를 눌러도 글이 열리지 않는다
- [ ] trender 의 자리표시에도 `className` 을 넘겨, 불러오는 동안 행의 배치가 밀리지 않는다
- [ ] `dynamic` 의 `ssr: false` 를 없앤다면, 세션 응답이 hydration 보다 먼저 와도 서버가 그린 화면과 어긋나지 않는다. `src/shared/hooks/use-is-hydrated.ts` 로 막는다

## 블로그 댓글 수

새 파일: `src/features/blog/comment-count/comment-count.client.tsx`, `src/features/blog/comment-count/comment-count-provider.client.tsx`, `src/features/blog/comment-count/comment-count-context.client.ts`

원본:

- `apps/blog/features/comment/comment-count.client.tsx`
- `apps/blog/features/comment/comment-count-value.client.tsx`
- `apps/blog/features/comment/comment-count-provider.client.tsx`
- `apps/blog/features/comment/comment-count-context.client.ts`

```ts
type CommentCountProps = { unit?: string; className?: string }
```

단위와 클래스만 다른 두 컴포넌트를 하나로 합친다. 안에서 `src/shared/ui/count-text.tsx` 를 쓴다. 글 머리글과 댓글 구역이 같은 수를 보므로 Context 는 남긴다.

잃기 쉬운 동작:

- [ ] 0개일 때 흐리게 보인다. `className` 에는 색을 넣지 않고 글꼴과 크기만 넘긴다
- [ ] 글 머리글의 글자 크기가 작아지지 않는다
- [ ] 댓글을 쓰거나 지우면 머리글의 수가 바로 바뀐다. 0 아래로 내려가지 않는다
- [ ] 댓글 구역의 제목에는 지금 보이는 목록의 길이가 나온다. 구역 안에서 Context 값을 덮어쓴다
- [ ] Provider 가 없는 화면에서는 아무것도 그리지 않는다

## 블로그 글의 날짜와 읽는 시간

새 파일: `src/features/blog/post/get-post-facts.tsx`, `src/features/blog/post/post-head.tsx`, `src/features/blog/post/post-detail-facts.tsx`, `src/features/blog/post/format-updated-date.ts`

원본:

- `apps/blog/widgets/post-head/post-head.tsx`
- `apps/blog/widgets/post-detail/post-detail-facts.tsx`
- `apps/blog/widgets/post-head/format-updated-date.ts`
- `apps/blog/widgets/post-head/post-head-facts.tsx` (옮기지 않고 지운다. 가져오는 파일이 없다)

```ts
getPostFacts(post: Pick<PostDetail, 'publishedAt'> & Partial<Pick<PostDetail, 'updatedAt' | 'readingMinutes' | 'commentCount'>>, commentCount?: ReactNode): readonly { key: 'written' | 'updated' | 'reading' | 'comments'; value: ReactNode }[]
```

값과 보이는 조건만 함께 쓴다. 라벨과 배치는 각 컴포넌트에 남긴다. 칸 모양은 `src/shared/ui/fact-tiles.tsx` 로 그린다. `commentCount` 에는 실시간 댓글 수를 넘긴다.

잃기 쉬운 동작:

- [ ] 편집기 미리보기처럼 수정 시각이 없는 글도 그려진다
- [ ] 공개한 날과 같은 날에 고친 글에는 수정일이 나오지 않는다
- [ ] 한 줄 모양에만 "수정", "댓글" 글자가 붙는다. 값에는 넣지 않는다
- [ ] 넓은 화면에서 앞의 두 칸 폭이 사이트 머리글의 칸과 맞고 마지막 칸이 남은 폭을 채운다
- [ ] 1280px 이상에서는 칸, 그보다 좁으면 한 줄로 보인다

## 블로그 태그 목록

새 파일: `src/features/blog/tag-list/tag-list.tsx`

원본: `apps/blog/widgets/post-head/post-tag-list.tsx`, `apps/blog/widgets/home/home-tag-section.tsx`

```ts
type TagListProps = { tags: readonly { tagId: number; tag: string; postCount?: number }[]; variant?: 'badge' | 'text'; isPreview?: boolean; className?: string }
```

글 상세와 홈은 배지 모양이다. `postCount` 가 있으면 숫자를 붙인다. 글 목록 행과 글 카드의 태그는 글자 모양이고 `lists-filters.md` 에서 함께 다룬다.

잃기 쉬운 동작:

- [ ] 편집기의 미리보기에서는 링크가 아니다
- [ ] 홈에 있던 포커스 테두리가 모든 태그에 생긴다
- [ ] 홈의 안쪽 여백과 위쪽 정렬은 `className` 으로 넘긴다
- [ ] 목록의 이름 "태그" 가 있다. 홈에는 새로 생긴다

## trip 글 목록

새 파일: `src/features/trip/community/post-list.tsx`

원본: `apps/trip/features/community/post-list.tsx`, `apps/trip/features/community/post-lines.tsx`

```ts
type PostListProps = { posts: readonly PostListItem[]; density?: 'row' | 'line'; isBoardShown?: boolean; emptyLabel: string; className?: string }
```

trip 의 글을 공통 `PostRow` 와 `PostLine` 의 속성으로 바꾸는 일을 이 파일에 모은다. 게시판 배지, 채택 배지, 발췌, 조회와 좋아요 수가 여기에 든다. 빈 목록은 Sharpening 의 `Empty` 로 그린다.

잃기 쉬운 동작:

- [ ] 홈의 작은 칸에서 빈 목록이 커지지 않는다. `Empty` 의 최소 높이는 176px 이라 `className` 으로 줄인다
- [ ] 채택 배지는 질문 게시판의 글에만 붙는다
- [ ] 여러 게시판을 섞은 목록에만 게시판 배지가 붙는다

## trip 의 정렬과 탭

새 파일: `src/shared/ui/bar-link-group.tsx`

원본: `apps/trip/features/profile/profile-tabs.tsx`, `apps/trip/widgets/community/explore-list.tsx` 의 정렬 줄

```ts
type BarLinkGroupProps = { label: string; items: readonly { value: string; label: string; href: string }[]; value?: string; linkComponent?: ElementType; className?: string; itemClassName?: string }
```

조사에서는 trip 폴더에 따로 만들자고 했으나, 구조 문서의 이름표에 같은 일을 하는 파일이 있어 그것을 쓴다. trender 의 필터 줄과 함께 쓴다.

게시판 바로가기(`apps/trip/features/community/board-cells.tsx`)는 넣지 않는다. 이 묶음은 주소를 바꿔도 스크롤을 유지하는데, 게시판 바로가기는 다른 화면으로 옮기므로 맨 위로 올라가야 한다.

잃기 쉬운 동작:

- [ ] 지금 항목은 `aria-current='page'` 로 표시한다
- [ ] 좁은 화면의 가로 스크롤은 바깥의 막대가 맡는다. 묶음 안에 넣지 않는다
- [ ] 정렬과 탭 주소는 `?sort=` 같은 상대 주소라 지금 언어가 유지된다
- [ ] 칸 사이의 선이 두 겹으로 보이지 않는다. trip 은 부모의 틈으로 선을 그린다

## 결과를 알리는 mutation

새 파일: `src/shared/hooks/use-toast-mutation.ts`

원본:

- `apps/iidx-rank/src/entities/board/board.query.ts`
- `apps/iidx-rank/src/entities/block/block.query.ts`
- `apps/iidx-rank/src/entities/profile/profile.query.ts`
- `apps/trip/entities/community/community.query.ts`
- `apps/trip/entities/trip/trip.query.ts`
- `apps/blog/features/comment/comment-thread.client.tsx`

```ts
useToastMutation<Input, Output>(options: {
    mutationFn: (input: Input) => Promise<Output>
    successMessage: string | ((output: Output) => string)
    toErrorMessage?: (error: Error) => string
    invalidate?: readonly QueryKey[]
    refetchType?: 'active' | 'none'
    scope?: { id: string }
    onSuccess?: (output: Output, input: Input) => void | Promise<void>
}): UseMutationResult<Output, Error, Input>
```

순서는 요청, 무효화, `onSuccess`, 성공 알림이다. 앞의 것이 끝나야 다음으로 간다. `toErrorMessage` 를 넘기지 않으면 실패 알림을 띄우지 않는다. 오류를 폼 안에 보이는 곳에 쓴다. 오프라인이면 다시 연결될 때까지 기다리지 않고 바로 실패한다.

각 hook 은 사이트의 `entities` 에 남고 이 틀만 부른다. 오류 문구는 iidx-rank 가 오류 코드로, trip 이 번역 키로, blog 가 코드별 표로 만든다. calendar 의 mutation 은 실패해도 다시 받으므로 그대로 옮기지 않는다.

잃기 쉬운 동작:

- [ ] iidx-rank 는 목록을 다시 받은 뒤에 댓글 쪽을 옮긴다. 순서가 바뀌면 빈 쪽이 잠깐 보인다
- [ ] trip 은 목록을 다시 받은 뒤에 성공 알림이 나온다. 지금은 기다리지 않아 조금 늦어진다
- [ ] iidx-rank 에서 글을 지운 뒤 지운 글의 상세를 다시 받지 않는다(`refetchType: 'none'`)
- [ ] iidx-rank 의 글쓰기, 글 수정, 댓글 쓰기, 프로필 저장은 오류가 폼 안에만 나온다
- [ ] iidx-rank 의 프로필 저장은 차례대로 실행된다(`scope`)
- [ ] iidx-rank 의 팔로우는 결과에 따라 문구가 다르다
- [ ] trip 에서 글을 지우면 그 글의 댓글과 좋아요 캐시를 버린다. 다시 받지 않는다
- [ ] blog 는 서버를 부르지 못했을 때 네트워크 문구를 보인다. `src/shared/api/action-result.ts` 의 `runServerAction` 과 `unwrapActionResult` 로 실패를 `ApiError` 로 바꿔 던진다

## 낙관적 갱신

새 파일: `src/shared/query/optimistic-mutation.ts`

원본:

- `apps/trip/shared/lib/like-mutation.ts`
- `apps/trip/entities/user-state/user-state.query.ts` 의 네 hook
- `apps/trip/entities/trip/trip.query.ts` 의 날짜 순서 바꾸기와 즐겨찾기
- `apps/calendar/entities/calendar/query.ts` 의 일정 수정과 삭제, 그룹 수정
- `apps/trender/entities/article/article.client.ts` 의 북마크와 읽음

```ts
snapshotQueries(queryClient: QueryClient, queryKeys: readonly QueryKey[]): Promise<() => void>
optimisticMutationOptions<Data, Input>(options: { queryClient: QueryClient; queryKey: QueryKey; mutationFn: (input: Input) => Promise<unknown>; update: (previous: Data, input: Input) => Data; onError?: (error: Error) => void })
```

- `snapshotQueries` 는 진행 중인 조회를 취소하고 이전 값을 보관한 뒤 되돌리는 함수를 돌려준다. 접두어로 여러 조회를 다룬다. trip 의 즐겨찾기가 직접 부르고, 끝나면 같은 키를 다시 받는다.
- `optimisticMutationOptions` 는 조회 하나를 고칠 때 쓴다. 나머지가 모두 여기에 든다. calendar 의 일정 수정, 일정 삭제, 그룹 수정은 이 함수의 `onMutate` 와 `onSettled` 를 불러 쓴다. 성공 알림은 부르는 쪽이 옵션을 펼친 뒤 더한다. 겹친 변경과 오프라인의 처리는 [API 문서](./api-client.md)에 있다.

사이트마다 다른 것은 값을 바꾸는 `update` 와 오류 문구다. trender 의 주소는 hub API 로 바뀐다.

잃기 쉬운 동작:

- [x] 이전 값이 있을 때만 미리 바꾼다. trender 도 이렇게 맞춘다
- [x] 미리 바꾸기 전에 진행 중인 조회를 취소한다. trender 에는 새로 생긴다
- [x] 실패하면 이전 값으로 돌아가고, 끝나면 성공과 실패에 관계없이 다시 받는다. 같은 키의 변경이 겹치면 마지막에 끝난 것만 다시 받는다
- [ ] 같은 상태로 다시 눌러도 좋아요 수가 두 번 바뀌지 않고 0 아래로 내려가지 않는다
- [ ] trender 의 `/bookmarks` 에서 북마크를 풀면 그 기사가 바로 사라진다
- [ ] trender 의 읽음 기록은 로그인한 사람만 보낸다. 비로그인 요청이 늘지 않는다
- [ ] trip 의 즐겨찾기는 전체 목록과 즐겨찾기 목록이 함께 바뀐다

## 작성자와 관리자 권한

새 파일: `src/shared/lib/content-permission.ts`, `src/shared/lib/is-admin-role.ts`

원본:

- `apps/trip/entities/community/community.role.ts`
- `apps/trip/entities/auth/auth.role.ts`
- `apps/iidx-rank/src/entities/board/board.server.ts` 의 권한 함수
- `apps/iidx-rank/src/shared/constants/user-role.ts`

```ts
isAdminRole(role: string | null | undefined): boolean
type ContentViewer = { id: string; role?: string | null }
isAdminViewer(viewer: ContentViewer | null): boolean; isAuthor(viewer: ContentViewer | null, authorId: string): boolean; canManageContent(viewer: ContentViewer | null, authorId: string): boolean
```

역할 값 상수는 `src/shared/constants/auth.ts` 에 둔다. iidx-rank 의 `userId` 는 `id` 로 바꾼다. trip 의 채택과 여행 첨부 판정은 `src/entities/trip/community/community.role.ts` 에 남긴다. 화면이 받은 권한 값은 버튼을 보이는 데만 쓰고 서버가 다시 확인한다.

관리 화면의 권한에는 쓰지 않는다. hub 의 역할은 쉼표로 이은 여러 값이고 자원마다 할 수 있는 일이 다르다.

잃기 쉬운 동작:

- [ ] 글 수정은 작성자만 한다. 관리자도 남의 글을 고치지 못한다. `canManageContent` 가 아니라 `isAuthor` 를 쓴다
- [ ] 글과 댓글의 삭제는 작성자와 관리자가 한다
- [ ] iidx-rank 의 공지는 관리자만 쓰고 고치고 지운다. 이 규칙은 iidx-rank 에 남긴다
- [x] 역할 비교는 값이 정확히 같을 때만 참이다

## Route Handler 틀

새 파일: `src/shared/server/route-handler.ts`, `src/shared/server/trusted-origin.ts`, `src/shared/server/read-json-body.ts`, `src/shared/server/with-session.ts`

원본:

- `apps/trip/shared/lib/route-handler.ts`, `apps/trip/shared/lib/action-result.ts`, `apps/trip/shared/lib/api-response.ts`
- `apps/iidx-rank/src/shared/server/http.ts`, `apps/iidx-rank/src/shared/server/parse-json-input.ts`, `apps/iidx-rank/src/shared/server/auth-origins.ts`
- `apps/iidx-rank/src/app/api/board/board-http.ts`
- 이 틀을 쓰게 될 route: `apps/iidx-rank/src/app/api/board/posts/route.ts`, `apps/iidx-rank/src/app/api/board/posts/[postId]/route.ts`, `apps/iidx-rank/src/app/api/board/posts/[postId]/comments/route.ts`, `apps/iidx-rank/src/app/api/board/comments/[commentId]/route.ts`, `apps/iidx-rank/src/app/api/board/mine/route.ts`, `apps/iidx-rank/src/app/api/blocks/route.ts`, `apps/iidx-rank/src/app/api/blocks/[handle]/route.ts`, `apps/trip/app/api/posts/[postId]/comments/route.ts`, `apps/trip/app/api/posts/[postId]/like/route.ts`, `apps/trip/app/api/trips/[tripId]/like/route.ts`, `apps/trip/app/api/admin/reports/route.ts`

```ts
createRouteErrorHandler(options: { messages: Record<string, string> }): <C>(handler: (request: Request, context: C) => Promise<Response>) => (request: Request, context: C) => Promise<Response>
successResponse<T>(data: T, status?: number, headers?: HeadersInit): Response; errorResponse(code: string, message: string, status?: number, headers?: HeadersInit): Response
createWithSession<Session>(options: { getSession: () => Promise<Session | null>; onUnauthorized: () => Response }): <Context>(handler: (request: Request, context: Context, session: Session) => Promise<Response>) => (request: Request, context: Context) => Promise<Response>
isTrustedOrigin(origin: string | null, allowedOrigins: readonly string[]): boolean
readJsonBody(request: Request, maxBytes: number): Promise<unknown>
```

- trip 은 번역 키가 든 문구 표로 `createRouteErrorHandler` 를 한 번 부르고 route 를 감싼다.
- iidx-rank 는 실패 문구와 코드가 route 마다 다르다. 감싸는 함수를 쓰지 않고 `successResponse` 와 `errorResponse` 를 직접 부른다.
- HTTP 상태는 던진 `ApiError` 의 `status` 로 정한다. 코드만 보고 정하지 않는다.
- 모든 응답에 `private, no-store` 를 기본으로 붙인다. `headers` 를 넘기면 그 값을 쓴다.
- 허용하는 출처는 사이트 표에서 읽어 넘긴다. `Origin` 이 없으면 거절한다. 확장 프로그램의 출처 확인은 iidx-rank 에 남긴다.
- 로그인과 출처를 함께 확인하는 일은 `src/entities/iidx-rank/auth/require-writer.ts` 가 맡는다. 게시판 전용 응답은 `src/app/sites/iidx-rank/api/board/board-http.ts` 에 남긴다.

route 파일은 합치지 않는다. 주소와 권한이 다르다. trip 의 변경은 지금처럼 Server Action 이고 `src/shared/api/run-action.ts` 를 거친다.

잃기 쉬운 동작:

- [ ] 상태 코드가 그대로다. 로그인 필요 401, 권한과 출처 403, 없음 404, 본문 크기 413, 형식 415, 횟수 제한 429
- [ ] trip 의 412, 428, 503 응답이 그대로다. 공개 API 에 약속한 상태다
- [ ] 응답의 오류 코드 이름이 그대로다. iidx-rank 화면은 코드로 문구를 고른다
- [ ] iidx-rank 는 오류 응답에도 `Cache-Control: private, no-store` 가 붙는다
- [ ] iidx-rank 의 실패 문구가 route 마다 지금과 같다
- [x] `notFound()` 와 `redirect()` 는 오류로 바뀌지 않고 Next 로 넘어간다(`unstable_rethrow`)
- [x] trip 은 입력 검사에 실패하면 400 과 첫 번째 이유를 돌려준다
- [x] 모르는 오류는 서버 로그에 남고, 응답에는 내부 내용이 나가지 않는다
- [ ] trip 공개 API 의 429 응답에 `Retry-After` 와 요청 수 머리글이 남는다
- [ ] 쓰기 요청은 출처, 로그인, 본문 크기, 형식을 모두 확인한 뒤 처리한다

## 목록의 쪽 정보

새 파일: `src/shared/lib/pagination.ts`

원본:

- `apps/iidx-rank/src/shared/lib/pagination.ts`
- `apps/trip/shared/lib/pagination.ts`
- `apps/trip/entities/community/community.type.ts` 의 `PostPage` 와 `ReportPage`
- `apps/trip/entities/community/community.validate.ts` 의 `pageSchema`
- `apps/trip/entities/community/community.repository.report.ts` 의 쪽 계산
- `apps/iidx-rank/src/entities/board/board.dto.ts` 의 쪽 번호 스키마
- `apps/blog/lib/api/api-response.schema.ts` 의 `paginationSchema`

```ts
createPagination(input: { page: number; limit: number; total: number }): Pagination; clampPage(page: number, totalPages: number): number
```

`Pagination` 과 쪽이 있는 목록의 타입 `Paginated<Item>`(`{ data: Item[]; pagination: Pagination }`)은 `src/shared/api/api-envelope.ts` 에 있다. 원본의 `PostPage`, `ReportPage` 도 `Paginated` 로 바꾼다.

이름은 hub 와 같은 `limit`, `totalPages` 로 맞춘다. `createPagination` 은 객체 하나를 받는다. 지금 두 앱의 인자 순서가 다르고 모두 숫자라, 순서를 잘못 넣어도 타입 검사가 잡지 못한다. 쪽을 범위 안으로 당기는 일은 `clampPage` 로 나누고 trip 만 부른다.

잃기 쉬운 동작:

- [ ] trip 의 공개 API `/api/v1/trips` 는 `pageSize` 와 `pageCount` 로 답한다. route 에서 옛 이름으로 바꿔 내보낸다
- [ ] 같은 API 의 `pageCount` 는 0건일 때도 1이다. 화면용 `totalPages` 는 0이다
- [x] `clampPage` 는 `totalPages` 가 0일 때 1을 돌려준다. 숫자가 아니면 1쪽이다
- [ ] trip 은 범위를 넘은 쪽을 마지막 쪽으로 당긴다. iidx-rank 는 당기지 않고 첫 쪽으로 가는 안내를 보인다
- [ ] iidx-rank 의 API 는 잘못된 쪽 번호를 400 으로 거절하고, 화면은 1쪽을 보인다

## 쪽 이동 막대

새 파일: `src/shared/ui/page-nav.tsx`

원본:

- `apps/iidx-rank/src/features/board-pagination/board-pagination.tsx`
- `apps/iidx-rank/src/features/board-pagination/board-pagination-control.tsx`
- `apps/iidx-rank/src/features/board-pagination/get-pagination-items.ts` (`src/shared/lib/pagination.ts` 로 옮긴다)
- `apps/trip/features/community/pagination-cells.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx` 의 쪽 이동 줄
- `apps/blog/features/article-list/article-paginator.client.tsx`
- `apps/storage/features/storage/storage-pagination.tsx`

```ts
type PageNavProps = { page: number; totalPages: number; labels: { nav: string; previous: string; next: string; nextDisabled?: string; first?: string; last?: string; page: (page: number) => string }; leading?: ReactNode; hasEdgeLinks?: boolean; isDisabled?: boolean; prefetch?: boolean; linkComponent?: ElementType; className?: string } & ({ getHref: (page: number) => string } | { onPageChange: (page: number) => void })
```

주소가 바뀌는 목록은 `getHref`, 화면 안에서 바뀌는 목록은 `onPageChange` 를 넘긴다. iidx-rank 의 댓글과 trip 의 신고 목록이 뒤쪽이다.

잃기 쉬운 동작:

- [ ] 파일에 `'use client'` 를 붙이지 않는다. trip 의 서버 컴포넌트가 함수를 속성으로 넘긴다
- [ ] 글이 없는 게시판과 한 쪽뿐인 게시판에는 나오지 않는다
- [ ] iidx-rank 의 영어와 일본어 화면에서 쪽을 옮겨도 언어가 유지된다. 주소가 `/board` 로 시작하므로 `linkComponent` 를 넘긴다
- [ ] iidx-rank 의 댓글 쪽은 주소에 남아 뒤로 가기로 돌아온다
- [ ] 끝 쪽에서 이전과 다음은 눌리지 않는 버튼이 된다
- [ ] 화면의 언어로 이름이 읽힌다. Sharpening 의 기본 이름은 한국어다
- [ ] 불러오는 동안 trip 신고 목록의 버튼이 잠긴다. `isDisabled` 로 넘긴다

## 조회 실패와 다시 시도

새 파일: `src/shared/ui/load-error.tsx`, `src/shared/ui/retry-button.tsx`

원본:

- `apps/iidx-rank/src/widgets/board-list/board-list.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-post.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-edit.tsx`
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list.tsx`
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-error.tsx`
- `apps/trip/widgets/community/comments-widget.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx`
- `apps/trip/features/trips/trip-error-state.tsx`

```ts
type LoadErrorProps = { title: string; description?: string; retryLabel: string; busyLabel?: string; isRetrying?: boolean; onRetry: () => void | Promise<unknown>; variant?: 'page' | 'inline'; className?: string }
type RetryButtonProps = { label: string; busyLabel?: string; isRetrying?: boolean; onRetry: () => void | Promise<unknown> }
```

파일마다 오류 부분만 바꾼다. `page` 는 Sharpening 의 `Empty` 로 그리고, `inline` 은 글과 버튼을 한 줄에 놓는다. 댓글 구역, 차단 목록, 신고 목록이 `inline` 이다. `RetryButton` 은 `onRetry` 가 끝날 때까지 스스로 잠긴다. 다른 곳에서 시작한 재조회만 `isRetrying` 으로 받는다.

잃기 쉬운 동작:

- [ ] 오류가 `role='alert'` 로 읽힌다
- [ ] 다시 받는 동안 버튼이 잠긴다. trip 의 댓글과 신고 목록에는 새로 생긴다
- [ ] 이미 받은 목록이 있으면 오류 대신 그 목록을 계속 보인다. iidx-rank 는 지금도 이렇고 trip 의 댓글과 신고 목록에는 새로 생긴다
- [ ] 좁은 대시보드 칸에서 오류가 칸을 넘치지 않는다
- [ ] 진행 표시의 이름이 한국어로 섞이지 않는다

## 아바타와 작성자 한 줄

새 파일: `src/shared/ui/user-avatar.tsx`, `src/shared/ui/author-chip.tsx`

원본:

- `apps/iidx-rank/src/features/user-avatar/user-avatar.tsx`
- `apps/trip/features/community/author-chip.tsx`
- `apps/trip/features/profile/profile-header.tsx`
- `apps/trip/features/app-shell/user-menu.tsx`
- `apps/blog/features/comment/comment-item.client.tsx`
- `apps/blog/features/log/log-entry-row.tsx`
- `apps/blog/features/log/log-composer.client.tsx`

```ts
type UserAvatarProps = { name: string; avatarUrl: string | null; className?: string }
type AuthorChipProps = { name: string; avatarUrl: string | null; title?: ReactNode; meta?: ReactNode; className?: string }
```

대체 글자는 `src/shared/lib/get-initials.ts` 로 만든다. `AuthorChip` 의 `title` 에는 trip 의 프로필 링크나 iidx-rank 의 이름 메뉴를, `meta` 에는 작성 시각을 넘긴다. trip 은 두 값을 채우는 얇은 컴포넌트를 `src/features/trip/post-author/post-author.tsx` 에 둔다.

잃기 쉬운 동작:

- [ ] 대체 글자는 화면 낭독기가 읽지 않는다(`aria-hidden`). 이름이 옆에 있다
- [ ] 24px 아바타에서 두 글자가 잘리지 않는다. 띄어쓰기가 있는 한글과 일본어 이름으로 확인한다
- [ ] blog 의 로그 작성 폼은 1280px 미만에서 이름이 보이지 않는다. 읽히는 이름을 따로 둔다
- [ ] blog 의 로그에 고정된 두 글자 대신 작성자 이름에서 만든 글자가 나온다
- [ ] trip 의 여행 카드에서 작성자 링크가 카드 전체 링크보다 위에 있어 눌린다

## 작성 시각

새 파일: `src/shared/ui/timestamp.tsx`

원본:

- `apps/iidx-rank/src/features/board-timestamp/board-timestamp.tsx`
- `apps/trip/features/community/author-chip.tsx`
- `apps/trip/features/community/post-line.tsx`
- `apps/trip/features/community/report-row.tsx`
- `apps/trip/features/community/community.constant.ts`

```ts
type TimestampProps = { value: string; format?: 'date' | 'dateTime' | 'time'; locale?: string; title?: string; className?: string }
```

시간대는 컴포넌트가 KST 로 정한다. iidx-rank 가 쓰는 Asia/Tokyo 와 시차가 같다. 지금 trip 은 시간대를 정하지 않아 서버와 브라우저가 다른 시각을 그릴 수 있다. `locale` 을 넘기면 언어별 날짜 표기로, 넘기지 않으면 숫자 표기로 그린다. iidx-rank 는 표기를 정할 때까지 `locale` 을 넘긴다.

잃기 쉬운 동작:

- [ ] `time` 요소의 `dateTime` 에 원래 시각이 들어간다
- [ ] 줄인 형식에는 전체 시각이 `title` 로 붙는다
- [ ] 서버가 그린 시각과 브라우저의 시각이 같다. 서버 시간대를 UTC 로 두고 확인한다
- [ ] iidx-rank 의 한국어, 일본어, 영어 날짜 표기가 지금과 같다

## 브라우저에 저장한 값

새 파일: `src/shared/hooks/use-stored-value.ts`

원본:

- `apps/iidx-rank/src/entities/dashboard/comments-seen.client.ts`
- `apps/iidx-rank/src/entities/preferences/checker-touch-hint.client.ts`
- `apps/iidx-rank/src/entities/preferences/anonymous-preferences.client.ts`
- `apps/trip/shared/hooks/use-motion-preference.ts`
- `apps/blog/features/editor/editor-backup-storage.ts`

```ts
useStoredValue(key: string, serverValue?: string | null): string | null
readStoredValue(key: string): string | null; writeStoredValue(key: string, value: string): boolean; removeStoredValue(key: string): void
subscribeStoredValue(key: string, onChange: () => void): () => void; notifyStoredValue(key: string): void
```

공통은 읽기, 쓰기, 지우기, 같은 탭과 다른 탭에 알리기, 저장이 막혔을 때 메모리에 두기를 맡는다. 값의 해석은 각 사이트 파일에 남긴다.

- `useStoredValue` 는 댓글 읽음, 터치 안내, trip 의 움직임 설정이 쓴다. 댓글 읽음은 사용자마다 키가 다르다.
- 익명 설정은 쿠키를 먼저 읽고 값이 맞지 않으면 저장소를 읽는다. 이 규칙은 iidx-rank 에 남기고 구독과 알림만 가져다 쓴다.
- 터치 안내는 포인터 종류가 바뀌는 것도 함께 구독한다.
- blog 의 편집기 백업은 읽기, 쓰기, 지우기만 쓴다.

잃기 쉬운 동작:

- [x] `writeStoredValue` 는 실제로 저장했을 때만 참을 돌려준다. 메모리에만 두면 거짓이다
- [ ] iidx-rank 에서 저장소와 쿠키가 모두 막히면 저장하지 못했다는 알림이 나온다
- [x] 저장이 다시 되면 메모리에 두었던 값을 지운다. 옛 값이 계속 보이지 않는다
- [ ] 저장 키와 쿠키 이름이 그대로다. 방문자의 설정이 남는다
- [x] 서버 화면은 저장된 값을 모르는 상태로 그려지고 hydration 오류가 없다
- [x] 다른 탭에서 바꾼 값이 바로 반영된다

## 저장하지 않은 변경 경고

새 파일: `src/shared/hooks/use-unsaved-changes-warning.ts`

원본:

- `apps/trip/shared/hooks/use-unsaved-changes.ts` (바탕)
- `apps/iidx-rank/src/shared/hooks/use-unsaved-changes-warning.ts`
- `apps/blog/widgets/site-settings/site-settings-form.client.tsx`
- `apps/blog/features/editor/use-editor-controller.ts`

```ts
useUnsavedChangesWarning(isEnabled: boolean): void
```

공통 글 작성 폼이 쓰므로 폼보다 먼저 만든다.

잃기 쉬운 동작:

- [x] `preventDefault()` 와 `returnValue` 를 함께 쓴다. 예전 브라우저는 뒤쪽이 있어야 경고한다
- [x] 저장한 뒤에는 경고하지 않는다
- [ ] blog 의 편집기는 저장하는 중과 다른 작업 중에도 경고한다. 조건은 편집기가 계산해 넘긴다
- [x] 화면 안의 링크로 이동할 때는 막지 않는다. 지금과 같다

## 사이트 폴더로 옮기는 파일

공통으로 만들지 않고 자리만 옮기는 파일이다. 폴더째 옮기는 것은 아래와 같다. 앞의 절에서 다룬 파일은 뺀다.

| 지금 자리 | 새 폴더 |
| --- | --- |
| `apps/iidx-rank/src/entities/board/` | `src/entities/iidx-rank/board/` |
| `apps/iidx-rank/src/entities/block/` | `src/entities/iidx-rank/block/` |
| `apps/iidx-rank/src/shared/constants/board.ts` | `src/shared/iidx-rank/constants/` |
| `apps/iidx-rank/src/shared/server/db/board-schema.ts` | `src/shared/iidx-rank/server/db/` |
| `apps/iidx-rank/src/widgets/board-list/` | `src/widgets/iidx-rank/board-list/` |
| `apps/iidx-rank/src/widgets/board-post/` | `src/widgets/iidx-rank/board-post/` |
| `apps/iidx-rank/src/widgets/board-editor/` | `src/widgets/iidx-rank/board-editor/` |
| `apps/iidx-rank/src/widgets/home-dashboard/` | `src/widgets/iidx-rank/home-dashboard/` |
| `apps/iidx-rank/src/app/[locale]/(shell)/board/` | `src/app/sites/iidx-rank/[locale]/(shell)/board/` |
| `apps/trip/entities/community/` | `src/entities/trip/community/` |
| `apps/trip/shared/constant/community.ts` | `src/shared/trip/constants/` |
| `apps/trip/shared/db/schema/community.ts` | `src/shared/trip/server/db/` |
| `apps/trip/widgets/community/` | `src/widgets/trip/community/` |
| `apps/trip/app/[locale]/(shell)/boards/` | `src/app/sites/trip/[locale]/(shell)/boards/` |
| `apps/blog/widgets/comment/` | `src/widgets/blog/comment/` |
| `apps/blog/widgets/article-list/` | `src/widgets/blog/article-list/` |
| `apps/blog/widgets/post-detail/` | `src/widgets/blog/post-detail/` |

레이어나 이름이 바뀌는 것은 아래와 같다.

| 원본 | 새 자리 |
| --- | --- |
| `apps/trip/widgets/community/board-list.tsx` | `src/features/trip/community/` |
| `apps/trip/widgets/community/admin-reports-widget.tsx` | `src/widgets/trip/report/` |
| `apps/trip/features/community/report-dialog.tsx` | `src/features/trip/report/` |
| `apps/trip/features/community/report-row.tsx` | `src/features/trip/report/` |
| `apps/trip/entities/community/community.repository.report.ts` | `src/entities/trip/report/` |
| `apps/blog/features/comment/comment.constant.ts` | `src/widgets/blog/comment/` |
| `apps/blog/features/comment/comment-thread.client.tsx` | `src/widgets/blog/comment/comment-section.client.tsx` 에 합친다 |
| `apps/iidx-rank/src/widgets/board-list/board-frame.tsx` | `src/widgets/iidx-rank/board-frame/` |
| `apps/iidx-rank/src/widgets/board-list/board-list-skeleton.tsx` | `src/widgets/iidx-rank/board-list/` |
| `apps/iidx-rank/src/widgets/board-editor/board-sign-in-prompt.tsx` | `src/widgets/iidx-rank/board-editor/` |
| `apps/iidx-rank/src/widgets/board-post/board-comments-query.ts` | `src/widgets/iidx-rank/board-post/` |
| `apps/iidx-rank/src/entities/board/comment-excerpt.ts` | `src/entities/iidx-rank/board/` |
| `apps/trip/widgets/community/community-home.tsx` | `src/widgets/trip/community/` |
| `apps/trip/features/community/public-trip-lines.tsx` | `src/features/trip/community/` |
| `apps/trip/features/community/public-trip-line.tsx` | `src/features/trip/community/` |
| `apps/trip/features/community/public-trip-card.tsx` | `src/features/trip/community/` |
| `apps/trip/features/community/public-trip-grid.tsx` | `src/features/trip/community/` |
| `apps/trip/features/community/board-badge.tsx` | `src/features/trip/community/` |
| `apps/trip/features/community/board-cells.tsx` | `src/features/trip/community/` |
| `apps/trip/features/community/search-form.tsx` | `src/shared/ui/search-form.tsx` 로 대체 |
| `apps/trip/features/community/section-heading.tsx` | `src/shared/ui/section-bar.tsx` 로 대체 |
| `apps/blog/features/comment/comment-composer-placeholder.tsx` | `src/features/blog/comment/` |
| `apps/blog/features/comment/comment-closed-notice.tsx` | 댓글 구역 widget 안에 넣는다 |
| `apps/blog/features/log/log-feed-appended-rows.client.tsx` | `src/widgets/blog/log/` |
| `apps/blog/features/log/log-feed-provider.client.tsx` | `src/widgets/blog/log/` |
| `apps/blog/features/log/log-entry-delete.client.tsx` | `src/widgets/blog/log/` |
| `apps/blog/widgets/post-card/post-card.tsx` | `src/features/blog/post/` |
| `apps/blog/widgets/post-card/post-card-matrix.tsx` | `src/features/blog/post/` |
| `apps/blog/widgets/post-card/post-card-matrix.type.ts` | `src/features/blog/post/` |
| `apps/blog/widgets/post-detail/post-pager.tsx` | `src/features/blog/post/` |
| `apps/blog/features/post-detail/post-edit-link.tsx` | `src/features/blog/post/` |
| `apps/blog/entities/home.ts` | `src/entities/blog/home-stats.ts` |
| `apps/blog/lib/constants.ts` 의 주인 `id`, 통계 번호 두 개 | `src/shared/blog/constants/site.ts` |

`apps/blog/entities/home.ts` 는 글, 카테고리, 로그의 수를 모으고 로그인 화면만 쓴다. `apps/blog/lib/constants.ts` 의 `SITE_URL` 은 옮기지 않고 `seo-metadata.md` 의 `getSiteOrigin` 으로 바꾼다. 통계 번호는 blog 의 layout 에서만 쓴다.

나누면서 새로 생기는 blog 파일의 이름은 아래와 같다.

- 로그 작성: 화면은 `src/features/blog/log/log-composer-form.tsx`, 데이터 연결은 `src/widgets/blog/log/log-composer.client.tsx`
- 댓글 한 줄의 수정과 삭제 상태: `src/widgets/blog/comment/comment-row.client.tsx`
- 글 주소 상수: `src/shared/blog/constants/article-path.ts`

옮기면서 확인할 것:

- [ ] blog 의 댓글 자리 주소 `#comments` 가 그대로다. 로그인한 뒤 이 자리로 돌아온다
- [ ] blog 댓글의 "작성자" 표시는 글 작성자의 `id` 로 정한다. `src/widgets/blog/comment/` 가 `OWNER_USER_ID` 를 넘긴다
- [ ] blog 의 댓글은 공개 목록을 먼저 그리고, 로그인한 사람에게는 개인 목록으로 바꿔 보인다
- [ ] `comment-excerpt.ts` 는 `src/shared/lib/truncate-text.ts` 를 쓴다. 글자 가운데가 끊기지 않게 코드 포인트로 자른다
- [ ] 로그를 더 불러온 뒤에도 그 로그에 삭제 버튼이 있다. `log-entry-row.tsx` 는 삭제 버튼을 속성으로 받고, 더 불러온 줄을 그리는 파일도 widget 으로 올린다
- [ ] 로그 작성은 화면과 데이터 연결로 나눈다. 형식과 크기 검사, 일부만 실패한 업로드 처리, 관리자가 아니면 숨기기, 게시한 뒤 더 불러온 목록 비우기는 widget 에 남긴다
- [ ] 로그의 `data-slot` 값 `log-entry` 와 `log-attach-input` 이 그대로다. hub 저장소의 브라우저 시험이 쓴다
- [ ] 댓글이 닫힌 글의 안내에는 제목 안의 아이콘과 바깥 여백이 있다
- [ ] blog 의 글 주소 문자열을 `article-path.ts` 하나로 모은다. 지금 `/article/`, `/edit/`, `/preview/` 를 직접 적은 파일이 여럿이다
- [ ] iidx-rank 의 `/board` 주소는 `board-page.ts` 의 함수로, trip 의 `/boards/` 주소는 경로 함수로 모은다
- [ ] iidx-rank 의 글 화면은 메타데이터와 본문에서 같은 글을 두 번 읽는다. 인자가 문자열 하나인 `readPostRow` 를 React 의 `cache` 로 감싼다. `getBoardPost` 를 감싸면 인자가 달라 줄지 않는다
- [ ] iidx-rank 의 사이트맵용 글 조회는 `'use cache'` 대신 `unstable_cache` 를 쓴다
- [ ] trip 의 글과 게시판을 다시 만드는 호출은 `src/shared/server/revalidate-site-path.ts` 를 거친다
- [ ] trip 에서 사용자를 차단하면 모든 글의 댓글 조회를 무효화한다. 조회 키에 댓글 전체를 가리키는 값을 더한다. 서버가 그린 화면을 다시 받는 `router.refresh()` 는 각 widget 에 남긴다
- [ ] trip 의 댓글과 좋아요 API 는 볼 수 있는 글에만 답한다
- [ ] trip 의 `findAttachTripOptions` 와 `isBlockedAuthor` 는 앱에서 쓰지 않는다. 옮기지 않고 테스트와 모의 함수도 함께 지운다
- [ ] trip 의 글쓰기 통계 호출은 Vercel Analytics 와 함께 지운다

trip 의 신고 화면에는 이전부터 있던 문제가 있다. 추천은 옮기면서 함께 고치는 것이다. 모두 고치기로 정했다.

- 사유를 고르지 않으면 번역 키가 그대로 보인다.
- 지운 글, 지운 댓글, 탈퇴한 사용자의 이름이 번역되지 않는다. 문구 대신 상태를 돌려주고 화면에서 번역한다.
- 신고로 숨긴 댓글은 댓글 수와 채택에 반영되지 않는다.
- 처리한 신고는 목록에서 빠져 복원과 해제 버튼에 닿기 어렵다.
- 이미 지운 대상을 다시 숨기면 오류가 나고 신고가 닫히지 않는다.

## 합치지 않는 것

- **댓글 구역의 데이터 연결** (`src/widgets/blog/comment/comment-section.client.tsx`, `src/widgets/iidx-rank/board-post/board-comments.tsx`, `src/widgets/trip/community/comments-widget.tsx`): 목록을 받는 방법과 쪽 나누기, 답글, 채택이 서로 달라 합치면 분기만 늘어난다.
- **글 작성과 수정 화면의 데이터 연결**: 저장소, 주소, 권한을 확인하는 자리가 다르다. 폼을 합치면 값을 바꾸는 코드만 남는다.
- **게시판 목록 화면**: iidx-rank 는 게시판이 하나이고 공지를 나누며, trip 은 여러 개이고 검색이 있다. 행과 쪽 이동만 함께 쓴다.
- **게시글 상세 화면**: 동작 목록과 데이터가 오는 곳이 다르다. 머리글과 확인 대화상자만 함께 쓴다.
- **게시판 라우트**: 주소와 메타데이터가 사이트마다 다르고 공개 주소를 유지해야 한다.
- **게시판과 댓글 데이터**: DB, 삭제 방식, 답글과 점수 규칙이 달라 공통에 남는 것이 없다.
- **차단 데이터**: DB, 식별자, 응답이 모두 다르다. iidx-rank 의 요청 함수는 서버 함수와 이름이 같으므로 `requestBlock`, `requestUnblock` 으로 바꾼다.
- **작성자 이름 메뉴** (`src/features/iidx-rank/user-name-menu/user-name-menu.tsx`): 공개 프로필 여부와 핸들로 차단하는 규칙이 iidx-rank 에만 있다. 프로필도 차단 권한도 없으면 글자만 보이는 분기를 유지한다.
- **게시판 종류 배지**: trip 만 쓴다. 두 파일이 쓰므로 컴포넌트로 남긴다.
- **게시판 바로가기**: trip 만 쓰고, 스크롤을 유지하는 `BarLinkGroup` 과 동작이 다르다.
- **iidx-rank 대시보드의 댓글 행과 읽음 표시**: 내 글에 달린 댓글을 보이는 곳이 iidx-rank 뿐이다.
- **블로그 전용 글 화면**: 목록 필터, 이전 글과 다음 글, 같은 분류의 글은 blog 에만 있다.
- **블로그 글 머리글과 게시판 머리글**: blog 에는 발췌, 초안과 숨김 표시, 폭에 따라 숨는 정보가 있어 넣으면 분기가 늘어난다.
- **블로그 로그 작성과 댓글 폼**: 로그에는 이미지 첨부와 왼쪽 레일 배치가 있다.
- **trip 의 글 좋아요와 여행 좋아요 저장소**: 순서는 같지만 테이블과 열이 모두 달라 합치면 더 길어진다. 타입만 `LikeState` 하나로 줄인다.
- **trender 의 북마크와 읽음 저장소**: DB 를 hub 로 옮기므로 앱에 남지 않는다. 화면은 hub API 를 부른다.
- **신고와 신고 관리**: trip 에만 있고 trip 의 DB 와 관리자 역할을 쓴다. `gumyo.net/admin` 은 hub 의 관리 화면이다.
- **여행 목록 줄과 글 압축 행**: 정보가 두 줄이고 항목이 다르다. 빈 목록 모양만 맞춘다.
- **Sharpening 의 `CommentThread`**: 문구가 한국어로 고정돼 있고 관리자 동작과 답글 자리가 없다. 저장 결과를 기다리지 않고 입력을 지운다.
- **Sharpening 의 `PostCard`**: 링크 컴포넌트와 제목 태그를 넣을 수 없고 초안 표시 자리가 없다. 태그가 링크가 아니다.
- **Sharpening 의 `LogFeed`**: 작성할 때 본문만 넘겨 이미지를 붙일 수 없다.
