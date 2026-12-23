# 2026-12-01 색보정 5탭·에디터 헤더 정리

## 범위

- Advanced settings에 Light/Color/Detail/Effects/Output 5탭과 18개 색보정 슬라이더 추가.
- 색보정을 미리보기·저장 Blob에만 적용하는 비파괴 파이프라인.
- 에디터의 CORNERS 타이틀/설명 제거, Reset/Scan을 파일 메타 행의 MODE 탭 오른쪽으로 이동.
- SCAN RESULT 헤더를 파일 메타 행과 같은 44px로 맞춤.

## 결과

### 색보정

- Light: Exposure, Contrast, Highlights, Shadows, Whites, Blacks, Brightness, Gamma.
- Color: Temperature, Tint, Vibrance, Saturation, Hue.
- Detail: Sharpen, Clarity.
- Effects: Vignette, Grain, Fade.
- Output: Custom width, Rotation, Flip, File name.
- 각 탭 Reset tab, 하단 Reset all. 탭 전환으로 Advanced 패널의 세로 길이를 줄였다.
- 톤은 256×256 LUT, WB/exposure는 채널 배율, saturation/vibrance/hue는 픽셀 루프, detail은 3×3 unsharp mask, effects는 vignette/grain/fade로 처리한다.
- `exportKey`에 adjustments JSON을 넣어 미리보기·예상 용량·다운로드 Blob이 같은 설정을 쓴다.

### 헤더·파일 메타

- CORNERS 타이틀 블록을 제거하고 `sr-only` h1만 남겼다.
- 파일 메타 행에 파일명·크기·MODE 탭·Reset·Scan을 한 줄로 모았다. 모바일에서는 Reset이 아이콘만 되고 자연스럽게 줄바꿈된다.
- SCAN RESULT 헤더와 파일 메타 행은 `lg:h-11` 44px로 일치한다. 저장 레일 미리보기가 캔버스와 같은 y에서 시작한다.

## 검증

- `bun test` 42 pass (기존 35 + color adjustments 7).
- `test-adjustments.ts`: 5탭, Exposure -2로 미리보기 어두워짐(183,181,179 → 46,45,45), Temperature +100으로 R-B 증가, Reset all 원복, Output 컨트롤, 모바일 overflow 없음, 오류 0건.
- `test-refinements.ts`: 파일 메타 행 44px, SCAN RESULT 헤더 44px, Reset/Scan 파일 메타 행, sr-only 타이틀, 품질 슬라이더 role 확인.
- flagship·share·formats·PWA guide·PWA/SEO 회귀 통과.
- `bun run build` 성공, PWA 자산 34개.
- 라이브 `https://photo.hyns.dev`에서 adjustments·refinements(44/44)·flagship(HEIC/저장)·PWA/SEO E2E를 통과했다.

## 관련 문서

- `docs/memory/color-adjustments.md`
- `docs/memory/edge-design.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- `dev`에 색보정·헤더 정리 커밋 `d5efe04`을 만들고 `prod`로 fast-forward한 뒤 push했다.
- `photo.hyns.dev`에 배포(`dpl_7tE8j5BXVma12SuEzYkiN14c3MEp`)했고, 라이브 adjustments·refinements·flagship·PWA/SEO E2E를 통과했다.
