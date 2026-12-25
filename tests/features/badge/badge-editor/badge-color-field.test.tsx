import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { BadgeColorField } from '@features/badge/badge-editor/badge-color-field'

test('색 이름으로 고르고 목록에 없는 지금 색은 맨 앞에 둔다', () => {
    const onChange = mock()
    render(<BadgeColorField label='Background' value='#42b883' onChange={onChange} />)

    const [first, ...others] = screen.getAllByRole('radio')
    expect(first).toBe(screen.getByRole('radio', { name: 'Custom color #42b883', checked: true }))
    expect(others).toHaveLength(8)

    fireEvent.click(screen.getByRole('radio', { name: 'Blue' }))
    expect(onChange.mock.calls).toEqual([['#007aff']])
})

test('목록에 있는 색은 한 번만 나오고 고른 견본에도 테두리가 보인다', () => {
    render(<BadgeColorField label='Text color' value='#ffffff' onChange={() => undefined} />)

    expect(screen.getAllByRole('radio')).toHaveLength(8)
    screen.getByRole('radio', { name: 'White', checked: true })
    for (const swatch of screen.getAllByRole('radio')) {
        expect(swatch.className).not.toContain('border-transparent')
        expect(swatch.classList.contains('border-muted-foreground')).toBe(true)
    }
})
