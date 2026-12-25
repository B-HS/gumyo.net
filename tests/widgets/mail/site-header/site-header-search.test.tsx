import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SiteHeader } from '@widgets/mail/site-header/site-header.client'
import { DEFAULT_SITE_THEME } from '@shared/constants/site-theme'
import { SiteProviders } from '@shared/providers/site-providers.client'
import { createMailboxAccount } from '@tests/support/mail/create-mailbox-data'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const RECENT_KEY = 'mail-recent-searches'
const LONGER_THAN_DEBOUNCE_MS = 350

const createProps = () => ({
    user: { name: 'Owner', email: 'owner@example.com', image: null },
    accounts: [createMailboxAccount({ id: 1, email: 'one@example.com', displayName: null })],
    selectedAccountId: 1,
    lastSyncAt: null,
    viewMode: 'right' as const,
    onViewModeChange: mock(),
    onSelectAccount: mock(),
    onAddAccount: mock(),
    onCompose: mock(),
    onSearch: mock(),
    onSyncAll: mock(),
    onToggleAiChat: mock(),
    isAiChatOpen: false,
    isSyncing: false,
})

const renderHeader = (searchQuery?: string) => {
    const props = createProps()
    const createTree = (query?: string) => (
        <SiteProviders theme={DEFAULT_SITE_THEME} hasTooltip>
            <SiteHeader {...props} searchQuery={query} />
        </SiteProviders>
    )
    const { rerender } = render(createTree(searchQuery), { wrapper: createMailWrapper() })
    return {
        onSearch: props.onSearch,
        input: screen.getByRole<HTMLInputElement>('textbox', { name: 'Search mail...' }),
        form: screen.getByRole('search'),
        setQuery: (query?: string) => rerender(createTree(query)),
    }
}

const type = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } })
const storeRecent = (...terms: string[]) => localStorage.setItem(RECENT_KEY, JSON.stringify(terms))
const readRecent = (): unknown => JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')

beforeEach(() => {
    localStorage.clear()
    stubHub(() => createDataResponse([]))
})

afterEach(() => mock.restore())

describe('검색 보내기', () => {
    test('입력하면 잠시 뒤 주소를 바꿔 쓰고 Enter 는 새 기록으로 보낸다', async () => {
        const { input, form, onSearch } = renderHeader()

        type(input, 'report')
        expect(onSearch).not.toHaveBeenCalled()
        await waitFor(() => expect(onSearch.mock.calls).toEqual([['report', { replace: true }]]))
        expect(readRecent()).toEqual([])
        fireEvent.submit(form)

        expect(onSearch.mock.calls.at(-1)).toEqual(['report'])
        expect(readRecent()).toEqual(['report'])
    })

    test('Enter 로 보내면 기다리던 검색은 보내지 않는다', async () => {
        const { input, form, onSearch } = renderHeader()

        type(input, 'report')
        fireEvent.submit(form)
        await Bun.sleep(LONGER_THAN_DEBOUNCE_MS)

        expect(onSearch.mock.calls).toEqual([['report']])
    })

    test('지우기 버튼은 검색어가 있을 때만 있고 누르면 비운다', () => {
        const { input, onSearch, setQuery } = renderHeader()
        expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull()

        setQuery('invoices')
        fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))

        expect(onSearch.mock.calls).toEqual([['']])
        expect(input.value).toBe('')
    })

    test('Escape 는 검색을 비운다', () => {
        const { input, onSearch } = renderHeader('invoices')

        fireEvent.keyDown(input, { key: 'Escape' })

        expect(onSearch.mock.calls).toEqual([['']])
    })
})

