import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { fitImageFile } from '@shared/lib/fit-image-file'
import type { ImageFileIssue } from '@shared/lib/image-file'

const RULE = { maxBytes: 10, mimeTypes: ['image/jpeg', 'image/gif'] } as const
const originalCreateImageBitmap = globalThis.createImageBitmap

const createFile = (type: string, size: number) => new File(['x'.repeat(size)], 'photo', { type })

const stubPhoto = (readSize: (pixels: number) => number) => {
    const pixels: number[] = []
    globalThis.createImageBitmap = mock(async () => ({ width: 4000, height: 3000, close: mock() }))
    spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, onBlob, type) {
        pixels.push(this.width * this.height)
        onBlob(new Blob(['x'.repeat(readSize(this.width * this.height))], { type }))
    })
    return pixels
}

afterEach(() => {
    mock.restore()
    globalThis.createImageBitmap = originalCreateImageBitmap
})

test('너무 큰 사진은 들어갈 때까지 화소를 줄인다', async () => {
    const pixels = stubPhoto((count) => (count > 4_000_000 ? 12 : 8))
    const { file, issue } = await fitImageFile(createFile('image/jpeg', 20), RULE)

    expect([file.size, issue]).toEqual([8, null])
    expect(pixels.map((count) => Math.round(count / 1_000_000))).toEqual([6, 3])
})

test('줄이지 않아도 되는 사진은 그대로 돌려준다', async () => {
    const pixels = stubPhoto(() => 1)
    const photo = createFile('image/jpeg', 10)

    expect(await fitImageFile(photo, RULE)).toEqual({ file: photo, issue: null })
    expect(pixels).toEqual([])
})

test.each<[string, string, number, ImageFileIssue]>([
    ['움직이는 그림은', 'image/gif', 20, 'tooLarge'],
    ['빈 파일은', 'image/jpeg', 0, 'empty'],
    ['다른 형식은', 'image/svg+xml', 20, 'unsupportedType'],
])('%s 줄이지 않고 이유를 알린다', async (_, type, size, issue) => {
    const pixels = stubPhoto(() => 1)
    const file = createFile(type, size)

    expect(await fitImageFile(file, RULE)).toEqual({ file, issue })
    expect(pixels).toEqual([])
})
