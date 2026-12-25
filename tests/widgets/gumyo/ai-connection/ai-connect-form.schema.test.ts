import { expect, test } from 'bun:test'
import { type AiConnectFormValues, aiConnectFormSchema, toAiConnectInput } from '@widgets/gumyo/ai-connection/ai-connect-form.schema'

const EMPTY = { method: 'token', apiKey: '', accessToken: '', idToken: '', refreshToken: '', accountId: '' } as const satisfies AiConnectFormValues

const listInvalidNames = (values: Partial<AiConnectFormValues>) =>
    aiConnectFormSchema.safeParse({ ...EMPTY, ...values }).error?.issues.map(({ path }) => path[0]) ?? []

test('고른 방식의 빠진 칸만 알린다', () => {
    expect(listInvalidNames({ method: 'apikey' })).toEqual(['apiKey'])
    expect(listInvalidNames({ method: 'token' })).toEqual(['accessToken'])
    expect(listInvalidNames({ method: 'oauth', accessToken: 'a', refreshToken: ' ' })).toEqual(['idToken', 'refreshToken'])
    expect(listInvalidNames({ method: 'token', accessToken: 'a' })).toEqual([])
})

test('길이는 보이는 칸만 확인한다', () => {
    const accountId = 'a'.repeat(256)
    expect(listInvalidNames({ method: 'token', accessToken: 'a', accountId })).toEqual(['accountId'])
    expect(listInvalidNames({ method: 'oauth', accessToken: 'a', idToken: 'b', refreshToken: 'c', accountId })).toEqual([])
    expect(listInvalidNames({ method: 'apikey', apiKey: 'a'.repeat(513) })).toEqual(['apiKey'])
})

test('고른 방식의 값만 보낸다', () => {
    const values = { method: 'token', apiKey: 'k', accessToken: 'a', idToken: 'b', refreshToken: 'c', accountId: '' } as const
    expect(toAiConnectInput('codex', values)).toEqual({ provider: 'codex', credentials: { accessToken: 'a', accountId: undefined } })
    expect(toAiConnectInput('codex', { ...values, method: 'oauth' })).toEqual({
        provider: 'codex',
        credentials: { accessToken: 'a', idToken: 'b', refreshToken: 'c' },
    })
    expect(toAiConnectInput('ollama', { ...values, method: 'apikey' })).toEqual({ provider: 'ollama', credentials: { apiKey: 'k' } })
})
