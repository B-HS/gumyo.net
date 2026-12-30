import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { notifyManager } from '@tanstack/react-query'
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { type FC, useState } from 'react'
import { renderWithCalendar } from '@tests/support/calendar/render-with-calendar'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const replace = mock<(href: string) => void>()
mock.module('next/navigation', () => ({ useRouter: () => ({ replace, refresh: mock() }), usePathname: () => '/calendar' }))

const { AiChatWidget } = await import('@widgets/calendar/ai-chat/ai-chat-widget')

notifyManager.setScheduler(queueMicrotask)

const WIDE_PX = 1440
const NARROW_PX = 1024
const INITIAL_WIDTH_PX = window.innerWidth
const STREAM_PATH = '/api/ai/completions/stream'
const PROVIDER = {
    id: 1,
    provider: 'ollama',
    authType: 'none',
    status: 'active',
    statusDetail: null,
    displayName: 'Ollama',
    lastUsedAt: null,
    createdAt: '2026-12-25T00:00:00.000Z',
}
const MODELS = [
    { modelId: 'large', displayName: 'Large' },
    { modelId: 'small', displayName: 'Small' },
]
const originalHubUrl = process.env.NEXT_PUBLIC_HUB_API_URL

const resizeTo = (width: number) => {
    Object.assign(window, { innerWidth: width })
    window.dispatchEvent(new Event('resize'))
}

beforeEach(() => {
    window.localStorage.clear()
    process.env.NEXT_PUBLIC_HUB_API_URL = 'https://hub.test'
    replace.mockClear()
    resizeTo(WIDE_PX)
})

afterEach(() => {
    mock.restore()
    resizeTo(INITIAL_WIDTH_PX)
    if (originalHubUrl === undefined) delete process.env.NEXT_PUBLIC_HUB_API_URL
    else process.env.NEXT_PUBLIC_HUB_API_URL = originalHubUrl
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

const answerCalendar = (path: string) => {
    if (path === '/api/ai/providers') return createDataResponse([PROVIDER])
    if (path.endsWith('/models')) return createDataResponse(MODELS)
    if (path.startsWith('/api/calendar/events/search')) {
        return Response.json({ success: true, data: [], pagination: { page: 1, limit: 500, total: 0, totalPages: 0 } })
    }
    return createDataResponse([])
}

const renderWidget = async (respond: (call: HubCall) => Response | undefined) => {
    const calls = stubHub((call) => respond(call) ?? answerCalendar(call.path))
    let changeOpen: ((isOpen: boolean) => void) | undefined
    const Harness: FC = () => {
        const [isOpen, setIsOpen] = useState(true)
        changeOpen = setIsOpen
        return <AiChatWidget isOpen={isOpen} onClose={() => setIsOpen(false)} />
    }
    renderWithCalendar(<Harness />)
    await screen.findByRole('option', { name: 'Small' })
    return {
        open: () => act(() => changeOpen?.(true)),
        readQuestions: () => calls.filter(({ path }) => path === STREAM_PATH).map(({ body }) => body),
        getSignal: () => calls.find(({ path }) => path === STREAM_PATH)?.init.signal,
    }
}

const getQuestionBox = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: '질문' })
const ask = async (text: string) => {
    fireEvent.change(getQuestionBox(), { target: { value: text } })
    await act(async () => fireEvent.keyDown(getQuestionBox(), { key: 'Enter' }))
}

test('답을 받는 중에 닫거나 폭이 바뀌어도 대화, 쓰던 질문, 고른 모델, 너비가 남고 답을 계속 받는다', async () => {
    const { response, write } = createStream()
    const { open, readQuestions } = await renderWidget(({ path }) => (path === STREAM_PATH ? response : undefined))
    fireEvent.change(screen.getByRole('combobox', { name: '모델' }), { target: { value: 'small' } })
    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowLeft' })
    await ask('내일 일정은?')
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    await write('delta', { text: '회의가 ' })
    fireEvent.change(getQuestionBox(), { target: { value: '다음 질문' } })

    fireEvent.click(screen.getByRole('button', { name: '닫기' }))
    expect(screen.queryByText('내일 일정은?')).toBeNull()
    await write('delta', { text: '있습니다' })
    await write('done', {})

    act(() => resizeTo(NARROW_PX))
    open()
    expect(screen.getByRole('dialog', { name: 'AI 어시스턴트' }).textContent).toContain('회의가 있습니다')

    act(() => resizeTo(WIDE_PX))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('complementary', { name: 'AI 어시스턴트' }).textContent).toContain('회의가 있습니다')
    expect(getQuestionBox().value).toBe('다음 질문')
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: '모델' }).value).toBe('small')
    expect(screen.getByRole('separator').getAttribute('aria-valuenow')).toBe('416')
    expect(readQuestions()).toEqual([expect.objectContaining({ provider: 'ollama', modelId: 'small', featureKey: 'calendar' })])
})

