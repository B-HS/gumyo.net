import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { getQueryClient } from '@shared/query/query-client'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh: mock() }) }))
mock.module('@entities/auth/auth-client', () => ({ authClient: createTestAuthClient(async () => Response.json(null)) }))

const { ArticleList } = await import('@widgets/trender/article-list/article-list.client')

notifyManager.setScheduler(queueMicrotask)

const sentinels = new Set<() => void>()

class VisibleObserver implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ''
    readonly scrollMargin = ''
    readonly thresholds = []
    private readonly show: () => void

    constructor(callback: IntersectionObserverCallback) {
        this.show = () => {
            const rect = new DOMRect()
            const target = document.body
            callback(
                [{ isIntersecting: true, target, time: 0, intersectionRatio: 1, boundingClientRect: rect, intersectionRect: rect, rootBounds: null }],
                this,
            )
        }
    }

    observe() {
        sentinels.add(this.show)
    }
    unobserve() {}
    disconnect() {
        sentinels.delete(this.show)
    }
    takeRecords() {
        return []
    }
}

const createArticle = (id: number) => ({ id, title: `기사 ${id}`, sourceValue: 'qiita:tag:ai', vendor: null, publishedAt: null })
const FIRST_PAGE = createDataResponse({ articles: [createArticle(1), createArticle(2)], nextCursor: 'next' })
const LAST_PAGE = createDataResponse({ articles: [createArticle(3)], nextCursor: null })

const renderList = (props: Partial<ComponentProps<typeof ArticleList>> = {}) =>
    render(<ArticleList filter={{ lang: 'ja' }} {...props} />, { wrapper: createQueryWrapper(getQueryClient()) })

const stubPages = (respondNext: () => Response) => stubHub(({ path }) => (path.includes('cursor') ? respondNext() : FIRST_PAGE.clone()))
const scrollToEnd = () => act(async () => sentinels.forEach((show) => show()))
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => {
    sentinels.clear()
    window.IntersectionObserver = VisibleObserver
    globalThis.IntersectionObserver = VisibleObserver
})

afterEach(() => {
    getQueryClient().clear()
    mock.restore()
})

describe('기사 목록', () => {
    test('더 불러오기를 누르면 다음 쪽을 잇고 불러온 수와 끝 문구를 보인다', async () => {
        stubPages(() => LAST_PAGE.clone())
        renderList()
        expect((await screen.findByText(/개 표시/)).textContent).toBe('기사 2개 표시')
        await press('더 불러오기')

        await screen.findByText('마지막 기사입니다')
        expect(screen.getByText(/개 표시/).textContent).toBe('기사 3개 표시')
        expect(screen.getAllByRole('heading').map(({ textContent }) => textContent)).toEqual(['기사 1', '기사 2', '기사 3'])
        expect(screen.getByRole('list', { name: '기사' }).closest('[lang]')?.getAttribute('lang')).toBe('ja')
    })

    test.each([
        [500, '이미 불러온 기사는 그대로 남아 있습니다. 잠시 뒤 다시 시도해 주세요.'],
        [429, '검색이 잦습니다. 잠시 뒤 다시 시도해 주세요.'],
    ])('다음 쪽이 %p 이면 한 번만 부르고, 다시 시도하면 이어진다', async (status, description) => {
        const responses = [createErrorResponse(status, 'FAILED', '거절'), LAST_PAGE.clone()]
        const calls = stubPages(() => responses.shift() ?? LAST_PAGE.clone())
        renderList()
        await screen.findByRole('button', { name: '더 불러오기' })
        await scrollToEnd()

        await screen.findByText('다음 기사를 불러오지 못했습니다')
        expect(screen.getByText(description)).toBeDefined()
        expect(screen.getAllByRole('heading')).toHaveLength(2)
        await scrollToEnd()
        expect(calls).toHaveLength(2)

        await press('다시 시도')
        await screen.findByText('마지막 기사입니다')
        expect(calls).toHaveLength(3)
    })

    test.each([
        [500, '기사를 불러오지 못했습니다'],
        [429, '검색이 잦습니다'],
    ])('첫 쪽이 %p 이면 빈 목록이 아니라 실패로 알린다', async (status, title) => {
        const calls = stubHub(() => createErrorResponse(status, 'FAILED', '거절'))
        renderList()

        expect(await screen.findByRole('heading', { name: title })).toBeDefined()
        expect(screen.queryByText('조건에 맞는 기사가 없습니다')).toBeNull()
        expect(calls).toHaveLength(1)
    })

    test('결과가 없으면 조건이 있을 때만 필터 초기화를 보인다', async () => {
        stubHub(() => createDataResponse({ articles: [], nextCursor: null }))
        const { rerender } = renderList({ resetHref: '/article?lang=ja' })
        await screen.findByText('조건에 맞는 기사가 없습니다')
        expect(screen.getByRole('link', { name: '필터 초기화' }).getAttribute('href')).toBe('/article?lang=ja')

        rerender(<ArticleList filter={{ lang: 'ja' }} />)
        await waitFor(() => expect(screen.queryByRole('link')).toBeNull())
    })
})
