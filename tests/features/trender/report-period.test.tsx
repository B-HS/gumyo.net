import { expect, test } from 'bun:test'
import { render } from '@testing-library/react'
import { ReportPeriod } from '@features/trender/report-period/report-period'
import { formatDateOnlyRange } from '@shared/lib/date-only'

const readTimes = (container: HTMLElement) => [...container.querySelectorAll('time')].map(({ dateTime }) => dateTime)

test.each([
    ['2026-10-27', '2026-11-02', '2026.10.27 – 11.02'],
    ['2026-12-28', '2027-01-03', '2026.12.28 – 2027.01.03'],
])('주간은 시작과 끝을 time 하나씩으로 보인다: %s, %s', (periodStart, periodEnd, text) => {
    const { container } = render(<ReportPeriod report={{ kind: 'weekly', periodStart, periodEnd }} />)

    expect(container.textContent).toBe(text)
    expect(container.textContent).toBe(formatDateOnlyRange({ startDate: periodStart, endDate: periodEnd }))
    expect(readTimes(container)).toEqual([periodStart, periodEnd])
})

test('일일은 시작이 전날이어도 마지막 날만 보인다', () => {
    const { container } = render(<ReportPeriod report={{ kind: 'daily', periodStart: '2026-11-01', periodEnd: '2026-11-02' }} />)

    expect(container.textContent).toBe('2026.11.02')
    expect(readTimes(container)).toEqual(['2026-11-02'])
})
