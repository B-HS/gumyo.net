# 저장 파이프라인 — 해상도·품질·예상 용량·고급 설정

## 대상 파일

- `src/features/save-panel/save-panel.tsx`
- `src/shared/lib/export-image.ts`
- `src/shared/lib/image.ts`
- `src/shared/lib/file-size.ts`

## 리포트

스캔 결과를 저장할 때 해상도, 형식, JPG 품질, 회전·반전, 파일 이름을 조정할 수 있어야 했다. 예상 용량은 근사치가 아니라 실제 다운로드와 같은 결과여야 하고, 다운로드는 사용자 제스처 안에서 즉시 시작되는 것이 안전하다.

그래서 설정이 바뀔 때마다 출력 캔버스를 만들고 Blob을 미리 인코딩한다. Blob의 크기를 예상 용량으로 표시하고, 다운로드 버튼은 그 Blob을 그대로 사용한다. `canvas.toBlob`의 비동기 대기가 다운로드 클릭 이후에 남지 않는다.

## 상세

### 해상도

- 기본 프리셋은 `original`, `75%`, `50%`, `25%`다.
- 실제 출력 너비는 `round(rotatedWidth * scale)`이고 높이는 비율로 계산한다.
- 고급 설정의 사용자 너비가 있으면 프리셋보다 우선한다. 사용자 너비는 회전 후 너비 이하로 클램프하며 업스케일링하지 않는다.
- 최소 너비는 64px와 회전 후 너비 중 작은 값이다.
- 회전이 90/270도이면 기준 너비와 높이가 바뀐 뒤 해상도가 적용된다.

### 회전·반전

- `ExportRotation`은 0/90/180/270도다.
- 캔버스 변환 순서는 scale → translate(center) → flip → rotate → drawImage다. 이 순서로 최종 출력의 좌우·상하 반전과 회전이 의도대로 적용된다.
- 회전 후 네이티브 크기를 기준으로 출력 크기와 프리뷰 크기를 계산한다.

### 출력 캔버스와 프리뷰

- 결과 `RgbaImage`를 `imageToCanvas`로 한 번 변환한다.
- 프리뷰는 긴 변 900px로 제한해 별도 캔버스에 그린다. 출력 캔버스와 같은 변환·비율을 사용한다.
- 실제 출력 캔버스는 선택한 해상도의 전체 크기로 만든 뒤 `canvasToBlob`으로 인코딩한다.
- PNG는 무손실이라 품질 슬라이더를 표시하지 않고, JPG는 40–100% 품질을 적용한다. JPG는 흰 배경 위에 합성한다.

### 예상 용량과 다운로드

- `Estimated size`는 인코딩된 Blob의 바이트를 `formatFileSize`로 표시한다.
- 설정 변경 후 160ms 디바운스 뒤 인코딩한다.
- 진행 중에는 `Calculating`을 표시하고 다운로드를 비활성화한다.
- 다운로드 파일명은 `파일 이름 + .png|.jpg`이며, 파일 이름이 비어 있으면 `{원본 이름}-scan`을 쓴다. 경로 구분자와 금지 문자는 치환한다.
- 다운로드 성공 토스트에는 최종 파일명을 표시한다.

### 상태 구조

- `resultVersion`과 모든 설정을 합친 `exportKey`를 만든다.
- `exportState`는 `{ key, blob, bytes, error }`를 보관한다.
- 현재 `exportKey`와 `exportState.key`가 같을 때만 Blob·용량·오류를 노출한다. 다르면 `isExporting`으로 간주해 `Calculating`과 비활성 다운로드를 보여 준다.
- effect 본문에서 동기 setState를 하지 않고, 디바운스 타이머 안에서만 `setExportState`를 호출해 React Compiler의 `set-state-in-effect` 규칙을 지킨다.
- 결과가 바뀌면 `resultVersion`이 증가하고, 이전 export는 key 불일치로 즉시 무효화된다.

### 선택 이유와 한계

- 정확한 용량과 즉시 다운로드를 위해 실제 인코딩을 미리 수행한다. 그 대신 큰 PNG에서는 메인 스레드가 잠시 멈출 수 있다.
- 설정은 컴포넌트 상태라 새로고침 후 초기화된다.
- 사용자 너비는 다운스케일만 가능하다.
- 자세한 검증은 `docs/quality-assurance/scanframe.md`에 있다.
