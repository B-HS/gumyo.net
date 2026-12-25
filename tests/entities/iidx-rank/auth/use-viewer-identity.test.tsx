import { expect, mock, test } from 'bun:test'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useIdentityTransition } from '@shared/iidx-rank/hooks/use-identity-transition'
import { IdentityTransitionProvider } from '@shared/iidx-rank/providers/identity-transition-provider'
import { createTestAuthClient } from '@tests/support/create-test-auth-client'

const VIEWER_ID = 'user-1'
const SESSION = { session: { id: 'session-1' }, user: { id: VIEWER_ID } }

let respond: () => Promise<Response>
let authClient = createTestAuthClient(() => respond())
mock.module('@entities/auth/auth-client', () => ({ authClient: { useSession: () => authClient.useSession() } }))

const { useViewerIdentity } = await import('@entities/iidx-rank/auth/use-viewer-identity')

const render = (firstRespond: () => Promise<Response>, initialUserId: string | null = VIEWER_ID) => {
    respond = firstRespond
    authClient = createTestAuthClient(() => respond())
    const useSubject = () => ({
        identity: useViewerIdentity(initialUserId),
        transition: useIdentityTransition(),
        refetch: authClient.useSession().refetch,
    })
    return renderHook(useSubject, { wrapper: IdentityTransitionProvider }).result
}

const failWithServerError = async () => Response.json({ code: 'FAILED_TO_GET_SESSION' }, { status: 500 })
const failWithNetworkError = async () => Promise.reject(new TypeError('Failed to fetch'))
const failWithUnauthorized = async () => Response.json({ code: 'UNAUTHORIZED' }, { status: 401 })

test.each([
    ['500', failWithServerError],
    ['네트워크 오류', failWithNetworkError],
])('처음 조회가 %s 로 끝나면 서버가 읽은 사용자를 유지한다', async (_name, fail) => {
    const result = render(fail)
    expect(result.current.identity).toEqual({ isAligned: true, viewerId: VIEWER_ID, isSessionPending: true, hasSessionError: false })

    await waitFor(() => expect(result.current.identity.hasSessionError).toBe(true))
    expect(result.current.identity).toEqual({ isAligned: true, viewerId: VIEWER_ID, isSessionPending: false, hasSessionError: true })
})

test('401 은 오류가 아니라 비로그인이다', async () => {
    const result = render(failWithUnauthorized)

    await waitFor(() => expect(result.current.identity.isSessionPending).toBe(false))
    expect(result.current.identity).toEqual({ isAligned: false, viewerId: null, isSessionPending: false, hasSessionError: false })
})

test('세션의 사용자가 서버가 읽은 사용자와 다르면 맞지 않는다', async () => {
    const result = render(async () => Response.json(SESSION), 'user-2')

    await waitFor(() => expect(result.current.identity.viewerId).toBe(VIEWER_ID))
    expect(result.current.identity.isAligned).toBe(false)
})

test('로그아웃 직후의 조회가 실패해도 앞의 세션에 남은 사용자를 쓰지 않는다', async () => {
    const result = render(async () => Response.json(SESSION), null)
    await waitFor(() => expect(result.current.identity.viewerId).toBe(VIEWER_ID))

    respond = failWithServerError
    act(() => result.current.transition.begin(VIEWER_ID))
    await act(() => result.current.refetch())
    expect(result.current.identity).toMatchObject({ isAligned: false, viewerId: null, hasSessionError: true })

    act(() => result.current.transition.end())
    expect(result.current.identity.isAligned).toBe(true)
})
