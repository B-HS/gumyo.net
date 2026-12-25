import { afterAll, afterEach, beforeAll, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { createMailboxMessage, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { SearchPanel, type SearchPanelProps } from '@widgets/mail/search-panel/search-panel.client'

const VIEWPORT_SIZE = 800
const SETTLE_MS = 50
const SEARCH_PATH = '/api/mail/messages/search?'
const SIZE_KEYS = ['clientHeight', 'clientWidth', 'offsetHeight', 'offsetWidth'] as const
const originalSizes = SIZE_KEYS.map((key) => [key, Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)] as const)
const originalTimeZone = process.env.TZ

const readSearches = (calls: HubCall[]) =>
    calls
        .filter(({ path }) => path.startsWith(SEARCH_PATH))
        .map(({ path }) => Object.fromEntries(new URLSearchParams(path.slice(SEARCH_PATH.length))))

const createPageResponse = (messages: MailboxMessage[], pages?: { page: number; totalPages: number }) =>
    Response.json({ success: true, ...createMailboxPage(messages, pages) })

const stubSearch = (messages: MailboxMessage[] = []) => stubHub(() => createPageResponse(messages))

const renderPanel = (props: Partial<SearchPanelProps> = {}) =>
    render(
        <TooltipProvider>
            <SearchPanel onSelectMessage={mock()} {...props} />
        </TooltipProvider>,
        { wrapper: createMailWrapper(new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } })) },
    )

const openScopeMenu = async (name: string) => {
    const trigger = screen.getByRole('button', { name })
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
    fireEvent.pointerUp(trigger, { button: 0 })
    fireEvent.click(trigger)
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'))
}

const alpha = createMailboxMessage({ id: 1, subject: 'Alpha report' })
const beta = createMailboxMessage({ id: 2, subject: 'Beta' })

beforeAll(() => {
    SIZE_KEYS.forEach((key) => Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => VIEWPORT_SIZE }))
})

afterEach(() => {
    cleanup()
    mock.restore()
    if (originalTimeZone === undefined) delete process.env.TZ
    else process.env.TZ = originalTimeZone
})

afterAll(() => {
    originalSizes.forEach(([key, descriptor]) => {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, key, descriptor)
        else Reflect.deleteProperty(HTMLElement.prototype, key)
    })
})

