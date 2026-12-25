# 프로필과 사용자 표시 공통화

기준일: 2026-12-25. 아바타, 사용자 이름 묶음, 공개 프로필, 프로필 설정, 계정 메뉴에서 여러 사이트가 함께 쓰는 것을 정리한다. 파일 이름은 [이름과 구조](../structure.md) 의 공통 파일 이름표를 따른다.

- 원본 경로는 병합 전 레포 기준이다. 파일의 일부만 옮기는 곳은 어느 부분인지 적었다.
- 체크박스는 합칠 때 잃기 쉬운 동작이다. 구현한 사람이 코드와 화면에서 하나씩 확인하고 체크한다.
- 코드를 읽고 쓴 문서다. 화면은 실행하지 않았다. 크기와 줄바꿈은 구현할 때 화면으로 확인한다.
- 공통 컴포넌트는 번역 함수를 부르지 않는다. 문구와 날짜는 사이트가 만들어 넘긴다.
- 테스트는 `tests/<레이어>/<사이트 또는 공통 이름>/` 로 옮긴다.

## 이름의 머리글자

- 새 파일: `src/shared/lib/get-initials.ts`
- 모양: `getInitials: (name: string) => string`
- 쓰는 곳: `src/shared/ui/user-avatar.tsx`. 다른 곳에서 직접 부르지 않는다.

원본:

- `apps/blog/features/site-header/viewer-menu.client.tsx` 의 `readInitials`
- `apps/blog/widgets/log/log-profile-identity.tsx` 안의 같은 계산
- `apps/iidx-rank/src/features/user-avatar/user-avatar.tsx`, `apps/storage/features/header/user-dropdown.tsx`, `apps/storage/features/mypage/profile-card.tsx` 의 첫 글자 계산

규칙은 하나다. 앞뒤 공백을 떼고, 공백으로 나눈 낱말의 첫 글자를 이어 두 자까지 쓰고, 대문자로 바꾼다. Sharpening `UserCard` 가 안에서 쓰는 규칙과 같아서 두 화면의 글자가 어긋나지 않는다. 사이트마다 다른 값은 받지 않는다.

- [x] 한 낱말 이름은 한 글자다
- [x] 이름 앞뒤와 사이에 공백이 여러 개 있어도 빈 글자가 들어가지 않는다
- [x] 빈 이름은 오류 없이 빈 문자열이다

## 사용자 아바타

- 새 파일: `src/shared/ui/user-avatar.tsx`
- 모양: `UserAvatar: FC<{ name: string; avatarUrl: string | null; className?: string }>`
- 쓰는 사이트: blog, gumyo, iidx-rank, storage, trip
- Sharpening: `Avatar`, `AvatarImage`, `AvatarFallback` 을 안에서 쓴다. 이 셋은 조각만 주고 머리글자를 계산하지 않아 얇은 조합이 하나 필요하다.

원본은 `apps/iidx-rank/src/features/user-avatar/user-avatar.tsx` 다. 이것을 쓰거나 같은 조합을 직접 만든 파일은 18개이고 아바타는 21개다.

- iidx-rank 7개 파일
    - `apps/iidx-rank/src/features/dashboard-profile/dashboard-identity.tsx`
    - `apps/iidx-rank/src/features/profile-header/profile-header.tsx`
    - `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`
    - `apps/iidx-rank/src/widgets/user-list/user-list.tsx`
    - `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
    - `apps/iidx-rank/src/widgets/board-post/board-post.tsx`
    - `apps/iidx-rank/src/widgets/board-post/board-comment-item.tsx`
- blog 5개 파일
    - `apps/blog/features/comment/comment-item.client.tsx`
    - `apps/blog/features/site-header/viewer-menu.client.tsx` (2개)
    - `apps/blog/features/log/log-composer.client.tsx` (2개)
    - `apps/blog/features/log/log-entry-row.tsx`
    - `apps/blog/widgets/log/log-profile-identity.tsx`
- trip 4개 파일
    - `apps/trip/features/profile/profile-header.tsx`
    - `apps/trip/features/profile/profile-image-field.tsx`
    - `apps/trip/features/app-shell/user-menu.tsx`
    - `apps/trip/features/community/author-chip.tsx`
- storage 2개 파일
    - `apps/storage/features/mypage/profile-card.tsx`
    - `apps/storage/features/header/user-dropdown.tsx` (2개)

사이트마다 다른 것은 크기뿐이다. `className` 으로 받는다. blog 의 로그 화면은 머리글자를 문자열로 직접 적었으므로 작성자 이름을 넘기게 바꾼다.

- [ ] 주소가 `null` 이거나 빈 문자열이면 `AvatarImage` 를 그리지 않는다. 세션의 `image` 는 `undefined` 일 수 있으므로 `?? null` 로 넘긴다
- [ ] 이미지의 `alt` 는 빈 값이고 대체 글자는 `aria-hidden` 이다. 이름은 옆의 글자가 읽어 준다
- [ ] `log-composer.client.tsx` 의 작은 아바타는 `xl` 보다 좁을 때 이름 글자가 숨는다. `sr-only` 이름을 함께 둔다
- [ ] `size-6` 의 대체 글자는 `text-3xs` 다. iidx-rank 가 쓰던 `text-xs` 로 두면 한글이나 일본어 두 글자가 칸을 넘는다
- [ ] `size-16` 이상은 글자를 키운다. iidx-rank 는 머리글에 `text-2xl`, 설정에 `text-xl` 을 `className` 의 `[&_[data-slot=avatar-fallback]]` 로 준다
- [ ] 서버 컴포넌트와 클라이언트 컴포넌트에서 모두 쓸 수 있다. trip 의 프로필과 글 목록은 서버에서 그린다

## 아바타, 이름, 보조 줄

- 새 파일: `src/shared/ui/user-identity.tsx`
- 모양: `UserIdentity: FC<{ name: string; avatarUrl: string | null; title?: ReactNode; badge?: ReactNode; description?: ReactNode; avatarClassName?: string; className?: string }>`
- 쓰는 사이트: blog, gumyo, iidx-rank, storage, trip
- Sharpening: `UserAvatar` 를 거쳐 `Avatar` 를 쓴다. `Item` 은 제목과 설명이 문자열뿐이라 링크, 제목 태그, 배지를 넣지 못한다. `UserCard` 는 테두리와 여백이 고정된 카드라 줄 안에 넣지 못한다.

직접 쓰는 곳:

- `apps/iidx-rank/src/features/dashboard-profile/dashboard-identity.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list.tsx` 의 아바타와 이름
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx` 의 아바타와 이름. 공통 `src/features/blocked-user-list/blocked-user-list.tsx` 안에서 쓴다
- `apps/blog/widgets/log/log-profile-identity.tsx`
- `apps/blog/features/log/log-entry-row.tsx` 의 머리글
- `apps/blog/features/log/log-composer.client.tsx` 의 왼쪽 칸

