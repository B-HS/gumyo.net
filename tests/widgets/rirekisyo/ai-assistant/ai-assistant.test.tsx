import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createCareerHistoryContent, createJapaneseResumeContent, createResumeSummary } from '@tests/support/create-japanese-resume'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const { showSuccess, showError } = setUpFakeToast()
const { AiAssistant } = await import('@widgets/rirekisyo/ai-assistant/ai-assistant.client')

notifyManager.setScheduler(queueMicrotask)

const STREAM_PATH = '/api/ai/completions/stream'
const PROVIDERS_KEY = ['ai', 'providers']
const MODELS = [
    { modelId: 'large', displayName: 'Large' },
    { modelId: 'small', displayName: 'Small' },
]
const originalHubUrl = process.env.NEXT_PUBLIC_HUB_API_URL

const createProvider = (provider: string, status = 'active') => ({
    id: 1,
    provider,
    authType: 'none',
    status,
    statusDetail: null,
    displayName: provider,
    lastUsedAt: null,
    createdAt: '2026-12-25T00:00:00.000Z',
})

const createStream = () => {
    const encoder = new TextEncoder()
    let controller: ReadableStreamDefaultController<Uint8Array> | undefined
    const readable = new ReadableStream<Uint8Array>({
        start: (streamController) => {
            controller = streamController
        },
    })
    const write = (event: string, data: unknown) =>
        act(async () => controller?.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)))

    return { response: new Response(readable, { headers: { 'Content-Type': 'text/event-stream' } }), write }
}

const createDocumentsResponse = () =>
    Response.json({
        success: true,
        data: [
            { ...createResumeSummary(1, 'resume'), data: { ...createJapaneseResumeContent(), photo: 'data:image/png;base64,SECRET' } },
            { ...createResumeSummary(2, 'cv'), data: createCareerHistoryContent() },
            { ...createResumeSummary(3, 'web'), data: {} },
        ],
        pagination: { page: 1, limit: 20, total: 3, totalPages: 1 },
    })

const answerHub = (path: string) => {
    if (path === '/api/ai/providers') return createDataResponse([createProvider('ollama'), createProvider('codex')])
    if (path.endsWith('/models')) return createDataResponse(MODELS)
    return createDocumentsResponse()
}

const renderAssistant = (respond: (call: HubCall) => Response | undefined = () => undefined) => {
    const calls = stubHub((call) => respond(call) ?? answerHub(call.path))
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const Wrapper = createQueryWrapper(client)
    render(
        <Wrapper>
            <TooltipProvider>
                <AiAssistant />
            </TooltipProvider>
        </Wrapper>,
    )
    return { client, calls, readQuestions: () => calls.filter(({ path }) => path === STREAM_PATH) }
}

const open = async () => fireEvent.click(await screen.findByRole('button', { name: 'AIアシスタントを開く' }))
const getBox = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: '質問' })
const ask = async (text: string) => {
    await screen.findByRole('option', { name: 'Small' })
    fireEvent.change(getBox(), { target: { value: text } })
    await act(async () => fireEvent.keyDown(getBox(), { key: 'Enter' }))
}

beforeEach(() => {
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub.test'
})

afterEach(() => {
    mock.restore()
    if (originalHubUrl === undefined) delete process.env.NEXT_PUBLIC_HUB_API_URL
    else process.env.NEXT_PUBLIC_HUB_API_URL = originalHubUrl
})

test('쓸 수 있는 연결이 없으면 버튼이 없고 문서도 읽지 않는다', async () => {
    const { client, calls } = renderAssistant(({ path }) =>
        path === '/api/ai/providers' ? createDataResponse([createProvider('ollama', 'reauth_required')]) : undefined,
    )
    await waitFor(() => expect(client.isFetching()).toBe(0))

    expect(screen.queryByRole('button', { name: 'AIアシスタントを開く' })).toBeNull()
    expect(calls.map(({ path }) => path)).toEqual(['/api/ai/providers'])
})

