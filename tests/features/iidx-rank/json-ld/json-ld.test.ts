import { describe, expect, test } from 'bun:test'
import { createElement, type ReactElement } from 'react'
import { render } from '@testing-library/react'
import { JSON_LD_TEXT_MAX_LENGTH } from '@shared/iidx-rank/constants/seo'
import messages from '@shared/iidx-rank/messages/en.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(messages, 'en')

const { BoardPostJsonLd } = await import('@features/iidx-rank/json-ld/board-post-json-ld')
const { CollectionJsonLd } = await import('@features/iidx-rank/json-ld/collection-json-ld')
const { HomeJsonLd } = await import('@features/iidx-rank/json-ld/home-json-ld')
const { ProfileJsonLd } = await import('@features/iidx-rank/json-ld/profile-json-ld')
const { TableJsonLd } = await import('@features/iidx-rank/json-ld/table-json-ld')

const HOME_URL = 'https://iidx.hyns.dev/en'
const POST_ID = '11111111-1111-4111-8111-111111111111'
const POST_URL = `${HOME_URL}/board/${POST_ID}`
const WEBSITE = { '@type': 'WebSite', '@id': `${HOME_URL}#website`, 'name': 'IIDX Rank', 'url': HOME_URL }
const HOME_CRUMB = { '@type': 'ListItem', 'position': 1, 'name': messages.navigation.home, 'item': HOME_URL }

const writer = { handle: 'writer', name: '작성자', avatarUrl: null, isPublic: true }
const hiddenWriter = { handle: 'hidden', name: '비공개 작성자', avatarUrl: null, isPublic: false }
const post = {
    id: POST_ID,
    title: '제목',
    author: writer,
    commentCount: 2,
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-02T00:00:00.000Z',
}
const profile = { handle: 'tester', name: '테스터', bio: '', avatarUrl: null, followerCount: 3, isPublic: true }

const createDocument = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })

const readGraph = (element: ReactElement) => {
    const script = render(element).container.querySelector('script[type="application/ld+json"]')
    return JSON.parse(script?.textContent ?? 'null')?.['@graph']
}

test('홈은 언어별 주소의 WebSite 하나를 담는다', () => {
    expect(readGraph(createElement(HomeJsonLd))).toEqual([{ ...WEBSITE, description: messages.app.description, inLanguage: 'en' }])
})

test('난이도표는 WebPage 와 홈에서 이어지는 경로를 담는다', () => {
    const url = `${HOME_URL}/table`

    expect(readGraph(createElement(TableJsonLd))).toEqual([
        {
            '@type': 'WebPage',
            '@id': url,
            url,
            'name': messages.navigation.checker,
            'description': messages.checker.description,
            'inLanguage': 'en',
            'isPartOf': WEBSITE,
        },
        {
            '@type': 'BreadcrumbList',
            'itemListElement': [HOME_CRUMB, { '@type': 'ListItem', 'position': 2, 'name': messages.navigation.checker, 'item': url }],
        },
    ])
})

test('목록의 주소에는 쪽 번호가 있고 항목 번호는 1부터 센다', () => {
    const items = [{ name: '글', pathname: `/board/${POST_ID}` }]
    const [page, breadcrumb] = readGraph(createElement(CollectionJsonLd, { pathname: '/board?page=2', title: 'Board', description: '설명', items }))

    expect(page).toEqual({
        '@type': 'CollectionPage',
        '@id': `${HOME_URL}/board?page=2`,
        'url': `${HOME_URL}/board?page=2`,
        'name': 'Board',
        'description': '설명',
        'inLanguage': 'en',
        'isPartOf': WEBSITE,
        'mainEntity': {
            '@type': 'ItemList',
            'numberOfItems': 1,
            'itemListElement': [{ '@type': 'ListItem', 'position': 1, 'name': '글', 'url': POST_URL }],
        },
    })
    expect(breadcrumb.itemListElement[1]).toEqual({ '@type': 'ListItem', 'position': 2, 'name': 'Board', 'item': `${HOME_URL}/board?page=2` })
})

