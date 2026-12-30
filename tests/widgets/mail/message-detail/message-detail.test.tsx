import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { sessionQueryOptions } from '@entities/auth/session.query'
import type { MailboxFolder, MailboxMessageDetail } from '@entities/mailbox/mailbox.schema'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxFolder, createMailboxMessageDetail } from '@tests/support/mail/create-mailbox-data'
import { createMailQueryClient, createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showSuccess } = setUpFakeToast()
const { MessageDetail } = await import('@widgets/mail/message-detail/message-detail.client')

type DetailProps = ComponentProps<typeof MessageDetail>
type Answer = (call: HubCall) => Response | Promise<Response>

const MESSAGES_PATH = '/api/mail/messages'
const THREAD_ID = 't1'
const FOLDERS = [
    createMailboxFolder({ id: 1, name: 'INBOX', type: 'inbox' }),
    createMailboxFolder({ id: 2, name: 'Old mail', type: 'archive' }),
    createMailboxFolder({ id: 3, name: 'Junk', type: 'spam' }),
    createMailboxFolder({ id: 4, name: 'Projects', type: 'custom' }),
    createMailboxFolder({ id: 6, name: 'TRASH', type: 'trash' }),
]

const createMail = (changes: Partial<MailboxMessageDetail>) =>
    createMailboxMessageDetail({ isRead: true, threadId: null, bodyHtml: null, bodyText: `Body ${changes.id}`, ...changes })
const createThread = (changes: Partial<MailboxMessageDetail> = {}) =>
    [3, 1, 2].map((id) => createMail({ id, threadId: THREAD_ID, subject: 'Thread', receivedAt: `2026-01-0${id}T00:00:00Z`, ...changes }))

let calls: ReturnType<typeof stubHub> = []
let mails: MailboxMessageDetail[] = []
let folders: MailboxFolder[] = []
let answerDetail: Answer
let answerAction: Answer

const scrolledIds = mock<(id: string | null) => void>()
const originalScrollIntoView = Element.prototype.scrollIntoView

const respondDone = () => createDataResponse({ success: true })
const respondFailure = () => createErrorResponse(400, 'BAD_REQUEST', '실패')
const respondWithoutRetry = () => createErrorResponse(401, 'UNAUTHORIZED', '만료')
const listActions = () =>
    calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path: path.replace(`${MESSAGES_PATH}/`, ''), body }))
const countReads = (id: number) => calls.filter(({ method, path }) => method === 'GET' && path === `${MESSAGES_PATH}/${id}`).length
const clickButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

const renderDetail = (changes: Partial<DetailProps> = {}, queryClient = createMailQueryClient()) => {
    const Wrapper = createMailWrapper(queryClient)
    const handlers = { onReply: mock(), onForward: mock(), onDeleted: mock(), onReplyTargetChange: mock() }
    const createView = (viewChanges: Partial<DetailProps> = {}) => (
        <Wrapper>
            <TooltipProvider>
                <MessageDetail messageId={5} {...handlers} {...changes} {...viewChanges} />
            </TooltipProvider>
        </Wrapper>
    )
    const { rerender } = render(createView())
    return { ...handlers, update: (viewChanges: Partial<DetailProps>) => rerender(createView(viewChanges)) }
}

const getItem = (id: number) => {
    const item = document.querySelector<HTMLElement>(`[data-thread-item="${id}"]`)
    if (!item) throw new Error(`대화에 ${id} 가 없다`)
    return item
}
const isExpanded = (id: number) => getItem(id).querySelector('[data-state="open"]') !== null
const listExpanded = () => [1, 2, 3].filter(isExpanded)
const pressSender = (id: number) => {
    const button = getItem(id).querySelector('button[aria-expanded]')
    if (!button) throw new Error(`${id} 를 여닫는 버튼이 없다`)
    fireEvent.click(button)
}

const selectMenu = async (name: string, targetName?: string) => {
    await waitFor(() => expect(calls.some(({ path }) => path.startsWith('/api/mail/folders'))).toBe(true))
    fireEvent.pointerDown(await screen.findByRole('button', { name: 'More' }), { button: 0, ctrlKey: false })
    fireEvent.click(await screen.findByRole('menuitem', { name }))
    if (targetName) fireEvent.click(await screen.findByRole('menuitem', { name: targetName }))
}

