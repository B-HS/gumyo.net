import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { type HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { type ComponentProps, isValidElement, type ReactElement } from 'react'
import { ApiError } from '@shared/api/api-error'
import type { MemberRole } from '@shared/trip/constants/trip'
import en from '@shared/trip/messages/en.json'
import { EDITOR_TABS } from '@widgets/trip/trip-editor/trip-editor.constant'
import type { TripEditorWidgetProps } from '@widgets/trip/trip-editor/trip-editor-widget'
import { mockNextIntl } from '@tests/support/next-intl'
import { createHubTrip, TRIP_ID } from '@tests/support/trip/hub-trip'

const USER_ID = 'user-1'
const TRIP_TITLE = 'Secret trip'
const NOT_FOUND_ERROR = 'NEXT_HTTP_ERROR_FALLBACK;404'

const prefetchTripMembers = mock(async () => {})
const state: { isSignedIn: boolean; role: MemberRole | null } = { isSignedIn: true, role: 'owner' }
const getTripDetail = mock(async () => (state.role === null ? null : createHubTrip({ title: TRIP_TITLE, viewerRole: state.role })))

mockNextIntl(en, 'en')
mock.module('@entities/trip/auth/session.server', () => ({
    redirectToLogin: mock(),
    redirectToWelcome: mock(),
    getServerSession: async () => (state.isSignedIn ? { user: { id: USER_ID } } : null),
    requireUser: async () => {
        if (!state.isSignedIn) throw new Error('login')
        return { id: USER_ID }
    },
}))
mock.module('@entities/trip/trip/trip.server', () => ({ getTripDetail }))
mock.module('@entities/trip/trip/trip.prefetch', () => ({ prefetchTripMembers }))
mock.module('@shared/query/query-client', () => ({ getQueryClient: () => new QueryClient() }))
mock.module('@entities/trip/capabilities/capabilities.server', () => ({ getTripCapabilities: async () => ({ uploads: true, storageBaseUrl: null }) }))
mock.module('@widgets/trip/trip-editor/trip-editor-widget', () => ({ TripEditorWidget: () => null }))

const { default: TripEditPage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/trips/[tripId]/edit/page')

type PageElementProps = ComponentProps<typeof HydrationBoundary> & { children: ReactElement<TripEditorWidgetProps> }

const createProps = () => ({ params: Promise.resolve({ locale: 'en', tripId: TRIP_ID }), searchParams: Promise.resolve({}) })

beforeEach(() => {
    Object.assign(state, { isSignedIn: true, role: 'owner' })
    getTripDetail.mockClear()
    prefetchTripMembers.mockClear()
})

describe('TripEditPage', () => {
    test('볼 수 없는 여행은 404 이며 제목에 여행 이름이 없다', async () => {
        state.role = null

        expect(await generateMetadata(createProps())).toMatchObject({
            title: en.metadata.notFound.title,
            robots: { index: false, follow: false },
        })
        await expect((async () => TripEditPage(createProps()))()).rejects.toThrow(NOT_FOUND_ERROR)
        expect(prefetchTripMembers).not.toHaveBeenCalled()
    })

    test('보는 사람은 여행 보기로 보내고 제목에 여행 이름이 없다', async () => {
        state.role = 'viewer'

        expect(await generateMetadata(createProps())).toMatchObject({ title: en.metadata.notFound.title })
        await expect((async () => TripEditPage(createProps()))()).rejects.toMatchObject({
            digest: expect.stringContaining(`/en/trips/${TRIP_ID};`),
        })
    })

    test('비로그인은 상세를 읽지 않고 기본 제목이며 로그인으로 보낸다', async () => {
        state.isSignedIn = false

        expect(await generateMetadata(createProps())).toMatchObject({ title: en.metadata.tripEdit.title })
        await expect((async () => TripEditPage(createProps()))()).rejects.toThrow('login')
        expect(getTripDetail).not.toHaveBeenCalled()
    })

    test('hub 가 답하지 않으면 404 로 바꾸지 않는다', async () => {
        getTripDetail.mockRejectedValueOnce(new ApiError('SERVICE_UNAVAILABLE', 'error.internal', { status: 503 }))

        await expect((async () => TripEditPage(createProps()))()).rejects.toMatchObject({ status: 503 })
    })

    test.each([
        ['owner', 1],
        ['editor', 0],
    ] as const)('%s 에게 역할이 든 상세를 넘기고 멤버는 소유자일 때만 읽는다', async (role, memberReads) => {
        state.role = role

        expect(await generateMetadata(createProps())).toMatchObject({ title: expect.stringContaining(TRIP_TITLE), robots: { index: false } })
        const page = await TripEditPage(createProps())
        if (!isValidElement<PageElementProps>(page)) throw new Error('no page')

        expect(page.props.state?.queries[0]?.state.data).toMatchObject({ id: TRIP_ID, title: TRIP_TITLE, viewerRole: role })
        expect(page.props.children.props).toMatchObject({ tripId: TRIP_ID, isUploadEnabled: true })
        expect(page.props.children.props.tabs.map(({ id }) => id)).toEqual([...EDITOR_TABS])
        expect(prefetchTripMembers).toHaveBeenCalledTimes(memberReads)
    })
})
