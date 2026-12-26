import { afterEach, beforeEach, expect, mock, test } from 'bun:test'
import type { DayInput, ScheduleKindInput, TripBasicsFormInput } from '@entities/trip/trip/trip.validate'
import type { TripTemplateInput } from '@shared/trip/lib/trip-template'
import { createDataResponse, createErrorResponse, type HubCall, stubHub } from '@tests/support/stub-hub'
import { TRIP_ID, TRIP_TIME } from '@tests/support/trip/hub-trip'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const ITEM_ID = '22222222-2222-4222-8222-222222222222'
const LOGIN_COOKIE = 'better-auth.session_token=token'
const VISITOR_ADDRESS = '203.0.113.7'
const SHARE_PAGES = ['/sites/trip/[locale]/(shell)/s/[slug]', '/sites/trip/[locale]/(print)/s/[slug]/print']

const revalidatePath = mock<(path: string, type: string) => void>()
const redirectToLogin = mock(async () => {
    throw Object.assign(new Error('login'), { digest: 'NEXT_REDIRECT;replace;/login;307;' })
})
const redirectToWelcome = mock(async () => {
    throw Object.assign(new Error('welcome'), { digest: 'NEXT_REDIRECT;replace;/welcome;307;' })
})

void mock.module('next/cache', () => ({ revalidatePath }))
void mock.module('next/headers', () => ({
    headers: async () => new Headers({ 'Cookie': `theme=dark; ${LOGIN_COOKIE}`, 'X-Forwarded-For': VISITOR_ADDRESS }),
}))
void mock.module('next-intl/server', () => ({ getLocale: async () => 'ja' }))
void mock.module('@entities/trip/auth/session.server', () => ({ redirectToLogin, redirectToWelcome }))

const actions = await import('@entities/trip/trip/trip.action')
const { toggleFavoriteAction } = await import('@entities/trip/trip/trip-favorite.action')
const userState = await import('@entities/trip/user-state/user-state.action')

const basics = {
    title: ' 오사카 ',
    destination: '오사카',
    startDate: '2026-10-01',
    endDate: '2026-10-07',
    destinations: [{ countryCode: 'JP', city: '오사카' }],
} satisfies TripBasicsFormInput
const kind = { key: 'planned', label: '계획', legendLabel: '계획 일정' } satisfies ScheduleKindInput
const day = { date: '2026-10-01', shortLabel: '1일차', title: '도착' } satisfies DayInput
const template = basics satisfies TripTemplateInput

type Result = { success: boolean; data?: unknown; error?: unknown }
type ActionCase = { run: () => Promise<Result>; request: string; body?: unknown; data: unknown; isShared?: boolean }

const ROW = { id: ITEM_ID }
const TRIP = { id: TRIP_ID }
const SAVED = { ids: [ITEM_ID], updatedAt: TRIP_TIME }
const TRIP_PATH = `/api/trip/trips/${TRIP_ID}`
const BASICS_BODY = expect.objectContaining({ title: '오사카', eyebrow: null, destinations: [{ countryCode: 'JP', city: '오사카' }] })

