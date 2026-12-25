import { createHash, createHmac } from 'node:crypto'
import { z } from 'zod'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import type { IngestItem } from '@scripts/trender/batch'

const INGEST_PATH = '/api/trender/ingest'
const CHECK_PATH = '/api/trender/ingest/check'
const MAX_CHECK_URLS = 200
const TIMEOUT_MS = 30_000
const RETRY_DELAY_MS = 2_000
const STATUS_SERVER_ERROR = 500
const SETUP_ERROR_CODES = ['TRENDER_SIGNATURE_INVALID', 'SERVICE_NOT_CONFIGURED']

const ingestedSchema = createApiDataSchema(
    z.object({ inserted: countSchema, skipped: countSchema, rejected: z.array(z.object({ index: countSchema, field: z.string() })) }),
)
const missingSchema = createApiDataSchema(z.object({ missing: z.array(z.string()) }))
const failureSchema = z.object({ error: z.object({ code: z.string().regex(/^[A-Z_]+$/) }) })

type WebhookConfig = { hubUrl: string; secret: string }

/** A request that the hub did not take. The message never holds the address of the hub. */
export class WebhookError extends Error {
    readonly isSetupFailure: boolean

    constructor(message: string, { isSetupFailure = false }: { isSetupFailure?: boolean } = {}) {
        super(message)
        this.name = 'WebhookError'
        this.isSetupFailure = isSetupFailure
    }
}

/**
 * Creates the headers that prove who sent a request.
 * @param timestamp - when the request is sent, in milliseconds since the epoch
 */
export const createSignedHeaders = (body: string, secret: string, timestamp: number) => {
    const contentHash = createHash('sha256').update(body).digest('hex')
    return {
        'X-Trender-Timestamp': String(timestamp),
        'X-Trender-Content-SHA256': contentHash,
        'X-Trender-Signature': createHmac('sha256', secret).update(`${timestamp}.${contentHash}`).digest('hex'),
    }
}

const parseJson = (text: string): unknown => {
    try {
        return JSON.parse(text)
    } catch {
        return null
    }
}

const sendOnce = async (url: URL, secret: string, body: string) => {
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...createSignedHeaders(body, secret, Date.now()) },
            body,
            redirect: 'error',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        return { status: response.status, isOk: response.ok, body: parseJson(await response.text()) }
    } catch {
        return null
    }
}

const post = async <Schema extends z.ZodType>({ hubUrl, secret }: WebhookConfig, path: string, payload: unknown, schema: Schema) => {
    const url = new URL(path, hubUrl)
    const body = JSON.stringify(payload)
    const first = await sendOnce(url, secret, body)
    const shouldRetry = first === null || first.status >= STATUS_SERVER_ERROR
    if (shouldRetry) await Bun.sleep(RETRY_DELAY_MS)

    const answer = shouldRetry ? await sendOnce(url, secret, body) : first
    if (answer === null) throw new WebhookError('hub 의 응답을 받지 못했다')
    if (!answer.isOk) {
        const code = failureSchema.safeParse(answer.body).data?.error.code ?? ''
        throw new WebhookError(`hub 응답 ${answer.status} ${code}`.trim(), { isSetupFailure: SETUP_ERROR_CODES.includes(code) })
    }

    const parsed = schema.safeParse(answer.body)
    if (!parsed.success) throw new WebhookError('hub 응답의 모양이 약속과 다르다')
    return parsed.data
}

/** Creates the two signed calls to the hub. A 5xx and a missing answer are tried once more with a new signature, which stores nothing twice. */
export const createWebhook = (config: WebhookConfig) => ({
    findMissingUrls: async (urls: readonly string[]) => {
        const missing: string[] = []
        for (let start = 0; start < urls.length; start += MAX_CHECK_URLS) {
            const answer = await post(config, CHECK_PATH, { urls: urls.slice(start, start + MAX_CHECK_URLS) }, missingSchema)
            missing.push(...answer.missing)
        }
        return missing
    },
    sendItems: (providerId: string, items: readonly IngestItem[]) => post(config, INGEST_PATH, { providerId, items }, ingestedSchema),
})

export type Webhook = ReturnType<typeof createWebhook>
