import type { TableSnapshotEntry, TableSnapshotLevel, TableSnapshotRecord } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import type { LampCount } from '@features/rbms/lamp/lamp-stack-bar'
import { createSearch } from '@shared/lib/search-params'
import {
    CLEAR_LAMPS,
    type ClearLamp,
    DISPLAY_LAMPS,
    displayLampRank,
    isSameDisplayLamp,
    type LampWithGrade,
    MIN_CLEAR_LAMP,
    NO_ASSIST_GRADE,
} from '@shared/rbms/constants/clear-lamp'
import { getMaxExScore } from '@shared/rbms/lib/format'
import { getLevelAnchorId } from '@shared/rbms/lib/level-anchor-id'

const TABLE_FILTER_PARAM = { QUERY: 'q', FROM: 'from', TO: 'to', LAMP: 'lamp', SORT: 'sort' } as const

type LampFilterDefinition = { value: string; min?: ClearLamp; max?: ClearLamp }

export const TABLE_LAMP_FILTERS = [
    { value: 'all' },
    { value: 'noplay', max: 'NoPlay' },
    { value: 'failed', min: 'Failed', max: 'Failed' },
    { value: 'unclear', max: 'Failed' },
    { value: 'cleared', min: MIN_CLEAR_LAMP },
    { value: 'easy', min: 'Easy' },
    { value: 'clear', min: 'Normal' },
    { value: 'hard', min: 'Hard' },
    { value: 'exhard', min: 'ExHard' },
    { value: 'fullcombo', min: 'FullCombo' },
] as const satisfies readonly LampFilterDefinition[]

type TableLampFilter = (typeof TABLE_LAMP_FILTERS)[number]['value']

export const TABLE_SORTS = [
    { value: 'table', needsRecords: false },
    { value: 'title', needsRecords: false },
    { value: 'lamp', needsRecords: true },
    { value: 'rate', needsRecords: true },
] as const

type TableSort = (typeof TABLE_SORTS)[number]['value']

export type TableFilterState = {
    query: string
    from: string | null
    to: string | null
    lamp: TableLampFilter
    sort: TableSort
}

export type TableRecordMap = Record<string, TableSnapshotRecord>

export const DEFAULT_TABLE_FILTER: TableFilterState = { query: '', from: null, to: null, lamp: 'all', sort: 'table' }

const TITLE_COLLATOR = new Intl.Collator('ja')
const MD5_PREFIX_PATTERN = /^[0-9a-f]{6,32}$/
const UNPLAYED_RATE = -1
const NO_PLAY: LampWithGrade = { lamp: 'NoPlay', assistGrade: NO_ASSIST_GRADE }

const isLampFilter = (value: string | null): value is TableLampFilter => TABLE_LAMP_FILTERS.some((filter) => filter.value === value)
const isTableSort = (value: string | null): value is TableSort => TABLE_SORTS.some((sort) => sort.value === value)

export const parseTableLampFilter = (value: string | null) => (isLampFilter(value) ? value : DEFAULT_TABLE_FILTER.lamp)
export const parseTableSort = (value: string | null) => (isTableSort(value) ? value : DEFAULT_TABLE_FILTER.sort)

const getLampRank = (lamp: ClearLamp) => CLEAR_LAMPS.indexOf(lamp)

/** Folds width and case so full-width and half-width spellings of a title match, the same rule the server search uses. */
const normalizeTableSearch = (value: string) => value.normalize('NFKC').toLowerCase().trim()

/** Swaps the two ends of a level range that was given the wrong way round. */
export const orderLevelRange = ({ from, to }: Pick<TableFilterState, 'from' | 'to'>, levels: readonly string[]) =>
    from !== null && to !== null && levels.indexOf(from) > levels.indexOf(to) ? { from: to, to: from } : { from, to }

/** Reads the filter from the address, dropping values that do not name a level, lamp filter or sort of this table. */
export const readTableFilter = (params: Pick<URLSearchParams, 'get'>, levels: readonly string[]): TableFilterState => {
    const readLevel = (name: string) => {
        const level = params.get(name)
        return level !== null && levels.includes(level) ? level : null
    }

    return {
        query: params.get(TABLE_FILTER_PARAM.QUERY) ?? '',
        ...orderLevelRange({ from: readLevel(TABLE_FILTER_PARAM.FROM), to: readLevel(TABLE_FILTER_PARAM.TO) }, levels),
        lamp: parseTableLampFilter(params.get(TABLE_FILTER_PARAM.LAMP)),
        sort: parseTableSort(params.get(TABLE_FILTER_PARAM.SORT)),
    }
}

/** Writes only the values that differ from the defaults, so the plain table keeps a clean address. */
export const createTableFilterSearch = ({ query, from, to, lamp, sort }: TableFilterState) =>
    createSearch({
        [TABLE_FILTER_PARAM.QUERY]: query.trim() === '' ? undefined : query,
        [TABLE_FILTER_PARAM.FROM]: from,
        [TABLE_FILTER_PARAM.TO]: to,
        [TABLE_FILTER_PARAM.LAMP]: lamp === DEFAULT_TABLE_FILTER.lamp ? undefined : lamp,
        [TABLE_FILTER_PARAM.SORT]: sort === DEFAULT_TABLE_FILTER.sort ? undefined : sort,
    })

