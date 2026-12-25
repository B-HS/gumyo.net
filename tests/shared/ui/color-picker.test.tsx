import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { EVENT_COLOR_LABEL, EVENT_COLORS } from '@shared/constants/event-color'
import { ColorPicker } from '@shared/ui/color-picker'

const listChecked = () =>
    screen
        .getAllByRole('radio')
        .filter((item) => item.getAttribute('aria-checked') === 'true')
        .map((item) => item.getAttribute('aria-label'))

test('색마다 이름이 있고 고른 색만 넘긴다', () => {
    const onChange = mock()
    render(<ColorPicker label='색상' optionLabels={EVENT_COLOR_LABEL} value='bg-red-500' onChange={onChange} />)

    fireEvent.click(screen.getByRole('radio', { name: '파랑' }))

    expect(screen.getByRole('radiogroup', { name: '색상' }).dataset.slot).toBe('color-picker')
    expect(screen.getAllByRole('radio')).toHaveLength(EVENT_COLORS.length)
    expect(listChecked()).toEqual(['빨강'])
    expect(onChange.mock.calls).toEqual([['bg-blue-500']])
})

test.each([undefined, '#3b82f6'])('값이 %p 이면 아무 색도 고르지 않은 상태다', (value) => {
    const onChange = mock()
    render(<ColorPicker label='색상' optionLabels={EVENT_COLOR_LABEL} value={value} onChange={onChange} />)

    expect(listChecked()).toEqual([])
    expect(onChange).not.toHaveBeenCalled()
})
