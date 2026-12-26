import { afterEach, expect, mock, test } from 'bun:test'
import { act, render, screen, waitFor } from '@testing-library/react'
import { QueryClient } from '@tanstack/react-query'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createErrorResponse, stubHub } from '@tests/support/stub-hub'

const refresh = mock()

mock.module('@shared/i18n/navigation', () => ({ useRouter: () => ({ refresh }) }))

const { FolderViewer } = await import('@widgets/rbms/folder/folder-viewer')

const createSession = (id: string) => ({ user: { id, name: id, email: null, image: null, role: 'user', loginId: id } })

afterEach(() => {
    mock.restore()
    refresh.mockClear()
})

test('다른 사람으로 바뀌면 앞사람의 폴더를 거두고 화면을 다시 읽는다', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })
    queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, createSession('hong'))
    render(<FolderViewer userId='hong'>앞사람의 폴더</FolderViewer>, { wrapper: createQueryWrapper(queryClient) })
    expect(screen.queryAllByText('앞사람의 폴더')).toHaveLength(1)
    expect(refresh).not.toHaveBeenCalled()

    queryClient.setQueryData(RBMS_QUERY_KEY.AUTH.SESSION, createSession('kim'))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(screen.queryAllByText('앞사람의 폴더')).toHaveLength(0)
})

test('첫 세션 조회가 실패하면 폴더를 그대로 두고, 다른 사람이라는 답을 받으면 거두고 지운다', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    queryClient.setQueryData(RBMS_QUERY_KEY.FOLDER.LIST, [])
    let answer = () => createErrorResponse(503, 'UNAVAILABLE', '실패')
    stubHub(() => answer())
    render(<FolderViewer userId='hong'>앞사람의 폴더</FolderViewer>, { wrapper: createQueryWrapper(queryClient) })

    await waitFor(() => expect(queryClient.getQueryState(RBMS_QUERY_KEY.AUTH.SESSION)?.status).toBe('error'))
    await act(async () => undefined)
    expect(screen.queryAllByText('앞사람의 폴더')).toHaveLength(1)
    expect(refresh).not.toHaveBeenCalled()

    answer = () => Response.json(createSession('kim'))
    await act(() => queryClient.refetchQueries({ queryKey: RBMS_QUERY_KEY.AUTH.SESSION }))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(screen.queryAllByText('앞사람의 폴더')).toHaveLength(0)
    expect(queryClient.getQueryData(RBMS_QUERY_KEY.FOLDER.LIST)).toBeUndefined()
})
