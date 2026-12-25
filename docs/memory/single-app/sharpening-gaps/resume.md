# resume 의 Sharpening 미적용 목록

기준일: 2026-12-25. 항목 41개. 모든 파일을 읽어 찾고, 설치된 `@sharpening/core` 의 코드와 대조해 확인했다. 줄 번호는 `apps/` 의 원본 기준이다. 새 파일의 이름은 [구조 문서](../structure.md)의 이름표를 따른다. "바꿀 것" 이 [공통화 문서](../shared) 와 다르면 그 문서를 따른다. "적용하지 않음" 이 붙은 항목은 적용하지 않기로 한 것이다.

## `apps/resume/app/[lang]/layout.tsx`

- [x] 87행. Noto Sans KR 을 globals.css 6~9행의 --font-sans 로 연결한다. Sharpening 테마의 font-sans 와 reset 은 --sp-font-sans 를 보므로 병합하면 이 연결이 끊기고 글꼴이 바뀌어 인쇄 배치가 달라진다.
    - 바꿀 것: resume 의 html 에서만 --sp-font-sans 를 var(--font-noto-sans-kr) 로 시작하는 목록으로 덮는다. 사이트 전용 클래스 안에 두어 다른 사이트에 번지지 않게 한다. trip 의 .trip-print-surface(apps/trip/app/globals.css)가 같은 방법을 쓴다.
- [x] 88행. 흰 배경과 16px 기본 글자가 resume 전용 globals.css 에 기대고 있다. globals.css 14행이 bg-background 를 --sp-card 로 바꿔 놓았다. 병합해 @sharpening/core/theme 와 reset 을 쓰면 바탕이 회색(--sp-background)이 되고 body 글자가 12px 가 된다.
    - 바꿀 것: 81행 html 에 bg-card, 88행 body 에 bg-card text-base 를 준다. 토큰을 다시 연결하는 globals.css 의 @theme 블록은 지운다.
- [x] 90행. 직접 만든 스크롤 막대를 쓴다.
    - 바꿀 것: @sharpening/core/components/virtual-scroll 의 <VirtualScroll mode='window' orientation='vertical' /> 로 바꾸고, 81행 html 의 className 에 scroll-pt-0 을 더한다.
- [x] 92행. sonner 의 Toaster 를 직접 쓰고 richColors 로 sonner 기본 색을 칠한다(가져오기는 7행).
    - 바꿀 것: @sharpening/core/components/toast 의 <Toaster position='top-center' /> 로 바꾸고 7행의 sonner import 와 richColors 를 지운다. web-resume.query.ts 의 toast() 는 sonner 그대로 쓴다.

## `apps/resume/app/[lang]/opengraph-image.tsx`

- [x] 16행. 공유 이미지의 색을 hex 로 직접 적었다(16, 17, 25, 28, 29, 31행). 회색이 #525252, #404040, #737373 세 가지라 토큰과 맞지 않는다.
    - 바꿀 것: 제약: ImageResponse 는 전역 CSS 를 읽지 않아 토큰을 변수로 쓸 수 없다. neutral light 토큰을 옮긴 상수를 공용 shared 에 두고 쓴다. 배경 #ffffff(card), 제목 #0a0a0a(foreground), 나머지 #5d5d5d(muted-foreground). blog 의 features/og/og-theme.constant.ts 가 같은 방식이다.

## `apps/resume/app/globals.css`

- [x] 2행. tokens.css 만 가져오고 Tailwind 매핑을 직접 적었다. signal, warning, success, info, 글꼴, 간격, 3xs 와 2xs 글자, ease 토큰이 빠져 Sharpening 컴포넌트를 쓸 수 없다
    - 바꿀 것: @import '@sharpening/core/theme'. 이 파일이 tokens.css 를 가져오고 @source 로 컴포넌트 클래스도 등록한다
- [x] 4행. dark 변형을 따로 정의했다. .dark 와 테마 속성이 없는 경우를 다루지 않는다
    - 바꿀 것: 지운다. core/theme 6행의 @custom-variant dark 를 쓴다. resume 은 data-theme='light' 로 고정돼 보이는 차이는 없다
