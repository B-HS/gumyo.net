import { expect, test } from 'bun:test'
import { act, render, screen, within } from '@testing-library/react'
import { DataTable, type DataTableColumn } from '@features/rbms/data-table/data-table'
import { DeferredDataTable } from '@features/rbms/data-table/deferred-data-table'
import { fakeIntersectionObserver } from '@tests/support/fake-intersection-observer'

type Row = { id: string; score: number }

const ROWS: Row[] = [
    { id: 'a', score: 10 },
    { id: 'b', score: 0 },
]
const COLUMNS: DataTableColumn<Row>[] = [
    { key: 'rank', label: '순위', renderCell: (_row, index) => index + 1 },
    { key: 'name', label: '이름', isFlexible: true, renderCell: ({ id }) => id },
    { key: 'score', label: 'EX', align: 'end', isMono: true, hideBelow: 'sm', renderCell: ({ score }) => score },
]
const LABEL = '시험 표'
const props = { label: LABEL, columns: COLUMNS, getRowKey: ({ id }: Row) => id }

const observers = fakeIntersectionObserver()

test('열마다 정한 내용을 그리고 줄의 순서를 넘긴다', () => {
    render(<DataTable {...props} rows={ROWS} isRowMuted={({ score }) => score === 0} />)
    const [head, first, second] = within(screen.getByRole('table', { name: LABEL })).getAllByRole('row')

    expect(head?.textContent).toBe('순위이름EX')
    expect(first?.textContent).toBe('1a10')
    expect(second?.textContent).toBe('2b0')
    expect(second?.querySelector('td')?.className).toContain('text-muted-foreground')
    expect(first?.querySelector('td')?.className).not.toContain('text-muted-foreground')
})

test('받기 전에는 같은 열의 뼈대를 그리고 바쁘다고 알린다', () => {
    render(<DataTable {...props} rows={undefined} skeletonRowCount={3} />)

    expect(screen.getByRole('table', { name: LABEL }).getAttribute('aria-busy')).toBe('true')
    expect(screen.getAllByRole('row')).toHaveLength(4)
})

test('미룬 표는 높이를 지키다가 스크롤하는 영역 안에서 가까워지면 그린다', () => {
    const { container } = render(
        <div data-testid='scroller' style={{ overflowY: 'auto' }}>
            <DeferredDataTable {...props} rows={ROWS} />
        </div>,
    )
    const place = container.querySelector('[data-slot=deferred-mount]')

    expect(screen.queryByRole('table')).toBeNull()
    expect(place?.getAttribute('style')).toContain('height: 103px')
    expect(observers[0]?.root).toBe(screen.getByTestId('scroller'))

    act(() => observers[0]?.enter())
    expect(screen.getByRole('table', { name: LABEL })).toBeTruthy()
})

test('첫 화면의 표는 처음부터 그린다', () => {
    render(<DeferredDataTable {...props} rows={ROWS} isInitiallyMounted />)

    expect(screen.getByRole('table', { name: LABEL })).toBeTruthy()
    expect(observers).toEqual([])
})
