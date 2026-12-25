# 파일 올리기와 이미지

기준일: 2026-12-25. 파일 고르기, 끌어 놓기, 이미지 검사, 저장, 업로드 서버, 이미지 주소, 내려받기를 공통 코드로 합치는 작업 문서다. 새 파일의 이름은 [structure.md](../structure.md) 의 공통 파일 이름표를 따른다.

조사 결과를 레포의 코드와 대조해서 썼다. 빌드와 테스트는 실행하지 않았다. 화면으로 확인할 것은 체크박스에 적었다. 원본 경로는 병합하기 전의 `apps/` 기준이다.

## 만드는 순서

1. `src/shared/constants/file-size.ts`, `src/shared/lib/image-file.ts`, `src/shared/server/object-storage.ts`, `src/shared/ui/file-picker-input.tsx`, `src/shared/hooks/use-file-drop.ts`, `src/shared/lib/download-blob.ts`, `src/shared/lib/format-file-size.ts`
2. `src/shared/api` 의 오류 클래스와 fetch. API 클라이언트 작업에서 만든다
3. `src/entities/upload` 의 세 파일과 `src/features/image-field/image-field.tsx`
4. `src/shared/lib/image` 의 두 파일, `src/entities/blog-image`, `src/features/image-tile/image-tile.tsx`

2번의 오류 클래스는 `code`, `status`, 서버가 준 `message` 를 모두 가져야 한다. trip 은 `message` 의 번역 키로 안내하고 iidx-rank 는 `code` 로 문구를 고른다. 하나라도 버리면 업로드 실패 안내가 깨진다.

옮긴 테스트는 `tests/` 아래의 같은 레이어 폴더에 둔다.

## 바이트 단위 상수

새 파일: `src/shared/constants/file-size.ts`

원본:

- `apps/iidx-rank/src/entities/file/file.dto.ts`
- `apps/iidx-rank/src/entities/board/board.dto.ts`
- `apps/iidx-rank/src/shared/constants/eamusement.ts`
- `apps/iidx-rank/src/shared/constants/eamusement-display.ts`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`
- `apps/trip/shared/constant/upload.ts`
- `apps/blog/features/editor/editor.constant.ts`
- `apps/blog/features/log/log-feed.constant.ts`
- `apps/storage/entities/drive/upload.ts`

모양:

```ts
export const BYTES_PER_KILOBYTE = 1024, BYTES_PER_MEGABYTE = 1024 ** 2, BYTES_PER_GIGABYTE = 1024 ** 3
```

사이트마다 다른 값: 없다. 사이트의 상한은 이 상수를 곱해 사이트 폴더에서 만든다.

scan-cropper 와 keyboard-studio 에도 `1024 * 1024` 를 직접 적은 곳이 있다. 사이트를 옮길 때 이 상수로 바꾼다.

확인할 것:

- [x] 옮긴 뒤의 상한이 이전과 같다: blog 이미지 10MB, iidx-rank 프로필 2MB, 게시판 이미지 4MB, 기록 파일 2MB, trip 3MB
- [x] iidx-rank 의 안내에 나오는 숫자는 상한에서 계산한 값이다
- [x] blog 와 trip 은 10MB 와 3MB 가 문구에 적혀 있다. 상한을 바꾸면 문구도 함께 고친다

## 숨긴 파일 선택 입력

새 파일: `src/shared/ui/file-picker-input.tsx`

원본:

- `apps/blog/features/editor/editor-image-upload-button.client.tsx`
- `apps/blog/features/editor/markdown-editor.client.tsx`
- `apps/blog/features/editor/use-image-upload.ts`
- `apps/blog/features/log/log-composer.client.tsx`
- `apps/iidx-rank/src/widgets/eamusement-import/eamusement-import-upload.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-toolbar.tsx`
- `apps/keyboard-studio/widgets/studio-header.tsx`
- `apps/scan-cropper/src/widgets/document-scanner/document-scanner.tsx`
- `apps/storage/widgets/storage/storage-layout.tsx`
- `apps/trip/features/editor/rich-editor.tsx`
- `apps/trip/features/profile/profile-image-field.tsx`
- `apps/trip/features/trip-editor/booking-attachments-field.tsx`
- `apps/trip/features/trip-editor/share-panel.tsx`

모양:

속성은 `src/shared/ui/file-picker-input.tsx` 의 `FilePickerInputProps` 가 기준이다.

합치는 것은 숨긴 입력, 파일 목록 복사, 값 비우기, 빈 선택 무시다. 여는 버튼은 합치지 않는다. 버튼이 놓이는 자리가 막대, 셀, 도구 모음으로 모두 다르다. 쓰는 쪽이 `ref.current?.click()` 으로 연다.

사이트마다 다른 값:

- `accept`, `multiple`, `disabled`, `id`
- 파일 하나만 쓰는 곳은 `onSelect` 에서 첫 파일을 쓴다
- 파일을 고른 뒤의 처리. 기록 JSON 검증, 여행 JSON 해석, 본문 자리 표시 삽입은 원래 사이트에 남긴다

확인할 것:

- [x] 파일 목록을 배열로 복사한 다음 값을 비운다. 순서가 바뀌면 목록이 함께 비워진다
- [x] 같은 파일을 연달아 두 번 고를 수 있다
- [x] 선택 창을 취소하면 `onSelect` 가 불리지 않는다
- [x] 입력은 `hidden` 으로 숨긴다. `className` 을 받지 않아 숨김이 풀리지 않는다
- [x] iidx-rank 의 프로필 사진 버튼과 기록 파일 버튼에 형식과 용량 안내가 `aria-describedby` 로 이어진다. 입력을 `hidden` 으로 바꾸면 입력에 붙어 있던 설명이 보조기기에서 사라지기 때문이다
- [x] iidx-rank 의 기록 파일 버튼 이름에 `settings.eamusementFileLabel` 문구가 들어간다
- [x] `FieldLabel` 이 가리키는 `id` 는 입력에 두고, 버튼에는 `aria-labelledby` 로 라벨을 잇는다
- [x] 처리 중에는 입력도 `disabled` 다. 라벨을 눌러도 선택 창이 열리지 않는다
- [x] blog 편집기의 두 입력은 `accept='image/*'` 대신 이미지 규칙의 형식 목록을 쓴다
- [x] blog 편집기는 선택 창을 열기 전에 커서 자리를 기억하고, 고른 뒤 그 자리에 이미지를 넣는다
- [x] scan-cropper 는 불러오는 중에 선택 창을 열지 않는다

## 파일 끌어 놓기

새 파일: `src/shared/hooks/use-file-drop.ts`

원본:

- `apps/scan-cropper/src/features/photo-dropzone/photo-dropzone.tsx`
- `apps/storage/features/storage/drop-zone.tsx`

모양:

```ts
useFileDrop({ onDrop, isDisabled }: { onDrop: (files: File[]) => void; isDisabled?: boolean }): { isDragging: boolean; dropTargetProps: Pick<ComponentProps<'div'>, 'onDragEnter' | 'onDragOver' | 'onDragLeave' | 'onDrop'> }
```

깊이를 세지 않고 마지막으로 들어간 요소를 기억한다. 나간 요소가 그것과 같을 때만 끌기를 끝낸다. 끄는 동안에는 `window` 의 `dragenter` 도 들어, 가리키던 자식이 사라진 뒤 영역 밖으로 나가도 상태가 남지 않는다.

상태와 이벤트 처리만 합친다. 화면은 각각 `src/features/scan-cropper/photo-dropzone/photo-dropzone.tsx` 와 `src/features/storage/drop-zone/drop-zone.tsx` 에 남긴다. scan-cropper 는 빈 화면 자체가 놓는 자리이고, storage 는 목록 위에 덮개를 띄운다.

사이트마다 다른 값:

- scan-cropper 는 불러오는 동안 `isDisabled` 를 넘기고 첫 파일만 쓴다
- storage 는 놓은 파일을 모두 쓴다

확인할 것:

- [x] `preventDefault` 는 막힌 상태이거나 파일이 아닌 것을 끌어도 항상 부른다. 부르지 않으면 브라우저가 놓은 파일이나 링크로 이동한다
- [x] `dropEffect` 는 평소에 `copy`, 막힌 상태에서 `none` 이다
- [x] `isDragging` 과 `onDrop` 은 `dataTransfer.types` 에 `Files` 가 있을 때만 반응한다
- [x] 놓은 파일이 없으면 `onDrop` 을 부르지 않는다
- [x] 끄는 동안 `isDisabled` 로 바뀌면 끌기 상태가 처음으로 돌아간다
- [x] storage 목록에서 자식 요소 사이를 지나도 덮개가 깜빡이지 않는다
- [ ] storage 목록이 끄는 도중에 다시 그려져도 덮개가 남지 않는다. 가리키던 요소가 사라진 직후 브라우저 창 밖으로 바로 나가는 경우는 실제 파일을 끌어 확인한다
- [x] storage 의 썸네일을 끌었을 때 덮개가 뜨지 않는다. 브라우저에서 확인하고, 뜨면 `text/uri-list` 도 함께 본다
- [x] storage 에서 항목을 폴더로 끌어 옮기는 동작이 그대로 된다
- [x] scan-cropper 화면의 `aria-busy` 가 남아 있다

scan-cropper 화면을 옮길 때 `Loader2` 는 Sharpening 의 `Spinner` 로 바꾸고 번역한 `label` 을 넘긴다. 직접 그린 모서리 표시와 제목은 `Empty` 의 `hasReticle`, `icon`, `title`, `description`, `action` 으로 바꿀 수 있다. 제목이 작아지므로 화면을 보고 정한다.

## 이미지 파일 규칙

새 파일: `src/shared/lib/image-file.ts`

원본:

- `apps/iidx-rank/src/entities/file/file-signature.ts`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx`
- `apps/iidx-rank/src/widgets/board-editor/board-post-form.tsx`
- `apps/iidx-rank/src/features/rich-text-editor/rich-text-editor.tsx`
- `apps/trip/shared/lib/upload-validation.ts`
- `apps/trip/shared/constant/upload.ts`
- `apps/blog/features/editor/validate-image-file.ts`
- `apps/blog/features/editor/editor.constant.ts`
- `apps/blog/features/log/log-composer.client.tsx`
- `apps/blog/features/log/log-feed.constant.ts`

