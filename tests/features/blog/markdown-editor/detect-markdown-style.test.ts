import { describe, expect, test } from 'bun:test'
import { detectMarkdownStyle } from '@features/blog/markdown-editor/detect-markdown-style'

const CARET = '|'

const detect = (marked: string) => {
    const styles = detectMarkdownStyle(marked.replace(CARET, ''), marked.indexOf(CARET))

    return Object.entries(styles)
        .filter(([, isOn]) => isOn)
        .map(([name]) => name)
}

describe('detectMarkdownStyle', () => {
    test.each([
        ['* 가\n* 나|\n* 다', []],
        ['* 가 |나 * 다', []],
        ['* *가|* 나', ['isItalic']],
        ['**가** 사|이 **나**', []],
        ['**가**|', []],
        ['가**|나**다', ['isBold']],
        ['**가 *나|* 다**', ['isBold', 'isItalic']],
        ['**가| *나***', ['isBold']],
        ['***가|***', ['isBold', 'isItalic']],
        ['***가** 나|*', ['isItalic']],
        ['~~가 **나|**~~', ['isBold', 'isStrikethrough']],
        ['**가 |', []],
        ['**가\n나|**', []],
        ['`**가|**`', []],
        ['\\*가|*', []],
        [`**${'가'.repeat(150)}|${'나'.repeat(150)}**`, ['isBold']],
    ])('%j 의 서식', (marked, expected) => {
        expect(detect(marked)).toEqual(expected)
    })

    test.each([
        ['```ts\n**가|**\n```', ['isCode']],
        ['```\n가\n```\n나|', []],
        ['글 ``` 가운데\n나|', []],
        ['```\n가 ``` 나\n다|\n```', ['isCode']],
        ['```\n가|', ['isCode']],
        ['가|\n```\n나\n```', []],
    ])('코드 블록은 줄 머리의 기호만 센다: %j', (marked, expected) => {
        expect(detect(marked)).toEqual(expected)
    })

    test('링크 안에서만 링크가 켜지고 이스케이프한 대괄호를 글자로 본다', () => {
        expect(detect(String.raw`[가\]|나](url)`)).toEqual(['isLink'])
        expect(detect('[가](url) |')).toEqual([])
    })
})
