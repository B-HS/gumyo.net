import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AiProvider, AiProviderName } from '@entities/ai/ai.type'
import type { AiSession } from '@entities/ai/ai.type'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createMailboxFolder, createMailboxMessage, createMailboxMessageDetail, createMailboxPage } from '@tests/support/mail/create-mailbox-data'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import type { AiPanelProps } from '@widgets/mail/ai-panel/ai-panel.client'

const { showError } = setUpFakeToast()
const { AiPanel } = await import('@widgets/mail/ai-panel/ai-panel.client')

const STREAM_HEADERS = { 'Content-Type': 'text/event-stream; charset=utf-8' }
const SESSION_PATH = '/api/ai/sessions'
const SUGGESTION = 'Summarize this thread'
const MESSAGES_PATH = /^\/api\/ai\/sessions\/([^/]+)\/messages\?/

const MODELS = {
    codex: [
        { modelId: 'codex-large', displayName: 'Codex Large' },
        { modelId: 'codex-mini', displayName: 'Codex Mini' },
    ],
    anthropic: [
        { modelId: 'sample-first', displayName: 'Sample First' },
        { modelId: 'sample-second', displayName: 'Sample Second' },
    ],
}

const createProvider = (provider: AiProviderName, displayName: string, changes: Partial<AiProvider> = {}): AiProvider => ({
    id: displayName.length,
    provider,
    authType: 'oauth',
    status: 'active',
    statusDetail: null,
    displayName,
    lastUsedAt: null,
    lastRefreshedAt: null,
    modelsFetchedAt: null,
    createdAt: '2026-01-15T10:00:00Z',
    updatedAt: null,
    ...changes,
})

const createSession = (changes: Partial<AiSession> = {}): AiSession => ({
    id: 's1',
    provider: 'codex',
    modelId: 'codex-large',
    title: 'Past chat',
    featureKey: 'mail',
    lastMessageAt: '2026-01-15T10:00:00Z',
    createdAt: '2026-01-15T09:00:00Z',
    ...changes,
})

const createAnswer = (content: string) =>
    new Response(`event: done\ndata: ${JSON.stringify({ id: 1, content, modelId: 'codex-large', durationMs: 1 })}\n\n`, { headers: STREAM_HEADERS })

const createOpenAnswer = ({ init }: HubCall) =>
    new Response(
        new ReadableStream({
            start: (controller) => {
                const abort = () => controller.error(new DOMException('Aborted', 'AbortError'))
                if (init.signal?.aborted) abort()
                else init.signal?.addEventListener('abort', abort)
            },
        }),
        { headers: STREAM_HEADERS },
    )

const createHistory = (sessionId: string) =>
    Response.json({
        success: true,
        ...createMailboxPage([
            { id: 1, role: 'user', content: `${sessionId} question` },
            { id: 2, role: 'assistant', content: `${sessionId} answer` },
        ]),
    })

type Answer<Args extends unknown[] = []> = (...args: Args) => Response | Promise<Response>

type PanelHub = {
    readProviders?: Answer
    readModels?: Answer<[provider: string]>
    readHistory?: Answer<[sessionId: string]>
    readDetail?: Answer
    create?: Answer
    answer?: Answer<[call: HubCall]>
    sessions?: AiSession[]
    folders?: MailboxFolder[]
}

const createConnections = () => [createProvider('codex', 'Codex'), createProvider('anthropic', 'Anthropic')]

const stubPanelHub = ({
    readProviders = () => createDataResponse(createConnections()),
    readModels = (provider) => createDataResponse(provider === 'codex' ? MODELS.codex : MODELS.anthropic),
    readHistory = createHistory,
    readDetail = () => createDataResponse(createMailboxMessageDetail({ id: 5, threadId: null, bodyHtml: null, bodyText: 'context body' })),
    create = () => createDataResponse(createSession({ id: 'created' })),
    answer = () => createAnswer('An answer'),
    sessions = [],
    folders = [],
}: PanelHub = {}) =>
    stubHub((call) => {
        const { method, path } = call
        const [, provider] = /^\/api\/ai\/([^/]+)\/models/.exec(path) ?? []
        const [, sessionId] = MESSAGES_PATH.exec(path) ?? []
        if (path === '/api/ai/providers') return readProviders()
        if (provider) return readModels(provider)
        if (path.endsWith('/messages/stream')) return answer(call)
        if (sessionId) return readHistory(sessionId)
        if (path === SESSION_PATH) return create()
        if (path.startsWith(SESSION_PATH) && method === 'DELETE') return createDataResponse({ deleted: true })
        if (path.startsWith(SESSION_PATH)) return Response.json({ success: true, ...createMailboxPage(sessions) })
        if (path.startsWith('/api/mail/folders')) return createDataResponse(folders)
        if (path.startsWith('/api/mail/messages/')) return readDetail()
        return Response.json({ success: true, ...createMailboxPage([createMailboxMessage({ id: 5 })]) })
    })

