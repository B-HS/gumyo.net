import { expect, test } from 'bun:test'
import { z } from 'zod'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { parseJsonInput } = await import('@shared/iidx-rank/server/parse-json-input')

const schema = z.object({ title: z.string() })

const parse = (body: string, contentType = 'application/json', maxBytes?: number) =>
    parseJsonInput(new Request('https://iidx.hyns.dev/api', { method: 'POST', body, headers: { 'Content-Type': contentType } }), schema, maxBytes)

test('맞는 입력을 돌려준다', async () => {
    expect(await parse('{"title":"冥"}', 'Application/JSON; charset=utf-8')).toEqual({ input: { title: '冥' } })
})

test.each([
    ['JSON 이 아닌 형식', () => parse('{"title":"a"}', 'text/plain'), 415, 'UNSUPPORTED_MEDIA_TYPE'],
    ['기본 상한 초과', () => parse(JSON.stringify({ title: 'a'.repeat(4096) })), 413, 'PAYLOAD_TOO_LARGE'],
    ['넘긴 상한 초과', () => parse('{"title":"abc"}', undefined, 8), 413, 'PAYLOAD_TOO_LARGE'],
    ['깨진 JSON', () => parse('{"title":'), 400, 'MALFORMED_JSON'],
    ['빈 본문', () => parse(''), 400, 'MALFORMED_JSON'],
    ['틀린 값', () => parse('{"title":1}'), 400, 'INVALID_INPUT'],
])('%s', async (_name, run, status, code) => {
    const { response } = await run()

    expect(response?.status).toBe(status)
    expect(await response?.json()).toMatchObject({ success: false, error: { code } })
})