const CASES: Record<string, ActionCase> = {
    createTrip: {
        run: () => actions.createTripAction(basics),
        request: 'POST /api/trip/trips',
        body: expect.objectContaining({ title: '오사카', locale: 'ja' }),
        data: TRIP,
    },
    createTripFromTemplate: {
        run: () => actions.createTripFromTemplateAction(template),
        request: 'POST /api/trip/trips/from-template',
        body: BASICS_BODY,
        data: TRIP,
    },
    importTrip: {
        run: () => actions.importTripAction(TRIP_ID, template),
        request: `PUT ${TRIP_PATH}/content`,
        body: BASICS_BODY,
        data: TRIP,
        isShared: true,
    },
    exportTrip: {
        run: () => actions.exportTripAction(TRIP_ID),
        request: `GET ${TRIP_PATH}/template`,
        data: { title: '오사카', days: [{ date: 'x' }] },
    },
    deleteTrip: { run: () => actions.deleteTripAction(TRIP_ID), request: `DELETE ${TRIP_PATH}`, data: TRIP, isShared: true },
    saveTripBasics: {
        run: () => actions.saveTripBasicsAction(TRIP_ID, basics),
        request: `PUT ${TRIP_PATH}/basics`,
        body: BASICS_BODY,
        data: SAVED,
        isShared: true,
    },
    saveFlights: { run: () => actions.saveFlightsAction(TRIP_ID, []), request: `PUT ${TRIP_PATH}/flights`, body: [], data: SAVED, isShared: true },
    saveLodgings: {
        run: () => actions.saveLodgingsAction(TRIP_ID, [{ id: ITEM_ID, name: 'A' }]),
        request: `PUT ${TRIP_PATH}/lodgings`,
        body: [expect.objectContaining({ id: ITEM_ID, name: 'A', url: null })],
        data: SAVED,
        isShared: true,
    },
    saveSidebar: {
        run: () => actions.saveSidebarAction(TRIP_ID, { sidebarNote: '', links: [] }),
        request: `PUT ${TRIP_PATH}/sidebar`,
        body: { sidebarNote: '', links: [] },
        data: SAVED,
        isShared: true,
    },
    saveBookings: {
        run: () => actions.saveBookingsAction(TRIP_ID, []),
        request: `PUT ${TRIP_PATH}/bookings`,
        body: [],
        data: { ...SAVED, attachmentIds: [[ITEM_ID]] },
        isShared: true,
    },
    saveInfoSections: {
        run: () => actions.saveInfoSectionsAction(TRIP_ID, []),
        request: `PUT ${TRIP_PATH}/info-sections`,
        body: [],
        data: { ...SAVED, blockIds: [[ITEM_ID]] },
        isShared: true,
    },
    saveScheduleKinds: {
        run: () => actions.saveScheduleKindsAction(TRIP_ID, { kinds: [kind], replacements: { [ITEM_ID]: TRIP_ID } }),
        request: `PUT ${TRIP_PATH}/schedule-kinds`,
        body: { kinds: [{ ...kind, colorToken: 'muted', bufferLabel: null }], replacements: { [ITEM_ID]: TRIP_ID } },
        data: SAVED,
        isShared: true,
    },
    saveDay: {
        run: () => actions.saveDayAction(TRIP_ID, day),
        request: `PUT ${TRIP_PATH}/days`,
        body: expect.objectContaining({ ...day, facts: [], scheduleItems: [] }),
        data: { ...ROW, facts: [], routes: [], scheduleItems: [ROW], notes: [] },
        isShared: true,
    },
    deleteDay: { run: () => actions.deleteDayAction(TRIP_ID, ITEM_ID), request: `DELETE ${TRIP_PATH}/days/${ITEM_ID}`, data: ROW, isShared: true },
    reorderDays: {
        run: () => actions.reorderDaysAction(TRIP_ID, [ITEM_ID]),
        request: `PUT ${TRIP_PATH}/day-order`,
        body: { dayIds: [ITEM_ID] },
        data: TRIP,
        isShared: true,
    },
    updateShareSettings: {
        run: () => actions.updateShareSettingsAction(TRIP_ID, { isPublic: true, slug: 'new-slug' }),
        request: `PUT ${TRIP_PATH}/share`,
        body: { isPublic: true, slug: 'new-slug' },
        data: { slug: 'new-slug', isPublic: true },
        isShared: true,
    },
    toggleTripLike: {
        run: () => actions.toggleTripLikeAction(TRIP_ID, true),
        request: `PUT ${TRIP_PATH}/like`,
        body: { liked: true },
        data: { count: 1, liked: true },
        isShared: true,
    },
    toggleFavorite: {
        run: () => toggleFavoriteAction(TRIP_ID, true),
        request: `PUT ${TRIP_PATH}/favorite`,
        body: { isFavorite: true },
        data: { ...TRIP, isFavorite: true },
    },
    inviteMember: {
        run: () => actions.inviteMemberAction(TRIP_ID, { email: 'a@example.com', role: 'viewer' }),
        request: `POST ${TRIP_PATH}/members`,
        body: { email: 'a@example.com', role: 'viewer' },
        data: { kind: 'invite', inviteId: ITEM_ID },
    },
    updateMemberRole: {
        run: () => actions.updateMemberRoleAction(TRIP_ID, 'user/3', 'editor'),
        request: `PATCH ${TRIP_PATH}/members/user%2F3`,
        body: { role: 'editor' },
        data: TRIP,
    },
    removeMember: { run: () => actions.removeMemberAction(TRIP_ID, 'user-3'), request: `DELETE ${TRIP_PATH}/members/user-3`, data: TRIP },
    removeInvite: { run: () => actions.removeInviteAction(TRIP_ID, ITEM_ID), request: `DELETE ${TRIP_PATH}/invites/${ITEM_ID}`, data: TRIP },
    toggleScheduleCheck: {
        run: () => userState.toggleScheduleCheckAction(TRIP_ID, ITEM_ID, true),
        request: `PUT ${TRIP_PATH}/schedule-items/${ITEM_ID}/check`,
        body: { checked: true },
        data: { ...ROW, checked: true },
    },
    toggleBookingCheck: {
        run: () => userState.toggleBookingCheckAction(TRIP_ID, ITEM_ID, false),
        request: `PUT ${TRIP_PATH}/bookings/${ITEM_ID}/check`,
        body: { checked: false },
        data: { ...ROW, checked: false },
    },
    resetDayChecks: { run: () => userState.resetDayChecksAction(TRIP_ID, ITEM_ID), request: `DELETE ${TRIP_PATH}/days/${ITEM_ID}/checks`, data: ROW },
    saveDayMemo: {
        run: () => userState.saveDayMemoAction(TRIP_ID, ITEM_ID, ' 메모 '),
        request: `PUT ${TRIP_PATH}/days/${ITEM_ID}/memo`,
        body: { content: ' 메모 ' },
        data: { ...ROW, content: ' 메모 ' },
    },
}

