# 단일 앱 병합 작업 문서

앱 11개를 Next.js 앱 하나로 합칠 때 보는 문서다. 결정은 [결정 문서](../../acknowledge/2026-12-25-single-app.md), 할 일과 진행 상태는 [PROCESS.md](../../PROCESS.md) 4절에 있다. 문서끼리 다르면 결정 문서, `structure.md`, `ui-spec.md`, `shared/`, 나머지 순으로 따른다. hub 의 주소와 응답은 `hub-api.md` 와 `trender-hub-spec.md` 가 우선한다.

읽는 순서:

1. [structure.md](./structure.md): 사이트 표, 폴더 규칙, 공통 파일 이름표, 0~15단계의 순서와 완료 기준, 정한 것과 남은 결정. 작업을 시작하기 전에 모두 읽는다.
2. [site-notes.md](./site-notes.md): 사이트마다 옮길 파일의 자리, 지울 것, 깨지기 쉬운 곳. 앞의 공통 절과 옮길 사이트의 절을 읽는다.
3. [ui-spec.md](./ui-spec.md): 승인받은 화면 조각의 모양과 값. 화면을 만들거나 옮길 때 읽는다. `shared/` 와 다르면 이 문서를 따른다.
4. [sharpening-table.md](./sharpening-table.md): 공통 화면 조각과 Sharpening 의 대조표. 조각을 새로 만들거나 고칠 때 읽고 한 줄을 더한다.
5. [shared/](./shared): 공통 코드의 원본, 모양, 확인할 동작. 만들 파일이 나오는 문서만 읽는다.
6. [sharpening-gaps/](./sharpening-gaps): 사이트별 Sharpening 미적용 목록. 그 사이트의 화면을 옮길 때 하나씩 확인하고 체크한다.

| 문서 | 내용 | 보는 때 |
| --- | --- | --- |
| [hub-api.md](./hub-api.md) | hub 에 더할 API 와 스키마 변경, 권한과 시험 | 10단계 |
| [trender-hub-spec.md](./trender-hub-spec.md) | trender 테이블, API, 수집 webhook, 데이터 이전 | 10, 11단계 |
| [admin.md](./admin.md) | `gumyo.net` 의 관리 화면과 정책 화면, 지울 hub 화면 코드 | 13, 15단계 |
| [docs-merge.md](./docs-merge.md) | 앱별 문서를 하나로 합치는 계획과 파일별 대응표 | 14단계 |

- 새 공통 파일이 필요하면 `structure.md` 의 이름표에 먼저 적는다. 이름이나 자리를 바꾸면 그 이름이 나오는 문서를 모두 고친다.
- 레포가 공개다. 개인정보, 서버 구성, 비공개 프로젝트의 이름, 보안 약점의 설명을 적지 않는다.
- 병합이 끝나면 남길 규칙을 `AGENTS.md` 와 `docs/ARCHITECTURE.md` 로 옮기고, 이 폴더는 `docs/history` 로 옮긴다.
