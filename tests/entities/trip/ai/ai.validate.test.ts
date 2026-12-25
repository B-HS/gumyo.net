import { describe, expect, test } from 'bun:test'
import { AI_JOB_ERROR_MESSAGE, aiJobErrorCodeSchema, aiJobInputSchema, aiKeyInputSchema } from '@entities/trip/ai/ai.validate'

const tripId = '00000000-0000-4000-8000-000000000001'

describe('AI 입력 검증', () => {
    test('키의 앞뒤 공백을 떼고 길이를 센다', () => {
        expect(aiKeyInputSchema.parse({ provider: 'openai', key: '  sk-test-key-1234  ' })).toEqual({ provider: 'openai', key: 'sk-test-key-1234' })
        expect(aiKeyInputSchema.safeParse({ provider: 'openai', key: '  short  ' }).success).toBe(false)
    })

    test('모르는 제공자와 너무 긴 질문을 거절한다', () => {
        expect(aiKeyInputSchema.safeParse({ provider: 'unknown', key: 'sk-test-key-1234' }).success).toBe(false)
        expect(aiJobInputSchema.safeParse({ tripId, provider: 'openai', model: 'gpt-5', prompt: 'x'.repeat(8001), kind: 'question' }).success).toBe(
            false,
        )
    })

    test('종류를 정하지 않으면 질문이다', () => {
        expect(aiJobInputSchema.parse({ tripId, provider: 'ollama', model: 'llama3.2', prompt: 'hello' })).toMatchObject({ kind: 'question' })
    })
})

test('옛 행에 남은 오류 원문은 일반 코드로 읽는다', () => {
    expect(aiJobErrorCodeSchema.parse('Failed query: insert into trip_ai_message')).toBe('AI_JOB_FAILED')
    for (const code of Object.keys(AI_JOB_ERROR_MESSAGE)) expect<string>(aiJobErrorCodeSchema.parse(code)).toBe(code)
})
