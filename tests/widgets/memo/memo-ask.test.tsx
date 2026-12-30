import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { AskSource } from '@entities/memo/ask/ask.schema'
import { SetLocaleContext } from '@shared/i18n/use-set-locale'
import memoKo from '@shared/memo/messages/ko.json'
import { createAiProvider } from '@tests/support/create-ai-provider'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { type FakeAsk, setUpFakeMemoHub } from '@tests/support/fake-memo-hub'
import { mockMemoNavigation } from '@tests/support/memo-navigation'
import { mockNextIntl } from '@tests/support/next-intl'

const USER = { id: 'user-1', name: '김하늘', email: 'sky@example.com', role: 'admin' }

mock.module('@entities/auth/auth-client', () => ({
    authClient: { signOut: mock(), getSession: async () => ({ data: { user: USER, permissions: {} }, error: null }) },
}))
mockMemoNavigation()
mockNextIntl(memoKo)

const { MemoApp } = await import('@widgets/memo/memo-app/memo-app.client')

const SOURCES: readonly AskSource[] = [
    { number: 1, pageId: 'meeting', pageTitle: '주간 회의록', blockId: 'cost', quote: '서버 비용은 27,500원' },
    { number: 2, pageId: 'server', pageTitle: '홈서버 견적', blockId: null, quote: '메모리 32GB' },
]
const FOUND = { usedVectors: false, sources: SOURCES, pieces: ['한 달에 27,500원', '이에요 [1].'] }
const PAST: FakeAsk = {
    id: 'past',
    title: '배포는 언제 하지?',
    scope: { filter: { match: 'all', conditions: [{ field: 'folder', operator: 'any_of', value: ['work'] }] } },
    createdAt: '2026-12-28T03:00:00.000Z',
    updatedAt: '2026-12-28T03:00:00.000Z',
    messages: [
        {
            id: 'q',
            role: 'user',
            content: '배포는 언제 하지?',
            sources: [],
            provider: null,
            modelId: null,
            createdAt: '2026-12-28T03:00:00.000Z',
        },
        {
            id: 'a',
            role: 'assistant',
            content: '금요일이에요 [1].',
            sources: SOURCES.slice(0, 1),
            provider: 'anthropic',
            modelId: 'a',
            createdAt: '2026-12-28T03:00:01.000Z',
        },
    ],
}

const start = (path: string, options: Partial<Parameters<typeof setUpFakeMemoHub>[0]> = {}) => {
    window.localStorage.clear()
    window.history.replaceState(null, '', path)
    const hub = setUpFakeMemoHub({
        pages: [
            createMemoFolder({ id: 'notes', systemName: 'notes', title: '메모', position: 'a0' }),
            createMemoFolder({ id: 'work', title: '업무', position: 'a1' }),
            createMemoPage({ id: 'meeting', title: '주간 회의록', parentId: 'work', tags: ['회의'] }),
            createMemoPage({ id: 'server', title: '홈서버 견적', parentId: 'work' }),
        ],
        bodies: { meeting: [{ type: 'paragraph', attrs: { id: 'cost' }, content: [{ type: 'text', text: '서버 비용은 27,500원' }] }] },
        providers: [createAiProvider('anthropic')],
        ...options,
    })
    hub.setAnswer(FOUND)
    const Wrapper = createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } }))
    render(
        <Wrapper>
            <SetLocaleContext value={() => undefined}>
                <TooltipProvider>
                    <MemoApp user={USER} renderedAddress={path} defaultCollapsed={false} />
                </TooltipProvider>
            </SetLocaleContext>
        </Wrapper>,
    )
    return hub
}

