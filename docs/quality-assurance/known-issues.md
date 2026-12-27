# 알려진 문제

기준일: 2026-12-27. 지금도 남아 있는 문제의 목록이다. 고치면 줄을 지운다. 배포할 때와 실제 기기에서 볼 것은 [검증 문서](./verification.md), 보안에서 지킬 것은 [보안 요구사항](./security.md)에 있다.

- 사이트 문서에 이미 적힌 것은 다시 적지 않고 링크한다. 일부러 옛 앱과 다르게 한 것은 문제가 아니므로 사이트 문서에만 있다.
- `storage-03`, `calendar-02` 같은 번호는 [연동 점검](./2026-12-23-local-hub-integration.md)의 것이다. 앱의 문제 47건은 모두 새 앱에서 고쳐졌다. 2026-12-25 에 코드와 시험 이름으로 하나씩 대조했고, 화면으로 다시 재현하지는 않았다. hub 의 문제는 hub 레포에서 다룬다.
- 재현하지 않고 코드로만 본 것은 "코드로만 봤다" 고 적는다.

## 여러 사이트

- 없는 주소의 첫 HTML 에는 `lang` 이 없다. Next 의 `notFound()` 동작이고 화면은 바로 정상으로 그려진다.
- 개발 서버에서만 404 화면과 언어 전환 때 `script` 태그 경고가 난다. 운영 빌드에는 없다.
- 일부 시험은 `--parallel` 없이 한 프로세스로 묶어 돌리면 실패한다. resume, scan-cropper, storage, keyboard-studio, iidx-rank 에서 봤다. `bun run test` 로 돌린다.

## badge

- 옛 앱과 그림이 다른 곳은 [점검 문서](./2026-12-25-badge-rendering.md)의 "알려진 차이" 에 있다.

## gumyo

- Navigation API 가 없는 브라우저에서는 저장하지 않은 화면을 떠날 때 앞으로 가기나 여러 칸 이동도 한 칸 뒤로 간 것으로 다룬다.

## iidx-rank

- 관리자로 글을 열면 운영 빌드에서 React 오류 #418 이 가끔 난다(2026-12-26, 여덟 번에 한 번에서 세 번). 서버 코드를 정리하기 전에도 났고 비로그인에서는 나지 않았다. 원인을 모른다. 고치지 않기로 했다(사용자 결정 2026-12-27).
- 한 주소에서 세션 조회를 10초 이상 쉬지 않고 100번 넘게 하면 hub 가 429 로 답한다. 이미 열린 화면은 서버가 읽은 사용자로 그리고, 새로 여는 화면은 오류 안내가 나온다. 화면을 그리는 서버의 조회와 브라우저의 조회를 함께 센다.

## keyboard-studio

- `mx_switch.step` 의 출처와 라이선스를 모른다. [원본 목록](../../vendor/keyboard-studio/README.md)

## mail

- 실제 서버와 기기로 확인할 것은 [mail 문서](../memory/sites/mail.md)의 "테스트 부채" 에 있다.

## resume

- 인쇄와 뒤로 가기의 제약은 [resume 문서](../memory/sites/resume.md)에 있다.

## scan-cropper

- 404 의 HTML 에 한국어 문구가 함께 실린다. 화면과 제목은 언어에 맞다. Next 가 모든 화면의 응답에 `src/app/not-found.tsx` 를 함께 싣는 것으로 보인다. 이 파일은 [root layout 의 404](../memory/single-app/structure.md)에 필요하다.
- 색, 갱신, 번역에 남은 위험은 [scan-cropper 문서](../memory/sites/scan-cropper.md)에 있다.

## storage

- 기능의 제약은 [storage 문서](../memory/sites/storage.md)의 "남긴 것" 에 있다.
