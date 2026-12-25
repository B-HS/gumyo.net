import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ArticleListItem } from '@entities/trender/article/article.schema'
import { LANG_OPTIONS } from '@shared/trender/constants/article-filter'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json(null)) }))

const { HomeArticleSection } = await import('@widgets/trender/home/home-article-section')

const ARTICLE: ArticleListItem = { id: 3, title: '新しいモデル', sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: null }

const renderSections = (articles: readonly ArticleListItem[] | null) =>
    render(
        LANG_OPTIONS.map((lang) => <HomeArticleSection key={lang.value} lang={lang} articles={articles} groupArticleIds={[3]} />),
        { wrapper: createQueryWrapper(new QueryClient()) },
    )

const getMoreLinks = () => screen.getAllByRole('link', { name: /모두 보기$/ }).map((link) => [link.textContent, link.getAttribute('href')])
const MORE_LINKS = [
    ['한국어 기사 모두 보기', '/article?lang=ko'],
    ['日本語 기사 모두 보기', '/article?lang=ja'],
    ['English 기사 모두 보기', '/article?lang=en'],
]

afterEach(() => {
    mock.restore()
})

describe('홈의 기사 구역', () => {
    test('기사에만 그 언어를 걸고 맺음 줄은 구역마다 이름이 다르다', () => {
        renderSections([ARTICLE])

        expect(screen.getAllByRole('link', { name: '新しいモデル' }).map((link) => link.closest('[lang]')?.getAttribute('lang'))).toEqual([
            'ko',
            'ja',
            'en',
        ])
        expect(getMoreLinks()).toEqual(MORE_LINKS)
        expect(screen.getByRole('link', { name: '日本語 기사 모두 보기' }).closest('[lang]')).toBeNull()
    })

    test('기사가 없으면 빈 안내를, 읽지 못했으면 실패 안내를 보이고 맺음 줄은 남긴다', () => {
        const { unmount } = renderSections([])
        expect(screen.getAllByText('아직 수집된 기사가 없습니다')).toHaveLength(3)
        expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull()
        unmount()

        renderSections(null)
        expect(screen.getAllByRole('button', { name: '다시 시도' })).toHaveLength(3)
        expect(screen.queryByText('아직 수집된 기사가 없습니다')).toBeNull()
        expect(getMoreLinks()).toEqual(MORE_LINKS)
    })
})