모양:

```ts
type ImageMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'image/avif'
type ImageFileRule = { maxBytes: number; mimeTypes: readonly ImageMime[] }
getImageFileIssue(file: Pick<File, 'size' | 'type'>, rule: ImageFileRule): 'empty' | 'unsupportedType' | 'tooLarge' | null
detectImageMime(bytes: Uint8Array): ImageMime | null
const IMAGE_EXTENSION_BY_MIME: Record<ImageMime, ImageExtension>
const IMAGE_MIME_BY_EXTENSION: Record<ImageExtension, ImageMime>
```

`ImageMime` 과 확장자 타입은 손으로 적지 않고 `IMAGE_EXTENSION_BY_MIME` 에서 유도한다.

사이트마다 다른 값:

| 쓰는 곳 | 상한 | 형식 | 규칙을 두는 파일 |
| --- | --- | --- | --- |
| blog 편집기와 로그 | 10MB | jpeg, png, webp, gif | `src/entities/blog-image/blog-image.schema.ts` |
| iidx-rank 프로필 | 2MB | jpeg, png, webp | `src/entities/iidx-rank/file/file.dto.ts` |
| iidx-rank 게시판 | 4MB | jpeg, png, webp, gif | `src/entities/iidx-rank/file/file.dto.ts` |
| trip | 3MB | 위 네 가지와 avif | `src/shared/trip/constants/upload.ts` |

- 문구는 사이트가 정한다. 공통 함수는 이유만 돌려준다.
- 게시판 본문의 이미지 개수 제한은 편집기에 남긴다.
- 검사 순서는 빈 파일, 형식, 크기로 맞춘다. blog 와 iidx-rank 의 순서와 같다.

확인할 것:

