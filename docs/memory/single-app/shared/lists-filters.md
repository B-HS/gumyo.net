# 목록과 필터의 공통화

기준일: 2026-12-25. 목록 화면의 쪽 이동, 검색, 거르기, 행, 로딩, 조회 실패를 공통 파일로 합치는 작업 문서다. 묶음마다 새 파일, 원본 파일, 속성 모양, 사이트마다 달라서 속성으로 받을 것, 합칠 때 확인할 것을 적는다.

파일 경로와 이름은 이름과 구조 문서(`structure.md`)의 공통 파일 이름표를 따른다. 원본의 동작은 코드로 확인했다. 빌드와 화면은 실행하지 않았으므로 모양이 바뀌는 곳은 "화면이 달라지는 곳" 절에 따로 모았다.

## 공통 규칙

- 공통 컴포넌트는 번역 함수를 부르지 않는다. 모든 문구를 속성으로 받는다. storage 는 next-intl 을 쓰지 않으므로 next-intl 에 기대면 안 된다.
- 링크를 그리는 `page-nav.tsx`, `bar-link-group.tsx`, `list-row.tsx` 는 링크 컴포넌트를 `linkComponent` 로 받는다. 기본값은 `next/link` 다. iidx-rank 와 trip 은 `src/shared/i18n/navigation.ts` 의 `Link` 를 넘겨 언어 접두어를 유지한다.
- `?page=2` 처럼 물음표로 시작하는 주소에는 next-intl 도 언어를 붙이지 않는다. 이런 주소만 쓰는 trip 의 쪽 이동과 정렬은 `next/link` 로도 언어가 유지된다.
- 위 세 파일에는 `'use client'` 를 붙이지 않는다. trip 과 blog 의 서버 컴포넌트가 `getHref` 와 `labels.page` 같은 함수를 넘긴다. 클라이언트 컴포넌트로 만들면 실행 오류가 난다.
- 컴포넌트 이름이 붙은 폴더를 `src/shared/ui` 안에 만들지 않는다. 파일 하나로 둔다.
- 테스트는 `tests/shared/` 아래로 옮기고 새 속성에 맞게 고친다. 옮길 테스트는 묶음마다 적었다.

## 만드는 순서

1. `pagination.ts`, `search-params.ts`, `is-plain-left-click.ts`, `use-search-navigation.ts`, `use-load-more-sentinel.ts`, `link-pending.tsx`
2. `page-nav.tsx`, `search-form.tsx`, `bar-link-group.tsx`, `segmented-control.tsx`, `radio-menu-group.tsx`, `retry-button.tsx`, `load-error.tsx`
3. `list-row.tsx`, `line-grid.tsx`, `list-skeleton.tsx`, `fact-list.tsx`, `fact-tiles.tsx`, `infinite-list-end.tsx`
4. 사이트 폴더의 `option-combobox.tsx`, `tag-list.tsx`, 각 사이트의 조립

아래 파일은 이 문서에서 만들지 않지만 먼저 있어야 한다: `src/shared/api/api-envelope.ts`, `src/shared/ui/bar-link.tsx`, `src/shared/ui/line-clip-frame.tsx`, `src/shared/ui/loading-region.tsx`, `src/shared/ui/count-text.tsx`, `src/shared/ui/section-bar.tsx`, `src/shared/ui/action-alert.tsx`.

## 쪽 계산과 쪽 번호 읽기

새 파일: `src/shared/lib/pagination.ts`. 쪽 정보의 Zod 스키마는 `src/shared/api/api-envelope.ts` 에 둔다.

원본 파일:

- `apps/iidx-rank/src/shared/lib/pagination.ts`
- `apps/iidx-rank/src/features/board-pagination/get-pagination-items.ts`
- `apps/iidx-rank/src/entities/board/board.storage.ts` (`getPageOffset` 만)
- `apps/trip/shared/lib/pagination.ts`
- `apps/trip/entities/community/community.repository.report.ts` (쪽수 계산을 따로 한다)
- `apps/blog/features/log/parse-log-page-param.ts`
- `apps/blog/lib/api/api-response.schema.ts` (쪽 정보 스키마만)

함께 고칠 곳:

- `apps/trip/entities/community/community.repository.ts`, `apps/trip/entities/trip/trip.repository.explore.ts`, `apps/trip/app/api/v1/trips/route.ts`
- `apps/trip/entities/community/community.type.ts`, `apps/trip/entities/trip/trip.type.ts`, `apps/trip/entities/community/community.validate.ts`
- `apps/trip/shared/lib/developer-api-handler.ts`
- `apps/iidx-rank/src/app/[locale]/(shell)/users/page.tsx`, `apps/iidx-rank/src/app/[locale]/(shell)/board/page.tsx`
- `apps/iidx-rank/src/app/api/users/route.ts`, `apps/iidx-rank/src/app/api/board/board-http.ts`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`, `apps/storage/widgets/storage/storage-layout.tsx` (전체 쪽수를 직접 계산한다)
- `apps/blog/features/article-list/parse-article-list-query.ts`

모양:

```ts
createPagination(input: { page: number; limit: number; total: number }): Pagination
clampPage(page: number, totalPages: number): number
getPageOffset(page: number, limit: number): number
parsePageParam(value: string | string[] | null | undefined, max?: number): number | null
getPaginationItems(page: number, totalPages: number): ({ kind: 'page'; page: number } | { kind: 'ellipsis'; key: string })[]
```

- 필드 이름은 hub 응답과 같은 `page`, `limit`, `total`, `totalPages` 로 정한다. trip 의 `pageSize` 와 `pageCount` 는 바꾼다.
- `createPagination` 은 객체 하나를 받는다. trip 의 지금 함수는 인자 순서가 달라 숫자를 나란히 넘기면 뒤바뀌어도 타입 검사가 잡지 못한다.
- 총 0건이면 `totalPages` 는 0 이다.
- `parsePageParam` 은 값이 없으면 1, 잘못됐거나 `max` 를 넘으면 `null` 을 준다. 빈 문자열은 잘못된 값이다. 배열이면 첫 번째 값을 읽는다.

사이트마다 다른 것:

- 잘못된 쪽 번호의 처리는 쓰는 쪽이 정한다. blog 의 로그는 404, iidx-rank 와 trip 의 화면은 1쪽, API 는 400 이다.
- blog 의 로그는 `max` 로 999999 를 넘긴다. trip 의 공개 API 는 1000000 을 넘긴다.
- 범위를 넘은 쪽을 줄이는 일은 trip 만 `clampPage` 로 한다. iidx-rank 는 줄이지 않고 "첫 페이지로" 버튼이 있는 빈 화면을 보인다. blog 의 글 목록은 마지막 쪽을 다시 조회한다.

확인할 것:

- [x] `clampPage(page, 0)` 은 1 이다. 0 을 돌려주면 `getPageOffset` 이 음수가 된다
- [x] `clampPage` 는 숫자가 아니면 1, 소수는 버린 값, 0 이하는 1 을 준다
- [ ] trip 의 공개 API `/api/v1/trips` 는 `items`, `page`, `pageSize`, `total`, `pageCount` 이름 그대로 답한다
- [ ] 같은 API 에서 여행이 0건이어도 `pageCount` 는 1 이다. `apps/trip/shared/api/openapi.ts` 가 최솟값 1 을 약속하므로 `Math.max(totalPages, 1)` 로 내보낸다
- [ ] 같은 API 의 응답에 약속에 없는 `offset` 이 들어가지 않는다. 지금은 함께 나가므로 공개 API 의 변경 기록에 적는다
- [ ] trip 의 공개 API 에서 `page_size` 가 없으면 20, 100 을 넘으면 400 이다. 기본값이 달라 `parsePageParam` 으로 바꾸지 않는다
- [ ] `/api/users` 와 iidx-rank 게시판 API 는 `page` 가 없으면 1쪽, 잘못되면 400 이다
- [ ] blog 의 글 목록은 1000 을 넘는 쪽을 1000 으로 줄인다. 이곳은 `max` 없이 읽고 `Math.min` 을 유지한다
- [ ] trip 의 `pageSchema` 는 다른 Zod 객체의 필드로도 쓰인다. `parsePageParam` 을 감싼 `transform` 으로 바꾸고 이름을 유지한다
- [ ] 서버 함수가 숫자 인자를 검사하는 iidx-rank 의 `BoardPageQuerySchema` 와 `UserListPageQuerySchema` 는 남아 있다
- [x] 번호 목록에서 한 쪽만 건너뛰면 줄임표 대신 그 번호가 나온다

옮길 테스트: `apps/iidx-rank/src/shared/lib/__tests__/pagination.test.ts`, `apps/iidx-rank/src/features/board-pagination/__tests__/get-pagination-items.test.ts`, `apps/trip/tests/shared/pagination.test.ts`.

## 검색 조건 주소 읽기와 쓰기

새 파일: `src/shared/lib/search-params.ts`.

원본 파일:

- `apps/trip/shared/lib/search-param.ts`
- `apps/iidx-rank/src/widgets/board-post/board-comments-query.ts`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx` (`showPage`)
- `apps/iidx-rank/src/widgets/user-page/user-page.tsx` (`handleTabChange`)
- `apps/iidx-rank/src/widgets/app-shell/social-sign-in-error-notice.tsx`
- `apps/trender/features/article/article-filter-bar.tsx` (`createHref`)
- `apps/trender/features/report/report-filter-bar.tsx`
- `apps/blog/features/article-list/build-article-list-href.ts` (잇는 부분만)
- `apps/blog/features/article-list/parse-article-list-query.ts` (`readFirst` 만)

