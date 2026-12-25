import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { type HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { type ComponentProps, isValidElement, type ReactElement } from 'react'
import * as tripRepository from '@entities/trip/trip/trip.repository'
import type { MemberRole } from '@shared/trip/constants/trip'
import en from '@shared/trip/messages/en.json'
import { EDITOR_TABS } from '@widgets/trip/trip-editor/trip-editor.constant'
import type { TripEditorWidgetProps } from '@widgets/trip/trip-editor/trip-editor-widget'
import { mockNextIntl } from '@tests/support/next-intl'

const USER_ID = 'user-1'
const TRIP_ID = 'trip-1'
const TRIP_TITLE = 'Secret trip'
const NOT_FOUND_ERROR = 'NEXT_HTTP_ERROR_FALLBACK;404'

const findTripDetail = mock(async (id: string) => ({ id, title: TRIP_TITLE }))
const prefetchTripMembers = mock(async () => {})
const state: { isSignedIn: boolean; doesTripExist: boolean; role: MemberRole | null } = { isSignedIn: true, doesTripExist: true, role: 'owner' }

const findTripRow = async () =>
    state.doesTripExist
        ? {
              ownerId: state.role === 'owner' ? USER_ID : 'somebody-else',
              members: state.role === null || state.role === 'owner' ? [] : [{ role: state.role }],
          }
        : undefined

mockNextIntl(en, 'en')
mock.module('@entities/trip/auth/session.server', () => ({
    getServerSession: async () => (state.isSignedIn ? { user: { id: USER_ID } } : null),
    requireUser: async () => {
        if (!state.isSignedIn) throw new Error('login')
        return { id: USER_ID }
    },
}))
mock.module('@shared/trip/server/db/client', () => ({ getDb: () => ({ query: { trip: { findFirst: findTripRow } } }) }))
mock.module('@entities/trip/trip/trip.repository', () => ({ ...tripRepository, findTripDetail }))
mock.module('@entities/trip/trip/trip.prefetch', () => ({ prefetchTripMembers }))
mock.module('@shared/query/query-client', () => ({ getQueryClient: () => new QueryClient() }))
mock.module('@shared/trip/server/storage', () => ({ isStorageConfigured: () => true }))
mock.module('@widgets/trip/trip-editor/trip-editor-widget', () => ({ TripEditorWidget: () => null }))

const { default: TripEditPage, generateMetadata } = await import('@app/sites/trip/[locale]/(shell)/trips/[tripId]/edit/page')

type PageElementProps = ComponentProps<typeof HydrationBoundary> & { children: ReactElement<TripEditorWidgetProps> }

const createProps = () => ({ params: Promise.resolve({ locale: 'en', tripId: TRIP_ID }), searchParams: Promise.resolve({}) })

beforeEach(() => {
    Object.assign(state, { isSignedIn: true, doesTripExist: true, role: 'owner' })
    findTripDetail.mockClear()
    prefetchTripMembers.mockClear()
})

describe('TripEditPage', () => {
    test.each([
        ['없는 여행', false],
        ['남의 여행', true],
    ])('%s 은 상세를 읽지 않고 404 이며 제목에 여행 이름이 없다', async (_, doesTripExist) => {
        Object.assign(state, { doesTripExist, role: null })

        expect(await generateMetadata(createProps())).toMatchObject({
            title: en.metadata.notFound.title,
            robots: { index: false, follow: false },
        })
        await expect((async () => TripEditPage(createProps()))()).rejects.toThrow(NOT_FOUND_ERROR)
        expect(findTripDetail).not.toHaveBeenCalled()
        expect(prefetchTripMembers).not.toHaveBeenCalled()
    })

    test('보는 사람은 상세를 읽지 않고 여행 보기로 보낸다', async () => {
        state.role = 'viewer'

        await expect((async () => TripEditPage(createProps()))()).rejects.toMatchObject({
            digest: expect.stringContaining(`/en/trips/${TRIP_ID};`),
        })
        expect(findTripDetail).not.toHaveBeenCalled()
    })

    test('비로그인은 상세를 읽지 않고 기본 제목이며 로그인으로 보낸다', async () => {
        state.isSignedIn = false

        expect(await generateMetadata(createProps())).toMatchObject({ title: en.metadata.tripEdit.title })
        await expect((async () => TripEditPage(createProps()))()).rejects.toThrow('login')
        expect(findTripDetail).not.toHaveBeenCalled()
    })

    test.each([
        ['owner', 1],
        ['editor', 0],
    ] as const)('%s 에게 역할이 든 상세를 넘기고 멤버는 소유자일 때만 읽는다', async (role, memberReads) => {
        state.role = role

        expect(await generateMetadata(createProps())).toMatchObject({ title: expect.stringContaining(TRIP_TITLE), robots: { index: false } })
        const page = await TripEditPage(createProps())
        if (!isValidElement<PageElementProps>(page)) throw new Error('no page')

        expect(page.props.state?.queries[0]?.state.data).toEqual({ id: TRIP_ID, title: TRIP_TITLE, viewerRole: role })
        expect(page.props.children.props).toMatchObject({ tripId: TRIP_ID, isUploadEnabled: true })
        expect(page.props.children.props.tabs.map(({ id }) => id)).toEqual([...EDITOR_TABS])
        expect(prefetchTripMembers).toHaveBeenCalledTimes(memberReads)
    })
})