beforeEach(() => {
    mails = [createMail({ id: 5, subject: 'Hello' })]
    folders = FOLDERS
    answerAction = respondDone
    answerDetail = ({ path }) => {
        const mail = mails.find(({ id }) => path === `${MESSAGES_PATH}/${id}`)
        return mail ? createDataResponse(mail) : respondWithoutRetry()
    }
    scrolledIds.mockClear()
    Element.prototype.scrollIntoView = function () {
        scrolledIds(this.getAttribute('data-thread-item'))
    }
    calls = stubHub((call) => {
        if (call.method === 'POST') return answerAction(call)
        if (call.path.startsWith('/api/mail/folders')) return createDataResponse(folders)
        if (call.path.startsWith(`${MESSAGES_PATH}/thread`)) return createDataResponse(mails.filter(({ threadId }) => threadId === THREAD_ID))
        return answerDetail(call)
    })
})

afterEach(() => {
    cleanup()
    mock.restore()
    Element.prototype.scrollIntoView = originalScrollIntoView
})

describe('상세의 상태', () => {
    test('고른 메일이 없으면 안내와 새 메일 버튼을 보인다', () => {
        const onCompose = mock()
        renderDetail({ messageId: undefined, onCompose })
        expect(screen.getByText('No message selected')).toBeDefined()

        clickButton('Compose a new message')
        expect(onCompose).toHaveBeenCalledTimes(1)
    })

    test('뒤로 버튼은 한 칸 화면에만 있다', () => {
        const onBack = mock()
        const { update } = renderDetail({ messageId: undefined, isSinglePane: true, onBack })
        clickButton('Back')
        expect(onBack).toHaveBeenCalledTimes(1)

        update({ isSinglePane: false })
        expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
    })

    test('불러오는 동안 스켈레톤을, 그 뒤에 메일을 보인다', async () => {
        renderDetail()
        expect(screen.getByRole('status', { name: 'Loading...' })).toBeDefined()

        expect(await screen.findByRole('heading', { level: 2, name: 'Hello' })).toBeDefined()
        expect(screen.getByText('Alice')).toBeDefined()
        expect(screen.getByText('Body 5')).toBeDefined()
    })

    test('불러오지 못하면 알리고 다시 시도한다', async () => {
        const answerSaved = answerDetail
        answerDetail = respondWithoutRetry
        renderDetail()
        const alert = await screen.findByRole('alert')
        expect(alert.textContent).toContain("Couldn't load this message")

        answerDetail = answerSaved
        fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Body 5')).toBeDefined()
    })
})

describe('메일 하나', () => {
    test('막대에서 답장, 전달을 알리고 별표를 바꾼다', async () => {
        const { onReply, onForward } = renderDetail()
        await screen.findByText('Body 5')
        clickButton('Reply')
        clickButton('Forward')
        expect(onReply.mock.calls).toEqual([[5]])
        expect(onForward.mock.calls).toEqual([[5]])

        clickButton('Star')
        await waitFor(() => expect(screen.getByRole('button', { name: 'Star', pressed: true })).toBeDefined())
        clickButton('Star')
        await waitFor(() =>
            expect(listActions()).toEqual([
                { path: 'star', body: { messageIds: [5] } },
                { path: 'unstar', body: { messageIds: [5] } },
            ]),
        )
    })

    test.each([
        ['Archive', undefined, 2],
        ['Move to spam', undefined, 3],
        ['Move to folder', 'Projects', 4],
        ['Move to folder', 'Trash', 6],
    ])('메뉴의 %s %s 는 메일을 옮기고 되돌릴 수 있다', async (name, targetName, targetFolderId) => {
        renderDetail()
        await selectMenu(name, targetName)
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))

        act(() => showSuccess.mock.calls[0]?.[1].action.onClick())
        await waitFor(() =>
            expect(listActions()).toEqual([
                { path: 'move', body: { messageIds: [5], targetFolderId } },
                { path: 'move', body: { messageIds: [5], targetFolderId: 1 } },
            ]),
        )
    })

    test('옮기는 중에 화면을 떠나도 되돌리기를 알리고, 옮기지 못하면 알리지 않는다', async () => {
        const pending = Promise.withResolvers<Response>()
        answerAction = () => pending.promise
        renderDetail()
        await selectMenu('Archive')
        await waitFor(() => expect(listActions()).toHaveLength(1))
        cleanup()
        await act(async () => pending.resolve(respondDone()))
        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))

        answerAction = respondFailure
        renderDetail()
        await selectMenu('Archive')
        await waitFor(() => expect(listActions()).toHaveLength(2))
        await act(() => Bun.sleep(0))
        expect(showSuccess).toHaveBeenCalledTimes(1)
    })

    test('읽지 않은 메일만 한 번 읽음으로 바꾸고, 다시 안 읽음으로 바꾸면 그대로 둔다', async () => {
        mails = [createMail({ id: 5, isRead: false }), createMail({ id: 6 })]
        const { update } = renderDetail()
        await waitFor(() => expect(listActions()).toEqual([{ path: 'mark-read', body: { messageIds: [5] } }]))
        await selectMenu('Mark as unread')
        await waitFor(() => expect(listActions().map(({ path }) => path)).toEqual(['mark-read', 'mark-unread']))

        update({ messageId: 6 })
        await screen.findByText('Body 6')
        expect(listActions()).toHaveLength(2)
    })
})

