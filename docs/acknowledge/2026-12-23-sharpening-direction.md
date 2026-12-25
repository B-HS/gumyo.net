# Sharpening 적용 방향

기록일: 2026-12-23. 사이트마다 따로 적혀 있던 디자인 결정 가운데 여러 사이트에 걸친 것을 2026-12-25 에 합쳤다. 한 사이트의 결정은 [사이트 문서](../memory/sites), 조각의 모양과 값은 [화면 조각의 기준](../memory/single-app/ui-spec.md)에 있다.

## 사용자 결정

- Sharpening 이 없는 앱은 옮기면서 적용한다. 순서는 **프로젝트 분석 → 시안 확인 → 구현** 이다.
- 화면을 그대로 옮길 필요는 없다. Sharpening 으로 더 잘 보여 줄 수 있으면 바꾼다. 필요하면 b-hub Rust 버전의 API 도 늘리고, 그만큼 테스트한다.
- trender, keyboard-studio, trip 의 시안을 승인했다. 이때 승인한 badge 와 luck 의 시안은 무효다. 두 사이트는 2026-12-25 에 새로 승인받은 시안을 따른다.
- 기존 기능을 새 틀에 끼워 맞추지 않는다. 필요하면 hub 의 API 까지 함께 바꾼다. blog 의 첫 시도가 이렇게 되어 버리고 다시 했다(2026-12-15).
- calendar 와 storage 의 디자인을 Sharpening 으로 바꾼다(2026-12-14).
- 앱마다 조금씩 다른 공통 조각은 blog 의 모양으로 맞춘다(2026-12-25).
- trip 의 움직임은 OS 의 움직임 줄이기 설정을 따르지 않는다. 줄이는 것은 trip 안의 설정으로만 한다(2026-09-09).
- resume 는 제출용 이력서다. 본문은 배치를 유지하고 토큰만 바꾼다. Sharpening 의 화면 규칙을 적용하지 않는다. 떠 있는 버튼만 Sharpening 컴포넌트로 바꾼다(2026-12-25).
- trip 과 iidx-rank 의 `docs/DESIGN.md` 는 다른 제품의 문서여서 삭제했다.

## 공통값과 예외

공통값은 팔레트 `neutral`, 반경 `micro`, 테마 `system` 이다. 팔레트와 반경을 고르는 화면은 만들지 않는다.

| 사이트 | 다른 점 |
| --- | --- |
| scan-cropper | 팔레트 `warm`, 밝은 테마만 |
| resume | 본문은 토큰만, 밝은 테마만, reset 을 가져오지 않는다 |
| iidx-rank | 기본 테마가 어두운 색 |
| trip | reset 을 가져오지 않는다. OS 설정으로 전환을 모두 끄는 규칙이 들어 있다 |

## 구현하면서 정한 것

- scan-cropper 와 iidx-rank 는 이미 가는 선 격자를 쓰고 있어 시안 없이 배치를 유지하고 토큰과 컴포넌트만 바꿨다. scan-cropper 는 `warm` 팔레트다.
- keyboard-studio 의 키캡 색은 사용자가 고른 데이터라서 토큰으로 바꾸지 않았다.
- iidx-rank 의 모바일 표 글자 6px 은 원본에서 사용자가 정한 값이라 유지했다.
- trip 의 화면 규칙은 [trip 문서](../memory/sites/trip.md)에 있다.
- 맞는 컴포넌트가 없으면 직접 만들고 Sharpening 의 토큰과 규칙으로 칠한다. 예시 화면의 칸을 채우려고 내용 없는 요소를 만들지 않는다.
- `node_modules` 안의 Sharpening 파일과 토큰 값을 고치지 않는다.
- calendar 의 그룹 색처럼 저장된 데이터인 색은 값을 바꾸지 않고 보이는 방식만 정한다.

## 바뀐 결정

| 이전 | 지금 |
| --- | --- |
| calendar 와 storage 는 글꼴 파일을 싣지 않고 Sharpening 의 글꼴 이름만 쓴다 | resume 을 뺀 모든 사이트가 Pretendard 와 JetBrains Mono 를 싣는다. 토큰은 이름만 정하고 파일을 불러오지 않아 컴퓨터마다 다르게 보인다 |
| storage 는 phosphor 아이콘을 유지한다. 전면 교체는 그때의 범위가 아니었다 | `lucide-react` 로 통일한다 |
| calendar 는 hugeicons 를 유지한다. 이유는 적혀 있지 않다 | `lucide-react` 로 통일한다 |

## 기각한 방법

- **Sharpening 소스를 `packages/` 로 옮기기**: 지금은 npm 배포본으로 충분하다. 앱을 고치면서 Sharpening 도 함께 고쳐야 하는 일이 잦아지면 다시 정한다.
- **shadcn 을 남기고 색만 바꾸기**: 디자인 시스템을 한 곳에서 관리하려는 목적에 맞지 않는다.
- **blog, calendar, storage 의 배치까지 다시 디자인하기**: 이미 Sharpening 을 쓴다. 배치는 유지하고 적용하지 않은 컴포넌트만 바꾼다.
- **토큰만 바꾸고 배치를 유지하기(trip)**: 배경의 밝기 세 단계로 나누던 화면이라 Sharpening 의 색을 넣으면 구분이 약해진다.
- **칸마다 `border-border` 로 테두리 그리기**: 이웃한 칸의 선이 두 겹이 되고 어두운 테마에서 겹친 자리가 진해진다.
- **시안을 정적 HTML 로 그리기**: 구현할 때 React 로 다시 옮기면서 어긋난다. 실제 컴포넌트로 만든다.