모양:

```ts
createSearch(params: Record<string, string | number | null | undefined>): string
mergeSearch(search: string, changes: Record<string, string | number | null | undefined>): string
updateSearchParams(changes: Record<string, string | number | null | undefined>, method?: 'replaceState' | 'pushState'): void
readFirstParam(value: string | string[] | undefined): string | undefined
```

- `createSearch` 와 `mergeSearch` 는 결과가 비면 빈 문자열, 아니면 물음표가 붙은 문자열을 준다. 쓰는 쪽은 앞에 경로를 붙이기만 한다.
- 빈 문자열, `null`, `undefined` 는 뺀다. 1쪽이나 기본 탭이면 값을 빼는 규칙은 쓰는 쪽이 `null` 을 넘겨 정한다.
- `createSearch` 는 넘긴 순서를 지키고 `encodeURIComponent` 로 인코딩하되 쉼표는 그대로 둔다.
- `mergeSearch` 는 다른 값을 그대로 두고 바꿀 값만 고친다. `URLSearchParams` 를 쓴다.
- `updateSearchParams` 는 `mergeSearch` 결과로 `window.history` 를 부른다. 서버에 다시 요청하지 않는다. `method` 를 넘기지 않으면 `replaceState` 다.
- hub 를 부를 때의 쿼리 조립은 `src/shared/api/hub-url.ts` 가 맡는다. `apps/blog/lib/api/create-search-params.ts` 와 `apps/storage/entities/drive/api.ts` 의 조립은 여기로 옮기지 않는다.

사이트마다 다른 것:

- 블로그의 필터 규칙은 `src/features/blog/article-list/build-article-list-href.ts` 와 `parse-article-list-query.ts` 에 남긴다. 알려진 카테고리와 태그만 남기기, 옛 `tagId` 받기, 상태와 공지 해석이 여기에 든다.
- 기록 방식은 인자로 고른다. 탭과 댓글 쪽 이동은 `pushState`, 나머지는 `replaceState` 다.

확인할 것:

- [x] 결과 주소가 지금과 같으면 `history` 를 부르지 않는다
- [x] 이름이 같은 값이 여러 개면 하나로 줄인다
- [x] 값을 모두 지우면 물음표 없이 경로만 남는다
- [ ] blog 의 글 목록 주소는 카테고리, 태그, 검색어, 공지, 상태, 쪽 순서다. 이 주소가 canonical 로 나간다
- [ ] blog 의 주소에서 공백은 `%20`, 태그 사이의 쉼표는 `,` 다
- [ ] iidx-rank 의 댓글은 해석한 쪽 번호가 같으면 아무것도 하지 않는다. 잘못된 값도 1쪽으로 보므로 이 비교는 `board-comments.tsx` 에 남긴다
- [ ] iidx-rank 의 로그인 오류 안내는 `error` 와 `error_description` 을 함께 지운다
- [ ] trender 의 기사 언어를 바꾸면 고른 소스가 풀린다

옮길 테스트: `apps/trip/tests/shared/search-param.test.ts`, `apps/iidx-rank/src/widgets/board-post/__tests__/board-comments-query.test.ts`. 옮긴 뒤 `board-comments-query.ts` 는 지운다.

## 필터 이동과 대기 표시

새 파일: `src/shared/hooks/use-search-navigation.ts`, `src/shared/ui/link-pending.tsx`.

원본 파일:

- `apps/blog/features/article-list/use-article-list-navigation.ts`
- `apps/blog/features/article-list/article-link-pending.client.tsx`
- `apps/trender/features/article/article-filter-bar.tsx` (`applyFilter`)

모양:

```ts
useSearchNavigation(): { isPending: boolean; navigate: (href: string) => void }
LinkPending: FC
```

- 두 파일 모두 `'use client'` 를 붙인다. 지금 blog 의 hook 에는 빠져 있다.
- `navigate` 는 스크롤을 유지한 채 이동한다. `LinkPending` 은 링크 안에 두면 이동하는 동안 `data-nav-pending` 을 켠다.
- blog 는 1쪽으로 되돌린 주소를 `buildArticleListHref` 로 만들어 `navigate` 에 넘긴다.

사이트마다 다른 것:

- 목록을 흐리게 하는 클래스는 목록 화면이 정한다. 이름표에 이 상수의 공통 파일이 없으므로 blog 는 `src/widgets/blog/article-list/article-list-page.constant.ts` 에 남기고 trender 는 기사 목록 화면에 적는다.
- 이 클래스를 `link-pending.tsx` 에서 내보내지 않는다. `'use client'` 파일의 상수는 서버 컴포넌트에서 문자열로 읽히지 않는다.

확인할 것:

- [ ] blog 의 선택자를 `data-article-link-pending` 에서 `data-nav-pending` 으로 바꿨다. 쓰는 곳은 필터 레일, 조건 막대, 빈 화면이다
- [ ] `aria-busy=true` 를 읽는 선택자도 남아 있다. 필터, 상태 메뉴, 검색 폼이 이것으로 목록을 흐린다
- [ ] trender 에서 필터를 바꾸면 목록이 흐려진다. 기사 페이지는 지금 막대와 목록을 감싸는 요소가 없으므로 group 클래스를 줄 요소를 만들고 높이 배치가 그대로인지 본다
- [ ] 미리 불러온 주소에서는 대기 표시가 나오지 않는다. 필터 링크는 `prefetch={false}` 를 유지한다

## 쪽 이동 막대

새 파일: `src/shared/ui/page-nav.tsx`.

원본 파일:

- `apps/iidx-rank/src/features/board-pagination/board-pagination.tsx`
- `apps/iidx-rank/src/features/board-pagination/board-pagination-control.tsx`
- `apps/trip/features/community/pagination-cells.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx` (아래쪽 막대만)
- `apps/storage/features/storage/storage-pagination.tsx`
- `apps/blog/features/article-list/article-paginator.client.tsx`
- `apps/blog/widgets/article-list/article-list-footer-bar.tsx`
- `apps/blog/widgets/log/log-page-nav.tsx`

모양:

```ts
PageNav: FC<{ page: number; totalPages: number; labels: { nav: string; previous: string; next: string; nextDisabled?: string; first?: string; last?: string; page: (page: number) => string }; leading?: ReactNode; hasEdgeLinks?: boolean; isDisabled?: boolean; prefetch?: boolean; linkComponent?: ElementType; className?: string } & ({ getHref: (page: number) => string } | { onPageChange: (page: number) => void })>
```

- Sharpening 의 `Pagination`(`variant='flush'`), `PaginationContent`, `PaginationItem`, `PaginationLink`(`asChild`), `PaginationEllipsis` 로 조립한다. 번호는 `getPaginationItems` 로 만든다.
- 막대가 놓인 칸이 좁으면 `n / m`, 넓으면 번호를 보인다. 화면 폭이 아니라 칸의 폭으로 나눈다.
- 주소가 있으면 `a`, 없으면 `button` 이다. 갈 수 없는 이전과 다음은 비활성 `button` 으로 그린다.
- 전체가 1쪽 이하이고 지금도 1쪽이며 `leading` 이 없으면 그리지 않는다. 전체가 0쪽이면 번호와 `n / m` 을 그리지 않고 `leading` 만 보인다.
- 주소 방식의 링크 안에는 `LinkPending` 을 둔다.

