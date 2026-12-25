# 앱 전체의 구조와 기준

여러 사이트에 걸친 이름, 화면의 기준, hub 와의 약속을 모은 폴더다. 사이트마다의 규칙은 [사이트 문서](../sites), 함정은 [상위 폴더](..)의 문서에 있다.

| 문서 | 내용 | 읽는 때 |
| --- | --- | --- |
| [structure.md](./structure.md) | 사이트 표, 폴더와 파일의 이름, 주소와 proxy, 캐시, 컨테이너의 설정과 이유 | 파일을 새로 만들거나 앱 전체의 설정을 바꿀 때 |
| [ui-spec.md](./ui-spec.md) | 공통 화면 조각의 모양과 값, 사용자가 정한 것 | 화면을 만들거나 고칠 때 |
| [sharpening-table.md](./sharpening-table.md) | 직접 만든 조각과 가장 가까운 Sharpening 컴포넌트, 만든 이유 | 조각을 만들거나 Sharpening 을 올릴 때 |
| [admin.md](./admin.md) | `gumyo.net` 관리 화면의 종류와 규칙, hub 화면 코드를 지우는 순서 | 관리 화면을 고치거나 hub 의 화면을 지울 때 |
| [hub-api.md](./hub-api.md) | hub API 의 입력과 출력, 운영 DB 에 반영할 스키마 | hub 를 부르는 코드를 쓰거나 hub 를 배포할 때 |
| [trender-hub-spec.md](./trender-hub-spec.md) | trender 의 테이블, API, 수집 webhook, 데이터 이전 | trender 의 데이터를 옮기거나 수집을 고칠 때 |

- 문서끼리 다르면 [결정 문서](../../acknowledge/2026-12-25-single-app.md), `structure.md`, `ui-spec.md`, 나머지 순으로 따른다. 코드와 다르면 코드를 보고 문서를 고친다.
- 새 공통 파일은 `structure.md` 의 이름표나 `sharpening-table.md` 에 한 줄을 더한다. 이름이나 자리를 바꾸면 그 이름이 나오는 문서를 모두 고친다.
- 레포가 공개다. 개인정보, 서버 구성, 비공개 프로젝트의 이름, 보안 약점의 설명을 적지 않는다.
