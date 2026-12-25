import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const originalFetch = globalThis.fetch

mockNextIntl(ko)
const { showSuccess } = setUpFakeToast()

const { BlockedUsers } = await import('@widgets/iidx-rank/blocked-users/blocked-users')

const USERS = ['first', 'second'].map((handle) => ({ handle, name: `이름 ${handle}`, avatarUrl: null }))

const renderList = () => {
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<BlockedUsers />, { wrapper: createQueryWrapper(queryClient) })
}

const findUnblock = (name: string) => screen.findByRole('button', { name: `${name} 차단 해제` })

afterEach(() => {
    request.mockReset()
    globalThis.fetch = originalFetch
})

describe('차단 목록', () => {
    test('세션을 묻지 않고 목록을 읽는다', async () => {
        request.mockImplementation(async (input) =>
            String(input).includes('/api/blocks') ? createDataResponse({ users: USERS }) : createErrorResponse(500, 'INTERNAL_ERROR', '실패'),
        )
        renderList()

        expect(screen.getByRole('status', { name: ko.board.blockedLoading })).toBeDefined()
        expect(await findUnblock('이름 first')).toBeDefined()
        expect(request.mock.calls.map(([input]) => String(input))).toEqual(['/api/blocks'])
    })

    test('푸는 중인 행만 잠그고 끝나면 목록에서 뺀다', async () => {
        const { promise, resolve } = Promise.withResolvers<Response>()
        let users = USERS
        request.mockImplementation(async (_input, init) => (init?.method === 'DELETE' ? promise : createDataResponse({ users })))
        renderList()
        fireEvent.click(await findUnblock('이름 first'))

        await waitFor(async () => expect((await findUnblock('이름 first')).getAttribute('aria-disabled')).toBe('true'))
        expect((await findUnblock('이름 second')).getAttribute('aria-disabled')).toBeNull()

        users = USERS.slice(1)
        resolve(createDataResponse({ users }))

        await waitFor(() => expect(showSuccess.mock.calls).toEqual([[ko.board.unblockSuccess]]))
        expect(screen.queryByText('이름 first')).toBeNull()
    })

    test('불러오지 못하면 다시 시도할 수 있고 비었으면 안내한다', async () => {
        request.mockImplementationOnce(async () => createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
        request.mockImplementation(async () => createDataResponse({ users: [] }))
        renderList()

        expect((await screen.findByRole('alert')).textContent).toContain(ko.board.blockedLoadError)
        fireEvent.click(screen.getByRole('button', { name: ko.common.retry }))
        expect(await screen.findByText(ko.board.blockedEmpty)).toBeDefined()
    })
})