사이트마다 다른 것:

- 주소 방식은 blog 의 글 목록과 로그, iidx-rank 의 게시판과 사용자 목록, trip 의 탐색, 게시판, 프로필이다. 상태 방식은 storage, iidx-rank 의 댓글, trip 의 신고 목록이다.
- blog 의 총 편수, 로그의 보인 수와 끝 표시는 `leading` 으로 넘긴다. `log-page-nav.tsx` 는 지우고 `log-board.tsx` 에서 바로 쓴다.
- 첫 쪽과 끝 쪽 버튼은 blog 의 글 목록만 `hasEdgeLinks` 로 켠다.
- iidx-rank 의 주소는 `/board?page=2` 처럼 경로로 시작하므로 `linkComponent` 가 꼭 필요하다.

확인할 것:

- [ ] 이전과 다음 링크에 `rel='prev'` 와 `rel='next'` 가 있다
- [ ] blog 는 `prefetch={false}` 를 넘긴다. 지금은 일반 `a` 태그라 미리 불러오지 않는다
- [ ] blog 의 글 목록에서 Ctrl 이나 Cmd 를 누르고 쪽 번호를 누르면 새 탭이 열린다
- [ ] blog 의 로그 마지막 쪽에서 다음 버튼의 이름이 "다음 쪽 없음" 이다
- [ ] blog 의 로그 마지막 쪽에 가장 오래된 로그의 날짜와 끝 표시가 나온다
- [ ] 검색 결과가 0편이면 "총 0편" 만 나오고 `1 / 0` 이 나오지 않는다
- [ ] 640px 부터 1023px 사이에서도 첫 쪽과 끝 쪽으로 갈 수 있다
- [ ] iidx-rank 에서 범위를 넘은 쪽을 열면 현재로 표시된 번호가 없고 이전 버튼은 눌린다
- [ ] iidx-rank 의 영어와 일본어 화면에서 쪽을 옮겨도 언어가 유지된다
- [ ] storage 에서 마지막 쪽의 파일을 모두 지워도 막대가 남아 이전 쪽으로 돌아갈 수 있다
- [ ] trip 의 신고 목록을 불러오는 동안 두 버튼이 모두 비활성이다
- [ ] 현재 번호에 `aria-current='page'` 가 있다

옮길 테스트: `apps/trip/tests/features/community/pagination-cells.test.tsx`. `apps/trip/tests/widgets/community/explore-list.test.tsx` 도 함께 확인한다.

## 목록 검색 폼

새 파일: `src/shared/ui/search-form.tsx`.

원본 파일:

- `apps/blog/features/article-list/article-search-form.client.tsx`
- `apps/trip/features/community/search-form.tsx`
- `apps/trender/features/article/article-filter-bar.tsx` (검색 폼만)

모양:

```ts
SearchForm: FC<{ action: string; name: string; defaultValue: string; keptParams?: Record<string, string | undefined>; maxLength?: number; formLabel: string; inputLabel: string; placeholder: string; submitLabel: string; className?: string }>
```

- `'use client'` 파일이다. JavaScript 가 있으면 `createSearch` 로 만든 주소로 화면 안에서 이동하고, 없으면 GET 폼으로 동작한다.
- 입력칸은 Sharpening `Input` 이고 `type='search'`, `enterKeyHint='search'`, `autoComplete='off'` 를 기본으로 넣는다. 한 필드이므로 react-hook-form 을 쓰지 않는다.
- 모양은 칸을 채우는 막대형 하나다.
- `keptParams` 는 함께 보낼 다른 필터다. 값이 있는 것만 숨긴 입력으로 그린다. 매개변수 순서가 중요하면 검색어 이름을 빈 문자열로 넣어 자리를 정한다.

사이트마다 다른 것:

- `action` 은 언어까지 붙은 최종 주소다. trip 은 `src/shared/i18n/navigation.ts` 의 `getPathname` 으로 만든다. 지금은 `/boards/<키>` 를 그대로 넘겨 언어가 빠진 주소로 보낸다.
- 최대 길이는 blog 100, trip 80 이다. trender 는 제한이 없다.
- blog 는 카테고리, 태그, 공지, 상태를 넘기고 trender 는 언어, 소스, 기간을 넘긴다.

확인할 것:

- [ ] 이동하는 동안 폼에 `aria-busy` 가 켜진다. blog 의 목록이 이것으로 흐려진다
- [ ] 폼 이름과 입력칸 이름이 다르다. blog 는 "글 검색" 과 "글 검색어" 다
- [ ] 앞뒤 공백을 자르고, 빈 검색어면 매개변수를 뺀다
- [ ] 검색하면 1쪽으로 돌아간다
- [ ] 뒤로 가면 입력칸의 글자도 이전 검색어로 바뀐다. 입력칸에 `key={defaultValue}` 를 준다
- [ ] blog 의 주소에서 검색어가 태그 뒤, 공지 앞에 온다
- [ ] trip 의 영어 게시판에서 검색해도 영어 화면에 머문다
- [ ] trender 홈에서 검색하면 기사 목록으로 이동한다
- [ ] JavaScript 를 끄고 검색해도 다른 필터가 유지된다

옮길 테스트: `apps/trip/tests/features/community/search-form.test.tsx`.

## 주소로 고르는 링크 묶음

새 파일: `src/shared/ui/bar-link-group.tsx`. 한 칸은 `src/shared/ui/bar-link.tsx` 를 쓴다.

원본 파일:

- `apps/trender/features/report/report-filter-bar.tsx`
- `apps/trender/features/article/article-filter-bar.tsx` (언어 묶음만)
- `apps/trip/widgets/community/explore-list.tsx` (정렬 묶음만)
- `apps/trip/features/profile/profile-tabs.tsx`

한 칸의 원본은 `apps/trender/features/common/bar-link.tsx` 다.

모양:

```ts
BarLinkGroup: FC<{ label: string; items: readonly { value: string; label: string; href: string }[]; value?: string; linkComponent?: ElementType; className?: string; itemClassName?: string }>
```

- 이름이 있는 `nav` 안에 링크를 늘어놓고 현재 항목에 `aria-current='page'` 를 준다. `value` 가 없으면 켜진 항목이 없다.
- 거르기와 정렬에만 쓴다. 항상 스크롤을 유지한다(`scroll={false}`).
- Sharpening 의 `Tabs` 와 `ToggleGroup` 은 버튼이라 링크 묶음에 쓰지 못한다.

사이트마다 다른 것:

- `report-filter-bar.tsx` 는 묶음 두 개만 남으므로 지우고 리포트 화면에서 바로 쓴다.
- `article-filter-bar.tsx` 는 `src/features/trender/article-filter-bar/article-filter-bar.tsx` 에 남아 링크 묶음, 선택 상자 두 개, 검색 폼을 잇는다. 기업 화면은 언어 묶음을 보이지 않는다.
- trip 은 부모의 `gap-px` 가 선을 그리므로 `itemClassName` 으로 칸의 테두리를 뺀다.

확인할 것:

- [ ] trender 의 주 메뉴는 이 묶음을 쓰지 않는다. `src/features/site-header/site-nav.client.tsx` 가 그리고, 다른 화면으로 가면 맨 위로 올라간다
- [ ] trender 홈의 언어 링크는 홈에 머물지 않고 `/article` 로 이동하며 켜진 항목이 없다
- [ ] 리포트에서 주기를 바꿔도 언어가, 언어를 바꿔도 주기가 유지된다
- [ ] trip 의 정렬과 프로필 탭을 눌러도 언어가 유지된다

옮길 테스트: `apps/trip/tests/features/profile/profile-tabs.test.tsx`. `apps/trip/tests/widgets/community/explore-list.test.tsx` 도 `aria-current` 를 확인한다.

## 상태로 고르는 단일 선택

새 파일: `src/shared/ui/segmented-control.tsx`.

원본 파일:

- `apps/scan-cropper/src/shared/ui/segmented-control.tsx`
- `apps/iidx-rank/src/features/checker-mode-toggle/checker-mode-toggle.tsx`
- `apps/trip/features/trips/trip-status-filter.tsx`

