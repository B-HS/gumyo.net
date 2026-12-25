import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { ColorRangeGroup } from '@features/scan-cropper/save-panel/color-range-group'

const OPTIONS = [
    { value: 'red', label: '빨강', color: '#d93a3f' },
    { value: 'blue', label: '파랑', color: '#3f6fd1' },
] as const

test('이름 있는 묶음에서 하나를 고르고, 고른 칸을 다시 눌러도 풀리지 않는다', () => {
    const handleChange = mock()
    render(<ColorRangeGroup label='색상 범위' columns={4} options={OPTIONS} value='red' onChange={handleChange} />)
    const red = screen.getByRole('radio', { name: '빨강' })

    fireEvent.click(red)
    expect(handleChange).not.toHaveBeenCalled()
    expect(red.getAttribute('aria-checked')).toBe('true')

    fireEvent.click(screen.getByRole('radio', { name: '파랑' }))
    expect(handleChange.mock.calls).toEqual([['blue']])
    expect(screen.getByRole('radiogroup', { name: '색상 범위' }).contains(red)).toBe(true)
})