계정 메뉴의 사용자 요약도 이것을 쓴다. 그 원본은 "계정 메뉴" 절에 있다.

사이트마다 달라서 속성으로 받는 것:

- `title`: 이름 자리의 요소. 로그 프로필은 `h2`, 사용자 목록은 프로필 링크다. 없으면 `name` 을 그린다.
- `badge`: iidx-rank 의 공개와 비공개, blog 의 `ADMIN`.
- `description`: 이메일, 아이디와 팔로워 수, 시각, 소개 문장.

글자 크기는 이름 `text-xs`, 보조 줄 `text-2xs` 가 기본이다. 로그 프로필의 `h2` 처럼 큰 제목은 `title` 로 넘긴 요소가 크기를 정한다.

- [ ] `description` 을 공통에서 자르지 않는다. 로그 소개는 여러 줄로 이어진다. 이메일과 아이디는 넘기는 쪽이 `truncate` 를 붙인다
- [ ] 이름과 보조 줄을 감싼 칸에 `min-w-0` 이 있어 긴 이름이 옆의 버튼을 밀지 않는다
- [ ] 컴포넌트의 바깥과 `title` 자리에 `relative` 가 없다. 사용자 목록은 링크의 `after:absolute after:inset-0` 이 `li` 까지 넓어져 행 전체를 누르게 한다
- [ ] 사용자 목록의 초점 표시가 이름 크기가 아니라 행 전체에 나온다
- [ ] 팔로워 수와 팔로잉 수는 프로필 조회가 끝나기 전에는 숨긴다
- [ ] 로그 소개에 가나가 있으면 `lang='ja'` 를 붙인다. 이 판정은 blog 에 둔다
- [ ] 로그 소개가 비면 문단을 만들지 않는다
- [ ] 로그 한 건의 머리글은 높이가 `h-8` 이다. 두 줄의 높이가 그 안에 들어간다
- [ ] 로그 아바타 주소 `LOG_AVATAR_SRC` 는 blog 의 `log-profile.tsx` 가 `avatarUrl` 로 넘긴다
- [ ] `dashboard-identity.tsx` 의 `counts` 타입에서 그리지 않는 `playedCount` 를 뺀다

## 작성자 한 줄

- 새 파일: `src/shared/ui/author-chip.tsx`
- 모양: `AuthorChip: FC<{ name: string; avatarUrl: string | null; title?: ReactNode; meta?: ReactNode; className?: string }>`
- 쓰는 사이트: iidx-rank, trip
- Sharpening: `UserAvatar` 를 거쳐 `Avatar` 를 쓴다. 이름과 시각을 한 줄에 놓는 컴포넌트는 없다.

원본:

- `apps/trip/features/community/author-chip.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-post.tsx` 의 작성자 줄

`UserIdentity` 는 두 줄, `AuthorChip` 은 한 줄이다. 방향을 고르는 속성으로 묶지 않는다.

사이트마다 달라서 속성으로 받는 것:

- `title`: trip 은 프로필 링크, iidx-rank 는 프로필 보기와 차단이 나오는 메뉴다.
- `meta`: 작성 시각. 형식은 사이트가 정한다. 시각은 `src/shared/ui/timestamp.tsx` 로 그린다.

trip 은 `PostAuthor` 를 받아 `title` 과 `meta` 를 채우는 얇은 컴포넌트를 `src/features/trip/post-author/post-author.tsx` 에 둔다. 아래 다섯 곳이 쓴다.

- `apps/trip/features/community/post-row.tsx`
- `apps/trip/features/community/post-header.tsx`
- `apps/trip/features/community/report-row.tsx`
- `apps/trip/features/community/public-trip-card.tsx`
- `apps/trip/widgets/trip-viewer/public-trip-actions.tsx`

trip 의 나머지 두 곳(댓글, 차단 목록)과 iidx-rank 의 댓글은 이 컴포넌트를 쓰지 않는다. `apps/trip/features/community/comment-item.tsx` 와 `apps/iidx-rank/src/widgets/board-post/board-comment-item.tsx` 는 `src/features/comment/comment-item.tsx` 의 아바타, 이름, 시각 자리에 따로 넘긴다. `apps/trip/features/profile/blocked-users-section.tsx` 는 `src/features/blocked-user-list/blocked-user-list.tsx` 를 쓴다.

- [ ] trip 의 아이디가 `null` 이면 링크 없이 이름만 그린다
- [ ] 글꼴과 글자 크기를 정하지 않고 부모 것을 물려받는다. trip 은 자리마다 `text-2xs` 와 `text-xs` 가 다르다
- [ ] iidx-rank 의 글 상세에서 `meta` 에는 작성 시각만 넣는다. 수정 시각과 버튼은 바깥 `flex-wrap` 줄의 형제로 둔다. 함께 넣으면 좁은 화면에서 가로로 넘친다
- [ ] iidx-rank 의 이름 메뉴에 주던 `font-medium text-foreground` 를 유지한다
- [ ] 여행 카드는 카드 전체가 링크다. 작성자를 감싼 `relative z-10` 요소를 지우지 않아야 프로필 링크를 누를 수 있다
- [ ] 바깥 요소는 `span` 이다. 문장이나 `span` 안에서도 쓴다
- [ ] 시각은 줄어들지 않고 이름만 잘린다

## 공개 프로필 머리글