이 파일로 바꿀 곳:

- `apps/iidx-rank/src/features/display-settings/display-settings.tsx`
- `apps/storage/features/storage/view-toggle.tsx` (보기 전환만)
- `apps/blog/features/editor/editor-publish-fields.client.tsx`
- `apps/keyboard-studio/widgets/pcb-panel.tsx`, `apps/keyboard-studio/widgets/plate-panel.tsx`
- `apps/scan-cropper/src/features/save-panel/curve-panel.tsx` (점과 매개변수 전환), `apps/scan-cropper/src/features/save-panel/save-panel.tsx` (회전)

이 파일로 바꾸지 않는 곳:

- scan-cropper 의 색 범위와 채널 고르기: 여러 줄로 놓여 넓힌 터치 영역이 겹친다. [캔버스 문서](./canvas-graphics.md)의 `color-range-group.tsx` 로 만든다.
- iidx-rank 의 글 종류: 작성 폼을 trip 과 합치면서 선택 상자가 된다. [게시판 문서](./community.md)의 "게시글 작성 폼" 을 따른다.

모양:

```ts
SegmentedControl: <T extends string>(props: Pick<ToggleGroupProps, 'variant' | 'size' | 'disabled' | 'className' | 'aria-label' | 'aria-labelledby'> & { options: readonly { value: T; label: ReactNode; ariaLabel?: string; isDisabled?: boolean }[]; value: T; onChange: (value: T) => void; isFullWidth?: boolean; itemClassName?: string }) => ReactNode
```

- Sharpening `ToggleGroup` 을 감싼다. scan-cropper 의 구현이 바탕이다.
- 이름은 `aria-label` 이나 `aria-labelledby` 가운데 하나를 꼭 받는다.

사이트마다 다른 것:

- 폭을 채우는 모양은 `isFullWidth` 로 켠다. scan-cropper 와 iidx-rank 의 표시 설정이 쓴다. 기본값으로 두면 trip 과 iidx-rank 의 막대에서 늘어난다.
- 막대 안에서는 `variant='flush'` 를 쓴다. storage, keyboard-studio, trip 이 해당한다.
- trip 의 "전체" 는 `all` 값으로 넘기고 쓰는 쪽에서 `null` 로 되돌린다.
- scan-cropper 의 회전 각도는 숫자이므로 쓰는 쪽에서 문자열로 바꾼다.

확인할 것:

- [ ] 고른 항목을 다시 눌러도 값이 비지 않는다
- [ ] 터치 기기에서 항목의 터치 영역이 위아래로 넓다. 묶음의 `overflow-visible` 과 항목의 `after` 클래스를 함께 넣어야 한다
- [ ] 터치 영역은 `variant='default'` 일 때만 넓힌다. `flush` 는 막대 높이를 채우므로 옆 막대의 터치를 가로챈다
- [ ] blog 의 발행 시점, iidx-rank 의 버전 표시가 보이는 라벨과 `aria-labelledby` 로 이어져 있다
- [ ] storage 의 격자와 목록 버튼은 아이콘만 있어도 이름이 읽힌다
- [ ] keyboard-studio 에서 만들지 못한 산출물의 탭만 비활성이다
- [ ] keyboard-studio 의 `as` 타입 단언이 없어졌다

## 드롭다운 안의 단일 선택

새 파일: `src/shared/ui/radio-menu-group.tsx`.

원본 파일:

- `apps/blog/features/article-list/article-status-menu.client.tsx`
- `apps/storage/features/storage/view-toggle.tsx` (정렬과 종류 메뉴)
- `apps/storage/features/header/locale-dropdown.tsx`
- `apps/storage/features/header/user-dropdown.tsx`
- `apps/iidx-rank/src/widgets/app-shell/app-shell.tsx` (`LanguageMenu`)
- `apps/trip/features/app-shell/user-menu.tsx`
- `apps/trip/widgets/app-shell/locale-switcher.tsx`

모양:

```ts
RadioMenuGroup: <T extends string>(props: { value: T; options: readonly { value: T; label: ReactNode; lang?: string }[]; onChange: (value: T) => void; 'aria-label'?: string; 'aria-labelledby'?: string }) => ReactNode
```

- 메뉴 전체가 아니라 `DropdownMenuRadioGroup` 안쪽만 합친다. 문자열로 돌아온 값을 옵션에서 찾아 타입을 좁힌다.
- 여는 버튼은 모양이 서로 달라 각자 남긴다. 언어 메뉴의 여는 버튼은 `src/shared/ui/locale-dropdown.tsx` 가 맡는다.
- calendar 의 AI 제공자와 모델 선택은 여기에 넣지 않는다. [AI 문서](./ai.md)의 `option-select.tsx` 로 바꾼다.

사이트마다 다른 것:

- blog 의 상태별 편수는 `label` 에 `CountText` 를 넣는다. 상태 목록과 현재 이름은 `src/features/blog/article-list/article-status-menu.client.tsx` 에 남긴다.
- storage 의 정렬은 묶음 두 개를 `DropdownMenuSeparator` 로 잇는다.
- 언어를 바꿀 때의 이동은 쓰는 쪽의 `onChange` 가 정한다.

확인할 것:

- [ ] 이미 고른 값을 다시 눌러도 `onChange` 를 부르지 않는다. 이 검사는 `RadioMenuGroup` 안에 한 번만 둔다
- [ ] 언어 항목마다 `lang` 속성이 있다
- [ ] trip 의 언어 메뉴에 현재 언어가 표시된다. 지금은 일반 항목이라 표시가 없다
- [ ] iidx-rank 와 trip 에서 언어를 바꿔도 검색 조건이 유지된다. 값이 여러 개인 매개변수도 유지한다
- [ ] storage 의 계정 메뉴에서 언어 묶음이 보이는 제목과 이어져 있다

## 행 전체가 링크인 목록 행

새 파일: `src/shared/ui/list-row.tsx`.

원본 파일:

- `apps/blog/widgets/link-row/link-row.tsx`
- `apps/trender/features/article/article-row.tsx`
- `apps/trender/features/report/report-row.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list.tsx` (행만)

이어서 바꿀 곳:

- `apps/trender/features/home/report-summary.tsx`
- `apps/iidx-rank/src/features/profile-record-list/profile-record-list.tsx` (링크가 없는 행)
- `apps/trip/features/community/public-trip-line.tsx`

모양:

```ts
ListRow: FC<{ title: ReactNode; href?: string; onClick?: () => void; leading?: ReactNode; eyebrow?: ReactNode; description?: ReactNode; trailing?: ReactNode; isTitleMultiline?: boolean; isDescriptionMultiline?: boolean; isExternal?: boolean; isCurrent?: boolean; prefetch?: boolean; linkComponent?: ElementType; className?: string }>
```

- `li` 안에 제목 링크를 두고 `::after` 로 행 전체를 덮는다. 그래야 오른쪽 칸에 버튼을 넣을 수 있다. blog 의 지금 행은 전체가 `a` 라서 버튼을 넣지 못한다.
- 여백과 호버 색은 Sharpening `Item` 의 값에 맞춘다. `Item` 은 제목과 설명이 문자열이고 링크가 없어 바로 쓰지 못한다.
- 덮개 링크의 클래스는 이 파일에서 상수로 내보낸다. blog 의 글 목록 행과 trip 의 여행 행이 함께 쓴다. trip 의 행은 지금 `before` 로 덮으므로 바꿀 때 함께 맞춘다.
- 외부 주소와 `mailto:` 는 `a` 로 그린다.
- 아래 선은 `li` 가 그린다. `LineGrid` 안에 넣어도 같은 요소라 선이 겹치지 않는다.

사이트마다 다른 것:

