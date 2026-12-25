import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useToggleFollow, useUpdateMyProfile } = await import('@entities/iidx-rank/profile/profile.query')

const { showSuccess, showError } = setUpFakeToast()

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const HANDLE = 'other_player'
const INPUT = { name: '닉네임', handle: 'iidx_player', bio: '', isPublic: true, avatarKey: null }
const MY_PROFILE = { userId: VIEWER_ID, name: '닉네임', handle: 'iidx_player', bio: '', avatarKey: null, avatarUrl: null, isPublic: true }
const PROFILE = {
    handle: HANDLE,
    name: '상대',
    avatarUrl: null,
    isPublic: true,
    bio: '',
    followerCount: 1,
    followingCount: 0,
    playedCount: 0,
    isOwner: false,
    isFollowing: true,
    eamusement: null,
}
const PROFILE_KEYS = [IIDX_QUERY_KEY.PROFILE.ME, IIDX_QUERY_KEY.PROFILE.DETAIL('iidx_player'), IIDX_QUERY_KEY.PROFILE.DETAIL(HANDLE)]
const SAVED_KEYS = [...PROFILE_KEYS, IIDX_QUERY_KEY.USERS.LIST(1), IIDX_QUERY_KEY.BOARD.POSTS({ page: 1 })]

let queryClient: QueryClient

const readInvalidated = (keys: readonly (readonly unknown[])[]) => keys.map((queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated)

const updateProfile = async (response: Response) => {
    const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
    const { result } = renderHook(() => useUpdateMyProfile(VIEWER_ID), { wrapper: createQueryWrapper(queryClient) })
    await act(() => result.current.mutateAsync(INPUT).catch(() => undefined))

    return request.mock.calls
}

const toggleFollow = async (shouldFollow: boolean, response: Response) => {
    const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
    const { result } = renderHook(() => useToggleFollow(HANDLE), { wrapper: createQueryWrapper(queryClient) })
    await act(() => result.current.mutateAsync(shouldFollow).catch(() => undefined))

    return request.mock.calls
}

beforeEach(() => {
    queryClient = new QueryClient()
    SAVED_KEYS.forEach((queryKey) => queryClient.setQueryData(queryKey, {}))
})

afterEach(() => mock.restore())

test('프로필 저장은 화면의 사용자를 함께 보내고 이름이 나오는 조회를 모두 다시 읽게 한다', async () => {
    const [[url, init] = []] = await updateProfile(createDataResponse(MY_PROFILE))

    expect(url).toBe('/api/profiles/me')
    expect(init?.method).toBe('PATCH')
    expect(init?.body).toBe(JSON.stringify(INPUT))
    expect(new Headers(init?.headers).get('X-Viewer-Id')).toBe(VIEWER_ID)
    expect(readInvalidated(SAVED_KEYS)).toEqual(SAVED_KEYS.map(() => true))
    expect(showSuccess.mock.calls).toEqual([[ko.settings.saveSuccess]])
})

test('프로필을 저장하지 못한 이유는 폼이 보이므로 알림을 띄우지 않는다', async () => {
    await updateProfile(createErrorResponse(409, 'VIEWER_CHANGED', '계정이 바뀜'))

    expect(showSuccess).not.toHaveBeenCalled()
    expect(showError).not.toHaveBeenCalled()
    expect(readInvalidated(SAVED_KEYS)).toEqual(SAVED_KEYS.map(() => false))
})

test('팔로우하면 상대뿐 아니라 내 프로필의 팔로잉 수도 다시 읽게 한다', async () => {
    const [[url, init] = []] = await toggleFollow(true, createDataResponse(PROFILE))

    expect([init?.method, url]).toEqual(['PUT', `/api/profiles/${HANDLE}/follow`])
    expect(readInvalidated(PROFILE_KEYS)).toEqual([true, true, true])
    expect(showSuccess.mock.calls).toEqual([[ko.social.followSuccess]])
})

test('팔로우를 취소하면 취소했다고, 실패하면 바꾸지 못했다고 알린다', async () => {
    const [[, init] = []] = await toggleFollow(false, createDataResponse({ ...PROFILE, isFollowing: false }))
    expect(init?.method).toBe('DELETE')
    expect(showSuccess.mock.calls).toEqual([[ko.social.unfollowSuccess]])

    await toggleFollow(true, createErrorResponse(500, 'INTERNAL_ERROR', '실패'))
    expect(showError.mock.calls).toEqual([[ko.social.followError]])
})
