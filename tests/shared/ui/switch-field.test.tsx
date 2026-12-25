import { expect, mock, test } from 'bun:test'
import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { SwitchField } from '@shared/ui/switch-field'

test('이름표를 누르면 스위치가 바뀐다', () => {
    const onCheckedChange = mock()
    render(<SwitchField id='public' label='공개' checked={false} onCheckedChange={onCheckedChange} />)

    fireEvent.click(screen.getByText('공개'))

    expect(onCheckedChange).toHaveBeenCalledTimes(1)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
})

test('막힌 스위치는 이름표를 눌러도 바뀌지 않는다', () => {
    const onCheckedChange = mock()
    render(<SwitchField id='public' label='공개' disabled onCheckedChange={onCheckedChange} />)
    fireEvent.click(screen.getByText('공개'))

    expect(screen.getByRole('switch', { name: '공개' }).hasAttribute('disabled')).toBe(true)
    expect(onCheckedChange).not.toHaveBeenCalled()
})

test('설명이 있을 때만 aria-describedby 가 붙는다', () => {
    const { rerender } = render(<SwitchField id='public' label='공개' description='누구나 볼 수 있습니다' />)
    const describedBy = screen.getByRole('switch', { name: '공개' }).getAttribute('aria-describedby')

    expect(document.getElementById(describedBy ?? '')?.textContent).toBe('누구나 볼 수 있습니다')

    rerender(<SwitchField id='public' label='공개' />)
    expect(screen.getByRole('switch').hasAttribute('aria-describedby')).toBe(false)
})

test('ref, onBlur, data-slot 을 스위치까지 넘긴다', () => {
    const ref = createRef<HTMLButtonElement>()
    const onBlur = mock()
    render(<SwitchField ref={ref} id='public' label='공개' data-slot='share-public' onBlur={onBlur} />)

    fireEvent.blur(screen.getByRole('switch'))

    expect(ref.current?.getAttribute('data-slot')).toBe('share-public')
    expect(onBlur).toHaveBeenCalledTimes(1)
})