- [x] 고르자마자 브라우저에서 검사한다. trip 은 세 위젯이 함께 쓰는 `useUploadImage` 안에서 한다
- [x] 브라우저 검사는 안내를 위한 것이다. 서버는 크기와 바이트를 다시 검사한다
- [x] 빈 파일 문구가 blog 와 iidx-rank 에 있다. iidx-rank 는 세 언어를 모두 넣는다
- [x] PNG 는 앞 8바이트, GIF 는 앞 6바이트로 판별한다. trip 테스트의 4바이트 표본을 늘린다
- [x] AVIF 는 앞 4바이트 다음에 오는 `ftypavif` 로 판별하고 테스트가 있다
- [x] 바이트로 판별하지 못한 경우와 허용하지 않는 형식을 나눈다. trip 은 두 문구가 다르다
- [x] iidx-rank 의 `ImageExtensionSchema` 는 형식 표 전체가 아니라 `FILE_UPLOAD_RULES` 의 형식에서 만든다. avif 가 섞이지 않게 하려는 것이다
- [x] `apps/iidx-rank/src/entities/file/__tests__/file.dto.test.ts` 가 표 전체를 도는 부분을 규칙의 형식만 돌게 고쳤다
- [x] iidx-rank 게시판은 이유별 문구(형식, 크기, 개수)를 그대로 보여 준다. 서버가 거절한 경우에도 `PAYLOAD_TOO_LARGE` 와 `UNSUPPORTED_MEDIA_TYPE` 을 같은 문구로 바꾼다
- [x] blog 편집기에서 svg, heic, avif 를 고르면 올리기 전에 안내한다. 업로드 서버는 blog 이미지로 네 형식만 받는다
- [x] 쓰는 곳이 없는 `UPLOAD_MAX_SIZE_LABEL` 을 지웠다
- [x] `UPLOAD_KINDS` 와 `UPLOAD_ATTACHMENT_KINDS` 는 DB 값이다. `src/shared/trip/constants/upload.ts` 에 그대로 옮긴다
- [x] 옮긴 테스트가 통과한다: `apps/iidx-rank/src/entities/file/__tests__/file-signature.test.ts`, `apps/trip/tests/shared/upload-validation.test.ts`

## 파일 저장소 클라이언트

새 파일: `src/shared/server/object-storage.ts`. 설정은 `src/shared/iidx-rank/server/storage.ts` 와 `src/shared/trip/server/storage.ts` 에 둔다.

원본:

- `apps/iidx-rank/src/shared/server/r2.ts`
- `apps/trip/shared/lib/r2.ts`

모양:

```ts
createObjectStorage(config: { bucketUrl: string; accessKeyId: string; secretAccessKey: string }): ObjectStorage
type ObjectStorage = { put: (key: string, body: ArrayBuffer, options: { contentType: string; cacheControl?: string }) => Promise<void>; get: (key: string) => Promise<Response>; delete: (key: string) => Promise<void> }
```

iidx-rank 가 쓰는 `aws4fetch` 로 만들고 `@aws-sdk/client-s3` 는 뺀다.

사이트마다 다른 값:

- iidx-rank 는 버킷까지 든 주소 하나를 받는다. trip 은 계정과 버킷 이름을 따로 받으므로 두 값을 이어 `bucketUrl` 을 만든다.
- `getIidxStorage()` 와 `getTripStorage()` 는 설정이 없으면 `null` 을 돌려준다. `createObjectStorage` 는 항상 객체를 돌려준다.
- 공개 주소를 만드는 `toPublicUrl` 은 trip 에만 있다. trip 설정 파일에 남긴다.
- `cacheControl` 은 iidx-rank 만 1년 `immutable` 을 넘긴다. trip 은 비워 둔다. trip 은 공개 주소를 그대로 주므로 긴 값을 붙이면 지운 예약 첨부가 오래 열린다.

확인할 것:

- [x] trip 은 공개 주소까지 다섯 값이 모두 있을 때만 업로드를 켠다. 프로필 설정, 여행 편집, 글쓰기, 글 수정 화면이 이 판정을 읽는다
- [x] 저장소가 설정되지 않은 trip 에서도 링크 첨부와 이미지 지우기는 된다
- [x] 클라이언트를 사이트마다 한 번만 만든다
- [x] 5xx 와 429 응답은 두 번까지 다시 시도한다
- [x] 연결이 끊긴 경우도 다시 시도한다. `aws4fetch` 는 응답 상태만 보고 다시 시도하므로 이 파일에서 감싼다
- [x] 없는 객체를 지우면 성공으로 본다. 그 밖의 삭제 실패는 반드시 던진다. trip 은 실패하면 DB 행을 남겨 정리 작업이 다시 시도한다
- [x] `server-only` 를 가져온다
- [x] iidx-rank 의 읽기 route 가 이전과 같은 `Cache-Control` 을 보낸다
- [x] trip 의 결정 문서 `apps/trip/docs/acknowledge/0026-r2-server-upload.md` 를 합칠 때 라이브러리가 바뀐 사실을 적는다 (`docs/memory/sites/trip.md` 에 적었다)

## 이미지 저장 절차

새 파일: `src/entities/upload/store-uploaded-image.server.ts`

원본:

- `apps/iidx-rank/src/entities/file/file.server.ts`
- `apps/iidx-rank/src/app/api/files/route.ts`
- `apps/trip/app/api/uploads/route.ts`

모양:

```ts
storeUploadedImage<Row>(input: { file: File; rule: ImageFileRule; storage: ObjectStorage; cacheControl?: string; shouldMatchDeclaredType?: boolean; createKey: (mime: ImageMime) => string; isRateLimited: () => Promise<boolean>; insertRecord: (object: { key: string; mime: ImageMime; size: number }) => Promise<Row> }): Promise<{ ok: true; row: Row } | { ok: false; reason: UploadFailureReason }>
type UploadFailureReason = 'EMPTY' | 'TOO_LARGE' | 'UNSUPPORTED_TYPE' | 'CONTENT_MISMATCH' | 'RATE_LIMITED' | 'STORAGE_UNAVAILABLE'
```

순서는 빈 파일과 크기 검사, 바이트 판별, 개수 제한, 저장, 기록이다. 저장하는 형식과 확장자는 브라우저가 적은 값이 아니라 판별한 값을 쓴다.

사이트마다 다른 값:

- 기록하는 표. iidx-rank 는 `uploaded_file`, trip 은 `trip_upload` 다
- 키 형식. iidx-rank 는 `용도/uuid.확장자`, trip 은 `uploads/종류/연도/uuid.확장자` 다
- 시간당 개수 제한. 두 사이트 모두 30개다. 값은 사이트 상수로 둔다
- `shouldMatchDeclaredType`. trip 은 `true` 를 넘겨, 적힌 형식과 내용이 다르면 거절한다. iidx-rank 는 넘기지 않는다. 확장자가 틀린 정상 이미지를 판별한 형식으로 저장한다

route 는 `src/app/sites/iidx-rank/api/uploads/route.ts` 와 `src/app/sites/trip/api/uploads/route.ts` 에 따로 둔다. 실패 이유는 route 가 응답으로 바꾼다.

