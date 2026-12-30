import { expect, test } from 'bun:test'
import { splitSlides } from '@features/memo/present/read-slides'

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const DIVIDER = { type: 'horizontalRule' }
const EMPTY = { type: 'paragraph' }

test('구분선마다 장을 나눈다', () => {
    expect(splitSlides([paragraph('하나'), DIVIDER, paragraph('둘'), paragraph('셋')])).toEqual([
        [paragraph('하나')],
        [paragraph('둘'), paragraph('셋')],
    ])
})

test('아무것도 없는 장은 건너뛰고 첫 장은 제목을 위해 남긴다', () => {
    expect(splitSlides([DIVIDER, paragraph('하나'), DIVIDER, EMPTY, DIVIDER])).toEqual([[], [paragraph('하나')]])
    expect(splitSlides([])).toEqual([[]])
})