describe('글', () => {
    test('작성자, 시각, 본문, 댓글과 댓글 수 통계를 담는다', () => {
        const comments = [{ author: hiddenWriter, content: '댓글', createdAt: '2026-10-03T00:00:00.000Z' }]
        const [node, breadcrumb] = readGraph(createElement(BoardPostJsonLd, { post, content: createDocument('본문'), comments }))

        expect(node).toEqual({
            '@type': 'DiscussionForumPosting',
            '@id': POST_URL,
            'url': POST_URL,
            'mainEntityOfPage': { '@type': 'WebPage', '@id': POST_URL },
            'headline': '제목',
            'text': '본문',
            'datePublished': post.createdAt,
            'dateModified': post.updatedAt,
            'author': { '@type': 'Person', 'name': '작성자', 'url': `${HOME_URL}/u/writer` },
            'commentCount': 2,
            'interactionStatistic': {
                '@type': 'InteractionCounter',
                'interactionType': 'https://schema.org/CommentAction',
                'userInteractionCount': 2,
            },
            'comment': [
                {
                    '@type': 'Comment',
                    'text': '댓글',
                    'datePublished': '2026-10-03T00:00:00.000Z',
                    'author': { '@type': 'Person', 'name': '비공개 작성자' },
                },
            ],
            'isPartOf': WEBSITE,
        })
        expect(breadcrumb.itemListElement.map(({ item }: { item: string }) => item)).toEqual([HOME_URL, `${HOME_URL}/board`, POST_URL])
    })

    test('비공개 작성자는 이름만 담는다', () => {
        const [node] = readGraph(createElement(BoardPostJsonLd, { post: { ...post, author: hiddenWriter }, content: null, comments: [] }))

        expect(node.author).toEqual({ '@type': 'Person', 'name': '비공개 작성자' })
    })

    test('본문을 읽지 못하고 댓글이 없으면 그 칸을 만들지 않는다', () => {
        const [node] = readGraph(createElement(BoardPostJsonLd, { post, content: null, comments: [] }))

        expect(Object.keys(node)).not.toContain('text')
        expect(Object.keys(node)).not.toContain('image')
        expect(Object.keys(node)).not.toContain('comment')
    })

    test('본문의 첫 그림을 언어 접두사 없는 절대 주소로 담는다', () => {
        const content = { type: 'doc', content: [{ type: 'image', attrs: { src: '/api/files/board/a.png' } }] }
        const [node] = readGraph(createElement(BoardPostJsonLd, { post, content, comments: [] }))

        expect(node.image).toBe('https://iidx.hyns.dev/api/files/board/a.png')
    })

    test('긴 본문은 말줄임표를 더해 상한 길이로 자른다', () => {
        const content = createDocument('가'.repeat(JSON_LD_TEXT_MAX_LENGTH + 1))
        const [node] = readGraph(createElement(BoardPostJsonLd, { post, content, comments: [] }))

        expect(Array.from(node.text)).toHaveLength(JSON_LD_TEXT_MAX_LENGTH)
        expect(node.text).toEndWith('…')
    })
})

describe('프로필', () => {
    test('핸들과 팔로워 수 통계를 담고 빈 소개와 사진은 뺀다', () => {
        const url = `${HOME_URL}/u/tester`
        const [node, breadcrumb] = readGraph(createElement(ProfileJsonLd, { profile }))

        expect(node).toEqual({
            '@type': 'ProfilePage',
            '@id': url,
            url,
            'inLanguage': 'en',
            'isPartOf': WEBSITE,
            'mainEntity': {
                '@type': 'Person',
                'name': '테스터',
                'alternateName': '@tester',
                'identifier': 'tester',
                url,
                'interactionStatistic': {
                    '@type': 'InteractionCounter',
                    'interactionType': 'https://schema.org/FollowAction',
                    'userInteractionCount': 3,
                },
            },
        })
        expect(breadcrumb.itemListElement[1].name).toBe('테스터 (@tester)')
    })

    test('소개와 사진이 있으면 담는다', () => {
        const [node] = readGraph(createElement(ProfileJsonLd, { profile: { ...profile, bio: '소개', avatarUrl: '/api/files/avatar/a.png' } }))

        expect(node.mainEntity).toMatchObject({ description: '소개', image: 'https://iidx.hyns.dev/api/files/avatar/a.png' })
    })

    test('비공개 프로필에는 구조화 데이터가 없다', () => {
        expect(render(createElement(ProfileJsonLd, { profile: { ...profile, isPublic: false } })).container.innerHTML).toBe('')
    })
})
