import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { MailboxFolder, MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxAccount, createMailboxFolder, createMailboxMessage, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { createMailQueryClient, createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showSuccess } = setUpFakeToast()
const { MessageList } = await import('@widgets/mail/message-list/message-list.client')

type ListProps = ComponentProps<typeof MessageList>
type Answer = (call: HubCall) => Response | Promise<Response>

const VIEWPORT_SIZE_PX = 800
const INITIAL_WIDTH_PX = window.innerWidth
const COMPACT_WIDTH_PX = 390
const WIDE_WIDTH_PX = 1280
const LONG_PRESS_WAIT_MS = 600
const MESSAGES_PATH = '/api/mail/messages'
const INBOX = createMailboxFolder({ id: 1, name: 'INBOX', type: 'inbox', unreadCount: 7 })
const ARCHIVE = createMailboxFolder({ id: 2, name: 'Old mail', type: 'archive', unreadCount: 0 })
const RECEIPTS = createMailboxFolder({ id: 5, name: 'Receipts', type: 'custom', unreadCount: 0 })
const MAILS = [
    createMailboxMessage({ id: 1, subject: 'First Email' }),
    createMailboxMessage({ id: 2, subject: 'Second Email', isRead: true, isStarred: true }),
    createMailboxMessage({ id: 3, subject: 'Third Email' }),
]
const PARAMS = { accountId: 1, folderId: 1, limit: 20 }

const originalSizes = (['clientHeight', 'clientWidth'] as const).map(
    (name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
)

let calls: ReturnType<typeof stubHub> = []
let mails: MailboxMessage[] = []
let folders: MailboxFolder[] = []
let accounts = [createMailboxAccount()]
let answerList: Answer
let answerAction: Answer

const respondDone = () => createDataResponse({ success: true })
const respondFailure = () => createErrorResponse(400, 'BAD_REQUEST', '실패')
const listActions = () => calls.filter(({ method }) => method === 'POST').map(({ path, body }) => ({ path, body }))
const countListReads = () => calls.filter(({ method, path }) => method === 'GET' && path.startsWith(`${MESSAGES_PATH}?`)).length

const resizeTo = (width: number) => {
    Object.assign(window, { innerWidth: width })
    window.dispatchEvent(new Event('resize'))
}

const renderList = (changes: Partial<ListProps> = {}, queryClient = createMailQueryClient()) => {
    const Wrapper = createMailWrapper(queryClient)
    const [onSelectMessage, onSelectedMessageDeleted] = [mock(), mock()]
    const props = { params: PARAMS, onSelectMessage, onSelectedMessageDeleted, ...changes }
    const createView = (viewChanges: Partial<ListProps> = {}) => (
        <Wrapper>
            <TooltipProvider>
                <MessageList {...props} {...viewChanges} />
            </TooltipProvider>
        </Wrapper>
    )
    const { rerender } = render(createView())
    return { onSelectMessage, onSelectedMessageDeleted, update: (viewChanges: Partial<ListProps>) => rerender(createView(viewChanges)) }
}

const findRow = (subject: string) => screen.findByRole('button', { name: new RegExp(subject) })
const getRow = (subject: string) => {
    const row = screen.getByRole('button', { name: new RegExp(subject) }).closest<HTMLElement>('[data-index]')
    if (!row) throw new Error(`${subject} 줄이 없다`)
    return row
}
const clickRowAction = (subject: string, name: string) => fireEvent.click(within(getRow(subject)).getAllByRole('button', { name })[0]!)
const clickBarCell = (name: string) => {
    const bar = document.querySelector<HTMLElement>('[data-slot=selection-bar]')
    if (!bar) throw new Error('선택 막대가 없다')
    fireEvent.click(within(bar).getByRole('button', { name }))
}
const clickSelectAll = () => fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' }))

const longPress = async (subject: string) => {
    fireEvent.pointerDown(await findRow(subject))
    await act(() => Bun.sleep(LONG_PRESS_WAIT_MS))
}

const createPendingAnswers = () => {
    const finishers = new Map<number, (response: Response) => void>()
    answerAction = ({ body }) => {
        const { promise, resolve } = Promise.withResolvers<Response>()
        const [messageId] = (body as { messageIds: number[] }).messageIds
        if (messageId !== undefined) finishers.set(messageId, resolve)
        return promise
    }
    return {
        finish: async (messageId: number) => {
            await waitFor(() => expect(finishers.has(messageId)).toBe(true))
            await act(async () => finishers.get(messageId)?.(respondDone()))
        },
    }
}

beforeAll(() => {
    for (const [name] of originalSizes) Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get: () => VIEWPORT_SIZE_PX })
})

