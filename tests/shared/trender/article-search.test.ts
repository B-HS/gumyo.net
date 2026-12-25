import { describe, expect, test } from 'bun:test'
import { createArticleHref, parseArticleSearch, resolveSourceIds } from '@shared/trender/lib/article-search'

const EMOJI = String.fromCodePoint(0x1f600)

describe('주소에서 조건 읽기', () => {
    test('맞는 값을 모두 읽는다', () => {
        expect(parseArticleSearch({ lang: 'ja', period: '7d', source: '1,5', q: ' 글자 ' })).toEqual({
            lang: 'ja',
            period: '7d',
            sourceIds: [1, 5],
            q: '글자',
        })
    })

    test.each([{}, { lang: 'fr', period: '30d', source: 'abc', q: '  ' }, { lang: '', period: '', source: '', q: '' }])(
        '없거나 틀린 값 %j 은 기본값이다',
        (searchParams) => {
            expect(parseArticleSearch(searchParams)).toEqual({ lang: 'ko', period: undefined, sourceIds: [], q: '' })
        },
    )

    test('같은 이름이 두 번이면 첫 값을 쓴다', () => {
        expect(parseArticleSearch({ lang: ['en', 'ja'], period: ['3d', '7d'], source: ['2', '3'], q: ['a', 'b'] })).toEqual({
            lang: 'en',
            period: '3d',
            sourceIds: [2],
            q: 'a',
        })
    })

    test('소스는 양의 정수만 겹치지 않게 200개까지다', () => {
        expect(parseArticleSearch({ source: '3,-1,0,x,3,1.5,,4' }).sourceIds).toEqual([3, 4])
        expect(parseArticleSearch({ source: Array.from({ length: 201 }, (_, index) => index + 1).join(',') }).sourceIds).toHaveLength(200)
    })

    test('검색어는 이모지를 쪼개지 않고 100자까지다', () => {
        expect(parseArticleSearch({ q: EMOJI.repeat(101) }).q).toBe(EMOJI.repeat(100))
    })
})

describe('소스 선택지와 맞추기', () => {
    const groups = [{ value: '1,5' }, { value: '2' }]

    test('묶음과 같으면 순서가 달라도 묶음의 순서로 준다', () => {
        expect(resolveSourceIds([5, 1], groups)).toEqual([1, 5])
    })

    test.each([{ sourceIds: [1] }, { sourceIds: [1, 2] }, { sourceIds: [1, 5, 2] }, { sourceIds: [99] }, { sourceIds: [] }])(
        '묶음과 다른 %j 은 조건 없음이다',
        ({ sourceIds }) => {
            expect(resolveSourceIds(sourceIds, groups)).toEqual([])
        },
    )
})

describe('주소 만들기', () => {
    test('쉼표를 그대로 두고 빈 값은 뺀다', () => {
        expect(createArticleHref('/article', { lang: 'ja', period: undefined, sourceIds: [1, 5], q: '' })).toBe('/article?lang=ja&source=1,5')
        expect(createArticleHref('/vendor/openai', {})).toBe('/vendor/openai')
    })

    test('만든 주소를 다시 읽으면 같은 조건이다', () => {
        const href = createArticleHref('/article', { lang: 'en', period: '3d', sourceIds: [2, 7], q: 'a&b 50% #1' })
        const { searchParams } = new URL(href, 'https://site.test')
        expect(parseArticleSearch(Object.fromEntries(searchParams))).toEqual({ lang: 'en', period: '3d', sourceIds: [2, 7], q: 'a&b 50% #1' })
    })
})
