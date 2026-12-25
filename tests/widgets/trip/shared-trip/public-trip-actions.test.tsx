import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { TripLikeState } from '@entities/trip/trip/trip.type'
import ja from '@shared/trip/messages/ja.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { setUpFakeToast } from '@tests/support/fake-toast'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ja, 'ja')
const mutate = mock()
const query = { ...(await import('@entities/trip/trip/trip.query')) }
mock.module('@entities/trip/trip/trip.query', () => ({ ...query, useToggleTripLike: () => ({ isPending: false, mutate }) }))

const { showError, showSuccess } = setUpFakeToast()
const { PublicTripActions } = await import('@widgets/trip/shared-trip/public-trip-actions')

const TRIP = { id: 'trip-1', owner: { id: 'user-1', name: '여행자', username: 'traveler', image: null } }
const SHARE_URL = 'https://trip.gumyo.net/ja/s/osaka'
const { tripViewer, tripEditor, community } = ja
const writeText = mock<(text: string) => Promise<void>>()

const renderActions = (isSignedIn: boolean, like: TripLikeState = { count: 3, liked: false }) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.LIKE(TRIP.id), like)
    render(<PublicTripActions trip={TRIP} sharePath='/s/osaka' shareUrl={SHARE_URL} isSignedIn={isSignedIn} />, {
        wrapper: createQueryWrapper(queryClient),
    })
}

const pressCopy = () => act(async () => void fireEvent.click(screen.getByRole('button', { name: tripViewer.copyShareLink })))

beforeEach(() => {
    mutate.mockReset()
    writeText.mockReset()
    writeText.mockResolvedValue()
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
})

describe('PublicTripActions', () => {
    test('화면의 쿼리를 빼고 이 언어의 공유 주소를 복사한다', async () => {
        window.history.replaceState(null, '', '/ja/s/osaka?view=info&utm_source=mail')
        renderActions(false)
        await pressCopy()

        expect(writeText.mock.calls).toEqual([[SHARE_URL]])
        expect(showSuccess).toHaveBeenCalledWith(tripEditor.share.copySuccess)
        window.history.replaceState(null, '', '/')
    })

    test('복사하지 못하면 알린다', async () => {
        writeText.mockRejectedValueOnce(new Error('denied'))
        renderActions(false)
        await pressCopy()

        expect(showError).toHaveBeenCalledWith(tripEditor.share.copyFailed)
    })

    test('비로그인의 좋아요는 이 언어의 여행으로 돌아오는 로그인 링크다', () => {
        renderActions(false)

        expect(screen.getByRole('link', { name: tripViewer.sharedSignIn }).getAttribute('href')).toBe('/ja/login?next=%2Fja%2Fs%2Fosaka')
        expect(screen.queryByRole('button', { name: community.counts.like })).toBeNull()
    })

    test('로그인하면 지금 상태의 반대를 보낸다', () => {
        renderActions(true, { count: 4, liked: true })
        const button = screen.getByRole('button', { name: community.counts.like })
        fireEvent.click(button)

        expect(button.getAttribute('aria-pressed')).toBe('true')
        expect(button.textContent).toBe('4')
        expect(mutate).toHaveBeenCalledWith(false)
    })
})
