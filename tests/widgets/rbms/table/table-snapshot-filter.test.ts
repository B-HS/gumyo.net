import { describe, expect, test } from 'bun:test'
import type { TableSnapshotLevel } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { CLEAR_LAMPS } from '@shared/rbms/constants/clear-lamp'
import { getLevelAnchorId } from '@shared/rbms/lib/level-anchor-id'
import { createTableEntry, createTableRecord } from '@tests/support/rbms/table-fixture'
import {
    countActiveTableFilters,
    createTableFilterSearch,
    DEFAULT_TABLE_FILTER,
    filterTableLevels,
    getTableProgress,
    orderLevelRange,
    readTableFilter,
    summarizeTableRecords,
    type TableFilterState,
    type TableRecordMap,
} from '@widgets/rbms/table/table-snapshot-filter'

const ZETA = createTableEntry('a1', '1', 'Zeta')
const ALPHA = createTableEntry('a2', '1', 'Alpha')
const WIDE = createTableEntry('a3', '1', 'ＡＮＯＴＨＥＲ wide')
const LEVELS: TableSnapshotLevel[] = [
    { level: '1', entries: [ZETA, ALPHA, WIDE] },
    { level: '2', entries: [createTableEntry('b1', '2', 'Beta'), createTableEntry('b2', '2', 'Gamma', { artist: 'xi' })] },
    { level: '???', entries: [createTableEntry('c1', '???', 'Unknown')] },
]
const ORDER = LEVELS.map(({ level }) => level)
const RECORDS: TableRecordMap = { [ZETA.md5]: createTableRecord('Hard', 1800), [ALPHA.md5]: createTableRecord('Failed', 900) }

const read = (search: string) => readTableFilter(new URLSearchParams(search), ORDER)
const filter = (changes: Partial<TableFilterState>, records: TableRecordMap | null = null, levels = LEVELS) =>
    filterTableLevels(levels, { ...DEFAULT_TABLE_FILTER, ...changes }, records)
const listTitles = (levels: ReturnType<typeof filterTableLevels>) => levels.flatMap(({ entries }) => entries.map(({ title }) => title))

describe('주소의 조건', () => {
    test('표에 없는 레벨과 모르는 값은 버린다', () => {
        expect(read('q=xi&from=2&to=99&lamp=hard&sort=bogus')).toEqual({ query: 'xi', from: '2', to: null, lamp: 'hard', sort: 'table' })
    })

    test('거꾸로 준 레벨 범위는 바로잡는다', () => {
        expect(read('from=???&to=1')).toMatchObject({ from: '1', to: '???' })
        expect(orderLevelRange({ from: '2', to: null }, ORDER)).toEqual({ from: '2', to: null })
    })

    test('기본값은 쓰지 않고, 쓴 것을 읽으면 같다', () => {
        const state = { query: 'born ', from: '2', to: '???', lamp: 'easy', sort: 'rate' } as const

        expect(createTableFilterSearch({ ...DEFAULT_TABLE_FILTER, query: ' ' })).toBe('')
        expect(read(createTableFilterSearch(state))).toEqual(state)
        expect(countActiveTableFilters(state)).toBe(3)
    })

    test('레벨의 앵커에는 주소에 안전한 이름만 쓴다', () => {
        expect(getLevelAnchorId('12', 11)).toBe('lv-12')
        expect(getLevelAnchorId('???', 25)).toBe('lv-other-25')
    })
})

describe('거르기', () => {
    test('전각과 대소문자를 접어 제목과 아티스트를 찾고 맞는 곡이 없는 레벨을 숨긴다', () => {
        const levels = filter({ query: 'another' })

        expect(levels.map(({ level }) => level)).toEqual(['1'])
        expect(listTitles(levels)).toEqual([WIDE.title])
        expect(levels[0]?.levelEntries).toHaveLength(3)
        expect(listTitles(filter({ query: 'XI' }))).toEqual(['Gamma'])
    })

    test('md5 의 앞 여섯 자 이상으로도 찾는다', () => {
        expect(listTitles(filter({ query: 'b20000' }))).toEqual(['Gamma'])
        expect(listTitles(filter({ query: 'b2000' }))).toEqual([])
    })

    test('레벨 범위 밖은 뺀다', () => {
        expect(filter({ from: '2' }).map(({ level }) => level)).toEqual(['2', '???'])
        expect(filter({ from: '1', to: '1' }).map(({ level }) => level)).toEqual(['1'])
    })

    test('램프는 기록이 있을 때만 거르고, 기록이 없는 곡은 NO PLAY 다', () => {
        expect(listTitles(filter({ lamp: 'easy' }))).toHaveLength(6)
        expect(listTitles(filter({ lamp: 'easy' }, RECORDS))).toEqual(['Zeta'])
        expect(listTitles(filter({ lamp: 'noplay' }, RECORDS))).toHaveLength(4)
    })

    test('클리어는 NO PLAY 와 FAILED 가 아닌 모든 램프다', () => {
        const entries = CLEAR_LAMPS.map((lamp, index) => createTableEntry(`d${index.toString(16)}`, '1', lamp))
        const records = Object.fromEntries(
            entries.flatMap(({ md5 }, index) => {
                const lamp = CLEAR_LAMPS[index]
                return lamp === undefined || lamp === 'NoPlay' ? [] : [[md5, createTableRecord(lamp, 100)]]
            }),
        )
        const list = (lamp: TableFilterState['lamp']) => listTitles(filter({ lamp }, records, [{ level: '1', entries }]))

        expect(list('cleared')).toEqual(CLEAR_LAMPS.filter((lamp) => lamp !== 'NoPlay' && lamp !== 'Failed'))
        expect(list('unclear')).toEqual(['NoPlay', 'Failed'])
        expect(list('failed')).toEqual(['Failed'])
        expect(list('easy')).toEqual(CLEAR_LAMPS.slice(CLEAR_LAMPS.indexOf('Easy')))
    })

    test('레벨 안에서 곡명, 낮은 램프, 낮은 달성률로 늘어놓는다', () => {
        expect(listTitles(filter({ sort: 'title', to: '1' }))).toEqual([ALPHA.title, WIDE.title, ZETA.title])
        expect(listTitles(filter({ sort: 'lamp', to: '1' }, RECORDS))).toEqual([WIDE.title, ALPHA.title, ZETA.title])
        expect(listTitles(filter({ sort: 'rate', to: '1' }, RECORDS))).toEqual([WIDE.title, ALPHA.title, ZETA.title])
        expect(listTitles(filter({ sort: 'rate', to: '1' }))).toEqual([ZETA.title, ALPHA.title, WIDE.title])
    })
})

test('램프는 좋은 것부터 세고 기록이 없는 곡은 NO PLAY 로 센다', () => {
    const progress = getTableProgress([ZETA, ALPHA, WIDE], RECORDS)

    expect(progress.played).toBe(2)
    expect(progress.lamps[0]?.lamp).toBe('Max')
    expect(progress.lamps.at(-1)).toEqual({ lamp: 'NoPlay', assistGrade: 0, count: 1 })
    expect(summarizeTableRecords(RECORDS, 3)).toEqual(progress)
})
