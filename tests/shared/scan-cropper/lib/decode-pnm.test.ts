import { describe, expect, test } from 'bun:test'
import { ImageLoadError } from '@shared/scan-cropper/lib/errors'
import { decodePnm } from '@shared/scan-cropper/lib/decode-pnm'
import { bytesOf } from '@tests/support/scan-cropper/bytes-of'

describe('decodePnm', () => {
    test('ASCII P3를 RGBA로 디코딩한다', async () => {
        const image = await decodePnm(new Blob([bytesOf('P3\n2 1\n255\n255 0 0 0 255 0\n')]))

        expect(image.width).toBe(2)
        expect(image.height).toBe(1)
        expect([...image.data]).toEqual([255, 0, 0, 255, 0, 255, 0, 255])
    })

    test('binary P6를 RGBA로 디코딩한다', async () => {
        const image = await decodePnm(new Blob([bytesOf('P6\n2 1\n255\n', new Uint8Array([255, 0, 0, 0, 255, 0]))]))

        expect([...image.data]).toEqual([255, 0, 0, 255, 0, 255, 0, 255])
    })

    test('P4 bitmap의 1비트를 흑백으로 디코딩한다', async () => {
        const image = await decodePnm(new Blob([bytesOf('P4\n2 1\n', new Uint8Array([0b10000000]))]))

        expect([...image.data]).toEqual([0, 0, 0, 255, 255, 255, 255, 255])
    })

    test('P7 PAM RGBA를 디코딩한다', async () => {
        const image = await decodePnm(
            new Blob([bytesOf('P7\nWIDTH 1\nHEIGHT 1\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n', new Uint8Array([10, 20, 30, 40]))]),
        )

        expect([...image.data]).toEqual([10, 20, 30, 40])
    })

    test('공백 없이 쓴 P1 을 디코딩하고 주석은 건너뛴다', async () => {
        const image = await decodePnm(new Blob([bytesOf('P1\n4 1\n10# 11\n1 0')]))

        expect([...image.data].filter((_, index) => index % 4 === 0)).toEqual([0, 255, 0, 255])
    })

    test('P1 의 픽셀이 모자라거나 0 과 1 이 아니면 pnm 오류로 처리한다', async () => {
        await expect(decodePnm(new Blob([bytesOf('P1\n4 1\n101')]))).rejects.toMatchObject({ code: 'pnm-failed' })
        await expect(decodePnm(new Blob([bytesOf('P1\n4 1\n1012')]))).rejects.toMatchObject({ code: 'pnm-failed' })
    })

    test('ENDHDR 전에 끊긴 P7 은 멈추지 않고 pnm 오류로 끝난다', async () => {
        await expect(decodePnm(new Blob([bytesOf('P7\nWIDTH 1\nHEIGHT 1\n')]))).rejects.toMatchObject({ code: 'pnm-failed' })
    })

    test('잘못된 헤더는 pnm 오류로 처리한다', async () => {
        await expect(decodePnm(new Blob([bytesOf('P9\n1 1\n255\n')]))).rejects.toBeInstanceOf(ImageLoadError)
    })
})
