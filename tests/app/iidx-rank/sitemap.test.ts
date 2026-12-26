import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { stubIidxHub } from '@tests/support/iidx-rank/stub-iidx-hub'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const connection = mock(async () => {})
mock.module('next/server', () => ({ connection }))

const { default: sitemap } = await import('@app/sites/iidx-rank/sitemap')
const { getSiteOrigin } = await import('@shared/server/site-origin')

const ORIGIN = getSiteOrigin('iidx-rank')
const POST_UPDATED_AT = '2026-12-20T00:00:00.000Z'
const RECORDS_UPDATED_AT = '2026-12-22T00:00:00.000Z'

const readKoreanEntries = async () =>
    (await sitemap()).filter(({ url, alternates }) => url === alternates?.languages?.ko).map(({ url, lastModified }) => [url, lastModified])

const stubEntities = (entities: { posts: object[]; profiles: object[] }) => stubIidxHub({ '/sitemap': () => createDataResponse(entities) })

beforeEach(() => {
    connection.mockClear()
})
afterEach(() => {
    mock.restore()
    delete process.env.HUB_API_URL
})

test('글과 프로필이 없으면 고정 주소 다섯 개를 언어마다 넣는다', async () => {
    stubEntities({ posts: [], profiles: [] })
    const entries = await sitemap()

    expect(connection).toHaveBeenCalledTimes(1)
    expect(entries.map(({ url }) => url)).toEqual(
        ['', '/table', '/privacy', '/board', '/users'].flatMap((path) => ['', '/ja', '/en'].map((prefix) => `${ORIGIN}${prefix}${path}`)),
    )
    expect(entries.every(({ lastModified }) => lastModified === undefined)).toBe(true)
    expect(entries[4]?.alternates?.languages).toEqual({
        'ko': `${ORIGIN}/table`,
        'ja': `${ORIGIN}/ja/table`,
        'en': `${ORIGIN}/en/table`,
        'x-default': `${ORIGIN}/table`,
    })
})

test('글과 프로필을 수정 시각과 함께 넣고 모두에게 같은 자료로 한 시간 저장한다', async () => {
    const { readRequests } = stubEntities({
        posts: [{ id: 'post-1', updatedAt: POST_UPDATED_AT }],
        profiles: [{ handle: 'player_a', updatedAt: RECORDS_UPDATED_AT }],
    })

    expect(await readKoreanEntries()).toEqual([
        [ORIGIN, undefined],
        [`${ORIGIN}/table`, undefined],
        [`${ORIGIN}/privacy`, undefined],
        [`${ORIGIN}/board`, POST_UPDATED_AT],
        [`${ORIGIN}/users`, RECORDS_UPDATED_AT],
        [`${ORIGIN}/board/post-1`, POST_UPDATED_AT],
        [`${ORIGIN}/u/player_a`, RECORDS_UPDATED_AT],
    ])
    expect(readRequests()).toEqual([{ path: '/sitemap', cookie: null, visitor: null, cache: undefined, next: { revalidate: 3600, tags: [] } }])
})

test('hub 를 읽지 못하면 고정 주소만 돌려주지 않고 실패한다', async () => {
    stubIidxHub({ '/sitemap': () => createErrorResponse(503, 'SERVICE_UNAVAILABLE', '점검') })

    await expect(sitemap()).rejects.toMatchObject({ status: 503 })
})
