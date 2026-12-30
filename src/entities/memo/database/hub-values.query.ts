import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { databaseApi } from '@entities/memo/database/database.api'
import type { HubValues } from '@entities/memo/database/made-values'
import type { MemoValues } from '@entities/memo/database/value.schema'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

/** Rows after this stay without the results of formulas, so that one large table does not keep the hub busy. */
const MAX_ROWS = 1000
/** Formulas can depend on the time. */
const STALE_MS = 60_000
/** Only the last answers are worth keeping. */
const KEPT_MS = 60_000

const FIRST_CURSOR = ''

const readRows = async (sourceId: string, propertyIds: readonly string[], signal: AbortSignal): Promise<HubValues> => {
    const values = new Map<string, MemoValues>()
    const readFrom = async (cursor: string | null): Promise<void> => {
        const { items, nextCursor } = await databaseApi.queryRows(sourceId, propertyIds, cursor, signal)
        items.forEach((row) => values.set(row.id, row.values))
        if (nextCursor !== null && values.size < MAX_ROWS) await readFrom(nextCursor)
    }
    await readFrom(null)
    return values
}

type KeepValues = (sourceId: string, change: (values: HubValues) => HubValues) => Promise<void>

/**
 * What the hub has worked out for all rows of a source. `version` changes whenever the hub may come to something else.
 * `keep` stores it on this device, to be there without a connection.
 */
export const hubValuesQueryOptions = (sourceId: string, propertyIds: readonly string[], version: number, keep: KeepValues) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.HUB_VALUES(sourceId, propertyIds, version),
        queryFn: async ({ signal }) => {
            const values = await readRows(sourceId, propertyIds, signal)
            void keep(sourceId, () => values)
            return values
        },
        staleTime: STALE_MS,
        gcTime: KEPT_MS,
        retry: false,
    })

export const rowValuesQueryOptions = (sourceId: string, pageId: string, version: number, keep: KeepValues) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.ROW_VALUES(pageId, version),
        queryFn: async ({ signal }) => {
            const values = await databaseApi.readRow(pageId, signal)
            void keep(sourceId, (kept) => new Map([...kept, [pageId, values]]))
            return values
        },
        staleTime: STALE_MS,
        gcTime: KEPT_MS,
        retry: false,
    })

/** What this device still knows of an earlier time. It is read again whenever something needs it. */
export const keptValuesQueryOptions = (sourceId: string, read: (sourceId: string) => Promise<HubValues | null>) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.KEPT_VALUES(sourceId),
        queryFn: () => read(sourceId),
        networkMode: 'always',
        gcTime: 0,
        retry: false,
    })

/** Every row that a relation leads to, for one that has more than its row says. */
export const relatedRowsQueryOptions = (pageId: string, propertyId: string, version: number) =>
    infiniteQueryOptions({
        queryKey: MEMO_QUERY_KEY.RELATED_ROWS(pageId, propertyId, version),
        queryFn: ({ pageParam, signal }) => databaseApi.readRelated(pageId, propertyId, pageParam, signal),
        initialPageParam: FIRST_CURSOR,
        getNextPageParam: ({ nextCursor }) => nextCursor,
        staleTime: STALE_MS,
        gcTime: KEPT_MS,
        retry: false,
    })

/** Whether a formula is right, and what it comes to for one row. */
export const formulaCheckQueryOptions = (sourceId: string, expression: string, pageId: string | null) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.FORMULA_CHECK(sourceId, expression, pageId),
        queryFn: ({ signal }) => databaseApi.checkFormula({ sourceId, expression, pageId }, signal),
        staleTime: STALE_MS,
        gcTime: KEPT_MS,
        retry: false,
    })
