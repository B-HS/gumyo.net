# Sharpening 적용 방향

기록일: 2026-12-23

## 사용자 결정

- Sharpening 이 없는 앱은 옮기면서 적용한다. 순서는 **프로젝트 분석 → 시안 확인 → 구현** 이다.
- 화면을 그대로 옮길 필요는 없다. Sharpening 으로 더 잘 보여 줄 수 있으면 바꾼다. 필요하면 b-hub Rust 버전의 API 도 늘리고, 그만큼 테스트한다.
- badge, luck, trender, keyboard-studio, trip 의 시안을 승인했다.
- resume 는 제출용 이력서다. 배치를 유지하고 토큰만 바꾼다. Sharpening 의 화면 규칙을 적용하지 않는다.
- trip 과 iidx-rank 의 `docs/DESIGN.md` 는 다른 제품의 문서여서 삭제했다.

## 구현하면서 정한 것

- scan-cropper 와 iidx-rank 는 이미 가는 선 격자를 쓰고 있어 시안 없이 배치를 유지하고 토큰과 컴포넌트만 바꿨다. scan-cropper 는 `warm` 팔레트다.
- keyboard-studio 의 키캡 색은 사용자가 고른 데이터라서 토큰으로 바꾸지 않았다.
- iidx-rank 의 모바일 표 글자 6px 은 원본에서 사용자가 정한 값이라 유지했다.
- trip 의 화면 규칙은 앱의 [ADR-0042](../../apps/trip/docs/acknowledge/0042-sharpening-design-system.md) 에 있다.

## 기각한 방법

- **Sharpening 소스를 `packages/` 로 옮기기**: 지금은 npm 배포본으로 충분하다. 앱을 고치면서 Sharpening 도 함께 고쳐야 하는 일이 잦아지면 다시 정한다.
- **shadcn 을 남기고 색만 바꾸기**: 디자인 시스템을 한 곳에서 관리하려는 목적에 맞지 않는다.
- **blog, calendar, storage 다시 디자인하기**: 이미 Sharpening 을 쓴다.