- 새 파일: `src/features/profile-header/profile-header.tsx`
- 모양: `ProfileHeader: FC<{ name: string; handle: string; avatarUrl: string | null; bio: string | null; stats: readonly { id: string; label: ReactNode; value: ReactNode }[]; headingLevel: 'h1' | 'h2'; badge?: ReactNode; banner?: ReactNode; action?: ReactNode }>`
- 쓰는 사이트: iidx-rank, trip
- Sharpening: `UserAvatar` 와 `FactTiles` 를 거쳐 `Avatar` 를 쓴다. `UserCard` 는 소개의 줄바꿈을 지우고, 긴 이름을 자르고, 아바타 크기가 고정이고, 버튼 자리가 없다.

원본:

- `apps/iidx-rank/src/features/profile-header/profile-header.tsx`
- `apps/trip/features/profile/profile-header.tsx`

사이트마다 달라서 속성으로 받는 것:

- `headingLevel`: iidx-rank 는 화면 제목 `h1` 이 따로 있어 `h2`, trip 은 이름이 유일한 `h1` 이다. trip 에 "프로필" 같은 제목 막대를 새로 두지 않는다.
- `banner`: trip 의 대문이다. iidx-rank 는 넘기지 않는다.
- `badge`: iidx-rank 의 비공개 표시다.
- `stats`: iidx-rank 는 팔로워와 플레이한 보면, trip 은 포인트와 가입일이다. 이름과 값으로 나눠 넘긴다.
- `action`: 이름 오른쪽의 버튼이다. iidx-rank 는 팔로우나 설정, trip 은 본인일 때 설정 링크다.

- [ ] 소개는 빈 값이면 그리지 않는다. iidx-rank 는 비면 `''`, trip 은 `null` 이다
- [ ] 소개의 줄바꿈이 보인다(`whitespace-pre-wrap`)
- [ ] 긴 이름과 아이디는 자르지 않고 줄을 바꾼다
- [ ] trip 은 대문 이미지가 없어도 같은 비율의 빈 칸을 그린다
- [ ] 수치는 언어에 맞춘 숫자 형식을 거친 값을 넘긴다. iidx-rank 는 지금 번역 문구가 천 단위를 나눈다
- [ ] iidx-rank 의 세 언어 문구에 이름만 있는 "팔로워" 와 "플레이한 보면" 을 추가한다
- [ ] trip 프로필의 `h1` 은 사용자 이름이다
- [ ] 비공개 배지는 비공개 프로필에만 나온다
- [ ] `apps/trip/tests/features/profile/profile-header.test.tsx` 를 나눈다. 이름, 아이디, 소개 시험은 공통으로, 포인트와 가입일과 설정 링크 시험은 trip 프로필 화면 시험(`apps/trip/tests/widgets/profile/profile-page.test.tsx`)으로 옮긴다

## 프로필 이미지 올리기

- 새 파일: `src/features/image-field/image-field.tsx`
- 모양: `ImageField: FC<{ label: string; preview: ReactNode; accept: string; hint?: string; selectLabel: string; removeLabel: string; isSelectDisabled: boolean; canRemove: boolean; onSelect: (file: File) => void; onRemove: () => void }>`
- 쓰는 사이트: iidx-rank, trip
- Sharpening: `Field`, `FieldLabel`, `FieldDescription`, `Button` 을 안에서 쓴다. 파일을 고르는 입력은 `src/shared/ui/file-picker-input.tsx` 를 쓴다. `Attachment` 는 파일 이름과 크기만 받고 미리보기와 고르기 자리가 없다.

원본:

- `apps/trip/features/profile/profile-image-field.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx` 의 사진 항목

사이트마다 달라서 속성으로 받는 것:

- `preview`: 아바타는 `UserAvatar`, trip 의 대문은 3:1 비율의 이미지다. trip 의 `shape` 분기는 없앤다.
- `selectLabel`: 올리는 중의 문구도 부르는 쪽이 바꿔 넘긴다.
- `hint`: iidx-rank 는 형식과 크기 안내, trip 은 업로드를 쓸 수 없을 때의 안내다.
- `isSelectDisabled` 와 `canRemove`: 고르기와 제거를 따로 막는다. 하나로 합치면 trip 에서 업로드를 쓸 수 없을 때 기존 이미지도 지우지 못한다.

값을 보관하는 방법은 합치지 않는다. iidx-rank 는 폼 값 `avatarKey` 이고 trip 은 유지, 제거, 새 업로드의 세 상태다.

- [ ] 파일을 고른 뒤 입력값을 비운다. 비우지 않으면 같은 파일을 다시 고를 수 없다
- [ ] 고르기 창을 취소하면 아무 일도 일어나지 않는다
- [ ] 라벨을 누르면 파일 고르기가 열린다
- [ ] 한 화면에 올리기 버튼이 여러 개여도 화면 낭독기가 어느 항목의 버튼인지 읽는다. 라벨은 `aria-labelledby`, 안내는 `aria-describedby` 로 버튼과 잇는다
- [ ] 지울 이미지가 없으면 제거 버튼을 숨기지 않고 끈다. 버튼의 자리가 움직이지 않는다
- [ ] 업로드를 쓸 수 없어도 trip 에서 기존 이미지를 지울 수 있다
- [ ] 올리는 중에는 두 사이트 모두 제거를 막는다. 늦게 끝난 업로드가 제거를 덮어쓰지 않게 하려는 것이다
- [ ] 고른 즉시 형식과 크기를 검사하고, 서버에서도 같은 규칙으로 검사한다. 허용 형식은 사이트마다 다르다
- [ ] trip 의 `validateUploadMeta` 는 번역 키를 돌려준다. 번역한 문장을 보인다
- [ ] 배너 미리보기는 줄 전체를 쓰고 버튼이 그 아래로 내려간다

## 계정 메뉴

- 새 파일: `src/features/account-menu/account-menu.tsx`
- 모양: `AccountMenu: FC<PropsWithChildren<{ user: { name: string; email: string; avatarUrl: string | null }; title?: ReactNode; badge?: ReactNode; trigger: ReactElement; side?: 'top' | 'bottom'; align?: 'start' | 'end'; sideOffset?: number; contentClassName?: string; onOpenChange?: (isOpen: boolean) => void; signOutLabel: string; onSignOut: () => void }>>`
- 쓰는 사이트: blog, gumyo, iidx-rank, storage, trip
- Sharpening: `DropdownMenu` 를 안에서 쓴다. 사용자 요약은 `UserIdentity` 다. `DropdownMenuLabel` 은 영문을 대문자로 바꾸므로 이름과 이메일에 쓰지 않는다.