| 이유 | iidx-rank 상태 | trip 상태 | trip 문구 키 |
| --- | --- | --- | --- |
| `EMPTY` | 400 | 400 | `validation.uploadEmpty` |
| `TOO_LARGE` | 413 | 400 | `validation.uploadTooLarge` |
| `UNSUPPORTED_TYPE` | 415 | 400 | `validation.uploadUnsupportedType` |
| `CONTENT_MISMATCH` | 415 | 400 | `validation.uploadContentMismatch` |
| `RATE_LIMITED` | 429 | 429 | `error.rateLimited` |
| `STORAGE_UNAVAILABLE` | 503 | 503 | 옮길 때 정한다 |

두 route 가 갖출 것:

- [x] 로그인한 사용자의 요청만 받고, `trusted-origin.ts` 로 요청 출처를 확인한다
- [x] 본문을 읽기 전에 `Content-Length` 로 상한을 확인한다. 상한은 가장 큰 규칙에 multipart 여유 64KB 를 더한 값이다
- [x] multipart 요청만 받고, 파일과 용도를 Zod 로 검사한다
- [x] 저장소 설정이 없으면 503 으로 거절한다
- [x] 응답은 공통 봉투를 쓴다

확인할 것:

- [x] 크기 검사를 통과한 뒤에만 파일을 메모리로 읽는다
- [x] trip 은 픽셀 수도 검사한다. `next.config.ts` 의 `IMAGE_MAX_INPUT_PIXELS`(1,250만)를 넘으면 거절하고 세 언어의 문구를 넣는다. sharp 의 `metadata()` 로 읽으면 그림을 풀지 않는다. 이유는 [구조 문서](../structure.md)의 9단계에 있다 (상한은 5천만 화소로 정했다. 1,250만을 넘는 그림은 줄이지 않고 원본을 보낸다)
- [x] 기록에 실패하면 저장한 객체를 지우고 원래 오류를 던진다
- [x] 객체 삭제까지 실패해도 원래 오류가 가려지지 않는다
- [x] trip 의 빈 파일 안내와 내용이 다른 파일의 안내가 그대로 나온다
- [ ] `RATE_LIMITED` 와 `STORAGE_UNAVAILABLE` 의 문구가 두 사이트의 세 언어에 모두 있다
- [x] nginx 의 본문 상한이 4MB 와 여유분보다 크다. nginx 가 먼저 거절하면 JSON 이 아닌 응답이 와서 문구를 고를 수 없다
- [x] 규칙을 10MB 가까이 올릴 때는 `proxyClientMaxBodySize` 도 올린다. proxy 를 거친 본문은 기본 10MB 까지만 전달되고 나머지는 오류 없이 잘린다
- [x] iidx-rank 의 `isOwnedFile` 과 `deleteUploadedFile` 은 `src/entities/iidx-rank/file/file.server.ts` 에 남아 있다

trip 의 정리 작업(`purgeOrphanedUploads`, `apps/trip/entities/trip/trip.repository.ts`)은 24시간이 지난 업로드 가운데 쓰이지 않는 것을 지운다. 쓰는 곳은 `apps/trip/entities/trip/trip.upload-reference.ts` 한 곳에서 판단한다. 게시글 본문을 세지 않던 결함은 2026-12-25 에 고쳤다. 옮길 때 이 조건과 테스트를 함께 옮긴다. [기록](../../../../apps/trip/docs/bug/2026-12-25-upload-purge-deletes-post-images.md)

- [x] 게시글 본문에 있는 이미지는 24시간이 지나도 지워지지 않는다. 본문의 주소를 확인하거나 `post` 종류를 후보에서 뺀다
- [ ] 이미 사라진 본문 이미지가 있는지 확인했다

## 자체 업로드 API 로 보내기

새 파일: `src/entities/upload/upload.api.ts`

원본:

- `apps/iidx-rank/src/entities/file/file.api.ts`
- `apps/trip/entities/upload/upload.api.ts`
- `apps/trip/entities/upload/upload.type.ts`
- `apps/trip/entities/upload/upload.query.ts`

모양:

```ts
type UploadedImage = { id: string; url: string }
uploadImage<Purpose extends string>(file: File, purpose: Purpose, schema?: z.ZodType<UploadedImage>): Promise<UploadedImage>
```

두 사이트 모두 `POST /api/uploads` 에 `file` 과 `purpose` 를 보낸다. 도메인이 다르므로 `proxy.ts` 가 각 사이트의 route 로 보낸다. `UploadedImage` 는 기본 스키마에서 `z.infer` 로 유도한다.

사이트마다 다른 값:

- `purpose`. 부르는 쪽이 `satisfies FilePurpose` 또는 `satisfies UploadKind` 로 고정한다
- `schema`. iidx-rank 는 `id` 를 `FileKeySchema` 로, `url` 을 `/api/files/` 접두사로 검사하는 스키마를 넘긴다
- 실패 안내. trip 의 `useUploadImage` 는 `src/entities/trip/upload/upload.query.ts` 에 남기고 이 함수를 부른다. 오류의 번역 키로 알림을 띄우는 일은 trip 에만 있다

확인할 것:

- [x] trip 의 필드 이름을 `kind` 에서 `purpose` 로 바꿨다. 보내는 쪽과 route 를 함께 고친다
- [x] iidx-rank 의 응답 필드를 `key` 에서 `id` 로 바꿨다. 프로필 폼은 `uploaded.id` 를 `avatarKey` 에 넣는다
- [x] iidx-rank 는 응답을 받자마자 키 형식과 주소를 검사한다. 저장할 때로 미루면 폼에 그 오류를 보일 자리가 없다
- [x] iidx-rank 의 읽기 주소 `/api/files/<키>` 는 바꾸지 않는다. 저장된 게시글 본문에 들어 있다
- [x] `FormData` 를 보낼 때 `Content-Type` 을 직접 적지 않는다
- [x] 여러 장을 올릴 때 한 장이 실패해도 나머지는 들어간다
- [x] `apps/iidx-rank/docs/COMMUNITY.md` 의 업로드 설명을 새 주소로 고쳤다 (하지 않음: `apps/` 의 문서는 고치지 않는다)

## 이미지 한 장 설정 필드

새 파일: `src/features/image-field/image-field.tsx`

원본:

- `apps/trip/features/profile/profile-image-field.tsx`
- `apps/iidx-rank/src/widgets/profile-settings/profile-settings-form.tsx` 의 프로필 사진 부분

모양:

속성은 `src/features/image-field/image-field.tsx` 의 `ImageFieldProps` 가 기준이다.

Sharpening 의 `Field`, `FieldLabel`, `FieldDescription`, `Button` 과 공통 `file-picker-input.tsx` 로 만든다. `id` 는 안에서 `useId` 로 만든다.

