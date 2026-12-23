import { describe, expect, test } from 'bun:test'
import { decodeQoi } from '@shared/lib/decode-qoi'

const qoiHeader = (width: number, height: number, channels = 4) => {
    const bytes = new Uint8Array(14)
    bytes.set([0x71, 0x6f, 0x69, 0x66])
    new DataView(bytes.buffer).setUint32(4, width)
    new DataView(bytes.buffer).setUint32(8, height)
    bytes[12] = channels
    bytes[13] = 0
    return bytes
}

const concat = (...parts: Uint8Array[]) => {
    const total = parts.reduce((sum, part) => sum + part.length, 0)
    const output = new Uint8Array(total)
    let offset = 0

    for (const part of parts) {
        output.set(part, offset)
        offset += part.length
    }

    return output
}

const endMarker = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 1])

describe('decodeQoi', () => {
    test('RGBA opcode로 2픽셀을 디코딩한다', async () => {
        const image = await decodeQoi(new Blob([concat(qoiHeader(2, 1), new Uint8Array([0xff, 255, 0, 0, 255, 0xff, 0, 255, 0, 255]), endMarker)]))

        expect(image.width).toBe(2)
        expect(image.height).toBe(1)
        expect([...image.data]).toEqual([255, 0, 0, 255, 0, 255, 0, 255])
    })

    test('RUN opcode를 반복 픽셀로 디코딩한다', async () => {
        const image = await decodeQoi(new Blob([concat(qoiHeader(3, 1), new Uint8Array([0xff, 12, 34, 56, 255, 0xc2]), endMarker)]))

        expect([...image.data]).toEqual([12, 34, 56, 255, 12, 34, 56, 255, 12, 34, 56, 255])
    })

    test('잘못된 magic은 qoi 오류로 처리한다', async () => {
        await expect(decodeQoi(new Blob([new Uint8Array(14)]))).rejects.toThrow()
    })
})
