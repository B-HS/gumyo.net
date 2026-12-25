import { expect, test } from 'bun:test'
import { QUERY_KEY } from '@shared/query/query-key'
import { TRENDER_QUERY_KEY } from '@shared/trender/query/query-key'

test('기사 목록은 조건마다 다른 키다', () => {
    expect(TRENDER_QUERY_KEY.ARTICLES.LIST({ lang: 'ko', q: 'a' })).toEqual(['trender', 'articles', { lang: 'ko', q: 'a' }])
})

test('개인 자료는 로그아웃이 지우는 viewer 로 시작하고 사용자마다 다르다', () => {
    expect(TRENDER_QUERY_KEY.MARKS.ALL('user-1')).toEqual(['viewer', 'trender', 'user-1', 'marks'])
    expect(TRENDER_QUERY_KEY.BOOKMARKS('user-1')).toEqual(['viewer', 'trender', 'user-1', 'bookmarks'])
    expect(TRENDER_QUERY_KEY.BOOKMARKS('user-1')[0]).toBe(QUERY_KEY.VIEWER.ALL[0])
})

test('표시는 id 의 순서가 달라도 같은 키다', () => {
    const marksKey = TRENDER_QUERY_KEY.MARKS.LIST('user-1', { articleIds: [10, 9], reportIds: [2, 1] })
    expect(marksKey).toEqual(['viewer', 'trender', 'user-1', 'marks', { articleIds: [9, 10], reportIds: [1, 2] }])
})