describe('삭제', () => {
    test('지우면 알리고 빈 화면을 보인다. 지운 메일을 다시 읽지 않는다', async () => {
        const { onDeleted } = renderDetail()
        await screen.findByText('Body 5')
        clickButton('Delete')

        expect(await screen.findByText('No message selected')).toBeDefined()
        expect(onDeleted.mock.calls).toEqual([[5]])
        expect(listActions()).toEqual([{ path: 'delete', body: { messageIds: [5] } }])
        expect(countReads(5)).toBe(1)
    })

    test('지운 메일을 휴지통에서 다시 열 수 있다', async () => {
        const { update } = renderDetail()
        await screen.findByText('Body 5')
        clickButton('Delete')
        await screen.findByText('No message selected')

        update({ messageId: undefined })
        update({ messageId: 5 })
        expect(await screen.findByText('Body 5')).toBeDefined()
    })

    test('지우지 못했거나 그동안 다른 메일을 열었으면 닫지 않는다', async () => {
        mails = [...mails, createMail({ id: 6 })]
        answerAction = respondFailure
        const { onDeleted, update } = renderDetail()
        await screen.findByText('Body 5')
        clickButton('Delete')
        await waitFor(() => expect(listActions()).toHaveLength(1))
        await act(() => Bun.sleep(0))
        expect(screen.getByText('Body 5')).toBeDefined()

        const pending = Promise.withResolvers<Response>()
        answerAction = () => pending.promise
        clickButton('Delete')
        await waitFor(() => expect(listActions()).toHaveLength(2))
        update({ messageId: 6 })
        await screen.findByText('Body 6')
        await act(async () => pending.resolve(respondDone()))
        await act(() => Bun.sleep(0))
        expect(onDeleted).not.toHaveBeenCalled()
        expect(screen.getByText('Body 6')).toBeDefined()
    })
})