test('사진과 웹 이력서를 뺀 문서로 묻고, 닫았다 열어도 대화가 남고, 지우면 처음 안내로 돌아간다', async () => {
    const { response, write } = createStream()
    const { calls, readQuestions } = renderAssistant(({ path }) => (path === STREAM_PATH ? response : undefined))
    expect(calls.some(({ path }) => path.startsWith('/api/resume'))).toBe(false)
    await open()
    await ask('資格は?')
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    const body = JSON.stringify(readQuestions()[0]?.body)
    expect(readQuestions()[0]?.body).toMatchObject({ provider: 'ollama', modelId: 'large', featureKey: 'resume' })
    expect(body).toContain('株式会社サンプル')
    expect(body).toContain('[省略]')
    expect(body).not.toContain('SECRET')
    expect(body).not.toContain('시험 문서 3')

    await write('delta', { text: '**簿記**<script>x</script>![a](https://example.com/x.png)[b](javascript:alert)' })
    fireEvent.click(screen.getByRole('button', { name: '閉じる' }))
    await write('delta', { text: 'です' })
    await write('done', {})
    await open()

    const dialog = screen.getByRole('dialog', { name: 'AIアシスタント' })
    expect(screen.getByText('簿記').tagName).toBe('STRONG')
    expect(dialog.textContent).toContain('です')
    expect(dialog.querySelector('script, img, a[href^="javascript"]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: '会話をクリア' }))
    expect(screen.queryByText('資格は?')).toBeNull()
    expect(screen.getAllByText('作成した履歴書・職務経歴書について質問できます').length).toBeGreaterThan(1)
})

test('실패하면 받은 데까지 남기고 일본어로 알리며, 그 안내를 다음 질문에 넣지 않는다', async () => {
    const first = createStream()
    const second = createStream()
    const responses = [first.response, second.response]
    const { readQuestions } = renderAssistant(({ path }) => (path === STREAM_PATH ? responses.shift() : undefined))
    await open()
    await ask('一つ目')
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    await first.write('delta', { text: '途中' })
    await first.write('error', { code: 'AI_COMPLETION_FAILED', message: '한국어 문구' })

    const message = 'AIリクエストに失敗しました。時間をおいてもう一度お試しください。'
    expect(await screen.findByText(message)).toBeTruthy()
    expect(showError.mock.calls).toEqual([[message]])
    expect(screen.getByText('途中')).toBeTruthy()

    await ask('二つ目')
    await waitFor(() => expect(readQuestions()).toHaveLength(2))
    expect(screen.queryByText(message)).toBeNull()
    expect(readQuestions()[1]?.body).toMatchObject({
        messages: [
            { role: 'system' },
            { role: 'system' },
            { role: 'user', content: '一つ目' },
            { role: 'assistant', content: '途中' },
            { role: 'user', content: '二つ目' },
        ],
    })
})

test('멈추면 연결을 끊고 실패로 알리지 않는다', async () => {
    const { response } = createStream()
    const { readQuestions } = renderAssistant(({ path }) => (path === STREAM_PATH ? response : undefined))
    await open()
    await ask('止める')
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '停止' })))

    expect(readQuestions()[0]?.init.signal?.aborted).toBe(true)
    expect(screen.getByRole('button', { name: '送信' })).toBeTruthy()
    expect(showError).not.toHaveBeenCalled()
})

test('문서를 읽지 못하면 빈 자료로 묻지 않고 알린다', async () => {
    const { readQuestions } = renderAssistant(({ path }) =>
        path.startsWith('/api/resume') ? createErrorResponse(500, 'INTERNAL_ERROR', '서버 오류') : undefined,
    )
    await open()
    await ask('資格は?')

    expect(await screen.findByText('書類を読み込めなかったため、質問を送信できませんでした。')).toBeTruthy()
    expect(readQuestions()).toEqual([])
})

test('모델이 없으면 보낼 수 없고, 목록을 새로 받으면 첫 모델을 고른다', async () => {
    let models: typeof MODELS = []
    renderAssistant(({ path }) => {
        if (!path.includes('/models')) return undefined
        if (path.endsWith('/refresh')) models = MODELS
        return createDataResponse(models)
    })
    await open()
    const refresh = await screen.findByRole('button', { name: 'モデル一覧を更新' })
    fireEvent.change(getBox(), { target: { value: '資格は?' } })
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '送信' }).disabled).toBe(true)

    fireEvent.click(refresh)
    await screen.findByRole('option', { name: 'Large' })
    expect(screen.queryByRole('button', { name: 'モデル一覧を更新' })).toBeNull()
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'モデル' }).value).toBe('large')
    expect(getBox().value).toBe('資格は?')
    await waitFor(() => expect(showSuccess.mock.calls).toEqual([['モデル一覧を更新しました']]))
})

test('열어 둔 동안 연결이 사라지면 대화를 남기고 안내한다', async () => {
    const { client } = renderAssistant()
    await open()
    await screen.findByRole('option', { name: 'Small' })
    act(() => {
        client.setQueryData(PROVIDERS_KEY, [])
    })

    expect(await screen.findByText('利用できるAIの接続がありません。AIの接続設定を確認してください。')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'モデル一覧を更新' })).toBeNull()
})
