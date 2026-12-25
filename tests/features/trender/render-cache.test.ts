import { afterEach, describe, expect, mock, setSystemTime, test } from 'bun:test'
import { createRenderCache } from '@features/trender/content-view/render-cache'

const MIB = 1024 * 1024
const TEN_MINUTES_MS = 10 * 60 * 1000
const createSource = (id: number, content = '본문') => ({ type: 'article', id, content }) as const

afterEach(() => {
    setSystemTime()
})

describe('그린 본문의 저장', () => {
    test('같은 본문은 한 번만 그리고 종류, 번호, 본문이 다르면 다시 그린다', () => {
        const cache = createRenderCache<string>()
        const render = mock(() => '결과')

        expect([cache.read(createSource(1), render), cache.read(createSource(1), render)]).toEqual(['결과', '결과'])
        expect(render).toHaveBeenCalledTimes(1)

        cache.read(createSource(1, '고친 본문'), render)
        cache.read(createSource(2), render)
        cache.read({ ...createSource(1), type: 'report' }, render)
        expect(render).toHaveBeenCalledTimes(4)
    })

    test('10분이 지나면 다시 그린다', () => {
        const cache = createRenderCache<string>()
        const render = mock(() => '결과')
        const startedAt = new Date('2026-11-02T00:00:00.000Z').getTime()

        setSystemTime(startedAt)
        cache.read(createSource(1), render)
        setSystemTime(startedAt + TEN_MINUTES_MS - 1)
        cache.read(createSource(1), render)
        expect(render).toHaveBeenCalledTimes(1)

        setSystemTime(startedAt + TEN_MINUTES_MS)
        cache.read(createSource(1), render)
        expect(render).toHaveBeenCalledTimes(2)
    })

    test('원문의 합계가 2MiB 를 넘으면 오래 쓰지 않은 것부터 뺀다', () => {
        const cache = createRenderCache<number>()
        const drawnIds: number[] = []
        const read = (id: number, byteLength = MIB) =>
            cache.read(createSource(id, 'a'.repeat(byteLength)), () => {
                drawnIds.push(id)
                return id
            })

        read(1)
        read(2)
        read(1)
        read(3)
        read(1)
        read(2)
        expect(drawnIds).toEqual([1, 2, 3, 2])

        read(4, 2 * MIB + 1)
        read(2)
        expect(drawnIds).toEqual([1, 2, 3, 2, 4])
    })
})
