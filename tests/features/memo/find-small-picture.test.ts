import { expect, test } from 'bun:test'
import { findSmallPicture, type PictureShape } from '@features/memo/page-icon/find-small-picture'

/** Writes pictures that take some bytes for every pixel. */
const createWriter = (bytesPerPixel: Readonly<Record<string, number>>, writtenType = (type: string) => type) => {
    const tried: PictureShape[] = []
    const write = async (shape: PictureShape) => {
        tried.push(shape)
        const type = writtenType(shape.type)
        return new Blob([new Uint8Array(Math.ceil(shape.side ** 2 * (bytesPerPixel[type] ?? 0)))], { type })
    }
    return { tried, write }
}

test('keeps the full size of a picture that is small enough', async () => {
    const { tried, write } = createWriter({ 'image/webp': 0.3 })
    expect((await findSmallPicture(write, true))?.type).toBe('image/webp')
    expect(tried).toEqual([{ side: 128, type: 'image/webp' }])
})

test('writes a photo as JPEG where the browser cannot write WebP', async () => {
    const { tried, write } = createWriter({ 'image/png': 3, 'image/jpeg': 0.4 }, (type) => (type === 'image/webp' ? 'image/png' : type))
    expect((await findSmallPicture(write, true))?.type).toBe('image/jpeg')
    expect(tried.map(({ side }) => side)).toEqual([128, 128])
})

test('makes a picture with gaps smaller instead of filling them', async () => {
    const { tried, write } = createWriter({ 'image/png': 3 }, () => 'image/png')
    const picture = await findSmallPicture(write, false)
    expect(picture?.type).toBe('image/png')
    expect(picture?.size).toBeLessThanOrEqual(8192)
    expect(tried.map(({ side }) => side)).toEqual([128, 96, 64, 48])
})

test('gives up on what the hub does not take', async () => {
    const { write } = createWriter({ 'image/bmp': 0.1 }, () => 'image/bmp')
    expect(await findSmallPicture(write, false)).toBeNull()
})
