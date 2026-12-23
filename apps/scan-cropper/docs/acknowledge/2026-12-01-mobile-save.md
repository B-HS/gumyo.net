# 2026-12-01 모바일 저장 방식 결정

## 사용자 결정

- workflow B(다중 에이전트 없이 pen 직접 수행)로 진행한다.
- 모바일에서 사진 앱에 저장할 수 있도록 Web Share API를 사용한다.

## 적용

- 웹/PWA는 사진 라이브러리에 직접 쓸 수 없다. `Save to Photos`는 시스템 공유 시트를 열고, 사용자가 `사진에 저장`을 선택한다.
- 모바일은 `Save to Photos`를 주 버튼, `Download file`을 보조 버튼으로 둔다. 데스크톱은 기존 `Download`를 유지하고 공유 지원 시 `Share` 보조 버튼을 둔다.
- 공유 미지원 브라우저는 기존 다운로드로 fallback한다.
- 실제 iPhone Safari 공유 시트와 사진 앱 저장, Android 공유 대상, PWA standalone 동작은 사용자가 실기기에서 확인한다.
