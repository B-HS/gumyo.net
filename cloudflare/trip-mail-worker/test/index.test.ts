import { beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'

class FakeEmailMessage {
    constructor(
        readonly from: string,
        readonly to: string,
        readonly raw: string,
    ) {}
}

mock.module('cloudflare:email', () => ({ EmailMessage: FakeEmailMessage }))

const { default: worker } = await import('../src/index')

const SECRET = 'test-secret'
const FROM = 'noreply@example.com'
const PAYLOAD = {
    from: FROM,
    to: 'traveler@example.org',
    subject: 'Trip 이메일 주소를 인증해 주세요. 긴 제목도 나누어 보냅니다',
    text: '안녕하세요\n\nhttps://example.com/verify?token=abc',
    html: '<p>안녕하세요</p>',
}

const send = mock(async (message: FakeEmailMessage): Promise<unknown> => message)

const callWorker = (body: string, authorization = `Bearer ${SECRET}`) =>
    worker.fetch(new Request('https://mail.example.com', { method: 'POST', headers: { authorization }, body }), {
        SEND_EMAIL: { send },
        SEND_SECRET: SECRET,
        EMAIL_FROM: FROM,
    })

const callWithPayload = (changes: Record<string, unknown> = {}) => callWorker(JSON.stringify({ ...PAYLOAD, ...changes }))

const decode = (value: string) => Buffer.from(value, 'base64').toString('utf8')

const getBoundary = (raw: string) => raw.match(/boundary="([^"]+)"/)?.[1] ?? ''

beforeEach(() => {
    send.mockReset()
    send.mockImplementation(async (message) => message)
})

describe('보내기', () => {
    test('가입한 사람의 주소로 제목과 두 본문을 보낸다', async () => {
        const response = await callWithPayload()
        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({ sent: true })

        const message = send.mock.calls[0][0]
        expect(message).toBeInstanceOf(FakeEmailMessage)
        expect(message.from).toBe(FROM)
        expect(message.to).toBe(PAYLOAD.to)

        const words = Array.from(message.raw.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g))
        expect(words.map(([, word]) => decode(word)).join('')).toBe(PAYLOAD.subject)
        expect(words.every(([word]) => word.length <= 75)).toBe(true)
        expect(message.raw).toMatch(/\r\nMessage-ID: <[^@\s]+@example\.com>\r\n/)

        const parts = message.raw.split(`--${getBoundary(message.raw)}`).slice(1, 3)
        expect(parts.map((part) => decode(part.split('\r\n\r\n')[1]))).toEqual([PAYLOAD.text, PAYLOAD.html])
    })

    test('본문 구분자가 요청마다 다르다', async () => {
        await callWithPayload()
        await callWithPayload()
        const [first, second] = send.mock.calls.map(([message]) => getBoundary(message.raw))
        expect(first).not.toBe('')
        expect(first).not.toBe(second)
    })

    test('보내지 못하면 502 를 돌려주고 주소를 로그에 남기지 않는다', async () => {
        const log = spyOn(console, 'error').mockImplementation(() => undefined)
        send.mockRejectedValue(Object.assign(new Error(`blocked ${PAYLOAD.to}`), { code: 'E_RECIPIENT_NOT_ALLOWED' }))
        const response = await callWithPayload()
        const calls = log.mock.calls
        log.mockRestore()
        expect(response.status).toBe(502)
        expect(calls).toEqual([['EMAIL_SEND_FAILED', 'E_RECIPIENT_NOT_ALLOWED']])
    })

    test('바인딩이 받는 주소를 하나로 막지 않는다', async () => {
        const config = Bun.TOML.parse(await Bun.file(new URL('../wrangler.toml', import.meta.url)).text())
        expect(config).toHaveProperty('send_email', [{ name: 'SEND_EMAIL' }])
    })
})

describe('거절', () => {
    test('POST 가 아니면 405', async () => {
        const response = await worker.fetch(new Request('https://mail.example.com'), {
            SEND_EMAIL: { send },
            SEND_SECRET: SECRET,
            EMAIL_FROM: FROM,
        })
        expect(response.status).toBe(405)
    })

    test.each(['', 'Bearer ', 'Bearer wrong-value', SECRET, `Bearer ${SECRET}x`])('비밀 값이 다르면 401: %p', async (authorization) => {
        expect((await callWorker(JSON.stringify(PAYLOAD), authorization)).status).toBe(401)
        expect(send).not.toHaveBeenCalled()
    })

    test('비밀 값을 설정하지 않으면 401', async () => {
        const request = new Request('https://mail.example.com', {
            method: 'POST',
            headers: { authorization: 'Bearer undefined' },
            body: JSON.stringify(PAYLOAD),
        })
        const response = await worker.fetch(request, { SEND_EMAIL: { send }, EMAIL_FROM: FROM })
        expect(response.status).toBe(401)
        expect(send).not.toHaveBeenCalled()
    })

    test.each(['{', 'null', '[]', '"text"'])('본문이 잘못되면 400: %p', async (body) => {
        expect((await callWorker(body)).status).toBe(400)
        expect(send).not.toHaveBeenCalled()
    })

    test.each([
        { from: 'other@example.com' },
        { to: 'traveler' },
        { to: 'traveler@example.org\r\nBcc: other@example.org' },
        { to: 'traveler@example.org\n' },
        { to: 'Name<traveler@example.org>' },
        { subject: '제목\r\nBcc: other@example.org' },
        { subject: '제목\n' },
        { subject: 1 },
        { text: '' },
        { html: undefined },
    ])('칸이 잘못되면 400: %j', async (changes) => {
        expect((await callWithPayload(changes)).status).toBe(400)
        expect(send).not.toHaveBeenCalled()
    })
})
