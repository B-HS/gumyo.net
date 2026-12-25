import { expect, mock, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { CheckboxField } from '@shared/ui/checkbox-field'

test('글자를 눌러도 체크가 바뀌고 값은 boolean 이다', () => {
    const onCheckedChange = mock()
    const { rerender } = render(<CheckboxField label='종일' checked={false} onCheckedChange={onCheckedChange} />)

    fireEvent.click(screen.getByText('종일'))
    rerender(<CheckboxField label='종일' checked onCheckedChange={onCheckedChange} />)
    fireEvent.click(screen.getByRole('checkbox', { name: '종일' }))

    expect(onCheckedChange.mock.calls).toEqual([[true], [false]])
})

test('설명의 링크를 눌러도 체크가 바뀌지 않는다', () => {
    const onCheckedChange = mock()
    render(<CheckboxField label='약관에 동의합니다' description={<a href='#terms'>약관 보기</a>} checked={false} onCheckedChange={onCheckedChange} />)

    fireEvent.click(screen.getByRole('link', { name: '약관 보기' }))

    expect(onCheckedChange).not.toHaveBeenCalled()
})

test('화면에 있는 설명과 오류만 aria-describedby 에 넣는다', () => {
    const props = { id: 'terms', label: '약관', checked: false, onCheckedChange: () => {} }
    const { rerender } = render(<CheckboxField {...props} />)
    const checkbox = screen.getByRole('checkbox', { name: '약관' })

    expect(checkbox.hasAttribute('aria-describedby')).toBe(false)
    expect(checkbox.hasAttribute('aria-invalid')).toBe(false)

    rerender(<CheckboxField {...props} description='필수입니다' error='동의해 주세요' />)

    expect(checkbox.getAttribute('aria-describedby')).toBe('terms-hint terms-error')
    expect(checkbox.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').id).toBe('terms-error')
})

test('onBlur 와 disabled 를 체크박스까지 넘긴다', () => {
    const onBlur = mock()
    const onCheckedChange = mock()
    render(<CheckboxField label='비밀 댓글' checked={false} disabled onBlur={onBlur} onCheckedChange={onCheckedChange} />)
    const checkbox = screen.getByRole('checkbox', { name: '비밀 댓글' })

    fireEvent.blur(checkbox)
    fireEvent.click(checkbox)

    expect(onBlur).toHaveBeenCalledTimes(1)
    expect(onCheckedChange).not.toHaveBeenCalled()
})
