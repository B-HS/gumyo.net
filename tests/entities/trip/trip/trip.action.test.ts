import { beforeEach, expect, mock, test } from 'bun:test'
import type { DayInput, ScheduleKindInput, TripBasicsFormInput } from '@entities/trip/trip/trip.validate'
import type { TripTemplateInput } from '@shared/trip/lib/trip-template'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const TRIP_ID = '11111111-1111-4111-8111-111111111111'
const ITEM_ID = '22222222-2222-4222-8222-222222222222'
const OTHER_TRIP_ID = '33333333-3333-4333-8333-333333333333'
const USER_ID = 'user-1'
const SAVED = { ids: [ITEM_ID], updatedAt: '2026-12-25T00:00:00.000Z' }

type Role = 'owner' | 'editor' | 'viewer' | null

const access: { role: Role } = { role: null }
const store = {
    saveBookings: mock(async () => ({ ...SAVED, attachmentIds: [[ITEM_ID]] })),
    saveFlights: mock(async () => SAVED),
    saveInfoSections: mock(async () => ({ ...SAVED, blockIds: [[ITEM_ID]] })),
    saveLodgings: mock(async () => SAVED),
    saveSidebar: mock(async () => SAVED),
    saveTripBasics: mock(async () => SAVED),
    saveScheduleKinds: mock(async () => SAVED),
    saveDay: mock(async () => ({ id: ITEM_ID, facts: [], routes: [], scheduleItems: [], notes: [] })),
    deleteDay: mock(async () => {}),
    reorderDays: mock(async () => {}),
    setTripLike: mock(async () => ({ count: 1, liked: true })),
    inviteMember: mock(async () => ({ kind: 'invite', inviteId: ITEM_ID })),
    updateMemberRole: mock(async () => {}),
    removeMember: mock(async () => {}),
    removeInvite: mock(async () => {}),
    updateShareSettings: mock(async () => ({ slug: 'new-slug', isPublic: true })),
    createTrip: mock<(...args: unknown[]) => Promise<{ id: string }>>(async () => ({ id: TRIP_ID })),
    deleteTrip: mock(async () => {}),
    createTripFromTemplate: mock<(...args: unknown[]) => Promise<{ id: string }>>(async () => ({ id: TRIP_ID })),
    replaceTripFromTemplate: mock(async () => ({ id: TRIP_ID })),
    exportTripTemplate: mock(async () => ({ title: '오사카' })),
    setScheduleCheck: mock(async () => {}),
    setBookingCheck: mock(async () => {}),
    resetDayChecks: mock(async () => {}),
    upsertDayMemo: mock(async () => {}),
}
const requireUser = mock(async () => ({ id: USER_ID }))
const findTripShareSlug = mock(async (): Promise<string | null> => 'old-slug')
const findTripIsPublic = mock(async (): Promise<boolean | null> => false)
const findItemTripId = mock(async (): Promise<string | null> => TRIP_ID)
const revalidateTag = mock<(tag: string) => void>(() => {})
const findFirst = async () =>
    access.role === null
        ? undefined
        : { ownerId: access.role === 'owner' ? USER_ID : 'user-2', members: access.role === 'owner' ? [] : [{ role: access.role }] }

void mock.module('next/cache', () => ({ revalidateTag, revalidatePath: () => {}, unstable_cache: () => {} }))
void mock.module('next-intl/server', () => ({ getLocale: async () => 'ja' }))
void mock.module('@entities/trip/auth/session.server', () => ({ requireUser }))
void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => ({ query: { trip: { findFirst } } }) }))
void mock.module('@entities/trip/trip/trip-content.repository', () => store)
void mock.module('@entities/trip/trip/trip-kind.repository', () => store)
void mock.module('@entities/trip/trip/trip-day.repository', () => store)
void mock.module('@entities/trip/trip/trip-member.repository', () => store)
void mock.module('@entities/trip/trip/trip-template.repository', () => store)
void mock.module('@entities/trip/trip/trip-like.repository', () => ({ ...store, findTripIsPublic }))
void mock.module('@entities/trip/trip/trip-share.repository', () => ({ ...store, findTripShareSlug }))
void mock.module('@entities/trip/trip/trip.repository', () => ({ ...store, findTripDetail: mock(), findPublicTripBySlug: mock() }))
void mock.module('@entities/trip/user-state/user-state.repository', () => ({
    ...store,
    findBookingTripId: findItemTripId,
    findDayTripId: findItemTripId,
    findScheduleItemTripId: findItemTripId,
}))