원본:

- `apps/storage/features/header/user-dropdown.tsx`
- `apps/blog/features/site-header/viewer-menu.client.tsx`
- `apps/trip/features/app-shell/user-menu.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx` 의 `AccountControl` 안 메뉴

공통은 사용자 요약, 구분선, 항목 자리, 로그아웃이다.

사이트마다 달라서 속성이나 자식으로 받는 것:

- `trigger`: 여는 버튼. blog 와 storage 는 머리글의 아바타 버튼, iidx-rank 와 trip 은 사이드바 줄이다.
- `title`: trip 은 아이디가 있으면 이름 대신 아이디를 보인다.
- `badge`: blog 관리자의 `ADMIN`.
- `side`, `align`, `sideOffset`, `contentClassName`: 열리는 방향과 폭.
- `onOpenChange`: blog 는 열 때 주소를 읽어 현재 글 상태를 표시한다.
- `children`: storage 는 내 정보, 보관함, 언어다. blog 관리자는 상태별 글 수와 사이트 설정이다. trip 은 테마, 모션, 언어, 설정 링크다. iidx-rank 는 내 페이지와 설정이다. 언어 목록은 `src/shared/ui/radio-menu-group.tsx` 를 쓴다.

데이터 조회와 로그아웃 호출은 `src/widgets/<사이트>/` 의 머리글이나 셸 조립이 맡는다. 로그아웃은 `src/entities/auth/use-sign-out.ts` 를 쓴다.

- [ ] 항목이 없으면 로그아웃 위의 구분선을 그리지 않는다. blog 의 일반 사용자는 항목이 없어 두 줄이 겹칠 수 있다
- [ ] 이메일과 이름이 대문자로 바뀌지 않는다
- [ ] trip 에서 아이디를 보여도 아바타 글자는 이름에서 계산한다
- [ ] iidx-rank 의 아바타 주소는 프로필 조회 결과에서 가져온다. 프로필의 `userId` 가 세션의 사용자와 같을 때만 쓴다. 계정을 바꾼 직후 다른 사람의 사진이 보이지 않게 하려는 것이다
- [ ] iidx-rank 의 표시 이름은 이름, 이메일, 기본 문구 순서로 고른다
- [ ] iidx-rank 는 내 프로필을 불러오기 전에 "내 페이지" 를 끈다. 세션을 확인하는 동안의 뼈대와 로그인 대화상자는 조립하는 쪽에 남긴다
- [ ] 로그아웃 결과의 `error` 를 확인한다. 실패하면 화면을 옮기지 않고 알린다
- [ ] 로그아웃한 뒤 이동은 사이트마다 다르다. blog 는 편집 화면이면 홈으로 보내고 나머지는 새로 고친다. storage 와 trip 은 로그인 화면으로 간다. iidx-rank 는 계정 전환 표시를 시작한다
- [ ] 로그아웃은 `onSelect` 로 처리한다
- [ ] blog 메뉴의 현재 상태 표시(`aria-current` 와 체크)가 유지된다
- [ ] trip 의 AI 설정 링크는 AI 기능이 켜졌을 때만 나온다. `apps/trip/tests/features/app-shell/user-menu.test.tsx` 의 두 시험을 trip 조립 시험으로 옮긴다
- [ ] 사이드바가 접혀도 여는 버튼의 이름이 읽힌다

## 주소로 고르는 링크 묶음

- 새 파일: `src/shared/ui/bar-link-group.tsx`. 한 칸은 `src/shared/ui/bar-link.tsx` 를 쓴다.
- 모양: `BarLinkGroup: FC<{ label: string; items: readonly { value: string; label: string; href: string }[]; value?: string; linkComponent?: ElementType; className?: string; itemClassName?: string }>`
- 쓰는 사이트: trender, trip
- Sharpening: `Tabs` 는 한 화면 안의 패널을 바꾸는 용도다. 여기는 서버가 탭마다 다른 내용을 그리므로 이동 링크가 맞다. 한 칸의 모양은 `buttonVariants` 로 만든다.

원본:

- `apps/trip/features/profile/profile-tabs.tsx`
- `apps/trip/widgets/community/explore-list.tsx` 의 정렬 줄
- `apps/trender/features/report/report-filter-bar.tsx` 의 주기와 언어
- `apps/trender/features/article/article-filter-bar.tsx` 의 언어

사이트마다 달라서 속성으로 받는 것:

- `label` 과 `items`: 묶음의 이름과 항목이다. 항목마다 값, 글자, 주소를 넘긴다.
- `value`: 현재 항목의 값이다.
- `linkComponent`: 기본값은 `next/link` 다. trip 은 `src/shared/i18n/navigation.ts` 의 `Link` 를 넘긴다.
- `className` 과 `itemClassName`: 선을 그리는 방법이 다르다. trender 는 칸마다 테두리를 둔다. trip 은 묶음의 `gap-px` 와 배경색이 선을 만들므로 `className` 으로 이것을 주고 `itemClassName` 으로 칸의 테두리를 뺀다.

- [ ] 이름이 있는 `nav` 안에 링크를 두고 현재 항목에만 `aria-current='page'` 를 준다
- [ ] `value` 가 없으면 아무 항목도 켜지 않는다. trender 홈의 언어 줄이 그렇다
- [ ] trender 기사 필터의 주소는 `/article?...` 로 유지한다. 홈에서도 같은 줄을 쓰며 누르면 기사 목록으로 이동한다. `?...` 로 줄이면 홈에 머문다
- [ ] 언어를 바꾸면 소스 조건을 지우고 검색어와 기간은 남긴다
- [ ] 누른 뒤 스크롤 위치를 유지한다(`scroll={false}`). trender 의 주 메뉴는 다른 화면으로 가므로 맨 위로 올라간다
- [ ] trip 의 주소는 `?tab=posts` 처럼 쿼리만 적는다. 일본어와 영어 화면에서 눌러도 언어가 유지된다
- [ ] trip 의 줄은 좁은 화면에서 가로로 밀리고 인쇄에서 빠진다
- [ ] `apps/trip/tests/features/profile/profile-tabs.test.tsx` 를 공통 시험으로 옮긴다. `apps/trip/tests/widgets/community/explore-list.test.tsx` 의 현재 항목 시험은 화면 시험으로 남긴다

