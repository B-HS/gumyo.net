import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

const refresh = mock()

mock.module('@shared/i18n/navigation', () => ({ useRouter: () => ({ refresh }) }))

const { ViewerGate } = await import('@features/rbms/viewer-gate/viewer-gate')

const CONTENT = '내 기록'
const createSession = (id: string, loginId: string | null = id) => ({ user: { id, name: id, email: null, image: null, role: 'user', loginId } })

const openGate = async (firstAnswer: () => Response) => {
    let answer = firstAnswer
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    queryClient.setQueryData(RBMS_QUERY_KEY.AI.TRAINING_LIST, [])
    stubHub(() => answer())
    render(
        <ViewerGate userId='hong' loginId='hong' fallback='읽는 중'>
            {CONTENT}
        </ViewerGate>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    await waitFor(() => expect(queryClient.getQueryState(RBMS_QUERY_KEY.AUTH.SESSION)?.status).not.toBe('pending'))
    await act(async () => undefined)

    return {
        queryClient,
        readSessionAgain: (nextAnswer: () => Response) => {
            answer = nextAnswer
            return act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))
        },
    }
}

afterEach(() => {
    mock.restore()
    refresh.mockClear()
})

test.each([
    ['로그아웃하면', null],
    ['다른 사람으로 바뀌면', createSession('kim')],
    ['게임 계정을 끊으면', createSession('hong', null)],
    ['게임 계정을 바꾸면', createSession('hong', 'bob')],
])('%s 앞사람의 내용을 거두고 화면을 다시 읽는다', async (_name, session) => {
    const { readSessionAgain } = await openGate(() => Response.json(createSession('hong')))
    expect(screen.queryAllByText(CONTENT)).toHaveLength(1)
    expect(refresh).not.toHaveBeenCalled()

    await readSessionAgain(() => Response.json(session))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(screen.queryAllByText(CONTENT)).toHaveLength(0)
    expect(screen.queryAllByText('읽는 중')).toHaveLength(1)
})

test('첫 세션 조회가 실패하면 내용을 그대로 두고, 다른 사람이라는 답을 받으면 거두고 지운다', async () => {
    const { queryClient, readSessionAgain } = await openGate(() => createErrorResponse(503, 'UNAVAILABLE', '실패'))
    expect(screen.queryAllByText(CONTENT)).toHaveLength(1)
    expect(refresh).not.toHaveBeenCalled()

    await readSessionAgain(() => Response.json(createSession('kim')))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(screen.queryAllByText(CONTENT)).toHaveLength(0)
    expect(queryClient.getQueryData(RBMS_QUERY_KEY.AI.TRAINING_LIST)).toBeUndefined()
})
