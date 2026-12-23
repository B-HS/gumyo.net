# shadcn 앱을 Sharpening 으로 바꿀 때 주의할 점

## 대상 파일

- 앱의 `globals.css`, 레이아웃, 대화상자와 입력창을 쓰는 컴포넌트
- `packages/mobile-input`

## 리포트

keyboard-studio, trender, scan-cropper, iidx-rank 를 바꾸면서 타입 검사와 빌드로는 드러나지 않은 차이를 모았다. 모두 화면을 띄워 보고 찾았다.

## 상세

- `shadcn/tailwind.css` 를 빼면 `data-active:` · `data-open:` · `data-vertical:` 변형과 `no-scrollbar` 도 사라진다. Tailwind 기본 해석은 속성이 있기만 하면 맞으므로 `data-active="false"` 도 활성으로 보인다. `data-[active=true]:` 처럼 값까지 쓴다.
- `DialogContent` 와 `PopoverContent` 는 안쪽 여백이 없다. `DialogHeader` · `DialogFooter` 밖의 본문은 `p-4` 로 감싸고, 길어질 수 있으면 `min-h-0 overflow-y-auto` 를 함께 준다.
- `Input` · `Textarea` 는 12px 이라 iPhone 에서 누르면 화면이 확대된다. `@gumyo/mobile-input/mobile-input.css` 를 가져와 모바일에서 16px 로 둔다.
- 사이드바를 모바일에서 `Sheet` 로 그리면 provider 바깥에 붙는다. `--sidebar-width-icon` 같은 변수는 `:root` 에 둔다.
- `Card` 와 `CardHeader` 에 테두리가 있다. `gap-px` 와 배경색으로 선을 만든 격자 안에서는 `border-0` · `border-b-0` 을 준다.
- `Toggle` 의 기본 모양은 테두리가 있는 `outline` 이다. 도구 모음에서는 `variant='default'` 를 쓴다.
- `Empty` 는 제목 · 설명 · 버튼을 속성으로 받고 제목이 `p` 다. 페이지 제목이면 `h1` 을 직접 쓴다.
- `Sheet` · `Dialog` 의 닫기 버튼과 `Sidebar` 의 이름은 한국어로 고정돼 있다. 여러 언어를 쓰는 앱에서는 `hasCloseButton={false}` 로 끄고 직접 두거나 Sharpening 쪽에 속성을 추가해야 한다.