- trender 의 출처, 시각, 읽음 표시와 리포트의 배지, 기간은 제목 위 `eyebrow` 로 넘긴다. 북마크 버튼은 `trailing` 이다. 읽은 기사의 흐린 제목은 `title` 안에서 정한다.
- iidx-rank 의 사용자 행은 `leading` 에 아바타, `description` 에 `@handle`, `trailing` 에 갱신 시각을 넣고 `linkComponent` 를 넘긴다.
- trender 의 조회와 읽음 기록은 클라이언트 widget 한 겹(`src/widgets/trender/article-row-item/article-row-item.tsx`)이 맡는다. 홈, 북마크, 기사 목록이 이것을 쓴다. 홈은 서버 컴포넌트라 행에 함수를 넘길 수 없다.
- `apps/trender/features/common/bookmark-button.tsx` 도 직접 조회하므로 widgets 로 올리고 버튼 모양은 `src/features/reaction-toggle/reaction-toggle.tsx` 를 쓴다.
- 게시글 행은 이 파일이 아니라 `src/features/board/post-row.tsx` 와 `src/features/board/post-line.tsx` 다. 차단 목록은 `src/features/blocked-user-list/blocked-user-list.tsx` 다.

확인할 것:

- [ ] trender 의 행은 `prefetch={false}` 다. 빠지면 이어 불러오는 목록에서 보이는 기사마다 미리 불러온다
- [ ] 오른쪽 칸의 글자를 눌러도 행의 링크가 열리고, 그 안의 버튼과 링크는 따로 눌린다
- [ ] trender 의 북마크는 로그인하지 않으면 자리만 차지하고, 누르면 바로 바뀌며, 실패하면 되돌리고 알림을 띄운다
- [ ] trender 의 기사를 누르면 로그인한 사람에게 읽음 표시가 남는다
- [ ] iidx-rank 의 영어와 일본어 화면에서 사용자를 눌러도 언어가 유지된다
- [ ] 키보드로 행에 초점을 두면 행 전체에 표시가 보인다
- [ ] 링크가 없는 행에는 호버 색이 없다
- [ ] trender 홈에서 행을 감싸는 `div` 를 `ul` 로 바꿨다
- [ ] blog 의 외부 링크는 새 탭으로 열리고 현재 글에는 `aria-current` 가 있다

blog 에서 쓰는 곳은 `login-recent-panel`, `post-related-list`, `owner-card`, `home-notice-section`, `home-log-section`, `home-topic-section` 여섯 파일이다.

## 선으로 나눈 목록 격자

새 파일: `src/shared/ui/line-grid.tsx`. 바깥 틀은 `src/shared/ui/line-clip-frame.tsx` 를 쓴다.

원본 파일:

- `apps/blog/widgets/post-card/post-card-matrix.tsx`
- `apps/blog/widgets/post-card/post-card-matrix.type.ts`
- `apps/blog/widgets/link-row/link-row-list.tsx`
- `apps/trender/lib/constants.ts` (`ROW_GRID` 만)

모양:

```ts
LineGrid: FC<ComponentProps<'ul'> & { frameClassName?: string }>
```

- 안쪽 `ul` 에 `-me-px -mb-px` 를 주고 바깥에서 잘라 마지막 선이 겹치지 않게 한다. 열 수는 `className` 의 Tailwind 클래스로 준다. 열이 하나면 `link-row-list` 와 같다.
- 바깥 틀의 테두리는 `frameClassName` 으로 준다. 안쪽 `ul` 에 주면 잘려 보이지 않는다.
- 열 수 표와 타입 파일은 지운다. `isBusy` 는 넘기는 곳이 없으므로 옮기지 않는다.

사이트마다 다른 것:

- blog 홈의 열은 `grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5` 다. `apps/blog/widgets/home/home-layout.constant.ts` 의 열 상수도 이 문자열로 바꾼다.
- trender 의 열은 `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` 이다. 쓰는 곳은 기사 목록, 북마크, 리포트, 기업 리포트 네 곳이다.
- trip 의 공개 여행 격자는 선을 다른 방법으로 그린다. 이 파일로 바꿀 수 있는지는 화면을 보고 정한다.

확인할 것:

- [ ] `3xl` 과 `4xl` 구간이 합친 앱의 Tailwind 테마에 있다. 지금은 Sharpening 의 `theme.css` 가 정한다
- [ ] blog 홈의 최근 글 아래 테두리가 나온다
- [ ] trender 의 목록이 화면보다 짧을 때 아래 선이 있다. 지금 방식은 아래 선이 남으므로 `frameClassName` 으로 준다
- [ ] trender 의 네 곳에서 `section` 과 `div` 를 `ul` 로, 행을 `li` 로 바꿨다
- [ ] 어두운 테마에서 겹친 선이 진해지지 않는다

## 목록 로딩 뼈대

새 파일: `src/shared/ui/list-skeleton.tsx`. 바깥은 `src/shared/ui/loading-region.tsx` 를 쓴다.

원본 파일:

- `apps/iidx-rank/src/widgets/board-list/board-list-skeleton.tsx`
- `apps/iidx-rank/src/widgets/board-list/board-list-loading.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list-skeleton.tsx`
- `apps/iidx-rank/src/widgets/user-list/user-list-loading.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx` (로딩 부분만)
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx` (로딩 부분만)

모양:

```ts
ListSkeleton: FC<{ label: string; count?: number; hasLeading?: boolean; hasDescription?: boolean; hasTrailing?: boolean; className?: string }>
```

- `ListRow` 와 같은 높이와 칸으로 그린다. 오른쪽 칸 자리를 미리 잡아야 불러온 뒤 화면이 밀리지 않는다.
- `user-list-loading` 과 `board-list-loading` 은 지운다. 각 페이지의 Suspense 대체 화면에서 `BoardFrame` 과 `ListSkeleton` 을 바로 쓴다.

사이트마다 다른 것:

- 행 수는 게시판과 사용자 목록 6, 댓글 3, 차단 목록 2 다.
- 사용자 목록은 세 칸을 모두 켠다. 차단 목록은 왼쪽과 오른쪽 칸을 켜고, 행 사이 선이 없으며 폭이 `max-w-xl` 이다.
- 게시판은 설명 줄이 없고 좁은 화면에서만 두 줄이다.
- trender 의 기사 목록, trip 의 신고 목록과 여행 목록(`apps/trip/features/trips/trip-cards-skeleton.tsx` 의 행 부분)도 이것으로 바꾼다.

확인할 것:

- [ ] `role='status'`, `aria-busy`, 번역된 이름이 있다
- [ ] 사용자 목록과 차단 목록에서 불러온 뒤 오른쪽 칸 때문에 글자가 밀리지 않는다
- [ ] 게시판과 사용자 목록의 로딩 화면에 제목 막대가 그대로 나온다

## 이어 불러오는 목록의 끝

새 파일: `src/shared/ui/infinite-list-end.tsx`, `src/shared/hooks/use-load-more-sentinel.ts`, `src/shared/lib/is-plain-left-click.ts`.

원본 파일:

- `apps/blog/features/log/log-feed-end.client.tsx`
- `apps/trender/widgets/article/article-list.tsx`

블로그 폴더로 옮기는 파일:

- `apps/blog/features/log/log-feed-provider.client.tsx` 는 직접 조회하므로 `src/widgets/blog/log/` 로 올린다.
- `apps/blog/features/log/log-feed-context.client.ts`, `apps/blog/features/log/log-feed-count.tsx`, `apps/blog/features/log/log-feed-end-marker.tsx` 는 `src/features/blog/log/` 에 둔다. 작성 폼, 삭제 버튼, 덧붙인 행이 컨텍스트를 읽는다. 컨텍스트까지 widgets 로 올리면 features 가 widgets 를 가져오게 된다.

모양:

```ts
InfiniteListEnd: FC<{ status: 'idle' | 'loading' | 'error'; hasMore: boolean; onLoadMore: () => void | Promise<void>; nextHref?: string; leading?: ReactNode; end?: ReactNode; labels: { more: string; loading: string; errorTitle: string; errorDescription: string; retry: string } }>
useLoadMoreSentinel(options: { isEnabled: boolean; onLoadMore: () => void }): RefObject<HTMLDivElement | null>
isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean
```

- 합치는 것은 화면 끝 감지와 네 상태(오류, 불러오는 중, 더 있음, 끝)의 화면이다. 데이터를 이어 붙이는 방법은 사이트에 남긴다.
- 오류 화면은 `src/shared/ui/action-alert.tsx` 와 `src/shared/ui/retry-button.tsx` 로 만든다. 불러온 목록은 그대로 남아 있다.
- `isPlainLeftClick` 은 `apps/blog/features/site-header/login-cell.client.tsx` 와 `apps/blog/features/comment/comment-sign-in-prompt.client.tsx` 에도 같은 조건이 있다. 세 곳을 함께 바꾼다.

사이트마다 다른 것:

- blog 는 `leading` 에 보인 수, `end` 에 끝 표시, `nextHref` 에 `/log/page/<쪽>` 을 넘긴다.
- trender 는 커서로 이어 받으므로 `nextHref` 가 없고 버튼이 된다.

확인할 것:

- [ ] 자동 불러오기는 `status` 가 `idle` 이고 `hasMore` 일 때만 건다. 오류 뒤에는 사람이 눌러야 다시 요청한다
- [ ] trender 의 첫 조회가 실패하면 "조건에 맞는 기사가 없습니다" 가 아니라 `LoadError` 가 나온다. 빈 화면을 판단하기 전에, 오류이면서 받은 데이터가 없는 경우를 먼저 가린다
- [ ] trender 의 다음 쪽이 실패해도 이미 불러온 기사가 남고 요청이 되풀이되지 않는다
- [ ] blog 는 JavaScript 없이도 다음 쪽 링크로 넘어간다. 수정 키를 누르면 새 탭으로 열린다
- [ ] 다시 시도하는 동안 버튼이 잠기고 회전 표시가 나온다
- [ ] blog 에서 로그를 올리면 덧붙인 목록이 비고, 지우면 바로 사라진다
- [ ] blog 에서 이어 붙인 로그가 서버가 그린 첫 쪽과 겹치지 않는다

## 조회 실패 안내와 다시 시도

새 파일: `src/shared/ui/load-error.tsx`, `src/shared/ui/retry-button.tsx`. 입력과 알림을 다루는 묶음에도 같은 파일이 나온다. 먼저 만드는 쪽이 아래 목록을 모두 본다.

원본 파일(한 화면을 채우는 모양):

- `apps/iidx-rank/src/widgets/user-list/user-list.tsx`
- `apps/iidx-rank/src/widgets/board-list/board-list.tsx`
- `apps/iidx-rank/src/widgets/board-post/board-post.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-edit.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings.tsx`
- `apps/iidx-rank/src/widgets/user-page/user-page.tsx`
- `apps/iidx-rank/src/features/dashboard-panel/dashboard-panel-error.tsx`
- `apps/trip/features/trips/trip-error-state.tsx`
- `apps/storage/shared/ui/load-error-alert.tsx`

원본 파일(한 줄 모양):

- `apps/iidx-rank/src/widgets/board-post/board-comments.tsx`
- `apps/iidx-rank/src/widgets/blocked-users/blocked-users.tsx`
- `apps/iidx-rank/src/features/profile-records-status/profile-records-status.tsx`
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-latest.tsx`
- `apps/trip/widgets/community/admin-reports-widget.tsx`
- `apps/trip/widgets/community/comments-widget.tsx`

