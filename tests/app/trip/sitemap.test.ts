import { beforeEach, expect, mock, test } from 'bun:test'

const UPDATED_AT = new Date('2026-12-20T00:00:00.000Z')
const ORIGIN = 'https://trip.gumyo.net'

const connection = mock(async () => undefined)
const findBoards = mock(async () => [{ key: 'free', createdAt: UPDATED_AT }])
const findPublicPostsForSitemap = mock(async () => [{ id: 'post-1', boardKey: 'free', updatedAt: UPDATED_AT }])
const findPublicProfilesForSitemap = mock(async () => [{ username: '가', updatedAt: UPDATED_AT }])
const findPublicTripsForSitemap = mock(async () => [{ shareSlug: 'taipei', updatedAt: UPDATED_AT }])
const findRecentPublicTrips = mock(async () => [
    { title: '[가족] 여행', shareSlug: 'taipei', destination: '타이\n베이', startDate: '2026-11-05', endDate: '2026-11-09' },
])
const loads = [findBoards, findPublicPostsForSitemap, findPublicProfilesForSitemap, findPublicTripsForSitemap, findRecentPublicTrips]

const stored = new Map<string, string>()
const unstableCache = (load: () => Promise<unknown>, keys: string[]) => async () => {
    const key = keys.join()
    const value = stored.get(key) ?? JSON.stringify(await load())
    stored.set(key, value)
    return JSON.parse(value)
}

void mock.module('next/server', () => ({ connection }))
void mock.module('next/cache', () => ({ unstable_cache: unstableCache }))
void mock.module('@entities/trip/community/post.repository', () => ({ findBoards, findPublicPostsForSitemap }))
void mock.module('@entities/trip/profile/profile.repository', () => ({ findPublicProfilesForSitemap }))
void mock.module('@entities/trip/trip/trip-explore.repository', () => ({ findPublicTripsForSitemap, findRecentPublicTrips }))

const { default: sitemap } = await import('@app/sites/trip/sitemap')
const { GET } = await import('@app/sites/trip/llms.txt/route')

const failOnce = () => loads.forEach((load) => load.mockRejectedValueOnce(new Error('DB')))
const readUrls = async () => (await sitemap()).map(({ url }) => url)
const readLlms = async () => (await GET()).text()

beforeEach(() => {
    stored.clear()
    loads.forEach((load) => load.mockClear())
    connection.mockClear()
})

test('주소마다 세 언어의 항목이 있고 저장한 뒤에도 수정 시각이 같다', async () => {
    const first = await sitemap()

    expect(first).toHaveLength(30)
    expect(first.map(({ url }) => url)).toEqual(
        expect.arrayContaining([`${ORIGIN}/s/taipei`, `${ORIGIN}/en/s/taipei`, `${ORIGIN}/ja/boards/free/post-1`, `${ORIGIN}/u/%EA%B0%80`]),
    )
    expect(first.find(({ url }) => url === `${ORIGIN}/s/taipei`)).toMatchObject({
        lastModified: UPDATED_AT.toISOString(),
        alternates: { languages: { 'x-default': `${ORIGIN}/s/taipei`, 'ja': `${ORIGIN}/ja/s/taipei` } },
    })
    expect(first.filter((entry) => 'changeFrequency' in entry || 'priority' in entry)).toEqual([])
    expect(await sitemap()).toEqual(first)
    expect(findPublicTripsForSitemap).toHaveBeenCalledTimes(1)
})

test('DB 를 읽기 전에 요청을 기다린다', async () => {
    connection.mockRejectedValueOnce(new Error('빌드')).mockRejectedValueOnce(new Error('빌드'))

    expect(sitemap()).rejects.toThrow('빌드')
    expect(GET()).rejects.toThrow('빌드')
    await Promise.resolve()
    loads.forEach((load) => expect(load).not.toHaveBeenCalled())
})

test('DB 오류에는 고정 주소만 주고 빈 목록을 저장하지 않는다', async () => {
    failOnce()

    expect(await readUrls()).toHaveLength(18)
    expect(await readLlms()).not.toContain('## Recent public trips')
    expect(await readUrls()).toHaveLength(30)
    expect(await readLlms()).toContain('## Recent public trips')
})

test('llms.txt 는 공개 화면과 최근 여행을 한 줄씩 적는다', async () => {
    const lines = (await readLlms()).split('\n')

    expect(lines[0]).toBe('# Trip')
    expect(lines).toContain(`- [Home](${ORIGIN}/): Product overview and public community highlights.`)
    expect(lines).toContain(`- [\\[가족\\] 여행](${ORIGIN}/s/taipei): 타이 베이 (2026-11-05 to 2026-11-09).`)
})
