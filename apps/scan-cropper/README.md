<div align="center">

<img src="public/icons/icon-192.png" alt="Photo Scanner & Cropper icon" width="96" />

# Photo Scanner & Cropper

**A four-point document scanner that turns a tilted photo into a flat scan — entirely in your browser.**

[Open the app](https://photo.hyns.dev) · [Install guide](https://photo.hyns.dev/pwa) · [Source](https://github.com/B-HS/gumyo.net/tree/dev/apps/scan-cropper) · [Features](#features) · [Formats](#formats) · [Development](#development)

</div>

![Photo Scanner & Cropper — editor with a scanned document](docs/assets/photo-scanner-preview.png)

Drop a photo, drag a handle to each corner of the page, and scan. The four-point perspective transform removes the tilt and returns a clean rectangle you can save as PNG or JPG. Images never leave the browser: decoding, warping, enhancement and encoding all run on the device.

## Features

- **Four-point scan** — drag four corners with a 3× loupe, fine-tune with the arrow keys, then correct perspective into a flat scan
- **Color, gray and B&W** — adaptive thresholding for paper and text, with color and grayscale modes for everything else
- **Save control** — original/75/50/25% resolution, custom width, PNG or JPG, JPG quality, exact encoded size, output preview, rotation, flip and file name
- **Color adjustments** — exposure, contrast, highlights, shadows, whites, blacks, brightness, gamma, temperature, tint, vibrance, saturation, hue, sharpen, clarity, vignette, grain and fade, plus RGB/red/green/blue point or parametric tone curves, an 8-range color mixer, and 9-range selective color with CMYK inks, grouped in Light/Color/Curves/Mixer/Selective/Detail/Effects/Output tabs
- **Mobile save** — on iPhone and Android, Save to Photos opens the system share sheet; choose Save Image/Photos for the photo library, or Download file for Files. A web app cannot write to the photo library silently
- **Wide format support** — JPEG, PNG, WebP, AVIF, HEIC/HEIF, TIFF, GIF, BMP, ICO, SVG, TGA, PNM, QOI and HDR; JPEG XL and JPEG 2000 when the browser can decode them
- **Private by design** — no upload endpoint and no cloud processing; the app installs as a PWA, keeps working offline after the first visit, and includes an install guide for iPhone, Android and desktop
- **Three languages** — English, Korean and Japanese with locale URLs, canonical links, hreflang and localized metadata

## Formats

| Family              | Extensions                                       | How it loads                                   |
| ------------------- | ------------------------------------------------ | ---------------------------------------------- |
| JPEG                | `.jpg` `.jpeg` `.jpe` `.jfif` `.pjpeg` `.pjp`    | Browser decoder                                |
| PNG                 | `.png` `.apng`                                   | Browser decoder                                |
| WebP / AVIF         | `.webp` `.avif`                                  | Browser decoder                                |
| GIF / BMP / ICO     | `.gif` `.bmp` `.dib` `.ico` `.cur`               | Browser decoder                                |
| HEIC / HEIF         | `.heic` `.heif` `.heics` `.heifs` `.hif`         | Browser decoder, then bundled fallback         |
| TIFF                | `.tif` `.tiff`                                   | Browser decoder, then bundled fallback         |
| SVG                 | `.svg` `.svgz`                                   | Browser rasterizer; SVGZ is decompressed first |
| TGA                 | `.tga` `.icb` `.vda` `.vst`                      | Bundled decoder                                |
| PNM                 | `.ppm` `.pgm` `.pbm` `.pnm` `.pam`               | Bundled decoder                                |
| QOI                 | `.qoi`                                           | Bundled decoder                                |
| Radiance HDR        | `.hdr` `.rgbe`                                   | Bundled decoder with tone mapping              |
| JPEG XL / JPEG 2000 | `.jxl` `.jp2` `.j2k` `.jpf` `.jpx` `.jpm` `.mj2` | Browser decoder when supported                 |

Files are limited to 40 MB, a 3000 px long edge and a 12 MP scan output. HEIC, TIFF and the extra decoders load on demand; the service worker keeps them available offline.

## Development

The app lives in `apps/scan-cropper` of the [gumyo.net](https://github.com/B-HS/gumyo.net) Bun workspace. Install once at the repository root, then run the scripts from the app folder.

```sh
bun install             # at the repository root
cd apps/scan-cropper
bun run dev
bun run build
bun test
bun run typecheck
bun run lint
```

`bun run build` creates the production build and the PWA service-worker asset list. `bun run assets` regenerates the app icons and the 1200×630 Open Graph image.

The project is a Bun + Next.js App Router app with React 19, Tailwind CSS 4 and the Sharpening design system (`@sharpening/core`, `@sharpening/css`). The scanner is plain TypeScript: corner ordering, a homography solve, inverse resampling with bilinear interpolation, and an adaptive-threshold black-and-white mode.