## 주소 쿼리 바꾸기

- 새 파일: `src/shared/lib/search-params.ts`. 쿼리를 읽는 함수도 이 파일에 둔다.
- 모양: `mergeSearch: (search: string, changes: Record<string, string | number | null | undefined>) => string`
- 모양: `updateSearchParams: (changes: Record<string, string | number | null | undefined>, method?: 'replaceState' | 'pushState') => void`
- 쓰는 사이트: iidx-rank, trender, trip. blog 는 읽는 함수를 쓴다.

`mergeSearch` 는 다른 값을 지키면서 쿼리를 바꾼다. 결과가 비면 빈 문자열, 아니면 물음표가 붙은 문자열을 돌려준다. `null`, `undefined`, 빈 문자열을 넘기면 그 값을 지운다. `updateSearchParams` 는 그 결과를 주소에 반영한다. `method` 를 넘기지 않으면 `replaceState` 다. trender 는 결과를 링크와 이동에 쓰므로 앞의 함수만 쓴다.

원본:

- `apps/trip/shared/lib/search-param.ts`
- `apps/iidx-rank/src/widgets/user-page/user-page.tsx` 의 탭 바꾸기
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx` 의 댓글 쪽 바꾸기
- `apps/iidx-rank/src/widgets/board-post/board-comments-query.ts`. 합치면 지운다
- `apps/iidx-rank/src/widgets/app-shell/social-sign-in-error-notice.tsx` 의 오류 값 지우기
- `apps/trender/features/article/article-filter-bar.tsx` 의 `createHref`

기록 방식은 `method` 로 받는다. 프로필 탭과 댓글 쪽 이동은 `pushState`, 나머지는 `replaceState` 다. 기본 탭이나 첫 쪽이면 값을 빼는 규칙은 부르는 쪽이 `null` 을 넘겨 정한다.

- [x] 남는 쿼리가 없으면 물음표 없이 경로만 남는다
- [x] 결과가 지금 주소와 같으면 `history` 를 부르지 않는다
- [x] 같은 이름의 값이 여러 개면 하나로 줄인다
- [x] 관계없는 값은 그대로 남는다
- [ ] 댓글은 주소 문자열이 아니라 해석한 쪽 번호로 같은지 비교한다. 이 검사는 부르는 쪽에 남긴다
- [ ] 로그인 오류 안내는 `error` 와 `error_description` 을 한 번에 지우고, 알림이 두 번 뜨지 않는다
- [x] trender 는 조건을 풀 때 빈 문자열을 넘긴다. 이때 그 값이 주소에서 빠진다
- [ ] trip 의 공개 여행 화면은 여행 구성원일 때만 주소를 바꾼다
- [ ] trip 편집기는 서버에 다시 요청해야 하므로 `router.replace` 를 유지한다
- [x] `apps/trip/tests/shared/search-param.test.ts` 와 `apps/iidx-rank/src/widgets/board-post/__tests__/board-comments-query.test.ts` 를 공통 시험 하나로 모은다

## 이름 위, 값 아래 칸

- 새 파일: `src/shared/ui/fact-tiles.tsx`
- 모양: `FactTiles: FC<{ items: readonly { id: string; label: ReactNode; value: ReactNode; className?: string }[]; className?: string }>`
- 쓰는 사이트: blog, iidx-rank, keyboard-studio, trip
- Sharpening: `LogInfoList` 는 이름과 값이 한 줄이고 값이 문자열뿐이다. `UserCard` 의 수치 칸은 따로 내보내지 않는다. 큰 숫자는 `Typography` 의 `metric` 과 `submetric` 을 값 안에 넣는다.

원본:

- `apps/blog/widgets/log/log-profile-facts.tsx`
- `apps/blog/widgets/post-detail/post-detail-facts.tsx`
- `apps/blog/widgets/post-head/post-head-facts.tsx`
- `apps/trip/features/profile/profile-header.tsx` 의 포인트와 가입일
- `apps/trip/features/trips/trip-stat-tiles.tsx`
- `apps/iidx-rank/src/features/dashboard-profile/dashboard-import-summary.tsx` 의 네 칸
- `apps/iidx-rank/src/features/eamusement-import-counts/eamusement-import-counts.tsx`
- `apps/iidx-rank/src/features/chart-details/chart-details.tsx` 의 EX SCORE 와 미스 카운트
- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx` 의 보면 수
- `apps/keyboard-studio/widgets/build-panel.tsx` 의 `StatTile`

바깥은 `dl`, 칸은 `div` 안의 `dt` 와 `dd` 다. 이름은 `text-2xs`, 값은 `text-xs` 굵은 글자가 기본이다. 선과 배경은 그리지 않는다. 열 수, 선, 배경은 `className` 으로, 칸 너비는 항목의 `className` 으로 받는다. 값의 글자 크기는 값으로 넘긴 요소가 정한다.

- [ ] 이름을 기본으로 `eyebrow` 로 만들지 않는다. `eyebrow` 는 9px 대문자라 한글과 일본어가 작아지고 영문 이름이 모두 대문자가 된다. 영문 이름을 쓰는 글 상세와 글 머리만 `label` 에 넣는다
- [ ] 값을 기본으로 자르지 않는다. 글 상세의 태그 칸은 여러 줄이다. 로그의 값은 한 줄로 자른다
- [ ] 로그 칸은 두 열이고 `xl` 이상에서 가로 띠가 된다. 아이콘과 외부 링크를 유지한다
- [ ] 글 상세의 칸은 사이트의 열 너비에 맞고 마지막 칸이 남는 폭을 채운다
- [ ] 글 상세의 댓글 수를 바깥에서 바꿔 넣을 수 있다(`commentCountValue`)
- [ ] 글 머리의 미리보기에서는 태그에 링크가 없다
- [ ] 값이 없는 항목은 항목을 만드는 화면에서 뺀다. 수정일과 읽는 시간이 해당한다
- [ ] 날짜 값은 `time` 요소로 남는다
- [ ] trip 의 여행 통계는 숫자 애니메이션을 유지하고 0 을 흐리게 그린다. 칸이 세로로 늘어나면 이름은 위, 숫자는 아래에 붙는다
- [ ] `trip-stat-tiles.tsx` 와 `build-panel.tsx` 는 `dl` 구조가 아니었다. 바깥을 `dl` 로 바꾼다. keyboard-studio 의 `PanelSection` 은 내용을 `div` 로 감싸므로 격자를 가진 `dl` 을 그 안에 둔다
- [ ] 겹치는 `gap-px` 격자에는 불투명한 선 색을 쓴다. 어두운 테마에서 겹친 선이 진해진다

