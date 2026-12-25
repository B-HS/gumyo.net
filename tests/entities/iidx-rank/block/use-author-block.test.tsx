import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import ko from '@shared/iidx-rank/messages/ko.json'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

mockNextIntl(ko)

const { useAuthorBlock } = await import('@entities/iidx-rank/block/use-author-block')

const { showSuccess, showError } = setUpFakeToast()

const VIEWER_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_ID = '22222222-2222-4222-8222-222222222222'
const MY_PROFILE = { userId: VIEWER_ID, name: '나', handle: 'me_player', bio: '', avatarKey: null, avatarUrl: null, isPublic: true }
const ME = { handle: 'me_player' }
const OTHER = { handle: 'other_player' }

let queryClient: QueryClient

const renderAuthorBlock = (viewerId: string | null) => renderHook(() => useAuthorBlock(viewerId), { wrapper: createQueryWrapper(queryClient) }).result

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Number.POSITIVE_INFINITY } } })
})

afterEach(() => mock.restore())

describe('차단할 수 있는 사람', () => {
    test('로그인하면 남은 차단할 수 있고 나는 차단할 수 없다', () => {
        queryClient.setQueryData(IIDX_QUERY_KEY.PROFILE.ME, MY_PROFILE)
        const { canBlock } = renderAuthorBlock(VIEWER_ID).current

        expect(canBlock(OTHER)).toBe(true)
        expect(canBlock(ME)).toBe(false)
    })

    test('비로그인이면 남은 프로필이 있어도 차단할 수 없고 프로필을 조회하지 않는다', () => {
        const request = spyOn(globalThis, 'fetch')
        expect(renderAuthorBlock(null).current.canBlock(OTHER)).toBe(false)
        expect(request).not.toHaveBeenCalled()

        queryClient.setQueryData(IIDX_QUERY_KEY.PROFILE.ME, MY_PROFILE)
        expect(renderAuthorBlock(null).current.canBlock(OTHER)).toBe(false)
    })

    test('프로필을 아직 읽지 못했거나 앞 계정의 프로필이면 차단할 수 없다', () => {
        spyOn(globalThis, 'fetch').mockReturnValue(new Promise(() => undefined))
        expect(renderAuthorBlock(VIEWER_ID).current.canBlock(OTHER)).toBe(false)

        queryClient.setQueryData(IIDX_QUERY_KEY.PROFILE.ME, MY_PROFILE)
        expect(renderAuthorBlock(OTHER_ID).current.canBlock(OTHER)).toBe(false)
    })
})

describe('차단', () => {
    const block = async (response: Response) => {
        queryClient.setQueryData(IIDX_QUERY_KEY.PROFILE.ME, MY_PROFILE)
        queryClient.setQueryData(IIDX_QUERY_KEY.BOARD.POSTS({ page: 1 }), {})
        const request = spyOn(globalThis, 'fetch').mockResolvedValue(response)
        const authorBlock = renderAuthorBlock(VIEWER_ID)
        const isBlocked = await act(() => authorBlock.current.block(OTHER.handle))

        return { isBlocked, calls: request.mock.calls }
    }

    test('차단하면 true 를 돌려주고 게시판을 다시 읽게 한다', async () => {
        const { isBlocked, calls } = await block(createDataResponse({ users: [] }))
        const [[url, init] = []] = calls

        expect(isBlocked).toBe(true)
        expect([init?.method, url]).toEqual(['PUT', '/api/blocks/other_player'])
        expect(queryClient.getQueryState(IIDX_QUERY_KEY.BOARD.POSTS({ page: 1 }))?.isInvalidated).toBe(true)
        expect(showSuccess.mock.calls).toEqual([[ko.board.blockSuccess]])
    })

    test('실패하면 false 를 돌려줘 확인 창이 닫히지 않게 한다', async () => {
        const { isBlocked } = await block(createErrorResponse(500, 'INTERNAL_ERROR', '차단 실패'))

        expect(isBlocked).toBe(false)
        expect(showSuccess).not.toHaveBeenCalled()
        expect(showError.mock.calls).toEqual([[ko.board.blockError]])
    })
})