afterAll(() => {
    for (const [name, descriptor] of originalSizes) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor)
        else Reflect.deleteProperty(HTMLElement.prototype, name)
    }
})

beforeEach(() => {
    resizeTo(WIDE_WIDTH_PX)
    mails = MAILS
    folders = [INBOX, ARCHIVE, RECEIPTS]
    accounts = [createMailboxAccount()]
    answerList = () => Response.json({ success: true, ...createMailboxPage(mails) })
    answerAction = respondDone
    calls = stubHub((call) => {
        if (call.method === 'POST') return answerAction(call)
        if (call.path.startsWith('/api/mail/folders')) return createDataResponse(folders)
        if (call.path === '/api/mail/accounts') return createDataResponse(accounts)
        return answerList(call)
    })
})

afterEach(() => {
    cleanup()
    mock.restore()
    resizeTo(INITIAL_WIDTH_PX)
})

describe('목록의 상태', () => {
    test('불러오는 동안 스켈레톤을, 그 뒤에 메일을 보이고 누른 메일을 알린다', async () => {
        const { onSelectMessage } = renderList()
        expect(document.querySelectorAll('[data-slot=skeleton]').length).toBeGreaterThan(0)
        expect(screen.queryByText('No messages')).toBeNull()

        fireEvent.click(await findRow('First Email'))
        expect(onSelectMessage.mock.calls).toEqual([[MAILS[0]]])
        expect(getRow('Second Email')).toBeDefined()
        expect(getRow('Third Email')).toBeDefined()
    })

    test('메일이 없으면 안내와 동기화 버튼을 보인다', async () => {
        mails = []
        renderList()
        expect(await screen.findByText('No messages')).toBeDefined()
        expect(screen.getByRole<HTMLButtonElement>('checkbox', { name: 'Select all' }).disabled).toBe(true)

        fireEvent.click(screen.getByRole('button', { name: 'Sync now' }))
        await waitFor(() => expect(listActions()).toEqual([{ path: '/api/mail/sync', body: { accountId: 1 } }]))
    })

    test('폴더를 찾는 동안에는 스켈레톤을, 계정이 없으면 계정 안내를 보인다', async () => {
        accounts = []
        const { update } = renderList({ params: { limit: 20 }, isPreparing: true })
        expect(document.querySelectorAll('[data-slot=skeleton]').length).toBeGreaterThan(0)

        update({ isPreparing: false })
        expect(await screen.findByText('No accounts yet')).toBeDefined()
        expect(screen.queryByText('No messages')).toBeNull()
        expect(countListReads()).toBe(0)
    })

    test('마지막 줄에 닿으면 다음 쪽을 읽고, 실패하면 다시 누를 때까지 읽지 않는다', async () => {
        const nextPage = Promise.withResolvers<Response>()
        answerList = ({ path }) =>
            path.includes('page=2') ? nextPage.promise : Response.json({ success: true, ...createMailboxPage(MAILS, { totalPages: 2 }) })
        renderList()
        await findRow('Third Email')
        const skeleton = await screen.findByRole('status', { name: 'Loading...' })
        expect(skeleton.querySelectorAll('.border-b')).toHaveLength(3)
        expect(getRow('Third Email').querySelector('.border-b-0')).toBeNull()

        answerList = () =>
            Response.json({
                success: true,
                ...createMailboxPage([createMailboxMessage({ id: 4, subject: 'Fourth Email' })], { page: 2, totalPages: 2 }),
            })
        await act(async () => nextPage.resolve(createErrorResponse(401, 'UNAUTHORIZED', '만료')))
        const alert = await screen.findByRole('alert')
        expect(countListReads()).toBe(2)

        fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
        await findRow('Fourth Email')
        expect(countListReads()).toBe(3)
        expect(getRow('Third Email').querySelector('.border-b-0')).toBeNull()
        expect(getRow('Fourth Email').querySelector('.border-b-0')).not.toBeNull()
    })

    test('좁은 화면에서 맨 위를 당기면 동기화하고, 실패해도 목록이 남는다', async () => {
        resizeTo(COMPACT_WIDTH_PX)
        answerAction = respondFailure
        renderList()
        const row = await findRow('First Email')
        fireEvent.pointerDown(row, { pointerType: 'touch', clientX: 10, clientY: 0 })
        fireEvent.pointerMove(row, { pointerType: 'touch', clientX: 10, clientY: 200 })
        fireEvent.pointerUp(row, { pointerType: 'touch' })

        await waitFor(() => expect(listActions()).toEqual([{ path: '/api/mail/sync', body: { accountId: 1 } }]))
        await waitFor(() => expect(screen.queryByLabelText('Loading...') === null).toBe(true))
        expect(getRow('First Email')).toBeDefined()
    })
})

