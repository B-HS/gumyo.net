import { afterAll, beforeAll, beforeEach, mock, spyOn } from 'bun:test'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

type HubRequest = { method: string; url: string; body?: unknown; cookie: string | null; visitor: string | null }

const updateTag = mock<(tag: string) => void>()

export const VISITOR_ADDRESS = '203.0.113.7'
export const LOGIN_COOKIE = 'better-auth.session_token=token'
export const TIMESTAMP = '2026-12-25T00:30:00.000Z'
export const PAGINATION = { page: 1, limit: 20, total: 1, totalPages: 1 }

const pageLifetimes: number[] = []
const cacheForPage =
    (load: () => Promise<unknown>, _keyParts: string[], { revalidate }: { revalidate: number }) =>
    async () => {
        pageLifetimes.push(revalidate)
        return load()
    }

mock.module('next/cache', () => ({ updateTag, unstable_cache: cacheForPage }))
mock.module('next/headers', () => ({
    headers: async () => new Headers({ 'Cookie': LOGIN_COOKIE, 'X-Forwarded-For': VISITOR_ADDRESS }),
}))

/**
 * Starts a server that plays the hub for the test file. Import the tested modules dynamically after this file, because it replaces modules of Next.
 */
export const setUpFakeHub = () => {
    const requests: HubRequest[] = []
    let respond = () => new Response(null, { status: 500 })
    let server: ReturnType<typeof Bun.serve>
    let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, 'fetch'>>

    beforeAll(async () => {
        await withoutDom()
        fetchSpy = spyOn(globalThis, 'fetch')
        server = Bun.serve({
            port: 0,
            hostname: '127.0.0.1',
            fetch: async (request) => {
                const { pathname, search } = new URL(request.url)
                const text = await request.text()
                requests.push({
                    method: request.method,
                    url: `${pathname}${search}`,
                    ...(text === '' ? {} : { body: JSON.parse(text) }),
                    cookie: request.headers.get('Cookie'),
                    visitor: request.headers.get('X-Forwarded-For'),
                })
                return respond()
            },
        })
    })

    beforeEach(() => {
        process.env.HUB_API_URL = server.url.origin
        process.env.NEXT_PUBLIC_HUB_API_URL = server.url.origin
        requests.length = 0
        pageLifetimes.length = 0
        updateTag.mockClear()
    })

    afterAll(() => {
        delete process.env.HUB_API_URL
        delete process.env.NEXT_PUBLIC_HUB_API_URL
        fetchSpy.mockRestore()
        server.stop(true)
    })

    return {
        requests,
        answer: (data: unknown) => {
            respond = () => createDataResponse(data)
        },
        answerPage: (data: readonly unknown[]) => {
            respond = () => Response.json({ success: true, data, pagination: PAGINATION })
        },
        answerEmpty: () => {
            respond = () => new Response(null, { status: 204 })
        },
        reject: (code: string, status: number) => {
            respond = () => createErrorResponse(status, code, '거절')
        },
        disconnect: () => {
            process.env.HUB_API_URL = 'http://127.0.0.1:1'
        },
        readFetchOptions: () => fetchSpy.mock.lastCall?.[1],
        readPageLifetimes: () => [...pageLifetimes],
        readExpiredTags: () => updateTag.mock.calls.map(([tag]) => tag),
    }
}
