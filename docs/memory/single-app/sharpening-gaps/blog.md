# blog 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 91개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다.

체크는 새 코드를 읽어 확인한 항목이다. 공통 조각이 다른 방법으로 대신한 것과 제약이라 그대로 둔 것도 체크했다. 체크하지 않은 7개는 공통 조각이나 설정 폼이 아직 글자 클래스나 `MediaImage` 를 "바꿀 것" 과 다르게 쓰는 곳이다.

## `apps/blog/features/article-list/article-filter.client.tsx`

- [x] 22행. Sharpening ArticleFilter 가 있는데 같은 이름, 같은 data-slot(article-filter)으로 직접 만들었다. 제약: Sharpening 쪽 카테고리 버튼은 aria-pressed 가 없고 고른 칩으로 스크롤하지 않으며 태그 개수와 최대 개수, 검색어 길이 제한, JS 없는 GET 제출이 없다.
    - 바꿀 것: Sharpening ArticleFilter 로 바꾸지 않고 blog 전용으로 src/features/blog/article-list 에 둔다. 이름과 data-slot 은 Sharpening 과 겹치지 않게 바꾼다(예: ArticleFilterBar). 안쪽은 이미 Toggle, VirtualScroll 을 쓰므로 태그 선택과 검색 입력만 위 항목대로 바꾼다.

## `apps/blog/features/article-list/article-search-form.client.tsx`

- [x] 70행. bar 배치가 label 과 HTML input(72-76)으로 직접 만들어져 있다. 같은 파일의 inline 배치(94-99)는 InputGroup 과 Input 을 쓴다.
    - 바꿀 것: 70행 label 과 form 의 아랫선은 그대로 두고 72-76행 HTML input 만 @sharpening/core/components/input 의 Input 으로 바꾼다. className 은 'h-full flex-1 border-0 bg-transparent px-0' 로 준다. InputGroup 으로 바꾸려면 Addon 에 bg-transparent, first:border-e-0, pe-0 을 덮어써야 한다.

## `apps/blog/features/article-list/article-tag-picker.client.tsx`

- [x] 53행. 선택 개수 배지를 span 과 rounded-[var(--sp-radius-control)] bg-foreground 로 직접 그렸다.
    - 바꿀 것: <Badge variant='default' className='h-4 min-w-4 justify-center px-1 font-mono text-3xs'>. w-fit 은 필요 없다.
- [x] 84행. 선택 목록의 줄을 HTML button 과 긴 클래스로 직접 만들었다. listbox 역할과 화살표 키 이동이 없다. 제약: Sharpening Combobox 는 값이 하나(value: string)이고 ArticleFilter 의 태그 목록에는 항목 개수와 최대 개수가 없어 그대로 바꿀 수 없다.
    - 바꿀 것: creatable-combobox 와 합친 다중 선택 combobox 하나를 src/shared/ui 에 둔다. 추가 기능(onCreate)은 선택 속성으로 하고 최대 개수(고르지 않은 항목 비활성), 항목 앞 '#', 하단 줄(선택 개수, 선택 해제)을 받을 자리를 둔다. trip 의 base-ui combobox 는 단일 선택에 다국어라 이 통합에 넣지 않는다.

## `apps/blog/features/comment/comment-form.client.tsx`

- [x] 72행. Textarea 가 text-xs(12px)인데 blog 는 @gumyo/mobile-input 을 선언하지도 가져오지도 않는다(apps/blog/package.json, apps/blog/app/globals.css). iPhone 에서 누르면 화면이 확대된다. article-search-form 75, creatable-combobox 145, article-tag-picker 67 도 같다.
    - 바꿀 것: 합친 앱의 전역 CSS 에서 @gumyo/mobile-input/mobile-input.css 를 레이어 없이 가져온다. 해당하는 곳은 이 줄과 article-search-form 98행, creatable-combobox 134-146행, article-tag-picker 67행이다.
- [x] 83행. 비밀 댓글 체크박스의 이름표를 HTML label 과 직접 쓴 클래스로 만들었다. 57행의 숨긴 이름표도 HTML label 이다.
    - 바꿀 것: 83행은 @sharpening/core/components/label 의 Label 로 바꾸고 className='min-w-0 cursor-pointer gap-2 font-normal text-muted-foreground [&_svg]:block [&_svg]:shrink-0' 를 준다. 57-77행은 Field 로 묶고 이름표를 FieldLabel className='sr-only' 로 바꾼다.

## `apps/blog/features/comment/comment-thread.client.tsx`

- [x] 52행. Sharpening CommentThread 가 있는데 댓글 구역을 직접 만들었다. 제약: Sharpening 쪽은 콜백이 void 라 실패를 다루지 못하고 입력을 바로 비우며, 관리자 메뉴, 오류 문구, 글자 수, 수정됨 표시, 날짜의 time 태그가 없고 본인이 아니면 관리자에게도 비밀 댓글을 가린다.
    - 바꿀 것: Sharpening CommentThread 로 바꾸지 않는다. useQuery 와 서버 액션을 부르는 이 파일은 src/widgets 로 옮긴다. src/features/comment 에는 데이터를 props 로 받는 작성 폼, 댓글 한 줄, 삭제 확인, 관리 메뉴, 로그인 안내, 닫힘 안내만 둔다. iidx-rank 와 trip 은 문구를 props 로 받는 폼과 한 줄 틀부터 함께 쓰고, 답글, 채택, 신고, 차단, 쪽 나눔은 각 사이트 widgets 에 남긴다.

