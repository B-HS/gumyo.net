import { describe, expect, test } from 'bun:test'
import { decodeTga } from '@shared/scan-cropper/lib/decode-tga'
import { bytesOf } from '@tests/support/scan-cropper/bytes-of'

const createHeader = (width: number, height: number, imageDescriptor: number) => {
    const header = new Uint8Array(18)
    header[2] = 2
    new DataView(header.buffer).setUint16(12, width, true)
    new DataView(header.buffer).setUint16(14, height, true)
    header[16] = 24
    header[17] = imageDescriptor
    return header
}

describe('decodeTga', () => {
    test('bottom-left 원점 24비트 TGA를 위에서 아래로 뒤집어 디코딩한다', async () => {
        const pixels = new Uint8Array([255, 0, 0, 255, 255, 255, 0, 0, 255, 0, 255, 0])
        const image = await decodeTga(new Blob([bytesOf(createHeader(2, 2, 0), pixels)]))

        expect(image.width).toBe(2)
        expect(image.height).toBe(2)
        expect([...image.data]).toEqual([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255])
    })

    test('RLE true-color 패킷을 디코딩한다', async () => {
        const header = createHeader(2, 1, 0x20)
        header[2] = 10
        const image = await decodeTga(new Blob([bytesOf(header, new Uint8Array([0x81, 0, 0, 255]))]))

        expect([...image.data]).toEqual([255, 0, 0, 255, 255, 0, 0, 255])
    })

    test('알파 비트가 0 인 32비트 TGA 는 불투명하고, 있으면 알파를 쓴다', async () => {
        const createPixel = (imageDescriptor: number) => {
            const header = createHeader(1, 1, imageDescriptor)
            header[16] = 32
            return new Blob([bytesOf(header, [10, 20, 30, 0])])
        }

        expect([...(await decodeTga(createPixel(0x20))).data]).toEqual([30, 20, 10, 255])
        expect([...(await decodeTga(createPixel(0x28))).data]).toEqual([30, 20, 10, 0])
    })

    test('잘못된 헤더는 tga 오류로 처리한다', async () => {
        await expect(decodeTga(new Blob([new Uint8Array(18)]))).rejects.toMatchObject({ code: 'tga-failed' })
    })
})