## 이름 왼쪽, 값 오른쪽 목록

- 새 파일: `src/shared/ui/fact-list.tsx`
- 모양: `FactList: FC<{ items: readonly { id: string; label: ReactNode; value: ReactNode; className?: string }[]; className?: string }>`
- 쓰는 사이트: blog, iidx-rank, storage
- Sharpening: 값이 문자열뿐이고 한 열이며 한 줄로 잘려도 되는 목록은 `LogInfoList` 를 바로 쓴다. `LogInfoList` 는 값을 항상 자르고, 행마다 선이 있고, `dl` 이 아니라 `ul` 이다. 아래 원본은 `time`, 스위치, 두 열, 줄바꿈 가운데 하나 이상이 필요하다.

원본:

- `apps/blog/widgets/login/login-fact-list.tsx`
- `apps/blog/widgets/editor/editor-post-info-section.client.tsx` 의 글 정보
- `apps/storage/features/storage/detail-row.tsx`. 합치면 지운다
- `apps/storage/features/storage/file-detail-body.tsx` 의 정보 목록
- `apps/iidx-rank/src/features/eamusement-player-info/eamusement-player-info.tsx`
- `apps/iidx-rank/src/features/dashboard-profile/dashboard-player-info.tsx`
- `apps/iidx-rank/src/features/eamusement-import-status/eamusement-import-status.tsx`
- `apps/iidx-rank/src/features/profile-eamusement-summary/profile-eamusement-summary.tsx`
- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx` 의 아래쪽 목록
- `apps/iidx-rank/src/features/notes-radar-list/notes-radar-list.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` 의 곡 목록 정보

`apps/luck/ui/sales-info.tsx` 에도 같은 목록이 있다. luck 은 새 시안으로 다시 만들 때 필요하면 쓴다.

줄 사이의 선, 여백, 열 수는 `className` 으로 받는다. 두 열 가운데 한 행이 전체 폭을 쓰면 항목의 `className` 에 `col-span-2` 를 준다.

- [ ] 이름은 줄어들지 않고 긴 값은 줄을 바꾼다. 한 줄로 자를 곳은 값으로 넘긴 요소가 정한다
- [ ] storage 의 MIME, ID, 파일 이름처럼 띄어쓰기가 없는 긴 값도 줄을 바꾼다(`wrap-anywhere`)
- [ ] storage 의 공개 여부는 `label` 에 `Label`, `value` 에 `Switch` 를 넣고 `htmlFor` 로 잇는다. 라벨을 눌러도 바뀐다
- [ ] storage 의 폴더에는 크기, MIME, 공개 여부가 나오지 않는다
- [ ] blog 의 글 정보는 `time` 의 `dateTime` 을 유지하고, 글 상태에 따라 이름이 `SCHEDULED` 와 `PUBLISHED` 로 바뀐다
- [ ] 플레이 횟수와 마지막 동기화 시각은 두 열을 모두 쓴다
- [ ] 노트 레이더는 한 열, 두 열, 세 열로 쓰인다. 값이 없으면 `-` 를 그린다
- [ ] 곡 목록 정보의 행 높이(`h-8`)를 유지한다. 두 줄이 되어도 아래 내용이 밀리지 않는다
- [ ] 곡 목록의 날짜는 Asia/Tokyo 로 표시하고, 해석할 수 없으면 안내 문구를 보인다

## 프로필 주소

- 새 파일: `src/shared/lib/profile-pathname.ts`
- 모양: `getProfilePathname: (handle: string) => string`
- 쓰는 사이트: iidx-rank, trip

두 사이트 모두 `/u/<아이디>` 를 쓴다. 원본은 `apps/iidx-rank/src/entities/profile/profile-page.ts` 의 같은 이름 함수다. 함수 안에서 `encodeURIComponent` 를 한다. 사이트마다 다른 값은 없다.

주소를 직접 적은 여덟 곳을 바꾼다.

- `apps/iidx-rank/src/features/user-name-menu/user-name-menu.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx`
- `apps/trip/features/community/author-chip.tsx`
- `apps/trip/features/app-shell/user-menu.tsx`
- `apps/trip/app/[locale]/(shell)/u/[username]/page.tsx` (2곳)
- `apps/trip/app/sitemap.ts`
- `apps/trip/shared/lib/json-ld.ts`

이미 함수를 쓰는 iidx-rank 파일은 가져오는 경로만 바꾼다.

- `apps/iidx-rank/src/widgets/home-dashboard/home-profile-panel.tsx`
- `apps/iidx-rank/src/widgets/home-dashboard/home-recent-panel.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list.tsx`
- `apps/iidx-rank/src/features/json-ld/board-post-json-ld.tsx`
- `apps/iidx-rank/src/features/json-ld/user-list-json-ld.tsx`
- `apps/iidx-rank/src/features/json-ld/profile-json-ld.tsx`
- `apps/iidx-rank/src/app/sitemap.ts`
- `apps/iidx-rank/src/app/[locale]/(shell)/u/[handle]/page.tsx`

- [ ] 부르는 쪽에 있던 `encodeURIComponent` 를 지워 두 번 바꾸지 않는다. trip 의 화면, sitemap, JSON-LD 에 있다
- [ ] trip 의 재검증에는 이 함수를 쓰지 않는다. `src/shared/server/revalidate-site-path.ts` 에 내부 경로 형식을 넘긴다
- [ ] `getProfilePageTitle`, `USERS_PATHNAME`, `getUserListPathname` 은 iidx-rank 만 쓰므로 `src/entities/iidx-rank/profile/profile-page.ts` 에 남긴다

## iidx-rank 의 플레이어 정보

한 사이트 안의 중복이라 사이트 폴더에 둔다.

- 새 파일: `src/features/iidx-rank/eamusement-player-info/eamusement-player-info.tsx`
- 모양: `EamusementPlayerInfo: FC<{ player: ImportStatus['player']; className?: string }>`
- 쓰는 곳: 홈의 프로필 칸, 기록 가져오기의 최근 결과
- Sharpening: `FactList` 의 설명을 따른다.

원본:

- `apps/iidx-rank/src/features/eamusement-player-info/eamusement-player-info.tsx`
- `apps/iidx-rank/src/features/dashboard-profile/dashboard-player-info.tsx`

다섯 행을 만드는 코드가 같다. 다른 것은 격자 간격, 긴 값의 처리, 플레이 횟수 칸의 너비다. 간격은 `className` 으로 받고 나머지는 아래처럼 통일한다.

- [ ] 긴 값은 줄을 바꾼다
- [ ] 플레이 횟수는 두 열을 모두 쓴다
- [ ] 값이 없으면 `-` 를 그리고, DJ POINT 는 소수 두 자리다
- [ ] 숫자는 화면 언어의 형식을 따른다
- [ ] 홈에서는 좁은 화면에서도 두 열이고, 기록 가져오기에서는 `sm` 미만에서 한 열이다
- [ ] 가져온 방법(확장 프로그램, 파일)의 이름표 `CHANNEL_LABEL_KEYS` 를 같은 사이트 폴더의 한 곳에 둔다. 지금 `apps/iidx-rank/src/features/dashboard-profile/dashboard-import-summary.tsx` 와 `apps/iidx-rank/src/features/eamusement-import-status/eamusement-import-status.tsx` 에 같은 것이 있다. 방법이 늘면 타입 오류가 나는 `satisfies` 를 유지한다

## 사이트에 남기는 파일을 옮길 때 지킬 것

공통으로 만들지 않지만 옮기면서 바꾸는 파일이다.

iidx-rank 의 프로필 설정. 원본은 `apps/iidx-rank/src/widgets/profile-settings/profile-settings.tsx` 와 `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`, 새 자리는 `src/widgets/iidx-rank/profile-settings/` 다.

- [ ] 아이디가 이미 쓰이면 그 칸의 오류로 보이고 초점을 옮긴다. 폼 아래의 저장 오류로 겹쳐 보이지 않는다
- [ ] 저장한 뒤 세션을 다시 읽어 메뉴의 이름이 바뀐다
- [ ] 사진만 바꿔도 저장 버튼이 켜지고, 나갈 때 경고가 뜬다

trip 의 프로필 설정. 원본은 `apps/trip/widgets/profile/profile-settings-widget.tsx`, `apps/trip/features/profile/profile-settings-form.tsx`, `apps/trip/widgets/profile/username-change-widget.tsx`, 새 자리는 `src/widgets/trip/profile-settings/` 다.

- [ ] 사진이나 대문을 올리는 동안 저장을 막는다. 새 이미지가 빠진 채 저장되지 않는다
- [ ] 사진이나 대문만 바꿔도 저장하지 않은 변경 경고가 뜨고, 저장한 뒤에는 뜨지 않는다
- [ ] 아이디 입력에 현재 아이디가 보인다. `defaultValue` 와 `value` 를 함께 쓰지 않는다
- [ ] 두 사람이 같은 아이디를 동시에 저장하면 늦은 쪽에 이미 쓰는 아이디라고 알린다

storage 의 내 정보. 원본은 `apps/storage/widgets/mypage/mypage-layout.tsx` 와 `apps/storage/features/mypage/profile-card.tsx`, 새 자리는 `src/widgets/storage/my-page/` 다.

- [ ] 왼쪽 요약은 Sharpening `UserCard` 를 바로 쓴다. `border-0` 을 줘 격자의 선과 겹치지 않게 한다
- [ ] `UserCard` 는 제목의 `id` 와 `aria` 속성을 받지 않는다. 바깥에 `role='region'` 과 사용자 이름의 `aria-label` 을 가진 `div` 를 둔다
- [ ] 이름 저장은 결과의 `error` 를 확인한 뒤 성공을 알린다. 문구는 파일 이름 변경과 따로 둔다
- [ ] 로그인하지 않았으면 로그인 화면으로 보낸다. 확인은 서버에서 한다

blog 의 사이트 프로필 편집. 원본은 `apps/blog/widgets/site-settings/site-profile-section-editor.client.tsx` 와 `apps/blog/features/site-settings/site-profile-field-row.tsx` 다. gumyo 의 관리 화면도 쓰므로 새 자리는 `src/features/site-settings-form/` 이다.

- [ ] 날짜 변환은 `src/shared/lib/date-only.ts` 를 쓴다. `null`, 빈 값, 틀린 문자열은 모두 `undefined` 가 된다. 로컬 날짜를 그대로 쓰고 다른 시간대로 바꾸지 않는다
- [ ] 라벨과 오류를 `FieldLabel` 과 `FieldError` 로 바꾼다. 오류가 `role='alert'` 로 읽힌다
- [ ] 시작일을 비우는 버튼을 유지한다. `DatePicker` 에는 비우는 기능이 없다

로딩 뼈대. 원본은 아래와 같다.

- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-skeleton.tsx`
- `apps/iidx-rank/src/widgets/user-page/user-page-skeleton.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list-skeleton.tsx`
- `apps/storage/features/mypage/mypage-loading.tsx`

