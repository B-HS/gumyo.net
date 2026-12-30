# 휴대폰에서 창의 스크롤 막대를 끌면 끊긴다

기록일: 2026-12-28. 상태: 고침. 실제 아이폰에서 확인하기 전이다.

## 증상

iOS 에서 trender 를 볼 때 오른쪽의 스크롤 막대(`VirtualScroll`)가 부드럽게 움직이지 않는다.

![고치기 전과 고친 뒤](./images/2026-12-28-page-scrollbar-touch-drag.png)

동작을 설명하려고 그린 그림이다. 화면 캡처가 아니다.

## 원인

코드를 읽어 찾았다. 아이폰에서 재지는 않았다. `PageScrollTools` 가 쓰는 `@sharpening/core` 1.1.0 의 `VirtualScroll` `mode='window'` 에 네 가지가 겹쳐 있다.

1. 막대에 `touch-action: none` 이 없다. iOS 는 막대를 끄는 손가락을 화면 스크롤로 받아 `pointercancel` 을 보내므로 끌기가 곧 끊기고, 화면은 손가락과 반대쪽으로 움직인다.
2. 끄는 동안 `window.scrollTo({ behavior: 'auto' })` 를 부른다. `auto` 는 CSS 를 따르는데 `@sharpening/css/reset.css` 가 `html` 에 `scroll-behavior: smooth` 를 준다. 움직일 때마다 부드러운 스크롤이 새로 시작돼 손가락보다 늦는다. 데스크톱도 같다.
3. 끌기 시작한 자리에 지금의 문서 높이를 곱한다. trender 의 목록은 끝에 닿으면 다음 쪽을 붙이므로, 높이가 늘어난 순간 화면이 한꺼번에 아래로 뛰고 다시 다음 쪽을 부른다.
4. 막대의 폭이 6px 라 손가락으로 잡기 어렵다.

## 해결

- `src/shared/ui/scrollbar.client.tsx` 가 막대를 끄는 일을 맡는다. 막대의 모양, 크기, 숨기기는 `VirtualScroll` 이 그대로 한다.
- 막대에 `touch-action: none` 을 주고 `behavior: 'instant'` 로 옮긴다. 문서 높이가 바뀌면 그때의 손가락과 화면의 자리에서 다시 잰다.
- 터치 기기에서는 막대를 잡는 자리를 왼쪽으로 16px 넓힌다. 보이는 크기는 같다.
- `tests/shared/ui/scrollbar.test.tsx` 가 옮긴 거리, 바로 옮기는지, 끄는 동안 높이가 늘었을 때를 확인한다.

`PageScrollTools` 를 쓰는 사이트에 모두 적용된다. Sharpening 이 이 네 가지를 고치면 이 조각을 지우고 `VirtualScroll` 로 되돌린다. 2026-12-30 부터 칸의 막대도 같은 조각이 끈다. 목록이 늘거나 줄의 높이를 다시 재면 직전의 손가락 자리에서 이어 잰다.

## 아이폰에서 볼 것

- 막대를 잡고 위아래로 끌면 손가락을 따라오고 도중에 끊기지 않는다.
- 막대를 끝까지 끌어 다음 쪽이 붙어도 화면이 뛰지 않는다.
- 막대 밖을 쓸어 넘기는 평소의 스크롤이 그대로다.
