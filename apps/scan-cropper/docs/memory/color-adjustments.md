# 색보정 8탭

![Color adjustments](../assets/color-adjustments.png)

## 범위

Advanced settings에 Camera Raw·Photoshop 계열의 색보정을 추가하고, 긴 스크롤을 줄이기 위해 8개 탭으로 나눴다.

| 탭        | 컨트롤                                                                      |
| --------- | --------------------------------------------------------------------------- |
| Light     | Exposure, Contrast, Highlights, Shadows, Whites, Blacks, Brightness, Gamma  |
| Color     | Temperature(WB), Tint, Vibrance, Saturation, Hue                            |
| Curves    | Points(RGB/Red/Green/Blue) 또는 Parametric(Highlights/Lights/Darks/Shadows) |
| Mixer     | Red/Orange/Yellow/Green/Aqua/Blue/Purple/Magenta × Hue·Saturation·Luminance |
| Selective | Reds/Yellows/Greens/Cyans/Blues/Magentas/Whites/Neutrals/Blacks × CMYK      |
| Detail    | Sharpen, Clarity                                                            |
| Effects   | Vignette, Grain, Fade                                                       |
| Output    | Custom width, Rotation, Flip, File name                                     |

- 각 탭에 `Reset tab`, 하단에 `Reset all`을 둔다.
- 조정값이 바뀌면 예상 용량·미리보기·다운로드 Blob이 같은 설정으로 다시 계산된다.
- 색보정은 스캔 결과를 직접 바꾸지 않는다. 미리보기와 저장 Blob에만 적용하는 비파괴 방식이다.

## 대상 파일

- `src/shared/lib/color-adjustments.ts`
- `src/features/save-panel/adjustment-controls.ts`
- `src/features/save-panel/adjustment-slider.tsx`
- `src/features/save-panel/curve-editor.tsx`
- `src/features/save-panel/curve-panel.tsx`
- `src/features/save-panel/mixer-panel.tsx`
- `src/features/save-panel/selective-panel.tsx`
- `src/features/save-panel/save-panel.tsx`
- `src/shared/i18n/messages/en.ts`, `ko.ts`, `ja.ts`

## 파이프라인

`ColorPipeline`이 adjustments·curves·curveMode·parametric·mixer·selective·selectiveMode를 묶는다. `adjustRgba(data, width, height, pipeline)`가 한 번에 처리하고, 아무 값도 바뀌지 않았으면 즉시 반환한다.

1. Detail이 0보다 크면 3×3 separable box blur로 unsharp mask를 적용한다.
2. White balance(temperature/tint)와 exposure를 채널별로 적용한다.
3. Luma 기반 65,536-entry tone LUT로 shadows/highlights/whites/blacks/contrast/brightness/gamma/fade를 적용한다.
4. Saturation/vibrance와 hue 회전 행렬을 적용한다.
5. Color Mixer가 선택 범위의 hue/saturation/luminance를 이동한다.
6. Selective Color가 선택 범위의 CMYK 잉크를 더하거나 줄인다.
7. Curves(Points 또는 Parametric)의 LUT를 조회한다.
8. Vignette와 deterministic grain을 적용한다. Alpha는 유지한다.

### Tone LUT

- 입력 채널 0–255와 WB/exposure 이후 luma 0–255의 조합으로 256×256 LUT를 만든다.
- Highlights/Shadows/Whites/Blacks는 smoothstep 가중치로 밝기 영역을 나눈다.
- Contrast는 0.5 기준으로, Fade는 0.5 쪽으로 이동한다.

### Curves

- 채널마다 `{ x, y }` 포인트 배열을 유지한다. 기본값은 (0,0), (0.25,0.25), (0.5,0.5), (0.75,0.75), (1,1) 5개다.
- Points 모드는 클릭으로 포인트 추가, 더블클릭/Delete로 삭제, 드래그와 Arrow 키로 이동을 지원한다.
- Parametric 모드는 Highlights/Lights/Darks/Shadows 네 슬라이더로 5개 앵커를 만들어 합성 곡선을 만든다.
- 두 모드는 배타적이다. Parametric 모드에서는 Points 곡선을 적용하지 않고, 모드를 바꾸면 각자의 값이 유지된다.
- Fritsch–Carlson monotone cubic으로 256-entry LUT를 만든다. RGB LUT와 채널 LUT는 미리 합성해 픽셀당 조회를 3회로 줄인다.

### Color Mixer

- 8개 범위의 중심 hue는 Red 0°, Orange 30°, Yellow 60°, Green 120°, Aqua 180°, Blue 240°, Purple 280°, Magenta 320°다.
- 픽셀 hue를 인접한 두 범위에 선형 가중 배분한다. Hue ±100은 최대 ±40°, Saturation ±100은 luma 혼합 배율 0–2, Luminance ±100은 RGB에 ±89를 더한다.
- HSL로 왕복하지 않고 hue 계산 → hue 회전 행렬 → luma 채도 혼합 → luminance 오프셋 순으로 처리한다.

### Selective Color

![Selective color](../assets/color-selective.png)

