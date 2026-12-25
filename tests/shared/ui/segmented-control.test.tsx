import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { SegmentedControl } from '@shared/ui/segmented-control'

const OPTIONS = [
    { value: 'grid', label: <svg aria-hidden='true' />, ariaLabel: '격자 보기' },
    { value: 'list', label: '목록' },
    { value: 'map', label: '지도', isDisabled: true },
] as const

test('다른 항목을 누르면 값을 넘기고 고른 항목을 다시 누르면 무시한다', () => {
    const onChange = mock()
    render(<SegmentedControl aria-label='보기' options={OPTIONS} value='grid' onChange={onChange} />)

    fireEvent.click(screen.getByRole('radio', { name: '격자 보기' }))
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('radio', { name: '목록' }))
    expect(onChange.mock.calls).toEqual([['list']])
    expect(screen.getByRole('radiogroup', { name: '보기' }).dataset.slot).toBe('segmented-control')
})

test('막힌 항목만 누를 수 없다', () => {
    render(<SegmentedControl aria-label='보기' options={OPTIONS} value='list' onChange={() => {}} />)

    expect(screen.getAllByRole('radio').map((item) => item.hasAttribute('disabled'))).toEqual([false, false, true])
    expect(screen.getAllByRole('radio').map((item) => item.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false'])
})

test('켜지 않으면 초점만 받아서는 값을 넘기지 않고, 켜면 다른 항목만 넘긴다', () => {
    const onChange = mock()
    const { rerender } = render(<SegmentedControl aria-label='보기' options={OPTIONS} value='grid' onChange={onChange} />)
    fireEvent.focus(screen.getByRole('radio', { name: '목록' }))
    expect(onChange).not.toHaveBeenCalled()

    rerender(<SegmentedControl isSelectedOnFocus aria-label='보기' options={OPTIONS} value='grid' onChange={onChange} />)
    fireEvent.focus(screen.getByRole('radio', { name: '격자 보기' }))
    fireEvent.focus(screen.getByRole('radio', { name: '목록' }))
    expect(onChange.mock.calls).toEqual([['list']])
})
