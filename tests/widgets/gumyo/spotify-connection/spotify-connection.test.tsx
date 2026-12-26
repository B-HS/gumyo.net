import { afterEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import * as navigation from 'next/navigation'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'

const PATHNAME = '/manage/connections/spotify'

mock.module('next/navigation', () => ({
    ...navigation,
    usePathname: () => PATHNAME,
    useRouter: () => ({ push: mock(), replace: mock() }),
}))
const toast = setUpFakeToast()

const { createSpotifyConnectUrl } = await import('@widgets/gumyo/spotify-connection/spotify-account-url')
const { SpotifyConnection } = await import('@widgets/gumyo/spotify-connection/spotify-connection.client')

const TIMESTAMP = '2026-12-25T01:00:00.000Z'
const ACCOUNT = {
    id: 3,
    spotifyUserId: 'listener',
    displayName: '거실',
    email: 'listener@example.com',
    isActive: true,
    isLinked: true,
    keyCount: 2,
    widgetTokenCount: 1,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
}
const COUNTS = {
    apiTokens: 0,
    weatherKeys: 0,
    spotifyKeys: 2,
    widgetTokens: 1,
    spotifyAccounts: 1,
    events: 0,
    calendarGroups: 0,
    folders: 0,
    assets: 0,
    resumes: 0,
}
const TRACK = { name: '새벽', artist: '가수', album: '음반', albumArt: null, externalUrl: null, durationMs: 1000, progressMs: 10 }

type OpenOptions = { accounts?: (typeof ACCOUNT)[]; isConfigured?: boolean; hasPlayingFailed?: boolean }

const openScreen = async ({ accounts = [ACCOUNT], isConfigured = true, hasPlayingFailed = false }: OpenOptions = {}) => {
    let rows = accounts
    const calls = stubHub(({ method, path }) => {
        if (path === '/api/me/overview')
            return createDataResponse({
                services: { ai: { isConfigured }, spotify: { isConfigured }, googleMail: { isConfigured } },
                ai: [],
                mail: [],
                drive: { used: 0, total: 0 },
                counts: COUNTS,
                expiring: [],
            })
        if (path.startsWith('/api/spotify/now-playing')) {
            if (!hasPlayingFailed) return createDataResponse({ isPlaying: true, track: TRACK, lastPlayedAt: null })
            rows = rows.map((row) => ({ ...row, isLinked: false }))
            return createErrorResponse(502, 'SPOTIFY_API_ERROR', 'failed')
        }
        if (method === 'DELETE') {
            rows = []
            return createDataResponse({ deleted: true })
        }
        if (method === 'PATCH') return createDataResponse({ updated: true })
        return createDataResponse(rows)
    })
    render(
        <TooltipProvider>
            <SpotifyConnection />
        </TooltipProvider>,
        { wrapper: createQueryWrapper(new QueryClient({ defaultOptions: { queries: { retry: false } } })) },
    )
    await waitFor(() => expect(screen.queryByLabelText('계정 불러오는 중') === null).toBe(true))
    return {
        getChanges: () => calls.filter(({ method }) => method !== 'GET').map(({ method, path, body }) => ({ method, path, body })),
        countReads: () => calls.filter(({ path }) => path === '/api/spotify/now-playing?accountId=3').length,
    }
}

const chooseMenu = async (label: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: '거실 메뉴' }), { key: 'Enter' })
    fireEvent.click(await screen.findByRole('menuitem', { name: label }))
}

afterEach(() => {
    mock.restore()
    window.history.replaceState(null, '', '/')
})

test('끄기 전에 묻고 원하는 값을 보낸다', async () => {
    const { getChanges } = await openScreen()

    fireEvent.click(screen.getByRole('switch', { name: '거실 사용' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('이 계정의 키와 위젯이 모두 멈춥니다.')
    expect(getChanges()).toEqual([])

    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: '끄기' })))
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalledWith('계정을 껐습니다. 키와 위젯이 멈췄습니다.'))
    expect(getChanges()).toEqual([{ method: 'PATCH', path: '/api/spotify/accounts/3', body: { isActive: false } }])
})

test('이름을 비우면 null 을 보낸다', async () => {
    const { getChanges } = await openScreen()

    await chooseMenu('이름 바꾸기')
    const input = await screen.findByRole<HTMLInputElement>('textbox', { name: '이름' })
    fireEvent.change(input, { target: { value: '  ' } })
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '저장' })))

    await waitFor(() => expect(getChanges()).toEqual([{ method: 'PATCH', path: '/api/spotify/accounts/3', body: { displayName: null } }]))
})

test('연동을 끊기 전에 함께 사라지는 수를 알리고, 취소하면 보내지 않는다', async () => {
    const { getChanges } = await openScreen()

    await chooseMenu('연동 끊기')
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('키 2개와 위젯 1개도 함께 사라집니다.')
    fireEvent.click(within(dialog).getByRole('button', { name: '취소' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog') === null).toBe(true))
    expect(getChanges()).toEqual([])

    await chooseMenu('연동 끊기')
    await act(async () => fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '연동 끊기' })))
    await screen.findByText('연결한 Spotify 계정이 없습니다')
    expect(getChanges()).toEqual([{ method: 'DELETE', path: '/api/spotify/accounts/3', body: undefined }])
})

test('지금 듣는 곡은 한 번 읽고 버튼을 누르면 다시 읽는다', async () => {
    const { countReads } = await openScreen()

    await screen.findByText('새벽')
    expect(countReads()).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: '지금 듣는 곡 다시 읽기' }))
    await waitFor(() => expect(countReads()).toBe(2))
})

test('곡을 읽다가 연결이 끊긴 것을 알면 계정은 그대로 두고 다시 연결하라고 알린다', async () => {
    await openScreen({ hasPlayingFailed: true })

    await screen.findByText('연결이 끊겼습니다. 다시 연결하세요.')
    expect(screen.getByRole('switch', { name: '거실 사용' })).toBeDefined()
    expect(screen.getByText('끊김')).toBeDefined()
})

test('설정되지 않았으면 연결 버튼을 막고 안내한다', async () => {
    await openScreen({ isConfigured: false })

    await screen.findByText('지금은 Spotify 를 연결할 수 없습니다')
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Spotify 연결' }).disabled).toBe(true)
})

test.each([
    ['SPOTIFY_OAUTH_EXCHANGE_FAILED', 'Spotify 가 연결을 거절했습니다.'],
    ['SPOTIFY_OAUTH_ACCOUNT_TAKEN', '이미 다른 사용자가 연결한 Spotify 계정입니다.'],
])('연결이 %s 로 끝나면 이유를 알리고 주소에서 지운다', async (code, message) => {
    window.history.replaceState(null, '', `${PATHNAME}?error=${code}`)
    await openScreen()

    expect(toast.showError.mock.calls).toEqual([[message]])
    expect(window.location.search).toBe('')
})

test('돌아올 곳을 절대 주소로 보낸다', () => {
    const url = new URL(createSpotifyConnectUrl('https://gumyo.net'))

    expect(url.pathname).toBe('/api/spotify/accounts/connect')
    expect(url.searchParams.get('redirect')).toBe(`https://gumyo.net${PATHNAME}`)
})