버튼의 원본은 `apps/blog/features/state/retry-button.client.tsx` 다.

모양:

```ts
LoadError: FC<{ title: string; description?: string; retryLabel: string; busyLabel?: string; onRetry: () => void | Promise<unknown>; isRetrying?: boolean; variant?: 'page' | 'inline'; className?: string }>
RetryButton: FC<{ label: string; busyLabel?: string; onRetry: () => void | Promise<unknown>; isRetrying?: boolean }>
```

- `page` 는 Sharpening `Empty` 에 경고 아이콘과 버튼을 넣는다. `inline` 은 한 줄 글과 버튼이다.
- `RetryButton` 은 `onRetry` 가 끝날 때까지 스스로 잠긴다. 다른 곳에서 시작한 재조회만 `isRetrying` 으로 받는다.
- `busyLabel` 은 잠긴 동안 나오는 회전 표시의 이름이다. 넘기지 않으면 회전 표시를 `aria-hidden` 으로 숨긴다. 버튼 글자는 바뀌지 않는다.

사이트마다 다른 것:

- storage 의 폴더 트리와 iidx-rank 홈의 패널처럼 좁은 자리는 `className` 으로 높이와 여백을 줄이거나 `inline` 을 쓴다.
- 문구와 버튼 이름은 모두 쓰는 쪽이 번역해 넘긴다. trip 의 여행 목록이 처리 중에 버튼 글자로 보이던 `retrying` 문구는 `busyLabel` 로 넘긴다.
- iidx-rank 의 프로필 화면은 "볼 수 없는 프로필" 과 조회 오류가 한 블록에 있다. 오류만 `LoadError` 로 바꾸고 볼 수 없는 경우의 홈 링크는 `Empty` 로 남긴다.

확인할 것:

- [ ] `role='alert'` 가 모든 곳에 있다
- [ ] trip 의 신고 목록과 댓글에서 다시 불러오는 동안 버튼이 잠긴다. 지금은 잠기지 않는다
- [ ] Sharpening `Spinner` 의 기본 이름은 한국어다. `busyLabel` 이 없을 때 이 이름이 읽히지 않고, 영어와 일본어 화면에 한국어가 섞이지 않는다
- [ ] iidx-rank 의 목록과 글은 받은 데이터가 있으면 재조회가 실패해도 내용을 지우지 않는다
- [ ] blog 의 최상위 오류 화면(`apps/blog/app/error.tsx`, `apps/blog/app/global-error.tsx`)의 다시 시도가 동작한다. 로그인 화면의 다시 시도 버튼은 [로그인 문서](./auth-session.md)에 따라 지운다

## 이름 왼쪽, 값 오른쪽 목록

새 파일: `src/shared/ui/fact-list.tsx`.

원본 파일:

- `apps/blog/widgets/login/login-fact-list.tsx`
- `apps/blog/widgets/editor/editor-post-info-section.client.tsx` (`dl` 만)
- `apps/storage/features/storage/detail-row.tsx`
- `apps/storage/features/storage/file-detail-body.tsx` (`dl` 만)

이어서 바꿀 곳:

