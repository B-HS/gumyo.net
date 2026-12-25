import { describe, expect, test } from 'bun:test'
import { checkTiffDirectories } from '@shared/scan-cropper/lib/check-tiff-directories'

const SUB_DIRECTORY = 330
const MAKER_NOTE = 37500
const WIDTH = 256
const BYTE = 1
const LONG = 4

type Entry = [tag: number, type: number, count: number, value: number]

const createTiff = (entries: Entry[], nextDirectory: number, isLittleEndian: boolean) => {
    const bytes = new Uint8Array(200)
    const view = new DataView(bytes.buffer)
    bytes.fill(isLittleEndian ? 0x49 : 0x4d, 0, 2)
    view.setUint16(2, 42, isLittleEndian)
    view.setUint32(4, 8, isLittleEndian)
    view.setUint16(8, entries.length, isLittleEndian)
    entries.forEach(([tag, type, count, value], index) => {
        const start = 10 + index * 12
        view.setUint16(start, tag, isLittleEndian)
        view.setUint16(start + 2, type, isLittleEndian)
        view.setUint32(start + 4, count, isLittleEndian)
        view.setUint32(start + 8, value, isLittleEndian)
    })
    view.setUint32(10 + entries.length * 12, nextDirectory, isLittleEndian)
    return bytes
}

describe.each([
    ['II', true],
    ['MM', false],
])('%s', (_mark, isLittleEndian) => {
    test('끝나는 목록과 하위 목록은 통과한다', () => {
        const entries: Entry[] = [
            [WIDTH, LONG, 1, 10],
            [SUB_DIRECTORY, LONG, 1, 100],
        ]

        expect(() => checkTiffDirectories(createTiff(entries, 120, isLittleEndian))).not.toThrow()
    })

    test.each<[string, Entry[], number]>([
        ['다음 쪽이 자기 자신이다', [], 8],
        ['하위 목록이 자기 자신이다', [[SUB_DIRECTORY, LONG, 1, 8]], 0],
        ['제조사 기록이 자기 자신이다', [[MAKER_NOTE, BYTE, 8, 8]], 0],
        ['값의 수가 파일보다 많다', [[WIDTH, LONG, 0xffffffff, 10]], 0],
    ])('%s', (_name, entries, nextDirectory) => {
        expect(() => checkTiffDirectories(createTiff(entries, nextDirectory, isLittleEndian))).toThrow('tiff-failed')
    })
})