test('화면을 새로 열어도 마지막에 고른 모델이 남는다', async () => {
    const readModel = () => screen.getByRole<HTMLSelectElement>('combobox', { name: '모델' }).value
    await renderWidget(() => undefined)
    expect(readModel()).toBe('large')
    fireEvent.change(screen.getByRole('combobox', { name: '모델' }), { target: { value: 'small' } })
    cleanup()

    await renderWidget(() => undefined)
    expect(readModel()).toBe('small')
})

test('일정을 읽지 못하면 묻지 않고 알리며, 다시 보내면 같은 질문을 한 번만 보낸다', async () => {
    let isBroken = true
    const { response, write } = createStream()
    const { readQuestions } = await renderWidget(({ path }) => {
        if (path === STREAM_PATH) return response
        return isBroken && path.startsWith('/api/calendar/') ? createErrorResponse(500, 'INTERNAL_ERROR', 'failed') : undefined
    })
    await ask('내일 일정은?')
    expect(await screen.findByText('일정을 불러오지 못해 답할 수 없습니다.')).toBeTruthy()
    expect(readQuestions()).toEqual([])

    isBroken = false
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 보내기' })))
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    expect(screen.queryByText('일정을 불러오지 못해 답할 수 없습니다.')).toBeNull()
    expect(screen.getByText('생각하는 중')).toBeTruthy()
    await write('delta', { text: '없습니다' })
    await write('done', {})

    expect(screen.getAllByText('내일 일정은?')).toHaveLength(1)
    expect(readQuestions()).toEqual([
        expect.objectContaining({ messages: [expect.anything(), expect.anything(), { role: 'user', content: '내일 일정은?' }] }),
    ])
})

test('답이 중간에 실패하면 다시 보낼 때 받다 만 답을 빼고 보낸다', async () => {
    const first = createStream()
    const second = createStream()
    const responses = [first.response, second.response]
    const { readQuestions } = await renderWidget(({ path }) => (path === STREAM_PATH ? responses.shift() : undefined))
    await ask('내일 일정은?')
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    await first.write('delta', { text: '받다 만 답' })
    await first.write('error', { code: 'AI_UPSTREAM', message: '제공자가 답하지 않습니다.' })
    expect(await screen.findByText('AI 응답에 실패했습니다.')).toBeTruthy()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 보내기' })))
    await waitFor(() => expect(readQuestions()).toHaveLength(2))
    expect(screen.queryByText('받다 만 답')).toBeNull()
    expect(readQuestions()[1]).toEqual(readQuestions()[0])
})

test('멈추면 실패로 알리지 않고 연결을 끊는다', async () => {
    const { response } = createStream()
    const { readQuestions, getSignal } = await renderWidget(({ path }) => (path === STREAM_PATH ? response : undefined))
    await ask('내일 일정은?')
    await waitFor(() => expect(readQuestions()).toHaveLength(1))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '중지' })))

    expect(getSignal()?.aborted).toBe(true)
    expect(screen.getByRole('button', { name: '보내기' })).toBeTruthy()
    expect(screen.queryByText('AI 응답에 실패했습니다.')).toBeNull()
})

test('일정을 읽는 동안 달력을 떠나면 질문을 보내지 않는다', async () => {
    const groups = Promise.withResolvers<Response>()
    const calls = stubHub(({ path }) => (path === '/api/calendar/groups' ? groups.promise : answerCalendar(path)))
    const { unmount } = renderWithCalendar(<AiChatWidget isOpen onClose={mock()} />)
    await screen.findByRole('option', { name: 'Small' })
    await ask('내일 일정은?')
    unmount()
    await act(async () => groups.resolve(createDataResponse([])))

    expect(calls.some(({ path }) => path === '/api/calendar/groups')).toBe(true)
    expect(calls.some(({ path }) => path === STREAM_PATH)).toBe(false)
})

test('로그인이 풀리면 로그인 화면으로 옮기고 AI 자격 증명 오류의 401 에서는 옮기지 않는다', async () => {
    let code = 'AI_REAUTH_REQUIRED'
    await renderWidget(({ path }) => (path === STREAM_PATH ? createErrorResponse(401, code, 'refused') : undefined))
    await ask('내일 일정은?')
    expect(await screen.findByText('AI 응답에 실패했습니다.')).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()

    code = 'UNAUTHORIZED'
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 보내기' })))
    await waitFor(() => expect(replace.mock.calls).toEqual([['/login?next=%2Fcalendar']]))
})
