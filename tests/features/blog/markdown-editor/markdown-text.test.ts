import { describe, expect, test } from 'bun:test'
import { createBlockInsertion } from '@features/blog/markdown-editor/create-block-insertion'
import { createLinkMarkdown } from '@features/blog/markdown-editor/create-link-markdown'
import { getChangedRangeEnd } from '@features/blog/markdown-editor/get-changed-range-end'
import type { TextEdit, TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'
import { toggleCodeFence } from '@features/blog/markdown-editor/toggle-code-fence'
import { toggleMarkdownWrap } from '@features/blog/markdown-editor/toggle-markdown-wrap'

const EDGE = '|'

const parse = (marked: string): [string, TextSelection] => {
    const start = marked.indexOf(EDGE)
    const last = marked.lastIndexOf(EDGE)

    return [marked.replaceAll(EDGE, ''), { start, end: last === start ? start : last - 1 }]
}

const format = ({ text, selection: { start, end } }: TextEdit) =>
    start === end
        ? `${text.slice(0, start)}${EDGE}${text.slice(start)}`
        : `${text.slice(0, start)}${EDGE}${text.slice(start, end)}${EDGE}${text.slice(end)}`

describe('createBlockInsertion', () => {
    test.each([
        ['가|나', '가\n\n[]\n\n|나'],
        ['가|\n나', '가\n\n[]\n|\n나'],
        ['가\n|나', '가\n\n[]\n\n|나'],
        ['가\n\n|나', '가\n\n[]\n\n|나'],
        ['가\n\n|\n\n나', '가\n\n[]|\n\n나'],
        ['|', '[]|'],
        ['|나', '[]\n\n|나'],
        ['가|', '가\n\n[]|'],
        ['가\n|', '가\n\n[]|'],
    ])('%j 에 넣으면 앞뒤에 빈 줄이 하나다', (marked, expected) => {
        const [text, { end }] = parse(marked)
        expect(format(createBlockInsertion(text, end, '[]'))).toBe(expected)
    })
})

describe('toggleMarkdownWrap', () => {
    test.each([
        ['**', '|', '**|**'],
        ['**', '|가|', '**|가|**'],
        ['**', '**|가|**', '|가|'],
        ['**', '|**가**|', '|가|'],
        ['**', '**가|나**', '가|나'],
        ['**', '**가** 사|이 **나**', '**가** 사**|**이 **나**'],
        ['**', '***|가|***', '*|가|*'],
        ['*', '***|가|***', '**|가|**'],
        ['*', '|**가**|', '*|**가**|*'],
        ['*', '* 가\n* 나|\n* 다', '* 가\n* 나*|*\n* 다'],
        ['~~', '~~가|~~', '가|'],
        ['**', '|**가\n나**|', '|가\n나|'],
    ] as const)('%s 를 %j 에서 누른다', (marker, marked, expected) => {
        expect(format(toggleMarkdownWrap(...parse(marked), marker))).toBe(expected)
    })
})

describe('toggleCodeFence', () => {
    test.each([
        ['가|나', '가\n```\n|\n```\n나'],
        ['|가|', '```\n|가|\n```'],
        ['앞\n```ts\n가|나\n```\n뒤', '앞\n가|나\n뒤'],
        ['```\n|가|\n```', '|가|'],
        ['|```\n가\n```|', '|가|'],
        ['```\n|\n```', '|'],
        ['```\n가|', '가|'],
        ['글 ``` 가운데\n|나|', '글 ``` 가운데\n```\n|나|\n```'],
        ['|앞\n```\n가\n```|', '````\n|앞\n```\n가\n```|\n````'],
    ])('%j 에서 코드 단추를 누른다', (marked, expected) => {
        expect(format(toggleCodeFence(...parse(marked)))).toBe(expected)
    })
})

describe('createLinkMarkdown', () => {
    test.each([
        ['|', '[|link text|](url)'],
        ['| 가 |', ' [가](|url|) '],
        ['|배열[1]|', '[배열\\[1\\]](|url|)'],
    ])('%j 를 링크로 바꾼다', (marked, expected) => {
        expect(format(createLinkMarkdown(...parse(marked)))).toBe(expected)
    })
})

test('되돌린 뒤의 커서는 바뀐 곳의 끝이다', () => {
    expect([getChangedRangeEnd('가나다', '가다'), getChangedRangeEnd('가다', '가나다'), getChangedRangeEnd('가', '가')]).toEqual([1, 2, 1])
})
