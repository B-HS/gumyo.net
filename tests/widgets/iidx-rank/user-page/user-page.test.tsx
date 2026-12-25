import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, FC } from 'react'
import { profileQueryOptions, profileRecordsQueryOptions } from '@entities/iidx-rank/profile/profile.query-options'
import ko from '@shared/iidx-rank/messages/ko.json'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const PROFILE = {
    handle: 'player',
    name: '홍길동',
    bio: '',
    avatarUrl: null,
    isPublic: true,
    followerCount: 3,
    followingCount: 0,
    playedCount: 1,
    isOwner: false,
    isFollowing: false,
    eamusement: null,
}
const VIEWER_ID = '00000000-0000-4000-8000-00000000000a'
const LinkStub: FC<ComponentProps<'a'>> = (props) => <a {...props} />

const request = mock<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>()
const originalFetch = globalThis.fetch
let search = ''

mockNextIntl(ko)
setUpFakeToast()
mock.module('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(search) }))
mock.module('@shared/i18n/navigation', () => ({ Link: LinkStub }))
mock.module('@entities/iidx-rank/auth/use-viewer-identity', () => ({
    useViewerIdentity: (viewerId: string | null) => ({ isAligned: true, viewerId }),
}))
mock.module('@widgets/iidx-rank/auth/auth-dialog', () => ({ AuthDialog: ({ open }: { open: boolean }) => (open ? <div role='dialog' /> : null) }))

const { UserPage } = await import('@widgets/iidx-rank/user-page/user-page')

const open = (initialUserId: string | null, profile: typeof PROFILE | null = PROFILE) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    if (profile) queryClient.setQueryData(profileQueryOptions('player').queryKey, profile)
    queryClient.setQueryData(profileRecordsQueryOptions('player').queryKey, { records: [] })
    render(<UserPage handle='player' initialUserId={initialUserId} />, { wrapper: createQueryWrapper(queryClient) })

    return queryClient
}

beforeEach(() => {
    search = ''
    window.history.replaceState(null, '', '/u/player')
    request.mockReset()
    globalThis.fetch = Object.assign(request, { preconnect: () => undefined })
})
afterEach(() => {
    globalThis.fetch = originalFetch
})

test('재조회가 실패해도 이미 보인 프로필을 지우지 않는다', async () => {
    request.mockImplementation(async () => createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
    const queryClient = open(null)
    await act(async () => queryClient.refetchQueries({ queryKey: profileQueryOptions('player').queryKey }))

    expect(queryClient.getQueryState(profileQueryOptions('player').queryKey)?.status).toBe('error')
    expect(screen.getByRole('heading', { level: 2, name: PROFILE.name })).toBeDefined()
    expect(screen.queryByRole('alert')).toBeNull()
})

test('처음부터 읽지 못하면 다시 시도할 수 있다', async () => {
    request.mockImplementationOnce(async () => createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
    request.mockImplementation(async () => createDataResponse(PROFILE))
    open(null, null)

    fireEvent.click(await screen.findByRole('button', { name: ko.common.retry }))
    expect(await screen.findByRole('heading', { level: 2, name: PROFILE.name })).toBeDefined()
})

test('비로그인 팔로우는 요청 없이 로그인 창을 연다', () => {
    open(null)
    fireEvent.click(screen.getByRole('button', { name: ko.social.follow }))

    expect(screen.getByRole('dialog')).toBeDefined()
    expect(request).not.toHaveBeenCalled()
})

test('로그인한 사람의 팔로우는 한 번만 보낸다', async () => {
    request.mockImplementation(async (input) =>
        createDataResponse(String(input).endsWith('/records') ? { records: [] } : { ...PROFILE, isFollowing: true }),
    )
    open(VIEWER_ID)
    fireEvent.click(screen.getByRole('button', { name: ko.social.follow }))

    await waitFor(() => expect(screen.getByRole('button', { name: ko.social.unfollow })).toBeDefined())
    expect(request.mock.calls.filter(([, init]) => init?.method === 'PUT')).toHaveLength(1)
})

test('내 비공개 프로필에는 배지와 설정 링크가 있다', () => {
    open(VIEWER_ID, { ...PROFILE, isPublic: false, isOwner: true })

    expect(screen.getByText(ko.profile.privateBadge)).toBeDefined()
    expect(screen.getByRole('link', { name: ko.profile.openSettings }).getAttribute('href')).toBe('/settings')
    expect(screen.queryByRole('button', { name: ko.social.follow })).toBeNull()
})

test('탭은 주소의 값을 따르고 바꾸면 기록을 하나 더한다', () => {
    search = 'tab=records'
    window.history.replaceState(null, '', '/u/player?tab=records&keep=1')
    const { length } = window.history
    open(null)

    expect(screen.getByRole('tab', { name: ko.profile.tabRecords }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText(ko.profile.recordsEmptyTitle)).toBeDefined()

    fireEvent.mouseDown(screen.getByRole('tab', { name: ko.profile.tabOverview }), { button: 0 })
    expect(window.location.search).toBe('?keep=1')
    expect(window.history.length).toBe(length + 1)
})
