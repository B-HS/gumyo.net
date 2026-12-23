# 모바일 코너 에디터 성능

## 문제

iPhone Safari에서 3× 루페를 쓰며 코너를 드래그하면 렉이 걸렸다. 원인은 포인터 이동마다 다음이 한 번에 실행된 것이다.

- 원본 캔버스 전체를 표시 크기로 다시 `drawImage`
- dimming·폴리곤·핸들·루페 다시 그리기
- React 상태 갱신으로 부모·에디터·저장 패널 리렌더

원본은 최대 3000px이고, iPhone의 canvas/DPR 환경에서는 이 전체 다시 그리기가 프레임 예산을 쉽게 넘는다.

## 해결

### 두 캔버스 레이어

- `backgroundRef` 캔버스: 표시 크기 × DPR 해상도로 원본을 **한 번만** 그린다. `displaySize`나 `image`가 바뀔 때만 갱신한다.
- `canvasRef` 오버레이: 투명 캔버스. dimming, 선택 폴리곤, 핸들, 루페만 매 프레임 다시 그린다.
- 두 캔버스는 같은 크기의 `relative` 컨테이너에 겹치고, 오버레이가 포인터 이벤트와 접근성(`role='application'`)을 담당한다.
- `findHandle`과 포인터 좌표는 오버레이 캔버스의 bounding box를 쓴다. 배경 캔버스는 `aria-hidden`이다.

### rAF 코얼레싱

- `handlePointerMove`는 새 좌표 배열을 `pendingPointsRef`에 저장하고 `requestAnimationFrame`이 없을 때만 예약한다.
- 프레임 콜백에서 마지막 좌표만 `onChange`로 부모에 전달한다.
- `pointerup`/`pointercancel`에서 `flushPoints`로 마지막 좌표를 즉시 반영하고, 언마운트에서 예약 프레임을 취소한다.
- 포인터 이벤트가 120Hz로 들어와도 상태 갱신은 화면 주사율에 맞춰진다.

### 루페

- 루페는 원본 캔버스의 작은 영역을 3×로 그린다.
- `imageSmoothingEnabled = false`로 픽셀을 그대로 보여 주고, 고품질 보간 비용을 없앤다.
- `save`/`restore` 안에서만 smoothing을 끄므로 다른 오버레이 그리기에는 영향을 주지 않는다.

### 크기 제한

- 표시 크기는 `MAX_EDITOR_HEIGHT = 680`, `MAX_EDITOR_VIEWPORT_RATIO = 0.62`로 제한한다.
- DPR은 `MAX_DEVICE_PIXEL_RATIO = 2`로 제한한다. iPhone DPR 3에서도 캔버스 픽셀 수를 2×로 유지한다.

## 대상 파일

- `src/features/corner-editor/corner-editor.tsx`

## 검증

- Playwright 1440×1000: 배경 캔버스 폭 826px, 80-step 드래그 1720ms, 오류 0건.
- Playwright 390×844: 80-step 드래그 1524ms, 드래그 중 루페 스크린샷 `61-mobile-loupe.png`, 오류 0건.
- 라이브 `https://photo.hyns.dev`: desktop 1671ms, mobile 1513ms, 오류 0건.
- 기존 flagship E2E: HEIC 스캔·확대경·저장 옵션·다운로드 회귀 통과. 라이브 flagship도 HEIC 609×838·400×291 7.6KB 다운로드를 확인했다.
- 두 캔버스 구조와 오버레이만 다시 그리는 것은 DOM/캔버스 개수와 스크린샷으로 확인했다.

## 남은 위험

- 실제 iPhone Safari의 체감 성능은 자동화하지 못했다. 배포 후 실기기에서 확인해야 한다.
- 3000px 원본과 저사양 기기에서는 여전히 첫 배경 그리기와 스캔 연산이 느릴 수 있다.
- 더 줄이려면 오프스크린 캔버스에 배경을 미리 축소해 두거나, 스캔/인코딩을 Web Worker로 옮기거나, 모바일에서 DPR을 1.5로 낮추는 선택이 있다.
