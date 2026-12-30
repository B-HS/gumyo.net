import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { SavedDay, TripDayDetail, TripDetail } from '@entities/trip/trip/trip.type'
import type { DayInput } from '@entities/trip/trip/trip.validate'
import { LEAVE_TEXT } from '@shared/constants/leave-text'
import type { ActionResult } from '@shared/api/action-result'
import common from '@shared/messages/common/ko.json'
import ko from '@shared/trip/messages/ko.json'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createQueryWrapper } from '@tests/support/create-query-wrapper'
import { mockNextIntl } from '@tests/support/next-intl'

const navigation = await import('next/navigation')
const actions = await import('@entities/trip/trip/trip.action')
const api = await import('@entities/trip/trip/trip.api')
const saveDayAction = mock<(tripId: string, input: DayInput) => Promise<ActionResult<SavedDay>>>()
const deleteDayAction = mock<(tripId: string, dayId: string) => Promise<ActionResult<{ id: string }>>>()
const reorderDaysAction = mock<(tripId: string, dayIds: string[]) => Promise<ActionResult<null>>>()
const fetchTripDetail = mock<() => Promise<TripDetail>>()

mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ push: mock() }) }))
mock.module('@entities/trip/trip/trip.action', () => ({ ...actions, saveDayAction, deleteDayAction, reorderDaysAction }))
mock.module('@entities/trip/trip/trip.api', () => ({ ...api, fetchTripDetail }))
mockNextIntl(ko)

const { useTripDetail } = await import('@entities/trip/trip/trip.query')
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')
const { DaysTab } = await import('@widgets/trip/trip-editor/days-tab')

const { day, dayList, newDay } = ko.tripEditor
const TRIP_ID = 'trip-1'
const NEW_DAY_ID = '99999999-9999-4999-8999-999999999999'

const createDay = (dayIndex: number, title: string): TripDayDetail => ({
    id: `${dayIndex}1111111-1111-4111-8111-111111111111`,
    tripId: TRIP_ID,
    dayIndex,
    date: `2026-10-0${dayIndex + 1}`,
    shortLabel: `10.0${dayIndex + 1}`,
    title,
    subtitle: null,
    overview: null,
    planHeadline: null,
    planNote: null,
    closingHeadline: null,
    closingNote: null,
    morningSummary: null,
    afternoonSummary: null,
    eveningSummary: null,
    facts: [],
    routes: [],
    scheduleItems: [],
    notes: [],
})
const DAYS = [createDay(0, '도착'), createDay(1, '교토'), createDay(2, '귀국')]
const DETAIL: TripDetail = {
    id: TRIP_ID,
    ownerId: 'user-1',
    title: '오사카',
    eyebrow: null,
    destination: '오사카',
    departureAirportCode: null,
    startDate: '2026-10-01',
    endDate: '2026-10-03',
    customNights: null,
    customDays: null,
    periodNote: null,
    disclaimer: null,
    verifiedOn: null,
    bufferPolicy: null,
    bookingNote: null,
    footerNote: null,
    sidebarNote: null,
    shareSlug: null,
    isPublic: false,
    likeCount: 0,
    revision: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    viewerRole: 'owner',
    owner: { id: 'user-1', name: '여행자', username: null, image: null },
    destinations: [],
    flights: [],
    lodgings: [],
    sidebarLinks: [],
    scheduleKinds: [],
    days: [],
    bookings: [],
    infoSections: [],
}
let serverDays = DAYS

const TestScreen: FC = () => {
    const scope = useSaveScope()
    const { data } = useTripDetail(TRIP_ID)

    return (
        <TooltipProvider>
            <FormScope scope={scope}>{data ? <DaysTab tripId={TRIP_ID} detail={data} isUploadEnabled /> : null}</FormScope>
        </TooltipProvider>
    )
}

const renderTab = (days = DAYS) => {
    serverDays = days
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
    queryClient.setQueryData(TRIP_QUERY_KEY.TRIP.DETAIL(TRIP_ID), { ...DETAIL, days })
    render(<TestScreen />, { wrapper: createQueryWrapper(queryClient) })
}

