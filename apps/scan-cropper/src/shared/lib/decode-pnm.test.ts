import { describe, expect, test } from 'bun:test'
import { ImageLoadError } from '@shared/lib/errors'
import { decodePnm } from '@shared/lib/decode-pnm'

const ascii = (value: string) => new TextEncoder().encode(value)

const bytesOf = (...parts: Array<string | Uint8Array>) => {
    const chunks = parts.map((part) => (typeof part === 'string' ? ascii(part) : part))
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
    const output = new Uint8Array(total)
    let offset = 0

    for (const chunk of chunks) {
        output.set(chunk, offset)
        offset += chunk.length
    }

    return output
}

describe('decodePnm', () => {
    test('ASCII P3를 RGBA로 디코딩한다', async () => {
        const image = await decodePnm(new Blob([ascii('P3\n2 1\n255\n255 0 0 0 255 0\n')]))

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

    test('잘못된 헤더는 pnm 오류로 처리한다', async () => {
        await expect(decodePnm(new Blob([ascii('P9\n1 1\n255\n')]))).rejects.toBeInstanceOf(ImageLoadError)
    })
})
