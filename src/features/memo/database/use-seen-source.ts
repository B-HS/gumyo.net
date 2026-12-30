'use client'

import { useQuery } from '@tanstack/react-query'
import type { MemoSource } from '@entities/memo/database/database.schema'
import { hubValuesQueryOptions, keptValuesQueryOptions, rowValuesQueryOptions } from '@entities/memo/database/hub-values.query'
import { createMadeReader, type HubValues, listHubProperties } from '@entities/memo/database/made-values'
import type { MemoPageMap } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'

const NO_VALUES: HubValues = new Map()

/** Goes up with every change that the hub knows of. What the hub works out can be another one from then on. */
const findLastSeq = (pages: MemoPageMap) => [...pages.values()].reduce((last, { seq }) => Math.max(last, seq), 0)

const useHubState = (source: MemoSource | undefined) => {
    const { pages, sources, waitingCount } = useMemoState()
    const propertyIds = source === undefined ? [] : listHubProperties(sources, source).map(({ id }) => id)
    return { pages, sources, propertyIds, version: findLastSeq(pages), isSettled: waitingCount === 0 }
}

/** The last answers that this device has seen, while the hub has given none yet or cannot be reached. */
const useKeptValues = (sourceId: string, isNeeded: boolean) => {
    const { hubValues } = useMemoStore()
    const { data } = useQuery({ ...keptValuesQueryOptions(sourceId, hubValues.read), enabled: isNeeded })
    return isNeeded ? (data ?? NO_VALUES) : NO_VALUES
}

/** A source and its rows with what rollups and formulas come to. While the hub works something out again, the last answer stays. */
export const useSeenSource = (source: MemoSource | undefined, rows: readonly MemoPage[]) => {
    const { pages, sources, propertyIds, version, isSettled } = useHubState(source)
    const { hubValues } = useMemoStore()
    const { data } = useQuery({
        ...hubValuesQueryOptions(source?.id ?? '', propertyIds, version, hubValues.update),
        enabled: propertyIds.length > 0 && isSettled,
        placeholderData: (former) => former,
    })
    const kept = useKeptValues(source?.id ?? '', propertyIds.length > 0 && data === undefined)
    if (source === undefined) return { source, rows }

    const reader = createMadeReader(pages, sources, data ?? kept)
    return { source: reader.seeSource(source), rows: rows.map((page) => reader.fillRow(source, page)) }
}

/** The same for one row that is open by itself. */
export const useSeenRow = (source: MemoSource, page: MemoPage) => {
    const { pages, sources, propertyIds, version, isSettled } = useHubState(source)
    const { hubValues } = useMemoStore()
    const { data } = useQuery({
        ...rowValuesQueryOptions(source.id, page.id, version, hubValues.update),
        enabled: propertyIds.length > 0 && isSettled,
        placeholderData: (former) => former,
    })
    const kept = useKeptValues(source.id, propertyIds.length > 0 && data === undefined)
    const reader = createMadeReader(pages, sources, data === undefined ? kept : new Map([[page.id, data]]))
    return { source: reader.seeSource(source), page: reader.fillRow(source, page) }
}