const listCalls = (calls: HubCall[]) => calls.map(({ method, path, body }) => ({ request: `${method} ${path}`, body }))

beforeEach(() => {
    revalidatePath.mockClear()
    redirectToLogin.mockClear()
})

afterEach(() => {
    mock.restore()
})

test('모든 Action 을 시험한다', () => {
    const names = [actions, { toggleFavoriteAction }, userState].flatMap((module) => Object.keys(module))

    expect(names.map((name) => name.replace(/Action$/, '')).toSorted()).toEqual(Object.keys(CASES).toSorted())
})

test.each(Object.entries(CASES))('%s 는 확인한 입력을 hub 에 보내고 답을 그대로 돌려준다', async (_name, { run, request, body, data, isShared }) => {
    const calls = stubHub(() => createDataResponse(data))

    expect(await run()).toEqual({ success: true, data })
    expect(listCalls(calls)).toEqual([{ request, body }])
    expect(calls[0]?.headers.get('Cookie')).toBe(LOGIN_COOKIE)
    expect(calls[0]?.headers.get('X-Forwarded-For')).toBe(VISITOR_ADDRESS)
    expect(calls[0]?.init.cache).toBe('no-store')
    expect(revalidatePath.mock.calls.map(([path]) => path)).toEqual(isShared ? SHARE_PAGES : [])
})

const PRIVATE_SAVES: Record<string, () => Promise<Result>> = {
    importTrip: () => actions.importTripAction(TRIP_ID, template, false),
    deleteTrip: () => actions.deleteTripAction(TRIP_ID, false),
    saveTripBasics: () => actions.saveTripBasicsAction(TRIP_ID, basics, false),
    saveFlights: () => actions.saveFlightsAction(TRIP_ID, [], false),
    saveLodgings: () => actions.saveLodgingsAction(TRIP_ID, [], false),
    saveSidebar: () => actions.saveSidebarAction(TRIP_ID, { sidebarNote: '', links: [] }, false),
    saveBookings: () => actions.saveBookingsAction(TRIP_ID, [], false),
    saveInfoSections: () => actions.saveInfoSectionsAction(TRIP_ID, [], false),
    saveScheduleKinds: () => actions.saveScheduleKindsAction(TRIP_ID, { kinds: [kind], replacements: {} }, false),
    saveDay: () => actions.saveDayAction(TRIP_ID, day, false),
    deleteDay: () => actions.deleteDayAction(TRIP_ID, ITEM_ID, false),
    reorderDays: () => actions.reorderDaysAction(TRIP_ID, [ITEM_ID], false),
}

