import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, render, waitFor } from '@testing-library/react'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { SessionWatcher } = await import('@widgets/rbms/app-shell/session-watcher')

const SESSION = { user: { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' } }
const originalFetch = globalThis.fetch

afterEach(() => {
    globalThis.fetch = originalFetch
})

test('셸이 없는 화면에서도 탭으로 돌아오면 세션을 다시 읽고 떠난 사람의 자료를 지운다', async () => {
    const respond = mock(() => Response.json(null))
    globalThis.fetch = Object.assign(async () => respond(), originalFetch)
    const queryClient = new QueryClient()
    queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, SESSION)
    queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.LIST, [])
    render(<SessionWatcher />, { wrapper: createQueryWrapper(queryClient) })
    expect(respond).not.toHaveBeenCalled()

    act(() => {
        window.dispatchEvent(new Event('visibilitychange'))
    })

    await waitFor(() => expect(queryClient.getQueryData(RBMS_QUERY_KEY.AUTH.SESSION)).toBeNull())
    expect(queryClient.getQueryData(RBMS_QUERY_KEY.FOLDER.LIST)).toBeUndefined()
})
