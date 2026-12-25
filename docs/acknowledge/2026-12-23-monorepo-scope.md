# 모노레포 통합 범위

기록일: 2026-12-23

2026-12-25 에 앱을 하나로 합치고 Vercel 을 쓰지 않기로 했다. 계속 유효한 결정은 [새 결정](./2026-12-25-single-app.md)으로 옮겼다. 이 문서는 당시의 범위를 보려고 남긴다. "전제" 와 badge, luck 의 시안 승인은 더 이상 유효하지 않다.

## 사용자 결정

- 이미 public 인 웹 프로젝트 11개를 이 레포에서 관리한다. API 서버인 hub 와 자체 모노레포인 프로젝트는 제외한다.
- Sharpening 시안(badge, luck, trender, keyboard-studio)을 승인했다. resume 은 제출용 이력서라서 기존 레이아웃을 유지하고 토큰만 바꾼다.

## 대상 11개

| 구분 | 레포 |
| --- | --- |
| b-hub 를 쓰지 않는 앱 7개 | scan-cropper, keyboard-studio, trip, trender, iidx-rank, Badge, Luck |
| b-hub 를 쓰는 앱 4개 | BBlog, Calendar, Storage, RESUME |

## 전제

- Next.js 앱 하나로 합치지 않고 앱마다 Vercel 프로젝트를 유지한다. 프로젝트마다 Root Directory 를 `apps/<이름>` 으로 지정한다.
- 공통 의존성 버전은 루트 `package.json` 의 `workspaces.catalog` 에서만 정한다. 앱은 `catalog:` 로 참조한다.