/** Counts what a reader has chosen besides the search, which is shown on its own. */
export const countActiveTableFilters = ({ from, to, lamp, sort }: TableFilterState) =>
    [from !== null || to !== null, lamp !== DEFAULT_TABLE_FILTER.lamp, sort !== DEFAULT_TABLE_FILTER.sort].filter(Boolean).length

const getRecordLamp = (record: TableSnapshotRecord | undefined): LampWithGrade =>
    record ? { lamp: record.clear, assistGrade: record.assist_grade } : NO_PLAY

const getEntryLamp = ({ md5 }: TableSnapshotEntry, records: TableRecordMap) => getRecordLamp(records[md5])

const getEntryLampRank = (entry: TableSnapshotEntry, records: TableRecordMap) => {
    const { lamp, assistGrade } = getEntryLamp(entry, records)
    return displayLampRank(lamp, assistGrade)
}

const getEntryRate = ({ md5 }: TableSnapshotEntry, records: TableRecordMap) => {
    const record = records[md5]
    if (!record) return UNPLAYED_RATE

    const maxExScore = getMaxExScore(record.total_notes)
    return maxExScore === 0 ? 0 : record.ex_score / maxExScore
}

const isQueryMatch = ({ md5, title, artist }: TableSnapshotEntry, needle: string) =>
    needle === '' ||
    (MD5_PREFIX_PATTERN.test(needle) && md5.startsWith(needle)) ||
    normalizeTableSearch(title).includes(needle) ||
    normalizeTableSearch(artist).includes(needle)

const isLampMatch = (lamp: ClearLamp, filter: TableLampFilter) => {
    const definition: LampFilterDefinition | undefined = TABLE_LAMP_FILTERS.find(({ value }) => value === filter)
    const rank = getLampRank(lamp)
    if (definition?.min && rank < getLampRank(definition.min)) return false
    return !(definition?.max && rank > getLampRank(definition.max))
}

const sortEntries = (entries: TableSnapshotEntry[], sort: TableSort, records: TableRecordMap | null) => {
    if (sort === 'title') return entries.toSorted((left, right) => TITLE_COLLATOR.compare(left.title, right.title))
    if (sort === 'lamp' && records) return entries.toSorted((left, right) => getEntryLampRank(left, records) - getEntryLampRank(right, records))
    if (sort === 'rate' && records) return entries.toSorted((left, right) => getEntryRate(left, records) - getEntryRate(right, records))
    return entries
}

type FilteredTableLevel = {
    level: string
    anchorId: string
    levelEntries: TableSnapshotEntry[]
    entries: TableSnapshotEntry[]
}

/**
 * Applies the search, level range, lamp filter and sort to the levels of a table.
 * The lamp filter and the sorts by record are ignored while `records` is `null`, which is the case for a visitor and while they are read.
 */
export const filterTableLevels = (levels: readonly TableSnapshotLevel[], filter: TableFilterState, records: TableRecordMap | null) => {
    const order = levels.map(({ level }) => level)
    const fromIndex = filter.from === null ? 0 : order.indexOf(filter.from)
    const toIndex = filter.to === null ? order.length - 1 : order.indexOf(filter.to)
    const needle = normalizeTableSearch(filter.query)
    const lampRecords = filter.lamp === DEFAULT_TABLE_FILTER.lamp ? null : records
    const isNarrowed = needle !== '' || lampRecords !== null

    return levels.flatMap(({ level, entries }, index): FilteredTableLevel[] => {
        if (index < fromIndex || index > toIndex) return []

        const matched = entries.filter(
            (entry) => isQueryMatch(entry, needle) && (lampRecords === null || isLampMatch(getEntryLamp(entry, lampRecords).lamp, filter.lamp)),
        )
        if (isNarrowed && matched.length === 0) return []

        return [{ level, anchorId: getLevelAnchorId(level, index), levelEntries: entries, entries: sortEntries(matched, filter.sort, records) }]
    })
}

/** Counts lamps from the best down to NO PLAY, so that a bar fills from its start like progress. */
const countLamps = (lamps: readonly LampWithGrade[]): LampCount[] =>
    DISPLAY_LAMPS.toReversed().map((displayed) => ({
        ...displayed,
        count: lamps.filter((candidate) => isSameDisplayLamp(candidate, displayed)).length,
    }))

/** Lamps of some charts of a table. A chart without a record counts as NO PLAY. */
export const getTableProgress = (entries: readonly TableSnapshotEntry[], records: TableRecordMap) => ({
    lamps: countLamps(entries.map((entry) => getEntryLamp(entry, records))),
    played: entries.filter(({ md5 }) => records[md5] !== undefined).length,
})

/** Lamps of a whole table from its records alone. The server sends only the records of the charts in the table. */
export const summarizeTableRecords = (records: TableRecordMap, total: number) => {
    const lamps = Object.values(records).map(getRecordLamp)
    const unplayed = Array.from({ length: Math.max(total - lamps.length, 0) }, () => NO_PLAY)

    return { lamps: countLamps([...lamps, ...unplayed]), played: lamps.length }
}
