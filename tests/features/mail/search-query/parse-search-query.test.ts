import { describe, expect, test } from 'bun:test'
import { buildSearchQuery, parseSearchQuery, removeOperator } from '@features/mail/search-query/parse-search-query'

describe('parseSearchQuery', () => {
    test.each([
        ['', { q: '' }],
        ['hello world', { q: 'hello world' }],
        ['  hello   world  ', { q: 'hello world' }],
        ['from:kim to:bob@example.com', { q: '', fromAddress: 'kim', toAddress: 'bob@example.com' }],
        ['from:"kim lee" report', { q: 'report', fromAddress: 'kim lee' }],
        ['report from:"kim lee" urgent', { q: 'report urgent', fromAddress: 'kim lee' }],
        ['"quarterly report" from:kim', { q: 'quarterly report', fromAddress: 'kim' }],
        ['from:a from:b', { q: '', fromAddress: 'b' }],
        ['has:attachment', { q: '', hasAttachment: true }],
        ['is:unread', { q: '', isRead: false }],
        ['is:read', { q: '', isRead: true }],
        ['is:starred', { q: '', isStarred: true }],
        ['after:2024-01-01 before:2024-12-31', { q: '', after: '2024-01-01', before: '2024-12-31' }],
        ['from:kim is:unread has:attachment quarterly report', { q: 'quarterly report', fromAddress: 'kim', isRead: false, hasAttachment: true }],
        ['FROM:kim IS:UNREAD HAS:Attachment', { q: '', fromAddress: 'kim', isRead: false, hasAttachment: true }],
        ['report account:all in:anywhere', { q: 'report', allAccounts: true, includeJunk: true }],
    ])('%s 의 연산자와 검색어를 나눈다', (input, expected) => {
        expect(parseSearchQuery(input)).toEqual(expected)
    })

    test.each(['has:document', 'is:important', 'foo:bar hello', 'account:work in:inbox', 'before:2024-13-40', 'before:2024-02-30', 'after:notadate'])(
        '모르는 연산자와 없는 날짜인 %s 는 검색어로 남긴다',
        (input) => {
            expect(parseSearchQuery(input)).toEqual({ q: input })
        },
    )
})

describe('buildSearchQuery', () => {
    test.each([
        [{ q: 'hello', fromAddress: 'kim' }, 'hello from:kim'],
        [{ q: '', fromAddress: 'kim lee' }, 'from:"kim lee"'],
        [{ q: '', isRead: true }, 'is:read'],
        [{ q: '', isRead: false }, 'is:unread'],
        [{ q: 'report', isStarred: true, allAccounts: true, includeJunk: true }, 'report is:starred account:all in:anywhere'],
    ])('%o 를 검색어, 연산자, 범위 순서로 적는다', (parsed, expected) => {
        expect(buildSearchQuery(parsed)).toBe(expected)
    })

    test('적은 글을 다시 읽으면 같은 조건이 된다', () => {
        const parsed = parseSearchQuery(
            'quarterly report from:"kim lee" to:bob is:unread has:attachment after:2024-01-01 before:2024-02-01 in:anywhere',
        )
        expect(parseSearchQuery(buildSearchQuery(parsed))).toEqual(parsed)
    })
})

describe('removeOperator', () => {
    test('연산자 하나만 지우고 받은 값은 바꾸지 않는다', () => {
        const parsed = parseSearchQuery('from:kim is:unread hello')
        expect(buildSearchQuery(removeOperator(parsed, 'fromAddress'))).toBe('hello is:unread')
        expect(parsed.fromAddress).toBe('kim')
    })
})