describe('대화', () => {
    beforeEach(() => {
        mails = createThread()
    })

    test('오래된 순서로 놓고 고른 메일을 펼쳐 그 자리로 옮긴다', async () => {
        const { update } = renderDetail({ messageId: 2 })
        await screen.findByText('Body 2')
        const order = [...document.querySelectorAll('[data-thread-item]')].map((item) => item.getAttribute('data-thread-item'))
        expect(order).toEqual(['1', '2', '3'])
        expect(listExpanded()).toEqual([2])
        expect(scrolledIds.mock.calls).toEqual([['2']])

        update({ messageId: 1 })
        await screen.findByText('Body 1')
        expect(isExpanded(1)).toBe(true)
        expect(scrolledIds.mock.calls.at(-1)).toEqual(['1'])
    })

    test('읽지 않은 메일도 펼치고 읽음으로 바꾼다', async () => {
        mails = mails.map((mail) => ({ ...mail, isRead: mail.id !== 3 }))
        renderDetail({ messageId: 1 })
        await screen.findByText('Body 3')

        expect(listExpanded()).toEqual([1, 3])
        await waitFor(() => expect(listActions()).toEqual([{ path: 'mark-read', body: { messageIds: [3] } }]))
    })

    test('메일 수와 제목을 보이고 모두 펼치거나 접는다', async () => {
        renderDetail({ messageId: 1 })
        expect(await screen.findByText('3 messages in conversation')).toBeDefined()
        expect(screen.getByRole('heading', { level: 2, name: 'Thread' })).toBeDefined()

        clickButton('Expand all')
        expect(listExpanded()).toEqual([1, 2, 3])
        clickButton('Collapse all')
        expect(listExpanded()).toEqual([3])
    })

    test('줄을 누르면 펼치고 보낸 사람을 누르면 접는다', async () => {
        renderDetail({ messageId: 2 })
        await screen.findByText('Body 2')
        pressSender(1)
        await screen.findByText('Body 1')
        expect(scrolledIds.mock.calls.at(-1)).toEqual(['1'])

        pressSender(1)
        expect(listExpanded()).toEqual([2])
    })

    test('답장과 삭제는 그 줄의 메일을 대상으로 한다', async () => {
        const { onReply, onDeleted } = renderDetail({ messageId: 2 })
        await screen.findByText('Body 2')
        pressSender(1)
        await screen.findByText('Body 1')
        fireEvent.click(within(getItem(1)).getByRole('button', { name: 'Reply' }))
        expect(onReply.mock.calls).toEqual([[1]])

        fireEvent.pointerDown(within(getItem(1)).getByRole('button', { name: 'More' }), { button: 0, ctrlKey: false })
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
        await waitFor(() => expect(listActions()).toEqual([{ path: 'delete', body: { messageIds: [1] } }]))
        await waitFor(() => expect(document.querySelector('[data-thread-item="1"]')).toBeNull())
        expect(screen.getByText('Body 2')).toBeDefined()
        expect(onDeleted).not.toHaveBeenCalled()
    })

    test('마지막 줄은 접혀도 펼쳐도 아래 선이 없다', async () => {
        renderDetail({ messageId: 1 })
        await screen.findByText('Body 1')
        const getContentClass = (id: number) => getItem(id).querySelector('[data-slot="collapsible-content"]')?.className
        expect(getItem(3).querySelector('button[aria-expanded="false"]')?.className).toContain('border-b-0')
        expect(getContentClass(1)).not.toContain('border-b-0')

        clickButton('Expand all')
        expect(getContentClass(3)).toContain('border-b-0')
    })

    test('펼친 메일을 불러오지 못하면 그 줄에서 다시 시도한다', async () => {
        const answerSaved = answerDetail
        answerDetail = (call) => (call.path.endsWith('/3') ? respondWithoutRetry() : answerSaved(call))
        renderDetail({ messageId: 1 })
        await screen.findByText('Body 1')
        pressSender(3)
        const alert = await within(getItem(3)).findByRole('alert')

        answerDetail = answerSaved
        fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Body 3')).toBeDefined()
    })

    test('마지막 메일을 답장 대상으로 알리고, 대화를 벗어나면 비운다', async () => {
        mails = [...mails, createMail({ id: 5 })]
        const { onReplyTargetChange, update } = renderDetail({ messageId: 1 })
        await waitFor(() => expect(onReplyTargetChange.mock.calls.at(-1)).toEqual([{ messageId: 3, fromAddress: 'alice@example.com' }]))

        update({ messageId: 5 })
        await screen.findByText('Body 5')
        expect(onReplyTargetChange.mock.calls.at(-1)).toEqual([null])
    })
})

test('메모 앱을 쓰는 사람은 메일을 메모로 보낸다', async () => {
    const queryClient = createMailQueryClient()
    queryClient.setQueryData(sessionQueryOptions().queryKey, {
        user: { id: 'u1', name: '김하늘', email: 'sky@example.com', image: null, role: 'admin' },
        permissions: {},
    })
    renderDetail({}, queryClient)
    await selectMenu('Send to Memo')

    expect(await screen.findByRole('dialog', { name: 'Send to Memo' })).toBeDefined()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Title' }).value).toBe('Hello')
})