- [ ] 아바타 뼈대에서 `rounded-full` 을 뺀다. Sharpening 의 아바타는 사각형이다. `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx` 도 같다
- [ ] 공개 프로필과 내 정보의 뼈대를 새 배치에 맞춘다
- [ ] 뼈대는 `src/shared/ui/loading-region.tsx` 로 감싸 이름을 붙인다. storage 는 서버의 `Suspense` 대체 화면으로도 쓰므로 번역을 읽을 수 있는 자리인지 확인한다

프로필 저장과 조회. 원본은 `apps/iidx-rank/src/entities/profile/` 과 `apps/trip/entities/profile/`, 새 자리는 `src/entities/iidx-rank/profile/` 과 `src/entities/trip/profile/` 이다.

- [ ] `apps/iidx-rank/src/entities/profile/profile.server.ts` 의 `'use cache'` 두 곳을 `unstable_cache` 로 바꾼다. 사용자 목록은 `RECENT_USERS_TAG` 를 유지하고 쪽 번호를 인자로 넘겨 쪽마다 따로 저장한다
- [ ] `unstable_cache` 에는 만료 시간이 없다. 오래 비어 있던 사용자 목록의 첫 요청이 이전 값을 받을 수 있다. 프로필 저장, 기록 저장, 기록 가져오기가 태그를 바로 비우는지 확인한다
- [ ] `NO_PLAY_LAMP` 를 `src/entities/iidx-rank/checker/` 의 dto 로 옮긴다. checker 와 eamusement 도 쓴다
- [ ] trip 의 재검증은 `/sites/trip/[locale]/(shell)/u/[username]` 같은 경로 형식과 `page` 를 넘긴다. 세 언어가 함께 갱신된다