const press = (element: HTMLElement) => act(async () => fireEvent.click(element))
const findConversation = async () => within(await screen.findByRole('log', { name: '질문하기' }))
const ask = async (text: string) => {
    await waitFor(() => expect(screen.getByRole<HTMLSelectElement>('combobox', { name: '모델' }).value).not.toBe(''))
    fireEvent.change(screen.getByRole('textbox', { name: '질문' }), { target: { value: text } })
    await press(screen.getByRole('button', { name: '보내기' }))
}

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('질문하기', () => {
    test('찾은 메모를 먼저 보이고 답이 끝나면 대화로 남긴다', async () => {
        const hub = start('/app/ask')
        const gate = Promise.withResolvers<void>()
        hub.setAnswer(FOUND, gate.promise)
        await ask('이번 달 서버 비용이 얼마였지?')

        const conversation = await findConversation()
        expect(conversation.getByText('이번 달 서버 비용이 얼마였지?')).toBeTruthy()
        expect(await conversation.findByRole('button', { name: /홈서버 견적/ })).toBeTruthy()
        expect(conversation.getByText('글자로만 찾았습니다')).toBeTruthy()
        expect(screen.getByRole('button', { name: '멈추기' })).toBeTruthy()
        expect(conversation.queryByRole('button', { name: '메모로 저장' })).toBeNull()
        expect(window.location.pathname).toMatch(/^\/app\/ask\/[\w-]{36}$/)

        await act(async () => gate.resolve())
        expect(await conversation.findByRole('button', { name: '메모로 저장' })).toBeTruthy()
        expect(conversation.getByText('글자로만 찾았습니다')).toBeTruthy()
        expect(hub.questions).toEqual([{ content: '이번 달 서버 비용이 얼마였지?', provider: 'anthropic', modelId: 'anthropic-sonnet' }])
        const list = within(await screen.findByRole('region', { name: '지난 질문' }))
        expect(await list.findByRole('link', { name: /이번 달 서버 비용이 얼마였지/ })).toBeTruthy()
    })

    test('지난 대화의 범위를 보이고 바꾼다', async () => {
        const hub = start('/app/ask/past', { asks: [PAST] })
        const range = await screen.findByRole<HTMLSelectElement>('combobox', { name: '범위' })
        await waitFor(() => expect(range.selectedOptions[0]?.textContent).toBe('업무'))
        await within(range).findByRole('option', { name: '#회의' })
        await act(async () => fireEvent.change(range, { target: { value: 'tag:회의' } }))
        await waitFor(() =>
            expect(hub.asks.get('past')?.scope).toEqual({
                filter: { match: 'all', conditions: [{ field: 'tag', operator: 'any_of', value: ['회의'] }] },
            }),
        )
        expect(range.selectedOptions[0]?.textContent).toBe('#회의')
    })

    test('번호를 누르면 그 메모가 열리고, 답을 메모로 저장한다', async () => {
        const hub = start('/app/ask/past', { asks: [PAST] })
        const conversation = await findConversation()
        await press(await conversation.findByRole('button', { name: '메모로 저장' }))
        await waitFor(() => expect(hub.writtenMarkdowns).toHaveLength(1))
        expect(hub.writtenMarkdowns[0]).toMatchObject({
            title: '배포는 언제 하지?',
            markdown: '금요일이에요.\n\n출처: [주간 회의록](/app/p/meeting)',
        })

        await press(conversation.getByRole('link', { name: '1' }))
        expect(window.location.pathname).toBe('/app/p/meeting')
        expect(await screen.findByRole('textbox', { name: '제목' })).toBeTruthy()
    })

    test('메모 옆에서 묻고 답을 그 메모에 넣는다', async () => {
        const hub = start('/app/p/server?in=work')
        const toggle = await screen.findByRole('button', { name: '질문하기' })
        await press(toggle)
        const pane = within(await screen.findByRole('complementary', { name: '질문하기' }))
        await waitFor(() => expect(pane.getByRole('option', { name: '지금 메모' })).toBeTruthy())
        await act(async () => fireEvent.change(pane.getByRole('combobox', { name: '범위' }), { target: { value: 'page:server' } }))
        await ask('메모리는?')
        await press(await pane.findByRole('button', { name: '이 메모에 넣기' }))
        await waitFor(() => expect(hub.writtenMarkdowns).toHaveLength(1))
        expect(hub.writtenMarkdowns[0]?.pageId).toBe('server')
        expect([...hub.asks.values()][0]?.scope).toEqual({ pageIds: ['server'] })
    })

    test('메모 하나를 얼마나 읽었는지 말하고, 지난 답에도 남긴다', async () => {
        const hub = start('/app/ask/past', { asks: [PAST] })
        const conversation = await findConversation()
        expect(await conversation.findByText(/^금요일이에요/)).toBeTruthy()
        expect(conversation.queryByText('글자로만 찾았습니다')).toBeNull()

        const gate = Promise.withResolvers<void>()
        hub.setAnswer({ ...FOUND, coverage: 'cut' }, gate.promise)
        await ask('요약해 줘')
        expect(await conversation.findByText('메모가 길어 일부만 읽었습니다')).toBeTruthy()
        expect(conversation.queryByText('글자로만 찾았습니다')).toBeNull()
        await act(async () => gate.resolve())
        await waitFor(() => expect(conversation.getAllByRole('button', { name: '메모로 저장' })).toHaveLength(2))
        expect(conversation.getByText('메모가 길어 일부만 읽었습니다')).toBeTruthy()

        hub.setAnswer({ ...FOUND, coverage: 'whole' })
        await ask('한 줄로 줄여 줘')
        await waitFor(() => expect(conversation.getAllByRole('button', { name: '메모로 저장' })).toHaveLength(3))
        expect(conversation.getAllByText('메모가 길어 일부만 읽었습니다')).toHaveLength(1)
        expect(conversation.queryByText('글자로만 찾았습니다')).toBeNull()
    })

    test('지난 답이 글자로만 찾은 것이면 다시 열어도 말한다', async () => {
        const messages = PAST.messages.map((message) => (message.role === 'assistant' ? { ...message, usedVectors: false } : message))
        start('/app/ask/past', { asks: [{ ...PAST, messages }] })
        expect(await (await findConversation()).findByText('글자로만 찾았습니다')).toBeTruthy()
    })

    test('실패하면 까닭을 말하고 같은 질문을 다시 묻는다', async () => {
        const hub = start('/app/ask')
        hub.setAnswer({ ...FOUND, failure: 'RATE_LIMIT_EXCEEDED' })
        await ask('언제?')
        const conversation = await findConversation()
        expect(await conversation.findByText('답하지 못했습니다')).toBeTruthy()

        hub.setAnswer(FOUND)
        await press(conversation.getByRole('button', { name: '다시 묻기' }))
        expect(await conversation.findByRole('button', { name: '메모로 저장' })).toBeTruthy()
        expect(conversation.queryByText('답하지 못했습니다')).toBeNull()
        expect(hub.asks.size).toBe(1)
    })

    test('지난 질문의 이름을 바꾸고 지운다', async () => {
        const hub = start('/app/ask/past', { asks: [PAST] })
        const choose = async (name: string) => {
            await act(async () => fireEvent.keyDown(await screen.findByRole('button', { name: /^배포.* 메뉴$/ }), { key: 'Enter' }))
            await press(await screen.findByRole('menuitem', { name }))
        }
        await choose('이름 바꾸기')
        const rename = within(await screen.findByRole('dialog', { name: '이름 바꾸기' }))
        fireEvent.change(rename.getByRole('textbox', { name: '이름' }), { target: { value: '배포일' } })
        await press(rename.getByRole('button', { name: '바꾸기' }))
        expect(await screen.findByRole('link', { name: /^배포일/ })).toBeTruthy()

        await choose('지우기')
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '지우기' }))
        await waitFor(() => expect(hub.asks.size).toBe(0))
        expect(window.location.pathname).toBe('/app/ask')
    })
})

