import { expect, test } from 'bun:test'
import { createFileName, createSafeName } from '@shared/memo/lib/create-file-name'

test.each([
    ['회의 메모', '회의 메모'],
    ['a/b: c?', 'a b c'],
    ['..숨은 글', '숨은 글'],
    ['끝의 점은 윈도우가 받지 않는다. .', '끝의 점은 윈도우가 받지 않는다'],
    ['가'.normalize('NFD'), '가'],
    ['...', 'memo'],
])('%s 를 어디서나 쓸 수 있는 이름으로 바꾼다', (title, expected) => {
    expect(createSafeName(title)).toBe(expected)
    expect(createFileName(title, 'md')).toBe(`${expected}.md`)
})
