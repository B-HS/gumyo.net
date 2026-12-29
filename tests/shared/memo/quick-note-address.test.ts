import { expect, test } from 'bun:test'
import { readSharedNote } from '@shared/memo/lib/quick-note-address'

const read = (query: Record<string, string>, pathname = '/app/quick') => readSharedNote(pathname, new URLSearchParams(query))

test('다른 화면의 주소에는 나눈 것이 없다', () => {
    expect(read({ text: '글' }, '/app')).toBeNull()
})

test.each([
    ['글만', { text: ' 사 올 것 ' }, { text: '사 올 것', url: null, title: '' }],
    ['주소와 제목', { url: 'https://example.com/a', title: '글' }, { text: '', url: 'https://example.com/a', title: '글' }],
    ['글 끝의 주소', { text: '볼 것 https://example.com/a', title: '글' }, { text: '볼 것', url: 'https://example.com/a', title: '글' }],
    ['제목을 되풀이한 글', { text: '글 https://example.com/a', title: '글' }, { text: '', url: 'https://example.com/a', title: '글' }],
    ['웹이 아닌 주소', { url: 'javascript:alert(1)' }, { text: '', url: null, title: '' }],
])('%s', (_name, query, note) => {
    expect(read(query as Record<string, string>)).toEqual(note)
})
