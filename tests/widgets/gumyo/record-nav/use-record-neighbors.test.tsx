import { expect, mock, test } from 'bun:test'
import { QueryClient, queryOptions } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { z } from 'zod'
import { createPagination } from '@tests/support/create-pagination'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { useRecordNeighbors } from '@widgets/gumyo/record-nav/use-record-neighbors'
import { pageParam, textParam } from '@shared/gumyo/lib/list-query'
import { getPageOffset } from '@shared/lib/pagination'

type Row = { id: number }

const LIMIT = 20
const TOTAL = 45
const LIST_PATH = '/admin/logs'
const LIST_KEY = ['logs']
const schema = z.object({ q: textParam, page: pageParam })

const createRows = (total = TOTAL): Row[] => Array.from({ length: total }, (_, index) => ({ id: index + 1 }))

const createDetailPath = (id: string | number) => `${LIST_PATH}/${id}`

const renderNeighbors = (initial: { recordId: string; listSearch: string | undefined }) => {
    const store = { rows: createRows() }
    const fetchPage = mock(async (page: number) => {
        const start = getPageOffset(page, LIMIT)
        return { data: store.rows.slice(start, start + LIMIT), pagination: createPagination({ page, limit: LIMIT, total: store.rows.length }) }
    })
    const createOptions = (query: z.output<typeof schema>) =>
        queryOptions({ queryKey: [...LIST_KEY, query], queryFn: () => fetchPage(query.page), staleTime: Infinity })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const view = renderHook(
        (props: typeof initial) =>
            useRecordNeighbors({ ...props, listPath: LIST_PATH, schema, createOptions, getId: ({ id }: Row) => id, createPath: createDetailPath }),
        { initialProps: initial, wrapper: createQueryWrapper(queryClient) },
    )
    return { ...view, store, fetchPage, queryClient, createOptions }
}

const createHref = (id: number, page: number) => `${LIST_PATH}/${id}?list=q%3Dkim${page === 1 ? '' : `%26page%3D${page}`}`

test.each([
    ['가운데 행', 5, 1, createHref(4, 1), createHref(6, 1), [1]],
    ['1쪽 첫 행', 1, 1, null, createHref(2, 1), [1]],
    ['1쪽 마지막 행', 20, 1, createHref(19, 1), createHref(21, 2), [1, 2]],
    ['2쪽 첫 행', 21, 2, createHref(20, 1), createHref(22, 2), [2, 1]],
    ['3쪽 마지막 행', 45, 3, createHref(44, 3), null, [3]],
])('%s의 이웃과 읽은 쪽', async (_, id, page, previous, next, pages) => {
    const { result, fetchPage } = renderNeighbors({ recordId: String(id), listSearch: `q=kim&page=${page}` })
    expect(result.current).toMatchObject({ previous: null, next: null, isPending: true })

    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current).toEqual({
        previous,
        next,
        position: { index: id, total: TOTAL },
        listHref: `${LIST_PATH}?q=kim${page === 1 ? '' : `&page=${page}`}`,
        isPending: false,
    })
    expect(fetchPage.mock.calls.flat()).toEqual(pages)
})

test('목록 없이 열면 읽지 않고, 그 쪽에 없는 번호면 비운다', async () => {
    const direct = renderNeighbors({ recordId: '5', listSearch: undefined })
    expect(direct.result.current).toEqual({ previous: null, next: null, position: null, listHref: LIST_PATH, isPending: false })
    expect(direct.fetchPage).not.toHaveBeenCalled()

    const missing = renderNeighbors({ recordId: '999', listSearch: 'page=1' })
    await waitFor(() => expect(missing.result.current.isPending).toBe(false))
    expect(missing.result.current).toMatchObject({ previous: null, next: null, position: null })
    expect(missing.fetchPage).toHaveBeenCalledTimes(1)
})

test('레코드가 조건에서 빠져도 이웃을 지키고, 쪽을 넘어간 다음 화면에서도 이어진다', async () => {
    const { result, rerender, store, queryClient, fetchPage } = renderNeighbors({ recordId: '20', listSearch: 'page=1' })
    await waitFor(() => expect(result.current.isPending).toBe(false))
    const before = result.current

    store.rows = store.rows.filter(({ id }) => id !== 20)
    await act(async () => queryClient.invalidateQueries({ queryKey: LIST_KEY }))
    expect(result.current).toEqual(before)

    rerender({ recordId: '21', listSearch: 'page=2' })
    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current.next).toBe(`${LIST_PATH}/22?list=page%3D2`)
    expect(fetchPage.mock.calls.flat().slice(0, 2)).toEqual([1, 2])
})

test('그사이 새 행이 들어와 쪽이 밀려도 지금 레코드를 이웃으로 주지 않는다', async () => {
    const { result, rerender, store, queryClient, createOptions } = renderNeighbors({ recordId: '1', listSearch: undefined })
    await act(async () => queryClient.prefetchQuery(createOptions({ q: undefined, page: 1 })))
    store.rows = [{ id: 0 }, ...store.rows]

    rerender({ recordId: '20', listSearch: 'page=1' })
    await waitFor(() => expect(result.current.next).toBe(`${LIST_PATH}/21?list=page%3D2`))
})

test('쪽이 없는 목록은 배열의 순서를 쓴다', async () => {
    const rows = createRows(3)
    const createOptions = () => queryOptions({ queryKey: ['mine'], queryFn: async () => rows })
    const { result } = renderHook(
        () =>
            useRecordNeighbors({
                recordId: 2,
                listSearch: 'page=1',
                listPath: LIST_PATH,
                schema: z.object({ q: textParam }),
                createOptions,
                getId: ({ id }: Row) => id,
                createPath: createDetailPath,
            }),
        { wrapper: createQueryWrapper(new QueryClient()) },
    )

    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current).toMatchObject({
        previous: `${LIST_PATH}/1?list=page%3D1`,
        next: `${LIST_PATH}/3?list=page%3D1`,
        position: { index: 2, total: 3 },
    })
})