describe('목록의 막대', () => {
    test.each([
        ['기본 폴더는 화면 문구', PARAMS, 'Inbox', '7 unread'],
        ['사용자 폴더는 그 이름', { ...PARAMS, folderId: 5 }, 'Receipts', ''],
        ['별표 보기는 별표', { accountId: 1, isStarred: true, limit: 20 }, 'Starred', ''],
    ])('%s 를 제목으로 쓴다', async (_name, params, title, unreadText) => {
        renderList({ params })
        const heading = await screen.findByRole('heading', { level: 2, name: title })

        expect(heading.parentElement?.textContent).toBe(`${title}${unreadText}`)
        expect(screen.getByRole('region', { name: title })).toBeDefined()
    })

    test('배너는 막대와 목록 사이에 있다', async () => {
        renderList({ banner: <p>배너</p> })
        const row = await findRow('First Email')
        const banner = screen.getByText('배너')

        expect(screen.getByRole('checkbox', { name: 'Select all' }).compareDocumentPosition(banner)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
        expect(banner.compareDocumentPosition(row)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })
})

describe('선택', () => {
    test('체크박스로 모두 고르고 다시 눌러 푼다. 초점은 체크박스에 남는다', async () => {
        renderList()
        await findRow('First Email')
        clickSelectAll()
        expect(screen.getByText('3 selected')).toBeDefined()
        expect(screen.getAllByRole('checkbox', { name: 'Select message from Alice', checked: true })).toHaveLength(3)
        expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Select all' }))

        clickSelectAll()
        expect(screen.queryByText('3 selected')).toBeNull()
        expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Select all' }))
    })

    test('길게 눌러 하나를 고르고, 그 메일을 다시 누르면 선택이 끝난다', async () => {
        const { onSelectMessage } = renderList()
        await longPress('First Email')
        expect(screen.getByText('1 selected')).toBeDefined()
        fireEvent.click(await findRow('First Email'))

        fireEvent.click(await findRow('First Email'))
        expect(screen.queryByText('1 selected')).toBeNull()
        expect(onSelectMessage).not.toHaveBeenCalled()
    })

    test('폴더를 바꾸면 선택을 비운다', async () => {
        const { update } = renderList()
        await findRow('First Email')
        clickSelectAll()
        update({ params: { ...PARAMS, folderId: 5 } })

        expect(screen.queryByText(/selected/)).toBeNull()
        await findRow('First Email')
        expect(screen.queryByText(/selected/)).toBeNull()
    })

    test('목록에서 사라진 메일은 세지 않고 지우지도 않는다', async () => {
        const queryClient = createMailQueryClient()
        renderList({}, queryClient)
        await findRow('First Email')
        clickSelectAll()
        mails = MAILS.slice(1)
        await act(() => queryClient.invalidateQueries())
        await screen.findByText('2 selected')
        clickBarCell('Delete')

        await waitFor(() => expect(listActions()).toEqual([{ path: `${MESSAGES_PATH}/delete`, body: { messageIds: [2, 3] } }]))
    })

    test('고른 메일을 옮기고 되돌린다', async () => {
        renderList()
        await findRow('First Email')
        clickSelectAll()
        const trigger = within(document.querySelector<HTMLElement>('[data-slot=selection-bar]')!).getByRole('button', { name: 'Move to folder' })
        fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false })
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))

        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(1))
        const [message, options] = showSuccess.mock.calls[0]!
        expect(message).toContain('Archive')
        act(() => options.action.onClick())
        await waitFor(() =>
            expect(listActions()).toEqual([
                { path: `${MESSAGES_PATH}/move`, body: { messageIds: [1, 2, 3], targetFolderId: 2 } },
                { path: `${MESSAGES_PATH}/move`, body: { messageIds: [1, 2, 3], targetFolderId: 1 } },
            ]),
        )
    })
})

