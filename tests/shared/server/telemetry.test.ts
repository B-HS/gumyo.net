import { afterAll, beforeAll, expect, mock, test } from 'bun:test'
import { startTelemetry, withSpan } from '@b-tel/client/server'

const HUB = 'http://hub.test:9999'
const SETTINGS = { HUB_API_URL: HUB, OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector.test:4318' }
const before = Object.keys(SETTINGS).map((name) => [name, process.env[name]] as const)
const originalFetch = globalThis.fetch
const sentHeaders = new Map<string, Headers>()

beforeAll(async () => {
    Object.assign(process.env, SETTINGS)
    globalThis.fetch = Object.assign(
        mock(async (input: RequestInfo | URL, init?: RequestInit) => {
            sentHeaders.set(new URL(String(input)).host, new Headers(init?.headers))
            return new Response('{}')
        }),
        { preconnect: originalFetch.preconnect },
    )
    const { telemetry } = await import('@shared/server/telemetry')
    await telemetry.register()
})

afterAll(async () => {
    await startTelemetry().shutdown()
    globalThis.fetch = originalFetch
    for (const [name, value] of before) {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
    }
})

test('추적 번호를 hub 에만 알린다', async () => {
    await withSpan('page', () => Promise.all([fetch(`${HUB}/api/blog/posts`), fetch('https://fonts.test/font.woff2')]))

    expect(sentHeaders.get('hub.test:9999')?.get('traceparent')).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/)
    expect(sentHeaders.get('fonts.test')?.has('traceparent')).toBe(false)
})