사이트마다 다른 값:

- `preview`. trip 은 아바타와 3:1 대문 이미지, iidx-rank 는 공통 `user-avatar.tsx` 를 넣는다
- `selectLabel`. 올리는 중의 문구도 부르는 쪽이 바꿔 넘긴다
- `hint`. iidx-rank 는 형식과 용량 안내, trip 은 저장소가 꺼져 있다는 안내를 넘긴다
- `isSelectDisabled` 와 `canRemove`. 올리는 중에는 두 사이트 모두 둘 다 막는다. 늦게 끝난 업로드가 지우기를 덮지 않게 하려는 것이다
- 값 보관. trip 은 유지, 삭제, 새 파일의 세 상태이고 iidx-rank 는 폼 값 `avatarKey` 다. 합치지 않는다

확인할 것:

- [x] trip 은 저장소가 꺼져 있어도 기존 이미지를 지울 수 있다. 지우기 버튼은 `canRemove` 만 본다
- [x] 지울 이미지가 없으면 버튼을 숨기지 않고 끈다. iidx-rank 는 지금 숨기므로 화면이 달라진다
- [x] 올리기 버튼에 라벨과 안내가 `aria-labelledby` 와 `aria-describedby` 로 이어진다
- [ ] 아바타는 버튼이 옆에, 대문은 아래에 온다. 분기 없이 줄바꿈으로 처리하고 390px 에서 확인한다
- [x] iidx-rank 의 이름을 고치면 미리보기의 머리글자도 바뀐다
- [x] trip 은 올리는 중에 저장 버튼을 막는다. 막지 않으면 새 이미지가 빠진 채 저장된다
- [x] trip 에서 이미지만 바꿔도 저장하지 않은 변경 경고가 뜬다

## hub 업로드 서버로 보내기

새 파일: `src/entities/upload/send-to-upload-server.ts`

원본:

- `apps/blog/entities/image.client.ts`
- `apps/storage/entities/drive/upload.ts`

모양:

```ts
sendToUploadServer(input: { uploadUrl: string; ticket: { assetId: string | number; s3Key: string; uploadToken: string }; file: File; onProgress?: (percent: number) => void }): Promise<UploadServerResult>
type UploadServerResult = { ok: true; url?: string } | { ok: false; reason: 'network' | 'invalidResponse' } | { ok: false; reason: 'rejected'; status: number; message?: string }
```

storage 의 `XMLHttpRequest` 전송을 바탕으로 한다. 두 사이트가 같은 필드 `file`, `assetId`, `s3Key`, `uploadToken` 을 보낸다. 이 함수는 실패를 던지지 않고 돌려준다. 사이트별 어댑터가 같은 파일의 `toUploadError` 로 공통 오류로 바꿔 던진다.

사이트마다 다른 값:

| 항목 | blog | storage |
| --- | --- | --- |
| 어댑터 | `src/entities/blog-image/blog-image.api.ts` | `src/entities/drive/drive.upload.ts` |
| 준비 요청 | `/api/blog/images/prepare` | `/api/drive/assets/prepare` |
| 준비 본문 | 없음 | 파일 정보, 폴더, 해시 |
| 보낼 주소 | 준비 응답의 `uploadUrl` | 환경변수의 주소와 `/upload` |
| 성공 응답의 `url` | 반드시 있어야 한다 | 없다 |
| 진행률 | 쓰지 않는다 | 쓴다 |

확인할 것:

- [x] storage 는 준비 요청에 SHA-256 해시를 넣는다. hub 가 중복 파일을 가리는 데 쓴다
- [x] storage 는 파일의 MIME 이 비어 있으면 `application/octet-stream` 으로 보낸다. `.hwp`, `.log`, `.toml` 이 올라간다(점검 항목 storage-02)
- [x] 같은 파일을 두 번 올리면 storage 에 중복 안내가 나온다
- [x] blog 어댑터는 성공 응답에 `url` 이 없으면 실패로 처리한다. 업로드 뒤 목록을 다시 받아 확인하던 단계를 대신한다
- [x] 네트워크가 끊긴 경우와 로그인이 풀린 경우의 안내가 blog 에서 서로 다르다
- [x] 업로드 서버의 401 은 업로드 토큰 문제다. 로그인이 풀렸다고 안내하지 않는다
- [x] storage 는 업로드 서버가 준 문구를 그대로 보여 준다. 네트워크 오류와 해석할 수 없는 응답에는 번역한 문구를 쓴다 (하지 않음: 서버의 `code` 를 번역한 문구로 보인다. 서버의 문장은 콘솔에만 남긴다)
- [x] 거절 응답이 JSON 이 아니어도 `rejected` 와 상태 코드를 돌려준다
- [x] 200 응답이어도 `success` 가 거짓이면 `rejected` 다
- [x] 업로드 서버로 보내는 요청에 쿠키를 싣지 않는다
- [x] 진행률은 0부터 100까지의 정수이고, 전체 크기를 알 수 없으면 부르지 않는다
- [x] storage 는 한 번에 다섯 개까지만 올린다. 이 대기열은 위젯에 남긴다 (대기열은 `src/features/storage/upload-queue`, 상한은 위젯에 있다)
- [x] `validateBeforeUpload` 의 크기, 빈 파일, 확장자 검사는 storage 어댑터에 남아 있고 `apps/storage/tests/entities/drive/upload.test.ts` 가 통과한다
- [ ] 화면의 크기 상한이 업로드 서버의 상한보다 크지 않다
- [x] storage 의 오류 문구 함수(`apps/storage/entities/drive/error.ts`)가 공통 오류 클래스를 읽는다. 모르는 오류에는 `errorUnknown` 문구가 나온다
- [ ] storage 의 CSP 와 업로드 서버의 허용 출처에 새 주소가 들어 있다

storage 의 업로드 주소 환경변수는 `NEXT_PUBLIC_HUB_UPLOAD_URL` 로 이름을 바꿔 유지한다. hub 의 준비 응답은 blog 에만 주소를 준다. hub 의 drive 준비 응답에 `/upload` 주소를 넣어 배포한 뒤에 없앤다.

## 블로그 이미지 자산

새 파일: `src/entities/blog-image/blog-image.schema.ts`, `src/entities/blog-image/blog-image.api.ts`, `src/entities/blog-image/blog-image.query.ts`

원본:

