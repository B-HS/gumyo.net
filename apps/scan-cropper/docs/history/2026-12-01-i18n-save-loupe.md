# i18n·저장 패널·확대경·엣지 디자인 (2026-12-01)

### 체크리스트

- [x] EN/KO/JA 사전, 기본 EN, localStorage 유지, `<html lang>` 동기화, 오류 코드화
- [x] 해상도·품질·형식·예상 용량·출력 미리보기·고급 설정 저장 패널
- [x] 코너 드래그 3배 확대경과 빈 사각 핸들
- [x] `Photo Scanner & Cropper` 브랜드와 엣지 디자인(최대 2px radius, 1px 선, 그림자 제거)
- [x] 21개 테스트, 타입·린트·빌드, EN/KO/JA·확대경·저장 옵션 브라우저 E2E
- [x] README·docs 기록, 후속 커밋

### 결정

- i18n은 단일 페이지에 맞춰 평면 키 사전과 `useSyncExternalStore` 기반 `localStorage` 저장소로 구현한다. 라우팅 기반 i18n은 넣지 않는다.
- 기본 언어는 EN이고, SSR은 EN으로 시작한다. 저장된 KO/JA는 클라이언트에서 적용한다.
- 공유 라이브러리의 오류는 `ImageLoadError`·`ScanError` 코드로 전달하고 UI에서 번역한다.
- 저장 패널은 설정이 바뀔 때 실제 Blob을 미리 인코딩해 예상 용량을 정확히 표시하고, 다운로드도 같은 Blob을 쓴다.
- 출력 변환은 해상도 → 회전·반전 순서로 적용하며 사용자 너비는 스캔 결과 너비 이하로 제한한다.
- export 상태는 `exportKey`로 현재 결과·설정과 일치할 때만 노출한다. effect 본문의 동기 setState 없이 디바운스 콜백에서만 갱신한다.
- 코너 핸들은 채운 원 대신 빈 사각 링으로 바꾸고, 드래그 중 원본 픽셀을 3배 확대한 loupe를 그린다.
- 디자인은 warm paper/ink/vermilion 토큰, 1px 구분선, 그림자 제거, 최대 2px radius, 전체 폭 그리드로 통일한다.

### 검증

| 날짜       | 검증            | 명령 또는 도구                      | 결과                                                  |
| ---------- | --------------- | ----------------------------------- | ----------------------------------------------------- |
| 2026-12-01 | 단위 테스트     | `bun test`                          | 21 pass, 0 fail                                       |
| 2026-12-01 | 타입·린트       | `bun run typecheck`, `bun run lint` | 오류 없음                                             |
| 2026-12-01 | 프로덕션 빌드   | `bun run build`                     | 정적 라우트 4개 생성, 성공                            |
| 2026-12-01 | 언어 E2E        | Playwright + Chrome                 | EN/KO/JA 전환·새로고침 후 유지                        |
| 2026-12-01 | 확대경·스캔 E2E | Playwright + Chrome                 | HEIC 1600×1200 → 609×838, loupe 스크린샷              |
| 2026-12-01 | 저장 옵션 E2E   | Playwright + Chrome                 | 50%, JPG 60%, 90도, 좌우 반전, 400px → 400×291, 7.6KB |
| 2026-12-01 | 오류·모바일     | Playwright                          | 잘못된 파일 토스트, 390×844 가로 오버플로 없음        |

- 예상 용량 262.4KB(원본 PNG) → 84.2KB(50% PNG), 최종 7.6KB(JPG 400px 60%)와 실제 다운로드 7.6KB 일치.
- 콘솔 오류 0건, 페이지 오류 0건, 외부 네트워크 요청 0건.
- 상세: `docs/memory/i18n.md`, `docs/memory/export-pipeline.md`, `docs/memory/edge-design.md`, `docs/quality-assurance/scanframe.md`.

### Git

- i18n·저장 패널·확대경·디자인 변경을 후속 커밋으로 기록했다.
- 원격 저장소가 없어 push는 수행하지 않았다.
