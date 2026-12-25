import { expect, mock, test } from 'bun:test'
import { useState, type FC } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { LabeledSlider } from '@shared/ui/labeled-slider'

type SliderCaseProps = { initialValue?: number; disabled?: boolean; onChange?: (value: number) => void; onCommit?: (value: number) => void }

const FOCUS_LINE = 'outline-ring'
const POINTER = { pointerId: 1, clientX: 80 }

const SliderCase: FC<SliderCaseProps> = ({ initialValue = 0, disabled, onChange, onCommit }) => {
    const [value, setValue] = useState(initialValue)

    return (
        <LabeledSlider
            label='노출'
            value={value}
            display={value.toFixed(2)}
            min={-1}
            max={1}
            step={0.05}
            disabled={disabled}
            onChange={(nextValue) => {
                onChange?.(nextValue)
                setValue(nextValue)
            }}
            onCommit={onCommit}
        />
    )
}

test('손잡이에 이름과 값이 있고 방향키마다 바꾸고 저장한다', () => {
    const onCommit = mock()
    render(<SliderCase onCommit={onCommit} />)
    const slider = screen.getByRole('slider', { name: '노출' })

    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    fireEvent.keyDown(slider, { key: 'ArrowRight' })

    expect(slider.getAttribute('aria-valuenow')).toBe('0.1')
    expect(screen.getByText('0.10').textContent).toBe('0.10')
    expect(onCommit.mock.calls).toEqual([[0.05], [0.1]])
})

test('손잡이 위에서 시작한 세로 밀기를 스크롤에 넘긴다', () => {
    render(<SliderCase />)

    expect(screen.getByRole('slider').closest<HTMLElement>('[data-slot=slider]')?.style.touchAction).toBe('pan-y')
})

test('막히면 방향키로 움직이지 않는다', () => {
    const onChange = mock()
    render(<SliderCase disabled onChange={onChange} />)

    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' })

    expect(onChange).not.toHaveBeenCalled()
})

test('막힌 손잡이 위에서 시작한 스크롤은 값을 넘기지 않는다', () => {
    const onChange = mock()
    const onCommit = mock()
    render(<SliderCase initialValue={0.5} disabled onChange={onChange} onCommit={onCommit} />)
    const slider = screen.getByRole('slider')

    fireEvent.pointerDown(slider, POINTER)
    fireEvent.pointerCancel(slider, POINTER)
    fireEvent.lostPointerCapture(slider, POINTER)

    expect(onChange).not.toHaveBeenCalled()
    expect(onCommit).not.toHaveBeenCalled()
})

test('브라우저가 스크롤로 가져가면 누르기 전 값으로 되돌린다', () => {
    const onChange = mock()
    const onCommit = mock()
    render(<SliderCase initialValue={0.5} onChange={onChange} onCommit={onCommit} />)
    const slider = screen.getByRole('slider')

    fireEvent.pointerDown(slider, POINTER)
    fireEvent.keyDown(slider, { key: 'Home' })
    fireEvent.pointerCancel(slider, POINTER)
    fireEvent.lostPointerCapture(slider, POINTER)

    expect(onChange.mock.calls).toEqual([[-1], [0.5]])
    expect(onCommit.mock.calls).toEqual([[-1]])
    expect(slider.getAttribute('aria-valuenow')).toBe('0.5')
})

test.each([
    [true, false],
    [false, true],
])('isFocusShownOnlyByKeyboard 가 %p 이면 누른 뒤의 초점선은 %p 다', (isFocusShownOnlyByKeyboard, isShownAfterPress) => {
    render(
        <LabeledSlider
            label='노출'
            value={0}
            display='0'
            min={-1}
            max={1}
            step={0.05}
            isFocusShownOnlyByKeyboard={isFocusShownOnlyByKeyboard}
            onChange={mock()}
        />,
    )
    const slider = screen.getByRole('slider')
    const hasFocusLine = () => slider.closest('[data-slot=slider]')?.className.includes(FOCUS_LINE)
    expect(hasFocusLine()).toBe(true)

    fireEvent.pointerDown(slider, POINTER)
    expect(hasFocusLine()).toBe(isShownAfterPress)

    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(hasFocusLine()).toBe(true)
})