describe('줄의 동작', () => {
    test.each([
        ['First Email', 'Star', 'star'],
        ['Second Email', 'Unstar', 'unstar'],
        ['First Email', 'Mark as read', 'mark-read'],
        ['Second Email', 'Mark as unread', 'mark-unread'],
    ])('%s 의 %s 는 %s 를 보낸다', async (subject, name, action) => {
        renderList()
        await findRow(subject)
        clickRowAction(subject, name)

        const messageIds = [subject === 'First Email' ? 1 : 2]
        await waitFor(() => expect(listActions()).toEqual([{ path: `${MESSAGES_PATH}/${action}`, body: { messageIds } }]))
    })

    test('보관에 실패하면 알리지 않고 줄을 되돌려 다시 누를 수 있게 한다', async () => {
        answerAction = respondFailure
        renderList()
        await findRow('First Email')
        await waitFor(() => expect(within(getRow('First Email')).getByRole('button', { name: 'Archive' })).toBeDefined())
        clickRowAction('First Email', 'Archive')
        await waitFor(() => expect(listActions()).toHaveLength(1))

        await waitFor(() => expect(within(getRow('First Email')).getByRole('button', { name: 'Archive' })).toBeDefined())
        expect(showSuccess).not.toHaveBeenCalled()
    })

    test('두 메일을 잇달아 보관해도 저마다 되돌릴 수 있다', async () => {
        const { finish } = createPendingAnswers()
        renderList()
        await findRow('First Email')
        await waitFor(() => expect(within(getRow('First Email')).getByRole('button', { name: 'Archive' })).toBeDefined())
        clickRowAction('First Email', 'Archive')
        clickRowAction('Third Email', 'Archive')
        await finish(1)
        await finish(3)

        await waitFor(() => expect(showSuccess).toHaveBeenCalledTimes(2))
    })
})

describe('열어 둔 메일의 삭제', () => {
    test('지우는 중에 다른 줄을 지워도 상세를 닫는다', async () => {
        const { finish } = createPendingAnswers()
        const { onSelectedMessageDeleted } = renderList({ selectedMessageId: 2 })
        await findRow('Second Email')
        clickRowAction('Second Email', 'Delete')
        clickRowAction('Third Email', 'Delete')
        await finish(3)
        expect(onSelectedMessageDeleted).not.toHaveBeenCalled()

        await finish(2)
        await waitFor(() => expect(onSelectedMessageDeleted).toHaveBeenCalledTimes(1))
    })

    test('고른 메일을 한꺼번에 지울 때도 닫는다', async () => {
        const { onSelectedMessageDeleted } = renderList({ selectedMessageId: 2 })
        await findRow('Second Email')
        clickSelectAll()
        clickBarCell('Delete')

        await waitFor(() => expect(onSelectedMessageDeleted).toHaveBeenCalledTimes(1))
        expect(listActions()).toEqual([{ path: `${MESSAGES_PATH}/delete`, body: { messageIds: [1, 2, 3] } }])
    })

    test('지우는 동안 다른 메일을 열었거나 지우지 못했으면 닫지 않는다', async () => {
        const { finish } = createPendingAnswers()
        const { onSelectedMessageDeleted, update } = renderList({ selectedMessageId: 2 })
        await findRow('Second Email')
        clickRowAction('Second Email', 'Delete')
        update({ selectedMessageId: 3 })
        await finish(2)
        await act(async () => undefined)
        expect(onSelectedMessageDeleted).not.toHaveBeenCalled()

        answerAction = respondFailure
        await findRow('Third Email')
        clickRowAction('Third Email', 'Delete')
        await waitFor(() => expect(listActions()).toHaveLength(2))
        await findRow('Third Email')
        expect(onSelectedMessageDeleted).not.toHaveBeenCalled()
    })
})
