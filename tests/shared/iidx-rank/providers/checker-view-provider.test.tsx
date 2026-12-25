import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import type { FC } from 'react'
import { useCheckerView } from '@shared/iidx-rank/hooks/use-checker-view'
import { CheckerViewProvider } from '@shared/iidx-rank/providers/checker-view-provider'

const INITIAL_VIEW = {
    mode: 'normal',
    search: '',
    difficulty: 'all',
    version: 'all',
    rank: 'all',
    isPersonalOnly: false,
    isUnplayedOnly: false,
}

const Table: FC = () => {
    const { view, updateView, resetFilters, scrollTopRef } = useCheckerView()

    return (
        <>
            <output>{JSON.stringify(view)}</output>
            <button
                onClick={() => {
                    updateView({ mode: 'hard' })
                    updateView({ search: 'AA', isUnplayedOnly: true })
                    scrollTopRef.current = 640
                }}>
                고치기
            </button>
            <button onClick={resetFilters}>초기화</button>
            <button onClick={(event) => (event.currentTarget.textContent = String(scrollTopRef.current))}>위치</button>
        </>
    )
}

const readView = () => JSON.parse(screen.getByRole('status').textContent ?? '')

test('화면을 떠났다 돌아와도 값과 위치가 남고 초기화는 게이지를 남긴다', () => {
    const { rerender } = render(<Table />, { wrapper: CheckerViewProvider })
    expect(readView()).toEqual(INITIAL_VIEW)

    fireEvent.click(screen.getByText('고치기'))
    rerender(<p>게시판</p>)
    rerender(<Table />)
    expect(readView()).toEqual({ ...INITIAL_VIEW, mode: 'hard', search: 'AA', isUnplayedOnly: true })

    const position = screen.getByText('위치')
    fireEvent.click(position)
    expect(position.textContent).toBe('640')

    fireEvent.click(screen.getByText('초기화'))
    expect(readView()).toEqual({ ...INITIAL_VIEW, mode: 'hard' })
})