- [x] 7행. --font-sans 를 :root 에서 덮어쓴다. core/theme 를 쓰면 효과가 없다
    - 바꿀 것: :root { --sp-font-sans: var(--font-noto-sans-kr), ... }. blog 가 --sp-font-mono 를 덮어쓰는 방식과 같다(apps/blog/app/globals.css 8~10행). Noto Sans KR 은 배치 유지를 위해 남긴다
- [x] 13행. --breakpoint-xs: 435px. resume 코드에 xs: 를 쓰는 곳이 없다
    - 바꿀 것: 지운다. core/theme 의 xs(23.75rem)를 쓴다
- [x] 14행. --color-background 를 --sp-card 로 바꿔 bg-background 의 뜻이 다른 사이트와 다르다
    - 바꿀 것: 재정의를 지우고 사이트 root layout 의 html 과 body 에 bg-card 를 준다. 이력서 종이의 흰 배경은 유지된다
- [x] 15행. 15~32행의 색 매핑 18줄이 core/theme 12~36행과 같은 내용이다
    - 바꿀 것: 18줄을 모두 지운다
- [x] 34행. --radius-xs 를 control(2px)로 두었다. core/theme 는 thumb(1px)다
    - 바꿀 것: 재정의를 지우고 rounded-xs 를 쓰는 네 곳을 rounded-sm 으로 바꾼다: features/common/section-badge.tsx 14행, features/edit/edit-icon-button.tsx 21행, features/edit/editable-text.tsx 24행, features/theme/virtual-scroll.tsx 66행
- [x] 35행. 35~38행의 radius 매핑. sm 과 md 는 core/theme 와 같고 lg 와 xl 은 structure(0px)와 다르다. resume 에 rounded-lg 와 rounded-xl 을 쓰는 곳은 없다
    - 바꿀 것: 네 줄을 모두 지운다
- [x] 40행. --shadow-xs 매핑이 core/theme 70행과 같다. 쓰는 곳은 shared/ui/button.tsx 16행의 outline 변형뿐이다
    - 바꿀 것: 지운다
- [x] 43행. * 에 테두리 색과 outline 을 주는 base 규칙이 core/theme 115~118행과 같다
    - 바꿀 것: 지운다
- [x] 49행. html, body 의 색, 글꼴, 스크롤바 숨김, 부드러운 스크롤을 레이어 밖에서 정한다. reset 을 가져오지 않아 스크롤 막대 숨김과 움직임 규칙은 사이트 CSS 에 남겼다.
    - 바꿀 것: 지운다. 색과 글꼴은 core/theme 119~122행, 스크롤은 @sharpening/css/reset 9~17행이 맡는다. reset 을 가져올 때는 html 에 break-normal, body 에 text-base 를 줘 지금 배치를 유지한다
- [x] 56행. .list-inside::marker 의 margin-right. ::marker 는 margin 을 받지 않고 resume 에 list-inside 를 쓰는 곳도 없다
    - 바꿀 것: 지운다
- [x] 60행. 모든 요소의 웹킷 스크롤바를 숨긴다. reset 을 가져오지 않아 스크롤 막대 숨김과 움직임 규칙은 사이트 CSS 에 남겼다.
    - 바꿀 것: 지운다. reset.css 51~54행이 html 과 body 만 숨긴다
- [x] 64행. 모션 줄이기 규칙이 reset.css 111~120행과 같다. reset 을 가져오지 않아 스크롤 막대 숨김과 움직임 규칙은 사이트 CSS 에 남겼다.
    - 바꿀 것: reset 을 가져오고 지운다
- [x] 75행. 435px 이하에서 html 글자를 14px 로 줄인다. Sharpening 에 대응하는 규칙이 없다
    - 바꿀 것: 제약: 배치 유지 결정 때문에 resume CSS 에만 남긴다. 공통 CSS 로 올리지 않는다

## `apps/resume/components.json`

- [x] 3행. shadcn new-york 설정이 남아 있다. 이 설정으로 만든 shared/ui/button.tsx 와 shared/ui/separator.tsx 가 Sharpening 과 겹친다
    - 바꿀 것: 파일을 지운다. Separator 는 @sharpening/core/components/separator 로 바꾼다(가로선 클래스가 같다). Button 은 @sharpening/core/components/button 의 variant='secondary' size='icon-lg'(36px)로 바꾼다. 쓰는 곳은 go-to-top.tsx 와 resume-edit-controls.tsx 뿐이고 이력서 본문이 아니다

