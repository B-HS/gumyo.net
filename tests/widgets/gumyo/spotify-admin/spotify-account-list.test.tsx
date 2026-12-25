import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { stubHub } from '@tests/support/stub-hub'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => '/admin/spotify/accounts',
    useRouter: () => ({ push: mock(), replace: mock() }),
}))

const { spotifyAccountListQuerySchema } = await import('@entities/gumyo/spotify/spotify.schema')
const { parseListQuery } = await import('@shared/gumyo/lib/list-query')
const { SpotifyAccountList } = await import('@widgets/gumyo/spotify-admin/spotify-account-list.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const ACCOUNT = {
    id: 3,
    userId: 'user-1',
    userEmail: 'member@example.com',
    spotifyUserId: 'listener',
    displayName: null,
    email: null,
    isActive: false,
    isLinked: false,
    keyCount: 2,
    widgetTokenCount: 1,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}

afterEach(() => mock.restore())

test('주소의 조건으로 읽고, 키와 위젯의 수가 그 계정으로 거른 탭을 연다', async () => {
    const calls = stubHub(() => Response.json({ success: true, data: [ACCOUNT], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } }))
    render(
        <TooltipProvider>
            <SpotifyAccountList query={parseListQuery(spotifyAccountListQuerySchema, 'q=member&isActive=false')} canOpenUsers={false} />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )

    const keyLink = await screen.findByRole('link', { name: 'listener 키 2개' })
    expect(keyLink.getAttribute('href')).toBe('/admin/spotify/keys?accountId=3')
    expect(screen.getByRole('link', { name: 'listener 위젯 1개' }).getAttribute('href')).toBe('/admin/spotify/widget-tokens?accountId=3')
    expect(screen.getByText('끊김').textContent).toBe('끊김')

    const [path, search] = calls[0]?.path.split('?') ?? []
    expect(path).toBe('/api/spotify/admin/accounts')
    expect(Object.fromEntries(new URLSearchParams(search))).toEqual({ q: 'member', isActive: 'false', page: '1' })
})
