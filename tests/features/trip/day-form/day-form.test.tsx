import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import type { FC } from 'react'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import type { SavedDay, TripScheduleKind } from '@entities/trip/trip/trip.type'
import type { DayInput, DayValues } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)
mock.module('next/navigation', () => ({ useRouter: () => ({ push: mock() }) }))

const { DayForm } = await import('@features/trip/day-form/day-form')
const { FormScope } = await import('@features/trip/form/form-scope')
const { useSaveScope } = await import('@features/trip/form/use-save-scope')

const { day, schedule } = ko.tripEditor
const DAY_ID = '11111111-1111-4111-8111-111111111111'
const TRIP_ID = '22222222-2222-4222-8222-222222222222'
const MOVE_KIND_ID = '33333333-3333-4333-8333-333333333333'
const MEAL_KIND_ID = '44444444-4444-4444-8444-444444444444'

const KINDS = [
    { id: MOVE_KIND_ID, tripId: TRIP_ID, key: 'move', label: '이동', legendLabel: '이동', colorToken: 'chart-1', bufferLabel: null, sortOrder: 0 },
    {
        id: MEAL_KIND_ID,
        tripId: TRIP_ID,
        key: 'meal',
        label: '식사',
        legendLabel: '식사',
        colorToken: 'warning',
        bufferLabel: '웨이팅 30분',
        sortOrder: 1,
    },
] satisfies TripScheduleKind[]

const DEFAULT_VALUES = {
    id: DAY_ID,
    date: '2026-10-01',
    shortLabel: '10.01',
    title: '첫째 날',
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
} satisfies DayInput

const toSavedRows = (rows: readonly { id?: string }[]) => rows.map(({ id }) => ({ id: id ?? FIRST_ROW_ID }))

const saveDay = mock<(values: DayValues) => Promise<SavedDay>>()

const TestScreen: FC = () => {
    const scope = useSaveScope()

    return (
        <TooltipProvider>
            <FormScope scope={scope}>
                <DayForm heading='1일차' scheduleKinds={KINDS} defaultValues={DEFAULT_VALUES} onSubmit={saveDay} />
            </FormScope>
        </TooltipProvider>
    )
}

const getField = (label: string, rows?: string) => screen.getByLabelText<HTMLInputElement>(label, { selector: rows ? `[name^="${rows}"]` : 'input' })

const type = (label: string, value: string, rows?: string) => fireEvent.change(getField(label, rows), { target: { value } })

const add = (label: string) => fireEvent.click(screen.getByRole('button', { name: label }))

const save = () =>
    act(async () => {
        fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })
        await Bun.sleep(0)
    })

const FIRST_ROW_ID = '55555555-5555-4555-8555-555555555555'

const getLastSaved = () => saveDay.mock.calls.at(-1)?.[0]

afterAll(() => {
    MotionGlobalConfig.skipAnimations = false
})

beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true
    saveDay.mockReset().mockImplementation(async ({ facts, routes, scheduleItems, notes }) => ({
        id: DAY_ID,
        facts: toSavedRows(facts),
        routes: toSavedRows(routes),
        scheduleItems: toSavedRows(scheduleItems),
        notes: toSavedRows(notes),
    }))
})

test('열기만 한 폼은 바뀐 것으로 보지 않는다', async () => {
    render(<TestScreen />)
    await save()

    expect(saveDay).not.toHaveBeenCalled()
})

test('새 행을 저장하고 다시 고쳐 저장하면 받은 id 와 새 값을 함께 보낸다', async () => {
    render(<TestScreen />)
    type(day.title, '난바 도착', 'title')
    add(day.addFact)
    type(day.factLabel, '숙소', 'facts')
    type(day.factValue, '난바', 'facts')
    add(day.addRoute)
    type(day.origin, 'KIX')
    type(day.arrival, '난바')
    type(day.minutes, '45')
    add(day.addSchedule)
    type(schedule.time, '09:00', 'scheduleItems')
    type(schedule.content, '출발', 'scheduleItems')
    add(day.addNote)
    type(day.leading, '예약 필수')
    await save()

    expect(getLastSaved()).toMatchObject({
        title: '난바 도착',
        subtitle: null,
        facts: [{ label: '숙소', value: '난바' }],
        routes: [{ origin: 'KIX', destination: '난바', minutes: 45, pathText: null, formula: null }],
        scheduleItems: [{ timeLabel: '09:00', title: '출발', kindId: MOVE_KIND_ID, mapQuery: null }],
        notes: [{ leading: '예약 필수', linkUrl: null }],
    })

    type(day.title, '우메다 이동', 'title')
    type(schedule.content, '점심', 'scheduleItems')
    await save()

    expect(saveDay).toHaveBeenCalledTimes(2)
    expect(getLastSaved()).toMatchObject({
        id: DAY_ID,
        title: '우메다 이동',
        facts: [{ id: FIRST_ROW_ID }],
        routes: [{ id: FIRST_ROW_ID }],
        scheduleItems: [{ id: FIRST_ROW_ID, title: '점심' }],
        notes: [{ id: FIRST_ROW_ID }],
    })
})

test('빈 필수 칸은 저장하지 않고 그 칸에 알린다', async () => {
    render(<TestScreen />)
    add(day.addSchedule)
    await save()

    const field = getField(schedule.content, 'scheduleItems')
    expect(saveDay).not.toHaveBeenCalled()
    expect(field.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(field.getAttribute('aria-describedby') ?? '')?.textContent).toBe(ko.validation.required)

    type(schedule.time, '09:00', 'scheduleItems')
    type(schedule.content, '출발', 'scheduleItems')
    await save()
    expect(saveDay).toHaveBeenCalledTimes(1)
})

test('일정의 종류를 바꾸면 색 점과 여유 문구가 따라가고, 지도 링크는 검색어가 있을 때만 있다', () => {
    const { container } = render(<TestScreen />)
    add(day.addSchedule)
    expect(screen.queryByRole('link', { name: schedule.mapPreview })).toBeNull()

    type(schedule.kind, MEAL_KIND_ID, 'scheduleItems')
    type(schedule.mapQuery, '난바역', 'scheduleItems')

    expect(within(screen.getByLabelText(schedule.kind)).getAllByRole('option')).toHaveLength(KINDS.length)
    expect(container.querySelector('[data-slot=schedule-kind-marker]')?.className).toContain('bg-warning')
    expect(screen.getByLabelText(schedule.buffer).getAttribute('placeholder')).toBe('웨이팅 30분')
    expect(screen.getByRole('link', { name: schedule.mapPreview }).getAttribute('href')).toContain(encodeURIComponent('난바역'))
})

test('저장이 실패하면 입력과 새 행이 남는다', async () => {
    saveDay.mockRejectedValue(new ApiError('INTERNAL_ERROR'))
    render(<TestScreen />)
    add(day.addFact)
    type(day.factLabel, '숙소', 'facts')
    type(day.factValue, '난바', 'facts')
    await save()

    expect(saveDay).toHaveBeenCalledTimes(1)
    expect(getField(day.factValue, 'facts').value).toBe('난바')
})