const renderPanel = (props: Partial<AiPanelProps> = {}) => {
    const onClose = mock()
    render(
        <TooltipProvider>
            <AiPanel open onClose={onClose} accountId={1} folderId={2} folderName='INBOX' messageId={5} {...props} />
        </TooltipProvider>,
        { wrapper: createMailWrapper() },
    )
    return { onClose }
}

const getInput = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Question' })

const findSuggestion = async () => screen.findByRole('button', { name: SUGGESTION })

const askSuggestion = async () => fireEvent.click(await findSuggestion())

const readSent = (calls: HubCall[]) => calls.filter(({ path }) => path.endsWith('/messages/stream'))

const readCreated = (calls: HubCall[]) => calls.filter(({ method, path }) => method === 'POST' && path === SESSION_PATH)

const readDeleted = (calls: HubCall[]) => calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)

const openHistory = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'History' }))
}

const pickSession = async (title: string) => {
    await openHistory()
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${title}`) }))
}

const findProviderField = () => screen.findByRole<HTMLSelectElement>('combobox', { name: 'AI provider' })

const chooseProvider = async (current: AiProviderName, next: AiProviderName) => {
    const field = await findProviderField()
    expect(field.value).toBe(current)
    fireEvent.change(field, { target: { value: next } })
}

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('질문 보내기', () => {
    test('추천 질문을 누르면 대화를 만들고 모은 메일과 함께 바로 보낸다', async () => {
        const calls = stubPanelHub()
        renderPanel()
        await askSuggestion()

        expect(await screen.findByText('An answer')).toBeDefined()
        expect(readCreated(calls).map(({ body }) => body)).toEqual([
            { provider: 'codex', modelId: 'codex-large', featureKey: 'mail', title: SUGGESTION },
        ])
        const [sent] = readSent(calls)
        expect(sent?.path).toBe(`${SESSION_PATH}/created/messages/stream`)
        expect(sent?.body).toMatchObject({ modelId: 'codex-large', content: SUGGESTION })
        expect(JSON.stringify(sent?.body)).toContain('context body')
    })

    test('바꾼 모델로 보낸다', async () => {
        const calls = stubPanelHub()
        renderPanel()
        await findSuggestion()
        fireEvent.click(screen.getByRole('combobox', { name: 'Model' }))
        fireEvent.click(await screen.findByRole('option', { name: 'Codex Mini' }))
        await askSuggestion()

        await waitFor(() => expect(readSent(calls)).toHaveLength(1))
        expect(readCreated(calls)[0]?.body).toMatchObject({ modelId: 'codex-mini' })
        expect(readSent(calls)[0]?.body).toMatchObject({ modelId: 'codex-mini' })
    })

    test('메일을 모으는 동안에는 보내기를 막고 추천 질문을 숨긴다', async () => {
        const detail = Promise.withResolvers<Response>()
        const calls = stubPanelHub({ readDetail: () => detail.promise })
        renderPanel()

        expect(await screen.findByText('Collecting context...')).toBeDefined()
        fireEvent.change(getInput(), { target: { value: 'my question' } })
        fireEvent.keyDown(getInput(), { key: 'Enter' })
        expect(getInput().value).toBe('my question')
        expect(screen.queryByRole('button', { name: SUGGESTION })).toBeNull()
        expect(readCreated(calls)).toEqual([])

        await act(async () => detail.resolve(createErrorResponse(404, 'NOT_FOUND', 'gone')))
    })

    test('대화를 만드는 중에 다시 눌러도 하나만 만든다', async () => {
        const created = Promise.withResolvers<Response>()
        const calls = stubPanelHub({ create: () => created.promise })
        renderPanel()
        await askSuggestion()
        await askSuggestion()
        await act(async () => created.resolve(createDataResponse(createSession({ id: 'created' }))))

        await waitFor(() => expect(readSent(calls)).toHaveLength(1))
        expect(readCreated(calls)).toHaveLength(1)
    })

    test('대화를 만드는 중에 새 대화를 누르면 질문을 보내지 않는다', async () => {
        const created = Promise.withResolvers<Response>()
        const calls = stubPanelHub({ create: () => created.promise })
        renderPanel()
        await askSuggestion()
        await waitFor(() => expect(readCreated(calls)).toHaveLength(1))
        fireEvent.click(screen.getByRole('button', { name: 'New chat' }))
        await act(async () => created.resolve(createDataResponse(createSession({ id: 'created' }))))

        expect(readSent(calls)).toEqual([])
        expect(await findSuggestion()).toBeDefined()
    })

    test('대화를 만들지 못하면 보내지 않고 쓴 글을 돌려준다', async () => {
        const calls = stubPanelHub({ create: () => createErrorResponse(500, 'INTERNAL_ERROR', 'boom') })
        renderPanel()
        await findSuggestion()
        fireEvent.change(getInput(), { target: { value: 'my question' } })
        fireEvent.click(screen.getByRole('button', { name: 'Send' }))

        await waitFor(() => expect(readCreated(calls)).toHaveLength(1))
        await waitFor(() => expect(getInput().value).toBe('my question'))
        expect(readSent(calls)).toEqual([])
    })

    test('중지하면 마지막 질문과 답변을 함께 지운다', async () => {
        stubPanelHub({ answer: createOpenAnswer })
        renderPanel()
        await askSuggestion()
        fireEvent.click(await screen.findByRole('button', { name: 'Stop' }))

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Stop' }) === null).toBe(true))
        expect(screen.getByText('Ask anything about your mail')).toBeDefined()
    })

    test('요청을 보내고 응답이 오기 전에 중지해도 멈춘다', async () => {
        const isSent = Promise.withResolvers<void>()
        const isStopped = Promise.withResolvers<void>()
        const calls = stubPanelHub({
            answer: async (call) => {
                isSent.resolve()
                await isStopped.promise
                return createOpenAnswer(call)
            },
        })
        renderPanel()
        await askSuggestion()
        await isSent.promise
        fireEvent.click(await screen.findByRole('button', { name: 'Stop' }))
        isStopped.resolve()

        await waitFor(() => expect(screen.queryByRole('button', { name: 'Stop' }) === null).toBe(true))
        await waitFor(() => expect(readDeleted(calls)).toEqual([`${SESSION_PATH}/created`]))
    })

    test('실패하면 이유를 보이고 다시 시도한다', async () => {
        const answers = [createErrorResponse(400, 'VALIDATION_ERROR', ''), createAnswer('Second try')]
        const calls = stubPanelHub({ answer: () => answers.shift() ?? createAnswer('') })
        renderPanel()
        await askSuggestion()

        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Second try')).toBeDefined()
        expect(readSent(calls)).toHaveLength(2)
    })

    test('첫 질문이 실패하면 빈 대화를 지우고, 다시 시도하면 새 대화로 보낸다', async () => {
        const answers = [createErrorResponse(400, 'VALIDATION_ERROR', ''), createAnswer('Second try')]
        const ids = ['first', 'second'].values()
        const calls = stubPanelHub({
            create: () => createDataResponse(createSession({ id: ids.next().value })),
            answer: () => answers.shift() ?? createAnswer(''),
        })
        renderPanel()
        await askSuggestion()

        await waitFor(() => expect(readDeleted(calls)).toEqual([`${SESSION_PATH}/first`]))
        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
        expect(await screen.findByText('Second try')).toBeDefined()
        expect(readSent(calls).at(-1)?.path).toBe(`${SESSION_PATH}/second/messages/stream`)
        expect(readDeleted(calls)).toHaveLength(1)
    })

    test('지난 대화에서 실패한 질문은 그 대화를 지우지 않는다', async () => {
        const answers = [createErrorResponse(400, 'VALIDATION_ERROR', ''), createAnswer('Second try')]
        const calls = stubPanelHub({ sessions: [createSession()], answer: () => answers.shift() ?? createAnswer('') })
        renderPanel()
        await pickSession('Past chat')
        fireEvent.click(await screen.findByRole('button', { name: 'Answer again' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))

        expect(await screen.findByText('Second try')).toBeDefined()
        expect(readSent(calls).map(({ path }) => path)).toEqual(Array(2).fill(`${SESSION_PATH}/s1/messages/stream`))
        expect(readDeleted(calls)).toEqual([])
    })
})

describe('지난 대화', () => {
    test('고르면 제공자와 모델도 그 대화의 것으로 바꾸고 이어서 보낸다', async () => {
        const calls = stubPanelHub({ sessions: [createSession({ provider: 'anthropic', modelId: 'sample-second' })] })
        renderPanel()
        await pickSession('Past chat')

        expect(await screen.findByText('s1 answer')).toBeDefined()
        expect((await findProviderField()).value).toBe('anthropic')
        await waitFor(() => expect(screen.getByRole('combobox', { name: 'Model' }).textContent).toContain('Sample Second'))
        fireEvent.change(getInput(), { target: { value: 'next' } })
        await waitFor(() => expect(screen.getByRole('button', { name: 'Send' }).hasAttribute('disabled')).toBe(false))
        fireEvent.click(screen.getByRole('button', { name: 'Send' }))
        expect(getInput().value).toBe('')

        expect(await screen.findByText('An answer')).toBeDefined()
        expect(readSent(calls)[0]).toMatchObject({ path: `${SESSION_PATH}/s1/messages/stream`, body: { modelId: 'sample-second', content: 'next' } })
        expect(readCreated(calls)).toEqual([])
    })

    test('다시 생성하면 마지막 질문을 그 대화로 보낸다', async () => {
        const calls = stubPanelHub({ sessions: [createSession()] })
        renderPanel()
        await pickSession('Past chat')
        fireEvent.click(await screen.findByRole('button', { name: 'Answer again' }))

        expect(await screen.findByText('An answer')).toBeDefined()
        expect(screen.queryByText('s1 answer')).toBeNull()
        expect(readSent(calls)[0]).toMatchObject({ path: `${SESSION_PATH}/s1/messages/stream`, body: { content: 's1 question' } })
    })

    test('같은 대화를 다시 골라도 서버에서 다시 읽는다', async () => {
        const calls = stubPanelHub({ sessions: [createSession()] })
        renderPanel()
        await pickSession('Past chat')
        await screen.findByText('s1 answer')
        await pickSession('Past chat')

        await waitFor(() => expect(calls.filter(({ path }) => MESSAGES_PATH.test(path))).toHaveLength(2))
    })

    test('두 대화를 이어서 고르면 나중에 고른 대화만 연다', async () => {
        const slow = Promise.withResolvers<Response>()
        stubPanelHub({
            sessions: [createSession(), createSession({ id: 's2', title: 'Other chat' })],
            readHistory: (sessionId) => (sessionId === 's1' ? slow.promise : createHistory(sessionId)),
        })
        renderPanel()
        await pickSession('Past chat')
        fireEvent.click(screen.getByRole('button', { name: /^Other chat/ }))
        expect(await screen.findByText('s2 answer')).toBeDefined()
        await act(async () => slow.resolve(createHistory('s1')))

        expect(screen.getByText('s2 answer')).toBeDefined()
        expect(screen.queryByText('s1 answer')).toBeNull()
    })

    test('읽지 못하면 목록에 머물고 알린다', async () => {
        stubPanelHub({ sessions: [createSession()], readHistory: () => createErrorResponse(500, 'INTERNAL_ERROR', 'boom') })
        renderPanel()
        await pickSession('Past chat')

        await waitFor(() => expect(showError).toHaveBeenCalledWith("Couldn't load the conversation."))
        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('History')
    })

    test('대화 중에 제공자를 바꾸면 새 대화를 시작한다', async () => {
        stubPanelHub({ sessions: [createSession()] })
        renderPanel()
        await pickSession('Past chat')
        await screen.findByText('s1 answer')
        await chooseProvider('codex', 'anthropic')

        expect(await screen.findByText('Ask anything about your mail')).toBeDefined()
        expect((await findProviderField()).value).toBe('anthropic')
        expect(screen.queryByText('s1 answer')).toBeNull()
    })

    test('열어 둔 대화를 지우면 새 대화로 돌아간다', async () => {
        const calls = stubPanelHub({ sessions: [createSession()] })
        renderPanel()
        await pickSession('Past chat')
        await screen.findByText('s1 answer')
        await openHistory()
        fireEvent.pointerDown(await screen.findByRole('button', { name: 'More actions' }), { button: 0 })
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
        fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))

        expect(await screen.findByText('Ask anything about your mail')).toBeDefined()
        expect(readDeleted(calls)).toEqual([`${SESSION_PATH}/s1`])
    })
})

describe('제공자와 모델', () => {
    test('쓸 수 있는 제공자가 없으면 연결을 안내한다', async () => {
        stubPanelHub({ readProviders: () => createDataResponse([createProvider('anthropic', 'Anthropic', { status: 'reauth_required' })]) })
        renderPanel()

        expect(await screen.findByText('No AI provider connected')).toBeDefined()
        expect(screen.queryByRole('textbox')).toBeNull()
    })

    test('제공자를 읽지 못하면 오류를 보이고 다시 읽는다', async () => {
        const answers = [createErrorResponse(500, 'INTERNAL_ERROR', 'boom')]
        stubPanelHub({ readProviders: () => answers.shift() ?? createDataResponse(createConnections()) })
        renderPanel()

        expect(await screen.findByText("Couldn't load AI providers")).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
        expect(await findSuggestion()).toBeDefined()
    })

    test('모델을 읽지 못해도 제공자는 바꿀 수 있다', async () => {
        stubPanelHub({
            readModels: (provider) =>
                provider === 'codex' ? createErrorResponse(500, 'INTERNAL_ERROR', 'boom') : createDataResponse(MODELS.anthropic),
        })
        renderPanel()

        expect(await screen.findByText("Couldn't load models")).toBeDefined()
        await chooseProvider('codex', 'anthropic')
        expect(await findSuggestion()).toBeDefined()
    })

    test('첫 제공자에 모델이 없어도 다른 제공자로 바꿀 수 있다', async () => {
        stubPanelHub({ readModels: (provider) => createDataResponse(provider === 'codex' ? [] : MODELS.anthropic) })
        renderPanel()

        expect(await screen.findByText('No models available')).toBeDefined()
        await chooseProvider('codex', 'anthropic')
        expect(await findSuggestion()).toBeDefined()
    })

    test('모델이 없으면 다시 받아 오게 한다', async () => {
        const calls = stubPanelHub({ readModels: () => createDataResponse([]) })
        renderPanel()

        expect(await screen.findByText('No models available')).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: 'Refresh models' }))
        await waitFor(() => expect(calls.some(({ method, path }) => method === 'POST' && path === '/api/ai/codex/models/refresh')).toBe(true))
    })
})

describe('읽는 범위', () => {
    test('메일을 고르지 않으면 번역한 폴더 이름을 보인다', async () => {
        stubPanelHub({ folders: [createMailboxFolder({ id: 2, name: 'INBOX', type: 'inbox' })] })
        renderPanel({ messageId: undefined })

        expect(await screen.findByText('Folder: Inbox')).toBeDefined()
    })

    test('직접 만든 폴더는 원래 이름을 보인다', async () => {
        stubPanelHub({ folders: [createMailboxFolder({ id: 2, name: 'Projects', type: 'custom' })] })
        renderPanel({ messageId: undefined, folderName: 'Projects' })

        expect(await screen.findByText('Folder: Projects')).toBeDefined()
    })

    test('별표 보기에서는 폴더를 읽지 않는다', async () => {
        const calls = stubPanelHub()
        renderPanel({ messageId: undefined, isStarredView: true })

        expect(await screen.findByText('No context')).toBeDefined()
        expect(calls.some(({ path }) => path.startsWith('/api/mail/messages'))).toBe(false)
    })

    test('닫혀 있으면 메일을 읽지 않는다', async () => {
        const calls = stubPanelHub()
        renderPanel({ open: false })

        await waitFor(() => expect(getInput()).toBeDefined())
        expect(calls.some(({ path }) => path.startsWith('/api/mail/messages'))).toBe(false)
    })
})

test('닫기 버튼은 패널을 닫는다', () => {
    stubPanelHub()
    const { onClose } = renderPanel()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
})
