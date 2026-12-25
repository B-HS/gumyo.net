import { mock } from 'bun:test'
import { Column, getTableColumns, getTableName, is, Param, SQL, type Table } from 'drizzle-orm'

type Row = Record<string, unknown>
type Condition = { column: Column; values: unknown[] }

const readValues = (chunk: unknown): unknown[] => {
    if (Array.isArray(chunk)) return chunk.flatMap(readValues)
    return is(chunk, Param) ? [chunk.value] : []
}

const readConditions = (condition: SQL): Condition[] => {
    const chunks: unknown[] = condition.queryChunks
    const column = chunks.find((chunk) => is(chunk, Column))
    if (is(column, Column)) return [{ column, values: chunks.flatMap(readValues) }]
    return chunks.flatMap((chunk) => (is(chunk, SQL) ? readConditions(chunk) : []))
}

/**
 * Keeps the rows of the given tables in memory and answers the queries of the trip repositories. It knows `eq`, `inArray` and `and`.
 * It does not join: put the joined columns into the rows of the first table. It does not cascade and does not check keys.
 */
export const createFakeTripDb = () => {
    const rowsByTable = new Map<string, Row[]>()
    const read = (table: Table) => rowsByTable.get(getTableName(table)) ?? []
    const store = (table: Table, rows: Row[]) => rowsByTable.set(getTableName(table), rows)
    const createFilter = (table: Table, condition?: SQL) => {
        const keys = Object.entries(getTableColumns(table))
        const conditions = condition === undefined ? [] : readConditions(condition)
        return (row: Row) =>
            conditions.every(({ column, values }) => {
                const key = keys.find(([, item]) => item === column)?.[0]
                return key !== undefined && values.includes(row[key])
            })
    }
    const createResult = (rows: Row[]) => {
        const result = Object.assign(Promise.resolve(rows), { limit: (count: number) => createResult(rows.slice(0, count)), for: () => result })
        return result
    }

    const beforeUpdate = mock<(table: string, values: Row) => void>(() => {})
    const removedIds: unknown[] = []
    const tx = {
        select: () => ({
            from: (table: Table) => {
                const query = {
                    leftJoin: () => query,
                    innerJoin: () => query,
                    where: (condition: SQL) => createResult(read(table).filter(createFilter(table, condition))),
                }
                return query
            },
        }),
        insert: (table: Table) => ({
            values: async (row: Row) => {
                store(table, [...read(table), row])
            },
        }),
        update: (table: Table) => ({
            set: (values: Row) => ({
                where: async (condition: SQL) => {
                    beforeUpdate(getTableName(table), values)
                    const matches = createFilter(table, condition)
                    store(
                        table,
                        read(table).map((row) => (matches(row) ? { ...row, ...values } : row)),
                    )
                },
            }),
        }),
        delete: (table: Table) => ({
            where: async (condition: SQL) => {
                const matches = createFilter(table, condition)
                removedIds.push(
                    ...read(table)
                        .filter(matches)
                        .map((row) => row.id),
                )
                store(
                    table,
                    read(table).filter((row) => !matches(row)),
                )
            },
        }),
    }
    const getDb = mock(() => ({ ...tx, transaction: <Result>(run: (transaction: typeof tx) => Promise<Result>) => run(tx) }))

    return { getDb, beforeUpdate, removedIds, read, store }
}
