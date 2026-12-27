import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { shrinkImageFile } from '@shared/lib/shrink-image-file'

const MAX_PIXELS = 1_000_000
const originalCreateImageBitmap = globalThis.createImageBitmap

const createFile = (type: string) => new File(['0123456789'], 'photo', { type })

const stubImage = (width: number, height: number) => {
    const close = mock()
    globalThis.createImageBitmap = mock(async () => ({ width, height, close }))
    return close
}

const stubCanvas = (content: string) => {
    const sizes: [number, number, string | undefined][] = []
    spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, onBlob, type) {
        sizes.push([this.width, this.height, type])
        onBlob(new Blob([content], { type }))
    })
    return sizes
}

afterEach(() => {
    mock.restore()
    globalThis.createImageBitmap = originalCreateImageBitmap
})

test.each([
    ['image/jpeg', 'image/jpeg'],
    ['image/png', 'image/webp'],
])('화소가 너무 많은 %s 는 비율을 지켜 줄인다', async (type, outputType) => {
    const close = stubImage(4000, 1000)
    const sizes = stubCanvas('01234')
    const file = await shrinkImageFile(createFile(type), MAX_PIXELS)

    expect([file.size, file.type, file.name]).toEqual([5, outputType, 'photo'])
    expect(sizes).toEqual([[2000, 500, outputType]])
    expect(close).toHaveBeenCalledTimes(1)
})

test('작은 그림, 움직이는 그림, 줄여도 작아지지 않는 그림, 읽지 못하는 그림은 그대로 보낸다', async () => {
    const jpeg = createFile('image/jpeg')
    const gif = createFile('image/gif')
    stubCanvas('0123456789')

    stubImage(1000, 1000)
    expect(await shrinkImageFile(jpeg, MAX_PIXELS)).toBe(jpeg)
    stubImage(4000, 1000)
    expect(await shrinkImageFile(gif, MAX_PIXELS)).toBe(gif)
    expect(await shrinkImageFile(jpeg, MAX_PIXELS)).toBe(jpeg)
    globalThis.createImageBitmap = mock(async () => {
        throw new Error('decode')
    })
    expect(await shrinkImageFile(jpeg, MAX_PIXELS)).toBe(jpeg)
})
