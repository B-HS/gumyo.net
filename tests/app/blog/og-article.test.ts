import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { POST_DETAIL } from '@tests/support/post-fixture'
import { createDataResponse } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { GET } = await import('@app/sites/blog/og/article/[id]/[variant]/route')

const HUB_URL = 'https://hub.test'
const PNG_SIGNATURE = '89504e470d0a1a0a'

const originalFetch = globalThis.fetch
const hubRequests: string[] = []
const blockedRequests: string[] = []

const readImage = async (id: string) => {
    const response = await GET(new Request(`https://blog.gumyo.net/og/article/${id}/card`), { params: Promise.resolve({ id, variant: 'card' }) })
    return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) }
}

const answerPost = (title: string) => {
    const post = { ...POST_DETAIL, title, tags: [{ tagId: 3, tag: 'bun🚀' }] }
    const answer = async (...[input, init]: Parameters<typeof fetch>) => {
        const url = input instanceof Request ? input.url : input.toString()
        if (url.startsWith('data:')) return originalFetch(input, init)
        if (url.startsWith(HUB_URL)) {
            hubRequests.push(url)
            return createDataResponse({ post, prev: null, next: null })
        }
        blockedRequests.push(url)
        throw new Error('외부 접속 차단')
    }
    spyOn(globalThis, 'fetch').mockImplementation(Object.assign(answer, { preconnect: () => undefined }))
}

beforeEach(() => {
    process.env.HUB_API_URL = HUB_URL
    hubRequests.length = 0
    blockedRequests.length = 0
})

afterEach(() => {
    delete process.env.HUB_API_URL
    mock.restore()
})

test('외부에서 이모지를 받지 못하면 이모지를 뺀 그림을 준다', async () => {
    spyOn(console, 'error').mockImplementation(() => {})
    answerPost('첫 🚀 글')
    const { status, headers, body } = await readImage('7')

    expect(blockedRequests.length).toBeGreaterThan(0)
    expect([status, headers.get('content-type'), headers.get('cache-control')]).toEqual([200, 'image/png', 'public, s-maxage=60'])
    expect(body.subarray(0, 8).toString('hex')).toBe(PNG_SIGNATURE)
})

test('hub 의 범위를 넘는 글 번호는 묻지 않고 404 다', async () => {
    answerPost('첫 글')

    expect((await readImage('2147483648')).status).toBe(404)
    expect(hubRequests).toEqual([])
})
