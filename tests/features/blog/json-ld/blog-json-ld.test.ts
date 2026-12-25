import { describe, expect, mock, test } from 'bun:test'
import { DEFAULT_SITE_PROFILE } from '@entities/site-settings/site-settings.constant'
import { OWNER_USER_ID } from '@shared/blog/constants/site'
import { PAGINATION, TIMESTAMP } from '@tests/support/fake-hub'
import { POST, POST_DETAIL } from '@tests/support/post-fixture'

mock.module('@shared/blog/lib/images/profile.jpeg', () => ({ default: { src: '/profile.jpeg', width: 100, height: 100 } }))

const { buildArticleJsonLd } = await import('@features/blog/json-ld/article-json-ld')
const { buildArticleListJsonLd } = await import('@features/blog/json-ld/article-list-json-ld')
const { buildHomeJsonLd } = await import('@features/blog/json-ld/home-json-ld')
const { buildLogJsonLd } = await import('@features/blog/json-ld/log-json-ld')

const ORIGIN = 'https://blog.gumyo.net'
const SITE = { profile: DEFAULT_SITE_PROFILE, about: [] }
const LIST = { query: { tagIds: [], isNoticeOnly: false, page: 2 }, categories: [], tags: [], canonicalPath: '/article?page=2' }

test('루트 주소에는 끝 슬래시가 없고 @id 는 예전과 같다', () => {
    const [website, owner, blog] = buildHomeJsonLd([POST], SITE)

    expect(website).toMatchObject({ '@id': `${ORIGIN}/#website`, 'url': ORIGIN })
    expect(owner).toMatchObject({ '@id': `${ORIGIN}/#owner`, 'url': ORIGIN, 'image': `${ORIGIN}/profile.jpeg` })
    expect(blog).toMatchObject({ '@id': `${ORIGIN}/#blog`, 'url': ORIGIN })
})

test('글에는 공개 댓글만 담고 첫 경로는 루트 주소다', () => {
    const comment = { userName: '손님', createdAt: TIMESTAMP, comment: '공개', isHide: false }
    const comments = [comment, { ...comment, comment: '비밀', isHide: true }]
    const [article, breadcrumb] = buildArticleJsonLd({ detail: { post: POST_DETAIL }, comments, siteSource: SITE })

    expect(article).toHaveProperty('comment.length', 1)
    expect(article).toHaveProperty('comment.0.text', '공개')
    expect(breadcrumb).toHaveProperty('itemListElement.0.item', ORIGIN)
})

describe('글 목록', () => {
    test('둘째 쪽의 번호가 이어진다', () => {
        const result = { data: [POST], pagination: { ...PAGINATION, page: 2, limit: 24 } }

        expect(buildArticleListJsonLd({ ...LIST, result }, SITE)?.[0]).toHaveProperty('mainEntity.itemListElement.0.position', 25)
    })

    test('검색 한도에 걸리면 만들지 않는다', () => {
        expect(buildArticleListJsonLd(LIST, SITE)).toBeNull()
    })
})

test('로그의 작성자는 주인이면 주인 노드, 다른 계정이면 이름이다', () => {
    const message = { id: 'a', body: '글', createdAt: TIMESTAMP, deletedAt: null, images: [], user: { id: OWNER_USER_ID, name: '주인' } }
    const content = [message, { ...message, id: 'b', user: { id: 'editor', name: '편집자' } }, { ...message, id: 'c', deletedAt: TIMESTAMP }]
    const [page] = buildLogJsonLd(content, 2, SITE)

    expect(page).toHaveProperty('hasPart.length', 2)
    expect(page).toHaveProperty('hasPart.0', {
        '@type': 'SocialMediaPosting',
        '@id': `${ORIGIN}/log#log-a`,
        'url': `${ORIGIN}/log/page/2#log-a`,
        'author': { '@id': `${ORIGIN}/#owner` },
        'datePublished': '2026-12-25T09:30:00+09:00',
        'text': '글',
    })
    expect(page).toHaveProperty('hasPart.1.author', { '@type': 'Person', 'name': '편집자' })
})
