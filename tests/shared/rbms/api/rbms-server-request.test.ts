import { afterAll, beforeAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'
import { createDataResponse } from '@tests/support/stub-hub'

await withoutDom()

const VISITOR = '203.0.113.7'
const OWN_COOKIE = '__Host-rbms.session=own'

mock.module('next/headers', () => ({
    headers: async () =>
        new Headers({ 'Cookie': `better-auth.session_token=hub; ${OWN_COOKIE}; __Host-iidx.session=other`, 'X-Forwarded-For': VISITOR }),
}))

mock.module('next-intl/server', () => ({ getLocale: async () => 'ja' }))

const { z } = await import('zod')
const { createApiDataSchema } = await import('@shared/api/api-envelope')
const { fetchRbmsAsViewer, fetchRbmsCatalog, fetchRbmsRecords, fetchRbmsReplay } = await import('@shared/rbms/api/rbms-server-request')

const requests: { url: string; cookie: string | null; visitor: string | null }[] = []
const languages: (string | null)[] = []
const fetchSpy = spyOn(globalThis, 'fetch')
const schema = createApiDataSchema(z.string())
let server: ReturnType<typeof Bun.serve>

beforeAll(() => {
    server = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        fetch: ({ url, headers }) => {
            const { pathname, search } = new URL(url)
            requests.push({ url: `${pathname}${search}`, cookie: headers.get('Cookie'), visitor: headers.get('X-Forwarded-For') })
            languages.push(headers.get('Accept-Language'))
            return createDataResponse('답')
        },
    })
    process.env.HUB_API_URL = server.url.origin
})

beforeEach(() => {
    requests.length = 0
    languages.length = 0
})

afterAll(() => {
    delete process.env.HUB_API_URL
    fetchSpy.mockRestore()
    return server.stop(true)
})

test.each([
    ['곡과 코스와 난이도표', fetchRbmsCatalog, 3600],
    ['순위와 활동', fetchRbmsRecords, 60],
    ['리플레이', fetchRbmsReplay, 0],
])('%s 는 쿠키 없이 읽고 정한 시간만 저장한다', async (_name, request, revalidate) => {
    expect(await request('/fe/courses', schema, { page: 2 })).toBe('답')
    expect(requests).toEqual([{ url: '/api/rbms/fe/courses?page=2', cookie: null, visitor: null }])
    expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ next: { revalidate, tags: ['rbms'] } })
})

test('보는 사람의 자료는 이 사이트의 로그인 쿠키만 넘기고 저장하지 않는다', async () => {
    expect(await fetchRbmsAsViewer('/fe/me/folders', schema)).toBe('답')
    expect(requests).toEqual([{ url: '/api/rbms/fe/me/folders', cookie: OWN_COOKIE, visitor: VISITOR }])
    expect(fetchSpy.mock.lastCall?.[1]).toMatchObject({ cache: 'no-store' })
})

test('보는 사람의 자료는 화면의 언어를 함께 넘겨 AI 해석이 다른 언어의 것으로 보이지 않게 한다', async () => {
    await fetchRbmsAsViewer('/fe/me/ai/plays/sc_1/coach', schema)
    expect(languages).toEqual(['ja'])
})
