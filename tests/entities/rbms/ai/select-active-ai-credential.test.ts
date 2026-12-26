import { expect, test } from 'bun:test'
import type { AiCredential, AiProvider } from '@entities/rbms/ai/ai.schema'
import { selectActiveAiCredential } from '@entities/rbms/ai/select-active-ai-credential'

const createCredential = (provider: AiProvider, createdAt: number): AiCredential => ({
    provider,
    key_hint: 'wxyz',
    model: null,
    created_at: createdAt,
    last_validated_at: null,
    last_error_kind: null,
})

const CREDENTIALS = [createCredential('openai', 2), createCredential('ollama', 1)]

test.each([
    ['openai', 'openai'],
    ['anthropic', 'ollama'],
    [null, 'ollama'],
] as const)('기본 공급자가 %p 면 %p 의 키를 쓴다', (defaultProvider, expected) => {
    expect(selectActiveAiCredential(CREDENTIALS, defaultProvider)?.provider).toBe(expected)
})

test('등록한 키가 없으면 없다', () => {
    expect(selectActiveAiCredential([], 'openai')).toBeNull()
})
