# 2026-12-01 스캔프레임 초기 구현

## 범위

사진 업로드, 네 꼭짓점 드래그, 원근 보정, 컬러·그레이스케일·흑백 보정, PNG/JPG 다운로드를 제공하는 클라이언트 전용 Next.js 앱을 구현했다.

## 결과

- Bun + Next.js 16.4.6 + React 19.3 + TypeScript + Tailwind CSS v4 + shadcn/ui 버튼 구조.
- FSD 변형 구조: `app → widgets → features → shared`.
- OpenCV-Document-Scanner의 `order_points`와 `four_point_transform`을 순수 TypeScript로 재구현.
- 8x8 호모그래피 풀이, 역방향 매핑, 이중선형 보간 워프.
- 참조 `scan.py`의 그레이스케일·언샤프·가우시안 적응형 임계값 흑백 파이프라인.
- 캔버스 4점 드래그 편집기, 방향키 미세 조정, 모바일 대응.
- 3000px 입력 제한과 1200만 화소 출력 제한으로 메모리 보호.
- 결과를 PNG 또는 JPG로 다운로드.

## 검증

- `bun test`: 12개 테스트 통과.
- `bun run typecheck`, `bun run lint`, `bun run build`: 통과.
- Chrome Playwright E2E: 1600×1200 샘플에서 609×838 스캔 생성, PNG/JPG 다운로드, 흑백 전환, 콘솔·페이지 오류 0건, 외부 요청 0건.
- 모바일 390×844 레이아웃에서 가로 스크롤 없음.
- 자세한 내용: `docs/quality-assurance/scanframe.md`.

## 관련 문서

- `docs/memory/reference-algorithm.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git

- 저장소를 `main` 브랜치로 초기화하고 초기 커밋을 남겼다.
- 원격 저장소는 설정하지 않아 push하지 않았다.
