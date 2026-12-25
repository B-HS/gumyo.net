import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import type { ComponentProps } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { ActionResult } from '@shared/api/action-result'
import { QUERY_KEY } from '@shared/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'

const getSession = mock<() => Promise<{ data: unknown; error: null }>>()
const refreshTrender = mock<(target: unknown) => Promise<ActionResult<void>>>()
const refresh = mock()

mock.module('@entities/auth/auth-client', () => ({ authClient: { getSession } }))
mock.module('@entities/trender/trender.action', () => ({ refreshTrender }))
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))

const { showSuccess, showError } = setUpFakeToast()
const { RefreshButton } = await import('@widgets/trender/refresh-button/refresh-button.client')

const NAME = '캐시 갱신'
const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com' }
const SUCCESS: ActionResult<void> = { success: true, data: undefined }
const FAILURE: ActionResult<void> = { success: false, error: { code: 'UNAUTHORIZED', message: 'UNAUTHORIZED', status: 401 } }

const renderButton = (target: ComponentProps<typeof RefreshButton>['target'] = { type: 'articles' }) => {
    const queryClient = new QueryClient()
    render(
        <TooltipProvider>
            <RefreshButton target={target} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return queryClient
}
const press = async () => {
    const button = await screen.findByRole('button', { name: NAME })
    await act(async () => fireEvent.click(button))
}

beforeEach(() => {
    getSession.mockReset().mockResolvedValue({ data: { user: USER }, error: null })
    refreshTrender.mockReset().mockResolvedValue(SUCCESS)
    refresh.mockReset()
})

test.each([{ type: 'articles' }, { type: 'articles', id: 7 }, { type: 'reports' }, { type: 'reports', id: 3 }] as const)(
    '넘긴 대상 %p 을 갱신하고 화면을 다시 읽는다',
    async (target) => {
        renderButton(target)
        await press()

        await waitFor(() => expect(showSuccess.mock.calls).toEqual([['최신 데이터로 갱신했습니다']]))
        expect(refreshTrender.mock.calls).toEqual([[target]])
        expect(refresh).toHaveBeenCalledTimes(1)
    },
)

test.each([
    ['실패 결과를 주면', async () => FAILURE],
    ['던지면', () => Promise.reject(new Error('offline'))],
])('action 이 %s 실패를 알리고 화면을 다시 읽지 않는다', async (_, answer) => {
    refreshTrender.mockImplementation(answer)
    renderButton()
    await press()

    await waitFor(() => expect(showError.mock.calls).toEqual([['갱신에 실패했습니다']]))
    expect(showSuccess).not.toHaveBeenCalled()
    expect(refresh).not.toHaveBeenCalled()
})

test('갱신하는 동안 다시 눌리지 않는다', async () => {
    const { promise, resolve } = Promise.withResolvers<ActionResult<void>>()
    refreshTrender.mockReturnValue(promise)
    renderButton()
    await press()
    await waitFor(() => expect(screen.getByRole('button', { name: NAME }).getAttribute('aria-busy')).toBe('true'))
    await press()
    expect(refreshTrender).toHaveBeenCalledTimes(1)

    await act(async () => resolve(SUCCESS))
    await waitFor(() => expect(screen.getByRole('button', { name: NAME }).hasAttribute('aria-busy')).toBe(false))
})

test('세션을 읽는 동안과 비로그인에는 버튼이 없다', async () => {
    const { promise, resolve } = Promise.withResolvers<{ data: null; error: null }>()
    getSession.mockReturnValue(promise)
    const queryClient = renderButton()
    expect(screen.queryByRole('button')).toBeNull()

    await act(async () => resolve({ data: null, error: null }))
    await waitFor(() => expect(queryClient.getQueryData(QUERY_KEY.AUTH.SESSION)).toBeNull())
    expect(screen.queryByRole('button')).toBeNull()
})
