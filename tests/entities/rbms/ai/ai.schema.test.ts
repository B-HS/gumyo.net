import { expect, test } from 'bun:test'
import { type AiCredential, getAiDataNeed, readAiFailure, selectActiveAiCredential } from '@entities/rbms/ai/ai.schema'
import { ApiError } from '@shared/api/api-error'

const createCredential = (provider: AiCredential['provider'], createdAt: number): AiCredential => ({
    provider,
    key_hint: 'abcd',
    model: null,
    created_at: createdAt,
    last_validated_at: null,
    last_error_kind: null,
})

test('고른 공급자의 키를 쓰고 없으면 먼저 등록한 키를 쓴다', () => {
    const credentials = [createCredential('ollama', 30), createCredential('openai', 10), createCredential('anthropic', 20)]

    expect(selectActiveAiCredential(credentials, 'anthropic')?.provider).toBe('anthropic')
    expect(selectActiveAiCredential(credentials, null)?.provider).toBe('openai')
    expect(selectActiveAiCredential(credentials.slice(0, 1), 'openai')?.provider).toBe('ollama')
    expect(selectActiveAiCredential([], 'openai')).toBeNull()
    expect(credentials.map(({ provider }) => provider)).toEqual(['ollama', 'openai', 'anthropic'])
})

test('실패에서 기다릴 시간과 설정에서 고칠 수 있는지를 읽는다', () => {
    const fail = (code: string, details?: Record<string, unknown>) => readAiFailure(new ApiError(code, '문장', { status: 429, details }))

    expect(fail('AI_PROVIDER_RATE_LIMITED', { retry_after_seconds: 17 })).toEqual({ retryAfterSeconds: 17, needsSettings: false })
    expect(fail('AI_PROVIDER_RATE_LIMITED', { retry_after_seconds: '17' }).retryAfterSeconds).toBeNull()
    expect(fail('AI_MODEL_UNAVAILABLE').needsSettings).toBe(true)
    expect(fail('VALIDATION_ERROR', { reason: 'model_not_selected' }).needsSettings).toBe(true)
    expect(readAiFailure(new TypeError('network'))).toEqual({ retryAfterSeconds: null, needsSettings: false })
})

test('자료가 모자란 실패는 hub 가 이름을 알리지 않아도 다른 실패와 나눈다', () => {
    const fail = (code: string, details?: Record<string, unknown>) => getAiDataNeed(new ApiError(code, '문장', { status: 422, details }))

    expect(fail('AI_NOT_ENOUGH_DATA', { need: 'recent_plays' })).toBe('recent_plays')
    expect(fail('AI_NOT_ENOUGH_DATA', { reason: 'not_enough_data' })).toBe('unnamed')
    expect(fail('AI_CREDENTIAL_NOT_FOUND')).toBeNull()
    expect(getAiDataNeed(new TypeError('network'))).toBeNull()
})
