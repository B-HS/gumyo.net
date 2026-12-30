import { describe, expect, test } from 'bun:test'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { type ArticleListSeoSource, buildArticleListMetadata, isArticleListIndexable } from '@features/blog/seo/article-list-metadata'
import { buildArticleMetadata, toArticleDescription } from '@features/blog/seo/article-metadata'
import { buildHomeMetadata } from '@features/blog/seo/home-metadata'
import { buildLogMetadata } from '@features/blog/seo/log-metadata'
import { buildRootMetadata } from '@features/blog/seo/site-metadata'
import { PAGINATION } from '@tests/support/fake-hub'
import { POST, POST_DETAIL } from '@tests/support/post-fixture'

const ORIGIN = 'https://blog.gumyo.net'
const SETTINGS = { profile: { ...DEFAULT_SITE_PROFILE, name: '바꾼 이름' }, about: [], tools: [], githubHref: null }
const QUERY = { tagIds: [], isNoticeOnly: false, page: 1 }
const SOURCE: ArticleListSeoSource = {
    query: QUERY,
    categories: [{ id: 1, label: 'React' }],
    tags: [{ id: 3, label: 'bun' }],
    result: { data: [POST], pagination: { ...PAGINATION, total: 34, totalPages: 2 } },
    canonicalPath: '/article',
}

test('루트는 설정의 이름을 작성자로 쓰고 비어 있는 소유 확인 값은 넣지 않는다', () => {
    const metadata = buildRootMetadata(SETTINGS)

    expect(metadata).toMatchObject({
        authors: [{ name: '바꾼 이름', url: ORIGIN }],
        creator: '바꾼 이름',
        publisher: '바꾼 이름',
        alternates: { types: { 'application/rss+xml': '/feed.xml' } },
    })
    expect(metadata.verification).toEqual({ other: {} })
})

test('모든 화면에 피드 주소가 있다', () => {
    const pages = [
        buildHomeMetadata(SETTINGS),
        buildLogMetadata(2, SETTINGS),
        buildArticleListMetadata(SOURCE, SETTINGS),
        buildArticleMetadata({ post: POST_DETAIL }),
    ]

    pages.forEach(({ alternates }) => expect(alternates).toMatchObject({ types: { 'application/rss+xml': '/feed.xml' } }))
})

test('로그의 둘째 쪽은 제목과 주소에 쪽 번호가 있다', () => {
    expect(buildLogMetadata(2, SETTINGS)).toMatchObject({ title: '로그 - 2페이지', alternates: { canonical: `${ORIGIN}/log/page/2` } })
})

test('글은 마크다운 주소와 발행 정보를 담는다', () => {
    expect(buildArticleMetadata({ post: POST_DETAIL })).toMatchObject({
        alternates: { canonical: `${ORIGIN}/article/7`, types: { 'text/markdown': '/article/7.md' } },
        openGraph: { type: 'article', authors: [ORIGIN], tags: ['bun'] },
        twitter: { card: 'summary_large_image' },
    })
})

describe('설명문', () => {
    test('경계의 이모지를 반으로 자르지 않는다', () => {
        expect(toArticleDescription(`${'가'.repeat(198)}😀나다`)).toBe(`${'가'.repeat(198)}😀…`)
    })

    test('줄바꿈과 이어진 공백을 한 칸으로 줄인다', () => {
        expect(toArticleDescription(' 첫 줄\n\n둘째  줄 ')).toBe('첫 줄 둘째 줄')
    })
})

describe('글 목록', () => {
    test('카테고리와 쪽은 색인하고 나머지 조건은 색인하지 않는다', () => {
        expect(isArticleListIndexable({ ...QUERY, categoryId: 1, page: 2 })).toBe(true)
        expect(buildArticleListMetadata(SOURCE, SETTINGS)).not.toHaveProperty('robots')

        const filters = [{ keyword: 'a' }, { tagIds: [3] }, { isNoticeOnly: true }, { status: 'draft' as const }]
        filters.forEach((filter) =>
            expect(buildArticleListMetadata({ ...SOURCE, query: { ...QUERY, ...filter } }, SETTINGS)).toMatchObject({
                robots: { index: false, follow: true },
            }),
        )
    })

    test('검색 한도에 걸리면 제목은 같고 설명에 글 수가 없다', () => {
        const source = { ...SOURCE, query: { ...QUERY, keyword: 'bun', page: 2 } }
        const found = buildArticleListMetadata(source, SETTINGS)
        const limited = buildArticleListMetadata({ ...source, result: undefined }, SETTINGS)

        expect(found).toHaveProperty('description', '"bun" 검색 결과 글 34편입니다. 2/2페이지.')
        expect(limited).toHaveProperty('description', '"bun" 검색 결과 글입니다. 2페이지.')
        expect(limited.title).toBe(found.title)
    })
})