describe('답을 쓰는 AI', () => {
    test('처음에는 AI 를 고르게 하고, 키가 틀리면 창에서 말한다', async () => {
        const hub = start('/app/ask', { providers: [] })
        expect(await screen.findByText('답을 쓸 AI를 고르세요')).toBeTruthy()
        await press(screen.getByRole('button', { name: 'Claude 연결' }))
        const dialog = within(await screen.findByRole('dialog', { name: 'Claude 연결' }))
        fireEvent.change(dialog.getByLabelText('API 키'), { target: { value: 'wrong' } })
        await press(dialog.getByRole('button', { name: '연결' }))
        expect(await dialog.findByText('키가 맞지 않습니다. 다시 확인하세요.')).toBeTruthy()

        fireEvent.change(dialog.getByLabelText('API 키'), { target: { value: 'sk-right' } })
        await press(dialog.getByRole('button', { name: '연결' }))
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
        expect(hub.providers.size).toBe(1)
        expect(await screen.findByRole('textbox', { name: '질문' })).toBeTruthy()
        expect(Object.values(window.localStorage).join()).not.toContain('sk-right')
    })

    test('쉬게 하고 연결을 끊는다', async () => {
        const hub = start('/app/settings/ai')
        const choose = async (name: string) => {
            await act(async () => fireEvent.keyDown(await screen.findByRole('button', { name: 'Claude 메뉴' }), { key: 'Enter' }))
            await press(await screen.findByRole('menuitem', { name }))
        }
        await choose('잠시 쓰지 않기')
        expect(await screen.findByText('쓰지 않음')).toBeTruthy()
        await choose('연결 끊기')
        await press(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '연결 끊기' }))
        await waitFor(() => expect(hub.providers.size).toBe(0))
    })

    test('뜻으로 찾기는 알린 뒤에만 켜고, 얼마나 준비했는지 보인다', async () => {
        const hub = start('/app/settings/ai', { index: { indexer: null, pageCount: 1240, indexedPageCount: 1198, serverSeenAt: null } })
        await press(await screen.findByRole('switch', { name: '뜻으로도 찾기' }))
        const dialog = within(await screen.findByRole('alertdialog', { name: '뜻으로도 찾기' }))
        expect(hub.getIndex().indexer).toBeNull()
        await press(dialog.getByRole('button', { name: '켜기' }))
        await waitFor(() => expect(hub.getIndex().indexer).toBe('server'))
        expect(await screen.findByText('메모 1,240개 가운데 1,198개')).toBeTruthy()
    })
})
