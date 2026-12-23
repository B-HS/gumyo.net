# 이미지 포맷 감지와 디코딩

## 대상 파일

- `src/shared/lib/image-format.ts`
- `src/shared/lib/image.ts`
- `src/shared/lib/decode-heic.ts`
- `src/shared/lib/decode-tiff.ts`
- `src/shared/lib/decode-svgz.ts`
- `src/shared/lib/decode-tga.ts`
- `src/shared/lib/decode-pnm.ts`
- `src/shared/lib/decode-qoi.ts`
- `src/shared/lib/decode-hdr.ts`
- `src/shared/lib/errors.ts`
- `src/shared/i18n/error-keys.ts`
- `src/features/photo-dropzone/photo-dropzone.tsx`
- `src/widgets/document-scanner/document-scanner.tsx`

## 전략

브라우저가 읽을 수 있는 포맷은 네이티브 `<img>` 디코더를 먼저 쓴다. 네이티브가 실패하는 HEIC/HEIF·TIFF와 브라우저가 다루지 않는 TGA·PNM·QOI·HDR은 작은 전용 디코더를 동적 import한다. SVG는 `<img>`로 래스터화하고, SVGZ는 gzip을 푼 뒤 같은 경로를 쓴다. JPEG XL·JPEG 2000은 브라우저가 네이티브로 지원할 때만 열고, 아니면 전용 오류를 보여 준다.

## 지원 형식

| 포맷         | 확장자                                        | 경로                     |
| ------------ | --------------------------------------------- | ------------------------ |
| JPEG         | `.jpg` `.jpeg` `.jpe` `.jfif` `.pjpeg` `.pjp` | 네이티브                 |
| PNG/APNG     | `.png` `.apng`                                | 네이티브                 |
| WebP         | `.webp`                                       | 네이티브                 |
| AVIF         | `.avif`                                       | 네이티브                 |
| GIF          | `.gif`                                        | 네이티브                 |
| BMP          | `.bmp` `.dib`                                 | 네이티브                 |
| ICO/CUR      | `.ico` `.cur`                                 | 네이티브                 |
| HEIC/HEIF    | `.heic` `.heif` `.heics` `.heifs` `.hif`      | 네이티브 → `heic2any`    |
| TIFF         | `.tif` `.tiff`                                | 네이티브 → `utif`        |
| SVG          | `.svg`                                        | 네이티브 래스터화        |
| SVGZ         | `.svgz`                                       | gzip 해제 → SVG 래스터화 |
| TGA          | `.tga` `.icb` `.vda` `.vst`                   | 번들 디코더              |
| PNM          | `.ppm` `.pgm` `.pbm` `.pnm` `.pam`            | 번들 디코더              |
| QOI          | `.qoi`                                        | 번들 디코더              |
| Radiance HDR | `.hdr` `.rgbe`                                | 번들 디코더              |
| JPEG XL      | `.jxl`                                        | 네이티브 지원 시         |
| JPEG 2000    | `.jp2` `.j2k` `.jpf` `.jpx` `.jpm` `.mj2`     | 네이티브 지원 시         |

- 파일 크기는 40MB, 작업 이미지는 긴 변 3000px, 출력은 1200만 화소로 제한한다. TGA/PNM/QOI/HDR 디코더는 4000만 화소를 넘으면 `decode-too-large`로 거부한다.
- `IMAGE_FORMATS_LABEL`과 `IMAGE_FILE_ACCEPT`가 UI·파일 선택기의 단일 출처다.
- `image/*` MIME은 알 수 없는 형식이어도 `other`로 두고 네이티브 디코딩을 시도한다. 이미지가 아닌 파일은 `unknown`으로 거부한다.
- SVGZ는 확장자를 우선해 `svgz`로 판정한다. `.svgz`인데 MIME이 `image/svg+xml`이어도 gzip 해제 경로를 탄다.

## 로드 순서

`loadImageFile`은 다음 순서로 동작한다.

1. 포맷과 파일 크기를 검증한다.
2. `svgz`면 `DecompressionStream('gzip')`으로 최대 8MB까지 풀고 `<img>`로 래스터화한다.
3. `tga`·`pnm`·`qoi`·`hdr`면 해당 디코더를 동적 import해 `RgbaImage`를 얻고 작업 캔버스에 그린다.
4. 그 외에는 `Blob` Object URL로 `<img>`의 `decode()`를 시도한다. 성공하면 긴 변 3000px 이하로 축소해 캔버스에 그린다.
5. 실패했고 HEIC이면 `heic2any`로 JPEG Blob을 만든 뒤 4번 경로를 다시 사용한다.
6. 실패했고 TIFF이면 `utif`로 RGBA를 디코딩한다.
7. 실패했고 SVG/JXL/JP2면 각각 `svg-failed`·`jxl-failed`·`jp2-failed`를 던진다.
8. 그 외에는 `unreadable`을 던진다.

