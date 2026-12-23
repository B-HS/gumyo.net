# shadcn 앱을 Sharpening 으로 바꿀 때 주의할 점

## 대상 파일

- 앱의 `globals.css`, 레이아웃, 대화상자와 입력창을 쓰는 컴포넌트
- `packages/mobile-input`

## 리포트

keyboard-studio, trender, scan-cropper, iidx-rank, trip 을 바꾸면서 타입 검사와 빌드로는 드러나지 않은 차이를 모았다. 모두 화면을 띄워 보고 찾았다.

## 상세

- `shadcn/tailwind.css` 를 빼면 `data-active:` · `data-open:` · `data-vertical:` 변형과 `no-scrollbar` 도 사라진다. Tailwind 기본 해석은 속성이 있기만 하면 맞으므로 `data-active="false"` 도 활성으로 보인다. `data-[active=true]:` 처럼 값까지 쓴다.
- `DialogContent` 와 `PopoverContent` 는 안쪽 여백이 없다. `DialogHeader` · `DialogFooter` 밖의 본문은 `p-4` 로 감싸고, 길어질 수 있으면 `min-h-0 overflow-y-auto` 를 함께 준다.
- `Input` · `Textarea` 는 12px 이라 iPhone 에서 누르면 화면이 확대된다. `@gumyo/mobile-input/mobile-input.css` 를 가져와 모바일에서 16px 로 둔다.
- 사이드바를 모바일에서 `Sheet` 로 그리면 provider 바깥에 붙는다. `--sidebar-width-icon` 같은 변수는 `:root` 에 둔다.
- `Card` 와 `CardHeader` 에 테두리가 있다. `gap-px` 와 배경색으로 선을 만든 격자 안에서는 `border-0` · `border-b-0` 을 준다.
- `Toggle` 의 기본 모양은 테두리가 있는 `outline` 이다. 도구 모음에서는 `variant='default'` 를 쓴다.
- `Empty` 는 제목 · 설명 · 버튼을 속성으로 받고 제목이 `p` 다. 페이지 제목이면 `h1` 을 직접 쓴다.
- `Sheet` · `Dialog` 의 닫기 버튼과 `Sidebar` 의 이름은 한국어로 고정돼 있다. 여러 언어를 쓰는 앱에서는 `hasCloseButton={false}` 로 끄고 직접 두거나 Sharpening 쪽에 속성을 추가해야 한다.
- `--sp-border` 는 어두운 테마에서 반투명이다. `gap-px` 격자를 겹쳐 쓰면 겹친 선이 진해진다. trip 은 배경에 섞은 불투명 색 `--seam` 을 따로 둔다.
- `gap-px` 격자에서 칸이 모자라면 바탕색이 그대로 보인다. 줄은 채움 칸으로 막고, 개수가 바뀌는 격자는 바탕을 카드 색으로 두고 칸의 그림자로 선을 그린다.
- `@sharpening/css/reset` 은 OS 의 모션 줄이기 설정에서 전환을 모두 끈다. 모션을 앱 설정으로 다루는 앱에서는 가져오지 않는다.
- `Badge` 는 `flex` 세로 묶음 안에서 가로로 늘어난다. `w-fit` 을 준다.
- `Button` 은 안의 아이콘에 `display: block` 을 준다. 아이콘을 숨기려면 `hidden!` 처럼 우선순위를 올린다.
- `DropdownMenuLabel` 은 영문을 대문자로 바꾼다. 이메일이나 사용자 이름을 넣을 때는 `normal-case` 를 준다.
- `Combobox` 와 `Calendar` 의 문구와 요일은 한국어로 고정돼 있다. trip 은 base-ui 와 react-day-picker 로 직접 만들었다.
- `FieldError` 의 `errors` 는 메시지를 번역하지 않고 그대로 그린다. 오류를 번역 키로 넘기는 앱은 번역한 문장을 자식으로 넘긴다.
- `Button` 의 아이콘 크기는 44px 터치 영역을 `left-1/2` 와 `-translate-1/2` 로 가운데에 둔다. `after:-inset-x-1` 처럼 위치를 덮으면 치우친다. 너비는 `pointer-coarse:after:w-8` 로 줄인다.
- `ToggleGroup` 은 `overflow-hidden` 이라 항목 밖으로 넓힌 터치 영역이 잘린다. 터치 기기에서만 `overflow-visible` 로 둔다.
- 이전 전역 CSS 의 스크롤바 숨김, 모션, 글자 크기 규칙은 Sharpening 에 없다. 지우기 전에 줄마다 옮길 것이 있는지 확인한다.
- 바꾼 뒤에는 이전 `shared/ui` 파일을 하나씩 열어 앱이 덧붙인 동작(번역, 라벨, 터치 영역)을 찾는다. 타입 검사와 빌드로는 빠진 것이 드러나지 않는다.