test.each(Object.entries(PRIVATE_SAVES))('%s 는 비공개 여행이면 화면을 다시 만들지 않는다', async (name, run) => {
    stubHub(() => createDataResponse(CASES[name]?.data))

    expect(await run()).toMatchObject({ success: true })
    expect(revalidatePath).not.toHaveBeenCalled()
})

test.each(Object.entries(CASES))('%s 를 hub 가 거절하면 이유를 전하고 화면을 비우지 않는다', async (_name, { run }) => {
    stubHub(() => createErrorResponse(404, 'NOT_FOUND', 'error.tripNotFound'))

    expect(await run()).toEqual({ success: false, error: { code: 'NOT_FOUND', message: 'error.tripNotFound', status: 404 } })
    expect(revalidatePath).not.toHaveBeenCalled()
})

test.each(Object.entries(CASES))('%s 는 로그인하지 않았으면 로그인 화면으로 보낸다', async (_name, { run }) => {
    stubHub(() => createErrorResponse(401, 'UNAUTHORIZED', 'error.unauthorized'))

    await expect(run()).rejects.toThrow('login')
    expect(redirectToLogin).toHaveBeenCalledTimes(1)
})

test('프로필이 없는 사람은 처음 온 사람의 화면으로 보낸다', async () => {
    stubHub(() => createErrorResponse(403, 'PROFILE_REQUIRED', 'error.forbidden'))

    await expect(actions.saveFlightsAction(TRIP_ID, [])).rejects.toThrow('welcome')
    expect(revalidatePath).not.toHaveBeenCalled()
})

test.each([
    [400, 'VALIDATION_ERROR', 'error.slugTaken'],
    [403, 'FORBIDDEN', 'error.forbidden'],
    [412, 'PRECONDITION_FAILED', 'error.staleResource'],
    [429, 'RATE_LIMITED', 'error.rateLimited'],
    [503, 'SERVICE_UNAVAILABLE', 'error.internal'],
])('hub 의 %i 은 코드와 문구를 그대로 전한다', async (status, code, message) => {
    stubHub(() => createErrorResponse(status, code, message))

    expect(await actions.saveFlightsAction(TRIP_ID, [])).toEqual({ success: false, error: { code, message, status } })
})

test('hub 에 연결하지 못하면 저장 실패를 알린다', async () => {
    stubHub(() => Promise.reject(new TypeError('fetch failed')))

    expect(await actions.saveFlightsAction(TRIP_ID, [])).toMatchObject({ success: false, error: { code: 'NETWORK' } })
    expect(revalidatePath).not.toHaveBeenCalled()
})

test('틀린 입력은 보내지 않고 문구의 키를 돌려준다', async () => {
    const calls = stubHub(() => createDataResponse(TRIP))

    expect(await actions.saveTripBasicsAction(TRIP_ID, { ...basics, endDate: '2026-01-01' })).toMatchObject({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'validation.endDateBeforeStart' },
    })
    const refused = [
        () => actions.saveFlightsAction('1', []),
        () => actions.deleteTripAction('..'),
        () => actions.deleteDayAction(TRIP_ID, '../..'),
        () => actions.removeMemberAction(TRIP_ID, ''),
        () => actions.removeMemberAction(TRIP_ID, '..'),
        () => toggleFavoriteAction('../trip', true),
    ]
    for (const run of refused) expect(await run()).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
    expect(calls).toEqual([])
})
