import { expect, test } from 'bun:test'
import { render, screen, within } from '@testing-library/react'
import type { ImportChangeRow } from '@entities/iidx-rank/eamusement/eamusement-change-rows'
import { IMPORT_CHANGES_LIMIT } from '@shared/iidx-rank/constants/eamusement'
import ko from '@shared/iidx-rank/messages/ko.json'
import { mockNextIntl } from '@tests/support/next-intl'

mockNextIntl(ko)

const { EamusementChangeTable } = await import('@features/iidx-rank/eamusement-change-table/eamusement-change-table')

const LONG_TITLE = '곡명이 아주 길어서 한 줄에 들어가지 않는 곡 '.repeat(4).trim()
const ROW = {
    chartId: 'chart-1',
    title: LONG_TITLE,
    difficulty: 'L',
    previousLamp: null,
    lamp: 'EX_HARD',
    scoreGrade: 'AAA',
    exScore: 3210,
} satisfies ImportChangeRow

test('잘릴 수 있는 곡명에 전체 이름을 남기고 램프 변화를 문장으로 읽는다', () => {
    render(<EamusementChangeTable rows={[ROW]} />)

    expect(screen.getByTitle(`[L] ${LONG_TITLE}`).textContent).toBe(`[L] ${LONG_TITLE}`)
    expect(screen.getByText('기록 없음에서 EX 하드(으)로 변경')).toBeTruthy()
    expect(screen.getByText('3,210')).toBeTruthy()
})

test('곡 목록에 없는 보면과 비어 있는 점수도 한 행으로 그린다', () => {
    render(<EamusementChangeTable rows={[{ ...ROW, title: null, difficulty: null, previousLamp: 'CLEAR', scoreGrade: null, exScore: null }]} />)

    const cells = within(screen.getAllByRole('row')[1] ?? document.body).getAllByRole('cell')
    expect(cells[0]?.textContent).toContain(ko.import.unknownChart)
    expect(cells[1]?.textContent).toBe('-')
    expect(cells[4]?.textContent).toEndWith('-')
})

test('바뀐 기록이 없으면 머리만, 상한까지 있으면 모두 그린다', () => {
    const { container, rerender } = render(<EamusementChangeTable rows={[]} />)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(0)

    rerender(<EamusementChangeTable rows={Array.from({ length: IMPORT_CHANGES_LIMIT }, (_, index) => ({ ...ROW, chartId: `chart-${index}` }))} />)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(IMPORT_CHANGES_LIMIT)
})
