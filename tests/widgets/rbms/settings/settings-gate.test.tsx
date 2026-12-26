import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import type { FC } from 'react'
import type { SessionUser } from '@entities/rbms/auth/auth.schema'
import ko from '@shared/rbms/messages/ko.json'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'
import { stubHub } from '@tests/support/stub-hub'

const refresh = mock()

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ useRouter: () => ({ refresh }) }))

const { SettingsGate } = await import('@widgets/rbms/settings/settings-gate')

const { SESSION } = RBMS_QUERY_KEY.AUTH
const USER: SessionUser = { id: 'user-1', name: '홍길동', email: null, image: null, role: 'user', loginId: 'hong' }
const OTHER_USER = { ...USER, id: 'user-2', loginId: 'kim' }
const SERVER_KEYS = [RBMS_QUERY_KEY.ACCOUNT.ALL, RBMS_QUERY_KEY.TOKEN.LIST]

let queryClient: QueryClient

const createServerState = () => {
    const serverClient = new QueryClient()
    SERVER_KEYS.forEach((queryKey) => serverClient.setQueryData(queryKey, []))
    return dehydrate(serverClient)
}

const Screen: FC<{ user: SessionUser }> = ({ user }) => (
    <SettingsGate user={user}>
        <HydrationBoundary state={createServerState()}>
            <button type='button'>설정</button>
        </HydrationBoundary>
    </SettingsGate>
)

const open = (user: SessionUser) => render(<Screen user={user} />, { wrapper: createQueryWrapper(queryClient) })
const findContent = () => screen.queryByRole('button', { name: '설정' })
const readServerData = () => SERVER_KEYS.map((queryKey) => queryClient.getQueryData(queryKey))

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 60_000 } } })
    refresh.mockClear()
})

afterEach(() => {
    mock.restore()
})

test('같은 사람이면 서버가 읽은 자료로 그린다', () => {
    stubHub(() => Response.json({ user: USER }))
    queryClient.setQueryData(SESSION, { user: USER })
    open(USER)

    expect(findContent() === null).toBe(false)
    expect(readServerData()).toEqual([[], []])
    expect(refresh).not.toHaveBeenCalled()
})

test.each([
    ['사람이', OTHER_USER],
    ['게임 계정이', { ...USER, loginId: 'kim' }],
])('%s 바뀐 뒤에 뒤로 가도 앞의 자료가 캐시로 돌아오지 않고 화면을 다시 읽는다', async (_name, nextUser) => {
    stubHub(() => Response.json({ user: nextUser }))
    queryClient.setQueryData(SESSION, { user: nextUser })
    const { rerender } = open(USER)

    expect(findContent() === null).toBe(true)
    expect(readServerData()).toEqual([undefined, undefined])
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))

    rerender(<Screen user={nextUser} />)
    expect(findContent() === null).toBe(false)
})

test('열어 둔 동안 다른 탭에서 게임 계정이 바뀌면 앞 계정의 자료를 지우고 초점을 잃지 않는다', async () => {
    stubHub(() => Response.json({ user: { ...USER, loginId: null } }))
    queryClient.setQueryData(SESSION, { user: USER })
    open(USER)
    act(() => findContent()?.focus())
    await act(() => queryClient.refetchQueries({ queryKey: SESSION }))

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(findContent() === null).toBe(true)
    expect(readServerData()).toEqual([undefined, undefined])
    await waitFor(() => expect(document.activeElement === screen.getByRole('group')).toBe(true))
})

test('브라우저가 아는 세션이 화면보다 낡았으면 세션을 다시 읽고 그린다', async () => {
    const calls = stubHub(() => Response.json({ user: USER }))
    queryClient.setQueryData(SESSION, { user: { ...USER, loginId: null } })
    open(USER)
    expect(findContent() === null).toBe(true)

    await waitFor(() => expect(findContent() === null).toBe(false))
    expect(calls.map(({ path }) => path)).toEqual(['/api/auth/get-session'])
})

test('로그아웃했으면 아무것도 그리지 않고 다시 읽지 않는다', async () => {
    stubHub(() => Response.json(null))
    queryClient.setQueryData(SESSION, null)
    open(USER)
    await Bun.sleep(0)

    expect(screen.getByRole('group').childElementCount).toBe(0)
    expect(refresh).not.toHaveBeenCalled()
})
