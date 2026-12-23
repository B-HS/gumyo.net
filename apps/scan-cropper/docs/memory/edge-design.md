# 엣지 디자인과 확대경

## 대상 파일

- `src/app/globals.css`
- `src/shared/ui/segmented-control.tsx`
- `src/shared/ui/confirm-dialog.tsx`
- `src/widgets/document-scanner/document-scanner.tsx`
- `src/features/photo-dropzone/photo-dropzone.tsx`
- `src/features/save-panel/save-panel.tsx`
- `src/features/corner-editor/corner-editor.tsx`

## 리포트

요청은 border와 shadow를 최소화하고, radius를 최대 2px로 제한하며, padding과 margin을 거의 쓰지 않으면서도 공간감 있는 edge design을 만드는 것이었다. 동시에 헤더 이름을 `Photo Scanner & Cropper`로 바꾸고, 확대경으로 정확한 크롭 지점을 보여야 했다.

카드 대신 전체 폭의 작업 영역과 1px 구분선, 타이포그래피와 큰 여백으로 공간을 만들었다. 색은 warm paper, ink, vermilion 한 가지 accent로 제한했다.

## 상세

### 토큰

- 토큰은 Sharpening(`@sharpening/core/theme`)의 warm 팔레트를 쓴다. `html` 에 `data-palette='warm'`, `data-theme='light'`, `data-radius='micro'` 를 지정한다. 이 앱은 밝은 테마만 쓴다.
- 강조색은 `signal` 이다. 크롭 라인, 워드마크의 앰퍼샌드, 활성 상태, 확대경 테두리, 슬라이더 thumb 에 쓴다. 캔버스에 그리는 크롭 라인과 확대경은 CSS 변수를 읽지 않아 `corner-editor.tsx` 의 `HANDLE_ACCENT`(`#e4572e`)에 비슷한 색을 따로 둔다.
- 버튼, 토스트, 확인 창, 묶음 선택은 `@sharpening/core` 컴포넌트를 쓴다. 컨트롤 모서리는 2px, 구조 모서리는 0px 이다.
- 그림자는 확인 창처럼 떠 있는 면에만 쓴다.
- 슬라이더 thumb는 10×14px, 1px radius의 사각형이다.

### 레이아웃

- 헤더는 48px, 하단 1px 선, 종이 배경 95% + blur.
- 히어로는 화면 폭 전체에서 `border-x`를 가진 2열 그리드다. 왼쪽 상단은 큰 제목·설명을 `p-4 sm:p-6`으로 두고, 하단의 01/02/03 특징은 섹션 폭 전체를 차지하는 선 그리드다. 오른쪽 드롭 패널도 같은 24px 패딩을 쓴다.
- 에디터는 화면 폭 전체 그리드다. 왼쪽은 파일 정보·모드·캔버스·힌트, 오른쪽은 360px 저장 레일이다.
- 저장 레일은 1px 왼쪽 선으로 구분하고 바깥 카드/그림자 없이 섹션을 1px 선으로 나눈다.
- 데스크톱에서 저장 레일은 sticky이며 뷰포트 높이 안에서 내부 스크롤한다.
- 버튼·세그먼트·입력은 h-7~h-9, px-2~4의 작은 패딩을 쓴다. 여백은 카드 padding 대신 그리드와 큰 타이포그래피로 만든다.

### 타이포그래피와 브랜드

- `Photo Scanner & Cropper`를 11px(`text-2xs`), 0.16em tracking(`--sp-tracking-eyebrow`)의 uppercase 워드마크로 표시한다. 앰퍼샌드만 accent 색이다.
- 태그라인은 `Scan / Crop`을 사용한다.
- 히어로 제목은 화면 폭에 따라 2rem부터 3.8rem까지 커지며, CJK orphan을 막기 위해 최대 폭을 20ch로 잡는다.
- 모노스페이스는 파일명·픽셀·용량 같은 수치에 사용한다.