Object URL은 디코딩 직후 revoke한다. `<img>`가 이미 디코딩된 데이터를 들고 있으므로 캔버스에 그리는 데 영향이 없다.

## 디코더

### SVG 래스터화

`<img src=blob:...>`로 SVG를 로드하면 스크립트가 실행되지 않는다. 자연 크기가 없으면 브라우저 기본 크기를 쓰고, `MAX_IMAGE_EDGE`로 축소한다. SVG가 외부 리소스를 참조해 캔버스가 taint되면 `getImageData`가 실패하고 파일 로드 오류로 처리된다. SVGZ는 gzip 폭탄을 막기 위해 해제 결과를 8MB로 제한한다.

### TGA

18바이트 헤더를 읽어 color-mapped(1/9), true-color(2/10), grayscale(3/11)을 지원한다. 15/16/24/32비트 픽셀과 RLE 패킷을 처리하고, image descriptor의 상하·좌우 원점 비트에 따라 목적지 좌표를 뒤집는다. 4000만 화소 제한.

### PNM/PAM

P1/P2/P3 ASCII, P4/P5/P6 binary, P7 PAM을 지원한다. PBM의 1비트는 1=검정, 0=흰색으로 매핑한다. P5/P6/P7은 maxval이 255를 넘으면 빅엔디언 2바이트로 읽는다. PAM은 depth 1–4(gray, gray+alpha, RGB, RGBA)를 지원한다.

### QOI

`qoif` 헤더, INDEX/RGB/RGBA/DIFF/LUMA/RUN opcode, 64-entry 색상 인덱스를 구현한다. 픽셀 수가 끝나면 종료 마커를 확인한다.

### Radiance HDR

`#?RADIANCE` 헤더와 `-Y height +X width` 해상도 라인을 읽는다. scanline RLE와 flat RGBE를 모두 처리하고, RGBE를 선형 RGB로 푼 뒤 Reinhard tone mapping과 gamma 2.2로 8비트 RGBA를 만든다.

### TIFF 폴백

`utif`의 `decode` → `decodeImage` → `toRGBA8` 순서를 쓴다. 여러 IFD가 있으면 `width * height`가 가장 큰 것을 고르고, 결과를 `Uint8ClampedArray`로 복사한다. 4000만 화소를 넘으면 거부한다. 첫 페이지만 지원하며, 폴백 경로에서는 방향 태그를 적용하지 않는다.

### HEIC 폴백

`heic2any`의 기본 내보내기를 동적 import한다. 출력은 단일 JPEG Blob이며, 여러 장이 반환되면 첫 번째만 쓴다. 중간 JPEG 때문에 원본 대비 약간의 세대 손실이 있다.

## 로딩 UX

- 파일 로드에는 `isLoadingFile`과 `loadId` 가드가 있다. 새 파일을 연속 선택하면 마지막 로드만 반영한다.
- 로드 중 이전 스캔이 결과를 덮어쓰지 않도록 `scanId`를 무효화한다.
- HEIC/TIFF·TGA/PNM/QOI/HDR 디코더는 필요할 때만 로드된다. 서비스 워커는 오프라인을 위해 모든 청크를 precache한다.
- 오류는 `ImageLoadError` 코드로 전달하고 UI에서 EN/KO/JA 문구로 바꾼다.

## 번들·라이선스

- `heic2any`는 약 1.3MB 청크다. 내부 libheif는 LGPL이므로 배포 시 고지와 소스 제공 정책을 확인해야 한다.
- `utif`와 `pako`는 MIT다.
- TGA/PNM/QOI/HDR/SVGZ 디코더는 자체 구현이며 추가 런타임 의존성이 없다.

## 검증

- 1600×1200 샘플을 JPG, PNG, WEBP, AVIF, BMP, GIF, TIFF, HEIC로 변환해 모두 로드했다.
- 단위 테스트로 PNM(P3/P6/P4/P7), QOI(RGBA/RUN), TGA(bottom-left/RLE), HDR RGBE를 검증했다.
- 브라우저 E2E로 SVG·SVGZ·TGA·PNM·QOI·HDR 로드를 확인했다.
- HEIC는 Chrome에서 1.3MB 디코더 청크를 포함해 약 316ms에 로드됐다.
- TIFF는 5.5MB 파일이 UTIF 폴백으로 로드됐다.
- 자세한 결과는 `docs/quality-assurance/scanframe.md`에 있다.
