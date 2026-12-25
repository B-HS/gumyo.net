import { expect, mock, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { startTransition, useState } from 'react'

const HREF = '/article?tag=1'

const push = mock()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push }) }))

const { useSearchNavigation } = await import('@shared/hooks/use-search-navigation')

test('스크롤을 유지한 채 이동하고 끝날 때까지 대기 상태다', async () => {
    const { promise, resolve } = Promise.withResolvers<void>()
    const { result } = renderHook(() => {
        const [, setPage] = useState<Promise<void> | null>(null)
        push.mockImplementation(() =>
            startTransition(async () => {
                await promise
                setPage(null)
            }),
        )
        return useSearchNavigation()
    })
    expect(result.current.isPending).toBe(false)

    act(() => result.current.navigate(HREF))
    expect(push.mock.calls).toEqual([[HREF, { scroll: false }]])
    expect(result.current.isPending).toBe(true)

    await act(async () => resolve())
    expect(result.current.isPending).toBe(false)
})