describe('SearchPanel', () => {
    test('검색어도 조건도 없으면 안내를 보이고 검색하지 않는다', () => {
        const calls = stubSearch()
        renderPanel({ accountId: 3, query: 'account:all' })

        expect(screen.getByRole('region', { name: 'Search results' })).toBeDefined()
        expect(screen.getByText('Search your mail')).toBeDefined()
        expect(calls).toHaveLength(0)
    })

    test('불러오는 동안 뼈대를 보이고 결과와 개수를 보인다', async () => {
        stubSearch([alpha, beta])
        const { container } = renderPanel({ query: 'report' })
        expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull()

        expect(await screen.findByText('2 results')).toBeDefined()
        expect(container.querySelector('mark')?.textContent).toBe('report')
        expect(container.querySelector('[data-slot="row-actions"]')).toBeNull()
        expect(screen.getByRole('button', { name: /Alpha/ }).parentElement?.className).not.toContain('border-b-0')
        expect(screen.getByRole('button', { name: /Beta/ }).parentElement?.className).toContain('border-b-0')
    })

    test('결과가 없으면 검색어를 넣어 알린다', async () => {
        stubSearch()
        renderPanel({ query: 'nonexistent' })
        expect(await screen.findByText('No results for "nonexistent"')).toBeDefined()
    })

    test('검색에 실패하면 다시 시도할 수 있다', async () => {
        const hub = { isDown: true }
        stubHub(() => (hub.isDown ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : createPageResponse([alpha])))
        renderPanel({ query: 'report' })

        const retry = await screen.findByRole('button', { name: 'Retry' })
        hub.isDown = false
        fireEvent.click(retry)
        expect(await screen.findByText('1 result')).toBeDefined()
    })

    test('끝까지 내려가면 다음 쪽을 읽고, 실패하면 누를 때만 다시 읽는다', async () => {
        const hub = { isDown: true }
        const calls = stubHub(({ path }) => {
            if (path.includes('&page=1')) return createPageResponse([alpha], { page: 1, totalPages: 2 })
            return hub.isDown ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : createPageResponse([beta], { page: 2, totalPages: 2 })
        })
        renderPanel({ query: 'more' })

        const retry = await screen.findByRole('button', { name: 'Retry' })
        expect(screen.getByRole('button', { name: /Alpha/ })).toBeDefined()
        const failedCallCount = calls.length
        await Bun.sleep(SETTLE_MS)
        expect(calls).toHaveLength(failedCallCount)

        hub.isDown = false
        fireEvent.click(retry)
        expect(await screen.findByRole('button', { name: /Beta/ })).toBeDefined()
        expect(calls).toHaveLength(failedCallCount + 1)
    })

    test('결과를 누르면 그 메일을 연다', async () => {
        stubSearch([alpha])
        const onSelectMessage = mock()
        renderPanel({ query: 'report', onSelectMessage })
        fireEvent.click(await screen.findByRole('button', { name: /Alpha/ }))
        expect(onSelectMessage).toHaveBeenCalledWith(alpha)
    })

    test.each([
        ['Star', 'star', false],
        ['Unstar', 'unstar', true],
    ])('%s 단추는 %s 를 요청한다', async (name, action, isStarred) => {
        const calls = stubHub(({ path }) =>
            path.startsWith(SEARCH_PATH) ? createPageResponse([{ ...alpha, isStarred }]) : createDataResponse({ success: true }),
        )
        renderPanel({ query: 'report' })
        fireEvent.click(await screen.findByRole('button', { name }))
        await waitFor(() =>
            expect(calls.find(({ method }) => method === 'POST')).toMatchObject({ path: `/api/mail/messages/${action}`, body: { messageIds: [1] } }),
        )
    })

    test('필터를 켜고 끄면 검색 조건과 주소의 검색어가 바뀐다', async () => {
        const calls = stubSearch()
        const onQueryChange = mock()
        renderPanel({ accountId: 3, query: 'report is:unread is:starred', onQueryChange })
        const unread = screen.getByRole('button', { name: 'Unread' })
        expect(unread.getAttribute('aria-pressed')).toBe('true')

        fireEvent.click(unread)
        expect(onQueryChange).toHaveBeenLastCalledWith('report is:starred')
        fireEvent.click(screen.getByRole('button', { name: 'Has attachment' }))
        expect(onQueryChange).toHaveBeenLastCalledWith('report has:attachment is:starred')
        await waitFor(() =>
            expect(readSearches(calls).at(-1)).toEqual({
                q: 'report',
                accountId: '3',
                hasAttachment: 'true',
                isStarred: 'true',
                limit: '20',
                page: '1',
            }),
        )
    })

    test('주소의 연산자를 칩으로 보이고 지울 수 있다', () => {
        stubSearch()
        const onQueryChange = mock()
        renderPanel({ query: 'from:kim report', onQueryChange })
        expect(screen.getByText('From: kim')).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Remove filter' }))
        expect(onQueryChange).toHaveBeenCalledWith('report')
        expect(screen.queryByText('From: kim')).toBeNull()
    })

    test('범위를 넓히면 모든 계정과 휴지통, 스팸까지 찾는다', async () => {
        const calls = stubSearch()
        const onQueryChange = mock()
        renderPanel({ accountId: 3, query: 'report', onQueryChange })
        await openScopeMenu('Search scope')

        fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'All accounts' }))
        expect(onQueryChange).toHaveBeenLastCalledWith('report account:all')
        fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Include trash & spam' }))
        expect(onQueryChange).toHaveBeenLastCalledWith('report account:all in:anywhere')
        await waitFor(() => expect(readSearches(calls).at(-1)).toEqual({ q: 'report', excludeJunk: 'false', limit: '20', page: '1' }))
        expect(readSearches(calls).at(0)).toEqual({ q: 'report', accountId: '3', limit: '20', page: '1' })
    })

    test('주소에 적힌 범위와 필터를 되살린다', async () => {
        stubSearch()
        renderPanel({ accountId: 3, query: 'report has:attachment account:all in:anywhere' })
        expect(screen.getByRole('button', { name: 'Has attachment' }).getAttribute('aria-pressed')).toBe('true')
        await openScopeMenu('Search scope, 2 options on')
        expect(screen.getByRole('menuitemcheckbox', { name: 'All accounts' }).getAttribute('aria-checked')).toBe('true')
        expect(screen.getByRole('menuitemcheckbox', { name: 'Include trash & spam' }).getAttribute('aria-checked')).toBe('true')
    })

    test('날짜는 방문자의 하루 경계로 보낸다', async () => {
        process.env.TZ = 'Asia/Seoul'
        const calls = stubSearch()
        renderPanel({ query: 'after:2026-12-13 before:2026-12-13' })
        await waitFor(() =>
            expect(readSearches(calls).at(-1)).toMatchObject({ dateFrom: '2026-12-12T15:00:00.000Z', dateTo: '2026-12-13T14:59:59.999Z' }),
        )
    })
})
