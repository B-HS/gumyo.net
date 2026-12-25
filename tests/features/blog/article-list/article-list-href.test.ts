import { expect, test } from 'bun:test'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { buildArticleListResetHref } from '@features/blog/article-list/build-article-list-reset-href'

const EMPTY = { tagIds: [], isNoticeOnly: false, page: 1 }
const HALF_EMOJI = '😀'.slice(0, 1)

test('조건이 없으면 경로만 남는다', () => {
    expect(buildArticleListHref(EMPTY)).toBe('/article')
})

test('쿼리의 순서와 쉼표, 공백 표기가 옛 주소와 같다', () => {
    expect(buildArticleListHref({ categoryId: 3, tagIds: [2, 1], keyword: 'a b,c&한', isNoticeOnly: true, status: 'draft', page: 2 })).toBe(
        '/article?categoryId=3&tagIds=2,1&keyword=a%20b,c%26%ED%95%9C&notice=true&status=draft&page=2',
    )
})

test('반쪽 글자가 있어도 던지지 않는다', () => {
    expect(buildArticleListHref({ ...EMPTY, keyword: `a${HALF_EMOJI}` })).toBe('/article?keyword=a%EF%BF%BD')
})

test('모두 지우기는 상태만 남긴다', () => {
    expect(buildArticleListResetHref()).toBe('/article')
    expect(buildArticleListResetHref('hidden')).toBe('/article?status=hidden')
})
