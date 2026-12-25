import { beforeEach, expect, mock, test } from 'bun:test'
import { renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'

const replace = mock()
const router = { replace }

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => router }))

const { useLastPage } = await import('@shared/gumyo/hooks/use-last-page')

const getHref = (page: number) => `/admin/users?page=${page}`

beforeEach(() => replace.mockClear())

test('끝을 넘은 쪽은 마지막 쪽 주소로 바꾼다', () => {
    const { result } = renderHook(() => useLastPage({ page: 9, totalPages: 3, getHref }))

    expect(result.current).toBe(true)
    expect(replace.mock.calls).toEqual([['/admin/users?page=3', { scroll: false }]])
})

test('마지막 행을 지워 쪽이 줄면 앞 쪽으로, 모두 없어지면 1쪽으로 간다', () => {
    const { rerender } = renderHook((totalPages: number) => useLastPage({ page: 2, totalPages, getHref }), { initialProps: 2 })
    expect(replace).not.toHaveBeenCalled()

    rerender(0)
    expect(replace.mock.calls).toEqual([['/admin/users?page=1', { scroll: false }]])
})

test('결과를 아직 모르면 옮기지 않는다', () => {
    const { result } = renderHook(() => useLastPage({ page: 9, totalPages: undefined, getHref }))

    expect(result.current).toBe(false)
    expect(replace).not.toHaveBeenCalled()
})
