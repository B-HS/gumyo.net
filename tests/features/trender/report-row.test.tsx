import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { ReportListItem } from '@entities/trender/report/report.schema'
import { ReportRow } from '@features/trender/report-row/report-row'

const REPORT: ReportListItem = { id: 2, kind: 'weekly', vendor: null, title: '주간 소식', periodStart: '2026-10-27', periodEnd: '2026-11-02' }

const renderRow = (report: Partial<ReportListItem> = {}) =>
    render(
        <ul>
            <ReportRow report={{ ...REPORT, ...report }} action={<button type='button'>북마크</button>} />
        </ul>,
    )

test('기간, 주기, 제목 링크, 북마크를 보인다', () => {
    const { container } = renderRow()

    expect(screen.getByRole('link', { name: '주간 소식' }).getAttribute('href')).toBe('/report/2')
    expect(container.textContent).toBe('2026.10.27 – 11.02주간주간 소식북마크')
})

test('기업 리포트는 기업 이름도 보인다', () => {
    renderRow({ kind: 'daily', vendor: 'openai' })

    expect(screen.getByText('일일')).toBeDefined()
    expect(screen.getByText('OpenAI')).toBeDefined()
})
