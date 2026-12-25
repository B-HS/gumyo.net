import { describe, expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import type { CalendarEventListItem } from '@entities/hub-calendar/hub-calendar.type'
import { EventSearchResults } from '@features/calendar/event-search/event-search-results'
import { EventSearchRow } from '@features/calendar/event-search/event-search-row'
import { createOccurrence, HIDDEN_GROUP, VISIBLE_GROUP } from '@tests/support/calendar/render-with-calendar'

const WEEKLY = { freq: 'WEEKLY', interval: 1 }

const createItem = (changes: Partial<CalendarEventListItem> = {}): CalendarEventListItem => ({
    ...createOccurrence(changes),
    nextOccurrence: null,
    ...changes,
})

const renderResults = (props: Partial<ComponentProps<typeof EventSearchResults>> = {}) => {
    const onSelect = mock()
    render(
        <EventSearchResults
            items={[createItem()]}
            groups={[VISIBLE_GROUP, HIDDEN_GROUP]}
            isRefreshing={false}
            status='idle'
            hasMore={false}
            onSelect={onSelect}
            onLoadMore={mock()}
            {...props}
        />,
    )
    return onSelect
}

describe('검색 결과', () => {
    test('반복 일정은 다음 회차의 날짜를, 끝난 반복 일정은 원본의 날짜를 보인다', () => {
        renderResults({
            items: [
                createItem({ id: 'next', startDate: '2026-01-07', rrule: WEEKLY, nextOccurrence: '2026-12-30' }),
                createItem({ id: 'past', startDate: '2025-01-08', rrule: WEEKLY, location: '회의실' }),
            ],
        })
        const [next, past] = screen.getAllByRole('listitem')

        expect(next.textContent).toContain('다음 2026.12.30 10:00')
        expect(past.textContent).toContain('2025.01.08 10:00 / 회의실')
    })

    test('일정에 정한 색을 그룹의 색보다 먼저 쓴다', () => {
        renderResults({ items: [createItem({ id: 'own', color: 'bg-red-500' }), createItem({ id: 'group' })] })
        const colors = [...document.querySelectorAll('[data-slot=color-swatch]')].map((swatch) => swatch.className)

        expect(colors[0]).toContain('bg-red-500')
        expect(colors[1]).toContain(VISIBLE_GROUP.color)
    })

    test('줄을 누르면 그 일정을 넘긴다', () => {
        const item = createItem()
        const onSelect = renderResults({ items: [item] })
        fireEvent.click(screen.getByRole('button', { name: item.title }))

        expect(onSelect.mock.calls).toEqual([[item]])
    })

    test('찾은 것이 없으면 안내만 보인다', () => {
        renderResults({ items: [] })

        expect(screen.getByText('찾는 일정이 없습니다.')).toBeDefined()
        expect(screen.queryByText('마지막 결과입니다')).toBeNull()
    })
})

test('사이드바의 줄이 검색을 연다', () => {
    const onOpen = mock()
    render(<EventSearchRow onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button', { name: '일정 검색' }))

    expect(onOpen).toHaveBeenCalledTimes(1)
})
