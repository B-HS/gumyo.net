import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import type { FC } from 'react'
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core'
import type { CalendarOccurrence } from '@entities/hub-calendar/hub-calendar.type'
import { EventDragOverlay } from '@features/calendar/month-grid/event-drag-overlay'
import { EventResizeHandle } from '@features/calendar/month-grid/event-resize-handle'
import { computeWeekRows, getMonthGridDates } from '@features/calendar/month-grid/month-grid'
import { COLUMN_WIDTH_PERCENT } from '@features/calendar/month-grid/month-grid.constant'
import type { EventDragData, EventDropData, EventLayout } from '@features/calendar/month-grid/month-grid.type'
import { ResizePreview } from '@features/calendar/month-grid/resize-preview'
import { useEventDrag } from '@features/calendar/month-grid/use-event-drag'
import { act, fireEvent, render, screen } from '@testing-library/react'

const EVENT: CalendarOccurrence = {
    id: 'event',
    title: '출장',
    groupId: null,
    startDate: '2026-03-12',
    endDate: '2026-03-17',
    isAllDay: true,
    occurrenceId: 'event:2026-03-12',
    occurrenceDate: '2026-03-12',
}
const DATES = getMonthGridDates('2026-03-01')
const ROWS = computeWeekRows(DATES, [EVENT])
const COLOR = 'bg-blue-500'

const Cell: FC<{ date: string }> = ({ date }) => {
    const { setNodeRef } = useDroppable({ id: date, data: { date } satisfies EventDropData })
    return (
        <div ref={setNodeRef} data-date={date} className='border border-border text-xs'>
            {date.slice(-2)}
        </div>
    )
}

const Bar: FC<{ layout: EventLayout; weekIndex: number }> = ({ layout: { event, startCol, span, lane, isStart, isEnd }, weekIndex }) => {
    const { attributes, listeners, setNodeRef } = useDraggable({
        id: `event-${event.occurrenceId}-${weekIndex}`,
        data: { type: 'move', event, weekIndex, startCol } satisfies EventDragData,
    })
    return (
        <div
            className='group pointer-events-auto absolute h-6'
            style={{ left: `${startCol * COLUMN_WIDTH_PERCENT}%`, width: `${span * COLUMN_WIDTH_PERCENT}%` }}>
            <div
                ref={setNodeRef}
                {...attributes}
                {...listeners}
                data-bar={weekIndex}
                className='h-6 touch-manipulation bg-blue-500/20 ps-2.5 text-xs'>
                {event.title}
            </div>
            {isStart && <EventResizeHandle event={event} edge='start' lane={lane} />}
            {isEnd && <EventResizeHandle event={event} edge='end' lane={lane} />}
        </div>
    )
}

const onStart = mock()
const onMove = mock()
const onResize = mock()

const Grid = () => {
    const { contextProps, movedEvent, resizePreview } = useEventDrag({ rows: ROWS, onStart, onMove, onResize })
    return (
        <DndContext {...contextProps}>
            {ROWS.map((row, weekIndex) => (
                <div key={row.dates[0]} data-week-row className='relative grid h-30 grid-cols-7'>
                    {row.dates.map((date) => (
                        <Cell key={date} date={date} />
                    ))}
                    <div className='pointer-events-none absolute inset-x-0 top-7 bottom-0 overflow-hidden'>
                        {row.layouts.map((layout) => (
                            <Bar key={layout.event.occurrenceId} layout={layout} weekIndex={weekIndex} />
                        ))}
                        {resizePreview && <ResizePreview preview={resizePreview} weekDates={row.dates} color={COLOR} />}
                    </div>
                </div>
            ))}
            {resizePreview && <output data-period>{`${resizePreview.period.startDate} ${resizePreview.period.endDate}`}</output>}
            <EventDragOverlay event={movedEvent} color={COLOR} />
        </DndContext>
    )
}

const CELL_WIDTH = 100
const ROW_HEIGHT = 120
const TOUCH_HOLD_MS = 250
const LISTENER_CLEANUP_MS = 60

const getCenter = (date: string) => {
    const index = DATES.indexOf(date)
    return { clientX: ((index % 7) + 0.5) * CELL_WIDTH, clientY: (Math.floor(index / 7) + 0.5) * ROW_HEIGHT }
}

const getRect = (element: Element) => {
    const { date } = element instanceof HTMLElement ? element.dataset : {}
    if (date) {
        const { clientX, clientY } = getCenter(date)
        return new DOMRect(clientX - CELL_WIDTH / 2, clientY - ROW_HEIGHT / 2, CELL_WIDTH, ROW_HEIGHT)
    }
    const row = element.closest('[data-week-row]')
    const weekIndex = row ? [...document.querySelectorAll('[data-week-row]')].indexOf(row) : 0
    return new DOMRect(0, weekIndex * ROW_HEIGHT, CELL_WIDTH * 7, ROW_HEIGHT)
}

const wait = (ms: number) => act(() => Bun.sleep(ms))

const getHandle = (edge: 'start' | 'end') => document.querySelector(`[data-slot='event-resize-handle'][data-edge='${edge}']`) ?? document.body
const getBar = (weekIndex: number) => document.querySelector(`[data-bar='${weekIndex}']`) ?? document.body
const getPreview = () => document.querySelector('[data-period]')?.textContent

const dragByMouse = async (element: Element, from: string, to: string) => {
    fireEvent.mouseDown(element, { ...getCenter(from), button: 0 })
    fireEvent.mouseMove(document, { clientX: getCenter(from).clientX + 10, clientY: getCenter(from).clientY })
    await wait(0)
    fireEvent.mouseMove(document, getCenter(to))
    await wait(0)
}

