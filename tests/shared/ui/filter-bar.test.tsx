import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { FilterBar } from '@shared/ui/filter-bar'

test('거르기 칸을 가로로 스크롤되는 36px 한 줄에 차례로 놓는다', () => {
    render(
        <FilterBar className='print:hidden'>
            <button type='button'>전체</button>
            <button type='button'>글</button>
        </FilterBar>,
    )
    const bar = screen.getByRole('button', { name: '전체' }).closest<HTMLElement>('[data-slot=filter-bar]')

    expect(bar?.textContent).toBe('전체글')
    expect(['h-9', 'overflow-x-auto', 'print:hidden'].map((name) => bar?.classList.contains(name))).toEqual([true, true, true])
})