- `apps/iidx-rank/src/features/eamusement-player-info/eamusement-player-info.tsx`
- `apps/iidx-rank/src/features/dashboard-profile/dashboard-player-info.tsx`
- `apps/iidx-rank/src/features/profile-eamusement-summary/profile-eamusement-summary.tsx`
- `apps/iidx-rank/src/features/eamusement-import-status/eamusement-import-status.tsx`
- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx` (두 번째 `dl`)
- `apps/iidx-rank/src/features/notes-radar-list/notes-radar-list.tsx`
- `apps/iidx-rank/src/widgets/checker-workspace/checker-workspace.tsx` (곡 목록 출처)
- `apps/luck/ui/sales-info.tsx` (새 시안에 같은 목록이 있을 때)

모양:

```ts
FactList: FC<{ items: readonly { id: string; label: ReactNode; value: ReactNode; className?: string }[]; className?: string }>
```

- `dl` 하나에 행을 늘어놓는다. 이름은 왼쪽, 값은 오른쪽이다. 선은 그리지 않는다.
- 값이 문자열뿐이고 한 열이며 잘려도 되면 Sharpening `LogInfoList` 를 바로 쓴다. `LogInfoList` 는 값이 문자열만 되고 바깥 테두리가 고정이며 `dl` 이 아니다.

사이트마다 다른 것:

- 열 수와 선은 `className` 으로 준다. 행 사이의 선이 있는 blog 와 storage 는 `divide-y` 를 넘긴다. iidx-rank 는 두 열이고, 한 행이 두 열을 차지하는 곳은 항목의 `className` 에 `col-span-2` 를 준다.
- storage 의 공개 여부는 `label` 에 `Label`, `value` 에 `Switch` 를 넣는다.
- 영문 코드 이름을 쓰는 blog 는 `label` 안에 `Typography` 의 `eyebrow` 를 넣는다.

확인할 것:

- [ ] storage 의 MIME 과 ID 처럼 긴 값이 잘리지 않고 줄바꿈된다
- [ ] storage 에서 공개 여부의 이름을 눌러도 스위치가 바뀐다
- [ ] blog 에디터의 날짜가 `time` 요소로 남아 있다
- [ ] 0 이거나 값이 없는 항목의 흐린 표시가 유지된다

## 이름 위, 값 아래 칸

새 파일: `src/shared/ui/fact-tiles.tsx`. 프로필을 다루는 묶음에도 같은 파일이 나온다.

원본 파일:

- `apps/blog/widgets/post-head/post-head-facts.tsx`
- `apps/blog/widgets/post-detail/post-detail-facts.tsx`
- `apps/blog/widgets/log/log-profile-facts.tsx`
- `apps/trip/features/profile/profile-header.tsx` (포인트와 가입일)
- `apps/trip/features/trips/trip-stat-tiles.tsx`
- `apps/iidx-rank/src/features/eamusement-import-counts/eamusement-import-counts.tsx`
- `apps/iidx-rank/src/features/dashboard-profile/dashboard-import-summary.tsx`
- `apps/iidx-rank/src/features/chart-details/chart-details.tsx` (점수와 미스 수)
- `apps/iidx-rank/src/features/catalog-source-summary/catalog-source-summary.tsx` (첫 번째 `dl`)
- `apps/keyboard-studio/widgets/build-panel.tsx` (`StatTile`)

모양:

```ts
FactTiles: FC<{ items: readonly { id: string; label: ReactNode; value: ReactNode; className?: string }[]; className?: string }>
```

- 바깥은 `dl` 이고 열 수와 선은 `className` 으로 준다. 칸마다 폭이 다른 곳은 항목의 `className` 을 쓴다.
- 이름은 `text-2xs` 가 기본이다. `eyebrow` 를 기본으로 두지 않는다. 9px 대문자라 한글과 일본어가 작아진다. 영문 코드 이름을 쓰는 글 상세와 글 머리만 `label` 안에서 쓴다.
- 값의 크기는 `value` 안에서 정한다.

사이트마다 다른 것:

- blog 의 두 파일은 작성일, 수정일, 읽는 시간, 댓글 수를 거의 같은 코드로 만든다. 항목 만들기는 `src/features/blog/post/get-post-facts.tsx` 하나로 모은다.
- trip 의 여행 수는 `AnimatedNumber` 를 `value` 로 넘긴다.

확인할 것:

- [ ] blog 의 글 상세에서 태그가 여러 줄로 이어진다. 말줄임을 공통에 넣으면 잘린다
- [ ] blog 의 로그 프로필에서 긴 값은 한 줄로 잘리고 이름은 원래 대소문자다
- [ ] blog 의 댓글 수를 밖에서 받는 `commentCountValue` 가 유지된다
- [ ] blog 의 글 미리보기에서 태그에 링크가 없다
- [ ] trip 의 숫자가 올라가는 모션과 앱의 모션 줄이기 설정이 유지된다
- [ ] trip 의 여행 수와 keyboard-studio 의 칸이 `dl`, `dt`, `dd` 로 바뀌었다

옮길 테스트: `apps/trip/tests/features/profile/profile-header.test.tsx` 가 이 칸을 확인한다.

## 검색되는 선택 상자

새 파일: `src/features/blog/option-combobox/option-combobox.tsx`. 쓰는 사이트가 blog 하나라 사이트 폴더에 둔다. 다른 사이트가 쓰면 `src/features/option-combobox/` 로 올린다.

원본 파일:

- `apps/blog/features/editor/creatable-combobox.client.tsx`
- `apps/blog/features/article-list/article-tag-picker.client.tsx`

모양:

```ts
OptionCombobox: FC<{ trigger: ReactElement; listboxId: string; options: readonly { value: number; label: ReactNode; searchText: string; count: number }[]; selectedValues: readonly number[]; labels: { list: string; search: string; empty: string }; isMultiple?: boolean; maxSelected?: number; isQueryKept?: boolean; footer?: ReactNode; contentClassName?: string; onSelect: (value: number) => void; onCreate?: (label: string) => void }>
```

- 화살표 키 이동, 한글 조합 중 입력 무시, `listbox` 역할은 `creatable-combobox` 의 것을 남긴다. 태그 필터에는 새로 생기는 동작이다.
- 여는 버튼은 쓰는 쪽이 만든다. 목록을 가리키는 `aria-controls` 를 버튼에 줄 수 있게 `listboxId` 를 속성으로 받는다.
- `#` 과 고정폭 글꼴은 `label` 에 넣고 찾기는 `searchText` 로 한다.
- Sharpening `Combobox` 는 하나만 고를 수 있고 개수와 새로 만들기가 없어 쓰지 못한다.

쓰는 곳마다 다른 것:

- 글 목록의 태그 필터: `maxSelected` 10, `isQueryKept`, `footer` 에 고른 수와 선택 해제. `onCreate` 없음.
- 에디터의 태그: `isMultiple`, `onCreate`.
- 에디터의 카테고리: 하나만 고르고 고르면 닫힌다. `onCreate` 있음.

확인할 것:

- [ ] 태그 필터는 고른 뒤에도 검색어가 남아 같은 결과에서 여러 개를 고를 수 있다. 에디터는 검색어를 지운다
- [ ] 10개를 고르면 고르지 않은 행이 `aria-disabled` 가 되고 화살표와 Enter 가 건너뛴다
- [ ] `onCreate` 가 없으면 추가 행이 나오지 않는다. 같은 이름이 있어도 나오지 않는다
- [ ] 에디터에서 필수 항목이 비면 그 버튼으로 초점이 가고 `aria-invalid` 와 `aria-describedby` 가 붙는다
- [ ] 라벨을 누르면 버튼으로 초점이 간다. 버튼의 `id` 를 유지한다

## 블로그 태그 링크 목록

새 파일: `src/features/blog/tag-list/tag-list.tsx`. 블로그 태그의 링크는 이 파일에서만 그린다.

원본 파일:

- `apps/blog/widgets/post-head/post-tag-list.tsx`
- `apps/blog/widgets/home/home-tag-section.tsx` (목록만)
- `apps/blog/widgets/article-list/article-ledger-row.tsx` (태그 칸만)
- `apps/blog/widgets/post-card/post-card.tsx` (태그 줄만)

모양:

```ts
TagList: FC<{ tags: readonly { tagId: number; tag: string; postCount?: number }[]; variant?: 'badge' | 'text'; isPreview?: boolean; className?: string }>
```

- 네 파일이 `/article?tagIds=` 를 손으로 잇는다. `buildArticleListHref` 로 만든다.
- 글 상세와 홈은 배지, 글 목록 행과 카드는 글자 모양이다.

확인할 것:

- [ ] 글 목록 행에서 태그를 누르면 글이 아니라 태그로 이동한다. 덮개 링크 위로 올리는 `relative z-10` 을 `className` 으로 넘긴다
- [ ] 미리보기에서는 링크 없이 글자만 나온다
- [ ] 홈에서는 태그마다 글 수가 보이고 초점 테두리가 있다
- [ ] 카드의 태그도 `ul` 과 `li` 로 그린다

## 순위와 비율 막대

이름, 가로 막대, 값으로 된 목록이 두 곳에 있다. trender 의 키워드 칸을 유지할지 정해지지 않아 합치는 시점이 나뉜다.

원본 파일:

- `apps/iidx-rank/src/features/bar-count-list/bar-count-list.tsx`
- `apps/trender/features/home/keyword-ranking.tsx`

정하는 방법:

- 정해지기 전과 키워드 칸을 뺄 때: iidx-rank 의 파일을 `src/features/iidx-rank/bar-count-list/bar-count-list.tsx` 로 옮기고 지금 속성을 유지한다.
- 키워드 칸을 유지할 때: `src/shared/ui/bar-count-list.tsx` 로 합친다. 순위 번호는 `hasRank` 로 켜고 최댓값 대비 비율은 쓰는 쪽이 계산해 넘긴다. 제목과 요약, 칸 높이에 맞춰 행을 늘리는 규칙은 iidx-rank 에 얇게 남긴다.

합칠 때의 모양:

```ts
BarCountList: FC<{ items: readonly { id: string; label: string; ratio: number; value: string; isMuted?: boolean }[]; hasRank?: boolean; labelClassName?: string; className?: string }>
```

확인할 것:

- [ ] 비율이 0 보다 작거나 1 보다 커도 막대가 칸을 벗어나지 않는다
- [ ] 막대는 `aria-hidden` 이고 값은 글자로 읽힌다
- [ ] iidx-rank 홈의 두 패널에서 네 목록의 행 높이가 패널에 맞춰 늘어난다
- [ ] trender 는 순위 번호와 막대, 개수가 한 줄에 나온다

## 화면이 달라지는 곳

병합 전 화면과 비교할 때 의도한 차이로 적는다.

