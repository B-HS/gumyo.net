import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/spotify/keys',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { spotifyKeyListQuerySchema } = await import('@entities/gumyo/spotify/spotify.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { SpotifyKeyList } = await import('@widgets/gumyo/spotify-admin/spotify-key-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const KEY = {
    id: 5,
    userId: 'user-1',
    userEmail: 'member@example.com',
    spotifyAccountId: 3,
    accountName: 'listener',
    name: '거실',
    expiresAt: null,
    lastUsedAt: null,
    createdAt: TIMESTAMP,
}

const openList = async (revokeResponse: () => Response, canDelete = true) => {
    let keys = [KEY]
    const calls = stubHub(({ method }) => {
        if (method === 'DELETE') {
            keys = []
            return revokeResponse()
        }
        return Response.json({ success: true, data: keys, pagination: { page: 1, limit: 20, total: keys.length, totalPages: 1 } })
    })
    render(
        <TooltipProvider>
            <SpotifyKeyList query={parseListQuery(spotifyKeyListQuerySchema, 'accountId=3')} canDelete={canDelete} canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await screen.findByText('거실')
    return calls
}

const press = (name: string) => fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))

afterEach(() => mock.restore())

test('폐기는 묻고 보내며, 취소하면 보내지 않는다', async () => {
    const calls = await openList(() => createDataResponse({ id: KEY.id }))
    expect(screen.getByRole('link', { name: '계정 조건 빼기' }).getAttribute('href')).toBe('/admin/spotify/keys')

    fireEvent.click(screen.getByRole('button', { name: '거실 폐기' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('이 키를 쓰는 프로그램이 바로 멈춥니다.')
    press('취소')
    expect(calls.filter(({ method }) => method === 'DELETE')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: '거실 폐기' }))
    press('폐기')
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('키를 폐기했습니다.'))
    expect(calls.filter(({ method }) => method === 'DELETE').map(({ path }) => path)).toEqual(['/api/spotify/admin/keys/5'])
    await waitFor(() => expect(screen.queryByText('거실') === null).toBe(true))
})

test('이미 폐기된 키는 성공으로 알리지 않고 창을 닫은 뒤 목록을 다시 읽는다', async () => {
    await openList(() => createErrorResponse(404, 'NOT_FOUND', 'missing'))

    fireEvent.click(screen.getByRole('button', { name: '거실 폐기' }))
    press('폐기')
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(toast.showSuccess).not.toHaveBeenCalled()
    expect(toast.showError).toHaveBeenCalledWith('이미 폐기된 항목입니다.')
    await waitFor(() => expect(screen.queryByText('거실') === null).toBe(true))
})

test('폐기할 권한이 없으면 폐기 버튼이 없다', async () => {
    await openList(() => createDataResponse({ id: KEY.id }), false)

    expect(screen.queryAllByRole('button', { name: '거실 폐기' })).toHaveLength(0)
})
