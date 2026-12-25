import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { RowTable, type RowTableProps } from '@shared/ui/row-table'

const SampleTable: FC<RowTableProps> = (props) => (
    <RowTable aria-label='바뀐 기록' {...props}>
        <TableHeader>
            <TableRow>
                <TableHead scope='col'>곡명</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            <TableRow>
                <TableCell>유리 정원</TableCell>
            </TableRow>
        </TableBody>
    </RowTable>
)

test('행 높이를 정하고 내용 높이로 둘 수도 있다', () => {
    const { rerender } = render(<SampleTable />)
    const table = screen.getByRole('table', { name: '바뀐 기록' })
    const isFixed = () => table.classList.contains('[&_td]:h-(--row-table-height)')
    expect(table.dataset.slot).toBe('row-table')
    expect(table.classList.contains('[--row-table-height:--spacing(9)]')).toBe(true)
    expect(isFixed()).toBe(true)

    rerender(<SampleTable density='double' className='table-fixed' />)
    expect(table.classList.contains('[--row-table-height:--spacing(14)]')).toBe(true)
    expect(table.classList.contains('table-fixed')).toBe(true)

    rerender(<SampleTable density='auto' />)
    expect(isFixed()).toBe(false)
})
