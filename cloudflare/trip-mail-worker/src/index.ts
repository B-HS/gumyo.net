import { EmailMessage } from 'cloudflare:email'

type Env = {
    SEND_EMAIL: { send: (message: EmailMessage) => Promise<unknown> }
    SEND_SECRET?: string
    EMAIL_FROM: string
}

type EmailPayload = Record<(typeof PAYLOAD_FIELDS)[number], string>

const PAYLOAD_FIELDS = ['from', 'to', 'subject', 'text', 'html'] as const
const EMAIL_PATTERN = /^[^\s@\p{Cc}<>,;:"()[\]\\]+@[^\s@\p{Cc}<>,;:"()[\]\\]+\.[^\s@\p{Cc}<>,;:"()[\]\\]+$/u
const CONTROL_CHARACTER_PATTERN = /\p{Cc}/u
const HEADER_WORD_MAX_BYTES = 45
const BODY_LINE_PATTERN = /.{1,76}/g

const encoder = new TextEncoder()

const toBase64 = (value: string) => btoa(Array.from(encoder.encode(value), (byte) => String.fromCharCode(byte)).join(''))

const splitHeaderWords = (value: string) =>
    Array.from(value).reduce<string[]>((words, character) => {
        const current = words.at(-1) ?? ''
        const joined = current + character
        if (words.length > 0 && encoder.encode(joined).length <= HEADER_WORD_MAX_BYTES) return [...words.slice(0, -1), joined]
        return [...words, character]
    }, [])

const encodeHeader = (value: string) =>
    splitHeaderWords(value)
        .map((word) => `=?UTF-8?B?${toBase64(word)}?=`)
        .join('\r\n ')

const encodeBody = (value: string) => (toBase64(value).match(BODY_LINE_PATTERN) ?? []).join('\r\n')

const toMimePart = (contentType: string, body: string) => [
    `Content-Type: ${contentType}; charset=UTF-8`,
    'Content-Transfer-Encoding: base64',
    '',
    encodeBody(body),
]

const toMime = ({ from, to, subject, text, html }: EmailPayload) => {
    const boundary = `trip-${crypto.randomUUID()}`

    return [
        `From: ${from}`,
        `To: ${to}`,
        `Subject: ${encodeHeader(subject)}`,
        `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
        `Message-ID: <${crypto.randomUUID()}@${from.split('@')[1]}>`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        ...toMimePart('text/plain', text),
        `--${boundary}`,
        ...toMimePart('text/html', html),
        `--${boundary}--`,
        '',
    ].join('\r\n')
}

const digest = async (value: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))

const isSameSecret = async (received: string, expected: string) => {
    const [receivedDigest, expectedDigest] = await Promise.all([digest(received), digest(expected)])
    return receivedDigest.reduce((difference, byte, index) => difference | (byte ^ expectedDigest[index]), 0) === 0
}

const isAuthorized = async (request: Request, secret: string | undefined) => {
    if (!secret) return false
    return isSameSecret(request.headers.get('authorization') ?? '', `Bearer ${secret}`)
}

const isEmailPayload = (value: unknown): value is EmailPayload => {
    if (typeof value !== 'object' || value === null) return false
    const fields = new Map<string, unknown>(Object.entries(value))
    return PAYLOAD_FIELDS.every((name) => {
        const field = fields.get(name)
        return typeof field === 'string' && field !== ''
    })
}

const isAllowedPayload = ({ from, to, subject }: EmailPayload, allowedFrom: string) =>
    from === allowedFrom && EMAIL_PATTERN.test(from) && EMAIL_PATTERN.test(to) && !CONTROL_CHARACTER_PATTERN.test(subject)

const getErrorCode = (error: unknown) => {
    if (error instanceof Error && 'code' in error && typeof error.code === 'string') return error.code
    return 'UNKNOWN'
}

const worker = {
    async fetch(request: Request, env: Env) {
        if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { allow: 'POST' } })
        if (!(await isAuthorized(request, env.SEND_SECRET))) return new Response('Unauthorized', { status: 401 })

        let payload: unknown
        try {
            payload = await request.json()
        } catch {
            return new Response('Invalid JSON', { status: 400 })
        }
        if (!isEmailPayload(payload) || !isAllowedPayload(payload, env.EMAIL_FROM)) return new Response('Invalid email payload', { status: 400 })

        try {
            await env.SEND_EMAIL.send(new EmailMessage(payload.from, payload.to, toMime(payload)))
        } catch (error) {
            console.error('EMAIL_SEND_FAILED', getErrorCode(error))
            return new Response('Email delivery failed', { status: 502 })
        }
        return Response.json({ sent: true })
    },
}

export default worker