## `apps/resume/features/common/section-badge.tsx`

- [x] 10행. 기술 이름 글자색이 text-primary/50 이다. 흰 바탕 대비가 계산상 약 3.4:1 로 12px 글자 기준 4.5:1 에 못 미친다. 투명도로 만든 색이라 보조 글자 토큰도 아니다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: text-muted-foreground 로 바꾼다. 크기가 그대로라 배치는 바뀌지 않고 인쇄 색만 진해진다.
- [x] 12행. 배지를 span 과 테두리 클래스로 직접 만들었다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: 제약: Badge 로 바꾸지 않고 span 을 유지한다. 14행의 border-secondary 는 border-border 로, rounded-xs 는 rounded-[var(--sp-radius-control)] 로 바꾸고 hover:bg-accent 는 지운다.

## `apps/resume/features/common/section-header.tsx`

- [x] 13행. 제목에 font-extrabold(800)를 쓴다. Sharpening 의 굵기 토큰은 600 까지다. introduce.tsx 39행의 h1 과 section.tsx 35행의 font-bold 도 같다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: 제약: 크기는 유지하고 굵기만 font-semibold 로 바꾼다. 대상은 section-header.tsx 13행, introduce.tsx 39행, section.tsx 35행이다. Typography 는 쓰지 않는다.

## `apps/resume/features/edit/edit-icon-button.tsx`

- [x] 15행. HTML button 에 점선 테두리와 색을 직접 준다. 터치 영역이 20px 다. 배치 때문에 크기는 20px 를 유지한다.
    - 바꿀 것: @sharpening/core/components/button 의 size='icon-xs' 를 쓰고 추가는 variant='outline', 삭제는 variant='destructive' 로 한다. className 에 pointer-coarse:after:size-6 을 더해 터치 영역을 버튼 크기로 줄인다. type, aria-label, title 은 유지한다.

## `apps/resume/features/edit/editable-text.tsx`

- [x] 19행. 글자 안에서 바로 고치는 contentEditable span 을 직접 만들었다. 24행의 외곽선은 primary/25, primary/60 이라 테두리와 초점 토큰이 아니고, 접근성 이름과 역할도 없다. 역할과 이름만 더했다. 외곽선 색은 유지한다.
    - 바꿀 것: 제약: Sharpening 의 Input 은 높이 32px 에 폭 전체를 쓰고 Editor 는 마크다운용이라 대신할 컴포넌트가 없다. span 을 유지하고 outline-border, focus:outline-ring, focus:bg-muted, rounded-[var(--sp-radius-control)] 로 바꾼다. role='textbox' 와 aria-label 을 받게 한다.

## `apps/resume/features/resume/additional-experience.tsx`

- [x] 31행. 보조 글자를 text-foreground/75 로 만든다. Sharpening 은 명도를 foreground 와 muted-foreground 두 토큰으로 나눈다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: text-muted-foreground 로 바꾼다.

## `apps/resume/features/resume/header-list.tsx`

- [x] 21행. 토큰이 아닌 text-blue-950 을 링크 색으로 쓴다(29행도 같다). 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: 29행은 text-blue-950 을 text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground 로 바꾼다. 21행(편집 상태)은 text-foreground 로 바꾼다.

## `apps/resume/features/resume/introduce.tsx`

- [x] 100행. w-full1 은 Tailwind 에 없는 클래스라 적용되지 않는다. section.tsx 의 text-md 와 같은 종류의 오류다.
    - 바꿀 것: 클래스를 지운다. w-full 로 고치면 지금 가로로 이어지는 소개 줄이 한 줄씩 나뉘어 배치가 바뀐다.

## `apps/resume/features/resume/section.tsx`

- [x] 35행. text-md 는 Tailwind 에 없는 글자 크기라 적용되지 않는다. 크기만 바꿨다. 굵기는 유지한다.
    - 바꿀 것: text-md 를 text-base 로 바꾼다. 굵기는 font-semibold 로 바꾼다.
- [x] 44행. 직무 줄(h4)의 색이 text-foreground/75 다. 보조 글자 토큰이 아니다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: text-muted-foreground 로 바꾼다. text-sm font-medium 은 유지한다.
- [x] 85행. 프로젝트 링크에 토큰이 아닌 text-blue-950 을 쓴다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: header-list.tsx 29행과 같은 클래스를 쓴다: text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground. inline-flex items-center 는 유지한다.

