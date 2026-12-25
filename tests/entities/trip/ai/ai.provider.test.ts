import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'

const env = { AI_PROVIDER_MOCK: false }
void mock.module('@shared/trip/server/env', () => ({ getEnv: () => env }))

const { generateProviderText, listProviderModels } = await import('@entities/trip/ai/ai.provider')

const SECRET = 'sk-secret-key-1234'
const sendRequest = spyOn(globalThis, 'fetch')
const logError = spyOn(console, 'error').mockImplementation(() => {})

const generate = (model = 'some-model') => generateProviderText({ provider: 'openai', apiKey: SECRET, model, prompt: 'hello', reasoningEffort: null })

beforeEach(() => {
    env.AI_PROVIDER_MOCK = false
    sendRequest.mockReset()
    logError.mockClear()
})

afterAll(() => {
    sendRequest.mockRestore()
    logError.mockRestore()
})

describe('제공자의 오류', () => {
    test.each([
        [401, 'AI_KEY_REJECTED'],
        [404, 'AI_MODEL_NOT_FOUND'],
        [503, 'AI_PROVIDER_UNAVAILABLE'],
    ])('%i 은 %s 로 바꾸고 다시 부르지 않는다', async (status, code) => {
        sendRequest.mockResolvedValue(Response.json({ error: { message: `Incorrect API key: ${SECRET}` } }, { status }))

        await expect(generate()).rejects.toMatchObject({ code, message: expect.stringMatching(/^error\./) })
        expect(sendRequest).toHaveBeenCalledTimes(1)
        expect(JSON.stringify(logError.mock.calls)).not.toContain(SECRET)
    })

    test('시간 초과를 따로 나눈다', async () => {
        sendRequest.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))

        await expect(generate()).rejects.toMatchObject({ code: 'AI_PROVIDER_TIMEOUT' })
    })

    test.each([
        [401, 'AI_KEY_REJECTED'],
        [404, 'AI_PROVIDER_UNAVAILABLE'],
    ])('모델 목록의 %i 은 %s 다', async (status, code) => {
        sendRequest.mockResolvedValue(new Response(SECRET, { status }))

        await expect(listProviderModels('ollama', SECRET)).rejects.toMatchObject({ code })
    })

    test('모양이 다른 모델 목록은 장애로 본다', async () => {
        sendRequest.mockResolvedValue(Response.json({ error: 'nope' }))

        await expect(listProviderModels('openai', SECRET)).rejects.toMatchObject({ code: 'AI_PROVIDER_UNAVAILABLE' })
    })
})

test('Anthropic 의 모델을 끝까지 읽고 제공자가 알려 준 추론 강도를 쓴다', async () => {
    const on = { supported: true }
    const off = { supported: false }
    sendRequest
        .mockResolvedValueOnce(
            Response.json({
                data: [
                    {
                        id: 'claude-haiku-4-5',
                        display_name: 'Haiku',
                        capabilities: { effort: { supported: false, low: off, medium: off, high: off } },
                    },
                ],
                has_more: true,
                last_id: 'claude-haiku-4-5',
            }),
        )
        .mockResolvedValueOnce(
            Response.json({
                data: [{ id: 'claude-opus-5-5', display_name: 'Opus', capabilities: { effort: { supported: true, low: on, medium: on, high: on } } }],
                has_more: false,
                last_id: 'claude-opus-5-5',
            }),
        )

    expect(await listProviderModels('anthropic', SECRET)).toEqual([
        { id: 'claude-haiku-4-5', displayName: 'Haiku', provider: 'anthropic', reasoningEfforts: [] },
        { id: 'claude-opus-5-5', displayName: 'Opus', provider: 'anthropic', reasoningEfforts: ['low', 'medium', 'high'] },
    ])
    expect(String(sendRequest.mock.calls[1]?.[0])).toContain('after_id=claude-haiku-4-5')
})

test('가짜 제공자는 밖으로 요청하지 않는다', async () => {
    env.AI_PROVIDER_MOCK = true

    expect((await generate('mock-model')).text).toContain('hello')
    await expect(generate('mock-failure')).rejects.toMatchObject({ code: 'AI_PROVIDER_UNAVAILABLE' })
    expect(sendRequest).not.toHaveBeenCalled()
})
