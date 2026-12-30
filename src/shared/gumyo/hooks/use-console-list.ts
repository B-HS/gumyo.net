import { keepPreviousData, type QueryKey, useQuery, type UseQueryOptions } from '@tanstack/react-query'
import type { Pagination } from '@shared/api/api-envelope'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'

type ListAnswer<Row> = { data: Row[]; pagination: Pagination }

/**
 * Reads a page of a list whose conditions are in the address. The rows of the earlier address stay until the new ones have arrived.
 * An address behind the end of the list is replaced with the last page, and there are no rows until then.
 * @returns `footer` and `table`, the props of `ListFooter` and `ResourceTable`, and `firstRow`, which is missing while the rows belong to an earlier address
 */
export const useConsoleList = <Row, Key extends QueryKey>(
    options: UseQueryOptions<ListAnswer<Row>, Error, ListAnswer<Row>, Key>,
    { pathname, query }: ListAddress & { query: { page: number } },
) => {
    const { data, dataUpdatedAt, isError, isPlaceholderData, refetch } = useQuery({ ...options, placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(pathname, query, { page }),
    })

    const rows = isPastEnd ? undefined : data?.data

    return {
        rows,
        firstRow: isPlaceholderData ? undefined : data?.data[0],
        dataUpdatedAt,
        refetch,
        footer: { pathname, query, pagination: data?.pagination, hasFailed: isError },
        table: { pathname, query, rows, hasFailed: isError, isRefreshing: isPlaceholderData, onRetry: () => void refetch() },
    }
}
