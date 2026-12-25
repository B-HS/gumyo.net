import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { sessionQueryOptions } from '@entities/auth/session.query'
import { LogFeedContext } from '@features/blog/log/log-feed-context.client'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { ApiError } from '@shared/api/api-error'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { TIMESTAMP } from '@tests/support/fake-hub'
import { setUpFakeToast } from '@tests/support/fake-toast'

const ENTRY_ID = '3f2b8c1e-5a47-4d9e-9b3a-1c2d3e4f5a6b'

const deleteMessage = mock<(id: string) => Promise<ActionResult<{ id: string; deletedAt: string }>>>(async (id) => ({
    success: true,
    data: { id, deletedAt: TIMESTAMP },
}))
const [replace, removeEntry] = [mock(), mock()]
const { showSuccess, showError } = setUpFakeToast()

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ replace }) }))
mock.module('@entities/blog-message/blog-message.action', () => ({ adminDeleteMessageAction: deleteMessage }))

const { LogEntryDelete } = await import('@widgets/blog/log/log-entry-delete.client')

const renderDelete = ({ role = 'admin', emptiedPagePath }: { role?: string; emptiedPagePath?: string } = {}) => {
    const queryClient = new QueryClient()
    const user = { id: 'admin', name: '관리자', email: 'admin@example.com', image: null, role }
    queryClient.setQueryData(sessionQueryOptions().queryKey, { user, permissions: {} })
    const Provider = () => (
        <LogFeedContext
            value={{
                appendedEntries: [],
                status: 'idle',
                hasMore: false,
                loadedCount: 1,
                total: 1,
                nextPageHref: '/log',
                oldestCreatedAt: null,
                loadMore: async () => undefined,
                removeEntry,
                resetAppended: () => undefined,
            }}>
            <LogEntryDelete entryId={ENTRY_ID} emptiedPagePath={emptiedPagePath} />
        </LogFeedContext>
    )
    render(<Provider />, { wrapper: createQueryWrapper(queryClient) })
}

const openDialog = () => act(async () => fireEvent.click(screen.getByRole('button', { name: '메시지 삭제' })))
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole('button', { name })))

beforeEach(() => [deleteMessage, replace, removeEntry].forEach((fake) => fake.mockClear()))

test('관리용 action 으로 지우고 이어 불러온 줄에서도 뺀다', async () => {
    renderDelete()
    await openDialog()
    await press('삭제')

    await waitFor(() => expect(showSuccess.mock.calls).toEqual([['메시지가 삭제되었습니다']]))
    expect(deleteMessage.mock.calls).toEqual([[ENTRY_ID]])
    expect(removeEntry.mock.calls).toEqual([[ENTRY_ID]])
    expect(replace).not.toHaveBeenCalled()
})

test('쪽의 마지막 로그를 지우면 받은 앞 쪽으로 옮긴다', async () => {
    renderDelete({ emptiedPagePath: '/log/page/2' })
    await openDialog()
    await press('삭제')

    await waitFor(() => expect(replace.mock.calls).toEqual([['/log/page/2']]))
})

test('취소하면 지우지 않고, 지우지 못하면 까닭을 알리고 그대로 둔다', async () => {
    renderDelete({ emptiedPagePath: '/log/page/2' })
    await openDialog()
    await press('취소')
    expect(deleteMessage).not.toHaveBeenCalled()

    deleteMessage.mockResolvedValueOnce(createActionFailure(new ApiError('NOT_FOUND')))
    await openDialog()
    await press('삭제')
    await waitFor(() => expect(showError.mock.calls).toEqual([['이미 삭제된 로그입니다']]))
    expect([removeEntry.mock.calls.length, replace.mock.calls.length]).toEqual([0, 0])
})

test.each(['user', 'editor'])('%s 에게는 삭제 단추가 없다', (role) => {
    renderDelete({ role })
    expect(screen.queryByRole('button')).toBeNull()
})
