import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { createSignedHeaders, createWebhook } from '@scripts/trender/webhook'

const HUB_URL = 'https://hub.example.test'
const SECRET = 'test-secret'
const SENT_AT = 1_798_156_800_000
const EMPTY_BODY = '{"providerId":"openai","items":[]}'
const EXPECTED_HEADERS = {
    'X-Trender-Timestamp': '1798156800000',
    'X-Trender-Content-SHA256': '80bc87190a1a600d3c1cd0d909e2a074162cfcd901d6881a4fee9deb003a1887',
    'X-Trender-Signature': '323c986e56c91ca8dd43d71d1426a178b109ff63d342dc8c466a4d7cf23edb40',
}
const INGESTED = { inserted: 0, skipped: 0, rejected: [] }

const webhook = createWebhook({ hubUrl: HUB_URL, secret: SECRET })

const answerWith = (data: unknown) => () => Response.json({ success: true, data })
const failWith = (status: number, code: string) => () => Response.json({ success: false, error: { code, message: HUB_URL } }, { status })
const disconnect = () => {
    throw new Error(`연결 실패: ${HUB_URL}`)
}

const stubHub = (...responses: (() => Response)[]) => {
    const queue = [...responses]
    const requests: { url: string; init?: RequestInit }[] = []
    const reply = async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
        requests.push({ url: String(input), init })
        const next = queue.shift()
        if (!next) throw new Error('준비하지 않은 요청이다')
        return next()
    }
    spyOn(globalThis, 'fetch').mockImplementation(Object.assign(reply, { preconnect: fetch.preconnect }))
    return requests
}

beforeEach(() => {
    spyOn(Bun, 'sleep').mockResolvedValue(undefined)
    spyOn(Date, 'now').mockReturnValue(SENT_AT)
})

afterEach(() => mock.restore())

test('스펙의 확인용 값과 서명이 같다', () => {
    expect(createSignedHeaders(EMPTY_BODY, SECRET, SENT_AT)).toEqual(EXPECTED_HEADERS)
})

test('보낸 본문에 서명하고 다른 주소로 이동하지 않는다', async () => {
    const requests = stubHub(answerWith(INGESTED))
    expect(await webhook.sendItems('openai', [])).toEqual(INGESTED)
    expect(requests[0]?.url).toBe(`${HUB_URL}/api/trender/ingest`)
    expect(requests[0]?.init).toMatchObject({ method: 'POST', body: EMPTY_BODY, redirect: 'error', headers: EXPECTED_HEADERS })
})

test('주소는 200개씩 묻고 답을 잇는다', async () => {
    const requests = stubHub(answerWith({ missing: ['a'] }), answerWith({ missing: ['b'] }))
    expect(await webhook.findMissingUrls(Array.from({ length: 201 }, (_, index) => `https://example.com/${index}`))).toEqual(['a', 'b'])
    expect(requests.map(({ init }) => JSON.parse(String(init?.body)).urls.length)).toEqual([200, 1])

    const unused = stubHub()
    expect(await webhook.findMissingUrls([])).toEqual([])
    expect(unused).toHaveLength(0)
})

test.each([
    ['5xx', failWith(500, 'INTERNAL_ERROR')],
    ['끊긴 연결', disconnect],
])('%s 는 새 시각으로 서명해 한 번 더 보낸다', async (_, fail) => {
    spyOn(Date, 'now')
        .mockReturnValueOnce(SENT_AT)
        .mockReturnValueOnce(SENT_AT + 1)
    const requests = stubHub(fail, answerWith(INGESTED))
    expect(await webhook.sendItems('openai', [])).toEqual(INGESTED)
    expect(requests.map(({ init }) => new Headers(init?.headers).get('X-Trender-Timestamp'))).toEqual([String(SENT_AT), String(SENT_AT + 1)])

    const failed = stubHub(fail, fail)
    await expect(webhook.sendItems('openai', [])).rejects.toThrow('hub')
    expect(failed).toHaveLength(2)
})

test.each([
    [401, 'TRENDER_SIGNATURE_INVALID', true, 1],
    [503, 'SERVICE_NOT_CONFIGURED', true, 2],
    [404, 'TRENDER_PROVIDER_NOT_FOUND', false, 1],
])('%i %s 를 코드로 알리고 hub 주소는 적지 않는다', async (status, code, isSetupFailure, count) => {
    const requests = stubHub(failWith(status, code), failWith(status, code))
    const error = await webhook.sendItems('openai', []).catch((reason: unknown) => reason)
    expect(error).toMatchObject({ message: `hub 응답 ${status} ${code}`, isSetupFailure })
    expect(requests).toHaveLength(count)
})

test('약속과 다른 응답은 실패다', async () => {
    stubHub(() => new Response('<html></html>'))
    await expect(webhook.sendItems('openai', [])).rejects.toThrow('모양')
})
