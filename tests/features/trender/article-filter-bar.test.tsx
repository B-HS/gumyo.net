import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ArticleSearch } from '@shared/trender/lib/article-search'

const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { ArticleFilterBar } = await import('@features/trender/article-filter-bar/article-filter-bar.client')
const { ArticleConditionBar } = await import('@features/trender/article-filter-bar/article-condition-bar')

const SEARCH: ArticleSearch = { lang: 'ja', period: '7d', sourceIds: [1, 5], q: 'bun' }
const SOURCES = [
    { value: '1,5', label: 'Qiita' },
    { value: '6', label: 'AI타임스' },
]

const getHref = (name: string) => screen.getByRole('link', { name }).getAttribute('href')
const getSelect = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })
const choose = (name: string, value: string) => fireEvent.change(getSelect(name), { target: { value } })

beforeEach(() => push.mockClear())

describe('기사 거르기', () => {
    test('언어를 바꾸면 소스만 풀리고 기간과 검색어는 남는다', () => {
        render(<ArticleFilterBar path='/article' search={SEARCH} sources={SOURCES} />)

        expect(getHref('English')).toBe('/article?lang=en&period=7d&q=bun')
        expect(screen.getByRole('link', { current: true }).textContent).toBe('日本語')
    })

    test('기간과 소스를 고르거나 풀면 다른 조건을 남기고 이동한다', () => {
        render(<ArticleFilterBar path='/article' search={SEARCH} sources={SOURCES} />)
        expect([getSelect('기간').value, getSelect('소스').value]).toEqual(['7d', '1,5'])
        choose('기간', '')
        choose('소스', '6')

        expect(push.mock.calls.map(([href]) => href)).toEqual(['/article?lang=ja&source=1,5&q=bun', '/article?lang=ja&period=7d&source=6&q=bun'])
    })

    test('JavaScript 가 없어도 다른 조건과 함께 검색한다', () => {
        const { container } = render(<ArticleFilterBar path='/article' search={SEARCH} sources={SOURCES} />)

        expect(container.querySelector('form')?.getAttribute('action')).toBe('/article')
        expect([...container.querySelectorAll('input')].map(({ name, value }) => [name, value])).toEqual([
            ['lang', 'ja'],
            ['period', '7d'],
            ['source', '1,5'],
            ['q', 'bun'],
        ])
    })

    test('소스를 읽지 못하면 고른 값을 지키고 칸만 잠근다', () => {
        render(<ArticleFilterBar path='/article' search={SEARCH} sources={null} />)

        expect([getSelect('소스').disabled, getSelect('소스').value]).toEqual([true, '1,5'])
        expect(getSelect('기간').disabled).toBe(false)
    })

    test('언어와 소스가 없는 화면에는 그 칸이 없고, 고른 언어가 없으면 켜진 칸이 없다', () => {
        const { rerender } = render(<ArticleFilterBar path='/vendor/openai' search={{}} hasLang={false} />)
        expect([screen.queryByRole('navigation'), screen.queryByRole('combobox', { name: '소스' })]).toEqual([null, null])
        choose('기간', '3d')
        expect(push.mock.calls[0]?.[0]).toBe('/vendor/openai?period=3d')

        rerender(<ArticleFilterBar path='/article' search={{}} />)
        expect(screen.queryByRole('link', { current: true })).toBeNull()
        expect(getHref('한국어')).toBe('/article?lang=ko')
    })
})

describe('켜진 조건', () => {
    test('조건을 하나씩 빼고, 초기화해도 언어는 남는다', () => {
        render(<ArticleConditionBar path='/article' search={SEARCH} sources={SOURCES} />)

        expect(getHref('기간 7일 조건 빼기')).toBe('/article?lang=ja&source=1,5&q=bun')
        expect(getHref('소스 Qiita 조건 빼기')).toBe('/article?lang=ja&period=7d&q=bun')
        expect(getHref('검색어 bun 조건 빼기')).toBe('/article?lang=ja&period=7d&source=1,5')
        expect(getHref('초기화')).toBe('/article?lang=ja')
    })

    test('언어만 있으면 그리지 않는다', () => {
        const { container } = render(<ArticleConditionBar path='/article' search={{ lang: 'ja', sourceIds: [], q: '' }} />)

        expect(container.childElementCount).toBe(0)
    })
})
