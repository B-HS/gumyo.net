import { describe, expect, test } from 'bun:test'
import UTIF from 'utif'
import { decodeTiff } from '@shared/scan-cropper/lib/decode-tiff'
import { bytesOf } from '@tests/support/scan-cropper/bytes-of'

const RED = [255, 0, 0, 255]
const BLUE = [0, 0, 255, 255]

type Page = { width: number; height: number; offset: number; orientation?: number }

const createPage = ({ width, height, offset, orientation = 1 }: Page) => ({
    t256: [width],
    t257: [height],
    t258: [8, 8, 8, 8],
    t259: [1],
    t262: [2],
    t273: [offset],
    t274: [orientation],
    t277: [4],
    t278: [height],
    t279: [width * height * 4],
    t338: [1],
})

const createTiff = (pages: Page[], pixels: number[]) => {
    const file = new Uint8Array(3000)
    file.set(new Uint8Array(Reflect.apply(UTIF.encode, UTIF, [pages.map(createPage)])))
    file.set(pixels, 1000)
    return new Blob([file])
}

describe('decodeTiff', () => {
    test('여러 쪽이면 가장 큰 쪽을 고른다', async () => {
        const image = await decodeTiff(
            createTiff(
                [
                    { width: 2, height: 2, offset: 1000 },
                    { width: 20, height: 10, offset: 2000 },
                ],
                [],
            ),
        )

        expect([image.width, image.height]).toEqual([20, 10])
    })

    test('4000만 화소를 넘으면 풀지 않고 decode-too-large 로 끝난다', async () => {
        await expect(decodeTiff(createTiff([{ width: 9000, height: 9000, offset: 1000 }], []))).rejects.toMatchObject({ code: 'decode-too-large' })
    })

    test.each([
        [1, 2, 1, [RED, BLUE]],
        [2, 2, 1, [BLUE, RED]],
        [3, 2, 1, [BLUE, RED]],
        [4, 2, 1, [RED, BLUE]],
        [5, 1, 2, [RED, BLUE]],
        [6, 1, 2, [RED, BLUE]],
        [7, 1, 2, [BLUE, RED]],
        [8, 1, 2, [BLUE, RED]],
    ])('방향 %i 을 %ix%i 로 바로 세운다', async (orientation, width, height, pixels) => {
        const image = await decodeTiff(createTiff([{ width: 2, height: 1, offset: 1000, orientation }], [...RED, ...BLUE]))

        expect([image.width, image.height]).toEqual([width, height])
        expect([...image.data]).toEqual(pixels.flat())
    })

    test('방향 6 은 여러 행에서도 시계 방향으로 돌린다', async () => {
        const pixels = [1, 2, 3, 4, 5, 6].flatMap((value) => [value, 0, 0, 255])
        const image = await decodeTiff(createTiff([{ width: 3, height: 2, offset: 1000, orientation: 6 }], pixels))

        expect([image.width, image.height]).toEqual([2, 3])
        expect([...image.data].filter((_, index) => index % 4 === 0)).toEqual([4, 1, 5, 2, 6, 3])
    })

    test('쪽 목록이 처음으로 돌아가면 해석기에 넘기지 않고 끝낸다', async () => {
        const file = await createTiff([{ width: 2, height: 1, offset: 1000 }], []).arrayBuffer()
        const view = new DataView(file)
        const firstDirectory = view.getUint32(4)
        view.setUint32(firstDirectory + 2 + view.getUint16(firstDirectory) * 12, firstDirectory)

        await expect(decodeTiff(new Blob([file]))).rejects.toMatchObject({ code: 'tiff-failed' })
    })

    test('TIFF 가 아니면 tiff 오류로 처리한다', async () => {
        await expect(decodeTiff(new Blob([bytesOf('not a tiff')]))).rejects.toMatchObject({ code: 'tiff-failed' })
    })
})