const getTitle = () => screen.getByLabelText<HTMLInputElement>(day.title, { selector: '[name=title]' })
const typeTitle = (value: string) => fireEvent.change(getTitle(), { target: { value } })
const getPicked = () => screen.queryByRole('button', { current: true })?.textContent
const settle = () => act(() => Bun.sleep(0))
const pick = (title: RegExp) => fireEvent.click(screen.getByRole('button', { name: title }))
const answer = async (name: string) => {
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name }))
    await settle()
}
const save = async () => {
    fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
    await settle()
}
const removeDay = async (index: number) => {
    fireEvent.click(screen.getAllByRole('button', { name: dayList.remove })[index]!)
    await answer(dayList.delete)
}

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    fetchTripDetail.mockReset().mockImplementation(async () => ({ ...DETAIL, days: serverDays }))
    saveDayAction.mockReset().mockImplementation(async (_tripId, input) => {
        const id = input.id ?? NEW_DAY_ID
        const savedDay = { ...createDay(serverDays.length, input.title), id }
        serverDays = input.id ? serverDays.map((item) => (item.id === id ? { ...item, title: input.title } : item)) : [...serverDays, savedDay]
        return { success: true as const, data: { id, facts: [], routes: [], scheduleItems: [], notes: [] } }
    })
    deleteDayAction.mockReset().mockImplementation(async (_tripId, dayId) => {
        serverDays = serverDays.filter(({ id }) => id !== dayId)
        return { success: true as const, data: { id: dayId } }
    })
    reorderDaysAction.mockReset()
})

describe('다른 날짜로 옮기기', () => {
    test('바뀐 것이 없으면 묻지 않고 그 날짜의 폼을 연다', () => {
        renderTab()
        pick(/교토/)

        expect(screen.queryByRole('alertdialog')).toBeNull()
        expect([getPicked(), getTitle().value]).toEqual(['10.02교토', '교토'])
    })

    test('바뀐 입력이 있으면 묻고, 계속 편집하면 날짜와 입력이 그대로다', async () => {
        renderTab()
        typeTitle('밤 도착')
        pick(/교토/)
        await answer(LEAVE_TEXT.ko.cancel)
        expect([getPicked(), getTitle().value]).toEqual(['10.01도착', '밤 도착'])

        fireEvent.click(screen.getByRole('button', { name: dayList.add }))
        await answer(LEAVE_TEXT.ko.confirm)
        expect([getPicked(), getTitle().value]).toEqual([undefined, ''])
        expect(saveDayAction).not.toHaveBeenCalled()
    })

    test('이미 연 날짜를 다시 누르면 묻지 않는다', () => {
        renderTab()
        typeTitle('밤 도착')
        pick(/도착/)

        expect(screen.queryByRole('alertdialog')).toBeNull()
        expect(getTitle().value).toBe('밤 도착')
    })
})

describe('날짜 지우기', () => {
    test('실패하면 창과 고른 날짜, 바뀐 입력이 그대로다', async () => {
        deleteDayAction.mockResolvedValue({ success: false, error: { status: 500, code: 'INTERNAL_ERROR', message: 'error.internal' } })
        renderTab()
        typeTitle('밤 도착')
        await removeDay(0)
        expect(deleteDayAction).toHaveBeenCalledTimes(1)
        expect(screen.queryByRole('alertdialog')).not.toBeNull()

        await answer(common.cancel)
        expect([getPicked(), getTitle().value]).toEqual(['10.01도착', '밤 도착'])
    })

    test('성공하면 다음 날짜를, 마지막이었으면 앞 날짜를 고른다', async () => {
        renderTab()
        await removeDay(0)
        await waitFor(() => expect([getPicked(), getTitle().value]).toEqual(['10.02교토', '교토']))

        pick(/귀국/)
        await removeDay(1)
        await waitFor(() => expect([getPicked(), getTitle().value]).toEqual(['10.02교토', '교토']))
    })

    test('다른 날짜를 지우면 쓰던 입력이 남고, 모두 지우면 새 날짜 폼이 된다', async () => {
        renderTab(DAYS.slice(0, 2))
        typeTitle('밤 도착')
        await removeDay(1)
        await waitFor(() => expect(screen.queryByRole('button', { name: /교토/ })).toBeNull())
        expect([getPicked(), getTitle().value]).toEqual(['10.01도착', '밤 도착'])

        await removeDay(0)
        await waitFor(() => expect(screen.queryByText(dayList.empty)).not.toBeNull())
        expect(screen.queryByText(newDay)).not.toBeNull()
        expect(getTitle().value).toBe('')
    })
})

test('새 날짜를 저장하면 목록에서 골라지고, 이어서 저장하면 같은 날짜를 고친다', async () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: dayList.add }))
    typeTitle('하루 더')
    await save()
    await waitFor(() => expect(getPicked()).toBe('10.04하루 더'))

    typeTitle('하루 더 쉬기')
    await save()
    expect(saveDayAction.mock.calls.map(([, input]) => input.id)).toEqual([undefined, NEW_DAY_ID])
})
