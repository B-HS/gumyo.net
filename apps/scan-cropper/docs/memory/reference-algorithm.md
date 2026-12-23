# 참조 레포지토리 알고리즘 매핑

## 대상 파일

- `src/shared/lib/geometry.ts` — `orderPoints`, `measureQuad`, `solveHomography`
- `src/shared/lib/warp.ts` — `warpPerspective`
- `src/shared/lib/enhance.ts` — `toGrayscale`, `toBlackAndWhite`
- `src/shared/lib/scan.ts` — `scanImage`
- 참조: `andrewdcampbell/OpenCV-Document-Scanner`의 `pyimagesearch/transform.py`, `scan.py`

## 리포트

참조 레포지토리는 Python과 OpenCV로 네 점 원근 변환과 문서 보정을 수행한다. 이 앱은 같은 변환 방식과 흑백 보정 상수를 브라우저에서 실행할 수 있도록 순수 TypeScript로 다시 구현했다. OpenCV.js나 서버 API를 추가하지 않았고, 파일을 그대로 복사하지 않았다.

참조한 커밋은 `d3683eba1baf7f0dc7bbe6299352777440b91dbf`(2021-01-13, master)이며, 2026-12-01에 `transform.py`와 `scan.py` 원문을 확인했다.
참조 레포지토리는 별도의 LICENSE 파일을 제공하지 않는다. 재배포나 상업적 사용 전에는 원저작자의 정책을 확인해야 한다.

## 상세

### 코너 정렬

참조 `order_points`는 다음 순서로 점을 정렬한다.

1. 네 점을 x 좌표로 정렬한다.
2. x가 작은 두 점을 y 좌표로 정렬해 `tl`, `bl`을 구한다.
3. 나머지 두 점을 `tl`과의 거리로 내림차순 정렬해 먼 점을 `br`, 가까운 점을 `tr`로 둔다.

구현은 같은 순서를 따르되, x가 같은 점의 순서가 실행마다 달라지지 않도록 `(x, y)` 보조 정렬을 사용한다.

### 목적지 크기

참조 `four_point_transform`은 다음 거리로 결과 크기를 정한다.

- `widthA = ‖br - bl‖`, `widthB = ‖tr - tl‖`
- `heightA = ‖tr - br‖`, `heightB = ‖tl - bl‖`
- `maxWidth = max(int(widthA), int(widthB))`, `maxHeight = max(int(heightA), int(heightB))`
- 목적지 네 점은 `(0, 0)`, `(maxWidth - 1, 0)`, `(maxWidth - 1, maxHeight - 1)`, `(0, maxHeight - 1)`

`measureQuad`는 `Math.trunc`로 같은 크기를 계산하고 최소 1px을 보장한다. 참조와 같이 목적지의 마지막 좌표는 크기에서 1을 뺀 값이다.

### 호모그래피와 워프

참조의 `cv2.getPerspectiveTransform(rect, dst)`는 원본 네 점에서 목적지 사각형으로 가는 3x3 투영 행렬을 푼다. 이 앱은 같은 8개 미지수 방정식을 세우고 가우스-조던 소거로 푼다.

출력 픽셀을 채울 때는 목적지에서 원본으로 가는 역행렬이 필요하다. 별도 역행렬을 구하지 않고 목적지 네 점과 원본 네 점의 대응으로 `solveHomography(destination, quad)`를 직접 풀었다. 각 목적지 픽셀 `(x, y)`는 다음처럼 원본 좌표로 매핑된다.

```text
u = (h0 x + h1 y + h2) / (h6 x + h7 y + 1)
v = (h3 x + h4 y + h5) / (h6 x + h7 y + 1)
```

원본 좌표를 이중선형 보간한다. OpenCV의 기본 검정 테두리 대신 원본 경계로 좌표를 클램프해 문서 가장자리에 검은 선이 생기지 않게 했다.

### 흑백 보정

참조 `scan.py`의 순서를 그대로 옮겼다.

1. RGBA를 휘도로 변환한다. 계수는 OpenCV와 같은 `0.299R + 0.587G + 0.114B`다.
2. `GaussianBlur(sigma=3)` 결과와 원본을 `gray * 1.5 - blur * 0.5`로 섞는다.
3. `adaptiveThreshold(GAUSSIAN_C, blockSize=21, C=15)`에 해당하는 가우시안 적응형 임계값을 적용한다. 임계값은 `blur(sharpened) - 15`이고, 픽셀이 임계값보다 크면 255, 아니면 0이다.

가우시안 커널은 언샤프용 반경 9, 적응형 임계값용 반경 10을 사용해 OpenCV가 `sigma`와 `blockSize`에서 유도하는 커널 크기와 맞췄다. 경계 처리는 복제(replicate) 방식이다.

### 참조와 다른 점

- OpenCV.js 없이 순수 TypeScript로 실행한다.
- 입력 이미지는 긴 변 3000px, 업로드 40MB로 제한하고, 결과는 1200만 화소로 제한한다.
- 결과 크기가 2px 미만이거나 꼭짓점이 볼록 사각형이 아니면 사용자에게 오류를 보여 준다.
- 참조 `scan.py`는 항상 흑백으로 저장하지만, 이 앱은 컬러·그레이스케일·흑백을 선택할 수 있고 기본값은 컬러다.
- 참조 레포지토리의 LSD 기반 자동 코너 감지는 이 요구사항에서 제외하고 네 점을 직접 드래그하는 UI로 대체했다.
- Matplotlib 폴리곤 편집기는 HTML 캔버스와 포인터 이벤트로 대체했다.