### 확대경

- 드래그 중인 코너 옆에 3배 확대 loupe를 그린다.
- loupe는 현재 캔버스 폭의 34%를 88–144px로 클램프한 정사각형이다. 코너 근처에서는 반대쪽으로 뒤집고 캔버스 밖으로 나가지 않게 clamp한다.
- 소스 이미지는 축소 전 원본 캔버스에서 샘플링해 화면 배율보다 자세한 픽셀을 보여 준다.
- 중앙에 십자선과 2×2 accent 점, 좌상단에 `×3` 라벨을 그린다.
- 코너 핸들은 채운 원 대신 14–16px의 빈 사각 링으로 바꿔 정확한 지점을 가리지 않게 했다.
- 포인터 캡처로 캔버스 밖으로 드래그해도 loupe와 좌표 갱신이 유지된다.

### 남은 위험

- 작은 accent 텍스트는 대비가 낮을 수 있어 상태 문구는 가능한 한 전경색을 함께 사용한다.
- 실제 모바일 터치에서 loupe 크기와 위치는 추가 QA가 필요하다.

### 후속 정리

- 에디터의 `CORNERS / Align the four corners / Place a handle...` 문구는 제거했다. 화면에는 보이지 않는 `sr-only` h1만 남겨 접근성과 문서 구조를 유지한다.
- Reset/Scan은 파일 메타 행의 MODE 탭 오른쪽으로 옮겼다. 파일명·크기·모드·Reset·Scan이 한 줄에 모여 상단 공간을 줄인다. 모바일에서는 Reset이 아이콘만 되고 행이 자연스럽게 줄바꿈된다.
- SCAN RESULT 헤더는 파일 메타 행과 같은 `lg:h-11`(44px)을 쓴다. 에디터 top bar는 제거했고, 저장 레일의 미리보기가 캔버스와 같은 y에서 시작한다.
- 와이드 화면 flush는 header에만 `wide-flush-left`/`wide-flush-right`로 적용한다. 히어로·에디터 파일 메타·힌트는 프레임 안쪽 패딩을 유지한다.
- 히어로의 01/02/03 feature는 섹션 패딩 없이 폭 전체의 상단 1px 선과 세로 구분선으로 나눈다. 각 셀 텍스트는 왼쪽 제목과 같은 24px에 정렬하고 카드 배경/그림자는 쓰지 않는다. 드롭존의 포맷·용량 안내는 CTA 아래에 둔다.
- 사이트 footer는 제거했다. 로컬 처리 문구는 저장 패널과 SEO 콘텐츠에 남기고, 로케일 대체 링크는 head hreflang과 sitemap이 담당한다.
- 워드마크는 홈 링크다. 사진이 로드된 상태에서 누르면 Sharpening `AlertDialog` 로 만든 `ConfirmDialog`가 뜬다. 확인 시 진행 중 로드·스캔을 무효화하고 홈으로 돌아간다.
- 헤더 우측에는 GitHub 저장소 아이콘 링크를 두고 새 탭으로 연다(`target='_blank'`, `rel='noopener noreferrer'`). lucide에 brand 아이콘이 없어(1.95 확인) inline SVG를 쓴다.
- Advanced settings는 Light/Color/Curves/Mixer/Selective/Detail/Effects/Output 8탭으로 나눈다. Light 8개, Color 5개, Detail 2개, Effects 3개 슬라이더와 Curves 채널 에디터, Mixer 8색 범위 × 3슬라이더, Selective 9범위 × 4슬라이더, Output 컨트롤을 둔다. 각 탭에 Reset tab, 하단에 Reset all을 두고 탭 전환으로 세로 스크롤을 줄인다.
- 색보정은 스캔 결과를 바꾸지 않고 미리보기·저장 Blob에만 적용한다. 톤은 LUT로 처리하고, Output 탭은 기존 회전·반전·파일명을 모은다.
