import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { z } from 'zod'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/manage/mail/accounts',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { OwnMailAccountList } = await import('@widgets/gumyo/mail-account-list/own-mail-account-list.client')

const orderSchema = z.object({ accountIds: z.array(z.number()) })
const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const createAccount = (id: number, email: string) => ({
    id,
    provider: 'naver',
    email,
    displayName: null,
    signature: null,
    isActive: true,
    lastSyncAt: null,
    lastSyncStatus: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
})
const ACCOUNTS = [createAccount(3, 'first@example.com'), createAccount(5, 'second@example.com'), createAccount(8, 'third@example.com')]
const createFolder = (id: number, accountId: number, unreadCount: number) => ({
    id,
    accountId,
    remoteFolderId: `folder-${id}`,
    name: '폴더',
    type: 'inbox',
    messageCount: 9,
    unreadCount,
})

const renderList = (accounts: readonly (typeof ACCOUNTS)[number][]) => {
    let stored = accounts
    const calls = stubHub(({ method, path, body }) => {
        if (method === 'PUT') {
            const { accountIds } = orderSchema.parse(body)
            stored = accountIds.flatMap((id) => stored.find((account) => account.id === id) ?? [])
            return createDataResponse({ updated: true })
        }
        if (path === '/api/mail/accounts') return createDataResponse(stored)
        if (path === '/api/mail/providers') return createDataResponse([])
        const accountId = Number(new URLSearchParams(path.split('?')[1]).get('accountId'))
        return accountId === 5
            ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed')
            : createDataResponse([createFolder(1, accountId, 1200), createFolder(2, accountId, 34)])
    })
    render(
        <TooltipProvider>
            <OwnMailAccountList />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    return calls
}

const listEmails = () => screen.getAllByRole('link', { name: /example\.com$/ }).map(({ textContent }) => textContent)

afterEach(() => mock.restore())

test('계정마다 폴더의 안 읽은 수를 더하고, 읽지 못한 계정만 따로 알린다', async () => {
    renderList(ACCOUNTS)

    const link = await screen.findByRole('link', { name: 'first@example.com' })
    expect(link.getAttribute('href')).toBe('/manage/mail/accounts/3?list=page%3D1')
    expect(await screen.findAllByText('1,234')).toHaveLength(2)
    const failedRow = screen.getByRole('link', { name: 'second@example.com' }).closest('tr')
    if (failedRow === null) throw new Error('행이 없다')
    expect(await within(failedRow).findByText('불러오지 못함')).toBeTruthy()
})

test('순서를 바꾸면 번호 전체를 보내고, 끝에 있는 행은 더 옮기지 않는다', async () => {
    const calls = renderList(ACCOUNTS)

    const button = await screen.findByRole('button', { name: 'third@example.com 위로' })
    expect(screen.getByRole('button', { name: 'first@example.com 위로' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('button', { name: 'third@example.com 아래로' }).getAttribute('aria-disabled')).toBe('true')
    await act(async () => fireEvent.click(button))

    await waitFor(() => expect(listEmails()).toEqual(['first@example.com', 'third@example.com', 'second@example.com']))
    expect(calls.filter(({ method }) => method === 'PUT').map(({ path, body }) => [path, body])).toEqual([
        ['/api/mail/accounts/order', { accountIds: [3, 8, 5] }],
    ])
})

test('계정이 없어도 연결 창을 열 수 있다', async () => {
    renderList([])

    expect(await screen.findByText('연결한 메일 계정이 없습니다')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '계정 연결' }))
    expect(await screen.findByRole('dialog', { name: '메일 계정 연결' })).toBeTruthy()
})
