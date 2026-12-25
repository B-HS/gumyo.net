import { afterEach, beforeEach, describe, expect, jest, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import type { ImportInput, ImportResult } from '@entities/iidx-rank/eamusement/eamusement.dto'
import { IMPORT_CHANNEL_HEADER, IMPORT_HANDOFF_CHANNEL, IMPORT_HANDOFF_WAIT_MS } from '@shared/iidx-rank/constants/eamusement'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const viewer = mock((initialUserId: string | null) => ({ isAligned: true, viewerId: initialUserId }))
const originalFetch = globalThis.fetch
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

mockNextIntl(ko)
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
mock.module('@entities/iidx-rank/auth/use-viewer-identity', () => ({ useViewerIdentity: viewer }))
const { showSuccess } = setUpFakeToast()

const { EamusementHandoff } = await import('@widgets/iidx-rank/eamusement-handoff/eamusement-handoff')

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const INPUT: ImportInput = {
    version: 2,
    kind: 'iidx-rank-import',
    generatedAt: '2026-10-07T10:05:00.000Z',
    gameVersion: 34,
    style: 0,
    player: null,
    notesRadar: null,
    charts: [],
}
const RESULT: ImportResult = {
    importId: 1,
    channel: 'extension',
    importedAt: '2026-10-07T10:05:03.000Z',
    receivedCount: 7,
    matchedCount: 5,
    changedCount: 0,
    changes: [],
    unmatched: [],
}

let posted: ReturnType<typeof spyOn<Window, 'postMessage'>>

const createScreen = (initialUserId: string | null) => <EamusementHandoff initialUserId={initialUserId} />
const renderScreen = (initialUserId: string | null = VIEWER_ID) =>
    render(createScreen(initialUserId), { wrapper: createQueryWrapper(new QueryClient()) })
const receive = (message: Record<string, unknown>, from: Partial<Pick<MessageEventInit, 'origin' | 'source'>> = {}) =>
    act(async () => {
        window.dispatchEvent(
            new MessageEvent('message', {
                data: { channel: IMPORT_HANDOFF_CHANNEL, ...message },
                origin: window.location.origin,
                source: window,
                ...from,
            }),
        )
    })
const receivePayload = (payload: unknown = INPUT, handoffId = 'first') => receive({ type: 'payload', handoffId, payload })
const readPosted = () => posted.mock.calls.map(([message]) => message)
const readOutcomes = () => readPosted().filter((message) => message.type === 'result')
const passWaitTime = () => act(async () => jest.advanceTimersByTime(IMPORT_HANDOFF_WAIT_MS))

beforeEach(() => {
    posted = spyOn(window, 'postMessage').mockImplementation(() => undefined)
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
    request.mockImplementation(async () => createDataResponse(RESULT))
})

afterEach(() => {
    jest.useRealTimers()
    posted.mockRestore()
    request.mockReset()
    globalThis.fetch = originalFetch
})

describe('익스텐션을 기다린다', () => {
    beforeEach(() => void jest.useFakeTimers())

    test('3초 동안 답이 없으면 설치를 안내한다', async () => {
        renderScreen()
        expect(readPosted()).toEqual([{ channel: IMPORT_HANDOFF_CHANNEL, type: 'ready' }])
        expect(screen.getByRole('status').textContent).toContain(ko.import.waitingTitle)

        await passWaitTime()

        expect(screen.getByText(ko.import.missingTitle)).toBeDefined()
        expect(screen.getByRole('link').textContent).toContain(ko.extension.storeInstall)
    })

    test('hello 를 받으면 다시 ready 를 보내고 3초를 새로 센다', async () => {
        renderScreen()
        await passWaitTime()
        await receive({ type: 'hello' })

        expect(readPosted().map(({ type }) => type)).toEqual(['ready', 'ready'])
        expect(screen.getByText(ko.import.waitingTitle)).toBeDefined()

        await passWaitTime()
        expect(screen.getByText(ko.import.guideTitle)).toBeDefined()
    })

    test('none 이면 넘겨받은 기록이 없다고 알린다', async () => {
        renderScreen()
        await receive({ type: 'none' })

        expect(screen.getByText(ko.import.guideTitle)).toBeDefined()
        expect(screen.queryByText(ko.import.missingTitle)).toBeNull()
    })
})

test('다른 창과 다른 출처의 메시지는 무시한다', async () => {
    renderScreen()
    await receive({ type: 'payload', handoffId: 'first', payload: INPUT }, { origin: 'https://example.com' })
    await receive({ type: 'payload', handoffId: 'first', payload: INPUT }, { source: null })

    expect(screen.getByText(ko.import.waitingTitle)).toBeDefined()
    expect(request).not.toHaveBeenCalled()
})

test('한 번만 보내고 성공 알림 없이 결과를 보인다', async () => {
    renderScreen()
    await receivePayload()
    await receivePayload()

    expect(await screen.findByRole('heading', { name: ko.import.resultTitle })).toBeDefined()
    expect(request).toHaveBeenCalledTimes(1)
    const headers = new Headers(request.mock.calls[0]?.[1]?.headers)
    expect(headers.get(VIEWER_ID_HEADER)).toBe(VIEWER_ID)
    expect(headers.get(IMPORT_CHANNEL_HEADER)).toBe('extension')
    expect(readOutcomes()).toEqual([
        { channel: IMPORT_HANDOFF_CHANNEL, type: 'result', handoffId: 'first', outcome: { status: 'success', result: RESULT } },
    ])
    expect(showSuccess).not.toHaveBeenCalled()
})

test.each([
    ['형식이 다른 본문', { version: 1 }, 'INVALID_PAYLOAD', ko.import.errorInvalidPayload],
    ['DP 기록', { ...INPUT, style: 1 }, 'UNSUPPORTED_STYLE', ko.import.errorDp],
])('%s 은 보내지 않고 이유를 알린다', async (_name, payload, code, message) => {
    renderScreen()
    await receivePayload(payload)

    expect(screen.getByRole('alert').textContent).toContain(message)
    expect(readOutcomes().map(({ outcome }) => outcome)).toEqual([{ status: 'failed', code }])
    expect(request).not.toHaveBeenCalled()
})

test('비로그인이면 보내지 않고, 로그인하면 이어서 한 번 보낸다', async () => {
    const { rerender } = renderScreen(null)
    await receivePayload()

    expect(screen.getByText(ko.import.signInTitle)).toBeDefined()
    expect(request).not.toHaveBeenCalled()

    rerender(createScreen(VIEWER_ID))

    expect(await screen.findByRole('heading', { name: ko.import.resultTitle })).toBeDefined()
    expect(request).toHaveBeenCalledTimes(1)
    expect(new Headers(request.mock.calls[0]?.[1]?.headers).get(VIEWER_ID_HEADER)).toBe(VIEWER_ID)
})

test('계정이 바뀌어 거절되면 익스텐션에는 AUTH_REQUIRED 로 알리고, 다시 시도하면 결과를 보인다', async () => {
    request.mockImplementationOnce(async () => createErrorResponse(409, 'VIEWER_CHANGED', '계정이 바뀌었습니다.'))
    renderScreen()
    await receivePayload()

    expect((await screen.findByRole('alert')).textContent).toContain(ko.auth.viewerChanged)
    fireEvent.click(screen.getByRole('button', { name: ko.common.retry }))

    expect(await screen.findByRole('heading', { name: ko.import.resultTitle })).toBeDefined()
    await waitFor(() =>
        expect(readOutcomes().map(({ outcome }) => outcome)).toEqual([
            { status: 'failed', code: 'AUTH_REQUIRED' },
            { status: 'success', result: RESULT },
        ]),
    )
})
