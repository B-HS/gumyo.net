import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { createLottoService } from '@entities/luck/lotto-service'
import type { LottoResult, NewLottoResult } from '@shared/luck/server/db/schema'
import { createLruCache } from '@shared/luck/server/lru-cache'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

const NOW = new Date('2026-12-25T12:00:00+09:00')
const LATEST_EPISODE = 1255
const RETRY_INTERVAL_MS = 30_000

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

beforeEach(() => {
    consoleError.mockClear()
})

afterAll(() => {
    consoleError.mockRestore()
})

const createResult = (episodeId: number) => createLottoResult({ id: episodeId, episodeId })

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)

const createService = (storedEpisodes: number[] = [], fetchableEpisodes: number[] = []) => {
    const stored = new Map(storedEpisodes.map((episode) => [episode, createResult(episode)]))
    const clock = { now: NOW }
    const findResult = mock(async (episode: number): Promise<LottoResult | undefined> => stored.get(episode))
    const findResults = mock(async (from: number, to: number) =>
        [...stored.values()].filter(({ episodeId }) => episodeId >= from && episodeId <= to).toSorted((a, b) => b.episodeId - a.episodeId),
    )
    const saveResult = mock(async ({ episodeId }: NewLottoResult) => {
        const saved = createResult(episodeId)
        stored.set(episodeId, saved)
        return saved
    })
    const fetchResult = mock(async (episode: number): Promise<NewLottoResult | null> =>
        fetchableEpisodes.includes(episode) ? createResult(episode) : null,
    )
    const service = createLottoService({
        repository: { findResult, findResults, saveResult },
        client: { fetchResult },
        cache: createLruCache<LottoResult>(30),
        now: () => clock.now,
    })
    return { service, clock, findResult, saveResult, fetchResult }
}

const wait = (milliseconds: number, clock: { now: Date }) => {
    clock.now = new Date(clock.now.getTime() + milliseconds)
}

const listEpisodes = (results: LottoResult[]) => results.map(({ episodeId }) => episodeId)

describe('한 회차', () => {
    test('저장된 결과를 주고 다음부터는 메모리에서 답한다', async () => {
        const { service, findResult, fetchResult } = createService([1210])

        expect(await service.getResult(1210)).toEqual(createResult(1210))
        expect(await service.getResult(1210)).toEqual(createResult(1210))
        expect(findResult).toHaveBeenCalledTimes(1)
        expect(fetchResult).not.toHaveBeenCalled()
    })

    test('저장되지 않은 회차는 외부에서 받아 저장한다', async () => {
        const { service, saveResult, fetchResult } = createService([], [1209])

        expect(await service.getResult(1209)).toEqual(createResult(1209))
        expect(fetchResult).toHaveBeenCalledTimes(1)
        expect(saveResult.mock.calls[0]?.[0]).toMatchObject({ episodeId: 1209, drawDate: '20260207' })
    })

    test('외부에 결과가 없으면 아무것도 저장하지 않는다', async () => {
        const { service, saveResult } = createService()

        expect(await service.getResult(1209)).toBeNull()
        expect(saveResult).not.toHaveBeenCalled()
    })

    test('추첨하지 않은 회차와 범위를 벗어난 값은 외부를 부르지 않는다', async () => {
        const { service, fetchResult } = createService([], [LATEST_EPISODE + 5])

        for (const episode of [LATEST_EPISODE + 5, LATEST_EPISODE + 5, 0, 1.5, 10_000]) expect(await service.getResult(episode)).toBeNull()
        expect(fetchResult).not.toHaveBeenCalled()
    })

    test('결과가 없던 회차는 30초 뒤에 다시 묻는다', async () => {
        const { service, clock, fetchResult } = createService()

        await service.getResult(LATEST_EPISODE)
        wait(RETRY_INTERVAL_MS - 1, clock)
        await service.getResult(LATEST_EPISODE)
        expect(fetchResult).toHaveBeenCalledTimes(1)

        wait(1, clock)
        await service.getResult(LATEST_EPISODE)
        expect(fetchResult).toHaveBeenCalledTimes(2)
    })
})

