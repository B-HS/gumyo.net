# 모바일 사진 앱 저장

## 문제

iOS Safari에서 `a[download]`로 PNG/JPG를 저장하면 파일 앱으로 내려간다. 사용자는 사진 앱(Photos)에 바로 저장되기를 원했다.

웹 플랫폼에는 사진 라이브러리에 직접 쓰는 API가 없다. 사용자 확인 없이 사진 보관함에 접근할 수 없고, PWA도 같은 제약을 받는다. 완전한 원터치 저장은 Photos 권한을 가진 네이티브 앱에서만 가능하다.

## 해결

Web Share API Level 2의 파일 공유를 쓴다.

- `navigator.canShare({ files: [file] })`가 true이면 공유를 지원한다.
- `navigator.share({ files: [file], title })`를 사용자 클릭 핸들러에서 바로 호출한다.
- iOS Safari와 홈 화면 앱에서는 시스템 공유 시트가 뜨고, `사진에 저장`(Save Image)을 선택하면 사진 앱에 들어간다.
- Android Chrome은 공유 시트에서 Photos/Files 앱을 선택한다.
- 공유 시트를 취소하면 `AbortError`로 조용히 끝낸다. 저장 성공 토스트는 띄우지 않는다. 사용자가 실제로 저장했는지 웹이 알 수 없기 때문이다.
- `navigator.canShare`가 없거나 false이면 기존 `Download`로 fallback한다.

## UI

- 모바일(거친 포인터 또는 iOS)에서 공유가 지원되면 저장 패널의 주 버튼이 `Save to Photos`가 된다. 보조 버튼은 `Download file`이다.
- 데스크톱에서는 기존 `Download PNG/JPG`를 주 버튼으로 유지하고, 공유가 지원되면 `Share` 보조 버튼을 추가한다.
- 모바일 안내 문구: 공유 시트에서 `사진에 저장`/`Photos`를 선택하면 사진 앱, `파일로 다운로드`는 파일 앱에 저장된다.
- PWA 안내 페이지에도 `Saving to Photos` 섹션을 두어 웹의 제약과 공유 시트 사용법을 설명한다.

## 대상 파일

- `src/shared/lib/share-image.ts`
- `src/shared/lib/use-share-capability.ts`
- `src/features/save-panel/save-panel.tsx`
- `src/widgets/pwa-guide/pwa-guide.tsx`
- `src/shared/i18n/messages/en.ts`, `ko.ts`, `ja.ts`

## 감지

- `isFileShareSupported()`: `navigator.share`와 `navigator.canShare`가 있고, 1바이트 PNG probe의 `canShare`가 true인지 확인한다.
- `isMobileShareContext()`: iOS UA, iPadOS의 Macintosh+touch, 또는 `(pointer: coarse)`를 확인한다.
- `useShareCapability()`는 `useSyncExternalStore`로 서버 스냅샷 `{ supported: false, mobile: false }`을 쓰고, 클라이언트에서 한 번 감지해 캐시한다. effect에서 setState하지 않아 React Compiler 린트를 통과한다.

## 검증

- `test-share.ts`가 `page.addInitScript`로 `navigator.canShare`/`navigator.share`를 모킹한다.
- 데스크톱: 주 `Download PNG` 유지, 보조 `Share` 클릭 시 `navigator.share`에 `sample-photo-scan.png`, `image/png`, 약 2MB 파일이 전달되고 다운로드 이벤트는 0건.
- 모바일 iPhone UA + coarse pointer: 주 `Save to Photos` 클릭 시 같은 파일이 공유되고, 보조 `Download file`이 있으며 다운로드 이벤트는 0건.
- 기존 flagship·refinements·PWA guide·PWA/SEO 회귀 통과, 콘솔·페이지 오류 0건.
- 라이브 `https://photo.hyns.dev`에서 `test-share-live`로 데스크톱 Share·모바일 Save to Photos가 2MB PNG를 공유하고 다운로드 0건임을 확인했다.
- 실제 iPhone Safari의 시스템 공유 시트와 `사진에 저장` 동작은 실기기에서 확인해야 한다. Playwright는 Web Share API를 모킹할 뿐 iOS 공유 시트를 열지 못한다.

## 남은 위험

- iOS 버전과 홈 화면 앱 상태에 따라 공유 시트 항목 이름이 다를 수 있다. `사진에 저장`이 보이지 않으면 `파일로 다운로드` 후 파일 앱에서 사진 앱으로 이동해야 한다.
- `navigator.canShare`가 false인 구형 브라우저는 기존 다운로드 경로만 제공한다.
- 공유 시트는 사용자 확인이 필요하다. 웹에서 사진 앱에 조용히 저장하는 것은 불가능하다.
- 매우 큰 이미지는 공유 대상 앱의 파일 크기 제한에 걸릴 수 있다.
