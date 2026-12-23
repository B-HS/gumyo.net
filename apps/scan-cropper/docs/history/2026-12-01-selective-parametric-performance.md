# 2026-12-01 Selective Color·Parametric·성능

## 범위

- Selective Color 탭과 Curves의 Parametric 모드를 추가해 8탭으로 늘렸다.
- Mixer의 HSL 왕복을 제거하고 Curve LUT를 사전 합성했으며, Detail을 행 단위 스트리밍으로 바꿨다.
- 12MP에서 남아 있던 Mixer·Detail 성능/메모리 한계를 줄였다.

## 결과

### Selective Color

- 9개 범위: Reds/Yellows/Greens/Cyans/Blues/Magentas/Whites/Neutrals/Blacks.
- 색상 범위는 hue 거리 70° 이내에서 선형 가중하고 채도 0.02–0.2에서 게이트한다. Whites/Neutrals/Blacks는 luma·채도로 가중한다.
- CMYK는 `k = min(1-r, 1-g, 1-b)`로 분리하고 `(1-c)(1-k)`로 복원한다.
- Relative는 기존 잉크에 비례하고, Absolute는 고정량을 더한다. 가중치가 0인 픽셀은 CMYK 변환을 건너뛴다.
- UI는 Relative/Absolute 토글, 3×3 범위 칩, CMYK 슬라이더 4개다.

### Parametric Curves

- Curves 탭에 Points/Parametric 모드 칩을 추가했다. 두 모드는 배타적으로 적용된다.
- Parametric은 Highlights/Lights/Darks/Shadows 슬라이더로 (0,0)~(1,1) 5개 앵커를 만들고 monotone cubic LUT로 변환한다.
- 그래프는 읽기 전용으로 결과 곡선을 보여 준다. 모드를 바꾸면 각 모드의 값은 유지된다.

### 파이프라인과 성능

- `ColorPipeline` 객체로 adjustments·curves·curveMode·parametric·mixer·selective·selectiveMode를 묶었다.
- Mixer: RGB→HSL→RGB 왕복을 hue 계산 → hue 회전 행렬 → luma 채도 혼합 → luminance 오프셋으로 바꿨다.
- Curves: RGB LUT와 채널 LUT를 미리 합성해 픽셀당 조회를 6회에서 3회로 줄였다.
- Detail: 전체 original/blur/output 배열 대신 가로 blur 3행만 유지한다. 12MP 추가 메모리 144MB → 약 192KB.
- 탭이 8개가 되어 4열 2행 그리드로 바꿨다.

## 검증

- `bun test` 54 pass. color adjustments 19개로 selective absolute/relative/blacks/회색, parametric shadows/highlights, points/parametric 배타, 1행 detail 알파를 확인했다.
- `test-adjustments.ts`: 8탭, Points 곡선 183→235, Parametric 183→235, Mixer 183→255, Selective Absolute Cyan +100에서 220→0, Relative 무변화, 각 Reset 원복, 모바일 overflow 없음, 오류 0건.
- 12MP 벤치마크: mixer 501–593ms → 277–380ms, detail 168–188ms → 151–155ms, selective 1.6–1.8s, 전체 약 5s.
- `test-refinements`·`test-flagship`·`test-share`·`test-formats` 회귀 통과.
- typecheck·lint·format:check 통과. `bun run build` 성공, PWA 자산 34개.

## 관련 문서

- `docs/memory/color-adjustments.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- `dev` 커밋 `a6a2c32`을 `prod`로 fast-forward해 push하고 `photo.hyns.dev`에 배포(`dpl_DRn2ZWAojzqhcdDsdABRmhM3sQoB`)했다.
- 라이브 adjustments·refinements·flagship·share·PWA guide/SEO E2E를 통과했다.
- 빌드 `S5IDcAOetvpZctClqW9BG`, PWA 자산 34개.
