import { queryOptions } from '@tanstack/react-query'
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

/** What the hub has worked out for all rows of a source. `version` changes whenever the hub may come to something else. */
export const hubValuesQueryOptions = (sourceId: string, propertyIds: readonly string[], version: number) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.HUB_VALUES(sourceId, propertyIds, version),
        queryFn: ({ signal }) => readRows(sourceId, propertyIds, signal),
        staleTime: STALE_MS,
        gcTime: KEPT_MS,
        retry: false,
    })

export const rowValuesQueryOptions = (pageId: string, version: number) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.ROW_VALUES(pageId, version),
        queryFn: ({ signal }) => databaseApi.readRow(pageId, signal),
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
