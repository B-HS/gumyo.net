import { expect, test } from 'bun:test'
import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { FC } from 'react'
import { getQueryClient } from '@shared/query/query-client'
import { QueryProvider } from '@shared/query/query-provider'

const received: QueryClient[] = []

const ClientProbe: FC = () => {
    received.push(useQueryClient())
    return null
}

test('브라우저에서는 다시 열어도 같은 QueryClient 를 쓴다', () => {
    const tree = (
        <QueryProvider>
            <ClientProbe />
        </QueryProvider>
    )
    render(tree).unmount()
    render(tree)

    expect(new Set([...received, getQueryClient()]).size).toBe(1)
})

test('브라우저의 기본값은 60초와 재시도 한 번이다', () => {
    expect(getQueryClient().getDefaultOptions().queries).toEqual({ staleTime: 60_000, retry: 1 })
})