## `apps/blog/features/editor/creatable-combobox.client.tsx`

- [x] 33행. Popover, Input, HTML button(153-172, 176-190)으로 combobox 를 직접 만들었다. 구조와 클래스가 Sharpening Combobox 와 거의 같다. 제약: Sharpening Combobox 에는 다중 선택, 없으면 추가, 항목 개수, aria-invalid, triggerRef 가 없다.
    - 바꿀 것: src/shared/ui 에 공통 combobox 하나로 두고 카테고리, 태그 입력과 article-tag-picker 가 함께 쓴다. Sharpening Combobox 로 옮기려면 다중 선택, 없으면 추가, 항목 개수, id, aria-invalid, aria-describedby, triggerRef, 빈 목록 문구 속성과 한글 조합 중 키 무시(isComposing)가 먼저 들어가야 한다.

## `apps/blog/features/editor/editor-image-grid.client.tsx`

- [x] 62행. Alert 안의 제목을 AlertTitle 과 같은 클래스를 복사한 p 로 만들었다. comment-closed-notice 8행은 AlertTitle 을 쓴다. AlertTitle 이 h5 라서 피한 것이면 제약이다(이유는 파일에 적혀 있지 않다).
    - 바꿀 것: AlertTitle 에 role='presentation' 을 주어 쓴다. 제목 단계는 건너뛰지 않고 모양만 Sharpening 것을 쓴다. editor-notice.tsx:17 과 함께 바꾸고, h5 를 그대로 쓰는 comment-closed-notice.tsx:8 도 같은 방식으로 맞춘다.

## `apps/blog/features/editor/editor-image-tile.client.tsx`

- [x] 60행. 이미지 타일을 HTML button 과 직접 쓴 초점 테두리(after:ring)로 만들었다. 섬네일용 Sharpening 컴포넌트는 없다
    - 바꿀 것: 제약: HTML button 을 유지한다. 합친다면 ref 와 나머지 props 를 넘기고 이미지는 children 으로 받는 버튼 껍데기만 공통으로 만든다
- [x] 85행. 제약: DropdownMenuItem 에 위험 동작용 변형이 없어 text-destructive 클래스를 직접 준다
    - 바꿀 것: 제약: 공통 위험 메뉴 항목 하나로 모으거나 Sharpening DropdownMenuItem 에 variant='destructive' 를 추가한다

## `apps/blog/features/editor/editor-image-upload-button.client.tsx`

- [x] 23행. 제약: 숨긴 file input 과 버튼을 직접 짰다. Sharpening 에 파일 선택 컴포넌트가 없고 editor.js 도 같은 방식(sr-only, tabIndex -1, aria-label)을 쓴다. 이 묶음에서만 세 번 반복된다
    - 바꿀 것: 숨긴 input 과 값 초기화를 맡는 공통 파일 선택 컴포넌트 하나로 모으고 버튼은 Sharpening Button 을 쓴다

## `apps/blog/features/editor/editor-notice.tsx`

- [x] 17행. 제약: 위와 같은 이유로 AlertTitle 대신 p 를 쓴다(07-pages-report.md:371)
    - 바꿀 것: p 를 <AlertTitle role='presentation'> 로 바꾸고 EditorNotice 를 공통 Notice 의 기준으로 둔다

## `apps/blog/features/editor/editor-panes.client.tsx`

- [x] 21행. 오류 표시 점을 size-1.5 bg-destructive span 과 sr-only 문구로 직접 만들었다
    - 바꿀 것: @sharpening/core/components/marker 의 <Marker tone='destructive' label='오류 있음' className='[&>span:last-child]:sr-only' />

## `apps/blog/features/editor/editor-preview-boundary.client.tsx`

- [x] 28행. 제약: AlertTitle 이 h5 라 제목 계층이 건너뛰어 같은 클래스의 p 로 그렸다(apps/blog/docs/memory/redesign-v2/07-pages-report.md:371). 다만 editor-notice.tsx:17 의 클래스를 그대로 복사해 중복이다
    - 바꿀 것: <AlertTitle role='presentation'> 로 바꾸고 복사한 클래스를 지운다. Sharpening 을 고칠 필요가 없다

## `apps/blog/features/editor/editor-publish-actions.client.tsx`

- [x] 11행. FieldDescription 과 같은 클래스를 상수로 다시 적고 p 에 썼다 (20, 41행)
    - 바꿀 것: 20, 41행의 p 를 field 의 FieldDescription 으로 바꾸고 11행 상수를 지운다

## `apps/blog/features/editor/editor-publish-fields.client.tsx`

- [x] 33행. flex flex-col gap-1.5 div 와 Label 로 필드 묶음을 직접 만들었다. Field 의 클래스와 같다
    - 바꿀 것: field 의 <Field> 와 <FieldLabel id={PUBLISH_MODE_LABEL_ID}>. ToggleGroup 의 aria-labelledby 는 그대로 둔다

## `apps/blog/features/editor/editor-publish-status.client.tsx`

- [x] 19행. FieldDescription 과 같은 클래스의 p 를 다섯 번 반복한다 (19, 34, 47, 61, 74행)
    - 바꿀 것: 19, 34, 47, 61, 74행의 p 를 field 의 FieldDescription 으로 바꾼다. data-slot 과 data-status 는 그대로 넘긴다

## `apps/blog/features/editor/editor-schedule-fields.client.tsx`