- `apps/blog/entities/image.schema.ts`
- `apps/blog/entities/image.client.ts`
- `apps/blog/features/editor/use-editor-images.ts`
- `apps/blog/features/log/log-composer.client.tsx`

모양:

```ts
type UploadedBlogImage = Pick<BlogImage, 'id' | 'url'>
blogImageListQueryOptions()
useUploadBlogImages(): UseMutationResult<{ uploaded: UploadedBlogImage[]; errors: ApiError[] }, Error, File[]>
useDeleteBlogImage(): UseMutationResult<void, ApiError, string>
```

목록 무효화는 두 mutation 의 `onSuccess` 로 모은다. 올리는 중인 항목과 순번은 편집기 화면의 상태이므로 `src/widgets/blog/editor` 로 옮긴다.

쓰는 곳마다 다른 값:

- 편집기는 파일마다 따로 부른다. 먼저 끝난 이미지가 먼저 목록에 나온다
- 로그는 고른 파일을 한 번에 넘긴다
- 문구와 알림은 쓰는 쪽이 정한다

확인할 것:

- [x] 로그에서 여러 장을 올리면 성공한 것은 붙고 실패는 따로 알린다
- [x] 로그에서 여러 장을 올려도 목록 무효화는 끝난 뒤 한 번이다
- [x] 로그는 한 장이라도 형식이나 크기가 맞지 않으면 하나도 올리지 않는다
- [x] `onSuccess` 가 `invalidateQueries` 의 promise 를 돌려준다. 편집기는 목록이 갱신된 뒤에 완료를 알린다
- [x] 파일마다 부를 때 `isPending` 은 마지막 것만 가리킨다. 편집기는 올리는 중 목록을 따로 가진다
- [x] 편집기의 반환 타입을 `id` 와 `url` 로 좁혔다: `apps/blog/features/editor/use-image-upload.ts`, `apps/blog/features/editor/editor.type.ts`
- [x] 로그아웃하면 이미지 목록 캐시가 지워진다. 지금은 `viewer` 로 시작하는 키를 함께 지운다
- [x] 조회 키를 `src/shared/query/query-key.ts` 에 둔다. 공통 entity 는 사이트 폴더의 키 파일을 가져올 수 없다
- [x] 이미지를 지우는 동안 확인 창이 닫히지 않고 버튼에 처리 중 표시가 나온다. 공통 `confirm-dialog.tsx` 가 이 상태를 받아야 한다

관리 화면은 이 조회와 삭제를 그대로 쓸 수 없다. 조회는 로그에 붙은 이미지를 빼고 쪽 나누기 없이 준다. 삭제는 새 형식의 키만 받는다. 관리 화면에는 다음이 필요하다.

- [x] 쪽 나누기, 키 검색, 올린 사람이 있는 관리용 조회 API 가 hub 에 있다 (`hub-api.md` 의 구현 표 기준이다. 운영 배포는 따로 확인한다)
- [x] 옛 형식의 키를 가진 이미지도 관리자가 지울 수 있는 API 가 hub 에 있다 (`hub-api.md` 의 구현 표 기준이다. 운영 배포는 따로 확인한다)

## 이미지 라이브러리 타일

새 파일: `src/features/image-tile/image-tile.tsx`

원본: `apps/blog/features/editor/editor-image-tile.client.tsx` 의 버튼과 이미지 부분

모양:

속성은 `src/features/image-tile/image-tile.tsx` 의 `ImageTileProps` 가 기준이다.

blog 편집기와 gumyo.net 의 관리 화면이 함께 쓴다. 관리 화면의 이미지 목록은 시안이 승인된 뒤에 맞춘다. 드롭다운 메뉴, 본문에 넣기, 마크다운 복사는 blog 의 `src/features/blog/editor` 에 남긴다.

쓰는 곳마다 다른 값:

- blog 는 타일을 메뉴의 여는 버튼으로 쓴다
- 관리 화면은 누르면 크게 보기를 연다
- 표시 크기에 맞는 `sizes` 는 부르는 쪽이 `getImageSource` 에 넘긴다

확인할 것:

- [x] `ref` 와 나머지 속성을 버튼에 넘긴다. 넘기지 않으면 `DropdownMenuTrigger asChild` 로 감쌀 수 없다
- [x] 키보드 초점과 메뉴가 열린 상태에 안쪽 테두리가 보인다
- [x] 이미지의 `alt` 는 비우고 이름은 버튼이 갖는다
- [x] 이미지를 불러오지 못하면 `fallbackLabel` 이 보인다
- [x] blog 의 메뉴는 `modal={false}` 를 유지한다
- [x] `useEditorSession` 을 읽지 않고 속성으로만 받는다

## 외부 이미지의 최적화 주소

새 파일: `src/shared/lib/image/get-image-source.ts`, `src/shared/lib/image/is-optimizable-image-src.ts`, `src/shared/constants/remote-image-hosts.ts`

원본:

- `apps/blog/lib/image/is-optimizable-image-src.ts`
- `apps/blog/lib/image/remote-image-hosts.ts`
- `apps/blog/features/log/to-log-entry-image.ts`
- `apps/blog/features/editor/editor-image-tile.client.tsx`
- `apps/blog/features/markdown/markdown-image-element.tsx`

설정을 함께 고칠 파일: `apps/blog/next.config.ts`, `apps/storage/next.config.ts`, `apps/trip/next.config.ts`, `apps/trender/next.config.ts`

모양:

```ts
getImageSource(src: string, options?: { sizes?: string; width?: number; height?: number }): { src: string } & Pick<ComponentProps<'img'>, 'srcSet' | 'sizes' | 'loading' | 'decoding'>
isOptimizableImageSrc(src: string): boolean
```

허용한 호스트면 최적화한 주소를, 아니면 원본 주소를 돌려준다. `width` 와 `height` 가 모두 있으면 그 크기로, 아니면 `fill` 로 만든다. 로그의 썸네일과 크게 보기 주소를 만드는 `to-log-entry-image.ts` 는 `src/features/blog/log` 에 남아 이 함수를 부른다.

쓰는 곳마다 다른 값:

- `sizes`. 본문, 로그, 편집기 타일의 값이 모두 다르다. 크게 보기는 넘기지 않는다
- `width`, `height`. 본문은 글에 적힌 크기, 크게 보기는 1920px 폭을 넘긴다

허용 목록:

