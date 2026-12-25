import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { type FC, useState } from 'react'
import { HexColorInput, type HexColorInputProps } from '@shared/ui/hex-color-input'

const LABELS = { label: '배경색', pickerLabel: '배경색 고르기' }

const Sample: FC<Pick<HexColorInputProps, 'value' | 'onCommit'>> = ({ value, onCommit }) => {
    const [color, setColor] = useState(value)

    const handleCommit = (hex: string) => {
        setColor(hex)
        onCommit(hex)
    }

    return <HexColorInput {...LABELS} value={color} onPreview={setColor} onCommit={handleCommit} />
}

const getInput = () => screen.getByRole<HTMLInputElement>('textbox', { name: LABELS.label })
const write = (value: string) => fireEvent.change(getInput(), { target: { value } })

test('글자는 Enter 와 떠날 때, 사라질 때 한 번만 확정하고 같은 색이나 틀린 값은 버린다', () => {
    const onCommit = mock()
    const { unmount } = render(<Sample value='#AABBCC' onCommit={onCommit} />)

    write('#abc')
    fireEvent.blur(getInput())
    write('red')
    fireEvent.blur(getInput())
    expect([getInput().value, onCommit.mock.calls.length]).toEqual(['#AABBCC', 0])

    write('#F00')
    fireEvent.keyDown(getInput(), { key: 'Enter' })
    fireEvent.blur(getInput())
    expect(getInput().value).toBe('#ff0000')

    write('#00f')
    unmount()
    expect(onCommit.mock.calls).toEqual([['#ff0000'], ['#0000ff']])
})

test('색을 끄는 동안은 미리 보이고 고르기를 마치면 한 번 확정한다', () => {
    const onCommit = mock()
    render(<Sample value='#000000' onCommit={onCommit} />)
    const picker = screen.getByLabelText(LABELS.pickerLabel)

    fireEvent.input(picker, { target: { value: '#111111' } })
    fireEvent.input(picker, { target: { value: '#222222' } })
    expect([getInput().value, onCommit.mock.calls.length]).toEqual(['#222222', 0])

    fireEvent(picker, new Event('change', { bubbles: true }))
    expect(onCommit.mock.calls).toEqual([['#222222']])
})

test('고르던 색은 다른 곳을 누르거나 사라질 때 확정하고 뒤에 오는 change 는 버린다', () => {
    const onCommit = mock()
    const { unmount } = render(<Sample value='#000000' onCommit={onCommit} />)
    const picker = screen.getByLabelText(LABELS.pickerLabel)

    fireEvent.input(picker, { target: { value: '#111111' } })
    fireEvent.pointerDown(document.body)
    fireEvent(picker, new Event('change', { bubbles: true }))
    fireEvent.pointerDown(document.body)
    expect(onCommit.mock.calls).toEqual([['#111111']])

    fireEvent.input(picker, { target: { value: '#222222' } })
    unmount()
    expect(onCommit.mock.calls).toEqual([['#111111'], ['#222222']])
})
