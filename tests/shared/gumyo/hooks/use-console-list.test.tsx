import { beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient, queryOptions } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'

const replace = mock()
const router = { replace }

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

const { useConsoleList } = await import('@shared/gumyo/hooks/use-console-list')

const PATHNAME = '/admin/users'
const TOTAL_PAGES = 2

const createAnswer = (page: number) => ({
    data: page > TOTAL_PAGES ? [] : [{ id: page }],
    pagination: { page, limit: 1, total: TOTAL_PAGES, totalPages: TOTAL_PAGES },
})

const renderList = (initialPage: number, readPage = async (page: number) => createAnswer(page)) =>
    renderHook(
        (page: number) =>
            useConsoleList(queryOptions({ queryKey: ['users', page], queryFn: () => readPage(page) }), { pathname: PATHNAME, query: { page } }),
        { initialProps: initialPage, wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

beforeEach(() => replace.mockClear())

test('다음 쪽을 기다리는 동안 앞의 행을 두되 첫 행으로는 주지 않는다', async () => {
    const { promise, resolve } = Promise.withResolvers<void>()
    const { result, rerender } = renderList(1, async (page) => {
        if (page === 2) await promise
        return createAnswer(page)
    })
    await waitFor(() => expect(result.current.firstRow).toEqual({ id: 1 }))

    rerender(2)
    expect([result.current.table.rows, result.current.table.isRefreshing, result.current.firstRow]).toEqual([[{ id: 1 }], true, undefined])

    await act(async () => resolve())
    await waitFor(() => expect(result.current.firstRow).toEqual({ id: 2 }))
    expect(result.current.footer.pagination?.page).toBe(2)
    expect(replace).not.toHaveBeenCalled()
})

test('끝을 넘은 쪽은 행 없이 마지막 쪽 주소로 바꾼다', async () => {
    const { result } = renderList(9)

    await waitFor(() => expect(replace.mock.calls).toEqual([[`${PATHNAME}?page=${TOTAL_PAGES}`, { scroll: false }]]))
    expect(result.current.table.rows).toBeUndefined()
})

test('읽지 못하면 표와 쪽 막대에 함께 알린다', async () => {
    const { result } = renderList(1, async () => {
        throw new Error('network')
    })

    await waitFor(() => expect([result.current.table.hasFailed, result.current.footer.hasFailed]).toEqual([true, true]))
})