describe('함께 온 요청', () => {
    test('DB 응답이 늦어도 외부를 한 번만 부른다', async () => {
        const { service, findResult, fetchResult } = createService([], [1209])
        const delays = [1, 20]
        findResult.mockImplementation(async () => {
            await Bun.sleep(delays.shift() ?? 0)
            return undefined
        })

        const results = await Promise.all([service.getResult(1209), service.getResult(1209)])
        expect(results).toEqual([createResult(1209), createResult(1209)])
        expect(fetchResult).toHaveBeenCalledTimes(1)
    })

    test('외부가 실패하면 모두 null 을 받는다', async () => {
        const { service, fetchResult } = createService()
        fetchResult.mockRejectedValue(new Error('offline'))

        expect(await Promise.all([service.getResult(1209), service.getResult(1209)])).toEqual([null, null])
        expect(fetchResult).toHaveBeenCalledTimes(1)
    })

    test('조회가 실패하면 모두 오류를 받고, 다시 열면 바로 외부를 부른다', async () => {
        const { service, findResult, fetchResult } = createService([], [1209])
        findResult.mockRejectedValueOnce(new Error('db'))

        const settled = await Promise.allSettled([service.getResult(1209), service.getResult(1209)])
        expect(settled.map(({ status }) => status)).toEqual(['rejected', 'rejected'])
        expect(fetchResult).not.toHaveBeenCalled()

        expect(await service.getResult(1209)).toEqual(createResult(1209))
    })

    test('외부 호출은 동시에 5개까지이고 나머지는 차례를 기다린다', async () => {
        const { service, fetchResult } = createService()
        const gate = Promise.withResolvers<null>()
        fetchResult.mockImplementation(() => gate.promise)

        const requests = range(1, 6).map((episode) => service.getResult(episode))
        await Bun.sleep(1)
        expect(fetchResult).toHaveBeenCalledTimes(5)
        expect(listEpisodes(await service.getResultsUntil(20, 5))).toEqual([])
        expect(fetchResult).toHaveBeenCalledTimes(5)

        gate.resolve(null)
        await Promise.all(requests)
        expect(fetchResult).toHaveBeenCalledTimes(6)
    })
})

describe('실패 기록', () => {
    test('외부 실패의 원인을 한 줄 200자까지 남긴다', async () => {
        const { service, fetchResult } = createService()
        fetchResult.mockRejectedValue(new TypeError(`offline\n${'a'.repeat(500)}`))
        await service.getResult(1209)

        const line = String(consoleError.mock.calls[0]?.[0])
        expect(line).toStartWith('[luck] 1209회 외부 조회 실패: TypeError: offline a')
        expect(line).toHaveLength(200)
    })

    test('저장 실패는 감싼 오류의 원인을 남기고 null 을 준다', async () => {
        const { service, saveResult } = createService([], [1209])
        saveResult.mockRejectedValue(new Error('Failed query: insert', { cause: new Error('disk full') }))

        expect(await service.getResult(1209)).toBeNull()
        expect(consoleError).toHaveBeenCalledWith('[luck] 1209회 저장 실패: Error: disk full')
    })
})

describe('최근 회차', () => {
    test('저장된 회차를 최신순으로 주고 외부를 부르지 않는다', async () => {
        const { service, fetchResult } = createService([8, 10, 9])

        expect(listEpisodes(await service.getResultsUntil(10, 3))).toEqual([10, 9, 8])
        expect(fetchResult).not.toHaveBeenCalled()
    })

    test('20회를 최신순으로 준다', async () => {
        const { service } = createService(range(1, 40))

        expect(listEpisodes(await service.getResultsUntil(35, 20))).toEqual(range(16, 35).toReversed())
    })

    test('빠진 회차는 한 번에 5개까지만 채운다', async () => {
        const { service, fetchResult } = createService([100], range(93, 99))

        expect(listEpisodes(await service.getResultsUntil(100, 8))).toEqual([100, 99, 98, 97, 96, 95])
        expect(fetchResult).toHaveBeenCalledTimes(5)
    })

    test('1회보다 앞은 찾지 않는다', async () => {
        const { service } = createService([1, 2])

        expect(listEpisodes(await service.getResultsUntil(2, 20))).toEqual([2, 1])
    })
})
