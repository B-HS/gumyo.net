import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { SwatchSelect } from '@shared/ui/swatch-select'

const OPTIONS = [
    { value: 'none', label: '그룹 없음', swatch: { className: 'bg-transparent' } },
    { value: 'work', label: '업무', swatch: { className: 'bg-blue-500' } },
]

test('이름표와 오류 속성이 여는 상자에 닿고 고른 이름이 보인다', () => {
    render(
        <>
            <label htmlFor='group'>그룹</label>
            <SwatchSelect id='group' aria-invalid aria-describedby='group-error' options={OPTIONS} value='work' onValueChange={() => {}} />
        </>,
    )
    const trigger = screen.getByRole('combobox', { name: '그룹' })

    expect(trigger.textContent).toBe('업무')
    expect(trigger.getAttribute('aria-invalid')).toBe('true')
    expect(trigger.getAttribute('aria-describedby')).toBe('group-error')
})

test('막으면 여는 상자가 disabled 이고 키보드로도 열리지 않는다', () => {
    render(<SwatchSelect aria-label='그룹' options={OPTIONS} value='work' isDisabled onValueChange={() => {}} />)
    const trigger = screen.getByRole<HTMLButtonElement>('combobox', { name: '그룹' })
    fireEvent.keyDown(trigger, { key: 'Enter' })

    expect([trigger.disabled, screen.queryAllByRole('listbox').length]).toEqual([true, 0])
})

test('키보드로 열어 고르면 값을 넘긴다', () => {
    const onValueChange = mock()
    render(<SwatchSelect aria-label='그룹' options={OPTIONS} value='none' onValueChange={onValueChange} />)

    fireEvent.keyDown(screen.getByRole('combobox', { name: '그룹' }), { key: 'Enter' })
    fireEvent.keyDown(screen.getByRole('option', { name: '업무' }), { key: 'Enter' })

    expect(onValueChange.mock.calls).toEqual([['work']])
})

test('목록에 없는 값이면 안내 문구가 보이고 목록이 오면 그 이름이 보인다', () => {
    const props = { 'aria-label': '그룹', 'value': 'work', 'placeholder': '그룹을 고르세요', 'onValueChange': () => {} }
    const { rerender } = render(<SwatchSelect {...props} options={[]} />)
    const trigger = screen.getByRole('combobox', { name: '그룹' })

    expect(trigger.textContent).toBe('그룹을 고르세요')
    expect(trigger.hasAttribute('data-placeholder')).toBe(true)

    rerender(<SwatchSelect {...props} options={OPTIONS} />)
    expect(trigger.textContent).toBe('업무')
})

test('목록이 늦게 온 폼을 초기화해도 빈 값을 넘기지 않는다', () => {
    const onValueChange = mock()
    const props = { 'aria-label': '그룹', 'value': 'work', onValueChange }
    const { rerender } = render(
        <form aria-label='일정'>
            <SwatchSelect {...props} options={[]} />
        </form>,
    )
    rerender(
        <form aria-label='일정'>
            <SwatchSelect {...props} options={OPTIONS} />
        </form>,
    )

    fireEvent.reset(screen.getByRole('form', { name: '일정' }))

    expect(onValueChange).not.toHaveBeenCalled()
})