- [x] 51행. 제약: 예약 시각 오류일 때 시와 분 NativeSelect 만 aria-invalid 와 aria-describedby 를 받는다. DatePicker 의 타입에는 두 속성이 없어 날짜 칸에는 오류 테두리와 설명 연결이 빠진다
    - 바꿀 것: 유지한다. Sharpening DatePicker 에 aria-invalid 와 aria-describedby 를 추가하면 넘긴다. 안에서 쓰는 Button 은 aria-invalid 테두리를 이미 지원한다

## `apps/blog/features/editor/editor-title-field.client.tsx`

- [x] 50행. Input 을 text-sm 으로 키웠지만 16px 보다 작아 iPhone 에서 누르면 화면이 확대된다(docs/memory/sharpening-components.md 의 Input, Textarea 항목). blog 의 app/globals.css 는 mobile-input.css 를 가져오지 않는다
    - 바꿀 것: 병합한 앱의 전역 CSS 에서 mobile-input.css 를 한 번 가져온다. 50행의 h-9 text-sm 은 그대로 둔다

## `apps/blog/features/editor/editor-toolbar-button.client.tsx`

- [x] 39행. 켜짐과 꺼짐이 있는 버튼을 Button 에 aria-pressed 와 배경색 클래스(48-54행)로 직접 만들었다. Toggle 의 data-[state=on] 모양과 같다. Sharpening Editor 안의 도구 버튼도 이 방식이라 보이는 차이는 없다
    - 바꿀 것: isActive 가 있는 도구는 <Toggle variant='default' size='bar' pressed={isActive} data-state={isActive ? 'on' : 'off'} onPressedChange={onClick}> 로 바꾸고 px-0 과 칸 너비 클래스를 준다. 없는 도구는 Button 을 유지한다. data-state 를 직접 줄 수 없으면 지금의 Button 을 그대로 둔다

## `apps/blog/features/editor/editor-visibility-fields.client.tsx`

- [x] 22행. div, Label, p 로 필드를 직접 짰다. 24행 p 의 클래스가 FieldDescription 과 같다
    - 바꿀 것: li 안에 <Field className='flex-row items-start justify-between gap-4'> 를 두고, 그 안에 FieldLabel 과 FieldDescription(id 유지)을 묶은 div 와 Switch 를 함께 넣는다

## `apps/blog/features/editor/markdown-editor.client.tsx`

- [x] 98행. 제약: 위와 같은 숨긴 file input 을 다시 적었다
    - 바꿀 것: 위와 같은 공통 파일 선택 컴포넌트
- [x] 107행. 제약: 도구 모음을 div role='toolbar' 로 직접 만들었고 화살표 키 이동이 없다. Sharpening 에 Toolbar 컴포넌트가 없다
    - 바꿀 것: 공통 편집기로 옮길 때 iidx-rank rich-text-toolbar-button.tsx:20 처럼 radix-ui 의 Toolbar.Root 와 Toolbar.Button 으로 감싼다
- [x] 196행. 제약: Sharpening Editor 대신 contentEditable 편집기를 직접 만들었다. Editor 는 붙여넣기 처리, 메타 필드, 업로드 검증이 없다(apps/blog/docs/memory/redesign-v2/04-plan.md:82). aria-invalid, ref, insertBlock 을 받을 속성도 Editor 타입에 없다
    - 바꿀 것: 제약: 유지하고 공통 편집기로 옮긴다

## `apps/blog/features/log/log-composer.client.tsx`

- [x] 140행. HTML label 을 직접 썼다
    - 바꿀 것: label 과 Textarea 를 field 의 Field 로 묶고 <FieldLabel htmlFor='log-composer-body' className='sr-only'> 를 쓴다. 157행의 첨부 목록은 Field 밖에 둔다
- [x] 147행. 본문이 10000자를 넘으면 게시 버튼만 꺼지고 이유가 보이지 않는다. Textarea 에 aria-invalid 와 aria-describedby 가 없고 FieldError 도 없다. 212행의 글자 수도 색이 바뀌지 않는다. comment-form.client.tsx:64-77 은 셋을 모두 갖췄다
    - 바꿀 것: field 의 Field 안에 Textarea(aria-invalid, aria-describedby)와 FieldError 를 둔다. composerSchema(36행)의 max 에 한국어 문구를 넣고, 빈 본문은 오류로 보이지 않게 한다
- [x] 153행. Textarea 도 text-sm 이라 iPhone 에서 같은 확대가 생긴다
    - 바꿀 것: 위와 같은 mobile-input.css
- [x] 185행. 제약: 위와 같은 숨긴 file input 이다. 여기만 sr-only 대신 hidden 을 쓰고 aria-label 이 없다
    - 바꿀 것: 위와 같은 공통 파일 선택 컴포넌트

## `apps/blog/features/log/log-entry-images.client.tsx`

- [x] 21행. 섬네일 버튼을 HTML button 으로 만들었다. 초점 표시도 타일(ring)과 달리 테두리 색이다
    - 바꿀 것: 제약: 유지한다. 타일과 합치는 것은 선택이고, 합치면 버튼 껍데기만 공통으로 둔다
- [x] 28행. 제약: MediaImage 대신 img 를 쓴다. MediaImage 는 JS 가 돌기 전까지 opacity 0 이라 로그 섬네일에 쓰지 않기로 했다(apps/blog/docs/memory/redesign-v2/15-implementation-plan.md:336)
    - 바꿀 것: <MediaImage {...image.thumbnail} containerClassName='size-full' className='absolute inset-0 size-full object-cover opacity-100' />. LogEntryThumbnail 의 src 는 string 필수로 좁힌다