- [ ] iidx-rank 와 trip 의 쪽 이동 막대가 테두리로 나뉜 막대형이 된다
- [ ] blog 의 모바일 검색 폼이 막대형이 된다
- [ ] trip 의 게시판 검색이 전체 새로고침 대신 화면 안에서 이동한다
- [ ] trip 의 정렬과 프로필 탭을 눌러도 맨 위로 올라가지 않는다
- [ ] trip 의 여행 상태 필터에서 고른 항목이 반전 색으로 보인다
- [ ] trender 의 기사와 리포트, iidx-rank 의 사용자 행의 제목 크기와 여백이 `Item` 값으로 바뀐다
- [ ] storage 상세의 값이 오른쪽으로 정렬된다
- [ ] storage 의 조회 실패 안내가 `Alert` 에서 `LoadError` 모양으로 바뀐다
- [ ] trip 의 여행 목록에서 다시 시도하는 동안 버튼 글자가 바뀌는 대신 회전 표시가 나온다
- [ ] trip 의 여행 수와 keyboard-studio 의 칸에서 이름 크기가 `text-2xs` 로 맞춰진다
- [ ] scan-cropper 저장 패널의 직접 만든 버튼 묶음이 `ToggleGroup` 모양이 된다

## Sharpening 대조표에 더할 제약

이 묶음에서 확인한 것이다. Sharpening 0.3.0 기준이다.

- `Paginator`: 문구가 한국어로 고정돼 있고 링크 컴포넌트를 바꿀 수 없다. 주소와 콜백을 함께 주면 수정 키를 누른 클릭도 막는다.
- `PaginationPrevious`, `PaginationNext`: 이름이 한국어로 고정돼 있고 자식이 둘이라 `asChild` 를 쓸 수 없다.
- `ArticleFilter`: 카테고리가 링크가 아니라 콜백 버튼이고 고른 상태를 알리는 속성이 없다. 태그의 글 수와 선택 상한이 없고 문구가 고정돼 있다.
- `Item`: 제목과 설명이 문자열만 되고 링크가 없다.
- `LogInfoList`: 값이 문자열만 되고 `dl` 이 아니다.
- `LogFeed`: 오류 상태와 다음 쪽 링크가 없고 목록과 작성 폼이 한 덩어리다.
- `Combobox`: 하나만 고르고, 개수와 새로 만들기가 없다.
- `DataTable`: 받은 행 안에서만 정렬한다. 서버에서 쪽을 나누는 목록의 정렬에는 맞지 않는다.

## 합치지 않는 것

- 블로그 글 목록의 필터 세 개(`apps/blog/features/article-list/article-filter.client.tsx`, `apps/blog/widgets/article-list/article-filter-rail.tsx`, `apps/blog/widgets/article-list/article-condition-bar.tsx`): 카테고리 하나와 태그 여러 개를 함께 거르는 사이트가 blog 하나다. `src/features/blog/article-list/` 의 `article-category-bar.tsx`, `article-filter-rail.tsx`, `article-condition-bar.tsx` 로 옮긴다.
- 블로그의 글 목록 행과 trip 의 여행 표 머리글(`apps/blog/widgets/article-list/article-ledger-row.tsx`, `apps/blog/widgets/article-list/article-ledger.constant.ts`, `apps/trip/features/trips/trip-table-head.tsx`): 열 구성과 좁은 화면의 재배치가 서로 달라 합치면 칸마다 속성이 생긴다.
- iidx-rank 의 사용자 목록 화면(`apps/iidx-rank/src/app/[locale]/(shell)/users/page.tsx`, `apps/iidx-rank/src/app/api/users/route.ts`, `apps/iidx-rank/src/widgets/user-list/user-list.tsx`): 공개 사용자 목록이 다른 사이트에 없고 자체 DB 를 읽는다. 행, 쪽 이동, 뼈대, 오류만 공통 파일을 쓴다.
- storage 의 도구 모음(`apps/storage/features/storage/action-bar.tsx`, `apps/storage/features/storage/view-toggle.tsx`): 여러 개를 골라 처리하는 막대와 확대 단계가 storage 에만 있다. `src/features/storage/selection-bar/selection-bar.tsx` 와 `src/features/storage/view-toolbar/view-toolbar.tsx` 로 나누고 상태는 속성으로 받는다.
- iidx-rank 의 난이도표 필터(`apps/iidx-rank/src/features/checker-filters/checker-filters.tsx`): 난이도, 버전, 랭크, 플레이 여부가 이 사이트에만 있는 조건이고 제출 없이 바로 거른다.
- iidx-rank 의 높이에 맞는 목록(`apps/iidx-rank/src/features/fitted-row-list/fitted-row-list.tsx`): 쓰는 곳이 iidx-rank 홈의 패널 세 개뿐이다.
- trip 의 끌어서 순서를 바꾸는 행(`apps/trip/features/trip-editor/sortable-row.tsx`, `apps/trip/features/trip-editor/sortable-rows.tsx`): 쓰는 곳이 trip 편집기의 열 개 파일뿐이다. 다른 사이트의 끌기는 날짜 칸이나 폴더로 옮기는 용도다.
- iidx-rank 의 램프 요약(`apps/iidx-rank/src/features/profile-lamp-summary/profile-lamp-summary.tsx`): 막대가 글자 아래에 있는 두 줄 모양이라 비율 막대 목록과 배치가 다르다.
- storage 의 파일 목록 뼈대(`apps/storage/features/storage/file-grid/file-list.tsx`): 체크박스와 크기 칸이 있는 표라 `ListSkeleton` 의 칸과 맞지 않는다.
- trip 의 나라와 공항 선택 상자: 입력창에서 바로 찾는 단일 선택이라 `OptionCombobox` 와 동작이 다르다.
- scan-cropper 의 좌우, 상하 뒤집기 버튼: 하나를 고르는 것이 아니라 따로 켜고 끄는 버튼이다.

따로 두는 파일을 옮길 때 확인할 것:

- [ ] blog 의 필터 레일은 `SectionBar` 와 `CountText` 가 `src/shared/ui` 로 내려간 뒤에 features 로 옮긴다. 그 전에 옮기면 features 가 widgets 를 가져온다
- [ ] 검색 결과에 넣을 주소인지 정하는 `isArticleListIndexable` 은 `article-list-metadata.ts` 와 함께 `src/features/blog/seo/` 로 옮긴다. `article-filter-rail.tsx` 가 거기서 가져오고, 필터 링크의 `rel='nofollow'` 가 유지된다
- [ ] blog 의 카테고리 칩을 링크로 바꾸면 고른 칩을 화면 안으로 밀어 넣는 선택자도 `aria-pressed` 에서 `aria-current` 로 바꾼다
- [ ] blog 의 글 목록 행과 `post-card.tsx` 가 따로 적은 바탕색 상수를 blog 안에서 하나로 모은다
- [ ] iidx-rank 의 사용자 목록에 JSON-LD, 쪽 번호가 든 제목, 서버의 미리 조회가 남아 있다
- [ ] iidx-rank 의 사용자 목록 캐시를 `unstable_cache` 로 바꾸면 60초 재검증과 태그만 남는다. 지금의 만료 300초와 브라우저 쪽 60초는 없어진다. 오래 비어 있던 목록의 첫 방문자는 이전 값을 볼 수 있다. 기록과 프로필을 저장할 때 태그를 비우므로 받아들인다
- [ ] iidx-rank 의 첫 쪽과 범위를 넘은 쪽의 빈 화면 문구가 다르다
- [ ] storage 의 이름 바꾸기는 하나를 골랐을 때만 보인다. 내려받기 실패 알림은 widgets 의 `onDownload` 로 옮긴다
- [ ] iidx-rank 의 난이도표 필터에서 랭크의 "없음" 항목과 결과 수 알림(`aria-live`)이 남아 있다. 좁은 화면의 검색 입력은 같은 상태를 쓴다
- [ ] iidx-rank 의 높이에 맞는 목록은 가려진 행을 `inert` 로 막는다. 행 높이는 모두 같아야 한다
- [ ] trip 의 순서 바꾸기는 키보드로도 된다. 행이 사라질 때의 애니메이션은 넣지 않는다. `apps/trip/features/trip-editor/reorder.ts` 와 `apps/trip/tests/features/trip-editor/sortable-rows.test.tsx` 를 함께 옮긴다