- 필요한 것은 blog 이미지 호스트 `blogimg.gumyo.net` 과 trip 의 업로드 공개 주소 둘이다.
- `isOptimizableImageSrc` 는 blog 이미지 호스트만 본다. trip 의 주소는 빌드할 때 읽는 환경변수라 브라우저 코드가 읽을 수 없다.
- `next.config.ts` 는 상수와 `TRIP_R2_PUBLIC_BASE_URL` 을 합쳐 `remotePatterns` 를 만든다.
- `avatars.githubusercontent.com` 과 `lh3.googleusercontent.com` 은 넣지 않는다. storage 의 프로필 사진은 `next/image` 가 아니라 `AvatarImage` 로 그린다.
- trender 의 `**` 는 옮기지 않는다. trender 에는 `next/image` 를 쓰는 화면이 없다.

확인할 것:

- [x] 최적화하지 않는 주소에도 `loading='lazy'` 와 `decoding='async'` 를 돌려준다. 빠지면 로그 썸네일의 지연 로딩이 사라진다
- [x] 본문의 첫 이미지처럼 바로 불러야 하는 그림은 `isEager` 가 우선한다
- [x] 쿼리가 붙은 주소는 최적화하지 않는다. `remotePatterns` 에도 `search: ''` 를 적는다
- [x] 이미지를 만드는 빌드 환경에 `TRIP_R2_PUBLIC_BASE_URL` 이 있다. 없으면 trip 의 대문과 예약 첨부가 나오지 않는다 (이미지를 만드는 워크플로가 값이 없으면 멈춘다)
- [x] 개발용 주소 `IMAGE_DEV_ORIGIN` 은 운영 모드로 빌드한 로컬 검증에서도 동작한다. `VERCEL` 조건을 지우고 `NODE_ENV` 로 바꾸지 않는다
- [x] 운영 이미지의 빌드와 실행 환경에 `IMAGE_DEV_ORIGIN` 이 없다. 배포 전 검사 `check:env` 가 이것을 확인한다
- [x] `dangerouslyAllowLocalIP` 는 `IMAGE_DEV_ORIGIN` 이 있을 때만 켠다
- [x] `IMAGE_DEV_ORIGIN` 은 서버에서만 읽힌다. 로그의 첫 화면은 서버에서 주소를 만든다
- [x] `minimumCacheTTL` 을 적지 않아 Next 의 기본값 4시간을 쓴다. blog 의 31일을 그대로 쓰면 trip 에서 지운 이미지도 그동안 최적화 캐시에 남는다. 지운 첨부의 확인은 [서버 문서](./server-infra.md) 의 "이미지 허용 호스트" 에 있다
- [ ] blog 의 `imageSizes`, `deviceSizes`, `qualities` 를 옮겼고 trip 의 대문과 첨부가 이전과 같은 선명도로 나온다
- [x] storage 의 카드와 상세 화면에서 썸네일이 나온다. 썸네일은 `data:` 주소라 허용 목록과 관계가 없다

## 만든 파일 내려받기

새 파일: `src/shared/lib/download-blob.ts`

원본:

- `apps/scan-cropper/src/shared/lib/image.ts` 의 `downloadBlob`
- `apps/keyboard-studio/lib/download.ts`
- `apps/calendar/features/calendar/caldav-profile-dialog.tsx` 의 `downloadFile`
- `apps/trip/widgets/trip-editor/share-tab.tsx` 의 `handleExport`
- `apps/badge/public/client.ts` 의 내려받기 버튼
- `apps/storage/entities/drive/download.ts` 의 링크를 만들어 누르는 부분

모양:

```ts
downloadBlob(blob: Blob, fileName: string): void
downloadUrl(url: string, fileName: string): void
```

scan-cropper 의 구현을 기준으로 한다. 링크를 문서에 붙였다 떼고, 만든 주소는 1초 뒤에 지운다. 나머지 네 곳은 누르자마자 지운다. `downloadUrl` 은 이미 있는 주소를 여는 storage 와 `downloadBlob` 이 함께 쓴다.

사이트마다 다른 값:

- `Blob` 의 내용과 MIME 은 부르는 쪽이 만든다. 인자 순서는 내용, 파일 이름으로 맞춘다
- storage 는 상세 API 를 불러 주소와 이름을 받고, `/api/` 로 시작하면 hub 주소를 앞에 붙인다. 이 부분은 `src/entities/drive` 에 남긴다

확인할 것:

- [x] keyboard-studio 의 내려받기 열 곳이 이전과 같은 MIME 과 이름을 쓴다. KiCad 파일 셋, 배열 JSON, 배선 SVG, 묶음 ZIP, 보강판 STL, DXF, JSCAD, SVG 를 하나씩 눌러 본다
- [ ] calendar 의 `.mobileconfig` 가 아이폰에서 프로필로 열린다. MIME 은 `CALDAV_MIME_TYPE` 을 유지한다
- [x] trip 의 내보내기는 이름이 `trip-<주소 또는 id>.json` 이고 성공 알림이 나온다
- [ ] storage 의 이미지와 스트림 파일이 모두 내려받아지고 원래 이름을 쓴다
- [x] storage 에서 여러 파일을 골라 한 번에 내려받을 수 있다
- [x] storage 에서 상세 조회가 실패하면 내려받지 않고 오류를 알린다
- [x] badge 는 새 시안에 내려받기가 있을 때만 옮긴다. 실패하면 오류 화면을 보인다

## 파일 크기 표시

새 파일: `src/shared/lib/format-file-size.ts`

원본:

- `apps/storage/shared/util/format-file-size.ts`
- `apps/scan-cropper/src/shared/lib/file-size.ts`

모양:

```ts
formatFileSize(bytes: number): string
```

단위는 B 부터 TB 까지 1024 마다 바뀐다. KB 부터는 소수 한 자리를 늘 보인다. 언어 인자는 받지 않는다. 쓰는 언어인 한국어, 일본어, 영어는 소수점 모양이 같다.

사이트마다 다른 값: 없다. 관리 화면의 이미지와 파일 목록도 이 함수를 쓴다.

확인할 것:

- [x] storage 에서 1MB 이상 2MB 미만인 파일이 KB 에서 MB 표시로 바뀐다. 의도한 화면 변화다
- [x] `apps/storage/tests/shared/util/format-file-size.test.ts` 의 기대값을 고쳤다. 2,097,151바이트는 `2.0 MB` 다
- [x] scan-cropper 의 `1 MB` 는 `1.0 MB` 가 된다
- [x] scan-cropper 의 KB 값에 천 단위 쉼표가 붙지 않는다
- [x] 음수는 `0 B` 다
- [x] `apps/storage/docs/memory/sharpening-redesign/feature-inventory.md` 의 S-25 기록을 합칠 때 새 기준으로 고친다 (하지 않음: `apps/` 의 문서는 고치지 않는다)

