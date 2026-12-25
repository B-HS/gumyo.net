import { beforeEach, expect, test } from 'bun:test'
import { sql } from 'drizzle-orm'
import { createLottoRepository } from '@entities/luck/lotto-repository'
import { episodes } from '@shared/luck/server/db/schema'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { createTestDb } from '@tests/support/luck/create-test-db'

let db: Awaited<ReturnType<typeof createTestDb>>
let repository: ReturnType<typeof createLottoRepository>

beforeEach(async () => {
    db = await createTestDb()
    repository = createLottoRepository(db)
})

test('저장한 행을 돌려주고 회차를 추첨한 것으로 적는다', async () => {
    const saved = await repository.saveResult(createLottoResult())

    expect(saved).toMatchObject({ episodeId: 1210, num1: 1, num6: 38, bonusNum: 31 })
    expect(await repository.findResult(1210)).toEqual(saved)
    expect(await repository.listEpisodes(1, 0)).toEqual([{ id: 1210, isDrawn: true, drawDate: '20260207' }])
})

test('추첨 전으로 적힌 회차를 추첨한 것으로 바꾼다', async () => {
    await db.insert(episodes).values({ id: 1212, isDrawn: false })
    await repository.saveResult(createLottoResult({ episodeId: 1212, drawDate: '20260221' }))

    expect(await repository.listEpisodes(1, 0)).toEqual([{ id: 1212, isDrawn: true, drawDate: '20260221' }])
})

test('같은 회차를 다시 저장하면 먼저 저장한 결과를 유지한다', async () => {
    const saved = await repository.saveResult(createLottoResult())

    expect(await repository.saveResult(createLottoResult({ id: 2, num1: 2 }))).toEqual(saved)
})

test('결과를 저장하지 못하면 회차도 남기지 않는다', async () => {
    await db.run(sql`DROP TABLE lotto_results`)

    await expect(repository.saveResult(createLottoResult())).rejects.toThrow()
    expect(await repository.listEpisodes(10, 0)).toEqual([])
})

test('회차 목록을 최신순으로 나눠 준다', async () => {
    await db.insert(episodes).values([1, 3, 2].map((id) => ({ id, isDrawn: true })))

    expect((await repository.listEpisodes(10, 0)).map(({ id }) => id)).toEqual([3, 2, 1])
    expect((await repository.listEpisodes(1, 1)).map(({ id }) => id)).toEqual([2])
})

test('없는 회차의 결과는 undefined 이고 범위 조회는 최신순이다', async () => {
    await Promise.all([8, 10, 9, 11].map((episodeId) => repository.saveResult(createLottoResult({ id: episodeId, episodeId }))))

    expect(await repository.findResult(9999)).toBeUndefined()
    expect((await repository.findResults(8, 10)).map(({ episodeId }) => episodeId)).toEqual([10, 9, 8])
})
