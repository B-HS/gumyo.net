import { expect, mock, test } from 'bun:test'
import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { PasswordInput } from '@shared/ui/password-input'

const LABELS = { showLabel: '비밀번호 보기', hideLabel: '비밀번호 숨기기' }

test('보기 버튼은 폼을 제출하지 않고 입력의 종류와 버튼의 이름만 바꾼다', () => {
    const onSubmit = mock()
    render(
        <form onSubmit={onSubmit}>
            <PasswordInput {...LABELS} aria-label='비밀번호' defaultValue='secret' />
        </form>,
    )
    const input = screen.getByLabelText('비밀번호')

    expect(input.getAttribute('type')).toBe('password')

    fireEvent.click(screen.getByRole('button', { name: LABELS.showLabel }))
    expect(input.getAttribute('type')).toBe('text')

    fireEvent.click(screen.getByRole('button', { name: LABELS.hideLabel }))
    expect(input.getAttribute('type')).toBe('password')
    expect(onSubmit).not.toHaveBeenCalled()
})

test('폼 라이브러리가 쓰는 속성을 입력까지 넘긴다', () => {
    const ref = createRef<HTMLInputElement>()
    render(<PasswordInput {...LABELS} ref={ref} name='password' autoComplete='new-password' aria-invalid aria-describedby='password-error' />)

    expect(ref.current?.name).toBe('password')
    expect(ref.current?.autocomplete).toBe('new-password')
    expect(ref.current?.getAttribute('aria-invalid')).toBe('true')
    expect(ref.current?.getAttribute('aria-describedby')).toBe('password-error')
})

test('막으면 입력과 보기 버튼이 함께 막힌다', () => {
    render(<PasswordInput {...LABELS} aria-label='비밀번호' disabled />)

    expect(screen.getByLabelText('비밀번호').hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('button', { name: LABELS.showLabel }).hasAttribute('disabled')).toBe(true)
})
