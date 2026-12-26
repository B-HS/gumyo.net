import { mock } from 'bun:test'
import { createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'

const HUB_URL = 'http://hub.test'
const HUB_ROOT = '/api/iidx'
const OTHER_COOKIES = 'better-auth.session_token=hub; __Host-rbms.session=other'

export const VISITOR_ADDRESS = '203.0.113.7'
export const IIDX_COOKIE = '__Host-iidx.session=own'
export const VIEWER = { id: '0b9f3c52-6a3e-4c53-9a53-0d8a6f1f2c11', name: '홍길동', email: 'player@example.test', role: 'user' }

let isSignedIn = true

mock.module('next/headers', () => ({
    headers: async () =>
        new Headers({ 'Cookie': isSignedIn ? `${OTHER_COOKIES}; ${IIDX_COOKIE}` : OTHER_COOKIES, 'X-Forwarded-For': VISITOR_ADDRESS }),
}))

const readRequest = ({ path, headers, init }: HubCall) => {
    const revalidate: unknown = 'next' in init ? init.next : undefined
    return {
        path: path.replace(HUB_ROOT, ''),
        cookie: headers.get('Cookie'),
        visitor: headers.get('X-Forwarded-For'),
        cache: init.cache,
        next: revalidate,
    }
}

/**
 * Answers `fetch` as the hub, with the answers of one test by path without `/api/iidx`. Every other path is a 404.
 * Import the tested modules dynamically after this file, and call `mock.restore()` after each test.
 */
export const stubIidxHub = (answers: Readonly<Record<string, () => Response>>, { hasCookie = true } = {}) => {
    process.env.HUB_API_URL = HUB_URL
    isSignedIn = hasCookie
    const calls = stubHub(({ path }) => {
        const [pathname = ''] = path.replace(HUB_ROOT, '').split('?')
        return (answers[pathname] ?? (() => createErrorResponse(404, 'NOT_FOUND', '없음')))()
    })
    return { readRequests: () => calls.map(readRequest) }
}