- 9개 범위: Reds 0°, Yellows 60°, Greens 120°, Cyans 180°, Blues 240°, Magentas 300°, Whites, Neutrals, Blacks.
- 색상 범위는 hue 거리 70° 이내에 선형 가중하고 채도 0.02–0.2에서 게이트한다.
- Whites/Neutrals/Blacks는 luma와 채도로 가중한다.
- CMYK는 `k = min(1-r, 1-g, 1-b)`로 분리하고 `(1-c)(1-k)`로 복원한다.
- Relative는 기존 잉크에 비례해 더하고, Absolute는 고정량을 더한다.
- 가중치가 0인 픽셀은 CMYK 변환을 건너뛴다.

### Detail

- Sharpen과 Clarity는 3×3 box blur와 원본의 차이를 더하는 unsharp mask다.
- 원본·blur·출력의 전체 배열 대신 가로 blur 3행만 유지하고 행 단위로 합성한다. 12MP 기준 추가 메모리는 약 192KB다.
- `strength = min(1.4, sharpen/100*0.8 + clarity/100*0.5)`.

### Effects

- Vignette: 중심에서의 정규화 거리 제곱으로 모서리를 어둡게/밝게 한다. 양수는 어둡게.
- Grain: x/y 해시로 결정적인 노이즈를 더한다.
- Fade: tone LUT에서 0.5 쪽으로 이동해 blacks를 들어 올린다.

## 성능

12MP(4000×3000) Bun 벤치마크, 같은 프로세스에서 이전 구현과 비교했다.

| 작업      | 이전         | 현재         | 비고                         |
| --------- | ------------ | ------------ | ---------------------------- |
| Mixer     | 501–593ms    | 277–380ms    | HSL 왕복 제거                |
| Detail    | 168–188ms    | 151–155ms    | 추가 메모리 144MB → 약 192KB |
| Curves    | 6회 LUT 조회 | 3회 LUT 조회 | 채널 LUT 사전 합성           |
| Selective | —            | 약 1.6–1.8s  | 2개 범위 기준, 픽셀별 CMYK   |
| 전체      | —            | 약 5s        | 12MP, Detail+Mixer+Selective |

- 미리보기는 최대 900px(약 0.6MP)이라 Mixer 약 20ms, Selective 약 90ms다. 160ms 디바운스와 함께 조작감을 유지한다.
- 12MP 전체 파이프라인은 저장 시 한 번 실행되므로 5초 안팎이 걸릴 수 있다.

## UI

- 탭은 `role='tablist'`/`role='tab'`/`role='tabpanel'`을 쓰고 4열 2행 그리드다. 390px에서 가로 오버플로가 없다.
- Curves 탭은 Points/Parametric 모드 칩, 채널 칩, 208px 그래프, 슬라이더로 구성한다.
- Mixer 탭은 8개 범위 칩과 Hue·Saturation·Luminance 슬라이더 3개를 보여 준다.
- Selective 탭은 Relative/Absolute 토글, 3×3 범위 칩, Cyan·Magenta·Yellow·Black 슬라이더 4개를 보여 준다.
- 모바일에서는 파일 메타 행의 Reset/Scan과 함께 동작한다.

## 검증

- `color-adjustments.test.ts` 19개: identity/exposure/temperature/saturation/vignette/fade/grain, curve identity·lift·red 격리, parametric shadows/highlights, points/parametric 배타, mixer 3종, selective absolute/relative/blacks/회색, 1행 detail 알파. 전체 54 tests pass.
- `test-adjustments.ts`: 8탭, Points 곡선 183→235, Parametric Darks+Lights 183→235, Mixer Orange Luminance 183→255, Selective Absolute Cyan +100에서 순수 red 220→0, Relative는 순수 red에서 변화 없음, 각 Reset 원복.
- 390px 모바일에서 8탭·그래프·믹서·선택 색상 칩의 가로 오버플로가 없고 콘솔·페이지 오류 0건이다.
- `test-refinements`·`test-flagship`·`test-share`·`test-formats` 회귀 통과.
- 라이브 `https://photo.hyns.dev`에서도 8탭, parametric 183→235, selective 220→0, mixer 183→255, reset, 44/44 헤더, HEIC·저장 회귀를 확인했다.
- 실제 iPhone Safari에서 포인터 드래그 감도는 실기기 확인이 필요하다.

## 제한

- Selective Color는 HSL/CMYK 근사다. Photoshop의 Lab 기반 범위 판정과 완전히 같지 않고, 검정 잉크 분리도 단순화했다.
- Parametric Curves는 4개 슬라이더로 5개 앵커를 만드는 근사 모델이며, Photoshop의 곡선 UI와 동일하지 않다.
- Mixer와 Selective가 동시에 켜지면 픽셀마다 hue·CMYK 계산이 추가되어 12MP에서 수 초가 걸릴 수 있다.
- 미리보기와 출력의 해상도가 달라 Sharpen/Clarity/Grain은 픽셀 단위로 완전히 같지 않다.
- 톤 매핑은 문서 스캔에 맞춘 근사 곡선이며 색관리 프로파일 변환은 하지 않는다.
