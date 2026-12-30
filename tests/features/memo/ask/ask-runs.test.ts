import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { LOCAL_MODEL_KEY } from '@entities/memo/ask/local-model'
import { createAskRuns } from '@features/memo/ask/ask-runs'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

const FOUND = {
    usedVectors: false,
    coverage: 'cut',
    sources: [{ number: 1, pageId: 'diary', pageTitle: '긴 일기', blockId: null, quote: '첫날' }],
}
const ANSWER = {
    ...FOUND,
    id: 'answer',
    role: 'assistant',
    content: '첫날이다 [1].',
    provider: null,
    modelId: 'llama',
    createdAt: '2026-12-30T03:00:00.000Z',
}

afterEach(() => {
    mock.restore()
    window.localStorage.clear()
})

test('이 컴퓨터의 AI 가 답하면 읽은 정도를 답과 함께 남긴다', async () => {
    window.localStorage.setItem(LOCAL_MODEL_KEY, JSON.stringify({ address: 'http://localhost:11434', key: '', modelId: 'llama' }))
    const calls = stubHub(({ path }) => {
        if (path.endsWith('/prompt'))
            return createDataResponse({ ...FOUND, system: '메모로만 답한다', messages: [{ role: 'user', content: '요약해 줘' }] })
        if (path.endsWith('/answers')) return createDataResponse(ANSWER)
        return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: ANSWER.content } }] })}\n\ndata: [DONE]\n\n`)
    })
    const queryClient = new QueryClient()
    const runs = createAskRuns(queryClient)

    await runs.ask({ askId: 'ask', question: '요약해 줘', choice: { provider: 'local', modelId: 'llama' }, scope: null, isNew: false })
    expect(runs.getRun('ask')).toBeNull()
    expect(calls.at(-1)?.body).toEqual({ question: '요약해 줘', content: ANSWER.content, modelId: 'llama', ...FOUND })
    expect(queryClient.getQueryData<readonly unknown[]>(MEMO_QUERY_KEY.ASK_MESSAGES('ask'))?.at(-1)).toMatchObject({ coverage: 'cut' })
})