## `apps/blog/features/log/log-entry-row.tsx`

- [x] 13행. 제약: Sharpening LogFeed 대신 줄, 작성 폼, 끝 칸을 따로 조립했다. LogFeed 는 이미지 첨부 작성, 실패 때 입력 보존, 다음 쪽 오류 상태가 없다(apps/blog/docs/memory/redesign-v2/07-pages-report.md:92)
    - 바꿀 것: 제약: 유지한다. 아바타, 이름, 시각 묶음(16-27행)은 log-composer.client.tsx:123-132 와 함께 공통 줄 머리로 만든다

## `apps/blog/features/log/log-feed-end.client.tsx`

- [x] 49행. Alert 와 AlertTitle(h5)로 editor-notice 와 같은 배치를 따로 짰다. 제목 태그 처리도 editor-notice 와 다르다
    - 바꿀 것: 공통 Notice 로 옮기는 후보다. Notice 에 data-status 와 바깥 className 을 넘길 수 있게 하고 RetryButton 을 actions 로 준다. 옮기지 않더라도 51행 AlertTitle 에 role='presentation' 을 준다

## `apps/blog/features/markdown/markdown-code-block.tsx`

- [x] 17행. code 자식이 없는 pre 를 직접 스타일한 pre 로 그린다. 복사 버튼과 가로 스크롤이 다른 코드 블록과 다르다
    - 바꿀 것: <CodeBlock language={PLAIN_LANGUAGE} isHighlighted={false}>{children}</CodeBlock>

## `apps/blog/features/markdown/markdown-components.tsx`

- [x] 19행. 본문 렌더러가 Sharpening Markdown 의 목록, 인용, 표 테두리, 취소선, 체크박스 클래스를 손으로 옮긴 것이다. markdown-heading.tsx:10-17 과 markdown-task-checkbox.tsx:15-22 도 같다
    - 바꿀 것: 제약: Markdown 컴포넌트로 바꾸지 않는다. Sharpening 의 파서는 중첩 목록을 한 단계로 펴고, 각주와 이미지 크기 문법과 srcSet 을 처리하지 못하며, content 문자열만 받는다. Table, CodeBlock, Separator 만 Sharpening 것을 쓰고 나머지는 유지한다
- [x] 34행. hr 을 직접 스타일했다. Sharpening Markdown 은 Separator 를 쓴다
    - 바꿀 것: hr: () => <Separator decorative={false} className='my-8' />

## `apps/blog/features/markdown/markdown-image.client.tsx`

- [x] 67행. animate-pulse 로 로딩 자리를 직접 그린다. 파일 전체가 MediaImage 와 역할이 같다
    - 바꿀 것: 제약: 지금 구현을 유지한다. Sharpening 의 MediaImage 에 투명도 처리를 끄는 옵션, span 렌더, 캡션이 생기면 바꾼다. 자리만 Skeleton 으로 바꾸는 중간 단계는 하지 않는다

## `apps/blog/features/og/og-theme.constant.ts`

- [x] 3행. OG 이미지 색을 hex 로 적었다(3-9행). BAND 와 SURFACE 와 글자색과 SIGNAL 은 neutral 어두운 테마의 sidebar, card, foreground, muted-foreground, signal 토큰을 옮긴 값이다
    - 바꿀 것: 제약: OG 이미지는 next/og 의 ImageResponse 로 그려 Sharpening 의 CSS 를 불러오지 않는다. 컴포넌트로 바꾸지 않고, 색만 theme-color 와 같은 공용 상수 파일로 옮겨 토큰 이름으로 부른다

## `apps/blog/features/post-detail/post-toc-collapsible.client.tsx`

- [x] 23행. 목차 접기 버튼의 높이, hover, 안쪽 focus ring 을 직접 썼다. 같은 모양인 features/log/log-info-collapsible.client.tsx:15-25 는 Button 을 쓴다
    - 바꿀 것: <CollapsibleTrigger asChild><Button type='button' variant='ghost' size='bar' className='h-9 w-full min-w-0 justify-start gap-2.5 px-3.5'>...</Button></CollapsibleTrigger>. 화살표 회전은 CollapsibleTrigger 의 클래스가 그대로 맡는다

## `apps/blog/features/site-header/site-nav.client.tsx`

- [x] 33행. 메뉴 링크를 손으로 쓴 NAV_CELL_CLASS(15-16행)로 그린다. 옆 칸인 LoginCell 과 WriteCell 은 Button 을 쓴다
    - 바꿀 것: <Button key asChild variant='ghost' size='bar-sm' className={cn(SITE_TRACK.NAV_CELL, 'border-e border-border px-0 xl:justify-start xl:px-3.5', currentState ? HEADER_CELL_STATE_CLASS.ACTIVE : HEADER_CELL_STATE_CLASS.IDLE)}><Link href aria-current>{label}</Link></Button>. NAV_CELL_CLASS(15-16행)는 지운다

## `apps/blog/features/site-header/theme-cycle-placeholder.tsx`

- [x] 17행. Loader2 와 animate-spin 으로 로딩 아이콘을 직접 만들었다
    - 바꿀 것: <Spinner aria-hidden='true' className='size-3.5 text-current opacity-40' />

## `apps/blog/features/site-header/viewer-menu.client.tsx`

