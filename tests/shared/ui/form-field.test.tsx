import { expect, test } from 'bun:test'
import { render, screen } from '@testing-library/react'
import { FormField } from '@shared/ui/form-field'

test('도움말과 오류의 id 는 htmlFor 에서 나오고 이름표가 입력을 가리킨다', () => {
    render(
        <FormField label='이름' htmlFor='name' labelAside='필수' hint='20자까지' error='이름을 입력하세요'>
            <input id='name' aria-describedby='name-hint name-error' />
        </FormField>,
    )

    const input = screen.getByRole('textbox', { name: '이름' })
    const describedTexts = input
        .getAttribute('aria-describedby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent)

    expect(describedTexts).toEqual(['20자까지', '이름을 입력하세요'])
    expect(screen.getByRole('alert').id).toBe('name-error')
    expect(screen.getByText('이름').getAttribute('data-invalid')).toBe('true')
})

test('도움말과 오류가 없으면 빈 요소를 남기지 않는다', () => {
    render(
        <FormField label='이름' htmlFor='name' error=''>
            <input id='name' />
        </FormField>,
    )

    expect(document.getElementById('name-hint')).toBeNull()
    expect(document.getElementById('name-error')).toBeNull()
    expect(screen.getByText('이름').getAttribute('data-invalid')).toBe('false')
})