describe('한글 조합', () => {
    test('조합하는 동안에는 검색하지 않고 끝나면 검색한다', async () => {
        const { input, onSearch } = renderHeader()

        fireEvent.compositionStart(input)
        type(input, '메이')
        await Bun.sleep(LONGER_THAN_DEBOUNCE_MS)
        expect(onSearch).not.toHaveBeenCalled()
        type(input, '메일')
        fireEvent.compositionEnd(input)

        await waitFor(() => expect(onSearch.mock.calls).toEqual([['메일', { replace: true }]]))
    })

    test('조합하는 동안의 Enter 는 보내지 않는다', () => {
        const { input } = renderHeader()

        expect(fireEvent.keyDown(input, { key: 'Enter', isComposing: true })).toBe(false)
        expect(fireEvent.keyDown(input, { key: 'Enter' })).toBe(true)
    })
})

describe('주소의 검색어', () => {
    test('늦게 돌아온 자기 검색어가 입력하던 글을 덮어쓰지 않는다', async () => {
        const { input, onSearch, setQuery } = renderHeader()
        type(input, 'hel')
        await waitFor(() => expect(onSearch).toHaveBeenCalledWith('hel', { replace: true }))
        type(input, 'hello')

        setQuery('hel')

        expect(input.value).toBe('hello')
    })

    test('밖에서 바뀌면 입력에 반영한다', () => {
        const { input, form, setQuery } = renderHeader('invoice')
        expect(input.value).toBe('invoice')
        fireEvent.submit(form)

        setQuery(undefined)
        expect(input.value).toBe('')
        setQuery('invoice')
        expect(input.value).toBe('invoice')
    })
})

test('입력에 초점이 있을 때만 묶음의 선을 밝힌다', () => {
    const { input } = renderHeader('invoices')
    const classNames = input.closest('[data-slot="input-group"]')?.className.split(' ')

    expect(classNames).toContain('focus-within:border-input')
    expect(classNames).not.toContain('focus-within:border-ring')
    expect(classNames).toContain('has-[[data-slot=input]:focus-visible]:border-ring')
})

describe('최근 검색어', () => {
    test('초점을 받으면 보이고 고르면 검색한다', async () => {
        storeRecent('receipts', 'newsletter')
        const { input, onSearch } = renderHeader()

        fireEvent.focus(input)
        fireEvent.click(await screen.findByRole('button', { name: 'newsletter' }))

        expect(onSearch.mock.calls).toEqual([['newsletter']])
        expect(input.value).toBe('newsletter')
        expect(readRecent()).toEqual(['newsletter', 'receipts'])
        await waitFor(() => expect(screen.queryByText('Recent searches') === null).toBe(true))
    })

    test('화살표 키로 고르고 입력칸으로 돌아온다', async () => {
        storeRecent('receipts', 'newsletter')
        const { input, onSearch } = renderHeader()
        input.focus()
        const newest = await screen.findByRole('button', { name: 'receipts' })

        fireEvent.keyDown(input, { key: 'ArrowDown' })
        expect(document.activeElement).toBe(newest)
        fireEvent.keyDown(newest, { key: 'ArrowDown' })
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'newsletter' }))
        fireEvent.keyDown(screen.getByRole('button', { name: 'newsletter' }), { key: 'ArrowUp' })
        fireEvent.keyDown(newest, { key: 'ArrowUp' })
        expect(document.activeElement).toBe(input)
        await waitFor(() => expect(screen.queryByText('Recent searches') === null).toBe(true))
        expect(onSearch).not.toHaveBeenCalled()
    })

    test('없으면 열지 않는다', () => {
        const { input } = renderHeader()

        fireEvent.focus(input)

        expect(screen.queryByText('Recent searches')).toBeNull()
    })

    test('하나씩 지우고 모두 지우면 닫힌다', async () => {
        storeRecent('receipts', 'newsletter')
        const { input } = renderHeader()
        fireEvent.focus(input)
        await screen.findByText('receipts')

        fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0])
        expect(screen.queryByText('receipts')).toBeNull()
        expect(screen.getByText('newsletter')).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Clear all' }))

        await waitFor(() => expect(screen.queryByText('newsletter') === null).toBe(true))
        expect(readRecent()).toEqual([])
    })
})
