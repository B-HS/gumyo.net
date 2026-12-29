'use client'

import { z } from 'zod'
import { useStoredValue, writeStoredValue } from '@shared/hooks/use-stored-value'
import { parseStoredJson } from '@shared/lib/parse-stored-json'

const STORAGE_KEY = 'memo-folded-rows'
/** The oldest ones open again, so that rows that are long gone do not pile up. */
const LIMIT = 500
const rowIdsSchema = z.array(z.string())

/** The rows whose parts are not shown. This browser remembers them. */
export const useFoldedRows = () => {
    const rowIds = parseStoredJson(useStoredValue(STORAGE_KEY), rowIdsSchema) ?? []
    const foldedIds: ReadonlySet<string> = new Set(rowIds)

    const write = (next: readonly string[]) => void writeStoredValue(STORAGE_KEY, JSON.stringify(next.slice(-LIMIT)))
    const unfold = (rowId: string) => foldedIds.has(rowId) && write(rowIds.filter((id) => id !== rowId))
    const toggle = (rowId: string) => (foldedIds.has(rowId) ? unfold(rowId) : write([...rowIds, rowId]))

    return { foldedIds, toggle, unfold }
}