## `apps/resume/features/resume/skill-list.tsx`

- [x] 12행. 기술 목록의 색이 text-foreground/75 다. 보조 글자 토큰이 아니다. 적용하지 않음: 본문의 배치와 색, 굵기를 유지하기로 했다.
    - 바꿀 것: text-muted-foreground 로 바꾼다.

## `apps/resume/features/theme/virtual-scroll.tsx`

- [x] 64행. 스크롤 막대를 직접 구현했다. z-60 은 Sharpening 의 --sp-z-scroll-indicator(40)보다 높다.
    - 바꿀 것: 파일을 지우고 Sharpening VirtualScroll 을 쓴다. resume 이 쓰는 전역 CSS 가 @sharpening/core/theme 와 @sharpening/css/components 를 모두 가져와야 한다.

## `apps/resume/package.json`

- [x] 25행. sonner 의 Toaster 를 richColors 로 직접 쓴다(app/[lang]/layout.tsx 7, 92행). 다른 앱은 Sharpening Toaster 를 쓴다
    - 바꿀 것: @sharpening/core/components/toast 의 Toaster 에 position='top-center' 를 준다. sonner 는 peer 라서 의존성은 남긴다

## `apps/resume/shared/lib/utils.ts`

- [x] 4행. cn 을 앱에 따로 둔다. @sharpening/core/lib/cn 과 구현이 같고, 같은 복사본이 calendar, iidx-rank, storage, trender 등 여러 앱에도 있다.
    - 바꿀 것: 파일을 지우고 @sharpening/core/lib/cn 의 cn 을 쓴다. blog 가 이미 이렇게 쓴다. button 과 separator 를 지운 뒤 남는 사용처는 header-list.tsx, editable-text.tsx, edit-icon-button.tsx, go-to-top.tsx 다.

## `apps/resume/shared/ui/button.tsx`

- [x] 7행. shadcn 버튼을 앱에 따로 둔다. 14행의 text-white 는 토큰이 아니고 3px 초점 고리도 Sharpening 과 다르다.
    - 바꿀 것: @sharpening/core/components/button 의 Button 을 쓰고 파일을 지운다. 지금의 size-9 는 size='icon-lg' 다.

## `apps/resume/shared/ui/separator.tsx`

- [x] 8행. shadcn 구분선을 따로 둔다. function 선언과 끝줄 export 도 컨벤션과 다르다.
    - 바꿀 것: @sharpening/core/components/separator 의 Separator. 파일을 지우고 section-header.tsx 3행의 import 만 바꾼다.

## `apps/resume/widgets/layout/go-to-top.tsx`

- [x] 27행. 언어 전환 묶음을 div 와 Link 로 직접 만들었다. 크기와 자리는 ui-spec.md 의 32px, 16px 를 따랐다.
    - 바꿀 것: @sharpening/core/components/button-group 의 <ButtonGroup orientation='vertical' aria-label={언어 선택} className='bg-popover'> 안에 <Button asChild variant='outline' size='xs'> 로 Link 를 넣는다. 현재 언어에는 aria-current='page' 와 bg-muted font-semibold 를 준다. 링크의 aria-label 은 유지한다.
- [x] 41행. 맨 위로 버튼을 직접 만들었다. 숨길 때 opacity 만 바꿔 키보드 초점이 남는다. 크기와 자리는 ui-spec.md 의 32px, 16px 를 따랐다.
    - 바꿀 것: 26행의 고정 묶음을 유지하고 z-40 print:hidden 을 준다. 그 안에 @sharpening/core/components/go-to-top 의 <GoToTop className='static' threshold={0} ariaLabel={언어별 문구} /> 를 넣는다.

## `apps/resume/widgets/resume-edit-controls.tsx`

- [x] 20행. 앱 자체 Button 세 개(20, 29, 40행)에 size-9 와 테두리를 직접 준다. 크기와 자리는 ui-spec.md 의 32px, 16px 를 따랐다.
    - 바꿀 것: @sharpening/core/components/button 의 size='icon-lg' 로 바꾼다. 저장은 variant='default', 취소와 편집은 variant='outline' 에 className='bg-popover hover:bg-muted' 를 준다. 17행의 고정 묶음에는 z-40 print:hidden 을 준다.
