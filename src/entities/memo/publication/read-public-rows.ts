import type { PublicGroupKey, PublicRow, PublicRowGroup, PublicRows } from '@entities/memo/publication/public-database.schema'

/** What the hub is asked for: the first rows of a view, more of them, or more of one group. */
export type PublicRowsRequest = { limit: number; groupKeys?: readonly PublicGroupKey[]; cursor?: string | number }

const PAGE_SIZE = 100
const MAX_ROWS = 1000
const MAX_REQUESTS = 15

type Found = { rows: readonly PublicRow[]; next: readonly PublicRowsRequest[] }

const readGroup = ({ key, items, nextCursor, groups }: PublicRowGroup, above: readonly PublicGroupKey[]): Found => {
    const groupKeys = [...above, key]
    const inner = (groups ?? []).map((group) => readGroup(group, groupKeys))
    return {
        rows: [...items, ...inner.flatMap(({ rows }) => rows)],
        next: [...(nextCursor == null ? [] : [{ limit: PAGE_SIZE, groupKeys, cursor: nextCursor }]), ...inner.flatMap(({ next }) => next)],
    }
}

const readAnswer = ({ items, nextCursor, groups }: PublicRows, { groupKeys }: PublicRowsRequest): Found => {
    const found = (groups ?? []).map((group) => readGroup(group, []))
    const more = nextCursor == null ? [] : [{ limit: PAGE_SIZE, ...(groupKeys === undefined ? {} : { groupKeys }), cursor: nextCursor }]
    return { rows: [...items, ...found.flatMap(({ rows }) => rows)], next: [...more, ...found.flatMap(({ next }) => next)] }
}

/**
 * Reads the rows of a view one answer after the other, since the hub gives only some of them at a time and some of every group.
 * A row that is in several groups comes once. `isCut` says that there are more than anybody would read.
 */
export const readPublicRows = async (ask: (request: PublicRowsRequest) => Promise<PublicRows>) => {
    const rows = new Map<string, PublicRow>()
    let waiting: readonly PublicRowsRequest[] = [{ limit: PAGE_SIZE }]
    let count = 0

    while (waiting.length > 0 && rows.size < MAX_ROWS && count < MAX_REQUESTS) {
        const [request, ...rest] = waiting
        if (request === undefined) break
        const found = readAnswer(await ask(request), request)
        found.rows.forEach((row) => rows.set(row.id, rows.get(row.id) ?? row))
        waiting = [...rest, ...found.next]
        count += 1
    }
    return { rows: [...rows.values()], isCut: waiting.length > 0 }
}