- [x] 100행. 메뉴 위쪽 사용자 정보를 div 와 p, 직접 쓴 글자 클래스로 그린다(100-116행)
    - 바꿀 것: 바깥 div 만 <DropdownMenuLabel className='flex items-center gap-2.5 py-2 tracking-normal normal-case'> 로 바꾼다. Avatar, 이름, ADMIN Badge 는 그대로 두고, 이메일 p 는 'truncate leading-normal font-normal' 만 남긴다(크기와 색은 라벨이 준다)

## `apps/blog/features/site-settings/site-link-icon-select.client.tsx`

- [x] 26행. SelectContent 의 그림자를 shadow-none 으로 껐다. Sharpening 은 Select 목록에 shadow-lg 를 주고(select.js, 03-sharpening-brief.md:30), 블로그의 다른 떠 있는 메뉴에는 이런 덮어쓰기가 없다
    - 바꿀 것: className='shadow-none' 을 지워 <SelectContent> 기본값을 쓴다

## `apps/blog/features/site-settings/site-link-row-editor.client.tsx`

- [x] 86행. Sharpening Input 은 12px 이라 iPhone 에서 누르면 화면이 확대된다. 블로그의 globals.css 와 package.json 에는 @gumyo/mobile-input 이 없다(iidx-rank, keyboard-studio, trender, trip 에는 있다). 블로그의 모든 Input 과 Textarea 에 해당한다
    - 바꿀 것: 합친 전역 CSS 에서 '@gumyo/mobile-input/mobile-input.css' 를 레이어 없이 가져온다. 이 파일에서 고칠 것은 없다
- [x] 100행. 이름과 주소의 오류를 p 로 직접 그린다(100행, 124행). role='alert' 가 없다
    - 바꿀 것: <FieldError id={labelErrorId} errors={[label.fieldState.error]} />, 124행은 <FieldError id={hrefErrorId} errors={[href.fieldState.error]} />. 메시지가 없으면 null 을 돌려주므로 바깥 삼항도 지운다
- [x] 131행. 숨기기 전환을 aria-pressed 를 단 Button 으로 만들었다. 눌림 상태와 라벨이 함께 바뀌어 낭독이 겹친다
    - 바꿀 것: <Toggle variant='default' size='bar' className='w-full' aria-label={`${rowName} 숨기기`} pressed={isHidden} onPressedChange={hide.field.onChange} disabled={isRemoved}>. 아이콘(Eye, EyeOff)은 지금처럼 바꾼다

## `apps/blog/features/site-settings/site-profile-field-row.tsx`

- [x] 16행. label 을 직접 쓰고 글자 클래스를 붙였다
    - 바꿀 것: <FieldLabel htmlFor={labelFor} data-invalid={Boolean(error)} className='min-w-0 leading-normal'><span className='truncate'>{label}</span></FieldLabel>
- [x] 23행. 오류를 p 로 직접 그린다
    - 바꿀 것: <FieldError id={errorId}>{error}</FieldError>. 22행과 26행의 삼항은 지운다
- [ ] 28행. 설명을 p 로 직접 그린다
    - 바꿀 것: <FieldDescription className='flex min-w-0 flex-1 items-center px-3.5 pb-2.5 md:px-2 md:py-1.5'>{description}</FieldDescription>

## `apps/blog/lib/layout/touch-target.constant.ts`

- [x] 1행. Sharpening 의 internal/touch-target.js 에 있는 COARSE_POINTER_TOUCH_TARGET 을 글자 그대로 복사했다. markdown-link.tsx:13 과 article-condition-bar.tsx:93, 110 이 쓴다
    - 바꿀 것: 제약: @sharpening/core 의 exports 는 theme, registry, components, lib 만 열어 가져올 수 없다. 합친 앱에서는 shared 상수 하나로 두고, Sharpening 이 이 상수를 lib 로 내보내면 지운다

## `apps/blog/lib/seo/seo.constant.ts`

