import { describe, expect, mock, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { readJsonBody } = await import('@shared/server/read-json-body')

const MAX_BYTES = 64

const encode = (text: string) => new TextEncoder().encode(text)

const createRequest = (body: BodyInit | null, headers: Record<string, string> = {}) =>
    new Request('https://trip.test/api', { method: 'POST', body, headers })

const createStreamRequest = (chunks: readonly Uint8Array[], options: { headers?: Record<string, string>; cancel?: () => Promise<void> } = {}) => {
    const queue = [...chunks]
    const pull = mock((controller: ReadableStreamDefaultController<Uint8Array>) => {
        const chunk = queue.shift()
        if (chunk === undefined) controller.close()
        else controller.enqueue(chunk)
    })
    const stream = new ReadableStream<Uint8Array>({ pull, cancel: options.cancel }, { highWaterMark: 0 })

    return { pull, request: createRequest(stream, options.headers) }
}

describe('본문 읽기', () => {
    test('여러 조각으로 온 본문을 합친다', async () => {
        const { request } = createStreamRequest(['{"title":"', 'Kyoto"}'].map(encode))

        expect(request.headers.get('content-length')).toBeNull()
        expect(await readJsonBody(request, MAX_BYTES)).toEqual({ title: 'Kyoto' })
    })

    test('한글이 조각 사이에서 잘려도 깨지지 않는다', async () => {
        const bytes = encode('{"title":"교토"}')
        const { request } = createStreamRequest([...bytes].map((byte) => Uint8Array.of(byte)))

        expect(await readJsonBody(request, MAX_BYTES)).toEqual({ title: '교토' })
    })

    test.each([
        ['빈 본문', ''],
        ['본문 없음', null],
        ['JSON 이 아닌 글자', '{"title":'],
        ['잘못된 UTF-8', new Uint8Array([0x22, 0xff, 0x22])],
    ])('%s 은 MALFORMED_JSON 400 이다', async (_name, body) => {
        await expect(readJsonBody(createRequest(body), MAX_BYTES)).rejects.toMatchObject({ code: 'MALFORMED_JSON', status: 400 })
    })

    test('읽다가 끊긴 본문은 MALFORMED_JSON 이다', async () => {
        const stream = new ReadableStream<Uint8Array>({ pull: (controller) => controller.error(new TypeError('aborted')) })

        await expect(readJsonBody(createRequest(stream), MAX_BYTES)).rejects.toMatchObject({ code: 'MALFORMED_JSON' })
    })
})

describe('크기 상한', () => {
    const atLimit = JSON.stringify('x'.repeat(MAX_BYTES - 2))
    const overLimit = JSON.stringify('x'.repeat(MAX_BYTES - 1))

    test('상한과 크기가 같은 본문은 통과한다', async () => {
        expect(encode(atLimit)).toHaveLength(MAX_BYTES)
        expect(await readJsonBody(createRequest(atLimit), MAX_BYTES)).toBe('x'.repeat(MAX_BYTES - 2))
    })

    test('글자 수가 아니라 바이트로 센다', async () => {
        const body = JSON.stringify('가'.repeat(MAX_BYTES / 2))

        expect(body.length).toBeLessThan(MAX_BYTES)
        await expect(readJsonBody(createRequest(body), MAX_BYTES)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' })
    })

    test('적힌 크기가 상한을 넘으면 읽지 않고 거절한다', async () => {
        const { pull, request } = createStreamRequest([encode('1')], { headers: { 'content-length': String(MAX_BYTES + 1) } })

        await expect(readJsonBody(request, MAX_BYTES)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE', status: 413 })
        expect(pull).not.toHaveBeenCalled()
    })

    test.each([undefined, 'abc', '1'])('적힌 크기가 %p 여도 실제로 읽은 크기로 거절한다', async (contentLength) => {
        const { request } = createStreamRequest([encode(overLimit)], {
            headers: contentLength === undefined ? {} : { 'content-length': contentLength },
        })

        await expect(readJsonBody(request, MAX_BYTES)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE', status: 413 })
    })

    test('상한을 넘으면 나머지를 읽지 않고 멈춘다', async () => {
        const cancel = mock(async () => {})
        const { pull, request } = createStreamRequest([encode(overLimit), encode('rest'), encode('rest')], { cancel })

        await expect(readJsonBody(request, MAX_BYTES)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' })
        expect(cancel).toHaveBeenCalledTimes(1)
        expect(pull).toHaveBeenCalledTimes(1)
    })

    test('읽기 취소가 실패해도 413 이다', async () => {
        const { request } = createStreamRequest([encode(overLimit)], { cancel: () => Promise.reject(new TypeError('cancel failed')) })

        await expect(readJsonBody(request, MAX_BYTES)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE', status: 413 })
    })
})
