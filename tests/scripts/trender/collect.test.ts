import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { runCollector } from '@scripts/trender/collect'
import type { Provider } from '@scripts/trender/provider.type'

const HUB_URL = 'https://hub.example.test'
const SECRET = 'collect-test-secret'
const ENVIRONMENT = { HUB_API_URL: HUB_URL, TRENDER_WEBHOOK_SECRET: SECRET }
const EMPTY_ANSWER = { inserted: 0, skipped: 0, rejected: [] }

const createProvider = (id: string, isBroken = false): Provider => ({
    id,
    name: id,
    lang: 'ko',
    list: async () => {
        if (isBroken) throw new Error('응답 403:\n::error::a|b')
        return [{ url: `https://example.com/${id}`, titleOriginal: id, lang: 'ko', publishedAt: null, summary: null, content: '비밀 본문' }]
    },
})

const createProviders = (count: number, brokenCount: number) =>
    Array.from({ length: count }, (_, index) => createProvider(`p${index}`, index < brokenCount))

const stubHub = (reply: (path: string, body: { urls: string[]; items: unknown[] }) => Response) => {
    const answer = async (input: Parameters<typeof fetch>[0], init?: RequestInit) =>
        reply(new URL(String(input)).pathname, JSON.parse(String(init?.body)))
    return spyOn(globalThis, 'fetch').mockImplementation(Object.assign(answer, { preconnect: fetch.preconnect }))
}

const storeAll = () =>
    stubHub((path, { urls, items }) =>
        Response.json({ success: true, data: path.endsWith('/check') ? { missing: urls } : { ...EMPTY_ANSWER, inserted: items.length } }),
    )

afterEach(() => mock.restore())

test('결과를 순서대로 표로 내고 주소, 비밀, 본문은 적지 않는다', async () => {
    storeAll()
    const result = await runCollector({ args: ['--only='], environment: ENVIRONMENT, providers: createProviders(6, 1) })
    expect(result.exitCode).toBe(0)
    expect(result.report.split('\n').slice(2, 4)).toEqual([
        '| p0 | 0 | 0 | 0 | 0 | 0 | 0 | 응답 403: ::error::a\\|b |',
        '| p1 | 1 | 1 | 1 | 0 | 0 | 0 |  |',
    ])
    expect(result.warnings).toEqual(['p0: 응답 403: ::error::a\\|b'])
    for (const hidden of [HUB_URL, SECRET, '비밀 본문']) expect(JSON.stringify(result)).not.toContain(hidden)
})

test.each([
    [4, 2, 0],
    [4, 3, 1],
    [1, 1, 1],
])('%i개 가운데 %i개가 실패하면 종료 코드가 %i 이다', async (count, brokenCount, exitCode) => {
    storeAll()
    expect(await runCollector({ args: [], environment: ENVIRONMENT, providers: createProviders(count, brokenCount) })).toMatchObject({ exitCode })
})

test('서명이 틀리면 하나만 실패해도 종료 코드 1 이다', async () => {
    stubHub((path, { urls }) => {
        if (!path.endsWith('/check')) return Response.json({ success: true, data: EMPTY_ANSWER })
        if (!urls[0]?.endsWith('p0')) return Response.json({ success: true, data: { missing: [] } })
        return Response.json({ success: false, error: { code: 'TRENDER_SIGNATURE_INVALID' } }, { status: 401 })
    })
    const { exitCode, warnings } = await runCollector({ args: [], environment: ENVIRONMENT, providers: createProviders(4, 0) })
    expect(exitCode).toBe(1)
    expect(warnings).toEqual(['p0: hub 응답 401 TRENDER_SIGNATURE_INVALID'])
})

test('비어 있거나 틀린 설정은 이름을 적고 끝난다', async () => {
    const providers = createProviders(1, 0)
    const empty = await runCollector({ args: [], environment: { HUB_API_URL: '' }, providers })
    expect(empty).toMatchObject({ exitCode: 1, warnings: ['값이 비어 있다: HUB_API_URL, TRENDER_WEBHOOK_SECRET'] })

    const wrong = await runCollector({ args: [], environment: { ...ENVIRONMENT, HUB_API_URL: 'hub.example.test' }, providers })
    expect(wrong.exitCode).toBe(1)
    expect(JSON.stringify(wrong)).not.toContain('hub.example.test')
})

test('--dry-run 은 비밀 없이 돌고 hub 를 부르지 않는다', async () => {
    const hub = storeAll()
    const { report, exitCode } = await runCollector({ args: ['--dry-run'], environment: {}, providers: createProviders(1, 0) })
    expect(exitCode).toBe(0)
    expect(report).toContain('| p0 | 1 | 1 | 0 | 0 | 5 |  |')
    expect(hub).not.toHaveBeenCalled()
})

test('--only 는 하나만 수집하고 없는 id 는 실패다', async () => {
    storeAll()
    const providers = createProviders(3, 0)
    const { report } = await runCollector({ args: ['--only', 'p1'], environment: ENVIRONMENT, providers })
    expect(report.split('\n').slice(2)).toEqual(['| p1 | 1 | 1 | 1 | 0 | 0 | 0 |  |'])
    expect(await runCollector({ args: ['--only', 'none'], environment: ENVIRONMENT, providers })).toMatchObject({ exitCode: 1 })
})
