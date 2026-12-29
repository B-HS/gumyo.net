import { describe, expect, test } from 'bun:test'
import { createHistoryRows, findVersionBefore, groupHistoryByDay } from '@entities/memo/history/history-list'
import type { MemoHistoryEntry } from '@entities/memo/history/history.schema'

const createVersion = (id: string, createdAt: string): MemoHistoryEntry => ({
    type: 'version',
    id,
    reason: 'auto',
    name: null,
    title: '',
    revision: 1,
    userName: null,
    createdAt,
})
const createActivity = (kind: string, endedAt: string, source = 'app'): MemoHistoryEntry => ({
    type: 'activity',
    kind,
    source,
    tokenName: null,
    userName: null,
    details: null,
    startedAt: endedAt,
    endedAt,
})

const ENTRIES = [
    createVersion('third', '2026-12-29T07:41:00'),
    createActivity('edited', '2026-12-29T07:40:00'),
    createActivity('edited', '2026-12-29T06:00:00', 'token'),
    createVersion('second', '2026-12-29T05:05:00'),
    createActivity('something_new', '2026-12-28T10:00:00'),
    createVersion('first', '2026-12-28T09:00:00'),
]

describe('createHistoryRows', () => {
    test('leaves out writing in the app and what it has no words for', () => {
        const rows = createHistoryRows(ENTRIES, '2026-12-29T08:20:00')
        expect(rows.map(({ type, id }) => (type === 'activity' ? 'activity' : id))).toEqual(['now', 'third', 'activity', 'second', 'first'])
    })

    test('keeps the memo as it is now at the top, also when something else was done after the last edit', () => {
        const days = groupHistoryByDay(createHistoryRows(ENTRIES, '2026-12-01T00:00:00'))
        expect(days.map(({ day, rows }) => [day, rows.length])).toEqual([
            ['2026-12-29', 4],
            ['2026-12-28', 1],
        ])
        expect(days[0]?.rows[0]?.type).toBe('now')
        expect(createHistoryRows([], '2026-12-01T00:00:00')).toHaveLength(1)
    })
})

test('a version is compared with the one before it', () => {
    expect(findVersionBefore(ENTRIES, 'third')).toMatchObject({ id: 'second' })
    expect(findVersionBefore(ENTRIES, 'first')).toBeUndefined()
    expect(findVersionBefore(ENTRIES, 'unknown')).toBeUndefined()
})