const actions = await import('@entities/trip/trip/trip.action')
const userState = await import('@entities/trip/user-state/user-state.action')

const basics = {
    title: '오사카',
    destination: '오사카',
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    destinations: [{ countryCode: 'JP', city: '오사카' }],
} satisfies TripBasicsFormInput
const kind = { key: 'planned', label: '계획', legendLabel: '계획 일정' } satisfies ScheduleKindInput
const day = { date: '2026-10-01', shortLabel: '1일차', title: '도착' } satisfies DayInput
const template = basics satisfies TripTemplateInput

const listStoreCalls = () => Object.entries(store).flatMap(([name, item]) => (item.mock.calls.length > 0 ? [name] : []))
const listExpiredTags = () => revalidateTag.mock.calls.map(([tag]) => tag)

const OWNER_ACTIONS = {
    deleteTrip: () => actions.deleteTripAction(TRIP_ID),
    updateShareSettings: () => actions.updateShareSettingsAction(TRIP_ID, { isPublic: true, slug: 'new-slug' }),
    inviteMember: () => actions.inviteMemberAction(TRIP_ID, { email: 'a@example.com', role: 'viewer' }),
    updateMemberRole: () => actions.updateMemberRoleAction(TRIP_ID, 'user-3', 'editor'),
    removeMember: () => actions.removeMemberAction(TRIP_ID, 'user-3'),
    removeInvite: () => actions.removeInviteAction(TRIP_ID, ITEM_ID),
}
const EDITOR_ACTIONS = {
    saveTripBasics: () => actions.saveTripBasicsAction(TRIP_ID, basics),
    saveFlights: () => actions.saveFlightsAction(TRIP_ID, []),
    saveLodgings: () => actions.saveLodgingsAction(TRIP_ID, []),
    saveSidebar: () => actions.saveSidebarAction(TRIP_ID, { sidebarNote: '', links: [] }),
    saveScheduleKinds: () => actions.saveScheduleKindsAction(TRIP_ID, { kinds: [kind] }),
    saveBookings: () => actions.saveBookingsAction(TRIP_ID, []),
    saveInfoSections: () => actions.saveInfoSectionsAction(TRIP_ID, []),
    saveDay: () => actions.saveDayAction(TRIP_ID, day),
    deleteDay: () => actions.deleteDayAction(TRIP_ID, ITEM_ID),
    reorderDays: () => actions.reorderDaysAction(TRIP_ID, [ITEM_ID]),
    replaceTripFromTemplate: () => actions.importTripAction(TRIP_ID, template),
}
const VIEWER_ACTIONS = {
    exportTripTemplate: () => actions.exportTripAction(TRIP_ID),
    setTripLike: () => actions.toggleTripLikeAction(TRIP_ID, true),
    setScheduleCheck: () => userState.toggleScheduleCheckAction(TRIP_ID, ITEM_ID, true),
    setBookingCheck: () => userState.toggleBookingCheckAction(TRIP_ID, ITEM_ID, true),
    resetDayChecks: () => userState.resetDayChecksAction(TRIP_ID, ITEM_ID),
    upsertDayMemo: () => userState.saveDayMemoAction(TRIP_ID, ITEM_ID, '메모'),
}

beforeEach(() => {
    for (const item of Object.values(store)) item.mockClear()
    revalidateTag.mockClear()
    requireUser.mockResolvedValue({ id: USER_ID })
    findTripShareSlug.mockResolvedValue('old-slug')
    findTripIsPublic.mockResolvedValue(false)
    findItemTripId.mockResolvedValue(TRIP_ID)
    access.role = 'owner'
})

const CASES = [
    { actions: OWNER_ACTIONS, allowed: 'owner', refused: 'editor' },
    { actions: EDITOR_ACTIONS, allowed: 'editor', refused: 'viewer' },
    { actions: VIEWER_ACTIONS, allowed: 'viewer', refused: null },
] as const

