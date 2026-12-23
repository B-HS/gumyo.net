# 2026-12-01 모바일 사진 앱 저장

## 범위

- iOS/Android에서 `Download`가 사진 앱이 아니라 파일 앱으로 내려가는 문제를 Web Share API로 보완.
- 모바일 주 버튼 `Save to Photos`, 보조 `Download file`; 데스크톱 `Download` 유지 + `Share` 보조.
- PWA 안내 페이지에 `Saving to Photos` 섹션 추가.

## 결과

- `navigator.canShare({ files })`와 `navigator.share({ files })`로 시스템 공유 시트를 연다. iOS는 공유 시트의 `사진에 저장`, Android는 Photos/Files 선택으로 저장한다.
- 웹/PWA가 사진 라이브러리에 직접 쓰는 것은 불가능하며, 사용자 확인이 필요하다. 이 제약을 UI와 PWA 안내에 명시했다.
- 공유 취소는 `AbortError`로 조용히 끝내고, 공유 실패만 토스트로 알린다. 공유 성공 토스트는 띄우지 않는다.
- 모바일 감지는 iOS UA/iPadOS touch/`(pointer: coarse)`를 쓰고, capability는 `useSyncExternalStore`로 한 번만 계산한다.
- 공유 미지원 브라우저는 기존 `Download`로 fallback한다.

## 검증

- `test-share.ts`: Web Share API를 모킹해 데스크톱 `Share`와 모바일 `Save to Photos`가 `sample-photo-scan.png`(image/png, 약 2MB)를 공유하는지 확인. 다운로드 이벤트 0건.
- 기존 flagship·refinements·PWA guide·PWA/SEO 회귀 통과.
- `bun test` 35 pass, typecheck·lint·format:check 통과.
- `bun run build` 성공, PWA 자산 34개.
- 라이브 `https://photo.hyns.dev`에서 `test-share-live`로 데스크톱 Share·모바일 Save to Photos가 2MB PNG를 공유하고 다운로드 0건임을 확인했다.
- 실제 iPhone Safari 공유 시트와 `사진에 저장`은 실기기에서 확인해야 한다.

## 관련 문서

- `docs/memory/mobile-saving.md`
- `docs/quality-assurance/scanframe.md`
- `docs/PROCESS.md`

## Git·배포

- `dev`에 모바일 저장 커밋 `d9f5d43`을 만들고 `prod`로 fast-forward한 뒤 push했다.
- `photo.hyns.dev`에 배포(`dpl_B1aMWJmTrtE5YSmrmQg447dTkYMP`)했고, 라이브 share·PWA/SEO·guide E2E를 통과했다.
