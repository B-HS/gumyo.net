import { expect, mock, test } from 'bun:test'
import { aiJobInputSchema } from '@entities/trip/ai/ai.validate'
import { tripAiConversation, tripAiJob, tripAiMessage } from '@shared/trip/server/db/schema/ai'
import { createFakeTripDb } from '@tests/support/trip/fake-trip-db'

const TRIP_ID = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1a'
const CONVERSATION_ID = '7d5ab8c0-38ab-4f0a-9f6c-4a7a0b0f7f1b'

const db = createFakeTripDb()
void mock.module('@shared/trip/server/db/client', () => ({ getDb: db.getDb }))
void mock.module('@entities/trip/trip/trip.access', () => ({ assertTripAccess: async () => 'viewer', getTripDetailForUser: async () => null }))
void mock.module('@entities/trip/ai/ai-key.repository', () => ({ listAiModels: async () => [{ id: 'new-model', reasoningEfforts: ['low'] }] }))

const { createTripAiJob, getUsageMonthStart } = await import('@entities/trip/ai/ai-conversation.repository')

const createInput = (values: Record<string, unknown> = {}) =>
    aiJobInputSchema.parse({ tripId: TRIP_ID, conversationId: CONVERSATION_ID, provider: 'openai', model: 'new-model', prompt: '질문', ...values })

const storeConversation = (userId: string) => {
    db.store(tripAiConversation, [{ id: CONVERSATION_ID, userId, tripId: TRIP_ID, provider: 'ollama', model: 'old-model' }])
    db.store(tripAiMessage, [])
}

test('월 사용량은 한국 시각으로 1일 0시부터 센다', () => {
    expect(getUsageMonthStart(new Date('2026-01-31T14:59:59Z')).toISOString()).toBe('2025-12-31T15:00:00.000Z')
    expect(getUsageMonthStart(new Date('2026-01-31T15:00:00Z')).toISOString()).toBe('2026-01-31T15:00:00.000Z')
})

test('대화를 이어 쓰면 새로 고른 모델을 저장하고 밀리초까지 든 시각을 적는다', async () => {
    storeConversation('user')
    await createTripAiJob('user', createInput({ reasoningEffort: 'low' }))

    expect(db.read(tripAiConversation)).toMatchObject([{ provider: 'openai', model: 'new-model', reasoningEffort: 'low' }])
    expect(db.read(tripAiMessage)).toMatchObject([{ content: '질문', model: 'new-model', createdAt: expect.any(Date) }])
    expect(db.read(tripAiJob)).toMatchObject([{ createdAt: expect.any(Date) }])
})

test('남의 대화에는 질문을 쓰지 못한다', async () => {
    storeConversation('other')

    await expect(createTripAiJob('user', createInput())).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'error.aiConversationNotFound' })
    expect(db.read(tripAiMessage)).toEqual([])
})

test.each([{ model: 'unknown' }, { reasoningEffort: 'high' }])('쓸 수 없는 모델이나 추론 강도는 등록하지 않는다: %p', async (values) => {
    storeConversation('user')

    await expect(createTripAiJob('user', createInput(values))).rejects.toThrow(/^error\.ai(ModelNotFound|ReasoningUnsupported)$/)
    expect(db.read(tripAiMessage)).toEqual([])
})