const drop = async () => {
    fireEvent.mouseUp(document)
    await wait(0)
}

let rectSpy: ReturnType<typeof spyOn>

beforeEach(() => {
    rectSpy = spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        return getRect(this)
    })
    render(<Grid />)
})

afterEach(async () => {
    await wait(LISTENER_CLEANUP_MS)
    rectSpy.mockRestore()
    ;[onStart, onMove, onResize].forEach((handler) => handler.mockClear())
})

describe('옮기기', () => {
    test.each([
        ['왼쪽', 0, '2026-03-13', '2026-03-12', '2026-03-11', '2026-03-16'],
        ['오른쪽', 0, '2026-03-13', '2026-03-14', '2026-03-13', '2026-03-18'],
        ['위쪽', 0, '2026-03-13', '2026-03-06', '2026-03-05', '2026-03-10'],
        ['둘째 주의 막대를 잡고 아래쪽', 1, '2026-03-16', '2026-03-25', '2026-03-21', '2026-03-26'],
    ])('%s으로 끌면 잡은 날이 놓은 칸에 온다', async (_, barOffset, from, to, startDate, endDate) => {
        await dragByMouse(getBar(1 + barOffset), from, to)
        expect(document.querySelector("[data-slot='event-drag-overlay']")?.textContent).toBe(EVENT.title)
        await drop()

        expect(onStart).toHaveBeenCalledWith(EVENT)
        expect(onMove).toHaveBeenCalledTimes(1)
        expect(onMove.mock.calls[0][1]).toMatchObject({ startDate, endDate })
        expect(onResize).not.toHaveBeenCalled()
    })

    test('터치로 200ms 누른 뒤 끌어도 잡은 날을 지킨다', async () => {
        const bar = getBar(1)
        fireEvent.touchStart(bar, { touches: [getCenter('2026-03-13')] })
        await wait(TOUCH_HOLD_MS)
        fireEvent.touchMove(bar, { touches: [getCenter('2026-03-20')] })
        await wait(0)
        fireEvent.touchEnd(bar, { changedTouches: [getCenter('2026-03-20')] })
        await wait(0)

        expect(onMove.mock.calls.map(([, period]) => period)).toEqual([expect.objectContaining({ startDate: '2026-03-19', endDate: '2026-03-24' })])
    })

    test('Escape 로 취소하거나 제자리에 놓으면 저장하지 않는다', async () => {
        await dragByMouse(getBar(1), '2026-03-13', '2026-03-20')
        fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' })
        await wait(LISTENER_CLEANUP_MS)
        expect(document.querySelector("[data-slot='event-drag-overlay']")).toBeNull()

        await dragByMouse(getBar(1), '2026-03-13', '2026-03-13')
        await drop()
        expect(onMove).not.toHaveBeenCalled()
    })
})

describe('길이 조절', () => {
    test.each([
        ['주를 넘어 줄인 끝', 'end', '2026-03-17', '2026-03-13', '2026-03-12 2026-03-13', 1],
        ['시작을 지난 끝', 'end', '2026-03-17', '2026-03-04', '2026-03-12 2026-03-12', 1],
        ['끝을 지난 시작', 'start', '2026-03-12', '2026-03-26', '2026-03-17 2026-03-17', 1],
        ['주를 넘어 늘린 끝', 'end', '2026-03-17', '2026-03-24', '2026-03-12 2026-03-24', 3],
    ] as const)('%s은 미리보기와 저장한 기간이 같다', async (_, edge, from, to, period, weekCount) => {
        await dragByMouse(getHandle(edge), from, to)
        expect(getPreview()).toBe(period)
        expect(document.querySelectorAll("[data-slot='resize-preview']")).toHaveLength(weekCount)
        await drop()

        expect(onResize.mock.calls.map(([, { startDate, endDate }]) => `${startDate} ${endDate}`)).toEqual([period])
        expect(onMove).not.toHaveBeenCalled()
        expect(getPreview()).toBeUndefined()
    })

    test('칸 밖에서는 미리보기가 원래 기간으로 돌아가고 저장하지 않는다', async () => {
        await dragByMouse(getHandle('end'), '2026-03-17', '2026-03-24')
        fireEvent.mouseMove(document, { clientX: 5000, clientY: 5000 })
        await wait(0)
        expect(getPreview()).toBe('2026-03-12 2026-03-17')
        await drop()
        expect(onResize).not.toHaveBeenCalled()
    })
})

describe('화면 낭독기', () => {
    test('안내와 알림이 한국어다', async () => {
        const describedBy = getBar(1).getAttribute('aria-describedby') ?? ''
        expect(document.getElementById(describedBy)?.textContent).toBe('마우스나 터치로 끌어 옮깁니다. 키보드에서는 F2 로 수정 창을 여세요.')

        await dragByMouse(getBar(1), '2026-03-13', '2026-03-20')
        expect(screen.getByRole('status', { name: '' }).textContent).toBe('2026-03-20 위에 있습니다.')
        await drop()
        expect(screen.getByRole('status').textContent).toBe('일정을 놓았습니다.')
    })

    test('손잡이는 막대 밖에 있고 숨겨져 있다', () => {
        const handle = getHandle('start')
        expect(handle.getAttribute('aria-hidden')).toBe('true')
        expect(handle.hasAttribute('tabindex')).toBe(false)
        expect(handle.closest('[data-bar]')).toBeNull()
    })
})
