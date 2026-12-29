import { expect, test } from 'bun:test'
import { createFileName } from '@shared/memo/lib/create-file-name'

test.each([
    ['주간 회의록', '주간 회의록.md'],
    ['12/29: "정리"', '12 29 정리.md'],
    ['..', 'memo.md'],
    ['', 'memo.md'],
])('%p 의 파일 이름', (title, name) => {
    expect(createFileName(title, 'md')).toBe(name)
})
