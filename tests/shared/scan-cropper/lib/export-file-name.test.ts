import { describe, expect, test } from 'bun:test'
import { buildDefaultExportBase, buildExportFileName } from '@shared/scan-cropper/lib/export-file-name'

describe('buildDefaultExportBase', () => {
    test.each([
        ['receipt.final.heic', 'receipt.final-scan'],
        ['영수증.jpg', '영수증-scan'],
        ['.png', 'scan-scan'],
        [`${'a'.repeat(100)}.png`, `${'a'.repeat(72)}-scan`],
    ])('%s 의 기본 이름을 만든다', (fileName, expected) => {
        expect(buildDefaultExportBase(fileName)).toBe(expected)
    })
})

describe('buildExportFileName', () => {
    test('형식에 맞는 확장자를 붙인다', () => {
        expect(buildExportFileName('receipt', 'png')).toBe('receipt.png')
        expect(buildExportFileName('receipt', 'jpeg')).toBe('receipt.jpg')
    })

    test('파일 이름에 쓸 수 없는 글자를 바꾼다', () => {
        expect(buildExportFileName('a/b:c*d', 'png')).toBe('a-b-c-d.png')
    })

    test('비어 있으면 기본 이름을 쓰고 길면 자른다', () => {
        expect(buildExportFileName('   ', 'png')).toBe('scan.png')
        expect(buildExportFileName('a'.repeat(100), 'png')).toBe(`${'a'.repeat(80)}.png`)
    })
})
