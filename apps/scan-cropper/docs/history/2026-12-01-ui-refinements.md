# 2026-12-01 UI 정렬·홈 모달·하단 정리

## 범위

에디터 타이틀 중앙 정렬, 헤더 워드마크의 홈 이동과 손실 확인 모달, 히어로 feature·드롭존 하단 정리, 사이트 footer reference 제거, 와이드 화면 좌측 패딩 제거를 적용했다.

## 결과

- 에디터 타이틀 `CORNERS / Align the four corners / 안내`를 `lg` 이상에서 top bar 중앙에 절대 배치하고 Reset/Scan은 오른쪽에 유지.
- `Photo Scanner & Cropper` 워드마크를 버튼으로 변경. 사진이 로드된 상태에서 클릭하면 `Leave this scan?` 모달이 뜬다.
    - `Keep editing`: 편집 유지
    - `Go home`: 진행 중 로드·스캔 무효화 후 사진·꼭짓점·스캔 결과 초기화
    - Radix Dialog 기반 `ConfirmDialog`, EN/KO/JA 문구
- 히어로의 01/02/03 feature 행에서 border·padding 제거. 설명 바로 아래의 3열 행으로 이동.
- 드롭존의 포맷·최대 용량 안내를 `Choose photo` 버튼 아래로 이동해 하단 footer 바 제거.
- 사이트 footer에서 `Reference implementation` 링크 제거. 로컬 처리 문구만 유지.
- 1600px 이상에서 header·hero·editor top bar·file meta·hint·footer의 좌측 패딩 제거(`wide-flush-left`). 1920px 기준 콘텐츠가 프레임 왼쪽 160px에 정렬.
- 모바일은 기존 좌측 패딩(12px) 유지.

## 검증

- 1920px: 브랜드·히어로·파일 메타 x=160, 에디터 타이틀 블록 중심 x=960, feature 행 border 0, 포맷 안내가 CTA 아래.
- 홈 모달: EN/KO 문구, 취소 시 편집 유지, 확인 시 홈 복귀와 상태 초기화.
- footer에 reference 링크 없음.
- 모바일 390×844: 브랜드 x=12, 가로 오버플로 없음.
- 기존 flagship E2E(언어·확대경·저장 옵션·다운로드) 회귀 통과.
- 콘솔·페이지 오류 0건.

## 관련 문서

- `docs/memory/edge-design.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git

- UI 정렬·홈 모달·하단 정리 변경을 후속 커밋으로 기록했다.
- 원격 저장소가 없어 push하지 않았다.
