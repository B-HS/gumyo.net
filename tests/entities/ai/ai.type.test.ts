import { describe, expect, test } from 'bun:test'
import { aiModelSchema, aiProviderSchema } from '@entities/ai/ai.type'

const provider = {
    id: 1,
    provider: 'anthropic',
    authType: 'api_key',
    status: 'active',
    statusDetail: null,
    displayName: 'Anthropic',
    lastUsedAt: '2026-12-24T01:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
}

describe('aiProviderSchema', () => {
    test('계약 외 필드는 무시한다', () => {
        expect(aiProviderSchema.parse({ ...provider, extra: true })).toEqual(aiProviderSchema.parse(provider))
    })

    test('갱신 시각이 없으면 null 로 읽는다', () => {
        expect(aiProviderSchema.parse(provider)).toMatchObject({ lastRefreshedAt: null, modelsFetchedAt: null, updatedAt: null })
    })

    test.each(['active', 'reauth_required', 'disabled'])('상태 %s 를 받는다', (status) => {
        expect(aiProviderSchema.safeParse({ ...provider, status }).success).toBe(true)
    })

    test('계약에 없는 제공자나 상태를 거절한다', () => {
        expect(aiProviderSchema.safeParse({ ...provider, provider: 'openai' }).success).toBe(false)
        expect(aiProviderSchema.safeParse({ ...provider, status: 'connected' }).success).toBe(false)
    })
})

test('모델은 modelId 가 있어야 한다', () => {
    expect(aiModelSchema.parse({ modelId: 'llama3', displayName: 'Llama 3', contextWindow: 8192 })).toEqual({
        modelId: 'llama3',
        displayName: 'Llama 3',
    })
    expect(aiModelSchema.safeParse({ displayName: '이름만' }).success).toBe(false)
})
