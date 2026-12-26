import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { notifyManager, QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { AiConversation, AiJob, AiJobInput, AiModel } from '@entities/trip/ai/ai.type'
import type { TripDetail } from '@entities/trip/trip/trip.type'
import { type ActionResult, createActionFailure } from '@shared/api/action-result'
import { createSuccessBody } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import type { AiProvider } from '@shared/trip/constants/ai'
import messages from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createHubTrip } from '@tests/support/trip/hub-trip'

const TRIP_ID = 'trip-1'
const CONVERSATION_ID = 'conversation-1'
const TEXT = messages.ai

const createAction = () => mock<(...input: unknown[]) => Promise<ActionResult<unknown>>>()
const createAiJobAction = mock<(input: AiJobInput) => Promise<ActionResult<unknown>>>()
const actions = {
    applyAiProposalAction: createAction(),
    createAiJobAction,
    decideAiProposalAction: createAction(),
    deleteAiKeyAction: createAction(),
    retryAiJobAction: createAction(),
    saveAiKeyAction: createAction(),
}
const fetchTripAiModels = mock<(provider: AiProvider) => Promise<AiModel[]>>()
const fetchTripAiConversation = mock<(conversationId: string) => Promise<AiConversation>>()
const fetchTripDetail = mock<(tripId: string) => Promise<TripDetail | null>>()

mock.module('@entities/trip/ai/ai.action', () => actions)
mock.module('@entities/trip/ai/ai.api', () => ({ fetchTripAiModels, fetchTripAiConversation }))
mock.module('@entities/trip/trip/trip.query', () => ({
    useTripDetail: (tripId: string) => useQuery({ queryKey: TRIP_QUERY_KEY.TRIP.DETAIL(tripId), queryFn: () => fetchTripDetail(tripId) }),
}))
mock.module('@shared/i18n/navigation', () => ({ Link: 'a' }))
mockNextIntl(messages)

const { showError } = setUpFakeToast()
const { useQuery } = await import('@tanstack/react-query')
const { AI_CHOICE_STORAGE_KEY, AiAssistant } = await import('@widgets/trip/ai-assistant/ai-assistant')

notifyManager.setScheduler(queueMicrotask)

const createModel = (id: string, reasoningEfforts: AiModel['reasoningEfforts'] = []): AiModel => ({
    id,
    displayName: id,
    provider: 'openai',
    reasoningEfforts,
})
const createJob = (job: Partial<AiJob> = {}): AiJob => ({
    id: 'job-1',
    userMessageId: 'message-1',
    kind: 'question',
    status: 'done',
    errorCode: null,
    proposalId: null,
    createdAt: '2026-12-25T00:00:00.000Z',
    ...job,
})
const createConversation = (job: Partial<AiJob> = {}, rest: Partial<AiConversation> = {}): AiConversation => ({
    id: CONVERSATION_ID,
    tripId: TRIP_ID,
    messages: [{ id: 'message-1', role: 'user', content: '첫 질문', jobId: null, createdAt: '2026-12-25T00:00:00.000Z' }],
    jobs: [createJob(job)],
    proposals: [],
    ...rest,
})
const PROPOSAL_CONVERSATION = createConversation(
    { kind: 'proposal', proposalId: 'proposal-1' },
    {
        messages: [{ id: 'message-2', role: 'assistant', content: '{"changes":[]}', jobId: 'job-1', createdAt: '2026-12-25T00:00:01.000Z' }],
        proposals: [
            {
                id: 'proposal-1',
                jobId: 'job-1',
                tripId: TRIP_ID,
                status: 'approved',
                changes: [{ operation: 'add', dayIndex: 0, timeLabel: '18:00', title: '라멘집', kindId: 'kind-1' }],
            },
        ],
    },
)

const renderAssistant = (configuredProviders: readonly AiProvider[] = ['openai', 'anthropic']) =>
    render(<AiAssistant tripId={TRIP_ID} canEdit configuredProviders={configuredProviders} />, {
        wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
    })
