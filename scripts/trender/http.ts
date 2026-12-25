import { BlockList, isIP } from 'node:net'
import type { z } from 'zod'

const TIMEOUT_MS = 20_000
const MAX_BODY_BYTES = 10 * 1024 * 1024
const RETRY_DELAY_MS = 2_000
const MAX_REDIRECTS = 10
const CHARSET_SCAN_BYTES = 2048
const DEFAULT_CHARSET = 'utf-8'
const STATUS_TOO_MANY_REQUESTS = 429
const STATUS_SERVER_ERROR = 500

const CHARSET_ALIAS = new Map([['cp932', 'shift_jis']])
const HEADER_CHARSET = /charset=["']?([\w-]+)/i
const DOCUMENT_CHARSET = /<(?:meta|\?xml)\b[^>]+(?:charset|encoding)=["']?([\w-]+)/i

const REDIRECT_STATUSES = [301, 302, 303, 307, 308]
const WEB_PROTOCOLS = ['http:', 'https:']
const INTERNAL_HOST = /^(?:localhost|[^.]+|.+\.(?:localhost|local|internal))\.?$/
const IPV6_BRACKETS = /^\[|\]$/g

const REQUEST_HEADERS = {
    'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.9,*/*;q=0.8',
    'accept-language': 'en-US,en;q=0.9,ko;q=0.8,ja;q=0.7',
    'upgrade-insecure-requests': '1',
    'sec-fetch-dest': 'document',
    'sec-fetch-mode': 'navigate',
    'sec-fetch-site': 'none',
}

const INTERNAL_SUBNETS = [
    ['0.0.0.0', 8, 'ipv4'],
    ['10.0.0.0', 8, 'ipv4'],
    ['100.64.0.0', 10, 'ipv4'],
    ['127.0.0.0', 8, 'ipv4'],
    ['169.254.0.0', 16, 'ipv4'],
    ['172.16.0.0', 12, 'ipv4'],
    ['192.168.0.0', 16, 'ipv4'],
    ['224.0.0.0', 3, 'ipv4'],
    ['::', 96, 'ipv6'],
    ['64:ff9b::', 96, 'ipv6'],
    ['fc00::', 7, 'ipv6'],
    ['fe80::', 10, 'ipv6'],
    ['ff00::', 8, 'ipv6'],
] as const

const internalAddresses = new BlockList()
for (const [network, prefix, family] of INTERNAL_SUBNETS) internalAddresses.addSubnet(network, prefix, family)

const isInternalHost = (hostname: string) => {
    const host = hostname.replace(IPV6_BRACKETS, '')
    const version = isIP(host)
    return version === 0 ? INTERNAL_HOST.test(host) : internalAddresses.check(host, version === 6 ? 'ipv6' : 'ipv4')
}

const assertPublicUrl = ({ protocol, hostname }: URL) => {
    if (!WEB_PROTOCOLS.includes(protocol)) throw new Error(`http 와 https 만 읽는다: ${protocol}`)
    if (isInternalHost(hostname)) throw new Error('내부 주소는 읽지 않는다')
}

const fetchFollowing = async (startUrl: string, signal: AbortSignal) => {
    let url = new URL(startUrl)

    for (let count = 0; count <= MAX_REDIRECTS; count += 1) {
        assertPublicUrl(url)
        const response = await fetch(url, { headers: REQUEST_HEADERS, redirect: 'manual', signal })
        const location = REDIRECT_STATUSES.includes(response.status) ? response.headers.get('location') : null
        if (location === null) return response

        await response.body?.cancel()
        url = new URL(location, url)
    }

    throw new Error(`이동이 ${MAX_REDIRECTS}번을 넘는다`)
}

const readBytes = async (response: Response) => {
    const chunks: Uint8Array[] = []
    const reader = response.body?.getReader()
    let size = 0

    for (let part = await reader?.read(); part?.value; part = await reader?.read()) {
        size += part.value.byteLength
        if (size > MAX_BODY_BYTES) {
            await reader?.cancel()
            throw new Error(`응답이 ${MAX_BODY_BYTES}바이트를 넘는다`)
        }
        chunks.push(part.value)
    }

    return Buffer.concat(chunks)
}

const createDecoder = (charset: string) => {
    try {
        return new TextDecoder(CHARSET_ALIAS.get(charset) ?? charset)
    } catch {
        return new TextDecoder(DEFAULT_CHARSET)
    }
}

const decodeBody = (body: Buffer, contentType: string) => {
    const head = body.subarray(0, CHARSET_SCAN_BYTES).toString('latin1')
    const charset = HEADER_CHARSET.exec(contentType)?.[1] ?? DOCUMENT_CHARSET.exec(head)?.[1] ?? DEFAULT_CHARSET
    return createDecoder(charset.toLowerCase()).decode(body)
}

/** A 429, a 5xx or a timeout that came back on the second try too. The same page may answer later. */
export class TemporaryFetchError extends Error {
    constructor(cause: unknown) {
        super(cause instanceof Error ? cause.message : String(cause), { cause })
        this.name = 'TemporaryFetchError'
    }
}

const isTimeout = (error: unknown) => error instanceof Error && error.name === 'TimeoutError'

const isRetryable = (status: number) => status === STATUS_TOO_MANY_REQUESTS || status >= STATUS_SERVER_ERROR

const readOnce = async (url: string) => {
    try {
        const response = await fetchFollowing(url, AbortSignal.timeout(TIMEOUT_MS))
        if (response.ok) return { text: decodeBody(await readBytes(response), response.headers.get('content-type') ?? '') }

        await response.body?.cancel()
        return { error: new Error(`응답 ${response.status}: ${url}`), canRetry: isRetryable(response.status) }
    } catch (error) {
        return { error, canRetry: isTimeout(error) }
    }
}

/** Reads a public page as text. A 429, a 5xx and a timeout are tried once more, and any other failure throws at once. */
export const fetchText = async (url: string) => {
    const first = await readOnce(url)
    if (first.text !== undefined) return first.text
    if (!first.canRetry) throw first.error

    await Bun.sleep(RETRY_DELAY_MS)
    const second = await readOnce(url)
    if (second.text === undefined) throw second.canRetry ? new TemporaryFetchError(second.error) : second.error
    return second.text
}

/** Reads a public JSON response and checks its shape. */
export const fetchJson = async <Schema extends z.ZodType>(url: string, schema: Schema) => schema.parse(JSON.parse(await fetchText(url)))
