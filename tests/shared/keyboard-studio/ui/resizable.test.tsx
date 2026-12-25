import { expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { Resizable, type ResizableProps } from '@shared/keyboard-studio/ui/resizable'

const createResizable = (orientation: ResizableProps['orientation']) => (
    <Resizable
        orientation={orientation}
        first={{ content: <input aria-label='Editor' />, defaultSize: '32%', minSize: '24%' }}
        second={{ content: <input aria-label='Thickness' />, defaultSize: '68%', minSize: '40%' }}
        handleLabel='Resize editor'
    />
)

const getPaneIds = () => Array.from(document.querySelectorAll('[data-slot=resizable-pane]'), ({ id }) => id)

test('방향이 바뀌어도 칸 안의 입력값이 남고 칸의 id 는 방향마다 다르다', () => {
    const { rerender } = render(createResizable('horizontal'))
    const horizontalIds = getPaneIds()
    const input = screen.getByLabelText<HTMLInputElement>('Thickness')
    fireEvent.change(input, { target: { value: '5.0' } })
    expect(screen.getByRole('separator', { name: 'Resize editor' }).getAttribute('aria-orientation')).toBe('vertical')

    rerender(createResizable('vertical'))

    expect(screen.getByLabelText<HTMLInputElement>('Thickness')).toBe(input)
    expect(input.value).toBe('5.0')
    expect(screen.getByRole('separator', { name: 'Resize editor' }).getAttribute('aria-orientation')).toBe('horizontal')
    expect(new Set([...horizontalIds, ...getPaneIds()]).size).toBe(4)
})