## 합치지 않는 것

원본과 새 자리, 이유를 적는다.

- blog 편집기의 이미지 격자: `apps/blog/features/editor/editor-image-grid.client.tsx` 를 `src/features/blog/editor/image-library-grid.tsx` 로 옮긴다. 쓰는 곳이 편집기 하나다. `useEditorSession` 에서 읽던 값은 속성으로 받는다.
- blog 본문의 업로드 자리 표시: `apps/blog/features/editor/use-image-upload.ts` 를 `src/features/blog/editor/use-image-upload.ts` 로 옮긴다. 마크다운 편집기에만 있는 동작이다. 파일 이름을 `alt` 에 넣을 때 `]` 같은 문자를 이스케이프한다.
- blog 의 아바타와 로그 썸네일 크기: `apps/blog/lib/image/create-avatar-image-src.ts` 와 `apps/blog/lib/image/image-sizes.constant.ts` 의 `AVATAR_IMAGE_SIZE`, `LOG_THUMBNAIL_IMAGE_SIZES` 만 `src/shared/blog/lib/image/` 로 옮긴다. blog 화면의 크기에 맞춘 값이라 다른 사이트가 쓸 수 없다. 본문 그림의 크기 계산(`create-body-image-sizes.ts` 와 `BODY_IMAGE_*`)은 공통 마크다운 코드가 쓰므로 여기로 옮기지 않는다. [rich-content.md](./rich-content.md) 의 `src/features/markdown/markdown-image-sizes.ts` 를 따른다.
- blog 로그의 첨부 이미지: `apps/blog/features/log/log-entry-images.client.tsx` 를 `src/features/blog/log/log-entry-images.tsx` 로 옮긴다. 쓰는 곳이 하나고 이미 Sharpening 의 `ImageLightbox` 를 쓴다.
- trip 의 예약 첨부: `apps/trip/features/trip-viewer/bookings-panel.tsx` 에 남긴다. 새 탭으로 열고 인쇄용 표시가 따로 있다. `ImageLightbox` 의 문구가 한국어로 고정돼 있어 세 언어 화면에 쓸 수 없다.
- storage 의 이미지 미리보기: `apps/storage/features/storage/image-preview.tsx` 를 `src/features/storage/image-preview/image-preview.tsx` 로 옮긴다. `ImageLightbox` 에 불러오는 중과 오류를 보일 자리가 없고 문구가 고정돼 있다.
- storage 의 업로드 진행 띠: `apps/storage/widgets/storage/transfer-panel.tsx` 를 `src/widgets/storage/transfer-panel/transfer-panel.tsx` 로 옮긴다. 진행률이 있는 여러 파일 업로드는 storage 에만 있다. Sharpening 의 `Attachment` 에는 진행률 자리가 없다.
- storage 의 파일 종류 아이콘: `apps/storage/shared/util/file-icon-map.ts` 를 `src/shared/storage/lib/file-icon.ts` 로 옮긴다. storage 의 네 화면만 쓴다. 쓰는 곳이 없는 `isImageFile` 과 `apps/storage/shared/constant/storage.ts` 의 `IMAGE_EXTENSIONS`, `THUMBNAIL_EXTENSIONS` 는 지운다.
- scan-cropper 의 형식 판별: `apps/scan-cropper/src/shared/lib/image-format.ts` 를 `src/shared/scan-cropper/lib/image-format.ts` 로 옮긴다. 업로드 허용 검사가 아니라 해석기를 고르는 일이다. `isSupportedImageFormat` 도 함께 옮긴다.
- iidx-rank 의 파일 규칙과 키 형식: `apps/iidx-rank/src/entities/file/file.dto.ts` 와 `apps/iidx-rank/src/shared/constants/file.ts` 를 `src/entities/iidx-rank/file/file.dto.ts` 와 `src/shared/iidx-rank/constants/file.ts` 로 옮긴다. 키와 주소가 저장된 글에 들어 있어 형식을 바꿀 수 없다.
- 두 사이트의 업로드 기록 표: `apps/iidx-rank/src/shared/server/db/file-schema.ts` 와 `apps/trip/shared/db/schema/trip.ts` 는 DB 종류와 기본 키가 다르다.
- iidx-rank 의 파일 읽기 route: `apps/iidx-rank/src/app/api/files/[...key]/route.ts` 를 `src/app/sites/iidx-rank/api/files/[...key]/route.ts` 로 옮긴다. trip 은 공개 주소를 바로 쓰므로 이 route 가 필요 없다. `nosniff` 헤더를 유지한다.
- 본문 편집기의 끌어 놓기: `apps/iidx-rank/src/features/rich-text-editor/rich-text-editor.tsx` 는 놓은 위치까지 다루는 Tiptap 확장을 쓴다. `use-file-drop.ts` 로 바꾸지 않는다.
- calendar 의 끌기: `apps/calendar/features/calendar/calendar-grid.tsx` 는 파일이 아니라 일정을 옮긴다.
- badge 의 아이콘 읽기: `apps/badge/services/iconLoader.ts` 는 옮기지 않고 지운다. 배지 그림은 hub 의 `src/badge/icon.rs` 가 그린다.

badge 를 전환하기 전에 확인할 것:

- [x] 배지의 아이콘 주소는 공개 `https` 주소만 받고, 이동할 때마다 다시 확인하고, 크기 상한을 둔다 (hub 가 검사한다. 배지 점검 문서에 있다)
- [x] 이미 쓰인 배지 가운데 `http` 주소, `ico` 파일, `xmlns` 나 `viewBox` 가 없는 `svg` 를 쓰는 것을 새 응답과 비교했다 (배지 점검 문서에 있다)
- [x] `ico` 주소를 쓰는 배지가 깨지지 않는다. hub 가 `ico` 를 읽거나, 읽지 못하면 아이콘 없이 그린다 (배지 점검 문서에 있다)

## 이 문서에서 정한 값

- trip 의 업로드 횟수 제한은 iidx-rank 와 같은 시간당 30개다.
- 최적화한 이미지의 캐시 시간은 Next 의 기본값 4시간이다.
- storage 는 지금처럼 모든 파일의 해시를 계산한다. 큰 파일에서 브라우저가 멈추는 것이 확인되면 그때 생략할 크기를 정한다. 생략하면 중복을 올리기 전에 알려 주지 못한다.
- 1MB 이상은 MB 로 표시한다.
