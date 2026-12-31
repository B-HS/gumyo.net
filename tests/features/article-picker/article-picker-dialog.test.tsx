import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Locale } from '@shared/i18n/locale'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { fakeIntersectionObserver } from '@tests/support/fake-intersection-observer'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showError } = setUpFakeToast()
const { ArticlePickerDialog } = await import('@features/article-picker/article-picker-dialog.client')

const createArticle = (id: number, title: string, sourceValue = 'https://news.hada.io/rss/news') => ({
    id,
    lang: 'ko',
    title,
    sourceValue,
    vendor: null,
    publishedAt: '2026-12-28T01:00:00.000Z',
})
const FIRST_PAGE = { articles: [createArticle(7, 'Rust 1.100 &amp; 새 기능'), createArticle(6, '작은 언어 모델')], nextCursor: 'next' }
const LAST_PAGE = { articles: [createArticle(2, 'SQLite 를 서버에서 쓰기', 'https://aws.amazon.com/blogs/feed')], nextCursor: null }
const BODY = { title: 'Rust 1.100 &amp; 새 기능', url: 'https://news.hada.io/topic?id=7', content: '<p>컴파일이 빨라졌다.</p>' }

const answer = ({ path }: HubCall) => {
    if (path.startsWith('/api/trender/bookmarks')) return createDataResponse(path.includes('cursor=next') ? LAST_PAGE : FIRST_PAGE)
    return createDataResponse(BODY)
}

const start = (respond: (call: HubCall) => Response = answer, locale: Locale = 'ko') => {
    const [onPick, onClose] = [mock(), mock()]
    const calls = stubHub(respond)
    render(<ArticlePickerDialog locale={locale} onPick={onPick} onClose={onClose} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })
    return { onPick, onClose, calls }
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const search = (value: string) => act(async () => fireEvent.change(screen.getByRole('searchbox', { name: '북마크 찾기' }), { target: { value } }))

const observers = fakeIntersectionObserver()
const scrollToEnd = () => act(async () => observers.at(-1)?.enter())

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('내 북마크에서 고르기', () => {
    test('고른 기사의 제목, 앞부분, 주소를 넘기고 닫는다', async () => {
        const { onPick, onClose, calls } = start()
        const choice = await screen.findByRole('button', { name: /Rust 1\.100 & 새 기능/ })
        expect(choice.textContent).toContain('GeekNews, 2026. 12. 28.')
        await press(choice)

        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
        expect(onPick.mock.calls).toEqual([
            [{ url: 'https://news.hada.io/topic?id=7', title: 'Rust 1.100 & 새 기능', description: '컴파일이 빨라졌다.' }],
        ])
        expect(calls.map(({ path }) => path)).toEqual(['/api/trender/bookmarks?limit=50', '/api/trender/articles/7'])
    })

    test('맞는 것이 없으면 다음 쪽까지 찾고, 출처로도 찾는다', async () => {
        start()
        await screen.findByRole('button', { name: /작은 언어 모델/ })
        await search('aws')
        expect(screen.queryByText('맞는 북마크가 없습니다.')).toBeNull()
        await scrollToEnd()

        expect(await screen.findByRole('button', { name: /SQLite 를 서버에서 쓰기/ })).toBeDefined()
        await search('없는 말')
        expect(screen.getByText('맞는 북마크가 없습니다.')).toBeDefined()
    })

    test('북마크가 없으면 어디서 하는지 알린다', async () => {
        start(() => createDataResponse({ articles: [], nextCursor: null }))
        expect(await screen.findByText('북마크한 기사가 없습니다. trend에서 먼저 북마크해 주세요.')).toBeDefined()
    })

    test('불러오지 못하면 빈 목록으로 보이지 않고 다시 해 볼 수 있다', async () => {
        const hub = { isDown: true }
        start((call) => (hub.isDown ? createErrorResponse(503, 'BUSY', 'later') : answer(call)))
        expect(await screen.findByText('북마크를 불러오지 못했습니다')).toBeDefined()
        hub.isDown = false
        await press(screen.getByRole('button', { name: '다시 시도' }))
        expect(await screen.findByRole('button', { name: /작은 언어 모델/ })).toBeDefined()
    })

    test.each([
        ['없어진 기사', () => createErrorResponse(404, 'TRENDER_ARTICLE_NOT_FOUND', 'gone')],
        ['열 수 없는 주소', () => createDataResponse({ ...BODY, url: 'javascript:alert(1)' })],
    ])('%s는 넣지 않고 알린다', async (_name, respond) => {
        const { onPick, onClose } = start((call) => (call.path.startsWith('/api/trender/articles/') ? respond() : answer(call)))
        await press(await screen.findByRole('button', { name: /작은 언어 모델/ }))

        await waitFor(() => expect(showError).toHaveBeenCalledTimes(1))
        expect([onPick, onClose].flatMap(({ mock: { calls } }) => calls)).toEqual([])
        expect(screen.getByRole('button', { name: /작은 언어 모델/ }).hasAttribute('disabled')).toBe(false)
    })

    test('다른 언어로도 나온다', async () => {
        start(answer, 'ja')
        expect(await screen.findByRole('dialog', { name: 'ブックマークから引用' })).toBeDefined()
    })
})