- [x] 5행. theme-color 를 hex(#f0f0f0, #0e0e0e)로 적었다
    - 바꿀 것: 제약: meta 태그는 CSS 변수를 못 읽는다. neutral 사이트 공용 상수 하나로 옮기고 값은 토큰 그대로 { LIGHT: 'oklch(0.955 0 0)', DARK: 'oklch(0.162 0 0)' } 로 적는다

## `apps/blog/widgets/article-list/article-filter-rail.tsx`

- [x] 54행. 카테고리 행의 클래스(20-25행)가 SidebarNavItem 의 활성·비활성 모양을 손으로 옮긴 것이다
    - 바꿀 것: <SidebarNavItem asChild isActive={isActive} aria-current={isActive ? 'true' : undefined} className='h-8 gap-2 px-3.5 [&>span]:flex [&>span]:min-w-0 [&>span]:flex-1 [&>span]:items-center [&>span]:gap-2'><Link ...>이름, CountText, ArticleLinkPending</Link></SidebarNavItem>. 20-25행의 상수는 지운다

## `apps/blog/widgets/article-list/article-ledger-row.tsx`

- [ ] 52행. 제목에 text-sm leading-snug font-semibold 를 직접 줬다. Typography h3 과 같은 값이다.
    - 바꿀 것: Typography asChild variant='h3' className={cn('flex min-w-0 items-baseline gap-2', LEDGER_CELL_CLASS.TITLE)} 로 h2 를 감싼다.
- [x] 84행. 발췌에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다.
    - 바꿀 것: Typography variant='body' className={cn('line-clamp-2 text-muted-foreground', LEDGER_CELL_CLASS.EXCERPT)} 로 바꾼다.

## `apps/blog/widgets/article-list/article-list-footer-bar.tsx`

- [x] 8행. Paginator 안쪽 li 를 [&_li:nth-child(...)] 선택자로 숨기고 너비를 덮는다(8-13). Paginator 의 버튼 개수나 순서가 바뀌면 깨진다.
    - 바꿀 것: Paginator 는 유지한다. Sharpening Paginator 에 좁은 화면용 표시 개수와 칸 너비(항목 className) 속성을 추가한 뒤 8-13 의 선택자를 지운다. 추가 전까지는 지금 코드를 제약으로 둔다.

## `apps/blog/widgets/editor/editor-post-info-section.client.tsx`

- [x] 42행. 제약. 같은 이름-값 dl 을 또 만들었다(42-53). 값에 time 요소가 들어가 LogInfoList 를 못 쓴다.
    - 바꿀 것: LoginFactList 와 합친 공통 이름-값 목록을 쓴다.

## `apps/blog/widgets/editor/editor-preview.client.tsx`

- [x] 56행. 미리보기 막대를 div 로 직접 만들었다(56-61). SectionBar, login-auth-panel.tsx:22 와 같은 구역 막대의 세 번째 사본이다.
    - 바꿀 것: 일반 글자 제목을 허용한 SectionBar 에 eyebrow='PREVIEW' title='미리보기' 를 주고 PANE_BAR_VISIBILITY 를 className 으로 넘긴다. 자리 표시용 editor-skeleton.tsx:83 도 높이를 맞춘다.

## `apps/blog/widgets/home/home-intro.tsx`

- [x] 16행. 설명 문단에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다. 14 의 text-sm leading-relaxed 는 같은 값의 variant 가 없다(doc 은 leading-6).
    - 바꿀 것: 16 은 Typography variant='body' className='text-muted-foreground' 로 바꾼다. 14 는 줄 높이가 조금 달라져도 되면 variant='doc' 으로 맞춘다.

## `apps/blog/widgets/link-row/link-row.tsx`

- [x] 58행. 제약. Sharpening Item 과 같은 클래스의 행을 직접 만들었다(58-74). Item 은 title 과 description 이 문자열이고 asChild 가 없어 행 전체 링크를 만들 수 없다.
    - 바꿀 것: LinkRow 하나로 유지한다. Sharpening Item 에 asChild(또는 href)와 ReactNode 제목·설명이 생기면 바꾼다.

## `apps/blog/widgets/log/log-board.tsx`

- [x] 29행. 제약. Sharpening LogFeed 대신 작성 폼, 목록, 끝 막대를 직접 조립했다(29-68). LogFeed 는 작성 폼에 이미지 첨부가 없고, 다음 쪽 오류와 끝 상태가 없으며, 시각이 문자열이다. 이유는 04-plan.md:826 에 있다.
    - 바꿀 것: 유지한다. LogFeed 에 이미지 첨부, 비동기 제출, 오류·끝 상태가 추가되면 바꾼다.

## `apps/blog/widgets/log/log-page-nav.tsx`

- [x] 26행. 이전/다음 쪽 이동을 nav 와 Button 으로 직접 만들었다(26-58). pagination 컴포넌트가 있다.
    - 바꿀 것: Pagination variant='flush' aria-label='로그 쪽 이동' 안에 LogFeedCount 와 위치 표시를 두고, 이전/다음만 PaginationContent > PaginationItem > PaginationLink asChild + next/link 로 바꾼다. 마지막 쪽은 PaginationLink asChild 로 <button type='button' disabled aria-label='다음 쪽 없음'> 을 감싼다.

## `apps/blog/widgets/log/log-profile-banner.tsx`

- [x] 14행. 제약. picture 와 img 를 직접 썼다(14-26). MediaImage 와 next/image 컴포넌트는 화면 폭에 따라 받지 않게 하는 source media 를 지원하지 않는다.
    - 바꿀 것: 유지한다.

## `apps/blog/widgets/log/log-profile-facts.tsx`

- [x] 9행. 모바일은 LogInfoList 를 쓰면서 md 이상은 dl 과 a 로 직접 만들었다(9-33). LogInfoList 는 세로 목록만 있어 가로 띠를 못 그린다.
    - 바꿀 것: 공통 이름-값 목록의 가로 방향으로 옮긴다. 라벨 앞 아이콘과 링크 값을 받아야 한다.

## `apps/blog/widgets/log/log-profile-identity.tsx`

- [x] 17행. 아바타, 이름, 소개를 직접 조립하고 이니셜 계산까지 다시 썼다(17-38). UserCard 가 같은 구성을 가진다. 다만 UserCard 는 아바타 크기가 size-11 로 고정이고 소개에 lang 을 줄 수 없다.
    - 바꿀 것: 제약으로 두고 유지한다. UserCard 에 아바타 크기, 안쪽 여백, 소개 노드(또는 lang) 속성이 생기면 바꾼다.
- [x] 33행. 소개 문단에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다.
    - 바꿀 것: Typography variant='body' lang={...} className='text-muted-foreground' 로 바꾼다. lang 은 그대로 전달된다.

## `apps/blog/widgets/login/login-about-panel.tsx`

- [x] 17행. 소개 문단에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다.
    - 바꿀 것: Typography variant='body' className='text-muted-foreground' 로 바꾼다.

## `apps/blog/widgets/login/login-auth-panel.tsx`

- [x] 22행. 구역 막대를 div 로 직접 만들었다(22-27). SectionBar 와 높이, 여백, 글자가 같다.
    - 바꿀 것: SectionBar 의 headingTag 에 일반 글자(span) 선택지를 더하고 eyebrow='AUTH' title='GitHub 계정' 으로 쓴다.
- [ ] 33행. 로그인 안내 문단에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다.
    - 바꿀 것: Typography variant='body' className='max-w-md text-muted-foreground' 로 바꾼다.
- [x] 39행. AlertTitle 이 h5 라 h1 바로 아래에서 제목 단계를 건너뛴다(39-42, 51). post-status-alert.tsx 45 도 같다.
    - 바꿀 것: AlertTitle 을 유지하고 aria-level={2} 를 넘긴다. p 로 바꾸지 않는다. Sharpening 에 제목 단계 속성이 생기면 실제 태그로 고친다.

## `apps/blog/widgets/login/login-fact-list.tsx`

- [x] 8행. 제약. 이름-값 목록을 dl 로 직접 만들었다(8-15). Sharpening LogInfoList 는 value 가 문자열이라 CountText 같은 노드를 못 넣는다.
    - 바꿀 것: 노드 값을 받는 공통 이름-값 목록(dl) 하나로 합친다. 문자열만 쓰는 LOGIN_FACTS 도 LogInfoList 로 나누지 않고 같은 목록을 쓴다.
- [x] 11행. eyebrow 를 sp-eyebrow CSS 클래스로 직접 줬다. 앱의 나머지는 Typography variant='eyebrow' 를 쓰고 font-mono 가 붙어 글꼴이 다르다.
    - 바꿀 것: Typography asChild variant='eyebrow' className='shrink-0 font-mono' 로 dt 를 감싼다. 이름-값 목록을 합칠 때 함께 처리한다.

## `apps/blog/widgets/login/login-recent-panel.tsx`

- [x] 17행. 글이 없을 때의 안내를 p 로 그렸다. 같은 앱의 다른 빈 목록은 Empty 를 쓴다.
    - 바꿀 것: posts.length === 0 이면 Empty title='아직 공개된 글이 없습니다' className='flex-1' 만 그리고, 아니면 LinkRowList 를 그린다.

## `apps/blog/widgets/not-found/not-found-panel.tsx`

- [x] 10행. 제약. Empty 와 같은 구성을 직접 만들었다(10-37). Empty 는 제목이 p 라 페이지 제목으로 쓸 수 없다고 docs/memory/sharpening-components.md 에 적혀 있다.
    - 바꿀 것: h1 을 유지한 공통 화면으로 만들고 제목, 설명, 버튼(주소)을 props 로 받는다.
- [ ] 23행. 설명 문단에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다.
    - 바꿀 것: Typography variant='body' className='max-w-xs text-muted-foreground sm:max-w-sm sm:text-sm' 로 바꾼다.

## `apps/blog/widgets/page-bar/page-bar-trail.tsx`

- [x] 22행. md 미만의 뒤로 가기 링크를 Link 와 클래스로 직접 그렸다(22-27). 다른 막대 링크와 달리 포커스 링 규칙이 없고 누르는 높이가 글자 높이뿐이다.
    - 바꿀 것: Button asChild variant='ghost' size='bar-sm' className='min-w-0 gap-1 px-0 text-muted-foreground hover:text-foreground md:hidden' 로 Link 를 감싼다. 글자 크기, 굵기, 아이콘 크기는 bar-sm 과 같다.

## `apps/blog/widgets/page-bar/page-bar.tsx`

- [x] 41행. 제약. 페이지 막대를 직접 만들었다(41-64). Sharpening 에 해당 컴포넌트가 없다. trender 의 features/common/page-bar.tsx:6 과 trip 의 shared/ui/page-bar.tsx:8 도 같은 역할을 따로 만들었다.
    - 바꿀 것: 공통 PageBar 하나로 합친다. trip 은 화면 위에 고정되고 높이도 달라 고정 여부와 높이를 className 으로 받는다.

## `apps/blog/widgets/post-card/post-card.tsx`

- [x] 25행. 제약. Sharpening PostCard 대신 같은 클래스로 다시 조립했다(25-82). PostCard 는 순수 a 이고 태그가 링크가 아니며 제목이 h3 로 고정이고 초안 배지가 없다. 이유는 apps/blog/docs/memory/redesign-v2/04-plan.md 의 공용 조각 표에 있다.
    - 바꿀 것: 직접 만든 카드를 하나로 유지한다. 파일 이름 검색으로는 다른 앱에 글 카드가 없으므로 자리는 사이트 폴더(src/features/blog/post)다. Sharpening PostCard 에 링크 컴포넌트, 태그 주소, titleTag, 상태 슬롯이 생기면 바꾼다.
- [x] 67행. 제목에 text-sm leading-snug font-semibold 를 직접 줬다. Typography h3 과 같은 값이다.
    - 바꿀 것: Typography asChild variant='h3' className='line-clamp-2' 로 <Title> 을 감싼다.
- [x] 68행. 발췌에 text-xs leading-relaxed 를 직접 줬다. Typography body 와 같은 값이다.
    - 바꿀 것: Typography variant='body' className='line-clamp-2 text-muted-foreground' 로 바꾼다.

## `apps/blog/widgets/post-detail/post-detail-facts.tsx`

- [x] 65행. 제약. 가로 사실 띠를 dl 로 직접 만들었다(65-85). 태그 목록과 time 이 들어가 LogInfoList 나 UserCard 의 stats 로 대신할 수 없다.
    - 바꿀 것: 공통 이름-값 목록(가로 방향, 노드 값)을 쓴다. 칸 너비(SITE_TRACK)는 항목마다 클래스로 받는다.

## `apps/blog/widgets/post-detail/post-pager.tsx`

- [x] 26행. 제약. 이전/다음 글 이동을 nav 와 Link 칸으로 직접 만들었다(26-75). pagination 과 paginator 는 쪽 번호용이고 제목, 카테고리, 날짜를 넣을 자리가 없다. 04-plan.md:167 에 Sharpening 쇼케이스의 component-doc-pager 를 조립했다고 적혀 있으나 @sharpening/core 에는 없다.
    - 바꿀 것: 유지한다. Sharpening 에 글 이동 컴포넌트가 추가되면 바꾼다.
- [x] 46행. 글 제목에 text-sm leading-snug font-semibold 를 직접 줬다. Typography h3 과 같은 값이다.
    - 바꿀 것: Typography asChild variant='h3' className='line-clamp-2 max-w-full text-pretty' 로 span 을 감싼다.

## `apps/blog/widgets/post-head/post-head-facts.tsx`

- [x] 59행. 이름-값 dl 을 또 만들었다(59-78). apps/blog 안에 PostHeadFacts 를 가져오는 파일이 없어 쓰이지 않는 코드다.
    - 바꿀 것: 새 앱으로 옮기지 않고 지운다. 필요하면 공통 이름-값 목록을 쓴다.

## `apps/blog/widgets/post-head/post-head.tsx`

- [x] 108행. 발췌에 text-sm leading-6 을 직접 줬다. Typography doc 과 같은 크기와 줄 높이다.
    - 바꿀 것: 그려지지 않는 분기이므로 108 과 isExcerptShown, excerpt 속성을 지운다. 발췌를 다시 보이려면 Typography variant='doc' className='text-muted-foreground' 를 쓴다.

## `apps/blog/widgets/section-bar/section-bar.tsx`

- [x] 35행. 제약. 구역 막대를 직접 만들었다(35-64). Sharpening 에 해당 컴포넌트가 없다. trip 의 shared/ui/section-bar.tsx:9 도 제목, 수, 오른쪽 자리를 가진 같은 역할의 막대를 따로 갖고 있다.
    - 바꿀 것: 여러 사이트가 쓰므로 공통 SectionBar 하나로 합친다. eyebrow, 수, 설명, 오른쪽 자리, 제목 태그(span 포함)를 받는다.

## `apps/blog/widgets/site-footer/site-footer.tsx`

- [x] 65행. 외부 링크 행을 a 로 직접 그렸다(65-80). LinkRow 와 같은 역할의 중복이다. Sharpening LinkGroup 은 호스트를 함께 보일 자리가 없다.
    - 바꿀 것: LinkRow 에 링크 자체의 클래스를 받는 속성(예: linkClassName)을 더한 뒤 isExternal, leading 아이콘, trailing 호스트 + ArrowUpRight 로 바꾼다. owner-card.tsx:32-45 가 이미 같은 조합이다.

## `apps/blog/widgets/site-header/site-header.tsx`

- [x] 19행. 브랜드 링크에 막대 버튼 모양(h-full, hover:bg-muted/60, 안쪽 포커스 링)을 직접 썼다(19-27). Button ghost + bar 와 같은 값이다.
    - 바꿀 것: Button asChild variant='ghost' size='bar' className='justify-start border-e border-border px-3.5 font-mono font-semibold tracking-tight' + SITE_TRACK.RAIL 로 Link 를 감싼다.

## `apps/blog/widgets/site-settings/site-link-section-editor.client.tsx`

- [ ] 54행. 구역 오류를 p role='alert' text-destructive 로 직접 그렸다(54-60).
    - 바꿀 것: FieldError data-section-error tabIndex={-1} className='border-b border-border bg-card px-3.5 py-2 leading-normal outline-none' 로 바꾼다.
- [ ] 78행. 링크가 없을 때의 안내를 p 로 그렸다(78-80).
    - 바꿀 것: Empty title='링크가 없습니다' description='추가를 눌러 새 링크를 만드세요.' className='min-h-0 border-b border-border p-3.5' 로 바꾼다.

## `apps/blog/widgets/site-settings/site-settings-form.client.tsx`

- [x] 180행. Marker 안쪽 구조를 [&>span:last-child] 선택자로 덮어 좁은 화면에서 글자를 숨긴다. Marker 의 자식 순서가 바뀌면 깨진다.
    - 바꿀 것: Sharpening Marker 에 라벨 클래스(또는 라벨 숨김) 속성을 추가한 뒤 선택자를 지운다. 그 전까지는 제약으로 둔다.

## `apps/blog/widgets/state/route-error-panel.tsx`

- [x] 36행. 제약. AlertTitle 대신 같은 클래스를 베낀 제목 태그를 썼다(36-41). AlertTitle 은 h5 로 고정이라 페이지 제목이 될 수 없다.
    - 바꿀 것: 실제 제목 태그가 필요하므로 유지한다. Sharpening AlertTitle 에 asChild 나 제목 단계 속성이 생기면 바꾼다.
