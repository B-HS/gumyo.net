import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { NumberField } from '@features/keyboard-studio/number-field/number-field'

const getInput = () => screen.getByLabelText<HTMLInputElement>('Offset')
const write = (value: string) => fireEvent.change(getInput(), { target: { value } })

test('치는 동안은 확정하지 않고 blur 와 Enter 에서 한 번만 확정한다', () => {
    const onCommit = mock()
    render(<NumberField label='Offset' value={5} step={0.5} unit='mm' onCommit={onCommit} />)

    write('')
    write('-0')
    write('-0.5')
    expect(onCommit).not.toHaveBeenCalled()

    fireEvent.blur(getInput())
    getInput().focus()
    write('7')
    fireEvent.keyDown(getInput(), { key: 'Enter' })
    expect(onCommit.mock.calls).toEqual([[-0.5], [7]])
})

test('범위를 벗어나면 끝값으로 맞추고, 같은 값이면 알리지 않는다', () => {
    const onCommit = mock()
    render(<NumberField label='Offset' value={1.5} step={0.1} min={1} max={5} fractionDigits={2} onCommit={onCommit} />)
    expect(getInput().value).toBe('1.50')

    write('1.5')
    fireEvent.blur(getInput())
    expect(onCommit).not.toHaveBeenCalled()

    write('9')
    fireEvent.blur(getInput())
    expect(onCommit.mock.calls).toEqual([[5]])
})

test('비우면 onClear 를 부르고, 없으면 이전 값으로 돌아간다', () => {
    const onCommit = mock()
    const onClear = mock()
    const { rerender } = render(<NumberField label='Offset' value={14} step={0.1} onCommit={onCommit} />)
    write('')
    fireEvent.blur(getInput())
    expect(getInput().value).toBe('14')

    rerender(<NumberField label='Offset' value={14} step={0.1} onCommit={onCommit} onClear={onClear} />)
    write('')
    fireEvent.blur(getInput())
    expect([onClear.mock.calls.length, onCommit.mock.calls.length]).toEqual([1, 0])
})

test('숫자가 아닌 글자는 비운 것으로 보지 않고 되돌린다', () => {
    const onClear = mock()
    render(<NumberField label='Offset' value={14} step={0.1} onCommit={mock()} onClear={onClear} />)
    write('')
    Object.defineProperty(getInput(), 'validity', { value: { badInput: true } })
    fireEvent.blur(getInput())

    expect(getInput().value).toBe('14')
    expect(onClear).not.toHaveBeenCalled()
})

test('바깥 값이 바뀌면 치던 글을 버린다', () => {
    const onCommit = mock()
    const { rerender } = render(<NumberField label='Offset' value={1} step={1} onCommit={onCommit} />)
    write('9')
    rerender(<NumberField label='Offset' value={2} step={1} onCommit={onCommit} />)
    expect(getInput().value).toBe('2')

    fireEvent.blur(getInput())
    expect(onCommit).not.toHaveBeenCalled()
})
