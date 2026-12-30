import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { sessionQueryOptions } from '@entities/auth/session.query'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'
import { ArticleMemoButton } from '@widgets/trender/article-memo-button/article-memo-button.client'

const USER = { id: 'user-1', name: '홍길동', email: 'hong@example.com', image: null }

const start = (role: string | null) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(sessionQueryOptions().queryKey, role === null ? null : { user: { ...USER, role }, permissions: {} })
    const calls = stubHub(() => createDataResponse([]))
    render(
        <TooltipProvider>
            <ArticleMemoButton article={{ id: 7, title: '새 모델' }} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(queryClient) },
    )
    return calls
}

afterEach(() => {
    cleanup()
    mock.restore()
})

describe('기사를 메모로 보내는 버튼', () => {
    test.each<[string, string | null]>([
        ['로그인하지 않은 사람', null],
        ['메모 앱이 없는 사람', 'user'],
    ])('%s에게는 보이지 않는다', (_name, role) => {
        const calls = start(role)

        expect(screen.queryByRole('button')).toBeNull()
        expect(calls).toEqual([])
    })

    test('메모 앱을 쓰는 사람은 그 기사로 창을 연다', async () => {
        const calls = start('admin')
        await act(async () => fireEvent.click(screen.getByRole('button', { name: '메모로 보내기' })))

        expect(await screen.findByRole('dialog', { name: '메모로 보내기' })).toBeDefined()
        expect(calls.map(({ path, body }) => ({ path, body }))).toEqual([
            { path: '/api/memo/connections/query', body: { kind: 'article', targets: ['7'] } },
        ])
    })
})
