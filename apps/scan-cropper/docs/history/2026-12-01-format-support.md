# 2026-12-01 이미지 포맷 지원 확장

## 범위

기존 JPG·PNG·WEBP 중심 입력을 HEIC/HEIF, TIFF, AVIF, BMP, GIF, ICO까지 확장했다. 브라우저가 직접 읽지 못하는 HEIC/HEIF와 TIFF에는 내장 폴백 디코더를 추가했고, 파일 선택·감지·로딩 UX·문서를 함께 갱신했다.

## 결과

- `detectImageFormat`이 MIME과 확장자를 함께 보고 포맷을 판정한다.
- 네이티브 `<img>` 디코딩을 먼저 시도하고, 실패한 HEIC/HEIF는 `heic2any`로 JPEG 변환 후 로드한다.
- 실패한 TIFF는 `utif`로 RGBA 디코딩한다.
- AVIF·WEBP·GIF·BMP·ICO·JPG·PNG는 브라우저 네이티브 디코더를 사용한다.
- HEIC/TIFF 디코더 청크는 필요할 때만 로드한다. 초기 페이지에는 포함되지 않는다.
- 파일 로드 중 드롭존·헤더·스캔 버튼에 로딩 상태를 표시하고, 이전 스캔 결과가 덮어쓰이지 않도록 가드를 추가했다.
- 파일 선택 accept와 지원 포맷 안내를 확장했다.
- 포맷 감지 단위 테스트 9개를 추가해 총 21개 테스트가 통과한다.

## 검증

- JPG, PNG, WEBP, AVIF, BMP, GIF, TIFF, HEIC 8개 포맷의 1600×1200 샘플 업로드 성공.
- HEIC를 소스로 4점 드래그 → 609×838 스캔 → PNG/JPG 다운로드 확인.
- HEIC 첫 로드 약 316ms, TIFF 폴백 약 232ms(150ms UI 대기 포함).
- 콘솔 오류·페이지 오류·외부 네트워크 요청 0건.
- 모바일 390×844 가로 스크롤 없음.
- 자세한 내용: `docs/quality-assurance/scanframe.md`, `docs/memory/image-decoding.md`.

## 남은 위험

- HEIC 10비트 HDR·다중 이미지·회전 메타데이터와 다양한 TIFF 압축은 추가 검증이 필요하다.
- AVIF는 브라우저 네이티브 지원에 의존한다.
- Safari·Firefox E2E와 실제 모바일 터치 검증은 아직 없다.
- `heic2any` 내부 libheif의 라이선스 고지 정책은 배포 전에 확인해야 한다.

## Git

- 포맷 확장 변경을 후속 커밋으로 기록했다.
- 원격 저장소가 없어 push하지 않았다.