for (const { actions: group, allowed, refused } of CASES) {
    test.each(Object.entries(group))(
        `%s 는 ${allowed} 부터 할 수 있고 ${refused ?? '구성원이 아닌 사람'} 의 요청은 저장하지 않는다`,
        async (name, run) => {
            access.role = refused
            expect(await run()).toMatchObject({ success: false, error: { code: refused === null ? 'NOT_FOUND' : 'FORBIDDEN' } })
            expect(listStoreCalls()).toEqual([])
            expect(listExpiredTags()).toEqual([])

            access.role = allowed
            expect(await run()).toMatchObject({ success: true })
            expect(listStoreCalls()).toEqual([name])
        },
    )
}

test('로그인하지 않으면 어떤 Action 도 저장하지 않는다', async () => {
    requireUser.mockRejectedValue(new Error('redirect'))
    const calls = [
        ...CASES.flatMap(({ actions: group }) => Object.values(group)),
        () => actions.createTripAction(basics),
        () => actions.createTripFromTemplateAction(template),
    ]
    for (const run of calls) await expect(run()).rejects.toThrow('redirect')

    expect(listStoreCalls()).toEqual([])
})

test('내용을 저장하면 새 행의 id 와 고친 시각을 돌려주고 공유 화면의 캐시를 비운다', async () => {
    expect(await actions.saveFlightsAction(TRIP_ID, [])).toEqual({ success: true, data: SAVED })
    expect(await actions.saveBookingsAction(TRIP_ID, [])).toEqual({ success: true, data: { ...SAVED, attachmentIds: [[ITEM_ID]] } })
    expect(await actions.saveInfoSectionsAction(TRIP_ID, [])).toEqual({ success: true, data: { ...SAVED, blockIds: [[ITEM_ID]] } })
    expect(listExpiredTags()).toEqual(['trip:share:old-slug', 'trip:share:old-slug', 'trip:share:old-slug'])
})

test('공유 주소를 바꾸면 새 주소와 옛 주소의 캐시를 함께 비운다', async () => {
    await OWNER_ACTIONS.updateShareSettings()

    expect(listExpiredTags()).toEqual(['trip:share:new-slug', 'trip:share:old-slug'])
})

test('여행을 지우면 지우기 전에 읽어 둔 주소의 캐시를 비운다', async () => {
    store.deleteTrip.mockImplementationOnce(async () => {
        findTripShareSlug.mockResolvedValue(null)
    })
    await OWNER_ACTIONS.deleteTrip()

    expect(listExpiredTags()).toEqual(['trip:share:old-slug'])
})

test('공개한 여행의 좋아요는 구성원이 아니어도 누를 수 있다', async () => {
    access.role = null
    findTripIsPublic.mockResolvedValue(true)

    expect(await actions.toggleTripLikeAction(TRIP_ID, true)).toEqual({ success: true, data: { count: 1, liked: true } })
})

test('다른 여행의 항목에는 완료 표시와 메모를 남기지 않는다', async () => {
    findItemTripId.mockResolvedValue(OTHER_TRIP_ID)
    const { setScheduleCheck, setBookingCheck, resetDayChecks, upsertDayMemo } = VIEWER_ACTIONS
    for (const run of [setScheduleCheck, setBookingCheck, resetDayChecks, upsertDayMemo])
        expect(await run()).toMatchObject({ success: false, error: { code: 'NOT_FOUND', message: 'error.itemNotFound' } })

    expect(listStoreCalls()).toEqual([])
})

test('틀린 입력은 저장하지 않고 문구의 키를 돌려준다', async () => {
    expect(await actions.saveTripBasicsAction(TRIP_ID, { ...basics, endDate: '2026-01-01' })).toMatchObject({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'validation.endDateBeforeStart' },
    })
    expect(await actions.saveFlightsAction('1', [])).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    expect(await actions.removeMemberAction(TRIP_ID, '')).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    expect(listStoreCalls()).toEqual([])
})

test('새 여행은 보던 언어의 일정 종류로 로그인한 사람의 것으로 만든다', async () => {
    expect(await actions.createTripAction(basics)).toEqual({ success: true, data: { id: TRIP_ID } })
    expect(store.createTrip.mock.calls[0]?.[0]).toBe(USER_ID)
    expect(store.createTrip.mock.calls[0]?.[3]).toBe('ja')

    await actions.createTripFromTemplateAction(template)
    expect(store.createTripFromTemplate.mock.calls[0]?.[0]).toBe(USER_ID)
})
