import { afterAll, beforeAll, expect, mock, setSystemTime, test } from 'bun:test'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { createLottoRepository } from '@entities/luck/lotto-repository'
import { getLottoResult, getNewestResult, getRecentResults, listEpisodes } from '@entities/luck/lotto'
import { getLuckDb } from '@shared/luck/server/db/get-db'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

const LATEST_EPISODE = 1255
const originalFetch = globalThis.fetch
const originalUrl = process.env.LUCK_TURSO_DATABASE_URL
const respondEmpty = mock(async () => Response.json({ data: { list: [] } }))

beforeAll(async () => {
    process.env.LUCK_TURSO_DATABASE_URL = 'file::memory:'
    globalThis.fetch = Object.assign(respondEmpty, { preconnect: originalFetch.preconnect })
    setSystemTime(new Date('2026-12-25T12:00:00+09:00'))

    await migrate(getLuckDb(), { migrationsFolder: 'drizzle/luck' })
    await createLottoRepository(getLuckDb()).saveResult(createLottoResult({ episodeId: LATEST_EPISODE - 1 }))
})

afterAll(() => {
    setSystemTime()
    globalThis.fetch = originalFetch
    if (originalUrl === undefined) delete process.env.LUCK_TURSO_DATABASE_URL
    else process.env.LUCK_TURSO_DATABASE_URL = originalUrl
})

test('최신 회차의 결과가 아직 없으면 바로 앞 회차를 준다', async () => {
    const { latestEpisode, result } = await getNewestResult()

    expect(latestEpisode).toBe(LATEST_EPISODE)
    expect(result?.episodeId).toBe(LATEST_EPISODE - 1)
    expect(respondEmpty).toHaveBeenCalledTimes(1)
})

test('한 회차, 최근 회차, 회차 목록을 저장된 자료에서 준다', async () => {
    expect((await getLottoResult(LATEST_EPISODE - 1))?.bonusNum).toBe(31)
    expect((await getRecentResults(LATEST_EPISODE - 1)).map(({ episodeId }) => episodeId)).toEqual([LATEST_EPISODE - 1])
    expect((await listEpisodes(20, 0)).map(({ id }) => id)).toEqual([LATEST_EPISODE - 1])
})
