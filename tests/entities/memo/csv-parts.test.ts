import { describe, expect, test } from 'bun:test'
import { createCsvPieces, decodeCsv, readCsvCells, readCsvTable } from '@entities/memo/database/csv-parts'

const read = (text: string) => {
    const table = readCsvTable(text)
    return table === null ? null : [table.head, ...table.lines].map((line) => readCsvCells(line, table.separator))
}

describe('reading a table', () => {
    test.each([
        [
            'commas',
            '\ufeff이름,값\r\n우유,2\r\n',
            [
                ['이름', '값'],
                ['우유', '2'],
            ],
        ],
        [
            'semicolons',
            '이름;값\n우유;1,5',
            [
                ['이름', '값'],
                ['우유', '1,5'],
            ],
        ],
        [
            'tabs',
            '이름\t값\n우유\t',
            [
                ['이름', '값'],
                ['우유', ''],
            ],
        ],
        [
            'quotes around separators and lines',
            'a,b\n"가, 나","첫 줄\n둘째 줄"',
            [
                ['a', 'b'],
                ['가, 나', '첫 줄\n둘째 줄'],
            ],
        ],
        [
            'doubled quotes',
            'a,b\n"그는 ""네"" 라고",""""',
            [
                ['a', 'b'],
                ['그는 "네" 라고', '"'],
            ],
        ],
    ])('takes %s', (_name, text, cells) => {
        expect(read(text)).toEqual(cells)
    })

    test('needs a line below the head', () => {
        expect(readCsvTable('이름,값\n\n')).toBeNull()
        expect(readCsvTable('')).toBeNull()
    })
})

test('reads what Excel writes on a Korean computer', () => {
    expect(decodeCsv(new Uint8Array([0xc0, 0xcc, 0xb8, 0xa7]).buffer)).toBe('이름')
    expect(decodeCsv(new TextEncoder().encode('이름').buffer)).toBe('이름')
    expect(decodeCsv(new Uint8Array([0xff, 0xfe, 0xff]).buffer)).toBeNull()
})

test('sends at most 500 lines at once, each time with the head', () => {
    const lines = Array.from({ length: 1201 }, (_, index) => `행 ${index}`)
    const pieces = createCsvPieces({ head: '이름', lines, separator: ',' })
    expect(pieces.map(({ count }) => count)).toEqual([500, 500, 201])
    expect(pieces[2]?.csv.split('\n').slice(0, 2)).toEqual(['이름', '행 1000'])
})

test('sends less than a megabyte at once', () => {
    const lines = Array.from({ length: 5 }, () => '가'.repeat(120_000))
    const pieces = createCsvPieces({ head: '이름', lines, separator: ',' })
    expect(pieces.map(({ count }) => count)).toEqual([2, 2, 1])
})
