# 2026-12-01 Curves·Color Mixer 탭

## 범위

- Advanced settings에 Curves와 Color Mixer 탭을 추가해 5탭을 7탭으로 늘렸다.
- Curves는 RGB/Red/Green/Blue 채널별 포인트 곡선, Mixer는 8개 색상 범위의 Hue·Saturation·Luminance를 제공한다.
- 두 탭 모두 미리보기와 저장 Blob에만 적용하는 비파괴 파이프라인을 유지한다.

## 결과

### Curves

- 포인트는 `{ x, y }` 배열이다. 끝점 2개는 x가 고정되고, 중간 포인트는 x·y를 모두 움직인다.
- 그래프 클릭으로 포인트를 추가하고, 더블클릭 또는 Delete/Backspace로 삭제한다. Arrow 키로 미세 조정한다.
- Fritsch–Carlson monotone cubic 보간으로 256-entry LUT를 만들고, RGB LUT 다음에 채널별 LUT를 적용한다.
- 채널 칩과 208×208px SVG 그래프를 두고, 포인터 캡처로 그래프 밖까지 드래그할 수 있다.

### Color Mixer

- Red 0°, Orange 30°, Yellow 60°, Green 120°, Aqua 180°, Blue 240°, Purple 280°, Magenta 320° 중심에 픽셀 hue를 선형 가중 배분한다.
- Hue ±100은 최대 ±40°, Saturation ±100은 0–2배, Luminance ±100은 lightness ±0.35로 매핑한다.
- 4×2 범위 칩으로 선택 범위를 바꾸고, 슬라이더 3개만 노출해 탭 길이를 줄였다.

### 연동

- `save-panel`이 `curves`·`mixer` 상태를 소유하고 `exportKey`에 함께 직렬화한다.
- 미리보기·예상 용량·다운로드 Blob이 같은 설정으로 다시 계산된다.
- `Reset tab`은 현재 탭만, `Reset all`은 슬라이더·curve·mixer·출력 설정을 모두 초기화한다.
- EN/KO/JA 문구와 7열 탭 레이아웃을 추가했다.

## 검증

- `bun test` 47 pass. color adjustments 단위 테스트 12개로 curve identity·lift·red 격리, mixer saturation·luminance·hue를 확인했다.
- `test-adjustments.ts`: 7탭, curve로 183,181,179 → 235,232,229, 그래프 클릭으로 6번째 포인트 추가, 드래그로 어둡게, 더블클릭으로 삭제, Red 채널만 235,181,179, Mixer Orange Luminance +100으로 255,255,255, 각 Reset 원복.
- 모바일 390px에서 7탭·그래프·믹서 칩의 가로 오버플로가 없고 콘솔·페이지 오류 0건이다.
- `test-refinements`·`test-flagship`·`test-share`·`test-formats` 회귀 통과.
- typecheck·lint·format:check 통과. `bun run build` 성공, PWA 자산 34개, build `SBrUGCLyLnmyVYqtmjPfP`.
- 로컬 프로덕션 서버에서 adjustments·refinements·flagship·share·formats·PWA guide/SEO를 다시 통과했다.

## 관련 문서

- `docs/memory/color-adjustments.md`
- `docs/memory/edge-design.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- 빌드 후 `dev`에 커밋하고 `prod`로 fast-forward해 push했다.
- `dev` 커밋 `af0e130`을 `prod`로 fast-forward해 push하고 `photo.hyns.dev`에 배포(`dpl_vtXBzcF9XM3EzMKCSNV7W3ZH1kzR`)했다.
- 라이브 adjustments·refinements·flagship·share·PWA guide/SEO E2E를 통과했다.
