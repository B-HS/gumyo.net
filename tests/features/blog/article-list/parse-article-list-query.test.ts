import { describe, expect, test } from 'bun:test'
import type { ArticleListSearchParams } from '@features/blog/article-list/article-list-query.type'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { parseArticleListQuery } from '@features/blog/article-list/parse-article-list-query'
import { parseArticleListStatus } from '@features/blog/article-list/parse-article-list-status'

const parse = (params: ArticleListSearchParams) => parseArticleListQuery(params, { categoryIds: [1, 2], tagIds: [1, 2, 3] })

test('값이 없으면 첫 쪽의 전체 목록이다', () => {
    expect(parse({})).toEqual({ categoryId: undefined, tagIds: [], keyword: undefined, isNoticeOnly: false, status: undefined, page: 1 })
})

test('고를 수 있는 번호만 남기고 되풀이한 태그는 하나로 줄인다', () => {
    expect(parse({ categoryId: '9', tagIds: '2, 1,2,9' })).toMatchObject({ categoryId: undefined, tagIds: [2, 1] })
})

test('옛 tagId 주소를 읽고 tagIds 가 있으면 그쪽을 쓴다', () => {
    expect(parse({ tagId: '3' }).tagIds).toEqual([3])
    expect(parse({ tagId: '3', tagIds: '1' }).tagIds).toEqual([1])
})

test('다른 표기의 숫자는 없는 값으로 본다', () => {
    expect(parse({ page: '1e1', categoryId: '0x1', tagIds: '2.0,+1,03' })).toMatchObject({ page: 1, categoryId: undefined, tagIds: [] })
})

test('쪽 번호는 1000 을 넘지 않는다', () => {
    expect(parse({ page: '5000' }).page).toBe(1000)
})

describe('검색어', () => {
    test('100자째의 이모지를 자르지 않고 주소로 만들 수 있다', () => {
        const query = parse({ keyword: `${'a'.repeat(99)}😀b` })

        expect(query.keyword).toBe(`${'a'.repeat(99)}😀`)
        expect(buildArticleListHref(query)).toEndWith('a%F0%9F%98%80')
    })

    test('공백만 있으면 없는 값이고 가운데 공백은 그대로다', () => {
        expect(parse({ keyword: '  ' }).keyword).toBeUndefined()
        expect(parse({ keyword: ' a  b ' }).keyword).toBe('a  b')
    })
})

test('상태는 주소에서 따로 읽고 넘긴 값만 쓴다', () => {
    expect(parseArticleListStatus({ status: 'draft' })).toBe('draft')
    expect(parseArticleListStatus({ status: ['hidden', 'draft'] })).toBe('hidden')
    expect(parseArticleListStatus({ status: 'published' })).toBeUndefined()
    expect(parse({ status: 'draft' }).status).toBeUndefined()
})
