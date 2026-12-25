import { describe, expect, test } from 'bun:test'
import { decodeHdr } from '@shared/scan-cropper/lib/decode-hdr'
import { bytesOf } from '@tests/support/scan-cropper/bytes-of'

describe('decodeHdr', () => {
    test('RGBE 픽셀을 tone-map해 RGBA로 디코딩한다', async () => {
        const header = '#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 2\n'
        const pixels = new Uint8Array([128, 0, 0, 128, 64, 64, 64, 129])
        const image = await decodeHdr(new Blob([bytesOf(bytesOf(header), pixels)]))

        expect(image.width).toBe(2)
        expect(image.height).toBe(1)
        expect(image.data[0]).toBeGreaterThan(0)
        expect(image.data[1]).toBe(0)
        expect(image.data[3]).toBe(255)
        expect(image.data[4]).toBeGreaterThan(0)
    })

    test('잘못된 헤더는 hdr 오류로 처리한다', async () => {
        await expect(decodeHdr(new Blob([bytesOf('not-a-radiance-file')]))).rejects.toMatchObject({ code: 'hdr-failed' })
    })
})
