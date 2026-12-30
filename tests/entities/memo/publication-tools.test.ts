import { describe, expect, test } from 'bun:test'
import { createEmbedCode } from '@entities/memo/publication/embed-code'
import type { PublicRow, PublicRows } from '@entities/memo/publication/public-database.schema'
import { type PublicRowsRequest, readPublicRows } from '@entities/memo/publication/read-public-rows'
import { listVisitDays, VISIT_DAYS } from '@entities/memo/publication/visits'

const createRow = (id: string): PublicRow => ({ id, title: id, icon: null, cover: null, values: {}, related: {} })
const createRows = (from: number, count: number) => Array.from({ length: count }, (_, index) => createRow(`${from + index}`))

describe('배포한 행 읽기', () => {
    test('나머지를 이어 받고, 여러 묶음에 든 행은 한 번만 둔다', async () => {
        const asked: PublicRowsRequest[] = []
        const answers: PublicRows[] = [
            {
                items: [],
                nextCursor: null,
                groups: [
                    { key: 'web', items: [createRow('a'), createRow('b')], nextCursor: 2 },
                    { key: null, items: [createRow('b')], nextCursor: null },
                ],
            },
            { items: [createRow('c')], nextCursor: null, groups: null },
        ]
        const { rows, isCut } = await readPublicRows(async (request) => {
            asked.push(request)
            return answers[asked.length - 1] ?? { items: [], nextCursor: null, groups: null }
        })
        expect(rows.map(({ id }) => id)).toEqual(['a', 'b', 'c'])
        expect(isCut).toBe(false)
        expect(asked).toEqual([{ limit: 100 }, { limit: 100, groupKeys: ['web'], cursor: 2 }])
    })

    test('끝없이 받지 않는다', async () => {
        const counter = { count: 0 }
        const { rows, isCut } = await readPublicRows(async () => {
            counter.count += 1
            return { items: createRows(counter.count * 100, 100), nextCursor: counter.count * 100, groups: null }
        })
        expect([rows.length, counter.count, isCut]).toEqual([1000, 10, true])
    })
})

test('끼워 넣는 코드에 제목이 태그로 들어가지 않는다', () => {
    const code = createEmbedCode('https://memo.gumyo.net/embed/team', '"><script>')
    expect(code).toContain('title="&quot;&gt;&lt;script&gt;"')
    expect(code).toStartWith('<iframe src="https://memo.gumyo.net/embed/team"')
})

test('열리지 않은 날도 0 으로 센다', () => {
    const days = listVisitDays([{ date: '2026-12-29', count: 4 }], '2026-12-30')
    expect(days).toHaveLength(VISIT_DAYS)
    expect(days.slice(-2)).toEqual([
        { date: '2026-12-29', count: 4 },
        { date: '2026-12-30', count: 0 },
    ])
})