iidx-rank 의 프로필 API. 원본은 `apps/iidx-rank/src/app/api/profiles/` 아래 네 파일(`me`, `[handle]`, `[handle]/follow`, `[handle]/records`)이고 새 자리는 `src/app/sites/iidx-rank/api/profiles/` 다.

- [ ] 아이디 검증과 "찾을 수 없음" 응답을 `src/app/sites/iidx-rank/api/profiles/profile-http.ts` 한 곳에 모은다
- [ ] 팔로우 요청은 출처, 로그인, 아이디 순서로 확인한다
- [ ] 공개 주소 `/api/profiles/...` 를 유지한다

공개 프로필과 설정 라우트. 새 자리는 `src/app/sites/iidx-rank/[locale]/(shell)/` 과 `src/app/sites/trip/[locale]/(shell)/` 이다.

- [ ] iidx-rank 는 볼 수 없는 프로필에 안내 화면을 그리고 noindex 를 붙인다. trip 은 404 다
- [ ] iidx-rank 설정은 로그인하지 않아도 열려 로그인 안내를 보이고, trip 은 로그인 화면으로 보낸다
- [ ] iidx-rank 의 `PageProps` 경로 타입을 새 내부 경로에 맞춘다
- [ ] iidx-rank 의 `Suspense` 뼈대를 지우지 않는다

trip 의 여행 구성원. 원본은 `apps/trip/features/trip-editor/members-panel.tsx`, 새 자리는 `src/features/trip/members-panel/members-panel.tsx` 다.

- [ ] 제거 확인을 `src/shared/ui/confirm-dialog.tsx` 로 바꾼다. 진행 중에는 버튼을 끄고, 이름을 찾지 못하면 기본 문구를 쓴다
- [ ] 소유자의 역할은 바꾸거나 제거할 수 없다

## 사용자에게 확인할 화면 변화

합치면서 지금과 모양이나 동작이 달라지는 곳이다. 구현하기 전에 한 번에 확인받는다.

- iidx-rank, storage, trip 의 아바타 글자가 한 자에서 두 자까지로 바뀐다.
- 사용자 목록과 홈 프로필의 이름이 14px 에서 12px 로 작아진다.
- iidx-rank 프로필의 팔로워 수와 플레이한 보면 수가 문장에서 칸으로 바뀐다.
- trip 프로필의 설정 버튼이 아래 줄에서 이름 오른쪽으로 옮겨진다.
- trip 프로필 설정의 빈 사진 자리가 사람 아이콘에서 이름의 머리글자로 바뀐다.
- iidx-rank 설정의 제거 버튼이 사진이 없을 때도 꺼진 채 보인다.
- iidx-rank 계정 메뉴에 아바타가 생긴다.
- storage 내 정보의 왼쪽 요약이 가운데 큰 사진에서 왼쪽 작은 사진으로 바뀐다.
- storage 파일 정보의 값이 왼쪽 정렬에서 오른쪽 정렬로 바뀐다.
- trip 에서 이미지를 올리는 동안 제거 버튼이 꺼진다.
- trip 의 프로필 탭과 정렬을 눌러도 스크롤이 맨 위로 올라가지 않는다.

## 합치지 않는 것

- 블로그 글쓴이 카드(`apps/blog/widgets/owner/owner-card.tsx`): 이미 Sharpening `UserCard` 를 쓰고, 이름과 호스트를 보이는 링크 줄은 blog 안의 두 곳만 쓴다. `src/widgets/blog/owner-card/owner-card.tsx` 에 둔다.
- 프로필 설정 화면과 폼: 공통 조각을 빼면 항목, 검증 규칙, 저장 단위만 남는데 그것이 사이트마다 다르다.
- 블로그 사이트 프로필 편집: 사용자 프로필이 아니라 사이트 설정 한 건을 고치는 폼이다. 링크와 한 번에 저장하고 버전으로 충돌을 막는다.
- 공개 프로필 화면의 조립(`apps/iidx-rank/src/widgets/user-page/user-page.tsx`, `apps/iidx-rank/src/widgets/user-page/user-page-tabs.ts`, `apps/trip/widgets/profile/profile-page.tsx`): 하나는 클라이언트에서 조회하고 하나는 서버에서 그린다. 머리글과 탭만 겹친다.
- 팔로우 버튼(`apps/iidx-rank/src/features/follow-button/follow-button.tsx`): 쓰는 곳이 하나다. 파일을 지우고 Sharpening `Button` 을 바로 쓴다. `aria-busy` 와 진행 중 비활성화를 옮긴다.
- 로딩 뼈대: 화면마다 본문 배치를 따라간다. 합치면 열 수와 칸 수를 받는 속성만 늘어난다.
- 프로필 저장, 조회, 검증: DB, 아이디 규칙, 공개 범위, 전달 방식이 모두 다르다.
- iidx-rank 의 프로필 API: trip 은 Server Action 을 써서 대응하는 라우트가 없다.
- 프로필과 설정 라우트: 라우트는 사이트마다 따로 두기로 정했고 데이터와 화면을 잇는 일만 한다.
- 여행 구성원과 초대 관리: 역할과 초대가 여행 공유 전용이고 쓰는 곳이 하나다.
- 프로필 탭의 등록표(`apps/iidx-rank/src/widgets/user-page/user-page-tabs.ts`)와 탭 hook: 쓰는 곳이 iidx-rank 하나다.
- iidx-rank 의 작성자 이름 메뉴(`apps/iidx-rank/src/features/user-name-menu/user-name-menu.tsx`): trip 은 이름이 프로필 링크이고 blog 에는 프로필이 없다.
