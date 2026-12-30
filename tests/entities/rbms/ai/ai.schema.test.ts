import { expect, test } from 'bun:test'
import { getAiDataNeed, readAiFailure } from '@entities/rbms/ai/ai.schema'
import { ApiError } from '@shared/api/api-error'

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
