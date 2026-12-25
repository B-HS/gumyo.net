import { expect, test } from 'bun:test'
import type { Chart } from '@entities/iidx-rank/catalog/catalog.dto'
import type { Record as ChartRecord } from '@entities/iidx-rank/checker/checker.dto'
import { countActiveFilters, filterCharts } from '@features/iidx-rank/checker-filters/filter-charts'
import { type CheckerView, DEFAULT_CHECKER_VIEW } from '@shared/iidx-rank/constants/checker'

const createChart = (id: string, values: Partial<Chart> = {}): Chart => ({
    id,
    title: id,
    difficulty: 'A',
    version: 'tricoro',
    normalRank: 'A',
    hardRank: 'S',
    normalPersonal: false,
    hardPersonal: false,
    ...values,
})

const createRecord = (chartId: string, lamp: ChartRecord['lamp']): [string, ChartRecord] => [
    chartId,
    { chartId, lamp, scoreGrade: null, exScore: null, missCount: null, source: 'manual', memo: '', updatedAt: '2026-12-25T00:00:00.000Z' },
]

const CHARTS = [
    createChart('Verflucht', { difficulty: 'L', normalRank: null }),
    createChart('AA', { hardRank: null, normalPersonal: true }),
    createChart('Mei', { version: 'SPADA', hardPersonal: true }),
]
const RECORDS = new Map([createRecord('Verflucht', 'HARD'), createRecord('AA', 'NO_PLAY')])

const filterIds = (changes: Partial<CheckerView>) =>
    filterCharts({ charts: CHARTS, recordsByChartId: RECORDS, view: { ...DEFAULT_CHECKER_VIEW, ...changes }, locale: 'ko' }).map(({ id }) => id)

test('조건이 없으면 모든 곡을 제목 순서로 준다', () => {
    expect(filterIds({})).toEqual(['AA', 'Mei', 'Verflucht'])
})

test.each<[string, Partial<CheckerView>, string[]]>([
    ['검색은 앞뒤 공백과 대소문자를 가리지 않는다', { search: '  VERF ' }, ['Verflucht']],
    ['난이도', { difficulty: 'L' }, ['Verflucht']],
    ['버전', { version: 'SPADA' }, ['Mei']],
    ['노멀 랭크', { rank: 'A' }, ['AA', 'Mei']],
    ['하드 랭크', { mode: 'hard', rank: 'S' }, ['Mei', 'Verflucht']],
    ['노멀의 미등록 랭크', { rank: 'none' }, ['Verflucht']],
    ['하드의 미등록 랭크', { mode: 'hard', rank: 'none' }, ['AA']],
    ['노멀의 개인차', { isPersonalOnly: true }, ['AA']],
    ['하드의 개인차', { mode: 'hard', isPersonalOnly: true }, ['Mei']],
    ['기록이 없거나 미플레이인 곡', { isUnplayedOnly: true }, ['AA', 'Mei']],
    ['여러 조건은 모두 맞아야 한다', { rank: 'A', isUnplayedOnly: true, version: 'tricoro' }, ['AA']],
    ['맞는 곡이 없다', { difficulty: 'H' }, []],
])('%s', (_name, changes, expected) => {
    expect(filterIds(changes)).toEqual(expected)
})

test('공백뿐인 검색과 게이지는 적용된 필터로 세지 않는다', () => {
    expect(countActiveFilters({ ...DEFAULT_CHECKER_VIEW, mode: 'hard', search: ' ' })).toBe(0)
    expect(
        countActiveFilters({
            mode: 'normal',
            search: 'a',
            difficulty: 'L',
            version: 'SPADA',
            rank: 'none',
            isPersonalOnly: true,
            isUnplayedOnly: true,
        }),
    ).toBe(6)
})
