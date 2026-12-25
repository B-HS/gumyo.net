# 2026-12-23 모노레포 이전과 Sharpening 적용

## 한 일

1. 개인 웹 프로젝트를 레포 하나로 모을 수 있는지 검토했다. 앱을 하나로 합치지 않고 Bun workspace 와 앱별 Vercel 프로젝트로 나누기로 했다. 이 결정은 2026-12-25 에 [앱 하나로 합치기](../acknowledge/2026-12-25-single-app.md)로 바뀌었다.
2. `B-HS/gumyo.net` 의 보관 상태를 풀고, 이전 사이트를 `B-HS/BBlog` 의 `old-page` 브랜치에 옮겨 둔 뒤 레포를 비웠다.
3. 앱 11개를 커밋 이력 없이 옮기고 공통 의존성을 catalog 로 모았다.
4. 상대 경로 import 를 모두 alias 로 바꾸고 검사 스크립트를 추가했다.
5. Sharpening 이 없던 앱 8개에 적용했다. 화면이 크게 바뀌는 다섯 앱은 시안을 먼저 확인받았다.
6. b-hub Rust 서버와 이 서버를 쓰는 앱 네 개를 로컬에서 함께 띄워 점검했다.

합치기 전의 앱(`apps/`)과 공용 패키지(`packages/`)의 소스와 문서가 남아 있는 마지막 커밋은 `e6f6598` 이다. 내용을 볼 때는 `git show e6f6598:<경로>` 로 읽고, 옛 앱을 띄울 때는 [local-hub](../utils/local-hub/README.md)에 적힌 커밋을 쓴다.

이때 운영은 바꾸지 않았다. 도메인을 옮기기 전까지 원본 레포에서 배포된다.

## 옮긴 앱

| 앱 | 원본 레포 | 원본 커밋 | 이전 커밋 | Sharpening 커밋 |
| --- | --- | --- | --- | --- |
| scan-cropper | `B-HS/scan-cropper` | d451e13 | e4e33c2 | 5a70993, 2f037bc |
| keyboard-studio | `B-HS/keyboard-studio` | 6073bab | 67ead34 | 8157566, 4156bcc |
| trip | `B-HS/trip` | 018271f | efd9420 | b5906ac |
| trender | `B-HS/trender` | b09a17c | d9c8a60 | 4a1770e, 55d4452 |
| iidx-rank | `B-HS/iidx-rank` | 2966e94 | 6ed66be | a7e5dd8 |
| badge | `B-HS/Badge` | aa5e06e | 579a40b | 360df06 |
| luck | `B-HS/Luck` | 64c8da5 | 17c8831 | 3c4dcb2 |
| blog | `B-HS/BBlog` | 7322291 | 9bdf218 | 원본에서 적용됨 |
| calendar | `B-HS/Calendar` | 5549ef5 | 3d5068c | 원본에서 적용됨 |
| storage | `B-HS/Storage` | bb0728f | cc8b366 | 원본에서 적용됨 |
| resume | `B-HS/RESUME` | c499836 | 57d10f7 | cb1813a (토큰만) |

원본 커밋은 이전할 때의 기본 브랜치 끝이다. resume 만 운영 커밋(9c8f00c)이 다르다. 그 뒤의 커밋 두 개까지 옮겼고 차이는 `bun.lock` 의 semver 갱신뿐이다. 이후 원본 레포에 들어간 변경은 이 레포에 없다.

## 화면에서 크게 달라진 것

- badge: 설정과 미리보기를 나누고 아이콘을 격자로 고른다. 결과 주소가 항상 보인다
- luck: 전체 폭 격자. 최근 회차 표와 번호별 출현 횟수를 추가했다
- trender: 언어별 목록 세 열. 기업, 리포트, 키워드를 추가했다
- keyboard-studio: 선으로 나눈 작업 공간. 키 속성이 항상 보인다. 떠 있던 일괄 색 막대는 없앴다
- trip: 1px 선과 머리줄 구조. 트립 목록은 표 모양의 행이고 상태로 거른다. 확인된 내용과 이동시간은 오른쪽 정보 열로 옮겼다
- scan-cropper, iidx-rank: 배치는 그대로 두고 토큰과 컴포넌트만 바꿨다
- resume: 배치는 그대로 두고 색과 모서리만 바꿨다

## 함께 고친 결함

- trip: 회원가입의 비밀번호 보기 라벨과 댓글 차단 대화상자의 번역 누락, 좁은 화면의 공개 머리글 넘침
- keyboard-studio: 휴대폰에서 속성 칸과 상태 표시줄이 겹치던 문제
- iidx-rank, blog: 선언하지 않고 쓰던 의존성

## hub 와 연동한 결과

- blog, calendar, storage, resume 를 로컬의 Rust hub 와 함께 띄우는 [도구](../utils/local-hub/README.md)를 만들었다.
- 네 앱과 hub 의 화면을 직접 조작해 문제 67건을 찾았다. 옮기기 전부터 있던 문제로 판정했고, 2026-12-25 에 모두 고치기로 했다.
- hub 가 [MySQL 에 접속하지 못하던 문제](../bug/2026-12-23-hub-mysql-auth.md)를 고쳤다.
- CalDAV 로 오갈 때 반복 일정의 종료 시각이 밀리던 문제를 hub 에서 고쳤다.
- hub 의 비교 도구가 이 레포의 앱을 읽게 바꾸고, 연동 검사와 브라우저 시험을 통과시켰다.

## 관련 기록

- 결정: [범위](../acknowledge/2026-12-23-monorepo-scope.md), [Sharpening](../acknowledge/2026-12-23-sharpening-direction.md), [로컬 중계](../acknowledge/2026-12-23-local-hub-gateway.md)
- 점검: [이전 점검](../quality-assurance/2026-12-23-migration-checks.md), [hub 연동 점검](../quality-assurance/2026-12-23-local-hub-integration.md)
- 앞선 재디자인: [blog, calendar, storage](./2026-12-sharpening-redesigns.md)
- 지적: [상대 경로 import](../feedback/2026-12-23-import-alias.md)
