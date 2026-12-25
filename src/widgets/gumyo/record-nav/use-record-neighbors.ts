'use client'

import { type DefaultError, type QueryKey, useQuery, type UseQueryOptions } from '@tanstack/react-query'
import { useState } from 'react'
import type { z } from 'zod'
import type { NeighborNavProps } from '@features/gumyo/neighbor-nav/neighbor-nav'
import type { Paginated } from '@shared/api/api-envelope'
import { createDetailHref, createListSearch, type ListQuery, parseListQuery } from '@shared/gumyo/lib/list-query'
import { getPageOffset } from '@shared/lib/pagination'

type RecordId = string | number

type RecordNeighborsOptions<Schema extends z.ZodType<ListQuery>, Item, Data extends Paginated<Item> | Item[], Key extends QueryKey> = {
    recordId: RecordId
    /** `list` value of the detail address. Leave it out when the viewer may not read the list. */
    listSearch: string | undefined
    listPath: string
    /** Schema of the list screen. */
    schema: Schema
    /** Query options of the list screen, so a list that was just open is not read again. */
    createOptions: (query: z.output<Schema>) => UseQueryOptions<Data, DefaultError, Data, Key>
    getId: (item: Item) => RecordId
    createPath: (id: RecordId) => string
}

type Neighbors = Pick<NeighborNavProps, 'previous' | 'next' | 'position'>

const NO_NEIGHBORS: Neighbors = { previous: null, next: null, position: null }

const readPage = <Item>(data: Paginated<Item> | Item[]) => {
    if (!Array.isArray(data)) return { items: data.data, ...data.pagination }
    return { items: data, page: 1, limit: data.length, total: data.length, totalPages: 1 }
}

/**
 * Finds the records before and after the open one in the list it was opened from.
 * A neighbor on another page is read with one more request, and its address names that page.
 * The first complete result stays while the record is open, even when a change takes the record out of the list.
 */
export const useRecordNeighbors = <Schema extends z.ZodType<ListQuery>, Item, Data extends Paginated<Item> | Item[], Key extends QueryKey>({
    recordId,
    listSearch,
    listPath,
    schema,
    createOptions,
    getId,
    createPath,
}: RecordNeighborsOptions<Schema, Item, Data, Key>) => {
    const [kept, setKept] = useState<{ key: string; neighbors: Neighbors } | null>(null)

    const hasList = listSearch !== undefined && listSearch !== ''
    const query = parseListQuery(schema, listSearch ?? '')
    const search = createListSearch(query)
    const key = `${recordId}${search}`
    const keptNeighbors = hasList && kept?.key === key ? kept.neighbors : null
    const isReading = hasList && keptNeighbors === null

    const createPageSearch = (page: number) => createListSearch({ ...query, page })
    const createPageOptions = (page: number) => createOptions(parseListQuery(schema, createPageSearch(page)))
    const createHref = (id: RecordId | undefined, pageSearch: string) => (id === undefined ? null : createDetailHref(createPath(id), pageSearch))

    const list = useQuery({ ...createOptions(query), enabled: isReading })
    const current = isReading && list.data !== undefined && !list.isPlaceholderData ? readPage<Item>(list.data) : null
    const ids = current?.items.map(getId) ?? []
    const index = ids.findIndex((id) => String(id) === String(recordId))
    const page = current?.page ?? 1
    const isPreviousPageNeeded = index === 0 && page > 1
    const isNextPageNeeded = current !== null && index !== -1 && index === ids.length - 1 && page < current.totalPages

    const previousPage = useQuery({ ...createPageOptions(page - 1), enabled: isPreviousPageNeeded })
    const nextPage = useQuery({ ...createPageOptions(page + 1), enabled: isNextPageNeeded })

    const readOutsideIds = ({ data, isPlaceholderData }: typeof list) =>
        data === undefined || isPlaceholderData
            ? []
            : readPage<Item>(data)
                  .items.map(getId)
                  .filter((id) => !ids.includes(id))

    const getNeighbors = (): Neighbors => {
        if (keptNeighbors !== null) return keptNeighbors
        if (current === null || index === -1) return NO_NEIGHBORS

        return {
            previous: isPreviousPageNeeded
                ? createHref(readOutsideIds(previousPage).at(-1), createPageSearch(page - 1))
                : createHref(ids[index - 1], search),
            next: isNextPageNeeded ? createHref(readOutsideIds(nextPage)[0], createPageSearch(page + 1)) : createHref(ids[index + 1], search),
            position: { index: getPageOffset(page, current.limit) + index + 1, total: current.total },
        }
    }

    const neighbors = getNeighbors()
    const isComplete =
        neighbors.position !== null && (!isPreviousPageNeeded || neighbors.previous !== null) && (!isNextPageNeeded || neighbors.next !== null)
    if (isReading && isComplete) setKept({ key, neighbors })

    return {
        ...neighbors,
        listHref: hasList ? `${listPath}${search}` : listPath,
        isPending: isReading && (list.isPending || (isPreviousPageNeeded && previousPage.isPending) || (isNextPageNeeded && nextPage.isPending)),
    }
}
