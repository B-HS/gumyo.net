import { describe, expect, test } from 'bun:test'
import {
    createBreadcrumbNode,
    createCollectionPageNode,
    createCommentNode,
    createPersonNode,
    createProfilePageNode,
    createWebApplicationNode,
    createWebPageNode,
    createWebSiteNode,
} from '@shared/lib/seo/json-ld-nodes'

const ORIGIN = 'https://example.test'
const website = { url: ORIGIN, name: '사이트' }
const websiteReference = { '@type': 'WebSite', '@id': `${ORIGIN}/#website`, 'name': '사이트', 'url': ORIGIN }

describe('WebSite', () => {
    test('언어별 홈 주소로 @id 를 만들고 더 넘긴 값을 담는다', () => {
        expect(createWebSiteNode({ url: `${ORIGIN}/ja`, name: '사이트', inLanguage: 'ja', description: '説明' })).toEqual({
            '@type': 'WebSite',
            '@id': `${ORIGIN}/ja#website`,
            'name': '사이트',
            'url': `${ORIGIN}/ja`,
            'inLanguage': 'ja',
            'description': '説明',
        })
    })

    test('언어 배열을 받고 루트의 @id 에는 # 앞에 슬래시가 있다', () => {
        expect(createWebSiteNode({ ...website, inLanguage: ['ko', 'en'], publisher: { '@id': `${ORIGIN}/#owner` } })).toMatchObject({
            '@id': `${ORIGIN}/#website`,
            'inLanguage': ['ko', 'en'],
            'publisher': { '@id': `${ORIGIN}/#owner` },
        })
    })
})

describe('화면 노드', () => {
    const page = { url: `${ORIGIN}/board`, name: '게시판', website }

    test('isPartOf 에 사이트 이름과 주소를 모두 담는다', () => {
        expect(createWebPageNode({ ...page, description: '설명', inLanguage: 'ko' })).toEqual({
            '@type': 'WebPage',
            '@id': `${ORIGIN}/board`,
            'url': `${ORIGIN}/board`,
            'name': '게시판',
            'description': '설명',
            'inLanguage': 'ko',
            'isPartOf': websiteReference,
        })
    })

    test('설명이 없으면 칸을 만들지 않고 @id 와 isPartOf 는 덮어쓸 수 있다', () => {
        const node = createWebPageNode({ ...page, '@id': `${ORIGIN}/board#page`, 'isPartOf': { '@id': `${ORIGIN}/#website` } })

        expect(node).not.toHaveProperty('description')
        expect(node).toMatchObject({ '@id': `${ORIGIN}/board#page`, 'isPartOf': { '@id': `${ORIGIN}/#website` } })
        expect(node.isPartOf).not.toHaveProperty('name')
    })

    test('CollectionPage 는 항목 수와 1부터 시작하는 번호를 담는다', () => {
        const items = [
            { name: '첫 글', url: `${ORIGIN}/board/1` },
            { name: '둘째 글', url: `${ORIGIN}/board/2` },
        ]

        expect(createCollectionPageNode({ ...page, items })).toMatchObject({
            '@type': 'CollectionPage',
            'mainEntity': {
                '@type': 'ItemList',
                'numberOfItems': 2,
                'itemListElement': [
                    { '@type': 'ListItem', 'position': 1, ...items[0] },
                    { '@type': 'ListItem', 'position': 2, ...items[1] },
                ],
            },
        })
    })

    test('시작 번호를 넘기면 이어서 세고 노드에는 남기지 않는다', () => {
        const node = createCollectionPageNode({ ...page, items: [{ name: '글', url: `${ORIGIN}/article/1` }], startPosition: 21 })

        expect(node).toHaveProperty('mainEntity.itemListElement.0.position', 21)
        expect(node).not.toHaveProperty('startPosition')
        expect(node).not.toHaveProperty('items')
    })

    test('목록이 없으면 mainEntity 를 만들지 않고 빈 목록은 0개로 담는다', () => {
        expect(createCollectionPageNode({ ...page, hasPart: [] })).not.toHaveProperty('mainEntity')
        expect(createCollectionPageNode({ ...page, items: [] })).toHaveProperty('mainEntity.numberOfItems', 0)
    })

    test('ProfilePage 의 사람은 화면 주소를 쓰고 이름은 선택이다', () => {
        const url = `${ORIGIN}/u/tester`
        const node = createProfilePageNode({ url, website, dateCreated: '2026-12-01', person: { name: '테스터', identifier: 'tester' } })

        expect(node).toMatchObject({
            '@type': 'ProfilePage',
            '@id': url,
            'dateCreated': '2026-12-01',
            'isPartOf': websiteReference,
            'mainEntity': { '@type': 'Person', 'name': '테스터', 'identifier': 'tester', url },
        })
        expect(node).not.toHaveProperty('name')
        expect(node).not.toHaveProperty('person')
    })
})

test('BreadcrumbList 는 1부터 번호를 매기고 @id 는 넘길 때만 있다', () => {
    const items = [
        { name: '홈', url: ORIGIN },
        { name: '게시판', url: `${ORIGIN}/board` },
    ]

    expect(createBreadcrumbNode({ items })).toEqual({
        '@type': 'BreadcrumbList',
        'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': '홈', 'item': ORIGIN },
            { '@type': 'ListItem', 'position': 2, 'name': '게시판', 'item': `${ORIGIN}/board` },
        ],
    })
    expect(createBreadcrumbNode({ id: `${ORIGIN}/board#breadcrumb`, items })).toHaveProperty('@id', `${ORIGIN}/board#breadcrumb`)
})

test('사람과 댓글의 작성자는 주소가 없으면 이름만 담는다', () => {
    expect(createPersonNode({ name: '작성자' })).toEqual({ '@type': 'Person', 'name': '작성자' })
    expect(createPersonNode({ name: '작성자', url: ORIGIN, jobTitle: 'Engineer' })).toMatchObject({ url: ORIGIN, jobTitle: 'Engineer' })
    expect(createCommentNode({ text: '댓글', datePublished: '2026-12-01T00:00:00.000Z', author: { name: '작성자' } })).toEqual({
        '@type': 'Comment',
        'text': '댓글',
        'datePublished': '2026-12-01T00:00:00.000Z',
        'author': { '@type': 'Person', 'name': '작성자' },
    })
})

test('WebApplication 은 무료 offers 를 채우고 넘긴 값으로 덮는다', () => {
    const app = {
        url: ORIGIN,
        name: '앱',
        description: '설명',
        applicationCategory: 'DesignApplication',
        operatingSystem: 'Web browser',
        author: createPersonNode({ name: '작성자' }),
    }
    const offers = { '@type': 'Offer', 'price': 0, 'priceCurrency': 'USD', 'availability': 'https://schema.org/InStock' }

    expect(createWebApplicationNode(app)).toEqual({
        '@type': 'WebApplication',
        ...app,
        'offers': { '@type': 'Offer', 'price': 0, 'priceCurrency': 'USD' },
    })
    expect(createWebApplicationNode({ ...app, '@id': `${ORIGIN}/#app`, offers })).toMatchObject({ '@id': `${ORIGIN}/#app`, offers })
})
