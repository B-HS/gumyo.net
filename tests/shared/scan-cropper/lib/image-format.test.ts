import { describe, expect, test } from 'bun:test'
import { detectImageFormat, IMAGE_FILE_ACCEPT, isSupportedImageFormat, type ImageFormat } from '@shared/scan-cropper/lib/image-format'

const file = (name: string, type: string) => ({ name, type })

describe('detectImageFormat', () => {
    test('HEIC와 HEIF를 같은 형식으로 인식한다', () => {
        expect(detectImageFormat(file('IMG_0001.HEIC', 'image/heic'))).toBe('heic')
        expect(detectImageFormat(file('photo.heif', ''))).toBe('heic')
        expect(detectImageFormat(file('photo.hif', 'application/octet-stream'))).toBe('heic')
    })

    test('TIFF 확장자와 MIME을 인식한다', () => {
        expect(detectImageFormat(file('scan.tif', ''))).toBe('tiff')
        expect(detectImageFormat(file('scan.TIFF', 'image/tiff'))).toBe('tiff')
        expect(detectImageFormat(file('scan', 'image/x-tiff'))).toBe('tiff')
    })

    test('AVIF, WebP, GIF, BMP, ICO를 구분한다', () => {
        expect(detectImageFormat(file('photo.avif', 'image/avif'))).toBe('avif')
        expect(detectImageFormat(file('photo.webp', 'image/webp'))).toBe('webp')
        expect(detectImageFormat(file('photo.gif', 'image/gif'))).toBe('gif')
        expect(detectImageFormat(file('photo.bmp', 'image/bmp'))).toBe('bmp')
        expect(detectImageFormat(file('photo.ico', 'image/x-icon'))).toBe('ico')
    })

    test('확장자가 없어도 MIME으로 판별한다', () => {
        expect(detectImageFormat(file('photo', 'image/jpeg'))).toBe('jpeg')
        expect(detectImageFormat(file('photo', 'image/png'))).toBe('png')
    })

    test('SVG와 SVGZ를 구분한다', () => {
        expect(detectImageFormat(file('drawing.svg', 'image/png'))).toBe('svg')
        expect(detectImageFormat(file('drawing.png', 'image/svg+xml'))).toBe('svg')
        expect(detectImageFormat(file('drawing.svgz', 'image/svg+xml'))).toBe('svgz')
        expect(detectImageFormat(file('drawing.svgz', 'application/gzip'))).toBe('svgz')
    })

    test('확장자 별칭을 같은 형식으로 묶는다', () => {
        expect(detectImageFormat(file('photo.jfif', ''))).toBe('jpeg')
        expect(detectImageFormat(file('photo.apng', ''))).toBe('png')
        expect(detectImageFormat(file('photo.cur', ''))).toBe('ico')
        expect(detectImageFormat(file('photo.tga', 'image/x-tga'))).toBe('tga')
        expect(detectImageFormat(file('photo.ppm', ''))).toBe('pnm')
        expect(detectImageFormat(file('photo.pam', ''))).toBe('pnm')
        expect(detectImageFormat(file('photo.qoi', 'image/qoi'))).toBe('qoi')
        expect(detectImageFormat(file('photo.hdr', 'image/vnd.radiance'))).toBe('hdr')
        expect(detectImageFormat(file('photo.jxl', 'image/jxl'))).toBe('jxl')
        expect(detectImageFormat(file('photo.jp2', 'image/jp2'))).toBe('jp2')
    })

    test('알 수 없는 이미지 MIME은 native 시도 대상으로 둔다', () => {
        expect(detectImageFormat(file('photo.unknown', 'image/x-unknown'))).toBe('other')
    })

    test('이미지가 아닌 파일은 unknown으로 둔다', () => {
        expect(detectImageFormat(file('notes.txt', 'text/plain'))).toBe('unknown')
        expect(detectImageFormat(file('document.pdf', 'application/pdf'))).toBe('unknown')
    })
})

describe('isSupportedImageFormat', () => {
    test('unknown만 제외한다', () => {
        const supported: ImageFormat[] = [
            'jpeg',
            'png',
            'webp',
            'avif',
            'heic',
            'tiff',
            'gif',
            'bmp',
            'ico',
            'svg',
            'svgz',
            'jxl',
            'jp2',
            'tga',
            'pnm',
            'qoi',
            'hdr',
            'other',
        ]

        for (const format of supported) {
            expect(isSupportedImageFormat(format)).toBe(true)
        }

        expect(isSupportedImageFormat('unknown')).toBe(false)
    })

    test('파일 선택 accept에 주요 확장자가 포함된다', () => {
        for (const extension of ['.heic', '.tiff', '.svg', '.tga', '.ppm', '.qoi', '.hdr', '.jxl', '.jp2']) {
            expect(IMAGE_FILE_ACCEPT).toContain(extension)
        }

        expect(IMAGE_FILE_ACCEPT).toContain('.pam')
        expect(IMAGE_FILE_ACCEPT).toContain('image/*')
    })
})