const getPrompt = () => screen.getByLabelText<HTMLTextAreaElement>(TEXT.prompt)
const getSelect = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name })
const waitForModel = (model: string) => waitFor(() => expect(getSelect(TEXT.model).value).toBe(model))
const send = (text: string, name = TEXT.ask) => {
    fireEvent.change(getPrompt(), { target: { value: text } })
    fireEvent.click(screen.getByRole('button', { name }))
}

beforeEach(() => {
    window.localStorage.clear()
    Object.values(actions).forEach((action) => action.mockReset())
    createAiJobAction.mockResolvedValue(createSuccessBody({ jobId: 'job-1', conversationId: CONVERSATION_ID, messageId: 'message-1' }))
    fetchTripAiModels.mockReset()
    fetchTripAiModels.mockResolvedValue([createModel('plain'), createModel('thinker', ['low', 'high'])])
    fetchTripAiConversation.mockReset()
    fetchTripAiConversation.mockResolvedValue(createConversation())
    fetchTripDetail.mockReset()
    fetchTripDetail.mockResolvedValue(null)
})

describe('AiAssistant', () => {
    test('저장한 키가 없으면 설정으로 가는 링크만 보인다', () => {
        renderAssistant([])

        expect(screen.getByText(messages.error.aiKeyRequired)).toBeDefined()
        expect(screen.getByText(TEXT.openSettings).getAttribute('href')).toBe('/settings/ai')
        expect(screen.queryByRole('textbox')).toBeNull()
        expect(fetchTripAiModels).not.toHaveBeenCalled()
    })

    test('두 번째 질문은 같은 대화에 이어진다', async () => {
        renderAssistant()
        await waitForModel('plain')
        expect(fetchTripAiConversation).not.toHaveBeenCalled()

        send('첫 질문')
        await screen.findByText('첫 질문', { selector: '[data-slot=ai-chat-message]' })
        await waitFor(() => expect(getPrompt().value).toBe(''))
        send('이어서', TEXT.propose)
        await waitFor(() => expect(createAiJobAction).toHaveBeenCalledTimes(2))

        const [first, second] = createAiJobAction.mock.calls.map(([input]) => input)
        expect(first).toMatchObject({ tripId: TRIP_ID, provider: 'openai', model: 'plain', reasoningEffort: null, kind: 'question' })
        expect(first?.conversationId).toBeUndefined()
        expect(second).toMatchObject({ conversationId: CONVERSATION_ID, prompt: '이어서', kind: 'proposal' })
    })

    test('등록하지 못하면 쓴 글이 남고 번역한 오류를 알린다', async () => {
        createAiJobAction.mockResolvedValue(createActionFailure(new ApiError('NOT_FOUND', 'error.aiModelNotFound')))
        renderAssistant()
        await waitForModel('plain')

        send('첫 질문')
        await waitFor(() => expect(showError).toHaveBeenCalledWith(messages.error.aiModelNotFound))
        expect(getPrompt().value).toBe('첫 질문')
    })

    test('고른 모델을 기억하고, 지원하지 않는 모델로 바꾸면 추론 강도를 지운다', async () => {
        const { unmount } = renderAssistant()
        await waitForModel('plain')
        expect(getSelect(TEXT.reasoning).disabled).toBe(true)

        fireEvent.change(getSelect(TEXT.model), { target: { value: 'thinker' } })
        fireEvent.change(getSelect(TEXT.reasoning), { target: { value: 'high' } })
        expect(getSelect(TEXT.reasoning).value).toBe('high')
        fireEvent.change(getSelect(TEXT.model), { target: { value: 'plain' } })
        fireEvent.change(getSelect(TEXT.model), { target: { value: 'thinker' } })
        expect(getSelect(TEXT.reasoning).value).toBe('none')

        unmount()
        renderAssistant()
        await waitForModel('thinker')
    })

    test('기억한 제공자의 키가 없으면 키가 있는 제공자를 쓴다', async () => {
        window.localStorage.setItem(AI_CHOICE_STORAGE_KEY, JSON.stringify({ provider: 'ollama', model: 'gone' }))
        renderAssistant(['anthropic'])

        await waitForModel('plain')
        expect(getSelect(TEXT.provider).value).toBe('anthropic')
        expect(fetchTripAiModels.mock.calls).toEqual([['anthropic']])
    })

    test('모델을 불러오지 못하면 보낼 수 없고 다시 시도할 수 있다', async () => {
        fetchTripAiModels.mockRejectedValueOnce(new ApiError('AI_KEY_REJECTED', 'error.aiKeyRejected'))
        renderAssistant()

        expect(await screen.findByText(TEXT.modelsFailed)).toBeDefined()
        send('첫 질문')
        expect(createAiJobAction).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('button', { name: messages.common.actions.retry }))
        await waitForModel('plain')
        expect(screen.queryByText(TEXT.modelsFailed)).toBeNull()
    })

    test('기다리는 동안에는 다시 보내기가 없고 다음 질문을 보낼 수 있다', async () => {
        fetchTripAiConversation.mockResolvedValue(createConversation({ status: 'running' }))
        renderAssistant()
        await waitForModel('plain')

        send('첫 질문')
        expect(await screen.findByText(TEXT.running)).toBeDefined()
        expect(screen.queryByRole('button', { name: TEXT.resend })).toBeNull()
        fireEvent.change(getPrompt(), { target: { value: '다음' } })
        expect(screen.getByRole<HTMLButtonElement>('button', { name: TEXT.ask }).disabled).toBe(false)
    })

    test('실패로 끝난 작업만 다시 보낸다', async () => {
        fetchTripAiConversation.mockResolvedValueOnce(createConversation({ status: 'failed', errorCode: 'AI_PROVIDER_UNAVAILABLE' }))
        actions.retryAiJobAction.mockResolvedValue(createSuccessBody({ jobId: 'job-1' }))
        renderAssistant()
        await waitForModel('plain')

        send('첫 질문')
        expect(await screen.findByText(messages.error.aiProviderUnavailable)).toBeDefined()
        fireEvent.click(screen.getByRole('button', { name: TEXT.resend }))
        await waitFor(() => expect(screen.queryByText(messages.error.aiProviderUnavailable)).toBeNull())
        expect(actions.retryAiJobAction).toHaveBeenCalledWith('job-1')
        expect(createAiJobAction).toHaveBeenCalledTimes(1)
    })

    test('제안은 JSON 대신 안내로 보이고, 적용하면 여행을 다시 받는다', async () => {
        fetchTripAiConversation.mockResolvedValue(PROPOSAL_CONVERSATION)
        actions.applyAiProposalAction.mockResolvedValue(createSuccessBody({ status: 'applied', tripId: TRIP_ID }))
        renderAssistant()
        await waitForModel('plain')

        send('라멘집 추가', TEXT.propose)
        expect(await screen.findByText(TEXT.proposalMessage)).toBeDefined()
        expect(screen.queryByText(/"changes"/)).toBeNull()
        const requestCount = fetchTripDetail.mock.calls.length

        fireEvent.click(screen.getByRole('button', { name: TEXT.apply }))
        await waitFor(() => expect(fetchTripDetail.mock.calls.length).toBe(requestCount + 1))
        expect(actions.applyAiProposalAction).toHaveBeenCalledWith('proposal-1', true)
    })

    test('비공개 여행이면 적용할 때 알린다', async () => {
        fetchTripDetail.mockResolvedValue(createHubTrip({ id: TRIP_ID, isPublic: false }))
        fetchTripAiConversation.mockResolvedValue(PROPOSAL_CONVERSATION)
        actions.applyAiProposalAction.mockResolvedValue(createSuccessBody({ status: 'applied', tripId: TRIP_ID }))
        renderAssistant()
        await waitForModel('plain')

        send('라멘집 추가', TEXT.propose)
        fireEvent.click(await screen.findByRole('button', { name: TEXT.apply }))
        await waitFor(() => expect(actions.applyAiProposalAction).toHaveBeenCalledWith('proposal-1', false))
    })
})
