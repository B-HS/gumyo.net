import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import ko from '@shared/trip/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { DaySummaryTable } = await import('@features/trip/trip-viewer/day-summary-table')

const DAYS = [
    { id: 'first', date: '2026-10-01', morningSummary: '이동', afternoonSummary: '시장', eveningSummary: '야경' },
    { id: 'last', date: '2026-10-07', morningSummary: null, afternoonSummary: null, eveningSummary: null },
]

test('머리글과 날짜 수만큼 행을 그린다', () => {
    render(<DaySummaryTable days={DAYS} />)

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(['날짜', '오전', '오후', '저녁'])
    expect(screen.getAllByRole('row')).toHaveLength(DAYS.length + 1)
})

test('날짜를 요일과 함께 보이고 요약이 없는 칸은 대체 문자로 채운다', () => {
    render(<DaySummaryTable days={DAYS} />)

    expect(screen.getByRole('row', { name: '2026.10.01 (목) 이동 시장 야경' })).toBeDefined()
    expect(screen.getByRole('row', { name: '2026.10.07 (수) — — —' })).toBeDefined()
})
