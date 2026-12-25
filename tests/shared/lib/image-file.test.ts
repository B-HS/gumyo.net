import { describe, expect, test } from 'bun:test'
import { detectImageMime, getImageFileIssue, IMAGE_EXTENSION_BY_MIME, IMAGE_MIME_BY_EXTENSION, type ImageFileRule } from '@shared/lib/image-file'

const HEADER_LENGTH = 16
const RULE: ImageFileRule = { maxBytes: 1024, mimeTypes: ['image/jpeg', 'image/png'] }

const withBytes = (...entries: [offset: number, values: number[]][]) => {
    const bytes = new Uint8Array(HEADER_LENGTH)
    entries.forEach(([offset, values]) => bytes.set(values, offset))
    return bytes
}

const encode = (text: string) => [...new TextEncoder().encode(text)]

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

describe('detectImageMime', () => {
    test.each([
        ['image/jpeg', withBytes([0, [0xff, 0xd8, 0xff, 0xe0]])],
        ['image/png', withBytes([0, PNG_SIGNATURE])],
        ['image/gif', withBytes([0, encode('GIF87a')])],
        ['image/gif', withBytes([0, encode('GIF89a')])],
        ['image/webp', withBytes([0, encode('RIFF')], [8, encode('WEBP')])],
        ['image/avif', withBytes([4, encode('ftypavif')])],
    ] as const)('%s 를 앞부분의 바이트로 판별한다', (mime, bytes) => {
        expect(detectImageMime(bytes)).toBe(mime)
    })

    test.each([
        ['4바이트만 맞는 PNG', withBytes([0, PNG_SIGNATURE.slice(0, 4)])],
        ['버전이 없는 GIF', withBytes([0, encode('GIF8')])],
        ['WEBP 가 아닌 RIFF', withBytes([0, encode('RIFF')], [8, encode('WAVE')])],
        ['다른 ftyp 형식', withBytes([4, encode('ftypheic')])],
        ['SVG', new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
        ['HTML', new TextEncoder().encode('<!doctype html><html></html>')],
        ['빈 파일', new Uint8Array()],
        ['짧은 JPEG', new Uint8Array([0xff, 0xd8])],
        ['짧은 WebP', new Uint8Array([...encode('RIFF'), 0, 0, 0, 0, ...encode('WEB')])],
    ])('%s 는 이미지로 보지 않는다', (_, bytes) => {
        expect(detectImageMime(bytes)).toBeNull()
    })
})

describe('getImageFileIssue', () => {
    test('규칙에 맞으면 상한까지 통과한다', () => {
        expect(getImageFileIssue({ size: 1, type: 'image/png' }, RULE)).toBeNull()
        expect(getImageFileIssue({ size: RULE.maxBytes, type: 'image/jpeg' }, RULE)).toBeNull()
    })

    test('빈 파일, 형식, 크기 순서로 이유를 준다', () => {
        expect(getImageFileIssue({ size: 0, type: 'text/plain' }, RULE)).toBe('empty')
        expect(getImageFileIssue({ size: RULE.maxBytes + 1, type: 'image/svg+xml' }, RULE)).toBe('unsupportedType')
        expect(getImageFileIssue({ size: RULE.maxBytes + 1, type: 'image/png' }, RULE)).toBe('tooLarge')
    })

    test('형식은 사이트의 규칙이 정한다', () => {
        expect(getImageFileIssue({ size: 1, type: 'image/avif' }, RULE)).toBe('unsupportedType')
        expect(getImageFileIssue({ size: 1, type: 'image/avif' }, { ...RULE, mimeTypes: ['image/avif'] })).toBeNull()
        expect(getImageFileIssue({ size: 1, type: '' }, RULE)).toBe('unsupportedType')
    })
})

describe('형식 표', () => {
    test('형식과 확장자가 서로 역방향이다', () => {
        const inverted = Object.entries(IMAGE_MIME_BY_EXTENSION).map(([extension, mime]) => [mime, extension])
        expect(inverted.toSorted()).toEqual(Object.entries(IMAGE_EXTENSION_BY_MIME).toSorted())
    })
})
