import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/spotify/widget-tokens',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { spotifyWidgetListQuerySchema } = await import('@entities/gumyo/spotify/spotify.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { SpotifyWidgetList } = await import('@widgets/gumyo/spotify-admin/spotify-widget-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const WIDGET = {
    id: 7,
    userId: 'user-1',
    userEmail: 'member@example.com',
    spotifyAccountId: 3,
    accountName: 'listener',
    name: '소개',
    isActive: true,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}

const openList = async ({ search = '', canWrite = true, reply }: { search?: string; canWrite?: boolean; reply?: Promise<unknown> } = {}) => {
    let isActive = true
    const { isActive: filter, ...query } = parseListQuery(spotifyWidgetListQuerySchema, search)
    const calls = stubHub(async ({ method, body }) => {
        if (method === 'PATCH') {
            await reply
            isActive = JSON.stringify(body) === JSON.stringify({ isActive: true })
            return createDataResponse({ id: WIDGET.id, isActive })
        }
        const widgets = [
            { ...WIDGET, isActive },
            { ...WIDGET, id: 8, name: null },
        ].filter((widget) => filter === undefined || widget.isActive === filter)
        return Response.json({ success: true, data: widgets, pagination: { page: 1, limit: 20, total: widgets.length, totalPages: 1 } })
    })
    render(
        <TooltipProvider>
            <SpotifyWidgetList query={{ ...query, isActive: filter }} canWrite={canWrite} canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText('소개')
    return () => calls.filter(({ method }) => method === 'PATCH').map(({ path, body }) => ({ path, body }))
}

const undo = () => act(async () => toast.showSuccess.mock.calls[0]?.[1].action.onClick())

afterEach(() => mock.restore())

test('끄면 묻지 않고 원하는 값을 보내며, 요청 중에는 그 스위치만 잠근다', async () => {
    const reply = Promise.withResolvers<unknown>()
    const getChanges = await openList({ reply: reply.promise })

    const toggle = screen.getByRole('switch', { name: '소개 사용' })
    fireEvent.click(toggle)
    await waitFor(() => expect(toggle.getAttribute('aria-busy')).toBe('true'))
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    fireEvent.click(toggle)
    expect(screen.getByRole('switch', { name: 'listener의 이름 없는 위젯 사용' }).hasAttribute('aria-busy')).toBe(false)

    await act(async () => reply.resolve(undefined))
    await waitFor(() => expect(toast.showSuccess.mock.calls[0]?.[0]).toBe('위젯을 껐습니다. 넣은 곳에 그림이 나오지 않습니다.'))
    expect(getChanges()).toEqual([{ path: '/api/spotify/admin/widget-tokens/7', body: { isActive: false } }])
})

test('끈 위젯이 조건에서 빠져 사라져도 되돌리기로 다시 켠다', async () => {
    const getChanges = await openList({ search: 'isActive=true' })

    fireEvent.click(screen.getByRole('switch', { name: '소개 사용' }))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('소개') === null).toBe(true)

    await undo()
    await waitFor(() => expect(toast.showSuccess).toHaveBeenLastCalledWith('위젯을 켰습니다.'))
    expect(getChanges().map(({ body }) => body)).toEqual([{ isActive: false }, { isActive: true }])
    expect((await screen.findByRole('switch', { name: '소개 사용' })).getAttribute('aria-checked')).toBe('true')
})

test('바꿀 권한이 없으면 스위치 대신 상태만 보인다', async () => {
    await openList({ canWrite: false })

    expect(screen.queryAllByRole('switch')).toHaveLength(0)
})
